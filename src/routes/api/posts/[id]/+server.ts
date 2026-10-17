import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { delete_post, PostError } from '$lib/server/posts';

export const DELETE: RequestHandler = async ({ params, locals }) => {
	if (!locals.user) throw error(401, 'auth');
	try {
		await delete_post(env, params.id, locals.user.id);
	} catch (e) {
		if (e instanceof PostError) throw error(e.c, e.message);
		throw error(503, 'delete_failed');
	}
	return json({ ok: true });
};
