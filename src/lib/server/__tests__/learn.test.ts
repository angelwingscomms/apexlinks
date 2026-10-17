import { describe, it, expect, vi, beforeEach } from 'vitest';

const { quickMock, getUserMock, patchUserMock, saveProfileMock } = vi.hoisted(() => ({
	quickMock: vi.fn(),
	getUserMock: vi.fn(),
	patchUserMock: vi.fn(),
	saveProfileMock: vi.fn()
}));
vi.mock('../or', () => ({ quick: quickMock }));
vi.mock('../user', () => ({ get_user: getUserMock, patch_user: patchUserMock }));
vi.mock('../profile', () => ({ save_profile: saveProfileMock }));

import { learn, clean } from '../learn';

const ENV = { QDRANT_URL: 'u', QDRANT_KEY: 'k' };
const LONG = 'i love long walks and talking about why people do what they do. '.repeat(5);

beforeEach(() => {
	vi.clearAllMocks();
	getUserMock.mockResolvedValue({ s: 'u', u: 'ada', a: 'i like boats.' });
});

describe('learn', () => {
	it('merges the facts into the description and saves it', async () => {
		quickMock.mockResolvedValue('I like boats and I think honesty beats comfort.');
		const r = await learn(ENV, 'u1', ['thinks honesty beats comfort']);
		expect(r).toEqual({ a: 'i like boats and i think honesty beats comfort.', saved: true });
		expect(saveProfileMock).toHaveBeenCalledWith(ENV, 'u1', { about: r.a });
		expect(quickMock.mock.calls[0][2]).toContain('- thinks honesty beats comfort');
	});

	it('keeps the facts for later when the model is down', async () => {
		quickMock.mockResolvedValue('');
		const r = await learn(ENV, 'u1', ['likes rain']);
		expect(r.saved).toBe(false);
		expect(patchUserMock).toHaveBeenCalledWith(ENV, 'u1', { lq: ['likes rain'] });
		expect(saveProfileMock).not.toHaveBeenCalled();
	});

	it('merges facts that were waiting along with the new ones', async () => {
		getUserMock.mockResolvedValue({ s: 'u', u: 'ada', a: '', lq: ['likes rain'] });
		quickMock.mockResolvedValue('i like rain and quiet mornings.');
		await learn(ENV, 'u1', ['likes quiet mornings']);
		expect(quickMock.mock.calls[0][2]).toContain('- likes rain\n- likes quiet mornings');
		expect(patchUserMock).toHaveBeenCalledWith(ENV, 'u1', { lq: undefined });
	});
});

describe('clean', () => {
	it('refuses an answer that dropped most of a long description', () => {
		expect(clean('i like walks.', LONG)).toBeNull();
	});

	it('strips a label and wrapping quotes, and lowercases', () => {
		expect(clean('Description: "Hi There"', '')).toBe('hi there');
	});

	it('refuses an empty or over-long answer', () => {
		expect(clean('  ', '')).toBeNull();
		expect(clean('x'.repeat(1801), '')).toBeNull();
	});
});
