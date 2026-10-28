import { env } from '$env/dynamic/private';
import { get_user } from '$lib/server/user';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, locals }) => {
	const user = locals.user ? await get_user(env, locals.user.id) : null;
	return {
		o: url.origin,
		about: user?.a ?? '',
		interests: user?.i ?? [],
		gender: user?.r ?? '',
		talk: url.searchParams.has('talk')
	};
};
