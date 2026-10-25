import { env } from '$env/dynamic/private';
import { get_user } from '$lib/server/user';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const user = locals.user ? await get_user(env, locals.user.id) : null;
	return { about: user?.a ?? '', gender: user?.r ?? '' };
};
