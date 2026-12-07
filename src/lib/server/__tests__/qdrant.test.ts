import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockClient = vi.hoisted(() => ({
	execute: vi.fn().mockResolvedValue({ rows: [], rowsAffected: 1 }),
	batch: vi.fn().mockResolvedValue([])
}));

vi.mock('@libsql/client/web', () => ({
	createClient: vi.fn(() => mockClient)
}));

import type { QEnv, Cond } from '../qdrant';
import { ZV, __reset_qdrant } from '../qdrant';

const ENV = { TURSO_URL: 'https://test.turso.io', TURSO_AUTH_TOKEN: 'k' } as unknown as QEnv;

beforeEach(() => {
	vi.clearAllMocks();
	mockClient.execute.mockResolvedValue({ rows: [], rowsAffected: 1 });
	mockClient.batch.mockResolvedValue([]);
	__reset_qdrant();
});

describe('ensure', () => {
	it('provisions schema in a single write batch and is idempotent', async () => {
		const { ensure } = await import('../qdrant');
		await ensure(ENV);
		expect(mockClient.batch).toHaveBeenCalledTimes(1);
		expect(mockClient.batch.mock.calls[0][1]).toBe('write');

		await ensure(ENV);
		expect(mockClient.batch).toHaveBeenCalledTimes(1);
	});
});

describe('scroll', () => {
	it('passes LIMIT and OFFSET to Turso SQL', async () => {
		const { scroll: scrollFn, f, eq } = await import('../qdrant');
		await scrollFn(ENV, f(eq('s', 'm') as Cond), 10, 5);

		const call = mockClient.execute.mock.calls[0][0];
		expect(call.sql).toContain('LIMIT ? OFFSET ?');
		expect(call.args).toContain(10);
		expect(call.args).toContain(5);
	});

	it('forwards order_by and start_from in SQL', async () => {
		const { scroll: scrollFn, f, eq } = await import('../qdrant');
		const order_by = { key: 'd', direction: 'desc' as const, start_from: 1999 };
		await scrollFn(ENV, f(eq('s', 'm') as Cond), 50, undefined, order_by);

		const call = mockClient.execute.mock.calls[0][0];
		expect(call.sql).toContain('ORDER BY d DESC');
		expect(call.sql).toContain('d <= ?');
		expect(call.args).toContain(1999);
	});
});

describe('search', () => {
	it('queries vector_top_k with LIMIT and OFFSET', async () => {
		const { search: searchFn, f, eq } = await import('../qdrant');
		await searchFn(ENV, ZV, f(eq('s', 'm') as Cond), 12, 3);

		const call = mockClient.execute.mock.calls[0][0];
		expect(call.sql).toContain("vector_top_k('idx_records_vec'");
		expect(call.sql).toContain('LIMIT ? OFFSET ?');
		expect(call.args.slice(-2)).toEqual([12, 3]);
	});
});

describe('set_payload', () => {
	it('merges and updates payload for the given point id', async () => {
		mockClient.execute
			.mockResolvedValueOnce({ rows: [{ id: 'g1', payload: JSON.stringify({ s: 'g', nm: 'old' }) }] })
			.mockResolvedValueOnce({ rows: [], rowsAffected: 1 });
		const { set_payload } = await import('../qdrant');
		await set_payload(ENV, 'g1', { nm: 'renamed' });
		const updateCall = mockClient.execute.mock.calls[1][0];
		expect(updateCall.sql).toContain('UPDATE records SET');
		expect(updateCall.args).toContain(JSON.stringify({ s: 'g', nm: 'renamed' }));
		expect(updateCall.args).toContain('g1');
	});
});

describe('writes surface failures instead of swallowing them', () => {
	it('upsert rejects when the client rejects', async () => {
		mockClient.execute.mockRejectedValueOnce(new Error('turso down'));
		const { upsert } = await import('../qdrant');
		await expect(upsert(ENV, [{ id: '1', vector: ZV, payload: {} }])).rejects.toThrow(
			'turso down'
		);
	});

	it('remove rejects when the client rejects', async () => {
		mockClient.execute.mockRejectedValueOnce(new Error('turso down'));
		const { remove } = await import('../qdrant');
		await expect(remove(ENV, ['1'])).rejects.toThrow('turso down');
	});

	it('set_payload rejects when the client rejects', async () => {
		mockClient.execute
			.mockResolvedValueOnce({ rows: [] })
			.mockRejectedValueOnce(new Error('turso down'));
		const { set_payload } = await import('../qdrant');
		await expect(set_payload(ENV, '1', { x: 1 })).rejects.toThrow('turso down');
	});
});
