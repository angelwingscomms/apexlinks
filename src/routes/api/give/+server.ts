import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { get_user } from '$lib/server/user';
import { givable, give_token } from '$lib/server/give';
import { assert_session_current } from '$lib/server/hub_client';
import { guard } from '$lib/server/rl';

/** a link that gives this account, and the shop on it, to whoever opens it and signs in */
export const POST: RequestHandler = async ({ locals, platform, url }) => {
	if (!locals.user || locals.user.is_device) throw error(401, 'auth');
	await assert_session_current(env, locals.x2_ws, locals.user, locals.session_v ?? 0);
	await guard(platform, 'RL_AUTH', locals.user.id);
	if (!givable(await get_user(env, locals.user.id)))
		throw error(409, 'only a shop made with an email and password can be given away');
	return json({ url: `${url.origin}/give/${await give_token(env.SECRET, locals.user.id)}` });
};
