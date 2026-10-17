import { describe, it, expect, vi, beforeEach } from 'vitest';

const { searchMock, embedMock, freshMock } = vi.hoisted(() => ({
	searchMock: vi.fn(),
	embedMock: vi.fn(),
	freshMock: vi.fn()
}));
vi.mock('$env/dynamic/private', () => ({ env: {} }));
vi.mock('$lib/server/rl', () => ({ guard: vi.fn() }));
vi.mock('$lib/server/or', () => ({ embed: embedMock }));
vi.mock('$lib/server/vectors', () => ({ fresh_vector: freshMock }));
vi.mock('$lib/server/qdrant', async () => {
	const actual = await vi.importActual<typeof import('$lib/server/qdrant')>('$lib/server/qdrant');
	return { ...actual, ensure: vi.fn(), search: searchMock, retrieve_many: vi.fn(async () => []) };
});

import { GET } from '../+server';

const event = (qs: string, user: { id: string } | null = null) =>
	({
		url: new URL(`https://x/api/posts/search?${qs}`),
		locals: { user },
		platform: undefined
	}) as unknown as Parameters<typeof GET>[0];

const anon = {
	id: 'p1',
	s: 'po',
	x: 'moved here and eat alone',
	au: 'secret-uid',
	d: 1,
	pt: '',
	rt: 'p1',
	an: 1
};

beforeEach(() => {
	vi.clearAllMocks();
	embedMock.mockResolvedValue([0.1, 0.2]);
	searchMock.mockResolvedValue([{ id: 'p1', payload: anon }]);
});

describe('GET /api/posts/search', () => {
	it('finds posts by meaning and never reveals an anonymous author', async () => {
		const res = await GET(event('q=lonely'));
		const { posts } = await res.json();
		expect(embedMock).toHaveBeenCalledWith(expect.anything(), 'lonely', 'q');
		expect(posts[0]).toMatchObject({ id: 'p1', an: 1 });
		expect(JSON.stringify(posts)).not.toContain('secret-uid');
	});

	it('posts like me uses your own vector and leaves your posts out', async () => {
		freshMock.mockResolvedValue([0.3]);
		await GET(event('me=1', { id: 'u1' }));
		const filter = searchMock.mock.calls[0][2];
		expect(filter.must_not).toContainEqual({ key: 'au', match: { value: 'u1' } });
	});

	it('posts like me without a description is a 409 the page can explain', async () => {
		freshMock.mockResolvedValue(null);
		const res = await GET(event('me=1', { id: 'u1' }));
		expect(res.status).toBe(409);
	});

	it('says search is down instead of returning nothing when the model fails', async () => {
		embedMock.mockResolvedValue([0, 0]);
		expect((await GET(event('q=x'))).status).toBe(503);
	});
});
