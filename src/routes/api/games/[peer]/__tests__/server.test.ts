import { describe, it, expect, vi, beforeEach } from 'vitest';

const { sendMsgMock, getUserMock, retrieveOneMock, guardMock, ensureDeviceSessionMock } =
	vi.hoisted(() => ({
		sendMsgMock: vi.fn(),
		getUserMock: vi.fn(),
		retrieveOneMock: vi.fn(),
		guardMock: vi.fn(),
		ensureDeviceSessionMock: vi.fn()
	}));

vi.mock('$env/dynamic/private', () => ({ env: {} }));
vi.mock('$lib/server/chat', async () => {
	const actual = await vi.importActual<typeof import('$lib/server/chat')>('$lib/server/chat');
	return { ...actual, send_msg: sendMsgMock };
});
vi.mock('$lib/server/user', () => ({ get_user: getUserMock }));
vi.mock('$lib/server/qdrant', async () => {
	const actual = await vi.importActual<typeof import('$lib/server/qdrant')>('$lib/server/qdrant');
	return { ...actual, retrieve_one: retrieveOneMock };
});
vi.mock('$lib/server/rl', () => ({ guard: guardMock }));
vi.mock('$lib/server/device', () => ({ ensure_device_session: ensureDeviceSessionMock }));
vi.mock('$lib/server/hub_client', async () => {
	const actual =
		await vi.importActual<typeof import('$lib/server/hub_client')>('$lib/server/hub_client');
	return { ...actual, assert_session_current: vi.fn() };
});

import { POST } from '../+server';
import { card_at } from '$lib/games';

let bg: Promise<unknown>[] = [];
let relays: Record<string, unknown>[] = [];
const ws = () => ({
	fetch: vi.fn(async (url: string, init: { body: string }) => {
		if (String(url).includes('/relay')) relays.push(JSON.parse(init.body));
		return new Response('{}', { status: 200 });
	})
});

function event(body: unknown, peer = 'bob', uid: string | null = 'ada') {
	return {
		params: { peer },
		request: new Request('https://x/api/games/bob', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(body)
		}),
		locals: {
			user: uid ? { id: uid, username: 'ada' } : null,
			x2_ws: ws(),
			bg: (p: Promise<unknown>) => bg.push(p)
		},
		platform: undefined
	} as unknown as Parameters<typeof POST>[0];
}

beforeEach(() => {
	vi.clearAllMocks();
	bg = [];
	relays = [];
	guardMock.mockResolvedValue(undefined);
	ensureDeviceSessionMock.mockResolvedValue(null);
	getUserMock.mockResolvedValue({ s: 'u', u: 'bob' });
	retrieveOneMock.mockResolvedValue(null);
	sendMsgMock.mockImplementation(async (_env, f, t, d) => ({ ...d, f, t, x: d.text, d: 1 }));
});

describe('POST /api/games/[peer]', () => {
	it('needs someone to deal as', async () => {
		await expect(POST(event({ g: 'n', n: 0 }, 'bob', null))).rejects.toMatchObject({
			status: 401
		});
	});

	it('refuses an unknown game or a bad card number', async () => {
		await expect(POST(event({ g: 't', n: 0 }))).rejects.toMatchObject({ status: 400 });
		await expect(POST(event({ g: 'n', n: -1 }))).rejects.toMatchObject({ status: 400 });
		await expect(POST(event({ g: 'n', n: 1.5 }))).rejects.toMatchObject({ status: 400 });
	});

	it('refuses a game with yourself', async () => {
		await expect(POST(event({ g: 'n', n: 0 }, 'ada'))).rejects.toMatchObject({ status: 400 });
	});

	it('deals the conversation card as a message and relays it once', async () => {
		const res = await POST(event({ g: 'q', n: 3 }));
		await Promise.all(bg);
		const card = card_at('q', 'ada|bob', 3);
		const draft = sendMsgMock.mock.calls[0][3];
		expect(draft).toMatchObject({ text: card.x, gc: { g: 'q', n: 3 } });
		expect(draft.id).toMatch(/^[0-9a-f-]{36}$/);
		expect(relays).toHaveLength(1);
		expect(relays[0]).toMatchObject({ to: 'bob', text: card.x, gc: { g: 'q', n: 3 } });
		expect((await res.json()).m).toMatchObject({ x: card.x, gc: { g: 'q', n: 3 } });
	});

	it('a second tap on the same card sends nothing', async () => {
		retrieveOneMock.mockResolvedValue({ id: 'x', payload: { s: 'm' } });
		const res = await POST(event({ g: 'n', n: 2 }));
		await Promise.all(bg);
		expect((await res.json()).m.dup).toBe(true);
		expect(sendMsgMock).not.toHaveBeenCalled();
		expect(relays).toHaveLength(0);
	});
});
