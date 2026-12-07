import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { embed, embed_many, quick } from '../or';
import { DIM, ZV } from '../qdrant';

const aiRun = vi.fn();
const ENV = {
	TURSO_URL: 'https://test.turso.io',
	TURSO_AUTH_TOKEN: 'k',
	AI: { run: aiRun },
	SUBQ_API_KEY: 'sk-subq'
};
const vec = (x: number) => new Array(DIM).fill(x);
const unit = 1 / Math.sqrt(DIM);
const ok = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));
const fetchMock = vi.fn();

beforeEach(() => {
	aiRun.mockReset();
	fetchMock.mockReset();
	vi.stubGlobal('fetch', fetchMock);
	vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.unstubAllGlobals());

const sent = () => JSON.parse(fetchMock.mock.calls[0][1].body);

describe('embed_many', () => {
	it('calls Workers AI @cf/baai/bge-m3 and returns normalized 1024-d vectors in order', async () => {
		const v0 = [3, 4, ...new Array(DIM - 2).fill(0)];
		aiRun.mockResolvedValueOnce({ data: [v0, vec(2)] });
		const out = await embed_many(ENV, ['about me', 'a post'], 'p');
		expect(aiRun).toHaveBeenCalledWith('@cf/baai/bge-m3', { text: ['about me', 'a post'] });
		expect(out[0].length).toBe(DIM);
		expect(out[0][0]).toBeCloseTo(0.6);
		expect(out[0][1]).toBeCloseTo(0.8);
		expect(out[1][0]).toBeCloseTo(unit);
	});

	it('skips blank texts without asking the model about them', async () => {
		aiRun.mockResolvedValueOnce({ data: [vec(3)] });
		const out = await embed_many(ENV, ['  ', 'real']);
		expect(aiRun).toHaveBeenCalledWith('@cf/baai/bge-m3', { text: ['real'] });
		expect(out[0]).toBe(ZV);
		expect(out[1][0]).toBeCloseTo(unit);
	});

	it('returns zero vectors when AI binding throws, never throws', async () => {
		aiRun.mockRejectedValueOnce(new Error('ai down'));
		expect(await embed_many(ENV, ['a', 'b'])).toEqual([ZV, ZV]);
	});

	it('rejects a vector of the wrong size', async () => {
		aiRun.mockResolvedValueOnce({ data: [[0.1, 0.2]] });
		expect(await embed(ENV, 'x')).toBe(ZV);
	});

	it('falls back to ZV without AI binding', async () => {
		expect(await embed({ TURSO_URL: 'u', TURSO_AUTH_TOKEN: 'k' }, 'x')).toBe(ZV);
		expect(aiRun).not.toHaveBeenCalled();
	});
});

describe('quick', () => {
	it('calls SubQ Savant and returns only the answer text without temperature or reasoning_effort', async () => {
		fetchMock.mockReturnValue(
			ok({ choices: [{ message: { content: ' you both love boats ' } }] })
		);
		expect(await quick(ENV, 'sys', 'user')).toBe('you both love boats');
		expect(fetchMock.mock.calls[0][0]).toBe('https://api.subq.ai/v1/chat/completions');
		expect(sent().model).toBe('subq-savant-latest');
		expect(sent().temperature).toBeUndefined();
		expect(sent().reasoning_effort).toBeUndefined();
		expect(sent().messages).toEqual([
			{ role: 'system', content: 'sys' },
			{ role: 'user', content: 'user' }
		]);
	});

	it('returns empty on any failure', async () => {
		fetchMock.mockReturnValue(Promise.resolve(new Response('', { status: 503 })));
		expect(await quick(ENV, 'sys', 'user')).toBe('');
		fetchMock.mockReturnValue(Promise.reject(new Error('net')));
		expect(await quick(ENV, 'sys', 'user')).toBe('');
	});
});

describe('rate-limit slices', () => {
	const lim = (success: boolean) => ({ limit: vi.fn().mockResolvedValue({ success }) });

	it('a spent search slice leaves documents embedding', async () => {
		const env = { ...ENV, RL_OR_Q: lim(false), RL_OR_P: lim(true) };
		aiRun.mockResolvedValue({ data: [vec(1)] });
		expect(await embed(env, 'jazz', 'q')).toBe(ZV);
		expect(aiRun).not.toHaveBeenCalled();
		expect((await embed(env, 'about me', 'p'))[0]).toBeCloseTo(unit);
		expect(env.RL_OR_P.limit).toHaveBeenCalledWith({ key: 'or' });
	});

	it('a spent quick slice skips the model', async () => {
		expect(await quick({ ...ENV, RL_OR_QUICK: lim(false) }, 'sys', 'user')).toBe('');
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
