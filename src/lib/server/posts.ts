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
	pv?: 1; // private reply: only its writer and the root post's author ever see it
	dl?: 1; // deleted by its author: text gone, place in the thread kept
}

export type PostView = {
	id: string;
	x: string;
	d: number;
	rc: number;
	an?: 1;
	au?: string;
	u?: string;
	pv?: 1;
	dl?: 1;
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
	if (p.dl) return { id: p.id, x: 'deleted', d: p.d, rc: p.rc ?? 0, dl: 1, an: 1 };
	const base = { id: p.id, x: p.x, d: p.d, rc: p.rc ?? 0, ...(p.pv ? { pv: 1 as const } : {}) };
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
	anon?: boolean,
	pv?: boolean
): Promise<PostView & { to?: string }> {
	await ensure(env);
	const x = text.trim();
	if (!x) throw new PostError(400, 'empty');
	if (x.length > MAX_LEN) throw new PostError(400, 'too_long');
	if (pv && !pid) throw new PostError(400, 'private_needs_parent');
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
		// a private reply is always signed: the author decides whether to answer a known person
		an: anon && !pv ? 1 : 0,
		...(pv ? { pv: 1 as const } : {})
	};
	await upsert(env, [
		{ id, vector: {}, payload: { ...p, ...stale() } as unknown as Record<string, unknown> }
	]);
	if (parent) await set_payload(env, pid!, { rc: (parent.rc ?? 0) + 1 }).catch(() => {});
	if (is_anon(p)) return view(p);
	const names = await names_for(env, [p]).catch(() => ({}));
	// the caller notifies the root author; to stays server side and never reaches the replier
	if (pv) {
		const root = parent!.rt === parent!.id ? parent! : body(await retrieve_one(env, parent!.rt));
		return { ...view(p, names), to: root?.au };
	}
	return view(p, names);
}

export async function feed(env: QEnv, cursor?: number): Promise<PostView[]> {
	await ensure(env);
	const pts = (await scroll(env, f(eq('s', 'po'), eq('pt', '')), FEED_N, undefined, {
		key: 'd',
		direction: 'desc',
		...(cursor ? { start_from: cursor } : {})
	})) as unknown as { payload: Post }[];
	const posts = pts.map((pt) => pt.payload).filter((p) => !p.dl);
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
	limit = 20,
	min = 0
): Promise<PostView[]> {
	await ensure(env);
	const hits = (await search(
		env,
		vec,
		f_not([eq('s', 'po'), eq('pt', '')], not_by ? [eq('au', not_by)] : []),
		limit
	)) as unknown as { payload: Post; score?: number }[];
	const posts = hits
		.filter((h) => (h.score ?? 1) >= min)
		.map((h) => h.payload)
		.filter((p) => !p.dl);
	const names = await names_for(env, posts).catch(() => ({}));
	return posts.map((p) => view(p, names));
}

/** the whole thread in one scroll (rt is on every reply), assembled into a tree */
export async function thread(env: QEnv, id: string, viewer?: string): Promise<PostNode | null> {
	await ensure(env);
	const root = body(await retrieve_one(env, id));
	if (!root || root.s !== 'po') return null;
	const rest = (await scroll(env, f(eq('s', 'po'), eq('rt', root.rt)), THREAD_MAX)) as unknown as {
		payload: Post;
	}[];
	const top = root.rt === root.id ? root : body(await retrieve_one(env, root.rt));
	const may_see = (p: Post) => !p.pv || (!!viewer && (viewer === p.au || viewer === top?.au));
	const posts = rest.map((pt) => pt.payload).filter(may_see);
	if (!may_see(root)) return null;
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

/** true when uid wrote the thread's root post, the one person private replies are for */
export async function wrote_root(env: QEnv, id: string, uid: string): Promise<boolean> {
	if (!uid) return false;
	const p = body(await retrieve_one(env, id));
	const root = p && p.rt !== p.id ? body(await retrieve_one(env, p.rt)) : p;
	return root?.au === uid;
}

/** a dm opened from a named post starts with that post quoted; anonymous ones never resolve */
export async function quote_of(env: QEnv, id: string, author: string): Promise<string> {
	const p = body(await retrieve_one(env, id).catch(() => null));
	if (!p || p.s !== 'po' || is_anon(p) || p.pv || p.au !== author) return '';
	const x = p.x.length > 140 ? `${p.x.slice(0, 140).trimEnd()}…` : p.x;
	return `“${x}”\n`;
}

/** someone's named top-level posts, newest first; anonymous ones never appear on a profile */
export async function posts_by(env: QEnv, uid: string, limit = 20): Promise<PostView[]> {
	await ensure(env);
	const pts = (await scroll(
		env,
		f(eq('s', 'po'), eq('au', uid), eq('an', 0), eq('pt', '')),
		limit,
		undefined,
		{
			key: 'd',
			direction: 'desc'
		}
	)) as unknown as { payload: Post }[];
	const posts = pts.map((pt) => pt.payload).filter((p) => !p.dl);
	const names = await names_for(env, posts).catch(() => ({}));
	return posts.map((p) => view(p, names));
}

/** only the author; soft, so the replies under it keep their place */
export async function delete_post(env: QEnv, id: string, uid: string): Promise<void> {
	const p = body(await retrieve_one(env, id, false, true));
	if (!p || p.s !== 'po') throw new PostError(404, 'not_found');
	if (p.au !== uid) throw new PostError(403, 'not_yours');
	await set_payload(env, id, { x: '', dl: 1 });
}
