import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { discover } from '$lib/server/discover';
import { guard } from '$lib/server/rl';

// the whole app shares 20 embeddings a minute, so the same words typed by anyone are
// answered from the edge cache for five minutes instead of embedding again
const TTL = 300;

export const GET: RequestHandler = async ({ url, locals, platform, getClientAddress }) => {
	const q = (url.searchParams.get('q') ?? '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 120);
	const cache = (platform?.caches as unknown as { default?: Cache } | undefined)?.default;
	const key = new Request(`${url.origin}/api/discover?q=${encodeURIComponent(q)}`);
	const hit = await cache?.match(key).catch(() => undefined);
	// a cached response's headers are frozen, and the app may still need to add a cookie
	if (hit) return new Response(hit.body, hit);

	await guard(platform, 'RL_SEARCH', locals.user?.id ?? locals.device_id ?? getClientAddress());
	const body = await discover(env, q);
	const res = json(body, {
		headers: { 'cache-control': body.busy ? 'no-store' : `public, max-age=${TTL}` }
	});
	if (cache && !body.busy) platform?.ctx?.waitUntil(cache.put(key, res.clone()));
	return res;
};
