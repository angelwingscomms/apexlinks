import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { get_tod, post_tod } from '$lib/server/tod';

export const GET: RequestHandler = ({ locals, params }) =>
	get_tod(env, locals.x2_ws, locals.user?.id, params.peer);

export const POST: RequestHandler = ({ locals, params, request, platform }) =>
	post_tod(
		env,
		locals.x2_ws,
		locals.user?.id,
		params.peer,
		request,
		locals.session_v ?? 0,
		platform
	);
