import { beforeEach, describe, expect, it, vi } from 'vitest';

const client = vi.hoisted(() => ({
	collectionExists: vi.fn(),
	createCollection: vi.fn(),
	createPayloadIndex: vi.fn(),
	retrieve: vi.fn(),
	upsert: vi.fn(),
	delete: vi.fn(),
	overwritePayload: vi.fn(),
	search: vi.fn(),
	scroll: vi.fn()
}));
const embedding = vi.hoisted(() => ({ embed: vi.fn() }));

vi.mock('../qdrant', async (original) => ({
	...(await original<typeof import('../qdrant')>()),
	qc: async () => client
}));
vi.mock('../or', () => ({ embed: embedding.embed }));

const id = '00000000-0000-4000-8000-000000000001';
const next = '00000000-0000-4000-8000-000000000002';
const owner = '00000000-0000-4000-8000-0000000000aa';
const vec = Array.from({ length: 2048 }, (_, i) => (i === 0 ? 1 : 0));
const zero = new Array(2048).fill(0);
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
	client.collectionExists.mockResolvedValue({ exists: true });
	client.createPayloadIndex.mockResolvedValue({});
	client.createCollection.mockResolvedValue({});
	client.retrieve.mockResolvedValue([{ id, payload: stored }]);
	embedding.embed.mockResolvedValue(vec);
});

it('creates the collection on first use', async () => {
	client.collectionExists.mockResolvedValue({ exists: false });
	await store.listings.save(env, owner, form);
	expect(client.createCollection).toHaveBeenCalledWith(L, {
		vectors: { n: { size: 2048, distance: 'Cosine' } }
	});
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
		expect(client.upsert.mock.calls[0][1].points[0]).toMatchObject({
			id: expect.stringMatching(/^[0-9a-f-]{36}$/),
			vector: {},
			payload: { u: owner, k: 's', g: { lat: 6.6, lon: 3.35 }, d: expect.any(Number) }
		});
		expect(client.upsert.mock.calls[0][1].points[0].payload.es).toBeGreaterThan(0);
	});

	it('edits in place, keeping the date and the old vector until the new text is embedded', async () => {
		await store.listings.save(env, owner, { ...form, i: id });
		expect(client.upsert).not.toHaveBeenCalled();
		const [, { points, payload }] = client.overwritePayload.mock.calls[0];
		expect(points).toEqual([id]);
		expect(payload.d).toBe(10);
		expect(payload.es).toBeGreaterThan(0);
	});

	it('does not re-embed an edit that leaves the text alone', async () => {
		client.retrieve.mockResolvedValue([{ id, payload: { ...stored, es: 0, em: 'n8' } }]);
		await store.listings.save(env, owner, { ...form, i: id, a: stored.a, pa: '5', cu: 'NGN' });
		expect(client.overwritePayload.mock.calls[0][1].payload).toMatchObject({ es: 0, em: 'n8' });
	});

	it('rejects editing and deleting by anyone but the owner, and never writes', async () => {
		await expect(store.listings.save(env, 'attacker', { ...form, i: id })).rejects.toMatchObject({
			c: 403
		});
		await expect(store.listings.remove(env, 'attacker', id)).rejects.toMatchObject({ c: 403 });
		expect(client.upsert).not.toHaveBeenCalled();
		expect(client.delete).not.toHaveBeenCalled();
	});

	it('404s on an unknown or malformed id', async () => {
		client.retrieve.mockResolvedValue([]);
		await expect(store.listings.remove(env, owner, id)).rejects.toMatchObject({ c: 404 });
		await expect(store.listings.remove(env, owner, 'not-a-uuid')).rejects.toMatchObject({ c: 404 });
		expect(client.delete).not.toHaveBeenCalled();
	});

	it('searches one kind by meaning and drops listings whose owner is gone', async () => {
		client.search.mockResolvedValue([
			{ id, payload: stored, score: 0.91 },
			{ id: next, payload: { ...stored, u: 'ghost' }, score: 0.5 }
		]);
		client.retrieve.mockResolvedValue([{ id: owner, payload: { s: 'u', u: 'ed' } }]);
		const list = await store.listings.list(env, { q: 'svelte help', k: 's' });
		expect(client.search).toHaveBeenCalledWith(L, {
			vector: { name: 'n', vector: vec },
			filter: { must: [{ key: 'k', match: { value: 's' } }] },
			limit: 24,
			with_payload: true
		});
		expect(list).toEqual([{ ...stored, i: id, h: 'ed', sc: 0.91 }]);
	});

	it('lists newest first when there is no query', async () => {
		client.scroll.mockResolvedValue({ points: [{ id, payload: stored }] });
		client.retrieve.mockResolvedValue([{ id: owner, payload: { s: 'u', u: 'ed' } }]);
		const list = await store.listings.list(env);
		expect(client.scroll).toHaveBeenCalledWith(L, {
			filter: undefined,
			order_by: { key: 'd', direction: 'desc' },
			limit: 24,
			with_payload: true,
			with_vector: false
		});
		expect(list[0]).toMatchObject({ i: id, h: 'ed', sc: null });
		expect(embedding.embed).not.toHaveBeenCalled();
	});

	it('refuses a long query and reports 503 when it cannot be embedded', async () => {
		await expect(store.listings.list(env, { q: 'x'.repeat(201) })).rejects.toMatchObject({
			c: 400
		});
		embedding.embed.mockResolvedValue(zero);
		await expect(store.listings.list(env, { q: 'anything' })).rejects.toMatchObject({ c: 503 });
		expect(client.search).not.toHaveBeenCalled();
	});
});
