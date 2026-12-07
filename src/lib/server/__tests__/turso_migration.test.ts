import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockExecute = vi.fn();
const mockBatch = vi.fn();
const mockCreateClient = vi.fn(() => ({
	execute: mockExecute,
	batch: mockBatch
}));

vi.mock('@libsql/client/web', () => ({
	createClient: mockCreateClient
}));

describe('Turso Cloud migration & hybrid search contract', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('normalizes libsql:// URLs to https:// for Cloudflare Workers', async () => {
		const { turso_client, __reset_turso } = await import('../turso');
		__reset_turso();
		await turso_client({
			TURSO_URL: 'libsql://apexlinks-ed.turso.io',
			TURSO_AUTH_TOKEN: 'tok_123'
		});
		expect(mockCreateClient).toHaveBeenCalledWith(
			expect.objectContaining({
				url: 'https://apexlinks-ed.turso.io',
				authToken: 'tok_123'
			})
		);
	});

	it('provisions records table with F32_BLOB(1024), vector index, FTS5, and unique_keys', async () => {
		mockBatch.mockResolvedValue([]);
		const { ensure_schema, __reset_turso } = await import('../turso');
		__reset_turso();
		await ensure_schema({
			TURSO_URL: 'https://apexlinks-ed.turso.io',
			TURSO_AUTH_TOKEN: 'tok_123'
		});
		expect(mockBatch).toHaveBeenCalled();
		const stmts = mockBatch.mock.calls[0][0] as Array<string | { sql: string }>;
		const ddl = stmts.map((s) => (typeof s === 'string' ? s : s.sql)).join('\n');
		expect(ddl).toContain('F32_BLOB(1024)');
		expect(ddl).toContain('libsql_vector_idx');
		expect(ddl).toContain('USING fts5');
		expect(ddl).toContain('CREATE TABLE IF NOT EXISTS unique_keys');
	});

	it('atomic claim_unique returns true on first insert and false on conflict', async () => {
		mockExecute
			.mockResolvedValueOnce({ rowsAffected: 1, rows: [] })
			.mockResolvedValueOnce({ rowsAffected: 0, rows: [] });
		const { claim_unique, __reset_turso } = await import('../turso');
		__reset_turso();
		const env = { TURSO_URL: 'https://apexlinks-ed.turso.io', TURSO_AUTH_TOKEN: 'tok' };
		expect(await claim_unique(env, 'paystack_ref', 'ref_abc', 'u1')).toBe(true);
		expect(await claim_unique(env, 'paystack_ref', 'ref_abc', 'u1')).toBe(false);
		expect(mockExecute.mock.calls[0][0].sql).toMatch(/INSERT OR IGNORE INTO unique_keys/i);
	});

	it('hybrid_search batches vector_top_k + FTS5 bm25 in one read round-trip and fuses via RRF + geo Haversine', async () => {
		const vecRows = [
			{
				id: 'l1',
				payload: JSON.stringify({ t: 'Plumber in Abuja', k: 's', pa: 5000, g: [9.06, 7.49] }),
				lat: 9.06,
				lng: 7.49,
				vec_dist: 0.1
			},
			{
				id: 'l_far',
				payload: JSON.stringify({ t: 'Plumber in London', k: 's', pa: 5000, g: [51.5, -0.12] }),
				lat: 51.5,
				lng: -0.12,
				vec_dist: 0.05
			}
		];
		const ftsRows = [
			{
				id: 'l2',
				payload: JSON.stringify({ t: 'Emergency Plumber', k: 's', pa: 4000, g: [9.07, 7.48] }),
				lat: 9.07,
				lng: 7.48,
				bm25_score: -5.2
			},
			{
				id: 'l1',
				payload: JSON.stringify({ t: 'Plumber in Abuja', k: 's', pa: 5000, g: [9.06, 7.49] }),
				lat: 9.06,
				lng: 7.49,
				bm25_score: -4.1
			}
		];
		mockBatch.mockResolvedValueOnce([{ rows: vecRows }, { rows: ftsRows }]);
		const { hybrid_search, __reset_turso } = await import('../turso');
		__reset_turso();
		const env = { TURSO_URL: 'https://apexlinks-ed.turso.io', TURSO_AUTH_TOKEN: 'tok' };
		const hits = await hybrid_search(env, {
			collection: 'x2_listing',
			query_text: 'plumber',
			query_vector: new Array(1024).fill(0.01),
			kind: 's',
			geo: { lat: 9.06, lng: 7.49, radius_km: 25 },
			limit: 10
		});

		expect(mockBatch).toHaveBeenCalledTimes(1);
		expect(mockBatch.mock.calls[0][1]).toBe('read');
		// l1 appears in both vector & FTS5 so RRF ranks it #1; l_far is filtered out by Haversine radius
		expect(hits.map((h) => h.id)).toEqual(['l1', 'l2']);
	});
});

describe('Workers AI embeddings & SubQ Savant LLM contract', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('embed_many uses Cloudflare Workers AI @cf/baai/bge-m3 (1024-d) instead of OpenRouter', async () => {
		const vec = new Array(1024).fill(0.5);
		const mockAi = { run: vi.fn().mockResolvedValue({ data: [vec] }) };
		const { embed_many } = await import('../or');
		const res = await embed_many({ AI: mockAi } as never, ['plumber near me'], 'q');
		expect(mockAi.run).toHaveBeenCalledWith('@cf/baai/bge-m3', { text: ['plumber near me'] });
		expect(res).toHaveLength(1);
		expect(res[0]).toHaveLength(1024);
	});

	it('quick() calls SubQ Savant API without temperature !== 1 or reasoning_effort: none', async () => {
		const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
			new Response(JSON.stringify({ choices: [{ message: { content: 'great match' } }] }), {
				status: 200,
				headers: { 'content-type': 'application/json' }
			})
		);
		const { quick } = await import('../or');
		const out = await quick({ SUBQ_API_KEY: 'sk-subq-test' } as never, 'sys', 'usr');
		expect(out).toBe('great match');
		expect(fetchSpy).toHaveBeenCalledWith(
			'https://api.subq.ai/v1/chat/completions',
			expect.objectContaining({
				method: 'POST',
				headers: expect.objectContaining({ Authorization: 'Bearer sk-subq-test' })
			})
		);
		const sentBody = JSON.parse(String(fetchSpy.mock.calls[0][1]?.body));
		expect(sentBody.model).toBe('subq-savant-latest');
		expect(sentBody.temperature).toBeUndefined();
		expect(sentBody.reasoning_effort).toBeUndefined();
		fetchSpy.mockRestore();
	});
});
