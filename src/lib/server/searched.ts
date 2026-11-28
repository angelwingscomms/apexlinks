import { env } from '$env/dynamic/private';
import { discover, type Discover } from './discover';
import { guard } from './rl';
import { catch_up } from './vectors';

// The whole app shares 20 embeddings a minute. The same words, typed in the search box or
// opened as a shared /?q= link, are answered from the edge cache for five minutes instead of
// embedding again. The answer holds no distance: each viewer's browser sorts it by their own.
const TTL = 300;

export const norm = (q: string) => q.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 120);

/** what apexlinks has for q (non-empty), cached at the edge; `who` is rate limited on a miss */
export async function searched(
	platform: App.Platform | undefined,
	origin: string,
	q: string,
	who: string
): Promise<Discover> {
	const cache = (platform?.caches as unknown as { default?: Cache } | undefined)?.default;
	const key = new Request(`${origin}/api/discover?q=${encodeURIComponent(norm(q))}`);
	const hit = await cache?.match(key).catch(() => undefined);
	if (hit) return hit.json();

	await guard(platform, 'RL_SEARCH', who);
	// catches up whatever a save could not embed, even where no cron reaches this app
	platform?.ctx?.waitUntil(catch_up(env));
	const body = await discover(env, norm(q));
	if (cache && !body.busy) {
		const res = new Response(JSON.stringify(body), {
			headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${TTL}` }
		});
		platform?.ctx?.waitUntil(cache.put(key, res));
	}
	return body;
}
