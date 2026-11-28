import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { embed, embed_many, quick } from '../or';
import { DIM, ZV } from '../qdrant';

const ENV = { QDRANT_URL: 'u', QDRANT_KEY: 'k', OPENROUTER: 'key' };
const vec = (x: number) => new Array(DIM).fill(x);
// what embed_many hands back: the same direction, rescaled to length 1
const unit = 1 / Math.sqrt(DIM);
const ok = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));
const fetchMock = vi.fn();

beforeEach(() => {
	fetchMock.mockReset();
	vi.stubGlobal('fetch', fetchMock);
	vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.unstubAllGlobals());

const sent = () => JSON.parse(fetchMock.mock.calls[0][1].body);

describe('embed_many', () => {
	it('prefixes each text of a mixed batch by its own kind', async () => {
		const f = vi.fn().mockResolvedValue(Response.json({ data: [] }));
		vi.stubGlobal('fetch', f);
		await embed_many(ENV, ['a listing', ' ', 'a search'], ['p', 'p', 'q']);
		expect(JSON.parse(f.mock.calls[0][1].body).input).toEqual([
			'passage: a listing',
			'query: a search'
		]);
	});

	it('sends nemotron the prefixed texts and returns vectors in order', async () => {
		// the 8B model sends 4096 numbers: keep the first DIM, rescaled to length 1
		const big = [3, 4, ...new Array(DIM - 2).fill(0), ...new Array(DIM).fill(9)];
		fetchMock.mockReturnValue(ok({ data: [{ embedding: big }, { embedding: vec(2) }] }));
		const out = await embed_many(ENV, ['about me', 'a post'], 'p');
		expect(fetchMock.mock.calls[0][0]).toBe('https://openrouter.ai/api/v1/embeddings');
		expect(sent()).toEqual({
			model: 'nvidia/nemotron-3.5-embed-8b:free',
			input: ['passage: about me', 'passage: a post']
		});
		expect(out[0].length).toBe(DIM);
		expect(out[0][0]).toBeCloseTo(0.6);
		expect(out[0][1]).toBeCloseTo(0.8);
		expect(out[1][0]).toBeCloseTo(unit);
	});

	it('prefixes a search as a query', async () => {
		fetchMock.mockReturnValue(ok({ data: [{ embedding: vec(1) }] }));
		await embed(ENV, 'people who love jazz', 'q');
		expect(sent().input).toEqual(['query: people who love jazz']);
	});

	it('skips blank texts without asking the model about them', async () => {
		fetchMock.mockReturnValue(ok({ data: [{ embedding: vec(3) }] }));
		const out = await embed_many(ENV, ['  ', 'real']);
		expect(sent().input).toEqual(['passage: real']);
		expect(out[0]).toBe(ZV);
		expect(out[1][0]).toBeCloseTo(unit);
	});

	it('returns zero vectors when rate limited, never throws', async () => {
		fetchMock.mockReturnValue(Promise.resolve(new Response('slow down', { status: 429 })));
		expect(await embed_many(ENV, ['a', 'b'])).toEqual([ZV, ZV]);
	});

	it('rejects a vector of the wrong size', async () => {
		fetchMock.mockReturnValue(ok({ data: [{ embedding: [0.1, 0.2] }] }));
		expect(await embed(ENV, 'x')).toBe(ZV);
	});

	it('does not call out without a key', async () => {
		expect(await embed({ QDRANT_URL: 'u', QDRANT_KEY: 'k' }, 'x')).toBe(ZV);
		expect(fetchMock).not.toHaveBeenCalled();
	});
});

describe('quick', () => {
	it('asks lfm and returns only the answer text', async () => {
		fetchMock.mockReturnValue(
			ok({ choices: [{ message: { content: ' you both love boats ', reasoning: 'hmm' } }] })
		);
		expect(await quick(ENV, 'sys', 'user')).toBe('you both love boats');
		expect(sent().model).toBe('liquid/lfm-2.5-2.6b:free');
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

describe('free-tier slices', () => {
	const lim = (success: boolean) => ({ limit: vi.fn().mockResolvedValue({ success }) });

	it('a spent search slice leaves documents embedding', async () => {
		const env = { ...ENV, RL_OR_Q: lim(false), RL_OR_P: lim(true) };
		fetchMock.mockImplementation(() => ok({ data: [{ embedding: vec(1) }] }));
		expect(await embed(env, 'jazz', 'q')).toBe(ZV);
		expect(fetchMock).not.toHaveBeenCalled();
		expect((await embed(env, 'about me', 'p'))[0]).toBeCloseTo(unit);
		expect(env.RL_OR_P.limit).toHaveBeenCalledWith({ key: 'or' });
	});

	it('a spent quick slice skips the model', async () => {
		expect(await quick({ ...ENV, RL_OR_QUICK: lim(false) }, 'sys', 'user')).toBe('');
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
