import { env } from '$env/dynamic/private';
import { discover } from '$lib/server/discover';
import type { PageServerLoad } from './$types';

// server-rendered so the first paint already shows live rooms, posts and listings, and a
// shared /?q=chess link opens on its answer
export const load: PageServerLoad = async ({ url, locals, setHeaders }) => {
	const q = (url.searchParams.get('q') ?? '').trim().slice(0, 120);
	const found = await discover(env, q, locals.user?.id).catch(() => ({
		people: [],
		rooms: [],
		posts: [],
		listings: []
	}));
	if (!locals.user && !q) setHeaders({ 'cache-control': 'public, max-age=60' });
	return { o: url.origin, q, found };
};
