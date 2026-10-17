import { describe, it, expect, vi } from 'vitest';

const { retrieve } = vi.hoisted(() => ({ retrieve: vi.fn() }));
vi.mock('../qdrant', async (a) => ({
	...(await a<typeof import('../qdrant')>()),
	retrieve_one: retrieve
}));

import { quote_of } from '../posts';

const p = {
	s: 'po',
	id: 'p1',
	x: 'i moved here and still eat alone',
	au: 'ada',
	d: 1,
	pt: '',
	rt: 'p1'
};

describe('quote_of', () => {
	it('quotes a named post by that person', async () => {
		retrieve.mockResolvedValue({ payload: { ...p, an: 0 } });
		expect(await quote_of({} as never, 'p1', 'ada')).toBe('“i moved here and still eat alone”\n');
	});

	it('cuts a long post at 140 characters', async () => {
		retrieve.mockResolvedValue({ payload: { ...p, an: 0, x: 'x'.repeat(200) } });
		expect(await quote_of({} as never, 'p1', 'ada')).toBe(`“${'x'.repeat(140)}…”\n`);
	});

	it('never quotes an anonymous post, or someone else’s', async () => {
		retrieve.mockResolvedValue({ payload: { ...p, an: 1 } });
		expect(await quote_of({} as never, 'p1', 'ada')).toBe('');
		retrieve.mockResolvedValue({ payload: { ...p, an: 0 } });
		expect(await quote_of({} as never, 'p1', 'bob')).toBe('');
	});
});
