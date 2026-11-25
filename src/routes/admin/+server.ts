import { env } from '$env/dynamic/private';
import { C, eq, f, get_secret, qc } from '$lib/server/qdrant';
import type { RequestHandler } from './$types';

const headers = { 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'", 'x-content-type-options': 'nosniff' };
const escape = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

export const GET: RequestHandler = async ({ request, platform, getClientAddress }) => {
	const limiter = platform?.env?.RL_AUTH as { limit: (v: { key: string }) => Promise<{ success: boolean }> } | undefined;
	if (!limiter) return new Response('unavailable', { status: 503, headers });
	if (!(await limiter.limit({ key: `admin:${getClientAddress()}` })).success)
		return new Response('try again later', { status: 429, headers });
	const password = await get_secret((env as Record<string, string | undefined>).ADMIN_PASSWORD);
	if (password.length < 32) return new Response('admin not configured', { status: 503, headers });
	let supplied = '';
	try {
		const auth = request.headers.get('authorization') ?? '';
		if (auth.startsWith('Basic ')) {
			const decoded = atob(auth.slice(6));
			if (decoded.startsWith('admin:')) supplied = decoded.slice(6);
		}
	} catch { /* malformed credentials */ }
	const hash = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
	const [a, b] = await Promise.all([hash(password), hash(supplied)]);
	let diff = 0;
	for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
	if (diff !== 0) return new Response('sign in required', { status: 401, headers: { ...headers, 'www-authenticate': 'Basic realm="apexlinks admin", charset="UTF-8"' } });
	let points;
	try {
		points = (await (await qc(env)).scroll(C, { filter: f(eq('s', 'fb')), limit: 100, with_payload: true, with_vector: false })).points;
	} catch {
		return new Response('could not load feedback', { status: 503, headers });
	}
	const items = points.map((point) => point.payload ?? {}).sort((a, b) => Number(b.d) - Number(a.d)).map((p) => `<article><time>${escape(new Date(Number(p.d)).toISOString())}</time><p>${escape(p.x)}</p><small>${escape(p.p || '/')}</small></article>`).join('');
	return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>apexlinks · feedback</title><style>body{font:16px/1.5 system-ui;background:#151515;color:#f4f4f4;max-width:720px;margin:3rem auto;padding:0 1rem}h1{font-size:1.5rem}article{border-top:1px solid #555;padding:1rem 0}p{white-space:pre-wrap;overflow-wrap:anywhere}time,small{color:#bbb}</style><h1>feedback</h1>${items || '<p>no feedback yet.</p>'}</html>`, { headers: { ...headers, 'content-type': 'text/html; charset=utf-8' } });
};
