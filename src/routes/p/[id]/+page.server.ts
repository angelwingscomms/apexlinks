import { error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { thread, wrote_root } from '$lib/server/posts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
	const t = await thread(env, params.id, locals.user?.id);
	if (!t) throw error(404, 'no such post');
	// mine: this viewer wrote the root, so private replies are addressed to them
	return { t, mine: await wrote_root(env, params.id, locals.user?.id ?? '') };
};
