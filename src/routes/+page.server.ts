import { posts } from '$lib/blog';
import { env } from '$env/dynamic/private';
import { get_user } from '$lib/server/user';
import type { PageServerLoad } from './$types';

// o: site origin for canonical and structured data
// g: true when this build shipped guides — content/ is local-only, so a deploy can have none
// about, gender: what the talk screen on the homepage prefills
export const load: PageServerLoad = async ({ url, locals }) => {
	const u = locals.user ? await get_user(env, locals.user.id) : null;
	return { o: url.origin, g: posts.length > 0, about: u?.a ?? '', gender: u?.r ?? '' };
};
