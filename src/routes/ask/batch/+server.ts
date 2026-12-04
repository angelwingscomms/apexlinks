import { json } from '@sveltejs/kit';
import { API_VERSION, API_VERSION_HEADER, bad_version } from '$lib/server/api';
import type { RequestHandler } from './$types';

// Batch form of /ask: one request, an array of queries, one answer per query in order. Each
// query goes through the same /ask path (and its edge cache), so a batch costs no more than
// the same calls made one by one, and a single failure answers as an Error object instead of
// failing the whole batch.

type Op = string | { q?: string; limit?: number; offset?: number };

const MAX = 20;

export const POST: RequestHandler = async ({ request, fetch }) => {
	const version_error = bad_version(request.headers.get(API_VERSION_HEADER));
	if (version_error)
		return json(
			{ error: 'unsupported_api_version', message: version_error, status: 400 },
			{ status: 400, headers: { 'cache-control': 'no-store', 'access-control-allow-origin': '*' } }
		);
	const body = (await request.json().catch(() => null)) as {
		queries?: Op[];
		limit?: number;
		streaming?: boolean;
	} | null;
	if (!body || !Array.isArray(body.queries) || !body.queries.length)
		return json(
			{
				error: 'bad_request',
				message: 'send { "queries": ["phone repair", "logo design"] }',
				status: 400
			},
			{ status: 400, headers: { 'cache-control': 'no-store', 'access-control-allow-origin': '*' } }
		);
	const ops = body.queries.slice(0, MAX);
	const results = await Promise.all(
		ops.map(async (op) => {
			const one = typeof op === 'string' ? { q: op } : op;
			const q = String(one.q ?? '').slice(0, 120);
			const params = new URLSearchParams({ q });
			const limit = one.limit ?? body.limit;
			if (limit) params.set('limit', String(limit));
			if (one.offset) params.set('offset', String(one.offset));
			if (body.streaming) params.set('prefer.streaming', 'true');
			try {
				const res = await fetch(`/ask?${params}`);
				const data = await res.json();
				return res.ok ? data : { ...data, status: res.status };
			} catch {
				return {
					error: 'search_unavailable',
					message: 'search is unavailable right now.',
					status: 503
				};
			}
		})
	);
	return json(
		{ results },
		{
			headers: {
				'cache-control': 'public, max-age=300',
				'access-control-allow-origin': '*',
				'x-api-version': API_VERSION
			}
		}
	);
};

export const OPTIONS: RequestHandler = () =>
	new Response(null, {
		status: 204,
		headers: {
			'access-control-allow-origin': '*',
			'access-control-allow-methods': 'POST, OPTIONS',
			'access-control-allow-headers': `content-type, ${API_VERSION_HEADER}`
		}
	});
