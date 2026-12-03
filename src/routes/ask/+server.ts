import { json } from '@sveltejs/kit';
import { norm, searched } from '$lib/server/searched';
import { listing_path } from '$lib/links';
import { ORIGIN } from '$lib/seo';
import type { RequestHandler } from './$types';
import type { Discover } from '$lib/server/discover';
import {
	API_VERSION,
	API_VERSION_HEADER,
	bad_version,
	rate_headers
} from '$lib/server/api';

type DiscoverPerson = Discover['people'][number];
type DiscoverListing = Discover['listings'][number];

const problem = (status: number, error: string, message: string) =>
	json(
		{ error, message, status },
		{
			status,
			headers: {
				'cache-control': 'no-store',
				'access-control-allow-origin': '*',
				...rate_headers(status)
			}
		}
	);

// NLWeb-style ask: one call, plain words in, JSON matches out. Public and read-only, so an
// agent can use it with no key; `searched` already rate limits a cache miss per caller.
export const GET: RequestHandler = async ({ request, url, locals, platform, getClientAddress }) => {
	const version = request.headers.get(API_VERSION_HEADER);
	const version_error = bad_version(version);
	if (version_error) return problem(400, 'unsupported_api_version', version_error);
	const q = norm(url.searchParams.get('q') ?? '');
	const headers = {
		'cache-control': 'public, max-age=300',
		'access-control-allow-origin': '*',
		'x-api-version': API_VERSION,
		...rate_headers()
	};
	if (!q)
		return json(
			{ query: '', results: [], total: 0, limit: 0, offset: 0, next: null, more: `${ORIGIN}/` },
			{ headers }
		);
	const limit = Math.min(Math.max(Number(url.searchParams.get('limit') ?? 50) || 50, 1), 100);
	const offset = Math.max(Number(url.searchParams.get('offset') ?? 0) || 0, 0);
	const who = locals.user?.id ?? locals.device_id ?? getClientAddress();
	let found: { people: DiscoverPerson[]; listings: DiscoverListing[] };
	try {
		found = await searched(platform, url.origin, q, who);
	} catch (e) {
		// a JSON API answers with JSON even when it says no: the rate limit is the common case
		const status = (e as { status?: number }).status ?? 503;
		return problem(
			status,
			status === 429 ? 'slow_down' : 'search_unavailable',
			status === 429
				? 'too many searches in a minute. retry shortly.'
				: 'search is unavailable right now. retry shortly.'
		);
	}
	const all = [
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
	const results = all.slice(offset, offset + limit);
	const next =
		offset + limit < all.length
			? `${ORIGIN}/ask?q=${encodeURIComponent(q)}&limit=${limit}&offset=${offset + limit}`
			: null;
	const answer = { query: q, results, total: all.length, limit, offset, next, more: `${ORIGIN}/?q=${encodeURIComponent(q)}` };

	// NLWeb streaming: the same answer as server-sent events when asked for it
	const streaming =
		url.searchParams.get('prefer.streaming') === 'true' ||
		url.searchParams.get('stream') === '1' ||
		(request.headers.get('accept') ?? '').includes('text/event-stream');
	if (streaming) {
		const frame = (event: string, data: unknown) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
		const body = [
			frame('start', { query: q, api_version: API_VERSION }),
			...results.map((r) => frame('result', r)),
			frame('complete', { query: q, total: all.length, returned: results.length, next })
		].join('');
		return new Response(body, {
			headers: {
				'content-type': 'text/event-stream; charset=utf-8',
				'cache-control': 'no-store',
				'access-control-allow-origin': '*',
				'x-api-version': API_VERSION,
				...rate_headers()
			}
		});
	}
	return json(answer, { headers });
};
