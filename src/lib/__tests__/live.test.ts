import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { LiveSession } from '../live';

class FakeWS {
	static OPEN = 1;
	static last: FakeWS;
	readyState = 1;
	sent: Record<string, unknown>[] = [];
	onopen: (() => void) | null = null;
	onmessage: ((ev: { data: string }) => void) | null = null;
	onerror: unknown;
	onclose: unknown;
	constructor() {
		FakeWS.last = this;
	}
	send(raw: string) {
		this.sent.push(JSON.parse(raw));
	}
	close() {}
}

class FakeAudio {
	audioWorklet = { addModule: async () => {} };
	destination = {};
	createMediaStreamSource() {
		return { connect: () => {} };
	}
	createGain() {
		return { gain: { value: 0 }, connect: () => ({}) };
	}
	close() {
		return Promise.resolve();
	}
}

let posts: unknown[];

beforeEach(() => {
	posts = [];
	vi.useFakeTimers();
	vi.stubGlobal('WebSocket', FakeWS);
	vi.stubGlobal('AudioContext', FakeAudio);
	vi.stubGlobal(
		'AudioWorkletNode',
		class {
			port = { onmessage: null, close: () => {} };
			connect() {
				return { connect: () => {} };
			}
		}
	);
	vi.stubGlobal('navigator', {
		mediaDevices: { getUserMedia: async () => ({ getTracks: () => [], getAudioTracks: () => [] }) }
	});
	vi.stubGlobal(
		'fetch',
		vi.fn(async (url: string, init?: RequestInit) => {
			if (url.startsWith('/api/bot/live'))
				return Response.json({ provider: 'gemini', token: 't', model: 'm' });
			posts.push(JSON.parse(init!.body as string));
			return Response.json({ a: 'i think honesty beats comfort' });
		})
	);
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

async function live(provider: 'gemini' | 'grok', onlearn = vi.fn()) {
	const s = new LiveSession({ onsaid: () => {}, onstate: () => {}, onerr: () => {}, onlearn });
	await s.start(provider);
	FakeWS.last.onopen!();
	return { s, ws: FakeWS.last, onlearn };
}

const frame = (ws: FakeWS, m: unknown) => ws.onmessage!({ data: JSON.stringify(m) });

describe('learn tool calls', () => {
	it('gemini: answers the call at once with the same id', async () => {
		const { ws } = await live('gemini');
		await frame(ws, {
			toolCall: { functionCalls: [{ id: 'c1', name: 'learn', args: { fact: 'likes rain' } }] }
		});
		await vi.advanceTimersByTimeAsync(0);
		expect(ws.sent.at(-1)).toEqual({
			toolResponse: {
				functionResponses: [{ id: 'c1', name: 'learn', response: { result: 'saved' } }]
			}
		});
	});

	it('grok: returns a function_call_output, then asks the model to go on', async () => {
		const { ws } = await live('grok');
		await frame(ws, {
			type: 'response.function_call_arguments.done',
			name: 'learn',
			call_id: 'k1',
			arguments: '{"fact":"likes rain"}'
		});
		await vi.advanceTimersByTimeAsync(0);
		expect(ws.sent.slice(-2)).toEqual([
			{
				type: 'conversation.item.create',
				item: { type: 'function_call_output', call_id: 'k1', output: '{"result":"saved"}' }
			},
			{ type: 'response.create' }
		]);
	});

	it('posts what it learned in one batch after 20 s and hands back the description', async () => {
		const { ws, onlearn } = await live('gemini');
		for (const fact of ['likes rain', 'hates small talk'])
			await frame(ws, {
				toolCall: { functionCalls: [{ id: fact, name: 'learn', args: { fact } }] }
			});
		expect(posts).toHaveLength(0);
		await vi.advanceTimersByTimeAsync(20_000);
		expect(posts).toEqual([{ facts: ['likes rain', 'hates small talk'] }]);
		expect(onlearn).toHaveBeenCalledWith('i think honesty beats comfort');
	});
});
