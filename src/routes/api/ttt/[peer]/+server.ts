import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { ensure_device_session } from '$lib/server/device';
import { get_ttt, post_ttt } from '$lib/server/ttt';

export const GET: RequestHandler = async ({
	locals,
	params,
	platform,
	cookies,
	getClientAddress
}) => {
	const me =
		locals.user ?? (await ensure_device_session(env, platform, locals, cookies, getClientAddress));
	return get_ttt(env, locals.x2_ws, me?.id, params.peer);
};

export const POST: RequestHandler = async ({
	locals,
	params,
	request,
	platform,
	cookies,
	getClientAddress
}) => {
	const me =
		locals.user ?? (await ensure_device_session(env, platform, locals, cookies, getClientAddress));
	return post_ttt(env, locals.x2_ws, me?.id, params.peer, request, locals.session_v ?? 0, platform);
};
