import type { PageServerLoad } from './$types';
import { env } from '$env/dynamic/private';
import { get_user } from '$lib/server/user';

// open to guests: the page mints a device session on arrival, like the board does on a post
export const load: PageServerLoad = async ({ locals }) => ({
	about: locals.user ? ((await get_user(env, locals.user.id))?.a ?? '') : ''
});
