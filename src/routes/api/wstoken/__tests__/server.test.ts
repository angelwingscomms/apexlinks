import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('$env/dynamic/private', () => ({
	env: { SECRET: 'test-secret', WS_ORIGIN: 'wss://ws.example.com' }
}));
vi.mock('$app/environment', () => ({ dev: false }));
vi.mock('$lib/server/hub_client', () => ({ assert_session_current: vi.fn() }));
const { freshMock } = vi.hoisted(() => ({ freshMock: vi.fn() }));
vi.mock('$lib/server/vectors', () => ({ fresh_vector: freshMock }));
vi.mock('$lib/server/device', () => ({
	ensure_device_session: vi.fn(async () => ({ id: 'g1', username: 'g1' }))
}));

import { GET, POST } from '../+server';

beforeEach(() => {
	vi.useFakeTimers();
	vi.setSystemTime(new Date('2026-06-01T00:00:00Z'));
});

describe('GET /api/wstoken', () => {
	it('returns HMAC token, uid, 5-min exp; no credentials in ws URL', async () => {
		const res = await GET({
			locals: { user: { id: 'u1', username: 'ada' } }
		} as never);
		const body = await res.json();
		expect(body).toHaveProperty('t');
		expect(body.uid).toBe('u1');
		expect(body.exp).toBeGreaterThan(Date.now());
		expect(body.exp).toBeLessThan(Date.now() + 310_000);
		expect(body.ws).toBe('wss://ws.example.com/ws');
		expect(body.match).toBe('wss://ws.example.com/match');
		expect(body.ws).not.toContain('u1');
		expect(body.match).not.toContain('t=');
	});

	it('returns a 64-char hex token', async () => {
		const res = await GET({
			locals: { user: { id: 'u1', username: 'a' } }
		} as never);
		const body = await res.json();
		expect(body.t).toMatch(/^[0-9a-f]{64}$/);
	});

	it('401s when not signed in', async () => {
		await expect(GET({ locals: { user: null } } as never)).rejects.toMatchObject({ status: 401 });
	});
});

describe('POST /api/wstoken', () => {
	it('refreshes the vector before handing out the token', async () => {
		freshMock.mockResolvedValue([0.1]);
		const res = await POST({ locals: {} } as never);
		expect(freshMock).toHaveBeenCalledWith(expect.anything(), 'g1');
		expect((await res.json()).uid).toBe('g1');
	});

	it('never waits more than two seconds on a slow model', async () => {
		freshMock.mockReturnValue(new Promise(() => {}));
		const pending = POST({ locals: {} } as never);
		await vi.advanceTimersByTimeAsync(2000);
		expect((await (await pending).json()).uid).toBe('g1');
	});
});
