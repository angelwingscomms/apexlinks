import type { PageServerLoad } from './$types';
import { env } from '$env/dynamic/private';
import { get_user } from '$lib/server/user';

export const load: PageServerLoad = async ({ locals }) => {
	const u = locals.user ? await get_user(env, locals.user.id) : null;
	return { about: u?.a ?? '', gender: u?.r ?? '' };
};
