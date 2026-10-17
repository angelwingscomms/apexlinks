import { describe, it, expect, vi, beforeEach } from 'vitest';

const { saveProfileMock, ensureDeviceSessionMock } = vi.hoisted(() => ({
	saveProfileMock: vi.fn(),
	ensureDeviceSessionMock: vi.fn()
}));

vi.mock('$env/dynamic/private', () => ({ env: {} }));
vi.mock('$lib/server/profile', () => ({ save_profile: saveProfileMock }));
vi.mock('$lib/server/device', () => ({ ensure_device_session: ensureDeviceSessionMock }));
vi.mock('$lib/server/user', () => ({ get_user: vi.fn(), patch_user: vi.fn() }));
vi.mock('$lib/server/qdrant', () => ({ ensure: vi.fn() }));

import { POST } from '../+server';

const event = (body: unknown, user: { id: string; username: string } | null) =>
	({
		request: new Request('https://x/api/profile', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(body)
		}),
		locals: { user },
		platform: undefined,
		cookies: {},
		getClientAddress: () => '1.2.3.4'
	}) as unknown as Parameters<typeof POST>[0];

beforeEach(() => {
	vi.clearAllMocks();
	saveProfileMock.mockResolvedValue(undefined);
	ensureDeviceSessionMock.mockResolvedValue(null);
});

describe('POST /api/profile', () => {
	it('lets a first-time visitor save who they are on a fresh guest account', async () => {
		ensureDeviceSessionMock.mockResolvedValue({ id: 'guest1', username: 'guest1' });
		const res = await POST(event({ about: 'i like long walks' }, null));
		expect(res.status).toBe(200);
		expect(saveProfileMock).toHaveBeenCalledWith(
			expect.anything(),
			'guest1',
			expect.objectContaining({ about: 'i like long walks' })
		);
	});

	it('is a 401 only when no account can be made', async () => {
		await expect(POST(event({ about: 'x' }, null))).rejects.toMatchObject({ status: 401 });
	});

	it('turns a taken username into a 400 the page can show', async () => {
		saveProfileMock.mockRejectedValue(new Error('username_taken'));
		await expect(
			POST(event({ username: 'ada' }, { id: 'u1', username: 'bob' }))
		).rejects.toMatchObject({ status: 400 });
	});
});
