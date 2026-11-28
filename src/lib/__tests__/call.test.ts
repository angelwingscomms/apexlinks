import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
	CallMesh,
	type CallSignal,
	type MeshOpts,
	DISCONNECT_GRACE_MS,
	media_error
} from '../call';

type FakeSender = {
	track: unknown;
	replaceTrack: (t: unknown) => Promise<void>;
	getParameters: ReturnType<typeof vi.fn>;
	setParameters: ReturnType<typeof vi.fn>;
};

type FakeTransceiver = {
	receiver: { track: { kind: string } };
	setCodecPreferences: ReturnType<typeof vi.fn>;
};

class FakePC {
	config?: RTCConfiguration;
	localDescription: unknown = null;
	remoteDescription: unknown = null;
	ice: unknown[] = [];
	senders: FakeSender[] = [];
	transceivers: FakeTransceiver[] = [];
	params_queue: { encodings: Record<string, unknown>[] }[] = [];
	hold_next_params: Promise<void> | null = null;
	log: string[] = [];
	closed = false;
	getStats = vi.fn(async () => new Map());
	onicecandidate: ((e: { candidate: unknown }) => void) | null = null;
	ontrack: ((e: { streams: unknown[] }) => void) | null = null;
	onconnectionstatechange: (() => void) | null = null;
	connectionState = 'new';
	constructor(config?: RTCConfiguration) {
		this.config = config;
	}
	async createOffer() {
		this.log.push('createOffer');
		return { type: 'offer', sdp: 'OFFER' };
	}
	async createAnswer() {
		this.log.push('createAnswer');
		return { type: 'answer', sdp: 'ANSWER' };
	}
	async setLocalDescription(d: unknown) {
		this.localDescription = d;
	}
	async setRemoteDescription(d: unknown) {
		this.remoteDescription = d;
	}
	async addIceCandidate(c: unknown) {
		this.ice.push(c);
	}
	addTrack(t: unknown) {
		let persisted: { encodings: Record<string, unknown>[] } = { encodings: [{}] };
		const sender: FakeSender = {
			track: t,
			replaceTrack: async (nt: unknown) => {
				sender.track = nt;
			},
			getParameters: vi.fn(() => this.params_queue.shift() ?? structuredClone(persisted)),
			setParameters: vi.fn(async (p: { encodings: Record<string, unknown>[] }) => {
				persisted = structuredClone(p);
				const hold = this.hold_next_params;
				this.hold_next_params = null;
				if (hold) await hold;
			})
		};
		this.senders.push(sender);
		return sender;
	}
	getSenders() {
		return this.senders;
	}
	getTransceivers() {
		return this.transceivers;
	}
	close() {
		this.closed = true;
	}
}

type FakeTrack = {
	kind: string;
	enabled: boolean;
	readyState: string;
	contentHint?: string;
	stop: ReturnType<typeof vi.fn>;
};

const track = (kind: string): FakeTrack => {
	const t: FakeTrack = {
		kind,
		enabled: true,
		readyState: 'live',
		stop: vi.fn(() => {
			t.readyState = 'ended';
		})
	};
	return t;
};

/** returns the MediaStream-shaped fake plus its track array, so tests can assert on stop() */
function fakeStream(): { stream: MediaStream; tracks: FakeTrack[] } {
	const tracks: FakeTrack[] = [track('audio')];
	const stream = {
		getTracks: () => tracks,
		getAudioTracks: () => tracks.filter((t) => t.kind === 'audio'),
		getVideoTracks: () => tracks.filter((t) => t.kind === 'video'),
		addTrack: (t: FakeTrack) => tracks.push(t),
		removeTrack: (t: FakeTrack) => tracks.splice(tracks.indexOf(t), 1)
	} as unknown as MediaStream;
	return { stream, tracks };
}

const live: CallMesh[] = [];

function harness(me: string, opts: Partial<MeshOpts> = {}) {
	const sent: { to: string; signal: CallSignal }[] = [];
	const remotes: { uid: string; stream: MediaStream | null }[] = [];
	const pcs: FakePC[] = [];
	const made: FakeTrack[][] = [];
	const defaultMakePC = (config?: RTCConfiguration) => {
		const pc = new FakePC(config);
		pcs.push(pc);
		return pc as unknown as RTCPeerConnection;
	};
	const mesh = new CallMesh({
		me,
		send: (to, signal) => sent.push({ to, signal }),
		onremote: (uid, stream) => remotes.push({ uid, stream }),
		makePC: opts.makePC ?? (() => defaultMakePC()),
		getMedia: async () => {
			const { stream, tracks } = fakeStream();
			made.push(tracks);
			return stream;
		},
		...opts
	});
	live.push(mesh);
	return { mesh, sent, remotes, pcs, made, defaultMakePC };
}

/** audio + video stream, so the sender list has a live video sender */
const av_media = async (_c: MediaStreamConstraints): Promise<MediaStream> => {
	const { stream, tracks } = fakeStream();
	tracks.push(track('video'));
	return stream;
};

const video_of = (pc: FakePC) => pc.senders.find((s) => (s.track as FakeTrack).kind === 'video')!;
const audio_of = (pc: FakePC) => pc.senders.find((s) => (s.track as FakeTrack).kind === 'audio')!;
const last_encoding = (s: FakeSender) => s.setParameters.mock.calls.at(-1)?.[0].encodings[0];
const writes = (s: FakeSender): number[] =>
	s.setParameters.mock.calls.map((c) => c[0].encodings[0].maxBitrate as number);

/** steerable stats for the video sender: bw is the selected pair's bitrate; the remote report moves only while remote_fresh */
function feed(pc: FakePC) {
	const f = { bw: 200_000, ssrc: 1, remote_fresh: true, fail: false, ts: 0, sent: 0, lost: 0 };
	pc.getStats.mockImplementation(async () => {
		if (f.fail) throw new Error('stats gone');
		f.sent += 100;
		if (f.remote_fresh) f.ts += 1;
		return new Map<string, unknown>([
			['t', { id: 't', type: 'transport', selectedCandidatePairId: 'p' }],
			[
				'p',
				{
					id: 'p',
					type: 'candidate-pair',
					nominated: true,
					state: 'succeeded',
					availableOutgoingBitrate: f.bw
				}
			],
			[
				'o',
				{
					id: 'o',
					type: 'outbound-rtp',
					kind: 'video',
					ssrc: f.ssrc,
					transportId: 't',
					packetsSent: f.sent
				}
			],
			[
				'r',
				{
					id: 'r',
					type: 'remote-inbound-rtp',
					localId: 'o',
					timestamp: f.ts,
					packetsLost: f.lost
				}
			]
		]);
	});
	return f;
}

/** stats with no candidate pair and no transport, so no bitrate report; packetsLost comes from lost_at(tick) */
function no_bitrate_feed(pc: FakePC, lost_at: (n: number) => number) {
	let n = 0;
	pc.getStats.mockImplementation(async () => {
		n++;
		return new Map<string, unknown>([
			['o', { id: 'o', type: 'outbound-rtp', kind: 'video', ssrc: 1, packetsSent: 100 * n }],
			[
				'r',
				{
					id: 'r',
					type: 'remote-inbound-rtp',
					localId: 'o',
					timestamp: n,
					packetsLost: lost_at(n)
				}
			]
		]);
	});
}

const H264_A = { mimeType: 'video/H264', sdpFmtpLine: 'profile-level-id=42e01f' };
const H264_B = { mimeType: 'video/H264', sdpFmtpLine: 'profile-level-id=640c1f' };
const VP8 = { mimeType: 'video/VP8' };
const AV1 = { mimeType: 'video/AV1', sdpFmtpLine: 'profile-id=0' };
const VP9 = { mimeType: 'video/VP9' };
const RTX = { mimeType: 'video/rtx' };

beforeEach(() => {
	vi.stubGlobal('RTCRtpReceiver', {
		getCapabilities: () => ({ codecs: [H264_A, VP8, AV1, RTX, H264_B, VP9] })
	});
});

afterEach(() => {
	for (const m of live.splice(0)) m.hangup(true);
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

describe('CallMesh glare avoidance', () => {
	it('offers to a joiner whose uid sorts above mine', async () => {
		const { mesh, sent } = harness('alice');
		await mesh.open(false);
		await mesh.handle('bob', { type: 'join' });
		expect(sent).toEqual([
			{ to: 'bob', signal: { type: 'offer', sdp: { type: 'offer', sdp: 'OFFER' } } }
		]);
	});

	it('replies "here" instead of offering when the joiner sorts below me', async () => {
		const { mesh, sent } = harness('zoe');
		await mesh.open(false);
		await mesh.handle('bob', { type: 'join' });
		expect(sent).toEqual([{ to: 'bob', signal: { type: 'here' } }]);
	});

	it('offers on "here" from a peer that sorts above me', async () => {
		const { mesh, sent } = harness('alice');
		await mesh.open(false);
		await mesh.handle('bob', { type: 'here' });
		expect(sent[0].signal.type).toBe('offer');
	});

	it('ignores a join while not in a call', async () => {
		const { mesh, sent } = harness('alice');
		await mesh.handle('bob', { type: 'join' });
		expect(sent).toEqual([]);
	});
});

describe('CallMesh teardown', () => {
	it('closes the peer connection on bye and reports the peer gone, without echoing bye', async () => {
		const { mesh, sent, remotes, pcs } = harness('alice');
		await mesh.open(false);
		await mesh.handle('bob', { type: 'join' });
		sent.length = 0;

		await mesh.handle('bob', { type: 'bye' });

		expect(pcs[0].closed).toBe(true);
		expect(remotes.at(-1)).toEqual({ uid: 'bob', stream: null });
		expect(sent).toEqual([]);
		expect(mesh.peers).toEqual([]);
	});

	it('sends bye to every peer and stops local tracks on hangup', async () => {
		const { mesh, sent, made } = harness('alice');
		await mesh.open(false);
		await mesh.handle('bob', { type: 'join' });
		await mesh.handle('carol', { type: 'join' });
		sent.length = 0;

		mesh.hangup();

		expect(sent.map((s) => s.to).sort()).toEqual(['bob', 'carol']);
		expect(sent.every((s) => s.signal.type === 'bye')).toBe(true);
		expect(made[0][0].stop).toHaveBeenCalled();
		expect(mesh.active).toBe(false);
	});

	it('sends no bye when hanging up silently (socket already down)', async () => {
		const { mesh, sent } = harness('alice');
		await mesh.open(false);
		await mesh.handle('bob', { type: 'join' });
		sent.length = 0;
		mesh.hangup(true);
		expect(sent).toEqual([]);
	});
});

describe('CallMesh 1:1 ring flow', () => {
	it('invite() offers regardless of uid ordering', async () => {
		const { mesh, sent } = harness('zoe');
		await mesh.open(false);
		await mesh.invite('bob');
		expect(sent[0]).toMatchObject({ to: 'bob', signal: { type: 'offer' } });
	});

	it('rings instead of auto-answering when onincoming is supplied', async () => {
		const incoming: string[] = [];
		const { mesh, sent } = harness('alice', { onincoming: (uid: string) => incoming.push(uid) });
		await mesh.handle('bob', { type: 'offer', sdp: { type: 'offer', sdp: 'REMOTE' } });

		expect(incoming).toEqual(['bob']);
		expect(sent).toEqual([]);

		await mesh.open(false);
		await mesh.accept('bob');
		expect(sent[0]).toMatchObject({ to: 'bob', signal: { type: 'answer' } });
	});
});

describe('CallMesh early candidates', () => {
	it('keeps addresses that arrive while ringing and applies them on answer', async () => {
		const { mesh, pcs } = harness('alice', { onincoming: () => {} });
		await mesh.handle('bob', { type: 'offer', sdp: { type: 'offer', sdp: 'REMOTE' } });
		await mesh.handle('bob', { type: 'ice', candidate: { candidate: 'early' } });

		await mesh.open(false);
		await mesh.accept('bob');
		expect(pcs[0].ice).toEqual([{ candidate: 'early' }]);
	});
});

describe('CallMesh simultaneous join', () => {
	it('does not send a second offer when join and here cross in flight for the same peer', async () => {
		const { mesh, sent, pcs } = harness('alice');
		await mesh.open(false);
		await mesh.handle('bob', { type: 'join' }); // alice < bob -> alice offers, pc created
		await mesh.handle('bob', { type: 'here' }); // same peer replies here before seeing the offer

		expect(sent.filter((s) => s.signal.type === 'offer')).toHaveLength(1);
		expect(pcs).toHaveLength(1);
	});

	it('sends only one offer across two joins from the same peer once a connection exists', async () => {
		const { mesh, sent, pcs } = harness('alice');
		await mesh.open(false);
		await mesh.handle('bob', { type: 'join' }); // alice < bob -> offers, pc created
		await mesh.handle('bob', { type: 'join' }); // a duplicate/retried join from the same peer

		expect(sent.filter((s) => s.signal.type === 'offer')).toHaveLength(1);
		expect(pcs).toHaveLength(1);
	});
});

describe('CallMesh announce', () => {
	it('sends join to every member except myself', async () => {
		const { mesh, sent } = harness('alice');
		await mesh.open(false);
		mesh.announce(['alice', 'bob', 'carol']);
		expect(sent.map((s) => s.to).sort()).toEqual(['bob', 'carol']);
		expect(sent.every((s) => s.signal.type === 'join')).toBe(true);
	});
});

describe('CallMesh ICE forwarding', () => {
	it('forwards local ICE candidates to the right peer', async () => {
		const { mesh, sent, pcs } = harness('alice');
		await mesh.open(false);
		await mesh.handle('bob', { type: 'join' });
		sent.length = 0;

		pcs[0].onicecandidate?.({ candidate: { toJSON: () => ({ candidate: 'c1' }) } });

		expect(sent).toEqual([{ to: 'bob', signal: { type: 'ice', candidate: { candidate: 'c1' } } }]);
	});

	it('applies an incoming ICE signal to the matching connection', async () => {
		const { mesh, pcs } = harness('alice');
		await mesh.open(false);
		await mesh.handle('bob', { type: 'join' });
		await mesh.handle('bob', { type: 'answer', sdp: { type: 'answer', sdp: 'A' } });

		await mesh.handle('bob', { type: 'ice', candidate: { candidate: 'remote' } });

		expect(pcs[0].ice).toEqual([{ candidate: 'remote' }]);
	});
});

describe('CallMesh video renegotiation', () => {
	it('adds a video sender and re-offers when video turns on mid-call (audio-only start)', async () => {
		let media_calls: MediaStreamConstraints[] = [];
		const { mesh, sent, pcs } = harness('alice', {
			getMedia: async (c) => {
				media_calls.push(c);
				if (c.video && !c.audio) {
					const vtrack = track('video');
					return {
						getTracks: () => [vtrack],
						getVideoTracks: () => [vtrack],
						getAudioTracks: () => []
					} as unknown as MediaStream;
				}
				const { stream } = fakeStream(); // audio-only, for open()
				return stream;
			}
		});
		await mesh.open(false); // audio-only call
		await mesh.handle('bob', { type: 'join' }); // pc created with one audio sender
		sent.length = 0;

		await mesh.setVideo(true);

		expect(media_calls).toContainEqual({
			video: expect.objectContaining({
				width: { ideal: 960, max: 960 },
				height: { ideal: 540, max: 540 },
				frameRate: { ideal: 24, max: 24 }
			})
		});
		// a fresh video sender was added (not replaceTrack'd onto the audio sender)
		expect(pcs[0].senders.some((s) => (s.track as FakeTrack).kind === 'video')).toBe(true);
		// turning video on renegotiates — a new offer goes out on the existing connection
		expect(sent.some((s) => s.to === 'bob' && s.signal.type === 'offer')).toBe(true);
	});

	it('replaces an existing sender in place without re-offering when the track kind already has a sender', async () => {
		const { mesh, sent, pcs } = harness('alice');
		await mesh.open(false);
		await mesh.handle('bob', { type: 'join' });
		sent.length = 0;

		const audioSenderBefore = pcs[0].senders[0];
		await mesh.setVideo(false); // no video tracks locally — no senders added, no renegotiation
		expect(sent.filter((s) => s.signal.type === 'offer')).toHaveLength(0);
		expect(pcs[0].senders[0]).toBe(audioSenderBefore);
	});
});

describe('CallMesh TURN credential fetch', () => {
	const fakeMedia = async () =>
		({
			getTracks: () => [],
			getAudioTracks: () => [],
			getVideoTracks: () => [],
			addTrack: () => {},
			removeTrack: () => {}
		}) as unknown as MediaStream;

	it('fetches TURN once and merges with STUN in the default makePC', async () => {
		const turnFetch = vi
			.fn()
			.mockResolvedValue([{ urls: 'turn:example.com', username: 'u', credential: 'p' }]);
		const pcs: FakePC[] = [];
		const mesh = new CallMesh({
			me: 'alice',
			send: () => {},
			onremote: () => {},
			getMedia: fakeMedia,
			fetchTurn: turnFetch,
			makePC: (config) => {
				const pc = new FakePC(config);
				pcs.push(pc);
				return pc as unknown as RTCPeerConnection;
			}
		});
		live.push(mesh);
		await mesh.open(false);
		await mesh.handle('bob', { type: 'join' });

		expect(turnFetch).toHaveBeenCalledTimes(1);
		expect(pcs[0].config?.iceServers).toContainEqual({ urls: 'stun:stun.l.google.com:19302' });
		expect(pcs[0].config?.iceServers).toContainEqual({
			urls: 'turn:example.com',
			username: 'u',
			credential: 'p'
		});
	});

	it('fetches TURN only once across multiple peers in the same call', async () => {
		const turnFetch = vi.fn().mockResolvedValue([]);
		const pcs: FakePC[] = [];
		const mesh = new CallMesh({
			me: 'alice',
			send: () => {},
			onremote: () => {},
			getMedia: fakeMedia,
			fetchTurn: turnFetch,
			makePC: (config) => {
				const pc = new FakePC(config);
				pcs.push(pc);
				return pc as unknown as RTCPeerConnection;
			}
		});
		live.push(mesh);
		await mesh.open(false);
		await mesh.handle('bob', { type: 'join' });
		await mesh.handle('carol', { type: 'join' });
		expect(turnFetch).toHaveBeenCalledTimes(1);
	});

	it('falls back to STUN-only when the TURN fetch fails', async () => {
		const turnFetch = vi.fn().mockRejectedValue(new Error('network error'));
		const pcs: FakePC[] = [];
		const mesh = new CallMesh({
			me: 'alice',
			send: () => {},
			onremote: () => {},
			getMedia: fakeMedia,
			fetchTurn: turnFetch,
			makePC: (config) => {
				const pc = new FakePC(config);
				pcs.push(pc);
				return pc as unknown as RTCPeerConnection;
			}
		});
		live.push(mesh);
		await mesh.open(false);
		await mesh.handle('bob', { type: 'join' });

		expect(turnFetch).toHaveBeenCalledTimes(1);
		expect(pcs[0].config?.iceServers).toEqual([{ urls: 'stun:stun.l.google.com:19302' }]);
	});

	it('a peer connection still being set up when hangup happens is never created', async () => {
		let resolve_turn!: (v: RTCIceServer[]) => void;
		const makePC = vi.fn(() => new FakePC() as unknown as RTCPeerConnection);
		const { mesh, sent } = harness('alice', {
			getMedia: av_media,
			fetchTurn: () => new Promise<RTCIceServer[]>((r) => (resolve_turn = r)),
			makePC
		});
		await mesh.open(true);

		const p = mesh.invite('bob');
		mesh.hangup();
		resolve_turn([]);

		await expect(p).resolves.toBeUndefined();
		expect(makePC).not.toHaveBeenCalled();
		expect(sent.some((s) => s.to === 'bob' && s.signal.type === 'offer')).toBe(false);
	});
});

describe('CallMesh connection-state recovery', () => {
	it('drops the peer after the grace period if a disconnected state does not recover', async () => {
		vi.useFakeTimers();
		try {
			const { mesh, pcs, remotes } = harness('alice');
			await mesh.open(false);
			await mesh.handle('bob', { type: 'join' });

			pcs[0].connectionState = 'disconnected';
			pcs[0].onconnectionstatechange?.();
			expect(mesh.peers).toEqual(['bob']); // not dropped immediately

			vi.advanceTimersByTime(DISCONNECT_GRACE_MS);
			expect(mesh.peers).toEqual([]);
			expect(remotes.at(-1)).toEqual({ uid: 'bob', stream: null });
		} finally {
			vi.useRealTimers();
		}
	});

	it('does not drop the peer if the connection recovers before the grace period elapses', async () => {
		vi.useFakeTimers();
		try {
			const { mesh, pcs } = harness('alice');
			await mesh.open(false);
			await mesh.handle('bob', { type: 'join' });

			pcs[0].connectionState = 'disconnected';
			pcs[0].onconnectionstatechange?.();
			pcs[0].connectionState = 'connected'; // recovered before the timer fires

			vi.advanceTimersByTime(DISCONNECT_GRACE_MS);
			expect(mesh.peers).toEqual(['bob']);
		} finally {
			vi.useRealTimers();
		}
	});

	it('drops immediately on failed, without waiting for the grace period', async () => {
		const { mesh, pcs } = harness('alice');
		await mesh.open(false);
		await mesh.handle('bob', { type: 'join' });

		pcs[0].connectionState = 'failed';
		pcs[0].onconnectionstatechange?.();

		expect(mesh.peers).toEqual([]);
	});
});

describe('CallMesh.open camera fallback', () => {
	/** a device with a working mic and no camera: any video constraint throws NotFoundError */
	const no_camera = async (c: MediaStreamConstraints) => {
		if (c.video) {
			const e = new Error('Requested device not found');
			e.name = 'NotFoundError';
			throw e;
		}
		return fakeStream().stream;
	};

	it('falls back to an audio-only call when the camera is missing', async () => {
		const { mesh } = harness('alice', { getMedia: no_camera });

		const stream = await mesh.open(true);

		expect(stream.getAudioTracks()).toHaveLength(1);
		expect(stream.getVideoTracks()).toHaveLength(0);
		expect(mesh.active).toBe(true);
	});

	it('rethrows when the mic fails too, so the page can name the cause', async () => {
		const denied = async () => {
			const e = new Error('denied');
			e.name = 'NotAllowedError';
			throw e;
		};
		const { mesh } = harness('alice', { getMedia: denied });

		await expect(mesh.open(true)).rejects.toMatchObject({ name: 'NotAllowedError' });
		expect(mesh.active).toBe(false);
	});
});

describe('media_error', () => {
	it('a cancelled call reads as the call ended', () => {
		expect(media_error(Object.assign(new Error('call_ended'), { name: 'call_ended' }))).toBe(
			'the call ended.'
		);
	});
});

describe('CallMesh video tuning', () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	it('open asks for 960x540 at 24 fps and marks video as motion', async () => {
		const getMedia = vi.fn(av_media);
		const { mesh } = harness('alice', { getMedia });

		const stream = await mesh.open(true);

		expect(getMedia.mock.calls[0][0]).toEqual({
			audio: true,
			video: expect.objectContaining({
				width: { ideal: 960, max: 960 },
				height: { ideal: 540, max: 540 },
				frameRate: { ideal: 24, max: 24 }
			})
		});
		expect(stream.getVideoTracks()[0].contentHint).toBe('motion');
	});

	it('an audio-only call starts no stats timer', async () => {
		const { mesh } = harness('alice');
		await mesh.open(false);
		expect(vi.getTimerCount()).toBe(0);
	});

	it('codec order is AV1, then VP9, then H264, keeping every entry', async () => {
		const pcs: FakePC[] = [];
		const { mesh } = harness('alice', {
			makePC: (config) => {
				const pc = new FakePC(config);
				pc.transceivers.push({
					receiver: { track: { kind: 'video' } },
					setCodecPreferences: vi.fn(() => {
						pc.log.push('setCodecPreferences');
					})
				});
				pcs.push(pc);
				return pc as unknown as RTCPeerConnection;
			}
		});
		await mesh.open(false);
		await mesh.invite('bob');

		expect(pcs[0].transceivers[0].setCodecPreferences).toHaveBeenCalledWith([
			AV1,
			VP9,
			H264_A,
			H264_B,
			VP8,
			RTX
		]);
		expect(pcs[0].log).toEqual(['setCodecPreferences', 'createOffer']);
	});

	it('one peer gets 400 kbps at scale 1 and 24 fps; audio sender untouched', async () => {
		const { mesh, pcs } = harness('alice', { getMedia: av_media });
		await mesh.open(true);
		await mesh.invite('bob');

		expect(last_encoding(video_of(pcs[0]))).toMatchObject({
			maxBitrate: 400_000,
			scaleResolutionDownBy: 1,
			maxFramerate: 24
		});
		expect(audio_of(pcs[0]).setParameters).not.toHaveBeenCalled();
	});

	it('empty encodings are retried on the next tick', async () => {
		const pcs: FakePC[] = [];
		const { mesh } = harness('alice', {
			getMedia: av_media,
			makePC: (config) => {
				const pc = new FakePC(config);
				pc.params_queue.push({ encodings: [] });
				pcs.push(pc);
				return pc as unknown as RTCPeerConnection;
			}
		});
		await mesh.open(true);
		await mesh.invite('bob');
		expect(video_of(pcs[0]).setParameters).not.toHaveBeenCalled();

		await vi.advanceTimersByTimeAsync(2000);

		expect(last_encoding(video_of(pcs[0]))).toMatchObject({ maxBitrate: 400_000 });
	});

	it('room of three remote peers gets 133333 at scale 2, then 200000 after one leaves', async () => {
		const { mesh, pcs } = harness('alice', { getMedia: av_media });
		await mesh.open(true);
		await mesh.invite('bob');
		await mesh.invite('carol');
		await mesh.invite('dave');

		for (const pc of pcs) {
			expect(last_encoding(video_of(pc))).toMatchObject({
				maxBitrate: 133_333,
				scaleResolutionDownBy: 2
			});
		}

		await mesh.handle('bob', { type: 'bye' });
		await vi.advanceTimersByTimeAsync(0);

		for (const pc of pcs.slice(1)) {
			expect(last_encoding(video_of(pc))).toMatchObject({
				maxBitrate: 200_000,
				scaleResolutionDownBy: 1
			});
		}
	});

	it('low bandwidth downshifts to 150 kbps at scale 2, and recovery needs six healthy seconds', async () => {
		const { mesh, pcs } = harness('alice', { getMedia: av_media });
		await mesh.open(true);
		await mesh.invite('bob');

		const f = feed(pcs[0]);

		await vi.advanceTimersByTimeAsync(4000);
		expect(last_encoding(video_of(pcs[0]))).toMatchObject({
			maxBitrate: 150_000,
			scaleResolutionDownBy: 2
		});

		f.bw = 600_000;
		await vi.advanceTimersByTimeAsync(4000); // healthy streak starts at the first good tick (t=6s)
		expect(last_encoding(video_of(pcs[0]))).toMatchObject({ maxBitrate: 150_000 });

		await vi.advanceTimersByTimeAsync(4000); // six healthy seconds have passed
		expect(last_encoding(video_of(pcs[0]))).toMatchObject({
			maxBitrate: 400_000,
			scaleResolutionDownBy: 1
		});
	});

	it('a loss downshift still happens without a bitrate report', async () => {
		const { mesh, pcs } = harness('alice', { getMedia: av_media });
		await mesh.open(true);
		await mesh.invite('bob');
		no_bitrate_feed(pcs[0], (n) => (n >= 2 ? 20 : 0));

		await vi.advanceTimersByTimeAsync(4000); // tick A baselines, tick A+2s sees loss 0.2

		expect(last_encoding(video_of(pcs[0]))).toMatchObject({
			maxBitrate: 150_000,
			scaleResolutionDownBy: 2
		});
	});

	it('a missing bitrate report does not block recovery', async () => {
		const { mesh, pcs } = harness('alice', { getMedia: av_media });
		await mesh.open(true);
		await mesh.invite('bob');
		no_bitrate_feed(pcs[0], (n) => (n >= 2 ? 20 : 0));

		await vi.advanceTimersByTimeAsync(2000); // tick A: baseline only
		await vi.advanceTimersByTimeAsync(2000); // A+2s: loss 0.2
		expect(last_encoding(video_of(pcs[0]))).toMatchObject({
			maxBitrate: 150_000,
			scaleResolutionDownBy: 2
		});

		await vi.advanceTimersByTimeAsync(2000); // A+4s: loss 0, healthy from here
		await vi.advanceTimersByTimeAsync(4000); // A+8s: 4 s healthy
		expect(last_encoding(video_of(pcs[0]))).toMatchObject({ maxBitrate: 150_000 });

		await vi.advanceTimersByTimeAsync(2000); // A+10s: 6 s healthy
		expect(last_encoding(video_of(pcs[0]))).toMatchObject({
			maxBitrate: 400_000,
			scaleResolutionDownBy: 1
		});
	});

	it('bandwidth comes from the transport-selected pair, not the last nominated pair', async () => {
		const { mesh, pcs } = harness('alice', { getMedia: av_media });
		await mesh.open(true);
		await mesh.invite('bob');
		pcs[0].getStats.mockImplementation(
			async () =>
				new Map<string, unknown>([
					['t', { id: 't', type: 'transport', selectedCandidatePairId: 'p2' }],
					[
						'p2',
						{
							id: 'p2',
							type: 'candidate-pair',
							nominated: true,
							state: 'succeeded',
							availableOutgoingBitrate: 600_000
						}
					],
					[
						'p1',
						{
							id: 'p1',
							type: 'candidate-pair',
							nominated: true,
							state: 'succeeded',
							availableOutgoingBitrate: 100_000
						}
					],
					['o', { id: 'o', type: 'outbound-rtp', kind: 'video', transportId: 't', packetsSent: 0 }]
				])
		);

		for (let i = 0; i < 3; i++) await vi.advanceTimersByTimeAsync(2000);

		expect(last_encoding(video_of(pcs[0]))).toMatchObject({
			maxBitrate: 400_000,
			scaleResolutionDownBy: 1
		});
	});

	it('a repeated remote report never counts as healthy', async () => {
		const { mesh, pcs } = harness('alice', { getMedia: av_media });
		await mesh.open(true);
		await mesh.invite('bob');
		const f = feed(pcs[0]);

		await vi.advanceTimersByTimeAsync(4000); // low
		expect(last_encoding(video_of(pcs[0]))).toMatchObject({ maxBitrate: 150_000 });
		const before = writes(video_of(pcs[0])).length;

		f.bw = 600_000;
		f.remote_fresh = false; // the remote report stops moving while our packets keep going out
		await vi.advanceTimersByTimeAsync(12_000);

		expect(writes(video_of(pcs[0])).slice(before)).not.toContain(400_000);
	});

	it('a failed stats read breaks the healthy streak', async () => {
		const { mesh, pcs } = harness('alice', { getMedia: av_media });
		await mesh.open(true);
		await mesh.invite('bob');
		const f = feed(pcs[0]);

		await vi.advanceTimersByTimeAsync(4000); // low
		f.bw = 600_000;
		await vi.advanceTimersByTimeAsync(4000); // healthy from t=6s
		f.fail = true;
		await vi.advanceTimersByTimeAsync(2000); // the failed read at t=10s breaks the streak
		f.fail = false;
		await vi.advanceTimersByTimeAsync(6000); // healthy again from t=12s: 4 s in at t=16s
		expect(last_encoding(video_of(pcs[0]))).toMatchObject({ maxBitrate: 150_000 });

		await vi.advanceTimersByTimeAsync(2000); // six healthy seconds at t=18s
		expect(last_encoding(video_of(pcs[0]))).toMatchObject({
			maxBitrate: 400_000,
			scaleResolutionDownBy: 1
		});
	});

	it('ending video and resuming it restarts the healthy streak', async () => {
		const { mesh, pcs } = harness('alice', { getMedia: av_media });
		await mesh.open(true);
		await mesh.invite('bob');
		const f = feed(pcs[0]);

		await vi.advanceTimersByTimeAsync(4000); // low
		f.bw = 600_000;
		await vi.advanceTimersByTimeAsync(4000); // healthy from t=6s
		await mesh.setVideo(false);
		await vi.advanceTimersByTimeAsync(2000); // ticks with no live video sender at t=10s break the streak
		f.ssrc = 2; // the resumed video is a new stream
		await mesh.setVideo(true);

		await vi.advanceTimersByTimeAsync(8000); // healthy from t=14s (the resume tick at t=12s only resets the baseline): 4 s in at t=18s
		expect(last_encoding(video_of(pcs[0]))).toMatchObject({ maxBitrate: 150_000 });

		await vi.advanceTimersByTimeAsync(2000); // six healthy seconds at t=20s
		expect(last_encoding(video_of(pcs[0]))).toMatchObject({
			maxBitrate: 400_000,
			scaleResolutionDownBy: 1
		});
	});

	it('video off then on with the same ssrc restarts the healthy streak', async () => {
		const { mesh, pcs } = harness('alice', { getMedia: vi.fn(av_media) });
		await mesh.open(true);
		await mesh.invite('bob');
		const f = feed(pcs[0]);

		await vi.advanceTimersByTimeAsync(4000); // low
		const before = writes(video_of(pcs[0])).length;
		f.bw = 600_000;
		await vi.advanceTimersByTimeAsync(4000); // healthy from t=6s
		await mesh.setVideo(false);
		await mesh.setVideo(true); // a new track, same outbound ssrc

		await vi.advanceTimersByTimeAsync(4000);
		expect(writes(video_of(pcs[0])).slice(before)).not.toContain(400_000);

		await vi.advanceTimersByTimeAsync(4000);
		expect(last_encoding(video_of(pcs[0]))).toMatchObject({
			maxBitrate: 400_000,
			scaleResolutionDownBy: 1
		});
	});

	it('a stats result for a replaced track is ignored', async () => {
		const { mesh, pcs } = harness('alice', { getMedia: vi.fn(av_media) });
		await mesh.open(true);
		await mesh.invite('bob');
		const f = feed(pcs[0]);

		await vi.advanceTimersByTimeAsync(4000); // low
		const real = pcs[0].getStats.getMockImplementation()!;
		let release!: (r: Map<string, unknown>) => void;
		pcs[0].getStats.mockImplementationOnce(() => new Promise((r) => (release = r)));
		await vi.advanceTimersByTimeAsync(2000); // a tick samples the old track; its stats stay pending
		await mesh.setVideo(false);
		await mesh.setVideo(true); // a new track, same outbound ssrc

		f.bw = 600_000;
		release((await real()) as Map<string, unknown>); // resolved at R, a 2000 ms tick boundary
		await vi.advanceTimersByTimeAsync(0);
		await vi.advanceTimersByTimeAsync(6000); // R+6s: a stale accept would have recovered here
		expect(last_encoding(video_of(pcs[0]))).toMatchObject({
			maxBitrate: 150_000,
			scaleResolutionDownBy: 2
		});

		await vi.advanceTimersByTimeAsync(2000); // R+8s: the streak started at R+2s
		expect(last_encoding(video_of(pcs[0]))).toMatchObject({
			maxBitrate: 400_000,
			scaleResolutionDownBy: 1
		});
	});

	it('a hangup during the final parameter write rejects setVideo with call_ended', async () => {
		const getMedia = vi.fn((c: MediaStreamConstraints) =>
			c.video ? av_media(c) : Promise.resolve(fakeStream().stream)
		);
		const { mesh, pcs } = harness('alice', { getMedia });
		await mesh.open(false);
		await mesh.invite('bob');
		// the offer's write sees no encodings yet and defers, so the held write is the final one
		pcs[0].params_queue.push({ encodings: [] });
		let release!: () => void;
		pcs[0].hold_next_params = new Promise<void>((r) => (release = r));

		const p = mesh.setVideo(true);
		p.catch(() => {});
		const written = () => pcs[0].senders.some((s) => s.setParameters.mock.calls.length > 0);
		for (let i = 0; i < 100 && !written(); i++) await vi.advanceTimersByTimeAsync(0);
		expect(written()).toBe(true);

		mesh.hangup();
		release();
		await expect(p).rejects.toThrow('call_ended');
	});

	it('an unchanged sender is not written again', async () => {
		const { mesh, pcs } = harness('alice', { getMedia: av_media });
		await mesh.open(true);
		await mesh.invite('bob');
		expect(video_of(pcs[0]).setParameters).toHaveBeenCalledTimes(1);

		await vi.advanceTimersByTimeAsync(10_000);

		expect(video_of(pcs[0]).setParameters).toHaveBeenCalledTimes(1);
	});

	it('parameter writes run one at a time and the last budget wins', async () => {
		const { mesh, pcs } = harness('alice', { getMedia: av_media });
		await mesh.open(true);
		await mesh.invite('bob');
		await mesh.invite('carol');
		await mesh.invite('dave');
		const bob = video_of(pcs[0]);
		const base = bob.setParameters.mock.calls.length;

		let release!: () => void;
		bob.setParameters.mockImplementationOnce(
			() => new Promise<void>((resolve) => (release = () => resolve()))
		);
		await mesh.handle('carol', { type: 'bye' }); // first write for bob pends on the gate
		await mesh.handle('dave', { type: 'bye' }); // second write for bob must queue behind it
		await vi.advanceTimersByTimeAsync(0);
		expect(bob.setParameters.mock.calls.length).toBe(base + 1);

		release();
		await vi.advanceTimersByTimeAsync(0);
		expect(bob.setParameters.mock.calls.length).toBe(base + 2);
		expect(last_encoding(bob)).toMatchObject({ maxBitrate: 400_000, scaleResolutionDownBy: 1 });
	});

	it('a capture that resolves after hangup starts no timer and stops its tracks', async () => {
		let release!: (s: MediaStream) => void;
		const getMedia = vi.fn(() => new Promise<MediaStream>((r) => (release = r)));
		const { mesh } = harness('alice', { getMedia });

		const p = mesh.open(true);
		p.catch(() => {});
		mesh.hangup();

		const { stream, tracks } = fakeStream();
		tracks.push(track('video'));
		release(stream);

		await expect(p).rejects.toThrow('call_ended');
		expect(tracks[1].stop).toHaveBeenCalled();
		expect(vi.getTimerCount()).toBe(0);
	});

	it('hangup during a failed video request does not start a second capture', async () => {
		let reject!: (e: unknown) => void;
		const getMedia = vi
			.fn(async (_c: MediaStreamConstraints) => fakeStream().stream)
			.mockImplementationOnce(() => new Promise<MediaStream>((_, rej) => (reject = rej)));
		const { mesh } = harness('alice', { getMedia });

		const p = mesh.open(true);
		p.catch(() => {});
		mesh.hangup();
		reject(Object.assign(new Error('denied'), { name: 'NotAllowedError' }));

		await expect(p).rejects.toThrow('call_ended');
		expect(getMedia).toHaveBeenCalledTimes(1);
	});

	it('a video toggle cancelled by hangup rejects and stops the new track', async () => {
		const getMedia = vi.fn(async (_c: MediaStreamConstraints) => fakeStream().stream);
		const { mesh } = harness('alice', { getMedia });
		await mesh.open(false);

		let release!: (s: MediaStream) => void;
		getMedia.mockImplementationOnce(() => new Promise<MediaStream>((r) => (release = r)));
		const p = mesh.setVideo(true);
		p.catch(() => {});
		mesh.hangup();

		const vtrack = track('video');
		release({
			getTracks: () => [vtrack],
			getVideoTracks: () => [vtrack],
			getAudioTracks: () => []
		} as unknown as MediaStream);

		await expect(p).rejects.toThrow('call_ended');
		expect(vtrack.stop).toHaveBeenCalled();
	});

	it('hangup stops the stats timer', async () => {
		const { mesh, pcs } = harness('alice', { getMedia: av_media });
		await mesh.open(true);
		await mesh.invite('bob');
		await vi.advanceTimersByTimeAsync(2000);
		expect(pcs[0].getStats).toHaveBeenCalled();

		mesh.hangup();
		const calls = pcs[0].getStats.mock.calls.length;
		await vi.advanceTimersByTimeAsync(10_000);

		expect(pcs[0].getStats.mock.calls.length).toBe(calls);
		expect(vi.getTimerCount()).toBe(0);
	});

	it('rejected stats do not throw out of the timer', async () => {
		const { mesh, pcs } = harness('alice', { getMedia: av_media });
		await mesh.open(true);
		await mesh.invite('bob');
		pcs[0].getStats.mockRejectedValue(new Error('stats gone'));

		await vi.advanceTimersByTimeAsync(2000);

		expect(pcs[0].getStats).toHaveBeenCalled();
	});
});
