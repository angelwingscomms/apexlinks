// Browser half of a live voice session: mic -> PCM16 16 kHz -> socket, and
// PCM16 24 kHz -> speakers. Kept out of the page so the page stays about UI.
// Two providers share all of the audio plumbing and differ only in wire format:
// Gemini Live (google) and Grok voice (xAI, OpenAI-realtime-shaped).

const GEMINI_WS =
	'wss://generativelanguage.googleapis.com/ws/' +
	'google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained';

const GROK_WS = 'wss://api.x.ai/v1/realtime';

const IN_RATE = 16000;
const OUT_RATE = 24000;

export type Provider = 'gemini' | 'grok';

type Grant = {
	provider: Provider;
	token: string;
	model: string;
	prompt?: string;
	tools?: unknown[];
};

export type LiveHooks = {
	// whole: the text replaces what that speaker said this turn instead of extending it
	// (xAI sends cumulative input transcripts, gemini sends fragments)
	onsaid: (who: 'u' | 'b', text: string, whole?: boolean) => void;
	onstate: (s: 'connecting' | 'live' | 'ended') => void;
	onerr: (msg: string) => void;
	onlevel?: (speaking: boolean) => void;
};

function b64(buf: ArrayBufferLike): string {
	const b = new Uint8Array(buf);
	let s = '';
	for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
	return btoa(s);
}

function unb64(s: string): Int16Array {
	const bin = atob(s);
	const b = new Uint8Array(bin.length);
	for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
	return new Int16Array(b.buffer, b.byteOffset, b.byteLength >> 1);
}

export class LiveSession {
	private ws: WebSocket | null = null;
	private mic: MediaStream | null = null;
	private inCtx: AudioContext | null = null;
	private outCtx: AudioContext | null = null;
	private node: AudioWorkletNode | null = null;
	// next start time in the output context's clock; chunks are scheduled back to back so
	// speech does not overlap itself when several arrive in one tick
	private at = 0;
	private playing = 0;
	private stopped = false;
	private provider: Provider = 'gemini';

	constructor(private h: LiveHooks) {}

	async start(provider: Provider = 'gemini'): Promise<void> {
		this.provider = provider;
		this.h.onstate('connecting');
		const r = await fetch(`/api/bot/live?p=${provider}`, { method: 'POST' }).catch(() => null);
		if (!r?.ok) {
			this.h.onerr(r?.status === 401 ? 'sign in first' : 'voice down');
			this.h.onstate('ended');
			return;
		}
		const g = (await r.json()) as Grant;

		try {
			this.mic = await navigator.mediaDevices.getUserMedia({
				audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 }
			});
		} catch {
			this.h.onerr('no mic access');
			this.h.onstate('ended');
			return;
		}

		// gemini takes the ephemeral token as a query param; xAI browsers cannot set an
		// Authorization header on a websocket, so the client secret rides in the subprotocol
		this.ws =
			provider === 'grok'
				? new WebSocket(`${GROK_WS}?model=${encodeURIComponent(g.model)}`, [
						`xai-client-secret.${g.token}`
					])
				: new WebSocket(`${GEMINI_WS}?access_token=${encodeURIComponent(g.token)}`);

		this.ws.onopen = () => {
			this.ws?.send(JSON.stringify(provider === 'grok' ? grok_setup(g) : gemini_setup(g)));
			void this.open_mic();
			this.h.onstate('live');
		};
		this.ws.onmessage = (ev) => void this.on_frame(ev.data);
		this.ws.onerror = () => this.h.onerr('voice dropped');
		this.ws.onclose = () => {
			if (!this.stopped) this.h.onstate('ended');
		};
	}

	private async open_mic(): Promise<void> {
		if (!this.mic) return;
		// asking for 16 kHz makes the browser resample; the worklet then only has to pack PCM16
		this.inCtx = new AudioContext({ sampleRate: IN_RATE });
		await this.inCtx.audioWorklet.addModule('/pcm16.js');
		this.node = new AudioWorkletNode(this.inCtx, 'pcm16');
		this.node.port.onmessage = (e) => {
			if (this.ws?.readyState !== WebSocket.OPEN) return;
			const audio = b64((e.data as Int16Array).buffer);
			this.ws.send(
				JSON.stringify(
					this.provider === 'grok'
						? { type: 'input_audio_buffer.append', audio }
						: { realtimeInput: { audio: { mimeType: `audio/pcm;rate=${IN_RATE}`, data: audio } } }
				)
			);
		};
		this.inCtx.createMediaStreamSource(this.mic).connect(this.node);
		// a worklet with no sink is allowed to be dropped, so terminate the graph silently
		const mute = this.inCtx.createGain();
		mute.gain.value = 0;
		this.node.connect(mute).connect(this.inCtx.destination);
	}

	private async on_frame(data: unknown): Promise<void> {
		const text = typeof data === 'string' ? data : data instanceof Blob ? await data.text() : null;
		if (!text) return;
		let m: Record<string, unknown>;
		try {
			m = JSON.parse(text) as Record<string, unknown>;
		} catch {
			return;
		}
		if (this.provider === 'grok') this.grok_frame(m);
		else this.gemini_frame(m);
	}

	private gemini_frame(m: Record<string, unknown>): void {
		const sc = m.serverContent as
			| {
					modelTurn?: { parts?: { inlineData?: { data?: string } }[] };
					inputTranscription?: { text?: string };
					outputTranscription?: { text?: string };
					interrupted?: boolean;
			  }
			| undefined;
		if (!sc) return;
		if (sc.interrupted) this.flush();
		if (sc.inputTranscription?.text) this.h.onsaid('u', sc.inputTranscription.text);
		if (sc.outputTranscription?.text) this.h.onsaid('b', sc.outputTranscription.text);
		for (const p of sc.modelTurn?.parts ?? []) {
			if (p.inlineData?.data) this.play(unb64(p.inlineData.data));
		}
	}

	private grok_frame(m: Record<string, unknown>): void {
		const t = m.type as string | undefined;
		const delta = m.delta as string | undefined;
		switch (t) {
			case 'response.output_audio.delta':
			case 'response.audio.delta':
				if (delta) this.play(unb64(delta));
				return;
			case 'response.output_audio_transcript.delta':
				if (delta) this.h.onsaid('b', delta);
				return;
			// cumulative, not a fragment: it restates the whole user turn each time
			case 'conversation.item.input_audio_transcription.updated':
			case 'conversation.item.input_audio_transcription.completed': {
				const full = (m.transcript as string | undefined) ?? delta;
				if (full) this.h.onsaid('u', full, true);
				return;
			}
			// server VAD heard the user start, so whatever is queued is stale
			case 'input_audio_buffer.speech_started':
				this.flush();
				return;
			case 'error':
				this.h.onerr(
					((m.error as { message?: string } | undefined)?.message ?? 'voice dropped').slice(0, 120)
				);
				return;
		}
	}

	private play(pcm: Int16Array): void {
		this.outCtx ??= new AudioContext({ sampleRate: OUT_RATE });
		const ctx = this.outCtx;
		const buf = ctx.createBuffer(1, pcm.length, OUT_RATE);
		const f = buf.getChannelData(0);
		for (let i = 0; i < pcm.length; i++) f[i] = pcm[i] / 0x8000;
		const src = ctx.createBufferSource();
		src.buffer = buf;
		src.connect(ctx.destination);
		this.at = Math.max(this.at, ctx.currentTime);
		src.start(this.at);
		this.at += buf.duration;
		this.playing++;
		this.h.onlevel?.(true);
		src.onended = () => {
			if (--this.playing <= 0) this.h.onlevel?.(false);
		};
	}

	// barge-in: drop whatever is still queued
	private flush(): void {
		this.at = 0;
		this.playing = 0;
		this.h.onlevel?.(false);
		void this.outCtx?.close();
		this.outCtx = null;
	}

	mute(on: boolean): void {
		for (const t of this.mic?.getAudioTracks() ?? []) t.enabled = !on;
	}

	stop(): void {
		this.stopped = true;
		this.node?.port.close();
		for (const t of this.mic?.getTracks() ?? []) t.stop();
		void this.inCtx?.close();
		void this.outCtx?.close();
		this.ws?.close();
		this.ws = null;
		this.mic = null;
		this.inCtx = null;
		this.outCtx = null;
		this.node = null;
		this.h.onstate('ended');
	}
}

// systemInstruction is already locked into the gemini token's constraints; re-sending it
// here would be rejected as a conflict, so setup only names the model.
function gemini_setup(g: Grant) {
	return { setup: { model: `models/${g.model}` } };
}

// xAI client secrets cannot carry a session config (the docs call out `session` as
// unsupported), so the prompt has to be applied here, on the open socket.
function grok_setup(g: Grant) {
	return {
		type: 'session.update',
		session: {
			instructions: g.prompt ?? '',
			tools: g.tools ?? [],
			turn_detection: { type: 'server_vad' },
			audio: {
				input: {
					format: { type: 'audio/pcm', rate: IN_RATE },
					transcription: { model: 'grok-transcribe' }
				},
				output: { format: { type: 'audio/pcm', rate: OUT_RATE } }
			}
		}
	};
}
