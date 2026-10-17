import { env } from '$env/dynamic/private';
import { feed, FEED_N } from '$lib/server/posts';
import type { PageServerLoad } from './$types';

// the board is readable signed out — posting mints a device session on first write.
// start_from is inclusive, so the next page starts one ms below the last post shown
export const load: PageServerLoad = async ({ url }) => {
	const posts = await feed(env, Number(url.searchParams.get('c')) || undefined);
	return { posts, ...(posts.length === FEED_N ? { next: posts[posts.length - 1].d - 1 } : {}) };
};
