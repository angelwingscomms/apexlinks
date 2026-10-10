import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { ensure } from '$lib/server/qdrant';
import { uid_by_username } from '$lib/server/username';
import { get_nerve } from '$lib/server/hub_client';

export const load: PageServerLoad = async ({ params, locals, url, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	await ensure(env);
	const uid = await uid_by_username(env, params.username);
	if (!uid) throw error(404, 'not found');
	const nerve = await get_nerve(env, locals.x2_ws, uid);
	return {
		name: params.username,
		uid,
		me: locals.user?.id ?? null,
		self: uid === locals.user?.id,
		origin: url.origin,
		nerve
	};
};
