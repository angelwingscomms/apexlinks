import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) throw error(401, 'auth');
	const min_url = env.MIN_URL;
	if (!min_url) throw error(503, 'min down');
	const b = (await request.json().catch(() => null)) as {
		session?: string;
		prompt?: string;
	} | null;
	const prompt = typeof b?.prompt === 'string' ? b.prompt.trim() : '';
	if (!prompt) throw error(400, 'need prompt');
	const session = typeof b?.session === 'string' ? b.session : '';
	const cookie = request.headers.get('cookie') || '';
	const body: {
		prompt: string;
		session?: string;
		headers?: Record<string, string>;
	} = { prompt };
	if (session) body.session = session;
	if (cookie) body.headers = { Cookie: cookie };
	const r = await fetch(min_url.replace(/\/$/, ''), {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(body)
	}).catch(() => null);
	if (!r) throw error(502, 'min down');
	const ct = r.headers.get('content-type') || '';
	if (!r.ok && !ct.includes('ndjson')) {
		const t = await r.text();
		throw error(502, t || 'min bad');
	}
	return new Response(r.body, {
		status: r.status,
		headers: {
			'content-type': ct.includes('ndjson') ? 'application/x-ndjson' : 'application/json',
			'cache-control': 'no-cache'
		}
	});
};
