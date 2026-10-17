import {
	ensure,
	upsert,
	retrieve_one,
	retrieve_many,
	scroll,
	search,
	set_payload,
	f,
	f_not,
	eq,
	new_id,
	type QEnv
} from './qdrant';
import { stale } from './vectors';

export const MAX_LEN = 1000;
export const FEED_N = 20;
const THREAD_MAX = 500;

export interface Post {
	s: 'po';
	id: string;
	x: string; // text
	au: string; // author uid
	d: number; // created ts
	pt: string; // parent post id, '' on top-level
	rt: string; // root post id (self on top-level)
	rc?: number; // direct reply count, bumped read-modify-write
	an?: 0 | 1; // 1 anonymous, 0 attached to profile; missing (legacy) is treated as anonymous
}

export type PostView = {
	id: string;
	x: string;
	d: number;
	rc: number;
	an?: 1;
	au?: string;
	u?: string;
};
export type PostNode = { p: PostView; c: PostNode[] };

export class PostError extends Error {
	constructor(
		public c: number,
		message: string
	) {
		super(message);
	}
}

const is_anon = (p: Pick<Post, 'an'>): boolean => p.an !== 0;

const view = (p: Post, names?: Record<string, string>): PostView => {
	const base = { id: p.id, x: p.x, d: p.d, rc: p.rc ?? 0 };
	if (is_anon(p)) return p.an === 1 ? { ...base, an: 1 as const } : { ...base, an: 1 as const };
	const u = names?.[p.au];
	return { ...base, au: p.au, u: u ?? p.au };
};

const body = (pt: { payload: unknown } | null): Post | null =>
	(pt?.payload as Post | undefined) ?? null;

async function names_for(env: QEnv, posts: Post[]): Promise<Record<string, string>> {
	const ids = [...new Set(posts.filter((p) => p.an === 0).map((p) => p.au))];
	if (!ids.length) return {};
	const pts = await retrieve_many(env, ids);
	const out: Record<string, string> = {};
	for (const pt of pts) {
		const u = pt.payload as unknown as { s?: string; u?: string };
		if (u?.s === 'u' && u.u) out[String(pt.id)] = u.u;
	}
	for (const id of ids) out[id] ??= id;
	return out;
}

export async function create_post(
	env: QEnv,
	uid: string,
	text: string,
	pid?: string,
	anon?: boolean
): Promise<PostView> {
	await ensure(env);
	const x = text.trim();
	if (!x) throw new PostError(400, 'empty');
	if (x.length > MAX_LEN) throw new PostError(400, 'too_long');
	let parent: Post | null = null;
	if (pid) {
		parent = body(await retrieve_one(env, pid));
		if (!parent || parent.s !== 'po') throw new PostError(404, 'not_found');
	}
	const id = new_id();
	const p: Post = {
		s: 'po',
		id,
		x,
		au: uid,
		d: Date.now(),
		pt: pid ?? '',
		rt: parent ? parent.rt : id,
		an: anon ? 1 : 0
	};
	await upsert(env, [
		{ id, vector: {}, payload: { ...p, ...stale() } as unknown as Record<string, unknown> }
	]);
	if (parent) await set_payload(env, pid!, { rc: (parent.rc ?? 0) + 1 }).catch(() => {});
	if (is_anon(p)) return view(p);
	const names = await names_for(env, [p]).catch(() => ({}));
	return view(p, names);
}

export async function feed(env: QEnv, cursor?: number): Promise<PostView[]> {
	await ensure(env);
	const pts = (await scroll(env, f(eq('s', 'po'), eq('pt', '')), FEED_N, undefined, {
		key: 'd',
		direction: 'desc',
		...(cursor ? { start_from: cursor } : {})
	})) as unknown as { payload: Post }[];
	const posts = pts.map((pt) => pt.payload);
	const names = await names_for(env, posts).catch(() => ({}));
	return posts.map((p) => view(p, names));
}

/**
 * Top-level posts closest in meaning to vec, through view() like every post that leaves the
 * server. not_by leaves out one author's posts (yours, for "posts like me").
 */
export async function search_posts(
	env: QEnv,
	vec: number[],
	not_by?: string,
	limit = 20
): Promise<PostView[]> {
	await ensure(env);
	const hits = (await search(
		env,
		vec,
		f_not([eq('s', 'po'), eq('pt', '')], not_by ? [eq('au', not_by)] : []),
		limit
	)) as unknown as { payload: Post }[];
	const posts = hits.map((h) => h.payload);
	const names = await names_for(env, posts).catch(() => ({}));
	return posts.map((p) => view(p, names));
}

/** the whole thread in one scroll (rt is on every reply), assembled into a tree */
export async function thread(env: QEnv, id: string): Promise<PostNode | null> {
	await ensure(env);
	const root = body(await retrieve_one(env, id));
	if (!root || root.s !== 'po') return null;
	const rest = (await scroll(env, f(eq('s', 'po'), eq('rt', root.rt)), THREAD_MAX)) as unknown as {
		payload: Post;
	}[];
	const posts = rest.map((pt) => pt.payload);
	const names = await names_for(env, [root, ...posts]).catch(() => ({}));
	return build_tree(root, posts, names);
}

/** pure: nests by pt, children oldest first; replies whose parent is missing are dropped */
export function build_tree(
	root: Post,
	rest: Post[],
	names?: Record<string, string>
): PostNode | null {
	if (root.s !== 'po') return null;
	const by_id = new Map<string, Post>(rest.map((p) => [p.id, p]));
	by_id.set(root.id, root);
	const kids = new Map<string, Post[]>();
	for (const p of rest) {
		if (!by_id.has(p.pt) || p.rt !== root.rt) continue;
		kids.set(p.pt, [...(kids.get(p.pt) ?? []), p]);
	}
	for (const list of kids.values()) list.sort((a, b) => a.d - b.d);
	const node = (p: Post): PostNode => ({
		p: view(p, names),
		c: (kids.get(p.id) ?? []).map(node)
	});
	return node(root);
}
