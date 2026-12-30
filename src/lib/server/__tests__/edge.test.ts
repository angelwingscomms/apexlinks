import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { edge, edge_drop } from '../edge';

const kept = new Map<string, Response>();
beforeEach(() => {
	kept.clear();
	vi.useFakeTimers();
	vi.stubGlobal('caches', {
		default: {
			match: async (r: Request) => kept.get(r.url)?.clone(),
			put: async (r: Request, res: Response) => void kept.set(r.url, res),
			delete: async (r: Request) => kept.delete(r.url)
		}
	});
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

describe('edge', () => {
	it('asks once, then answers from the cache', async () => {
		const fn = vi.fn(async () => [1]);
		expect(await edge('k', undefined, fn)).toEqual([1]);
		expect(await edge('k', undefined, fn)).toEqual([1]);
		expect(fn).toHaveBeenCalledTimes(1);
	});
	it('answers an old entry at once and refreshes it behind', async () => {
		const bg: Promise<unknown>[] = [];
		await edge('k', undefined, async () => ['old']);
		vi.advanceTimersByTime(31_000);
		expect(await edge('k', (p) => bg.push(p), async () => ['new'])).toEqual(['old']);
		await Promise.all(bg);
		await Promise.all(bg);
		expect(await edge('k', undefined, async () => ['never'])).toEqual(['new']);
	});
	it('never keeps an empty answer, which may be an outage', async () => {
		await edge('k', undefined, async () => []);
		await edge('n', undefined, async () => null);
		expect(kept.size).toBe(0);
	});
	it('never keeps a failure', async () => {
		await expect(edge('k', undefined, () => Promise.reject(new Error('db')))).rejects.toThrow('db');
		expect(kept.size).toBe(0);
	});
	it('forgets on drop', async () => {
		await edge('k', undefined, async () => [1]);
		await edge_drop('k');
		expect(await edge('k', undefined, async () => [2])).toEqual([2]);
	});
	it('goes straight to the source where there is no cache', async () => {
		vi.stubGlobal('caches', undefined);
		expect(await edge('k', undefined, async () => [1])).toEqual([1]);
	});
});
