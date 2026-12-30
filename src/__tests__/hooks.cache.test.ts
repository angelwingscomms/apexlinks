import { describe, it, expect, vi, beforeEach } from 'vitest';

const { decodeMock } = vi.hoisted(() => ({ decodeMock: vi.fn() }));
vi.mock('$env/dynamic/private', () => ({ env: { SECRET: 's' } }));
vi.mock('$app/environment', () => ({ dev: false, building: false }));
vi.mock('$lib/server/session', () => ({
	decode_session: decodeMock,
	decode_device_id: vi.fn(async () => null),
	sign_device_id: vi.fn(async () => 'd.sig')
}));
import { handle } from '../hooks.server';

const set = vi.fn();
const run = (path: string, { data = false, session = '', headers = {}, method = 'GET' } = {}) =>
	handle({
		event: {
			request: new Request(`https://x${path}`, { method, headers: { origin: 'https://x' } }),
			url: new URL(`https://x${path}`),
			route: { id: path },
			isDataRequest: data,
			cookies: { get: (k: string) => (k === 'session' ? session : undefined), set, delete: vi.fn() },
			locals: {}
		} as never,
		resolve: async () => new Response('', { headers })
	});

beforeEach(() => {
	vi.clearAllMocks();
	decodeMock.mockResolvedValue(null);
});

describe('signed-out clicks', () => {
	it('sends a click into a private page to sign in', async () => {
		for (const p of ['/chats', '/me', '/chat/abc', '/admin'])
			await expect(run(p, { data: true })).rejects.toMatchObject({
				status: 302,
				location: `/login?next=${encodeURIComponent(p)}`
			});
	});
	it('lets a click into an open page through', async () => {
		for (const p of ['/', '/services', '/rooms', '/~room', '/@ada', '/blog/x'])
			expect((await run(p, { data: true })).status).toBe(200);
	});
	it('lets someone signed in through', async () => {
		decodeMock.mockResolvedValue({ user: { id: 'u' }, v: 0, pin: 0 });
		expect((await run('/chats', { data: true, session: 't' })).status).toBe(200);
	});
});

describe('what a browser may keep', () => {
	it('keeps static pages, and only until a cookie changes', async () => {
		const res = await run('/about');
		expect(res.headers.get('cache-control')).toBe('private, max-age=300');
		expect(res.headers.get('vary')).toMatch(/Cookie/);
	});
	it('leaves private pages alone', async () => {
		decodeMock.mockResolvedValue({ user: { id: 'u' }, v: 0, pin: 0 });
		const h = { 'cache-control': 'private, no-store' };
		const res = await run('/chats', { data: true, session: 't', headers: h });
		expect(res.headers.get('cache-control')).toBe('private, no-store');
	});
	it('keeps nothing at all once an app lock is set', async () => {
		decodeMock.mockResolvedValue({ user: { id: 'u' }, v: 0, pin: 3 });
		const h = { 'cache-control': 'private, max-age=60' };
		const res = await run('/lock', { session: 't', headers: h });
		expect(res.headers.get('cache-control')).toBe('private, no-store');
	});
});

describe('device cookie', () => {
	it('is handed out by the api, never by a page', async () => {
		await run('/');
		expect(set).not.toHaveBeenCalled();
		await run('/api/x', { method: 'POST' });
		expect(set).toHaveBeenCalledWith('device_id', 'd.sig', expect.anything());
	});
});
