import { ensure, search, f, eq, ZV } from './qdrant';
import { embed, type AiEnv } from './or';
import { is_device_only } from './user';
import { products } from './products';
import { services } from './services';
import type { ListingView } from './listings';
import type { User } from '$lib/types';

export type Person = { id: string; n: string; a?: string; g?: number; at?: string; s?: number };
export type Listing = ListingView & { k: 'product' | 'service' };
export type Discover = {
	people: Person[];
	listings: Listing[];
	// the embedding was unavailable (free tier spent): results are the latest, not the closest
	busy?: true;
};

const place = (u: User) => [u.ci, u.st, u.co].filter(Boolean).join(', ') || undefined;

// listings throw on outages; the home page should lose one shelf, not the whole answer
const safe = <T>(p: Promise<T[]>): Promise<T[]> => p.catch(() => []);

// the front page is a shop window: only show what reads as a real person or listing
const real_text = (t?: string) => !!t && t.trim().length >= 12 && !/[<>]/.test(t);

// nemotron cosine: real matches land at 0.25 and up, unrelated things at 0.16 and below
const MIN = 0.22;

const by_score = (a: { sc: number | null }, b: { sc: number | null }) => (b.sc ?? 0) - (a.sc ?? 0);

/** one embedding, two shelves: everything on apexlinks that is close to what someone typed */
export async function discover(env: AiEnv, q: string, me?: string): Promise<Discover> {
	await ensure(env);
	if (!q) return latest(env);
	const vec = await embed(env, q, 'q');
	if (vec === ZV || !vec.some((v) => v !== 0)) return { ...(await latest(env)), busy: true };

	const [hits, prods, servs] = await Promise.all([
		search(env, vec, f(eq('s', 'u')), 40),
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
	return { people, listings };
}

/** what is new, for the page before anyone types: proof that people are here */
async function latest(env: AiEnv): Promise<Discover> {
	const [prods, servs] = await Promise.all([
		safe(products.list(env, '', undefined, 6)),
		safe(services.list(env, '', undefined, 6))
	]);
	const listings = [
		...prods.map((l) => ({ ...l, k: 'product' as const })),
		...servs.map((l) => ({ ...l, k: 'service' as const }))
	]
		.filter((l) => real_text(l.n + ' ' + l.a))
		.sort((a, b) => b.d - a.d)
		.slice(0, 6);
	return { people: [], listings };
}
