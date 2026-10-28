<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import { dev } from '$app/environment';
	import { ws_on, ws_send } from '$lib/ws';
	import { CallMesh, media_error, VIDEO_FALLBACK, type CallSignal } from '$lib/call';
	import { enable_push, push_available } from '$lib/push-client';
	import { questions_for } from '$lib/prompts';
	import CallOverlay from '$lib/components/CallOverlay.svelte';
	import Interests from '$lib/components/Interests.svelte';
	import LocationPicker from '$lib/LocationPicker.svelte';
	import {
		Mic,
		LoaderCircle,
		MessageSquare,
		BellRing,
		Check,
		Video,
		VideoOff
	} from '@lucide/svelte';

	let {
		data
	}: {
		data: {
			user?: { id: string; username: string } | null;
			interests?: string[];
			gender?: string;
		};
	} = $props();

	type Want = 'a' | 'f' | 'm';
	const WANTS: [Want, string][] = [
		['a', 'anyone'],
		['f', 'girls'],
		['m', 'guys']
	];

	type Peer = { id: string; name: string; shared: string[]; conv: string };

	// a match that has not connected by now never will; move on instead of sitting there
	const CONNECT_MS = 15_000;

	let phase = $state<'idle' | 'searching' | 'call' | 'ended'>('idle');
	let waiting = $state(0);
	let peer = $state<Peer | null>(null);
	let err = $state('');
	let micOn = $state(true);
	let videoOn = $state(false);
	let cam = $state(read_cam());
	let want = $state<Want>(read_want());
	let country = $state('');
	let region = $state('');
	let gender = $state(data.gender ?? '');
	let asking = $state(false);
	let gender_err = $state('');
	let veiled = $state(true);
	let localStream = $state<MediaStream | null>(null);
	let remoteStream = $state<MediaStream | null>(null);
	let me = $state('');
	let blurb = $state('');
	let parked = $state(false);
	let parking = $state(false);
	let park_err = $state('');

	let lobby: WebSocket | null = null;
	let mesh: CallMesh | null = null;
	let unsub: (() => void) | null = null;
	let connect_timer: ReturnType<typeof setTimeout> | undefined;

	let call_peers = $derived(peer ? [{ uid: peer.id, name: peer.name, stream: remoteStream }] : []);

	function read_cam(): boolean {
		try {
			return localStorage.getItem('talk-cam') !== '0';
		} catch {
			return true;
		}
	}

	function read_want(): Want {
		try {
			const w = localStorage.getItem('talk-want');
			return w === 'f' || w === 'm' ? w : 'a';
		} catch {
			return 'a';
		}
	}

	function pick_want(w: Want) {
		want = w;
		try {
			localStorage.setItem('talk-want', w);
		} catch {
			/* private mode: the choice lasts for this visit */
		}
	}

	/** a filter on someone else's gender only works if red knows yours */
	async function set_gender(g: 'f' | 'm' | 'o') {
		gender_err = '';
		const res = await fetch('/api/profile', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ gender: g })
		}).catch(() => null);
		// searching on a filter red never stored is a queue nobody can be matched in
		if (!res?.ok) {
			gender_err = 'could not save that — try again.';
			return;
		}
		gender = g;
		asking = false;
		start();
	}

	function toggle_cam() {
		cam = !cam;
		try {
			localStorage.setItem('talk-cam', cam ? '1' : '0');
		} catch {
			/* private mode: the choice lasts for this visit */
		}
	}

	function signals() {
		unsub ??= ws_on((m) => {
			if (m.type === 'ws_down') return drop_call(true);
			if (m.type !== 'signal' || m.ctx !== 'dm' || !peer || m.from !== peer.id) return;
			mesh?.handle(m.from as string, m.signal as CallSignal);
		});
	}

	function make_mesh(): CallMesh {
		return new CallMesh({
			me,
			send: (to, signal) => ws_send({ type: 'signal', to, signal, ctx: 'dm' }),
			onremote: (uid, stream) => {
				if (!peer || uid !== peer.id) return;
				if (!stream) return next();
				clearTimeout(connect_timer);
				remoteStream = stream;
			},
			fetchTurn: async () => {
				const r = await fetch('/api/turn', { method: 'POST' }).catch(() => null);
				if (!r?.ok) return [];
				const { iceServers } = (await r.json()) as { iceServers: RTCIceServer | RTCIceServer[] };
				return Array.isArray(iceServers) ? iceServers : [iceServers];
			}
		});
	}

	async function start() {
		if (want !== 'a' && !gender) {
			asking = true;
			return;
		}
		err = '';
		phase = 'searching';
		const r = await fetch('/api/wstoken', { method: 'POST' }).catch(() => null);
		if (!r?.ok) {
			err = 'could not reach the matching service — try again.';
			phase = 'idle';
			return;
		}
		const j = (await r.json()) as { uid: string; match: string; t: string; exp: number };
		me = j.uid;
		if (!data.user) invalidateAll();
		signals();
		const params = new URLSearchParams({ w: want, country, state: region });
		lobby = new WebSocket(`${j.match}?${params}`, [`x2.${j.uid}.${j.exp}.${j.t}`]);
		lobby.onmessage = (ev) => {
			const m = JSON.parse(ev.data) as {
				type: string;
				n?: number;
				peer?: string;
				peer_name?: string;
				shared?: string[];
				conv?: string;
			};
			if (m.type === 'searching' || m.type === 'waiting') waiting = m.n ?? 0;
			else if (m.type === 'parked') parked = true;
			else if (m.type === 'matched') {
				peer = {
					id: m.peer!,
					name: m.peer_name ?? 'someone',
					shared: m.shared ?? [],
					conv: m.conv ?? ''
				};
				veiled = true;
				open_call();
				explain(m.peer!);
			}
		};
		lobby.onclose = () => {
			lobby = null;
			if (phase === 'searching') {
				err = 'the matching service dropped — try again.';
				phase = 'idle';
			}
		};
		lobby.onerror = () => lobby?.close();
	}

	// why these two, in a written line rather than a set intersection. Deliberately not
	// awaited: the call is already connecting, and a slow or rate-limited model must never
	// hold it up — the shared-interest line shows until this lands, if it lands.
	async function explain(uid: string) {
		blurb = '';
		const r = await fetch(`/api/match/blurb?peer=${encodeURIComponent(uid)}`).catch(() => null);
		if (!r?.ok) return;
		const { t } = (await r.json()) as { t: string };
		if (t && peer?.id === uid) blurb = t;
	}

	/** leave the queue open, but ask to be woken by a notification instead of waiting here */
	async function park() {
		park_err = '';
		const avail = push_available();
		if (!avail.ok) {
			park_err =
				avail.reason === 'ios-needs-install'
					? 'add red to your home screen first, then notifications work.'
					: 'this browser cannot send notifications.';
			return;
		}
		parking = true;
		try {
			// the service worker is only registered for signed-in visitors on mount, and
			// serviceWorker.ready never resolves without a registration
			if (!(await navigator.serviceWorker.getRegistration()))
				await navigator.serviceWorker.register('/service-worker.js', {
					type: dev ? 'module' : 'classic'
				});
			const res = await fetch('/api/push');
			const { key } = (await res.json()) as { key: string };
			const ok = await enable_push(key);
			if (!ok.ok) {
				park_err = 'notifications are blocked — turn them on in your browser settings.';
				return;
			}
			lobby?.send(
				JSON.stringify({
					type: 'park',
					tz: Intl.DateTimeFormat().resolvedOptions().timeZone
				})
			);
		} catch {
			park_err = 'could not set that up — try again.';
		} finally {
			parking = false;
		}
	}

	async function open_call() {
		mesh = make_mesh();
		try {
			localStream = await mesh.open(cam);
		} catch (e) {
			err = media_error(e);
			mesh = null;
			peer = null;
			phase = 'idle';
			lobby?.close();
			return;
		}
		videoOn = localStream.getVideoTracks().length > 0;
		err = cam && !videoOn ? VIDEO_FALLBACK : '';
		micOn = true;
		phase = 'call';
		mesh.announce([peer!.id]);
		clearTimeout(connect_timer);
		connect_timer = setTimeout(() => {
			if (phase === 'call' && !remoteStream) next();
		}, CONNECT_MS);
	}

	/** silent only when the socket is already gone and a goodbye could not be delivered */
	function drop_call(silent = false) {
		clearTimeout(connect_timer);
		mesh?.hangup(silent);
		mesh = null;
		localStream = null;
		remoteStream = null;
	}

	/** hang up on this person and go straight back into the queue */
	function next(report = false) {
		const skip = peer?.id;
		drop_call();
		peer = null;
		phase = 'searching';
		lobby?.send(JSON.stringify({ type: 'again', skip, ...(report ? { report: 1 } : {}) }));
	}

	function stop() {
		drop_call();
		lobby?.send(JSON.stringify({ type: 'stop' }));
		lobby?.close();
		lobby = null;
		phase = peer ? 'ended' : 'idle';
	}

	function toggleMic() {
		micOn = !micOn;
		mesh?.setMic(micOn);
	}

	async function toggleVideo() {
		const want = !videoOn;
		err = '';
		try {
			await mesh?.setVideo(want);
			videoOn = want;
		} catch (e) {
			err = media_error(e);
		}
	}

	/** leaving because of harm: record it, never meet them again, get out at once */
	function report() {
		const body = JSON.stringify({ peer: peer?.id, conv: peer?.conv });
		fetch('/api/report', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body
		}).catch(() => {});
		next(true);
	}

	onMount(() => {
		// arriving from the "someone wants to talk" notification: start searching straight
		// away. Landing on a button would waste the one moment they came back for.
		if (new URLSearchParams(location.search).get('talk')) start();
	});

	onDestroy(() => {
		drop_call();
		lobby?.close();
		unsub?.();
	});
</script>

<section class="flex h-full flex-col items-center justify-center py-6 text-center">
	{#if phase === 'searching'}
		<div class="reveal flex flex-col items-center gap-5">
			<span class="relative flex h-20 w-20 items-center justify-center">
				<span class="absolute inset-0 animate-ping rounded-full bg-accent/20"></span>
				<span
					class="flex h-20 w-20 items-center justify-center rounded-full border border-accent/40"
					><LoaderCircle size={24} class="animate-spin text-accent" /></span
				>
			</span>
			<h1 class="h1">finding someone…</h1>
			<p class="text-[13px] text-mute">
				{waiting > 1
					? `${waiting} people looking right now`
					: 'you are first in the queue — hang on'}
			</p>
			{#if parked}
				<p class="flex items-center gap-1.5 text-[12.5px] text-accent">
					<Check size={13} /> we'll ping you when someone's around — you can close this.
				</p>
			{:else}
				<button class="btn" onclick={park} disabled={parking}>
					<BellRing size={13} />
					{parking ? 'setting up…' : 'notify me when someone matches with me'}
				</button>
			{/if}
			{#if park_err}<p class="max-w-[320px] text-[12px] text-danger">{park_err}</p>{/if}
			<button class="btn btn-ghost text-mute" onclick={stop}>cancel</button>
		</div>
	{:else}
		<div class="reveal flex w-full max-w-[520px] flex-col items-center gap-5">
			<div class="eyebrow">red</div>
			<h1 class="display text-[clamp(30px,6vw,54px)]">
				meet people<br /><em class="text-accent not-italic">who get you</em>.
			</h1>
			<p class="text-[14px] leading-[1.6] text-ink-soft">
				one tap, one real person, voice or video. red pairs you with whoever is waiting and closest
				to how you see things, and tells you why. add interests to help red find common ground. you
				can choose a country and state, and keep talking by message after the call.
			</p>
			<div class="w-full text-left">
				<label class="eyebrow" for="talk-interests">your interests</label>
				<Interests id="talk-interests" value={data.interests ?? []} />
			</div>
			<div class="flex items-center gap-1 text-[12.5px]" role="group" aria-label="meet">
				<span class="mr-1 text-mute">meet:</span>
				{#each WANTS as [w, label] (w)}
					<button
						class="btn btn-ghost px-2.5 py-1 {want === w ? 'text-accent' : 'text-mute'}"
						aria-pressed={want === w}
						onclick={() => pick_want(w)}>{label}</button
					>
				{/each}
			</div>
			<div class="w-full text-left">
				<span class="eyebrow">where to meet</span>
				<LocationPicker bind:country bind:region showCity={false} anyLabel="any country" />
				<p class="mt-1 text-[12px] text-ink-soft">
					matches use the location people set in their profiles.
				</p>
			</div>
			{#if asking}
				<div class="card flex w-full flex-col items-center gap-2" role="group">
					<p class="text-[13px] text-ink">and you are?</p>
					<div class="flex gap-2">
						<button class="btn" onclick={() => set_gender('f')}>a girl</button>
						<button class="btn" onclick={() => set_gender('m')}>a guy</button>
						<button class="btn btn-ghost" onclick={() => set_gender('o')}>neither</button>
					</div>
					{#if gender_err}<p class="text-[12px] text-danger">{gender_err}</p>{/if}
				</div>
			{/if}
			{#if phase === 'ended' && peer}
				<div class="card flex w-full items-center gap-3 text-left">
					<div class="min-w-0 flex-1">
						<p class="text-[13px] text-ink">you talked to {peer.name}</p>
						<p class="text-[11.5px] text-mute">keep it going in a thread?</p>
					</div>
					<a class="btn shrink-0" href="/chat/{peer.id}"><MessageSquare size={13} /> message</a>
				</div>
			{/if}
			<div class="flex items-center gap-2">
				<button
					class="btn btn-icon {cam ? '' : 'text-mute'}"
					onclick={toggle_cam}
					aria-pressed={cam}
					aria-label={cam ? 'camera on' : 'camera off'}
					title={cam ? 'camera on' : 'camera off'}
				>
					{#if cam}<Video size={15} />{:else}<VideoOff size={15} />{/if}
				</button>
				<button class="btn btn-amber px-6 py-3 text-[14px]" onclick={start}>
					<Mic size={16} />
					{phase === 'ended' ? 'talk to someone else' : 'start talking'}
				</button>
			</div>
			{#if err}<p class="text-[12px] text-danger">{err}</p>{/if}
			<p class="text-[11.5px] text-mute">
				no signup — you get an account the moment you press it, and you can link a real one later.
			</p>
		</div>
	{/if}
</section>

{#if phase === 'call' && peer}
	<CallOverlay
		phase="connected"
		title={peer.name}
		subtitle={blurb || (peer.shared.length ? `you both like ${peer.shared.join(', ')}` : '')}
		peers={call_peers}
		local={localStream}
		{micOn}
		{videoOn}
		veil={veiled}
		onunveil={() => (veiled = false)}
		nextLabel="next person"
		questions={questions_for(peer.conv || peer.id)}
		error={err}
		onhangup={stop}
		ontogglemic={toggleMic}
		ontogglevideo={toggleVideo}
		onnext={() => next()}
		onreport={report}
	/>
{/if}
