import { json } from '@sveltejs/kit';
import { ORIGIN } from '$lib/seo';
import type { RequestHandler } from './$types';

const dec = (s: string): { q: string; limit: number; offset: number } | null => {
	try {
		const o = JSON.parse(atob(s.replace(/-/g, '+').replace(/_/g, '/'))) as {
			q?: string;
			limit?: number;
			offset?: number;
		};
		if (typeof o.q !== 'string') return null;
		return { q: o.q, limit: Number(o.limit) || 50, offset: Number(o.offset) || 0 };
	} catch {
		return null;
	}
};

// the poll side of Prefer: respond-async. Nothing is stored: the id carries the query, and the
// work is done now, exactly as if /ask had been called with it.
export const GET: RequestHandler = async ({ params, fetch }) => {
	const job = dec(params.id);
	if (!job)
		return json(
			{
				error: 'not_found',
				status: 404,
				message: 'no such job. submit one with Prefer: respond-async.'
			},
			{ status: 404, headers: { 'cache-control': 'no-store' } }
		);
	const qs = new URLSearchParams({
		q: job.q,
		limit: String(job.limit),
		offset: String(job.offset)
	});
	const res = await fetch(`/ask?${qs}`, { headers: { accept: 'application/json' } });
	return new Response(res.body, {
		status: res.status,
		headers: {
			'content-type': res.headers.get('content-type') ?? 'application/json',
			'cache-control': 'no-store',
			'access-control-allow-origin': '*',
			'x-job-status': res.ok ? 'complete' : 'failed',
			'x-job-url': `${ORIGIN}/ask/jobs/${params.id}`
		}
	});
};
