<script lang="ts">
	import { onDestroy } from 'svelte';
	import { resolve } from '$app/paths';
	import { LiveSession, type Provider } from '$lib/live';
	import { Mic, MicOff, PhoneOff, LoaderCircle, AudioLines } from '@lucide/svelte';
	import DescriptionBox from '$lib/components/DescriptionBox.svelte';

	let {
		data,
		signed_in = true,
		join
	}: {
		data: { about: string };
		signed_in?: boolean;
		join?: () => Promise<boolean>;
	} = $props();

	let about = $derived(data.about);
	// bumps on each merge so the panel fades in once and the change is noticed
	let learned = $state(0);

	type Row = { r: 'u' | 'b'; t: string };

	let rows = $state<Row[]>([]);
	let phase = $state<'idle' | 'connecting' | 'live' | 'ended'>('idle');
	let err = $state('');
	let muted = $state(false);
	let talking = $state(false);
	let who = $state<Provider>('gemini');

	let s: LiveSession | null = null;
	let feed: HTMLDivElement | null = null;

	// transcripts stream in fragments, so a run from the same speaker extends the last row
	// instead of starting a new one — unless the provider restated the whole turn
	function said(r: Row['r'], t: string, whole = false) {
		const last = rows[rows.length - 1];
		if (last?.r === r) rows = [...rows.slice(0, -1), { r, t: whole ? t : last.t + t }];
		else rows = [...rows, { r, t }];
		queueMicrotask(() => feed?.scrollTo({ top: feed.scrollHeight }));
	}

	async function start() {
		err = '';
		rows = [];
		s = new LiveSession({
			onsaid: said,
			onstate: (v) => (phase = v),
			onerr: (m) => (err = m),
			onlevel: (v) => (talking = v),
			onlearn: (a) => {
				about = a;
				learned++;
			}
		});
		await s.start(who);
	}

	function hang() {
		s?.stop();
		s = null;
		muted = false;
		talking = false;
	}

	function toggle_mute() {
		muted = !muted;
		s?.mute(muted);
	}

	onDestroy(hang);

	const BTN =
		'btn btn-amber min-h-11 px-5 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';
	const ICON =
		'btn min-h-11 min-w-11 px-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';
</script>

<div class="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col gap-6 py-6">
	<h1 class="h1">talk to apexlinks</h1>
	<p class="max-w-prose text-base leading-relaxed text-ink-soft">
		{#if phase === 'live'}
			talk. it hears you while it speaks — cut in whenever.
		{:else}
			talk to apexlinks. it asks about you and writes who you are into your description, so it can find
			people like you. it asks before adding anything personal, and you can change every word.
		{/if}
	</p>

	{#if signed_in}
		<div
			bind:this={feed}
			class="flex min-h-32 flex-1 flex-col gap-3 overflow-y-auto"
			aria-live="polite"
			role="log"
		>
			{#each rows as row, i (i)}
				<div class="text-sm {row.r === 'u' ? 'text-ink' : 'text-ink-soft'}">
					<span class="text-[12px] text-ink-soft">
						{row.r === 'u' ? 'you' : 'apexlinks'}
					</span>
					<p class="mt-1 whitespace-pre-wrap">{row.t}</p>
				</div>
			{/each}
			{#if phase === 'live' && !rows.length}
				<p class="text-sm text-ink-soft">say something.</p>
			{/if}
		</div>

		<div class="border-t border-line pt-3">
			<label class="eyebrow text-ink-soft" for="bot-about">your description</label>
			{#key learned}
				{#if learned}<p class="reveal text-sm text-ink">apexlinks just added to this</p>{/if}
			{/key}
			<DescriptionBox id="bot-about" value={about} />
		</div>
	{/if}

	{#if err}
		<p class="text-sm text-danger" role="alert">{err}</p>
	{/if}

	<div class="flex items-center gap-2">
		{#if !signed_in && join}
			<button class={BTN} onclick={async () => (await join()) && start()}>
				<Mic size={16} />
				talk
			</button>
		{:else if !signed_in}
			<a class={BTN} href={resolve('/login?next=%2F')}>sign in to talk</a>
		{:else if phase === 'live'}
			<button class={ICON} onclick={toggle_mute} aria-label={muted ? 'unmute' : 'mute'}>
				{#if muted}<MicOff size={16} />{:else}<Mic size={16} />{/if}
			</button>
			<button class={BTN} onclick={hang}>
				<PhoneOff size={16} />
				end
			</button>
			{#if talking}
				<span class="flex items-center gap-1 text-xs text-ink-soft">
					<AudioLines size={14} />
					speaking
				</span>
			{/if}
		{:else if phase === 'connecting'}
			<button class={BTN} disabled>
				<LoaderCircle size={16} class="animate-spin" />
				connecting
			</button>
		{:else}
			<button class={BTN} onclick={start}>
				<Mic size={16} />
				{phase === 'ended' ? 'talk again' : 'talk'}
			</button>
			<!-- grok is off until the XAI secret exists (wrangler.jsonc); gemini only for now
			{#each [['gemini', 'gemini'], ['grok', 'grok']] as const as [v, label] (v)}
				<button
					class="text-xs text-[12px] {who === v ? 'text-ink' : 'text-ink-soft'}"
					aria-pressed={who === v}
					onclick={() => (who = v)}
				>
					{label}
				</button>
			{/each}
			-->
		{/if}
	</div>
</div>
