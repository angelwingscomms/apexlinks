import { env } from '$env/dynamic/private';
import { discover } from '$lib/server/discover';
import { here_of } from '$lib/server/here';
import type { PageServerLoad } from './$types';

// server-rendered so the first paint already shows what is close and new, and a shared
// /?q=chess link opens on its answer
export const load: PageServerLoad = async ({ url, locals, cookies, platform, setHeaders }) => {
	const q = (url.searchParams.get('q') ?? '').trim().slice(0, 120);
	const here = here_of(cookies, platform);
	const found = await discover(env, q, locals.user?.id, here).catch(() => ({
		people: [],
		listings: []
	}));
	// the answer depends on where the viewer is, so only their own browser may keep it
	setHeaders({ 'cache-control': 'private, max-age=60' });
	return { o: url.origin, q, found, here };
};
