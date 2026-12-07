import { beforeEach, describe, expect, it, vi } from 'vitest';

const turso = vi.hoisted(() => ({
	ensure_schema: vi.fn().mockResolvedValue(undefined),
	search_col: vi.fn(),
	set_payload_col: vi.fn().mockResolvedValue(undefined),
	retrieve_one_col: vi.fn(),
	upsert_col: vi.fn().mockResolvedValue(undefined),
	remove_by_filter_col: vi.fn().mockResolvedValue(undefined)
}));
const listing_vector = vi.hoisted(() => vi.fn());
const sent = vi.hoisted(() => ({ send_msg: vi.fn(), deliver_dm: vi.fn() }));

vi.mock('../turso', async (original) => ({
	...(await original<typeof import('../turso')>()),
	...turso
}));
vi.mock('../listings', () => ({ listings: { vector: listing_vector } }));
vi.mock('../chat', () => ({ send_msg: sent.send_msg }));
vi.mock('../msg_relay', () => ({ deliver_dm: sent.deliver_dm }));

import { asked, tell, want } from '../wants';

const abuja = { lat: 9.07, lon: 7.4 };
const lagos = { lat: 6.52, lon: 3.37 };
const l = {
	i: 'L1',
	u: 'seller',
	k: 's',
	n: 'plumbing',
	a: 'fix pipes',
	g: abuja,
	d: 1,
	h: 's',
	sc: null
};
const hit = (id: string, p: Record<string, unknown>) => ({
	id,
	score: 0.4,
	payload: { q: 'plumber', d: 1, ...p }
});

beforeEach(() => {
	vi.clearAllMocks();
	turso.ensure_schema.mockResolvedValue(undefined);
	turso.set_payload_col.mockResolvedValue(undefined);
	turso.upsert_col.mockResolvedValue(undefined);
	turso.remove_by_filter_col.mockResolvedValue(undefined);
	listing_vector.mockResolvedValue([1, 0]);
	turso.search_col.mockResolvedValue([
		hit('near', { u: 'a', g: abuja }),
		hit('far', { u: 'b', g: lagos }),
		hit('self', { u: 'seller', g: abuja }),
		hit('told', { u: 'c', g: abuja, o: ['L1'] }),
		hit('nowhere', { u: 'd' })
	]);
});

describe('wants', () => {
	it('finds only nearby askers who are not the seller and were not told yet', async () => {
		expect((await asked({} as never, l as never)).map((w) => w.i)).toEqual(['near']);
	});

	it('reaches anyone, anywhere, for a remote listing', async () => {
		const ids = (await asked({} as never, { ...l, r: true } as never)).map((w) => w.i);
		expect(ids).toEqual(['near', 'far', 'nowhere']);
	});

	it('messages each asker once and remembers it', async () => {
		sent.send_msg.mockResolvedValue({ id: 'm', d: 1 });
		const n = await tell({} as never, {} as never, { id: 'seller', username: 's' }, l as never);
		expect(n).toBe(1);
		expect(sent.send_msg.mock.calls[0][2]).toBe('a');
		expect(turso.set_payload_col).toHaveBeenCalledWith({} as never, 'x2_want', 'near', {
			o: ['L1']
		});
	});
});

describe('want', () => {
	it('is saved without the model and marked for embedding', async () => {
		turso.retrieve_one_col.mockResolvedValue(null);
		await want({} as never, 'a', '  a  plumber ', null);
		const [, col, points] = turso.upsert_col.mock.calls[0];
		expect(col).toBe('x2_want');
		expect(points[0]).toMatchObject({ payload: { u: 'a', q: 'a plumber' } });
		expect(points[0].payload.es).toBeGreaterThan(0);
	});

	it('asked again only refreshes it, keeping its vector', async () => {
		turso.retrieve_one_col.mockResolvedValue({ id: 'w', payload: { es: 0 } });
		await want({} as never, 'a', 'a plumber', null);
		expect(turso.upsert_col.mock.calls[0][2][0].payload).toMatchObject({ es: 0 });
	});

	it('refuses an empty ask', async () => {
		await expect(want({} as never, 'a', ' ', null)).rejects.toThrow('type what you need');
	});
});
