import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { guard } from '$lib/server/rl';
import { embed } from '$lib/server/or';
import { fresh_vector } from '$lib/server/vectors';
import { search_posts } from '$lib/server/posts';

// ?q= finds posts by meaning; ?me=1 finds posts that sound like the caller's own description
export const GET: RequestHandler = async ({ url, locals, platform }) => {
	await guard(platform, 'RL_SEARCH', locals.user?.id ?? locals.device_id ?? 'anon');
	if (url.searchParams.get('me') === '1') {
		if (!locals.user) throw error(401, 'auth');
		const vec = await fresh_vector(env, locals.user.id);
		if (!vec) return json({ why: 'no_profile' }, { status: 409 });
		return json({ posts: await search_posts(env, vec, locals.user.id) });
	}
	const q = url.searchParams.get('q')?.trim().slice(0, 300) ?? '';
	if (!q) throw error(400, 'q');
	const vec = await embed(env, q, 'q');
	if (!vec.some((x) => x !== 0)) return json({ why: 'search_down' }, { status: 503 });
	return json({ posts: await search_posts(env, vec) });
};
