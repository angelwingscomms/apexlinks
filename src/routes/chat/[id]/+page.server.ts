import type { PageServerLoad } from './$types';
import { error, redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { get_messages, get_user_name, conv_id } from '$lib/server/chat';
import { ensure } from '$lib/server/qdrant';
import { is_muted } from '$lib/server/mute';
import { validate_username } from '$lib/server/username';

export const load: PageServerLoad = async ({ params, locals, url }) => {
	if (!locals.user) throw error(401, 'auth');
	await ensure(env);
	const peer = params.id;
	const username = await get_user_name(env, peer);
	if (validate_username(username)) {
		const target = new URL(`/@chat/${username}`, url);
		target.search = url.search;
		throw redirect(307, target);
	}
	const [msgs, name, muted] = await Promise.all([
		get_messages(env, locals.user.id, peer),
		get_user_name(env, peer),
		is_muted(env, locals.x2_ws, locals.user.id, peer)
	]);
	return { peer, peer_name: name, messages: msgs, muted, conv: conv_id(locals.user.id, peer) };
};
