// Shared WebRTC mesh. A 1:1 call is a mesh of one peer, so the DM page and the room page
// run the same connection, teardown and glare logic.
//
// Pairing rule: a joiner broadcasts `join`. A member already in the call either offers
// (when its own uid sorts lower) or answers with `here`, which prompts the lower-sorting
// joiner to offer. Exactly one offer per pair, from the lexicographically-lower uid.
//
// ponytail: full mesh — N*(N-1)/2 connections and N-1 uplinks per participant. Fine to
// ~4-6 people; move to an SFU (Cloudflare Calls) if rooms need to get bigger.

export type CallSignal =
	| { type: 'join' }
	| { type: 'here' }
	| { type: 'offer'; sdp: RTCSessionDescriptionInit }
	| { type: 'answer'; sdp: RTCSessionDescriptionInit }
	| { type: 'ice'; candidate: RTCIceCandidateInit }
	| { type: 'bye' };

export type MeshOpts = {
	me: string;
	send: (to: string, signal: CallSignal) => void;
	onremote: (uid: string, stream: MediaStream | null) => void;
	/** supplied by 1:1 callers that want a ring UI; omitted = auto-answer (rooms) */
	onincoming?: (uid: string, sdp: RTCSessionDescriptionInit) => void;
	makePC?: (config?: RTCConfiguration) => RTCPeerConnection;
	getMedia?: (c: MediaStreamConstraints) => Promise<MediaStream>;
	fetchTurn?: () => Promise<RTCIceServer[]>;
};

// ponytail: free Google STUN only — add TURN for symmetric NATs in prod
const STUN: RTCIceServer = { urls: 'stun:stun.l.google.com:19302' };
const VIDEO: MediaTrackConstraints = {
	width: { ideal: 960, max: 960 },
	height: { ideal: 540, max: 540 },
	frameRate: { ideal: 24, max: 24 },
	facingMode: 'user'
};
const ADAPT_MS = 2000;

type SendStat = {
	low: boolean;
	pending: boolean;
	lost?: number;
	sent?: number;
	healthy?: number;
	ssrc?: number;
	rts?: number;
	chain: Promise<void>;
};
type RemoteInbound = RTCReceivedRtpStreamStats & { localId?: string };

/** how long a 'disconnected' peer connection gets to recover before we treat it as gone */
export const DISCONNECT_GRACE_MS = 10_000;

/** getUserMedia, but with a clear failure when the browser hides it (an insecure origin) */
function default_media(c: MediaStreamConstraints): Promise<MediaStream> {
	if (!navigator.mediaDevices?.getUserMedia) return Promise.reject(new Error('media_unavailable'));
	return navigator.mediaDevices.getUserMedia(c);
}

/** turn a getUserMedia failure into copy that names the real cause */
export function media_error(e: unknown): string {
	const name = e instanceof Error ? (e.name === 'Error' ? e.message : e.name) : '';
	switch (name) {
		case 'media_unavailable':
			return 'this browser blocks camera and mic access here — open the site over https.';
		case 'NotAllowedError':
		case 'SecurityError':
			return 'camera/mic permission was denied — allow it in the browser site settings.';
		case 'NotFoundError':
		case 'OverconstrainedError':
			return 'no camera or mic was found on this device.';
		case 'NotReadableError':
			return 'the camera or mic is already in use by another app — close it and try again.';
		case 'call_ended':
			return 'the call ended.';
		default:
			return `could not start the call (${name || 'unknown error'}).`;
	}
}

/** shown when a call asked for video but only the mic came up */
export const VIDEO_FALLBACK = 'the camera did not start — you are in with audio only.';

export class CallMesh {
	private o: MeshOpts;
	private pcs = new Map<string, RTCPeerConnection>();
	private pending = new Map<string, RTCSessionDescriptionInit>();
	// addresses that arrive while still ringing, before there is a connection to give them to
	private early = new Map<string, RTCIceCandidateInit[]>();
	private local: MediaStream | null = null;
	private turnServers: RTCIceServer[] = [];
	private turnFetched = false;
	private timer: ReturnType<typeof setInterval> | null = null;
	private adapting = false;
	private sends = new Map<string, SendStat>();
	private session = 0;

	constructor(opts: MeshOpts) {
		this.o = opts;
	}

	private async ensureTurn(): Promise<void> {
		if (this.turnFetched || !this.o.fetchTurn) return;
		this.turnFetched = true;
		try {
			this.turnServers = await this.o.fetchTurn();
		} catch {
			this.turnServers = [];
		}
	}

	get peers(): string[] {
		return [...this.pcs.keys()];
	}

	/** true once local media is open — i.e. we are actually in the call */
	get active(): boolean {
		return this.local !== null;
	}

	get stream(): MediaStream | null {
		return this.local;
	}

	async open(video: boolean): Promise<MediaStream> {
		if (this.local) return this.local;
		const get = this.o.getMedia ?? default_media;
		const gen = this.session;
		let s: MediaStream;
		try {
			s = await get({ audio: true, video: video ? VIDEO : false });
		} catch (e) {
			// one getUserMedia for both devices fails as a unit, so a missing or busy
			// camera costs the mic too. Retry without video: the call still works, and
			// the caller reports the downgrade by counting video tracks on the stream.
			if (gen !== this.session) throw new Error('call_ended');
			if (!video) throw e;
			s = await get({ audio: true, video: false });
		}
		if (gen !== this.session) {
			for (const t of s.getTracks()) t.stop();
			throw new Error('call_ended');
		}
		this.local = s;
		for (const t of this.local.getVideoTracks()) t.contentHint = 'motion';
		this.watch();
		return this.local;
	}

	/** tell every member we've joined; those already in the call will connect to us */
	announce(members: string[]): void {
		for (const uid of members) if (uid !== this.o.me) this.o.send(uid, { type: 'join' });
	}

	/** 1:1 caller — force an offer without waiting for the join/here handshake */
	async invite(uid: string): Promise<void> {
		await this.offer(uid);
	}

	/** 1:1 callee — answer an offer that was surfaced through onincoming */
	async accept(uid: string): Promise<void> {
		const sdp = this.pending.get(uid);
		if (!sdp) return;
		this.pending.delete(uid);
		await this.answer(uid, sdp);
	}

	async handle(from: string, s: CallSignal): Promise<void> {
		switch (s.type) {
			case 'join':
				if (!this.active || this.pcs.has(from)) return;
				if (this.o.me < from) await this.offer(from);
				else this.o.send(from, { type: 'here' });
				return;
			case 'here':
				// already connecting to this peer — join/here crossed in flight (both
				// joined near-simultaneously); a second offer would renegotiate a
				// connection that's already being set up
				if (!this.active || this.pcs.has(from)) return;
				if (this.o.me < from) await this.offer(from);
				return;
			case 'offer':
				if (this.o.onincoming && !this.active) {
					this.pending.set(from, s.sdp);
					this.o.onincoming(from, s.sdp);
					return;
				}
				if (!this.active) return; // room member who hasn't joined the call
				await this.answer(from, s.sdp);
				return;
			case 'answer':
				await this.pcs
					.get(from)
					?.setRemoteDescription(s.sdp)
					.catch(() => {});
				await this.flush(from);
				return;
			case 'ice':
				this.early.set(from, [...(this.early.get(from) ?? []), s.candidate]);
				await this.flush(from);
				return;
			case 'bye':
				this.drop(from);
				return;
		}
	}

	/** hand queued addresses to the connection once it can take them */
	private async flush(uid: string): Promise<void> {
		const pc = this.pcs.get(uid);
		if (!pc?.remoteDescription) return;
		const queued = this.early.get(uid) ?? [];
		this.early.delete(uid);
		for (const c of queued) await pc.addIceCandidate(c).catch(() => {});
	}

	setMic(on: boolean): void {
		for (const t of this.local?.getAudioTracks() ?? []) t.enabled = on;
	}

	async setVideo(on: boolean): Promise<void> {
		for (const st of this.sends.values()) st.healthy = undefined;
		if (!this.local) return;
		const local = this.local;
		const gen = this.session;
		if (on) {
			const get = this.o.getMedia ?? default_media;
			const s = await get({ video: VIDEO });
			if (gen !== this.session) {
				for (const t of s.getTracks()) t.stop();
				throw new Error('call_ended');
			}
			for (const t of s.getVideoTracks()) {
				t.contentHint = 'motion';
				local.addTrack(t);
			}
		} else {
			for (const t of local.getVideoTracks()) {
				t.stop();
				local.removeTrack(t);
			}
		}
		// a call that started audio-only has no video sender yet — replaceTrack only
		// works on a sender that already exists, so the first time video turns on we
		// must addTrack + renegotiate, not just swap an existing sender's track
		for (const [uid, pc] of [...this.pcs]) {
			if (gen !== this.session) throw new Error('call_ended');
			let needs_renegotiate = false;
			for (const t of local.getTracks()) {
				const sender = pc.getSenders().find((x) => x.track?.kind === t.kind);
				if (sender) {
					if (sender.track !== t) {
						await sender.replaceTrack(t).catch(() => {});
						if (gen !== this.session) throw new Error('call_ended');
					}
				} else {
					pc.addTrack(t, local);
					needs_renegotiate = true;
				}
			}
			if (needs_renegotiate) {
				await this.offer(uid);
				if (gen !== this.session) throw new Error('call_ended');
			}
		}
		await this.applyAll();
		if (gen !== this.session) throw new Error('call_ended');
		this.watch();
	}

	/** leave the call. `silent` skips the bye signals (socket already down). */
	hangup(silent = false): void {
		this.session++;
		if (this.timer !== null) clearInterval(this.timer);
		this.timer = null;
		this.sends.clear();
		for (const uid of [...this.pcs.keys()]) {
			if (!silent) this.o.send(uid, { type: 'bye' });
			this.pcs.get(uid)?.close();
			this.pcs.delete(uid);
		}
		this.pending.clear();
		this.early.clear();
		for (const t of this.local?.getTracks() ?? []) t.stop();
		this.local = null;
	}

	private drop(uid: string): void {
		this.pcs.get(uid)?.close();
		this.pcs.delete(uid);
		this.pending.delete(uid);
		this.early.delete(uid);
		this.sends.delete(uid);
		this.o.onremote(uid, null);
		void this.applyAll();
	}

	private async pc(uid: string): Promise<RTCPeerConnection | null> {
		const existing = this.pcs.get(uid);
		if (existing) return existing;
		const gen = this.session;
		await this.ensureTurn();
		if (gen !== this.session) return null;
		const iceServers = [STUN, ...this.turnServers];
		const pc = (this.o.makePC ?? (() => new RTCPeerConnection({ iceServers })))({ iceServers });
		pc.onicecandidate = (e) => {
			if (e.candidate) this.o.send(uid, { type: 'ice', candidate: e.candidate.toJSON() });
		};
		pc.ontrack = (e) => this.o.onremote(uid, e.streams[0]);
		pc.onconnectionstatechange = () => {
			// covers the peer vanishing without a bye (tab killed, network dropped).
			// 'disconnected' is routinely transient (a Wi-Fi hop, a few seconds of
			// packet loss) and ICE often recovers on its own — only drop on it if it
			// hasn't recovered after a grace period, so a blip doesn't eject someone
			// from the call outright.
			if (['failed', 'closed'].includes(pc.connectionState)) this.drop(uid);
			else if (pc.connectionState === 'disconnected') {
				setTimeout(() => {
					if (this.pcs.get(uid) === pc && pc.connectionState === 'disconnected') this.drop(uid);
				}, DISCONNECT_GRACE_MS);
			}
		};
		for (const t of this.local?.getTracks() ?? []) pc.addTrack(t, this.local!);
		this.pcs.set(uid, pc);
		return pc;
	}

	private async offer(uid: string): Promise<void> {
		const gen = this.session;
		try {
			const pc = await this.pc(uid);
			if (!pc) return;
			this.preferVideo(pc);
			const o = await pc.createOffer();
			await pc.setLocalDescription(o);
			if (gen !== this.session) return;
			this.o.send(uid, { type: 'offer', sdp: o });
			await this.applyAll();
		} catch (e) {
			// a hangup closes the peer connection under an offer in flight; that failure is expected
			if (gen === this.session) throw e;
		}
	}

	private async answer(uid: string, sdp: RTCSessionDescriptionInit): Promise<void> {
		const gen = this.session;
		try {
			const pc = await this.pc(uid);
			if (!pc) return;
			await pc.setRemoteDescription(sdp);
			await this.flush(uid);
			this.preferVideo(pc);
			const a = await pc.createAnswer();
			await pc.setLocalDescription(a);
			if (gen !== this.session) return;
			this.o.send(uid, { type: 'answer', sdp: a });
			await this.applyAll();
		} catch (e) {
			// a hangup closes the peer connection under an answer in flight; that failure is expected
			if (gen === this.session) throw e;
		}
	}

	private stat(uid: string): SendStat {
		let st = this.sends.get(uid);
		if (!st) {
			st = { low: false, pending: false, chain: Promise.resolve() };
			this.sends.set(uid, st);
		}
		return st;
	}

	private write(uid: string, pc: RTCPeerConnection): Promise<void> {
		const st = this.stat(uid);
		st.chain = st.chain.then(() => this.applyOne(uid, pc));
		return st.chain;
	}

	private live_sender(pc: RTCPeerConnection): RTCRtpSender | undefined {
		return pc.getSenders().find((x) => x.track?.kind === 'video' && x.track.readyState === 'live');
	}

	/** a missing or failed sample ends the healthy streak; a gone peer gets no new state */
	private break_streak(uid: string): void {
		const st = this.sends.get(uid);
		if (st) st.healthy = undefined;
	}

	private budget(low: boolean): { maxBitrate: number; scale: number } {
		const n = this.pcs.size;
		const t =
			n <= 1
				? { maxBitrate: 400_000, scale: 1 }
				: { maxBitrate: Math.max(120_000, Math.floor(400_000 / n)), scale: n >= 3 ? 2 : 1 };
		return low ? { maxBitrate: Math.min(t.maxBitrate, 150_000), scale: 2 } : t;
	}

	private preferVideo(pc: RTCPeerConnection): void {
		try {
			const rank = (c: RTCRtpCodec) => {
				const m = c.mimeType.toLowerCase();
				return m.includes('av1') ? 0 : m.includes('vp9') ? 1 : m.includes('h264') ? 2 : 3;
			};
			const codecs = [...(RTCRtpReceiver.getCapabilities('video')?.codecs ?? [])].sort(
				(a, b) => rank(a) - rank(b)
			);
			for (const t of pc.getTransceivers()) {
				if (t.receiver.track.kind !== 'video') continue;
				try {
					t.setCodecPreferences(codecs);
				} catch {
					/* unsupported browser: keep defaults */
				}
			}
		} catch {
			/* RTCRtpReceiver missing: keep defaults */
		}
	}

	private async applyOne(uid: string, pc: RTCPeerConnection): Promise<void> {
		if (this.pcs.get(uid) !== pc) return;
		const sender = this.live_sender(pc);
		if (!sender) return;
		const st = this.stat(uid);
		try {
			const p = sender.getParameters();
			if (!p.encodings?.length) {
				st.pending = true;
				return;
			}
			const b = this.budget(st.low);
			const enc = p.encodings[0];
			st.pending = false;
			if (
				enc.maxBitrate === b.maxBitrate &&
				enc.scaleResolutionDownBy === b.scale &&
				enc.maxFramerate === 24
			)
				return;
			enc.maxBitrate = b.maxBitrate;
			enc.scaleResolutionDownBy = b.scale;
			enc.maxFramerate = 24;
			await sender.setParameters(p);
		} catch {
			st.pending = true;
		}
	}

	private async applyAll(): Promise<void> {
		for (const [uid, pc] of [...this.pcs]) await this.write(uid, pc);
	}

	private async sample(uid: string, pc: RTCPeerConnection): Promise<void> {
		const sender = this.live_sender(pc);
		if (!sender) {
			this.break_streak(uid);
			return;
		}
		const track = sender.track;
		let r: RTCStatsReport;
		try {
			r = await pc.getStats();
		} catch {
			this.break_streak(uid);
			return;
		}
		const cur = this.live_sender(pc);
		if (this.pcs.get(uid) !== pc || cur?.track !== track) {
			this.break_streak(uid);
			return;
		}
		let out: RTCOutboundRtpStreamStats | undefined;
		let inb: RemoteInbound | undefined;
		r.forEach((s) => {
			if (s.type === 'outbound-rtp' && (s as RTCOutboundRtpStreamStats).kind === 'video')
				out = s as RTCOutboundRtpStreamStats;
		});
		if (out)
			r.forEach((s) => {
				if (s.type === 'remote-inbound-rtp' && (s as RemoteInbound).localId === out!.id)
					inb = s as RemoteInbound;
			});
		let pair: RTCIceCandidatePairStats | undefined;
		const tr = out?.transportId
			? (r.get(out.transportId) as RTCTransportStats | undefined)
			: undefined;
		if (tr) {
			pair = tr.selectedCandidatePairId
				? (r.get(tr.selectedCandidatePairId) as RTCIceCandidatePairStats | undefined)
				: undefined;
		} else {
			const nominated: RTCIceCandidatePairStats[] = [];
			r.forEach((s) => {
				const p = s as RTCIceCandidatePairStats;
				if (s.type === 'candidate-pair' && p.nominated && p.state === 'succeeded')
					nominated.push(p);
			});
			if (nominated.length === 1) pair = nominated[0];
		}
		const st = this.stat(uid);
		if (out && out.ssrc !== st.ssrc) {
			st.ssrc = out.ssrc;
			st.sent = undefined;
			st.lost = undefined;
			st.rts = undefined;
			st.healthy = undefined;
		}
		const bw = pair?.availableOutgoingBitrate;
		let loss: number | undefined;
		if (
			out !== undefined &&
			inb !== undefined &&
			inb.timestamp !== st.rts &&
			out.packetsSent !== undefined &&
			inb.packetsLost !== undefined
		) {
			if (st.sent !== undefined && st.lost !== undefined && out.packetsSent > st.sent)
				loss = (inb.packetsLost - st.lost) / (out.packetsSent - st.sent);
			st.sent = out.packetsSent;
			st.lost = inb.packetsLost;
			st.rts = inb.timestamp;
		}
		const bad = (bw !== undefined && bw < 250_000) || (loss !== undefined && loss > 0.05);
		const good = (bw === undefined || bw > 500_000) && loss !== undefined && loss < 0.02;
		const now = Date.now();
		let changed = false;
		if (!st.low && bad) {
			st.low = true;
			st.healthy = undefined;
			changed = true;
		} else if (st.low && good) {
			st.healthy ??= now;
			if (now - st.healthy >= 6000) {
				st.low = false;
				st.healthy = undefined;
				changed = true;
			}
		} else if (st.low) st.healthy = undefined;
		if (changed) await this.write(uid, pc);
	}

	/** audio-only calls have no video sender, so the stats tick would do nothing */
	private watch(): void {
		if (this.timer === null && this.local?.getVideoTracks().length)
			this.timer = setInterval(() => void this.adapt(), ADAPT_MS);
	}

	private async adapt(): Promise<void> {
		if (this.adapting) return;
		this.adapting = true;
		const gen = this.session;
		try {
			for (const [uid, pc] of [...this.pcs]) {
				if (gen !== this.session || this.pcs.get(uid) !== pc) continue;
				if (this.stat(uid).pending) await this.write(uid, pc);
				if (gen !== this.session || this.pcs.get(uid) !== pc) continue;
				await this.sample(uid, pc).catch(() => {});
			}
		} finally {
			this.adapting = false;
		}
	}
}
