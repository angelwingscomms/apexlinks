import { beforeEach, describe, expect, it, vi } from 'vitest';

const client = vi.hoisted(() => ({
	collectionExists: vi.fn(),
	createCollection: vi.fn(),
	createPayloadIndex: vi.fn(),
	retrieve: vi.fn(),
	upsert: vi.fn(),
	delete: vi.fn(),
	search: vi.fn(),
	scroll: vi.fn()
}));
const embedding = vi.hoisted(() => ({ embed: vi.fn() }));

vi.mock('../qdrant', async (original) => ({
	...(await original<typeof import('../qdrant')>()),
	qc: async () => client
}));
vi.mock('../or', () => ({ embed: embedding.embed }));

import { products } from '../products';
import { services } from '../services';
import { ListingError, listing_store } from '../listings';

const id = '00000000-0000-4000-8000-000000000001';
const next = '00000000-0000-4000-8000-000000000002';
const owner = '00000000-0000-4000-8000-0000000000aa';
const vec = Array.from({ length: 2048 }, (_, i) => (i === 0 ? 1 : 0));
const zero = new Array(2048).fill(0);
const env = {} as never;

const stored = { u: owner, n: 'websites', a: 'fast svelte sites', p: '$150', d: 10 };

beforeEach(() => {
	vi.resetAllMocks();
	client.collectionExists.mockResolvedValue({ exists: true });
	client.createPayloadIndex.mockResolvedValue({});
	client.createCollection.mockResolvedValue({});
	client.retrieve.mockResolvedValue([{ id, payload: stored }]);
	embedding.embed.mockResolvedValue(vec);
});

it('creates a missing collection with the shared named vector', async () => {
	client.collectionExists.mockResolvedValue({ exists: false });
	await listing_store('x2_fresh', 'thing').save(env, owner, { n: 'a', a: 'b' });
	expect(client.createCollection).toHaveBeenCalledWith('x2_fresh', {
		vectors: { n: { size: 2048, distance: 'Cosine' } }
	});
});

describe.each([
	{ name: 'products', store: products, collection: 'x2_product' },
	{ name: 'services', store: services, collection: 'x2_service' }
])('$name listings', ({ store, collection }) => {
	it('embeds title, description and price, then upserts into its own collection', async () => {
		await store.save(env, owner, { n: ' websites ', a: ' fast sites ', p: ' $150 ' });
		expect(embedding.embed).toHaveBeenCalledWith(
			env,
			`websites. fast sites price or terms: $150`,
			'p'
		);
		expect(client.upsert).toHaveBeenCalledWith(collection, {
			wait: true,
			points: [
				{
					id: expect.stringMatching(/^[0-9a-f-]{36}$/),
					vector: { n: vec },
					payload: { u: owner, n: 'websites', a: 'fast sites', p: '$150', d: expect.any(Number) }
				}
			]
		});
	});

	it('rejects invalid content before embedding or writing', async () => {
		for (const fields of [
			{ n: '', a: 'text' },
			{ n: 'x'.repeat(81), a: 'text' },
			{ n: 'title', a: 'x'.repeat(2001) },
			{ n: 'title', a: 'text', p: 'x'.repeat(81) }
		])
			await expect(store.save(env, owner, fields)).rejects.toMatchObject({ c: 400 });
		expect(embedding.embed).not.toHaveBeenCalled();
		expect(client.upsert).not.toHaveBeenCalled();
	});

	it('refuses to save when the embedding model is down, so search never misses it', async () => {
		embedding.embed.mockResolvedValue(zero);
		await expect(store.save(env, owner, { n: 'title', a: 'text' })).rejects.toMatchObject({
			c: 503
		});
		expect(client.upsert).not.toHaveBeenCalled();
	});

	it('edits in place, keeping the owner and the creation date', async () => {
		await store.save(env, owner, { i: id, n: 'new title', a: 'new description' });
		expect(client.upsert.mock.calls[0][1].points[0]).toMatchObject({
			id,
			payload: { ...stored, n: 'new title', a: 'new description', p: '' }
		});
	});

	it('rejects editing and deleting by anyone but the owner, and never writes', async () => {
		await expect(
			store.save(env, 'attacker', { i: id, n: 'title', a: 'description' })
		).rejects.toMatchObject({ c: 403 });
		await expect(store.remove(env, 'attacker', id)).rejects.toMatchObject({ c: 403 });
		expect(client.upsert).not.toHaveBeenCalled();
		expect(client.delete).not.toHaveBeenCalled();
	});

	it('404s on an unknown or malformed id', async () => {
		client.retrieve.mockResolvedValue([]);
		await expect(store.remove(env, owner, id)).rejects.toMatchObject({ c: 404 });
		await expect(store.remove(env, owner, 'not-a-uuid')).rejects.toMatchObject({ c: 404 });
		expect(client.delete).not.toHaveBeenCalled();
		expect(client.retrieve).toHaveBeenCalledTimes(1);
	});

	it('deletes its own listing from its own collection', async () => {
		await store.remove(env, owner, id);
		expect(client.delete).toHaveBeenCalledWith(collection, { wait: true, points: [id] });
	});

	it('searches by meaning with the query embedding and returns ranked results with scores', async () => {
		embedding.embed.mockResolvedValue(vec);
		client.search.mockResolvedValue([
			{ id, payload: { ...stored, n: 'gardening' }, score: 0.91 },
			{ id: next, payload: { ...stored, u: 'ghost' }, score: 0.5 }
		]);
		client.retrieve.mockResolvedValue([{ id: owner, payload: { s: 'u', u: 'ed' } }]);
		const list = await store.list(env, 'svelte help');
		expect(embedding.embed).toHaveBeenCalledWith(env, 'svelte help', 'q');
		expect(client.search).toHaveBeenCalledWith(collection, {
			vector: { name: 'n', vector: vec },
			limit: 24,
			with_payload: true
		});
		expect(list).toEqual([
			{
				i: id,
				u: owner,
				h: 'ed',
				n: 'gardening',
				a: 'fast svelte sites',
				p: '$150',
				d: 10,
				sc: 0.91
			}
		]);
	});

	it('lists newest first when there is no query', async () => {
		client.scroll.mockResolvedValue({ points: [{ id, payload: stored }] });
		client.retrieve.mockResolvedValue([{ id: owner, payload: { s: 'u', u: 'ed' } }]);
		const list = await store.list(env, '');
		expect(client.scroll).toHaveBeenCalledWith(collection, {
			order_by: { key: 'd', direction: 'desc' },
			limit: 24,
			with_payload: true,
			with_vector: false
		});
		expect(list[0]).toMatchObject({ i: id, h: 'ed', sc: null });
		expect(embedding.embed).not.toHaveBeenCalled();
	});

	it('refuses a query longer than 200 characters', async () => {
		await expect(store.list(env, 'x'.repeat(201))).rejects.toBeInstanceOf(ListingError);
		expect(client.search).not.toHaveBeenCalled();
	});

	it('reports 503 when the query cannot be embedded', async () => {
		embedding.embed.mockResolvedValue(zero);
		await expect(store.list(env, 'anything')).rejects.toMatchObject({ c: 503 });
		expect(client.search).not.toHaveBeenCalled();
	});

	it('lets database outages surface instead of looking like an empty result', async () => {
		client.scroll.mockRejectedValue(new Error('database down'));
		await expect(store.list(env, '')).rejects.toThrow('database down');
	});
});
