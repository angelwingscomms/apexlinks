import { beforeEach, describe, expect, it, vi } from 'vitest';

const client = vi.hoisted(() => ({
	scroll: vi.fn(),
	retrieve: vi.fn(),
	upsert: vi.fn(),
	delete: vi.fn()
}));
vi.mock('../qdrant', async (original) => ({
	...(await original<typeof import('../qdrant')>()),
	ensure: vi.fn(),
	qc: async () => client
}));

import { delete_service, list_services, save_service } from '../services';

const id = '00000000-0000-4000-8000-000000000001';
const next = '00000000-0000-4000-8000-000000000002';
const payload = { s: 'v', u: 'owner', n: 'websites', a: 'fast svelte sites', p: '$150', d: 10 };
const env = {} as never;

beforeEach(() => {
	vi.resetAllMocks();
	client.retrieve.mockResolvedValue([{ id, payload }]);
});

describe('services', () => {
	it('creates a service without a dummy embedding and waits for persistence', async () => {
		await save_service(env, 'owner', { n: ' websites ', a: ' fast sites ', p: ' $150 ' });
		expect(client.upsert).toHaveBeenCalledWith(expect.any(String), {
			wait: true,
			points: [
				expect.objectContaining({
					id: expect.any(String),
					vector: {},
					payload: expect.objectContaining({
						s: 'v',
						u: 'owner',
						n: 'websites',
						a: 'fast sites',
						p: '$150'
					})
				})
			]
		});
	});

	it('rejects invalid content before writing', async () => {
		for (const fields of [
			{ n: '', a: 'text' },
			{ n: 'x'.repeat(81), a: 'text' },
			{ n: 'title', a: 'x'.repeat(2001) },
			{ n: 'title', a: 'text', p: 'x'.repeat(81) }
		])
			await expect(save_service(env, 'owner', fields)).rejects.toMatchObject({ c: 400 });
		expect(client.upsert).not.toHaveBeenCalled();
	});

	it('preserves ownership and creation date on edits', async () => {
		await save_service(env, 'owner', { i: id, n: 'new title', a: 'new description' });
		expect(client.upsert.mock.calls[0][1].points[0].payload).toEqual({
			...payload,
			n: 'new title',
			a: 'new description',
			p: ''
		});
	});

	it('rejects editing and deletion by another user', async () => {
		await expect(
			save_service(env, 'attacker', { i: id, n: 'title', a: 'description' })
		).rejects.toMatchObject({ c: 403 });
		await expect(delete_service(env, 'attacker', id)).rejects.toMatchObject({ c: 403 });
		expect(client.upsert).not.toHaveBeenCalled();
		expect(client.delete).not.toHaveBeenCalled();
	});

	it('never deletes another kind of record', async () => {
		client.retrieve.mockResolvedValue([{ id, payload: { s: 'u', u: 'owner' } }]);
		await expect(delete_service(env, 'owner', id)).rejects.toMatchObject({ c: 404 });
		expect(client.delete).not.toHaveBeenCalled();
	});

	it('deletes an owned listing only after checking it', async () => {
		await delete_service(env, 'owner', id);
		expect(client.delete).toHaveBeenCalledWith(expect.any(String), { wait: true, points: [id] });
	});

	it('searches across pages and exposes only the provider handle', async () => {
		client.scroll
			.mockResolvedValueOnce({
				points: [{ id, payload: { ...payload, n: 'gardening', a: 'flowers' } }],
				next_page_offset: next
			})
			.mockResolvedValueOnce({ points: [{ id: next, payload }], next_page_offset: null });
		client.retrieve.mockResolvedValue([
			{ id: 'owner', payload: { s: 'u', u: 'ed', m: 'private@example.com', h: 'private-hash' } }
		]);
		const result = await list_services(env, 'SVELTE');
		expect(result).toEqual({
			l: [
				{ i: next, u: 'owner', n: 'websites', a: 'fast svelte sites', p: '$150', d: 10, h: 'ed' }
			],
			c: null
		});
		expect(client.scroll.mock.calls[1][1].offset).toBe(next);
	});

	it('keeps the continuation cursor and lets database outages surface', async () => {
		client.scroll.mockResolvedValue({ points: [], next_page_offset: next });
		expect(await list_services(env, 'svelte')).toEqual({ l: [], c: next });
		expect(client.scroll).toHaveBeenCalledTimes(10);
		client.scroll.mockRejectedValue(new Error('database down'));
		await expect(list_services(env)).rejects.toThrow('database down');
	});
});
