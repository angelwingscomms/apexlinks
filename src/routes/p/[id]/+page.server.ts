import { error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { thread } from '$lib/server/posts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const t = await thread(env, params.id);
	if (!t) throw error(404, 'no such post');
	return { t };
};
