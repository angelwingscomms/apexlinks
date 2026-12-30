import { beforeEach, describe, expect, it, vi } from 'vitest';

const turso = vi.hoisted(() => ({
	ensure_schema: vi.fn(),
	retrieve_one_col: vi.fn(),
	retrieve_many_col: vi.fn(),
	upsert_col: vi.fn(),
	set_payload_col: vi.fn(),
	remove_col: vi.fn(),
	scroll_col: vi.fn(),
	hybrid_search: vi.fn()
}));
const embedding = vi.hoisted(() => ({ embed: vi.fn() }));

vi.mock('../turso', async (original) => ({
	...(await original<typeof import('../turso')>()),
	...turso
}));
vi.mock('../or', () => ({ embed: embedding.embed }));

const id = '00000000-0000-4000-8000-000000000001';
const next = '00000000-0000-4000-8000-000000000002';
const owner = '00000000-0000-4000-8000-0000000000aa';
const vec = Array.from({ length: 1024 }, (_, i) => (i === 0 ? 1 : 0));
const env = {} as never;
const L = 'x2_listing';

const stored = { u: owner, k: 's', n: 'websites', a: 'fast svelte sites', r: true, d: 10 };
const form = {
	k: 's',
	n: ' websites ',
	a: ' fast sites ',
	lat: '6.60151',
	lon: '3.35153',
	pl: 'Ikeja'
};

let store: typeof import('../listings');

beforeEach(async () => {
	vi.resetAllMocks();
	vi.resetModules();
	store = await import('../listings');
	turso.ensure_schema.mockResolvedValue(undefined);
	turso.retrieve_one_col.mockResolvedValue({ id, payload: stored });
	turso.retrieve_many_col.mockResolvedValue([{ id: owner, payload: { s: 'u', u: 'ed' } }]);
	turso.upsert_col.mockResolvedValue(undefined);
	turso.remove_col.mockResolvedValue(undefined);
	turso.scroll_col.mockResolvedValue([]);
	turso.hybrid_search.mockResolvedValue([]);
	embedding.embed.mockResolvedValue(vec);
});

describe('parse', () => {
	it('rounds the spot to about a kilometre and keeps only what was given', () => {
		expect(store.parse(owner, form)).toEqual({
			u: owner,
			k: 's',
			n: 'websites',
			a: 'fast sites',
			g: { lat: 6.6, lon: 3.35 },
			pl: 'Ikeja'
		});
		expect(
			store.parse(owner, { k: 'p', n: 't', a: 'd', pa: '15,000', cu: 'ngn', r: 'on' })
		).toEqual({
			u: owner,
			k: 'p',
			n: 't',
			a: 'd',
			pa: 15000,
			cu: 'NGN',
			r: true
		});
	});

	it('rejects bad content', () => {
		for (const f of [
			{ ...form, k: 'x' },
			{ ...form, n: '' },
			{ ...form, n: 'x'.repeat(81) },
			{ ...form, a: 'x'.repeat(2001) },
			{ ...form, pa: 'abc', cu: 'NGN' },
			{ ...form, pa: '5', cu: '' },
			{ ...form, lat: '', lon: '' },
			{ ...form, ph: 'someone-else/00000000-0000-4000-8000-000000000001' },
			{ ...form, wa: '12' }
		])
			expect(() => store.parse(owner, f)).toThrow(store.ListingError);
	});

	it('keeps own photos in order and reads a local WhatsApp number for the country', () => {
		const ph = [1, 2].map((n) => `${owner}/00000000-0000-4000-8000-00000000000${n}`);
		const l = store.parse(owner, { ...form, ph: ph.join(','), wa: '0803 123 4567' }, 'NG');
		expect(l.ph).toEqual(ph);
		expect(l.wa).toBe('2348031234567');
		expect(store.parse(owner, { ...form, wa: '+44 7400 123456' }, 'NG').wa).toBe('447400123456');
	});
});

describe('listings', () => {
	it('saves at once and marks the text for embedding, without asking the model', async () => {
		await store.listings.save(env, owner, form);
		expect(embedding.embed).not.toHaveBeenCalled();
		expect(turso.upsert_col.mock.calls[0][1]).toBe(L);
		expect(turso.upsert_col.mock.calls[0][2][0]).toMatchObject({
			id: expect.stringMatching(/^[0-9a-f-]{36}$/),
			payload: { u: owner, k: 's', g: { lat: 6.6, lon: 3.35 }, d: expect.any(Number) }
		});
		expect(turso.upsert_col.mock.calls[0][2][0].payload.es).toBeGreaterThan(0);
	});

	it('edits in place, keeping the date and the old vector until the new text is embedded', async () => {
		await store.listings.save(env, owner, { ...form, i: id });
		const [, col, points] = turso.upsert_col.mock.calls[0];
		expect(col).toBe(L);
		expect(points[0].id).toBe(id);
		expect(points[0].payload.d).toBe(10);
		expect(points[0].payload.es).toBeGreaterThan(0);
	});

	it('does not re-embed an edit that leaves the text alone', async () => {
		turso.retrieve_one_col.mockResolvedValue({ id, payload: { ...stored, es: 0, em: 'n8' } });
		await store.listings.save(env, owner, { ...form, i: id, a: stored.a, pa: '5', cu: 'NGN' });
		expect(turso.upsert_col.mock.calls[0][2][0].payload).toMatchObject({ es: 0, em: 'n8' });
	});

	it('keeps sizes, colours and what is sold out when an older app edits without them', async () => {
		const had = { ...stored, k: 'p', sz: ['S', 'M'], cl: ['red'], so: ['S|red'] };
		turso.retrieve_one_col.mockResolvedValue({ id, payload: had });
		await store.listings.save(env, owner, { ...form, k: 'p', i: id });
		expect(turso.upsert_col.mock.calls[0][2][0].payload).toMatchObject({
			sz: ['S', 'M'],
			cl: ['red'],
			so: ['S|red']
		});
		await store.listings.save(env, owner, { ...form, k: 'p', i: id, op: '{"sz":["M"]}' });
		const { sz, cl, so } = turso.upsert_col.mock.calls[1][2][0].payload;
		expect([sz, cl, so]).toEqual([['M'], undefined, undefined]);
	});

	it('gives a product priced only by size its lowest price', () => {
		const op = JSON.stringify({ sz: ['30ml', '50ml'], sp: { '30ml': 5000, '50ml': 8000 } });
		expect(store.parse(owner, { ...form, k: 'p', cu: 'NGN', op })).toMatchObject({ pa: 5000 });
		expect(store.parse(owner, { ...form, k: 's', cu: 'NGN', op })).not.toHaveProperty('sz');
	});

	it('posts many at once in the order picked, or none when one is wrong', async () => {
		const shared = { ...form, k: 'p', cu: 'NGN', op: '{"sz":["S","M"]}' };
		const ids = await store.listings.save_many(env, owner, shared, [
			{ n: 'red dress', pa: '15000', ph: '' },
			{ n: 'blue dress', pa: '', ph: '' }
		]);
		expect(ids).toHaveLength(2);
		const [a, b] = turso.upsert_col.mock.calls[0][2].map((p: { payload: object }) => p.payload);
		expect(a).toMatchObject({ n: 'red dress', pa: 15000, sz: ['S', 'M'], u: owner });
		expect(b).toMatchObject({ n: 'blue dress', sz: ['S', 'M'] });
		expect(a.d).toBeGreaterThan(b.d);
		turso.upsert_col.mockClear();
		await expect(
			store.listings.save_many(env, owner, shared, [{ n: 'ok' }, { n: '' }])
		).rejects.toMatchObject({ c: 400, message: expect.stringMatching(/^number 2: /) });
		for (const bad of [null, [], Array(21).fill({ n: 'x' })])
			await expect(store.listings.save_many(env, owner, shared, bad)).rejects.toMatchObject({
				c: 400
			});
		expect(turso.upsert_col).not.toHaveBeenCalled();
	});

	it('lets only the owner say what is sold out, and only of real choices', async () => {
		turso.retrieve_one_col.mockResolvedValue({
			id,
			payload: { ...stored, k: 'p', sz: ['S', 'M'] }
		});
		expect(await store.listings.stock(env, owner, id, ['S|', 'XL|', 7])).toEqual(['S|']);
		expect(turso.set_payload_col).toHaveBeenCalledWith(env, L, id, { so: ['S|'] });
		await expect(store.listings.stock(env, 'attacker', id, ['S|'])).rejects.toMatchObject({
			c: 403
		});
		expect(turso.set_payload_col).toHaveBeenCalledTimes(1);
	});

	it('rejects editing and deleting by anyone but the owner, and never writes', async () => {
		await expect(store.listings.save(env, 'attacker', { ...form, i: id })).rejects.toMatchObject({
			c: 403
		});
		await expect(store.listings.remove(env, 'attacker', id)).rejects.toMatchObject({ c: 403 });
		expect(turso.upsert_col).not.toHaveBeenCalled();
		expect(turso.remove_col).not.toHaveBeenCalled();
	});

	it('404s on an unknown or malformed id', async () => {
		turso.retrieve_one_col.mockResolvedValue(null);
		await expect(store.listings.remove(env, owner, id)).rejects.toMatchObject({ c: 404 });
		await expect(store.listings.remove(env, owner, 'not-a-uuid')).rejects.toMatchObject({ c: 404 });
		expect(turso.remove_col).not.toHaveBeenCalled();
	});

	it('searches one kind via hybrid_search and drops listings whose owner is gone', async () => {
		turso.hybrid_search.mockResolvedValue([
			{ id, payload: stored, score: 0.032 },
			{ id: next, payload: { ...stored, u: 'ghost' }, score: 0.015 }
		]);
		const list = await store.listings.list(env, { q: 'svelte help', k: 's' });
		expect(turso.hybrid_search).toHaveBeenCalledWith(env, {
			collection: L,
			query_text: 'svelte help',
			query_vector: vec,
			kind: 's',
			by: undefined,
			min_price: undefined,
			max_price: undefined,
			geo: undefined,
			limit: 24
		});
		expect(list).toEqual([{ ...stored, i: id, h: 'ed', sc: 0.032 }]);
	});

	it('lists newest first when there is no query', async () => {
		turso.scroll_col.mockResolvedValue([{ id, payload: stored }]);
		const list = await store.listings.list(env);
		expect(turso.scroll_col).toHaveBeenCalledWith(env, L, undefined, 24, undefined, {
			key: 'd',
			direction: 'desc'
		});
		expect(list[0]).toMatchObject({ i: id, h: 'ed', sc: null });
		expect(embedding.embed).not.toHaveBeenCalled();
	});

	it('refuses a long query', async () => {
		await expect(store.listings.list(env, { q: 'x'.repeat(201) })).rejects.toMatchObject({
			c: 400
		});
	});
});
