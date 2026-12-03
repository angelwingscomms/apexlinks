import { json } from '@sveltejs/kit';
import { norm, searched } from '$lib/server/searched';
import { listing_path } from '$lib/links';
import { ORIGIN } from '$lib/seo';
import type { RequestHandler } from './$types';
import type { Discover } from '$lib/server/discover';

type DiscoverPerson = Discover['people'][number];
type DiscoverListing = Discover['listings'][number];

// NLWeb-style ask: one call, plain words in, JSON matches out. Public and read-only, so an
// agent can use it with no key; `searched` already rate limits a cache miss per caller.
export const GET: RequestHandler = async ({ url, locals, platform, getClientAddress }) => {
	const q = norm(url.searchParams.get('q') ?? '');
	if (!q) return json({ query: '', results: [], more: `${ORIGIN}/` });
	const who = locals.user?.id ?? locals.device_id ?? getClientAddress();
	let found: { people: DiscoverPerson[]; listings: DiscoverListing[] };
	try {
		found = await searched(platform, url.origin, q, who);
	} catch (e) {
		// a JSON API answers with JSON even when it says no: the rate limit is the common case
		const status = (e as { status?: number }).status ?? 503;
		return json(
			{
				error: status === 429 ? 'slow_down' : 'search_unavailable',
				message:
					status === 429
						? 'too many searches in a minute. retry shortly.'
						: 'search is unavailable right now. retry shortly.'
			},
			{ status, headers: { 'cache-control': 'no-store', 'access-control-allow-origin': '*' } }
		);
	}
	const results = [
		...found.listings.map((l) => ({
			name: l.n,
			url: ORIGIN + listing_path(l),
			kind: l.k === 'p' ? 'product' : 'service',
			description: l.a,
			price: l.pa !== undefined && l.cu ? `${l.pa} ${l.cu}` : 'ask price',
			place: l.pl,
			handle: l.h,
			score: l.sc ?? undefined
		})),
		...found.people.map((p) => ({
			name: p.n,
			url: `${ORIGIN}/@${p.n}`,
			kind: 'person',
			description: p.a,
			place: p.at,
			handle: p.n,
			score: p.s
		}))
	];
	return json(
		{ query: q, results, more: `${ORIGIN}/?q=${encodeURIComponent(q)}` },
		{
			headers: {
				'cache-control': 'public, max-age=300',
				'access-control-allow-origin': '*'
			}
		}
	);
};
