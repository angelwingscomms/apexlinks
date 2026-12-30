import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const user = vi.hoisted(() => ({
	get_user: vi.fn(),
	patch_user: vi.fn(),
	find_user_by_google_sub: vi.fn(),
	find_user_by_email: vi.fn()
}));
const hub = vi.hoisted(() => ({ hub_sv_bump: vi.fn() }));
vi.mock('../user', () => user);
vi.mock('../hub_client', () => hub);

import { give_token, given, take } from '../give';

const id = '00000000-0000-4000-8000-000000000001';
const env = { SECRET: 'a-test-secret-at-least-32-bytes!' } as never;
const ws = {} as Fetcher;
const shop = { s: 'u', u: 'amina', o: 'local', h: 'hash', m: 'maker@x.com', pn: 'pin' };
const google = { sub: 'g1', email: 'Amina@Gmail.com', picture: 'pic' };

beforeEach(() => {
	vi.resetAllMocks();
	user.get_user.mockResolvedValue(shop);
	user.find_user_by_google_sub.mockResolvedValue(null);
	user.find_user_by_email.mockResolvedValue(null);
	user.patch_user.mockResolvedValue({ ...shop, o: 'google' });
	hub.hub_sv_bump.mockResolvedValue(1);
});
afterEach(() => vi.useRealTimers());

describe('giving a shop away', () => {
	it('opens a link we signed, and no other', async () => {
		const t = await give_token('a-test-secret-at-least-32-bytes!', id);
		expect(await given(env, t)).toMatchObject({ id, u: 'amina' });
		const [a, b, c] = t.split('.');
		const other = '00000000-0000-4000-8000-000000000002';
		for (const bad of [
			'',
			'x',
			`${other}.${b}.${c}`,
			`${a}.${Number(b) + 1}.${c}`,
			`${a}.${b}.${'0'.repeat(64)}`,
			`${t}.x`,
			await give_token('another-secret-another-secret-32', id)
		])
			expect(await given(env, bad)).toBeNull();
	});

	it('runs out after 14 days', async () => {
		vi.useFakeTimers();
		const t = await give_token('a-test-secret-at-least-32-bytes!', id);
		vi.advanceTimersByTime(13.9 * 86_400_000);
		expect(await given(env, t)).not.toBeNull();
		vi.advanceTimersByTime(0.2 * 86_400_000);
		expect(await given(env, t)).toBeNull();
	});

	it('leaves nothing its maker could sign in with, and works once', async () => {
		const t = await give_token('a-test-secret-at-least-32-bytes!', id);
		expect(await take(env, ws, t, google)).toEqual({ id, u: 'amina' });
		expect(hub.hub_sv_bump).toHaveBeenCalledWith(env, ws, id);
		expect(user.patch_user).toHaveBeenCalledWith(env, id, {
			gl: 'g1',
			m: 'amina@gmail.com',
			p: 'pic',
			o: 'google',
			h: undefined,
			pn: undefined
		});
		user.get_user.mockResolvedValue({ s: 'u', u: 'amina', o: 'google', gl: 'g1' });
		expect(await take(env, ws, t, { ...google, sub: 'g2' })).toBe('gone');
		expect(user.patch_user).toHaveBeenCalledTimes(1);
	});

	it('never touches an account the google login or its email already has', async () => {
		const t = await give_token('a-test-secret-at-least-32-bytes!', id);
		user.find_user_by_google_sub.mockResolvedValue({ id: 'old' });
		expect(await take(env, ws, t, google)).toBe('has_account');
		user.find_user_by_google_sub.mockResolvedValue(null);
		user.find_user_by_email.mockResolvedValue({ id: 'old' });
		expect(await take(env, ws, t, google)).toBe('has_account');
		expect(user.patch_user).not.toHaveBeenCalled();
		// the shop was made with the seller's own email
		user.find_user_by_email.mockResolvedValue({ id });
		expect(await take(env, ws, t, google)).toEqual({ id, u: 'amina' });
	});

	it('changes nothing when the old sessions cannot be ended', async () => {
		hub.hub_sv_bump.mockRejectedValue(new Error('down'));
		const t = await give_token('a-test-secret-at-least-32-bytes!', id);
		await expect(take(env, ws, t, google)).rejects.toThrow('down');
		expect(user.patch_user).not.toHaveBeenCalled();
	});
});
