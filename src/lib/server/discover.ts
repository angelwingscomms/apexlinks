import { ensure, search, f, eq, ZV } from './qdrant';
import { embed, type AiEnv } from './or';
import { is_device_only } from './user';
import { card, listings as store, type ListingView } from './listings';
import { edge } from './edge';
import { arrange, type Spot } from '$lib/near';
import type { User } from '$lib/types';

export type Person = { id: string; n: string; a?: string; g?: number; at?: string; s?: number };
export type Discover = {
	people: Person[];
	listings: ListingView[];
	// the embedding was unavailable: results are the latest, not the closest
	busy?: true;
};

const place = (u: User) => [u.ci, u.st, u.co].filter(Boolean).join(', ') || undefined;

// listings throw on outages; the home page should lose one shelf, not the whole answer
const safe = <T>(p: Promise<T[]>): Promise<T[]> => p.catch(() => []);

// the front page is a shop window: only show what reads as a real person or listing
const real_text = (t?: string) => !!t && t.trim().length >= 12 && !/[<>]/.test(t);

// a photo says enough on its own; without one, the words have to
const worth = (l: ListingView) => !!l.ph?.length || real_text(l.n + ' ' + l.a);

const MIN = 0.26;

/** one embedding, two shelves: everything on apexlinks that is close to what someone typed */
export async function discover(
	env: AiEnv,
	q: string,
	me?: string,
	here?: Spot | null,
	bg?: (p: Promise<unknown>) => void
): Promise<Discover> {
	if (!q) return latest(env, here ?? null, bg);
	await ensure(env);
	const vec = await embed(env, q, 'q');
	if (vec === ZV || !vec.some((v) => v !== 0))
		return { ...(await latest(env, here ?? null)), busy: true };

	const [hits, found] = await Promise.all([
		search(env, vec, f(eq('s', 'u')), 40),
		safe(store.list(env, { q, vec, limit: 40 }))
	]);
	const people = hits
		.filter((h) => String(h.id) !== me && (h.score ?? 0) >= MIN)
		.map((h) => ({ id: String(h.id), u: h.payload as unknown as User, s: h.score }))
		.filter(
			({ u }) =>
				!is_device_only(u) && (u.u || u.n) && real_text(u.a) && !/[<>]/.test(u.u ?? u.n ?? '')
		)
		.slice(0, 6)
		.map(({ id, u, s }) => ({ id, n: (u.u ?? u.n)!, a: u.a, g: u.ag, at: place(u), s }));
	const listings = found.filter(worth);
	return { people, listings };
}

/** what is close and new, for the page before anyone types: proof that people are here */
async function latest(
	env: AiEnv,
	here: Spot | null,
	bg?: (p: Promise<unknown>) => void
): Promise<Discover> {
	const all = await safe(
		edge('latest', bg, async () =>
			(await store.list(env, { limit: 60 })).filter(worth).map(card)
		)
	);
	return { people: [], listings: arrange(all, here, 'best').slice(0, 12) };
}
