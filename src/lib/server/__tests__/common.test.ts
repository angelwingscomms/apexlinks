import { describe, it, expect, vi } from 'vitest';

const { quickMock } = vi.hoisted(() => ({ quickMock: vi.fn() }));
vi.mock('../or', () => ({ quick: quickMock }));

import { whats_in_common } from '../common';

const a = { s: 'u', u: 'ada', a: 'i think honesty beats comfort' } as never;
const b = { s: 'u', u: 'bob', a: 'i would rather hear the truth' } as never;

describe('whats_in_common', () => {
	it('asks the small model and keeps the first clean line', async () => {
		quickMock.mockResolvedValue('"you both want the truth over comfort"\nmore');
		expect(await whats_in_common({} as never, a, b)).toEqual({
			ok: true,
			text: 'you both want the truth over comfort'
		});
	});

	it('is busy, not broken, when the model says nothing', async () => {
		quickMock.mockResolvedValue('');
		expect(await whats_in_common({} as never, a, b)).toEqual({ ok: false, reason: 'busy' });
	});

	it('never asks about two blank people', async () => {
		quickMock.mockClear();
		expect(await whats_in_common({} as never, a, { s: 'u', u: 'c' } as never)).toEqual({
			ok: false,
			reason: 'blank_profiles'
		});
		expect(quickMock).not.toHaveBeenCalled();
	});
});
