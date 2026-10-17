import { describe, it, expect, vi, beforeEach } from 'vitest';

const calls = vi.hoisted(() => ({
	upsert: vi.fn(),
	retrieve_one: vi.fn(),
	set_payload: vi.fn(),
	scroll: vi.fn()
}));

vi.mock('../qdrant', async (importActual) => {
	const actual = await importActual<typeof import('../qdrant')>();
	return {
		...actual,
		ensure: async () => {},
		upsert: calls.upsert,
		retrieve_one: calls.retrieve_one,
		set_payload: (...a: unknown[]) => Promise.resolve(calls.set_payload(...a)),
		scroll: calls.scroll
	};
});

import { create_post, build_tree, feed, thread, posts_by, PostError, type Post } from '../posts';

const post = (over: Partial<Post>): Post => ({
	s: 'po',
	id: over.id ?? crypto.randomUUID(),
	x: 'hi',
	au: 'u1',
	d: 1000,
	pt: '',
	rt: '',
	...over
});

beforeEach(() => vi.clearAllMocks());

describe('create_post', () => {
	it('writes a top-level post with pt empty and rt pointing at itself, no vector', async () => {
		await create_post({} as never, 'u1', '  hello  ');
		expect(calls.upsert.mock.calls[0][1][0].payload.pt).toBe('');
		const p = calls.upsert.mock.calls[0][1][0];
		expect(p.payload.rt).toBe(p.id);
		expect(p.vector).toEqual({});
	});

	it('a reply to a reply still hangs off the root and bumps the direct parent count', async () => {
		const root = post({ id: 'root' });
		root.rt = 'root';
		const mid = post({ id: 'mid', pt: 'root', rt: 'root' });
		mid.rc = 2;
		calls.retrieve_one.mockResolvedValue({ payload: mid });
		await create_post({} as never, 'u2', 'deep', 'mid');
		const p = calls.upsert.mock.calls[0][1][0].payload;
		expect(p.rt).toBe('root');
		expect(p.pt).toBe('mid');
		expect(calls.set_payload).toHaveBeenCalledWith({} as never, 'mid', { rc: 3 });
	});

	it('rejects empty text, over-long text, and replies to missing posts', async () => {
		await expect(create_post({} as never, 'u1', '   ')).rejects.toMatchObject({ c: 400 });
		await expect(create_post({} as never, 'u1', 'x'.repeat(1001))).rejects.toMatchObject({
			c: 400
		});
		calls.retrieve_one.mockResolvedValue(null);
		await expect(create_post({} as never, 'u1', 'x', 'gone')).rejects.toBeInstanceOf(PostError);
	});
});

describe('build_tree', () => {
	it('nests children under their parent, oldest first, any depth', () => {
		const root = post({ id: 'root' });
		root.rt = 'root';
		const t = build_tree(root, [
			post({ id: 'b', pt: 'root', rt: 'root', d: 2000 }),
			post({ id: 'a', pt: 'root', rt: 'root', d: 1500 }),
			post({ id: 'c', pt: 'b', rt: 'root', d: 3000 })
		])!;
		expect(t.c.map((k) => k.p.id)).toEqual(['a', 'b']);
		expect(t.c[1].c[0].p.id).toBe('c');
	});

	it('drops replies whose parent is gone and refuses a non-post root', () => {
		const root = post({ id: 'root' });
		root.rt = 'root';
		expect(build_tree(root, [post({ id: 'x', pt: 'ghost', rt: 'root' })])!.c).toEqual([]);
		expect(build_tree(post({ s: 'u' } as unknown as Post), [])).toBeNull();
	});
});

describe('feed', () => {
	it('scrolls top-level posts only, newest first, honouring the cursor', async () => {
		calls.scroll.mockResolvedValue([]);
		await feed({} as never, 5000);
		const arg = calls.scroll.mock.calls[0];
		expect(arg[4]).toEqual({ key: 'd', direction: 'desc', start_from: 5000 });
		expect(JSON.stringify(arg[1])).toContain('"pt"');
	});
});

describe('private replies', () => {
	const root = post({ id: 'root', au: 'poster', an: 1 });
	root.rt = 'root';
	const secret = post({ id: 'pv1', au: 'replier', pt: 'root', rt: 'root', pv: 1, an: 0 });
	const open = post({ id: 'r2', au: 'someone', pt: 'root', rt: 'root', an: 0 });

	beforeEach(() => {
		calls.retrieve_one.mockResolvedValue({ payload: root });
		calls.scroll.mockResolvedValue([{ payload: secret }, { payload: open }]);
	});

	const ids = (t: Awaited<ReturnType<typeof thread>>) => t!.c.map((k) => k.p.id);

	it('a third person never sees a private reply', async () => {
		expect(ids(await thread({} as never, 'root', 'stranger'))).toEqual(['r2']);
		expect(ids(await thread({} as never, 'root'))).toEqual(['r2']);
	});

	it('its writer and the root author both see it', async () => {
		expect(ids(await thread({} as never, 'root', 'replier'))).toContain('pv1');
		expect(ids(await thread({} as never, 'root', 'poster'))).toContain('pv1');
	});

	it('writing one never hands the replier the anonymous author', async () => {
		const out = await create_post({} as never, 'replier', 'same here', 'root', false, true);
		expect(out.to).toBe('poster');
		const { to: _drop, ...sent } = out;
		expect(JSON.stringify(sent)).not.toContain('poster');
		expect(calls.upsert.mock.calls[0][1][0].payload).toMatchObject({ pv: 1, an: 0 });
	});

	it('a private reply needs a post to reply to', async () => {
		await expect(create_post({} as never, 'u1', 'x', undefined, false, true)).rejects.toMatchObject(
			{
				c: 400
			}
		);
	});
});

describe('posts_by', () => {
	it('asks only for named top-level posts by that person', async () => {
		calls.scroll.mockResolvedValue([]);
		await posts_by({} as never, 'u1');
		const must = calls.scroll.mock.calls[0][1].must;
		expect(must).toContainEqual({ key: 'au', match: { value: 'u1' } });
		expect(must).toContainEqual({ key: 'an', match: { value: 0 } });
		expect(must).toContainEqual({ key: 'pt', match: { value: '' } });
	});
});

describe('delete_post', () => {
	it('only the author can delete, and it keeps its place', async () => {
		const { delete_post } = await import('../posts');
		calls.retrieve_one.mockResolvedValue({ payload: post({ id: 'p1', au: 'u1' }) });
		await expect(delete_post({} as never, 'p1', 'u2')).rejects.toMatchObject({ c: 403 });
		await delete_post({} as never, 'p1', 'u1');
		expect(calls.set_payload).toHaveBeenCalledWith({} as never, 'p1', { x: '', dl: 1 });
	});

	it('a deleted post leaves the feed but its replies still load', async () => {
		calls.scroll.mockResolvedValue([{ payload: post({ id: 'gone', dl: 1 }) }]);
		expect(await feed({} as never)).toEqual([]);
		const root = post({ id: 'root', dl: 1 });
		root.rt = 'root';
		const t = build_tree(root, [post({ id: 'kid', pt: 'root', rt: 'root' })])!;
		expect(t.p.x).toBe('deleted');
		expect(t.c[0].p.id).toBe('kid');
	});
});
