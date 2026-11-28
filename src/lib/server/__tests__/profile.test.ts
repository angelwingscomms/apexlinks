import { describe, it, expect, vi, beforeEach } from 'vitest';

const { ensureMock, upsertMock, scrollMock, getUserMock, embedMock } = vi.hoisted(() => ({
	ensureMock: vi.fn(),
	upsertMock: vi.fn(), // set_user_fields
	scrollMock: vi.fn(),
	getUserMock: vi.fn(),
	embedMock: vi.fn()
}));

vi.mock('../qdrant', async () => {
	const actual = await vi.importActual<typeof import('../qdrant')>('../qdrant');
	return { ...actual, ensure: ensureMock, scroll: scrollMock };
});
vi.mock('../user', () => ({ get_user: getUserMock, set_user_fields: upsertMock }));
vi.mock('../or', () => ({ embed: embedMock }));

import { save_profile } from '../profile';

const ENV = { QDRANT_URL: 'u', QDRANT_KEY: 'k' };
const BASE_USER = { s: 'u' as const, g: 'sub', n: 'Ada', d: 1000, o: 'google' as const };

beforeEach(() => {
	vi.clearAllMocks();
	ensureMock.mockResolvedValue(undefined);
	upsertMock.mockResolvedValue(undefined);
	embedMock.mockResolvedValue([0.5, 0.6]);
	scrollMock.mockResolvedValue([]); // username uniqueness lookup: nothing taken
});

describe('save_profile', () => {
	it('throws when the user does not exist', async () => {
		getUserMock.mockResolvedValue(null);
		await expect(save_profile(ENV, 'uid', { about: 'x' })).rejects.toThrow('no_user');
		expect(upsertMock).not.toHaveBeenCalled();
	});

	it('writes only the fields the form sent, so others cannot be undone', async () => {
		getUserMock.mockResolvedValue({ ...BASE_USER, u: 'old_handle', a: 'old about', ag: 20 });
		await save_profile(ENV, 'uid', { username: 'new_handle', about: 'new about' });
		expect(upsertMock.mock.calls[0][2]).toEqual({
			u: 'new_handle',
			a: 'new about',
			es: expect.any(Number)
		});
	});

	it('extends to cover user display with username', async () => {
		getUserMock.mockResolvedValue({ ...BASE_USER, u: 'user123' });
		await save_profile(ENV, 'uid', { about: 'test' });
		expect(upsertMock.mock.calls[0][2]).toEqual({ a: 'test', es: expect.any(Number) });
	});

	it('marks the vector stale when the about changes, and never embeds inline', async () => {
		getUserMock.mockResolvedValue({ ...BASE_USER, u: 'ada' });
		await save_profile(ENV, 'uid', { about: 'potter and jazz fan' });
		expect(upsertMock.mock.calls[0][2].es).toBeGreaterThan(0);
		expect(embedMock).not.toHaveBeenCalled();
	});

	it('leaves the vector alone when about and interests did not change', async () => {
		getUserMock.mockResolvedValue({ ...BASE_USER, u: 'ada', a: 'same' });
		await save_profile(ENV, 'uid', { about: 'same', age: 30 });
		expect(upsertMock.mock.calls[0][2].es).toBeUndefined();
	});
});

describe('about length', () => {
	it('cuts the about to 1800 characters', async () => {
		getUserMock.mockResolvedValue({ ...BASE_USER, u: 'ada' });
		await save_profile(ENV, 'uid', { about: 'x'.repeat(2000) });
		expect(upsertMock.mock.calls[0][2].a).toHaveLength(1800);
	});
});

describe('interests are private but still match', () => {
	it('a change to them alone re-embeds, since matching is the only thing they are for', async () => {
		getUserMock.mockResolvedValue({ ...BASE_USER, u: 'ada', i: ['jazz'] });
		await save_profile(ENV, 'uid', { interests: ['jazz', 'boats'] });
		expect(upsertMock.mock.calls[0][2].es).toBeGreaterThan(0);
	});

	it('never writes a flag that could publish them', async () => {
		getUserMock.mockResolvedValue({ ...BASE_USER, u: 'ada', i: ['jazz'] });
		await save_profile(ENV, 'uid', { interests: ['techno'] });
		expect(upsertMock.mock.calls[0][2].si).toBeUndefined();
	});
});
