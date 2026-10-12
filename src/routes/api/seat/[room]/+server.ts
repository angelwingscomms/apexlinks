import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { get_seat, post_seat } from '$lib/server/seat';

export const GET: RequestHandler = ({ locals, params }) =>
	get_seat(env, locals.x2_ws, params.room, locals.user?.id);

export const POST: RequestHandler = ({ locals, params, request, platform }) =>
	post_seat(
		env,
		locals.x2_ws,
		params.room,
		locals.user?.id,
		request,
		locals.session_v ?? 0,
		platform
	);
