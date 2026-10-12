import { describe, it, expect, vi, beforeEach } from 'vitest';

const { addMock, searchMock, guardMock, ensureDeviceSessionMock } = vi.hoisted(() => ({
	addMock: vi.fn(),
	searchMock: vi.fn(),
	guardMock: vi.fn(),
	ensureDeviceSessionMock: vi.fn()
}));

vi.mock('$env/dynamic/private', () => ({ env: {} }));
vi.mock('$lib/server/whatsapp', async () => {
	const actual =
		await vi.importActual<typeof import('$lib/server/whatsapp')>('$lib/server/whatsapp');
	return { ...actual, add_wa: addMock, search_wa: searchMock };
});
vi.mock('$lib/server/device', () => ({ ensure_device_session: ensureDeviceSessionMock }));
vi.mock('$lib/server/rl', () => ({ guard: guardMock }));

import { GET, POST } from '../+server';
import { WaError } from '$lib/server/whatsapp';

const locals = (uid: string) => ({ user: uid ? { id: uid, username: 'Me' } : null });

const get = (q: string) =>
	GET({
		url: new URL(`https://x/api/whatsapp?q=${q}`),
		locals: { user: null, device_id: 'dev1' },
		platform: undefined
	} as unknown as Parameters<typeof GET>[0]);

const post = (body: unknown, uid = 'me') =>
	POST({
		request: new Request('https://x/api/whatsapp', { method: 'POST', body: JSON.stringify(body) }),
		locals: locals(uid),
		platform: undefined,
		cookies: {},
		getClientAddress: () => '1.2.3.4'
	} as unknown as Parameters<typeof POST>[0]);

beforeEach(() => {
	vi.clearAllMocks();
	searchMock.mockResolvedValue([]);
	ensureDeviceSessionMock.mockResolvedValue(null);
});

describe('GET /api/whatsapp', () => {
	it('returns the search results as an array, rate-limited by device when signed out', async () => {
		const res = await get('running');
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual([]);
		expect(searchMock).toHaveBeenCalledWith(expect.anything(), 'running');
		expect(guardMock).toHaveBeenCalledWith(undefined, 'RL_SEARCH', 'dev1');
	});
});

describe('POST /api/whatsapp', () => {
	it('401s with no session at all', async () => {
		await expect(post({}, '')).rejects.toMatchObject({ status: 401 });
	});

	it('201s a new link under RL_POST', async () => {
		addMock.mockResolvedValue({ u: 'https://chat.whatsapp.com/x', n: 'g', a: '', d: 1 });
		const res = await post({ u: 'x', n: 'g' });
		expect(res.status).toBe(201);
		expect(guardMock).toHaveBeenCalledWith(undefined, 'RL_POST', 'me');
		expect(addMock).toHaveBeenCalledWith(expect.anything(), 'me', { u: 'x', n: 'g' });
	});

	it.each([
		['bad_link', 400],
		['name_required', 400],
		['already_listed', 409],
		['embed_failed', 503]
	])('maps %s to %i', async (m, status) => {
		addMock.mockRejectedValue(new WaError(m));
		await expect(post({ u: 'x', n: 'g' })).rejects.toMatchObject({ status });
	});
});
