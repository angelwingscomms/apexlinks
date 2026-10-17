import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { get_messages, conv_id } from '$lib/server/chat';
import { ensure } from '$lib/server/qdrant';
import { is_muted } from '$lib/server/mute';
import { uid_by_username } from '$lib/server/username';
import { quote_of } from '$lib/server/posts';

export const load: PageServerLoad = async ({ params, locals, setHeaders, url }) => {
	if (!locals.user) throw error(401, 'auth');
	setHeaders({ 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' });
	await ensure(env);
	const peer = await uid_by_username(env, params.username);
	if (!peer || peer === locals.user.id) throw error(404, 'not found');
	const q = url.searchParams.get('q');
	const [messages, muted, draft] = await Promise.all([
		get_messages(env, locals.user.id, peer),
		is_muted(env, locals.x2_ws, locals.user.id, peer),
		q ? quote_of(env, q, peer) : ''
	]);
	return {
		peer,
		peer_name: params.username,
		messages,
		muted,
		conv: conv_id(locals.user.id, peer),
		draft
	};
};
