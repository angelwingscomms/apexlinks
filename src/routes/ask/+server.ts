import { sold_out } from '$lib/options';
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
	job_id,
	rate_headers
} from '$lib/server/api';

type DiscoverPerson = Discover['people'][number];
type DiscoverListing = Discover['listings'][number];

type Caller = {
	locals: App.Locals;
	platform: App.Platform | undefined;
	origin: string;
	ip: string;
};

// an opaque cursor is just the offset, encoded: clients treat it as a token and never build it
const enc_cursor = (n: number) =>
	btoa(String(n)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const dec_cursor = (s: string): number => {
	try {
		const n = Number(atob(s.replace(/-/g, '+').replace(/_/g, '/')));
		return Number.isFinite(n) && n >= 0 ? n : 0;
	} catch {
		return 0;
	}
};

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

// one implementation for GET (query string) and POST (NLWeb JSON body). The answer is the
// same: ranked matches, paged, optionally as server-sent events.
async function answer(
	c: Caller,
	args: { q: string; limit: number; offset: number; streaming: boolean; idem?: string | null }
) {
	const { q } = args;
	const headers = {
		'cache-control': 'public, max-age=300',
		'access-control-allow-origin': '*',
		'x-api-version': API_VERSION,
		...rate_headers(),
		// the API is read-only, so a retry with the same key is already the same answer. Echoing
		// the key lets a client correlate a retry without us storing anything.
		...(args.idem ? { 'Idempotency-Key': args.idem } : {})
	};
	if (!q)
		return json(
			{ query: '', results: [], total: 0, limit: 0, offset: 0, next: null, more: `${ORIGIN}/` },
			{ headers }
		);
	const who = c.locals.user?.id ?? c.ip;
	let found: { people: DiscoverPerson[]; listings: DiscoverListing[] };
	try {
		found = await searched(c.platform, c.origin, q, who);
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
			sizes: l.sz,
			colours: l.cl,
			sold_out: sold_out(l) || undefined,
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
	const results = all.slice(args.offset, args.offset + args.limit);
	const next =
		args.offset + args.limit < all.length
			? `${ORIGIN}/ask?q=${encodeURIComponent(q)}&limit=${args.limit}&offset=${args.offset + args.limit}`
			: null;
	const answer = {
		// NLWeb's required response metadata, alongside the fields this API adds
		_meta: { response_type: 'answer', response_format: 'conversational_search', version: '0.55' },
		query: q,
		results,
		total: all.length,
		limit: args.limit,
		offset: args.offset,
		next,
		next_cursor: next ? enc_cursor(args.offset + args.limit) : null,
		more: `${ORIGIN}/?q=${encodeURIComponent(q)}`
	};

	// NLWeb streaming (spec 6.1): start with _meta, one result event per item, complete last
	if (args.streaming) {
		const frame = (event: string, data: unknown) =>
			`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
		const meta = {
			response_type: 'answer',
			response_format: 'conversational_search',
			version: '0.55'
		};
		const body = [
			frame('start', { _meta: { ...meta, streaming: true } }),
			...results.map((r, index) =>
				frame('result', {
					index,
					item: {
						'@type': r.kind === 'person' ? 'Person' : r.kind === 'product' ? 'Product' : 'Service',
						name: r.name,
						url: r.url,
						description: r.description,
						...('price' in r && r.price ? { price: r.price } : {}),
						...('place' in r && r.place ? { location: r.place } : {}),
						...('handle' in r && r.handle ? { identifier: `@${r.handle}` } : {})
					}
				})
			),
			frame('complete', { _meta: meta })
		].join('');
		return new Response(body, {
			headers: {
				'content-type': 'text/event-stream',
				'cache-control': 'no-cache',
				'access-control-allow-origin': '*',
				'x-api-version': API_VERSION,
				...rate_headers()
			}
		});
	}
	return json(answer, {
		headers: {
			...headers,
			// RFC 8288 paging, so a client that only reads headers can still follow the list
			...(next ? { link: `<${next}>; rel="next"` } : {})
		}
	});
}

const bounds = (raw_limit: unknown, raw_offset: unknown, cursor?: string | null) => ({
	limit: Math.min(Math.max(Number(raw_limit ?? 50) || 50, 1), 100),
	offset: cursor ? dec_cursor(cursor) : Math.max(Number(raw_offset ?? 0) || 0, 0)
});

export const GET: RequestHandler = async ({ request, url, locals, platform, getClientAddress }) => {
	const version_error = bad_version(request.headers.get(API_VERSION_HEADER));
	if (version_error) return problem(400, 'unsupported_api_version', version_error);
	const { limit, offset } = bounds(
		url.searchParams.get('limit'),
		url.searchParams.get('offset'),
		url.searchParams.get('cursor')
	);
	return answer(
		{ locals, platform, origin: url.origin, ip: getClientAddress() },
		{
			q: norm(url.searchParams.get('q') ?? ''),
			limit,
			offset,
			streaming:
				url.searchParams.get('prefer.streaming') === 'true' ||
				url.searchParams.get('stream') === '1' ||
				(request.headers.get('accept') ?? '').includes('text/event-stream')
		}
	);
};

// NLWeb's POST shape: { query, limit?, offset?, prefer?: { streaming?: boolean } }
export const POST: RequestHandler = async ({
	request,
	url,
	locals,
	platform,
	getClientAddress
}) => {
	const version_error = bad_version(request.headers.get(API_VERSION_HEADER));
	if (version_error) return problem(400, 'unsupported_api_version', version_error);
	const body = (await request.json().catch(() => null)) as {
		query?: string | { text?: string };
		q?: string;
		limit?: number;
		offset?: number;
		cursor?: string;
		prefer?: { streaming?: boolean; respond_async?: boolean };
	} | null;
	if (!body) return problem(400, 'bad_request', 'send a JSON body: { "query": "..." }');
	const { limit, offset } = bounds(body.limit, body.offset, body.cursor);
	const q = norm(
		typeof body.query === 'string'
			? body.query
			: ((body.query as { text?: string } | undefined)?.text ?? body.q ?? '')
	);
	// async pattern (RFC 7240 Prefer: respond-async): hand back a promise with a url to poll.
	// The job is stateless: its id is the query, so any instance can answer the follow-up.
	const respond_async =
		body.prefer?.respond_async === true ||
		(request.headers.get('prefer') ?? '').includes('respond-async');
	if (respond_async) {
		const id = job_id({ q, limit, offset });
		return json(
			{
				_meta: { response_type: 'promise', version: '0.55' },
				job: { id, status: 'pending', url: `${ORIGIN}/ask/jobs/${id}` }
			},
			{
				status: 202,
				headers: {
					location: `${ORIGIN}/ask/jobs/${id}`,
					'retry-after': '1',
					'cache-control': 'no-store',
					'access-control-allow-origin': '*',
					...rate_headers()
				}
			}
		);
	}
	return answer(
		{ locals, platform, origin: url.origin, ip: getClientAddress() },
		{
			q,
			limit,
			offset,
			streaming: body.prefer?.streaming === true,
			idem: request.headers.get('idempotency-key')
		}
	);
};
