import { ensure, search, f, eq, ZV } from './qdrant';
import { embed, type AiEnv } from './or';
import { is_device_only } from './user';
import { search_groups, list_groups, type GroupView } from './group';
import { search_posts, feed, type PostView } from './posts';
import { products } from './products';
import { services } from './services';
import type { ListingView } from './listings';
import type { User } from '$lib/types';

export type Person = { id: string; n: string; a?: string; g?: number; at?: string; s?: number };
export type Room = Pick<GroupView, 'id' | 'name' | 'description' | 'tags' | 'score'> & { m: number };
export type Listing = ListingView & { k: 'product' | 'service' };
export type Discover = {
	people: Person[];
	rooms: Room[];
	posts: PostView[];
	listings: Listing[];
	// the embedding was unavailable (free tier spent): results are the latest, not the closest
	busy?: true;
};

const room = (g: GroupView): Room => ({
	id: g.id,
	name: g.name,
	description: g.description,
	tags: g.tags,
	score: g.score,
	m: g.members.length
});

const place = (u: User) => [u.ci, u.st, u.co].filter(Boolean).join(', ') || undefined;

// listings throw on outages; the home page should lose one shelf, not the whole answer
const safe = <T>(p: Promise<T[]>): Promise<T[]> => p.catch(() => []);

// the front page is a shop window: only show what reads as a real person, room or post
const real_text = (t?: string) => !!t && t.trim().length >= 12 && !/[<>]/.test(t);
const good_room = (g: GroupView) => real_text(g.description) && g.roomState === 'a';
const good_post = (p: PostView) => real_text(p.x);

// nemotron cosine: real matches land at 0.25 and up, unrelated things at 0.16 and below
const MIN = 0.22;

const by_score = (a: { sc: number | null }, b: { sc: number | null }) => (b.sc ?? 0) - (a.sc ?? 0);

/** one embedding, four shelves: everything on apexlinks that is close to what someone typed */
export async function discover(env: AiEnv, q: string, me?: string): Promise<Discover> {
	await ensure(env);
	if (!q) return latest(env);
	const vec = await embed(env, q, 'q');
	if (vec === ZV || !vec.some((v) => v !== 0)) return { ...(await latest(env)), busy: true };

	const [hits, rooms, posts, prods, servs] = await Promise.all([
		search(env, vec, f(eq('s', 'u')), 40),
		safe(search_groups(env, q, undefined, 12, vec)),
		safe(search_posts(env, vec, undefined, 12, MIN)),
		safe(products.list(env, q, vec, 4)),
		safe(services.list(env, q, vec, 4))
	]);
	const people = hits
		.filter((h) => String(h.id) !== me && (h.score ?? 0) >= MIN)
		.map((h) => ({ id: String(h.id), u: h.payload as unknown as User, s: h.score }))
		.filter(({ u }) => !is_device_only(u) && (u.u || u.n) && real_text(u.a) && !/[<>]/.test(u.u ?? u.n ?? ''))
		.slice(0, 6)
		.map(({ id, u, s }) => ({ id, n: (u.u ?? u.n)!, a: u.a, g: u.ag, at: place(u), s }));
	const listings = [
		...prods.map((l) => ({ ...l, k: 'product' as const })),
		...servs.map((l) => ({ ...l, k: 'service' as const }))
	]
		.filter((l) => real_text(l.n + ' ' + l.a) && (l.sc ?? 0) >= MIN)
		.sort(by_score)
		.slice(0, 4);
	return {
		people,
		rooms: rooms
			.filter((g) => good_room(g) && (g.score ?? 0) >= MIN)
			.slice(0, 4)
			.map(room),
		posts: posts.filter(good_post).slice(0, 4),
		listings
	};
}

/** what is new, for the page before anyone types: proof that people are here */
async function latest(env: AiEnv): Promise<Discover> {
	const [rooms, posts, prods, servs] = await Promise.all([
		safe(list_groups(env, undefined, 50)),
		safe(feed(env)),
		safe(products.list(env, '', undefined, 4)),
		safe(services.list(env, '', undefined, 4))
	]);
	const listings = [
		...prods.map((l) => ({ ...l, k: 'product' as const })),
		...servs.map((l) => ({ ...l, k: 'service' as const }))
	]
		.filter((l) => real_text(l.n + ' ' + l.a))
		.sort((a, b) => b.d - a.d)
		.slice(0, 4);
	return {
		people: [],
		rooms: rooms.filter(good_room).slice(0, 4).map(room),
		posts: posts.filter(good_post).slice(0, 4),
		listings
	};
}
