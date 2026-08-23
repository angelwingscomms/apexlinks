import {
	ensure,
	upsert,
	retrieve_one,
	scroll,
	set_payload,
	f,
	eq,
	new_id,
	type QEnv
} from './qdrant';

export const MAX_LEN = 1000;
export const FEED_N = 20;
const THREAD_MAX = 500;

// anonymous board: s='po', pt='' on top-level posts (eq-filterable — strict mode needs an
// index, not absence), rt = thread root id so one scroll fetches a whole thread at any depth
export interface Post {
	s: 'po';
	id: string;
	x: string; // text
	au: string; // author uid
	d: number; // created ts
	pt: string; // parent post id, '' on top-level
	rt: string; // root post id (self on top-level)
	rc?: number; // direct reply count, bumped read-modify-write
}

export type PostView = { id: string; x: string; d: number; rc: number };
export type PostNode = { p: PostView; c: PostNode[] };

export class PostError extends Error {
	constructor(
		public c: number,
		message: string
	) {
		super(message);
	}
}

const view = (p: Post): PostView => ({ id: p.id, x: p.x, d: p.d, rc: p.rc ?? 0 });
// every read path unwraps the qdrant point's .payload (repo convention — see notes.ts)
const body = (pt: { payload: unknown } | null): Post | null =>
	(pt?.payload as Post | undefined) ?? null;

export async function create_post(
	env: QEnv,
	uid: string,
	text: string,
	pid?: string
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
		rt: parent ? parent.rt : id
	};
	await upsert(env, [{ id, vector: {}, payload: p as unknown as Record<string, unknown> }]);
	if (parent)
		await set_payload(env, pid!, { rc: (parent.rc ?? 0) + 1 }).catch(() => {
			/* count is cosmetic — the reply itself is already durable */
		});
	return view(p);
}

export async function feed(env: QEnv, cursor?: number): Promise<PostView[]> {
	await ensure(env);
	const pts = (await scroll(env, f(eq('s', 'po'), eq('pt', '')), FEED_N, undefined, {
		key: 'd',
		direction: 'desc',
		...(cursor ? { start_from: cursor } : {})
	})) as unknown as { payload: Post }[];
	return pts.map((pt) => view(pt.payload));
}

/** the whole thread in one scroll (rt is on every reply), assembled into a tree */
export async function thread(env: QEnv, id: string): Promise<PostNode | null> {
	await ensure(env);
	const root = body(await retrieve_one(env, id));
	if (!root || root.s !== 'po') return null;
	const rest = (await scroll(env, f(eq('s', 'po'), eq('rt', root.rt)), THREAD_MAX)) as unknown as {
		payload: Post;
	}[];
	return build_tree(
		root,
		rest.map((pt) => pt.payload)
	);
}

/** pure: nests by pt, children oldest first; replies whose parent is missing are dropped */
export function build_tree(root: Post, rest: Post[]): PostNode | null {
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
		p: view(p),
		c: (kids.get(p.id) ?? []).map(node)
	});
	return node(root);
}
