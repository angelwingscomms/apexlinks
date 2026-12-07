import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { ChatHubError, assert_session_current, hub_sv_bump } from '$lib/server/hub_client';
import { drop_session_state } from '$lib/server/session_state';

export const POST: RequestHandler = async ({ locals, platform, cookies }) => {
	if (!locals.user) throw error(401, 'auth');
	const x2_ws = platform?.env?.X2_WS as Fetcher | undefined;
	if (!x2_ws) throw error(503, 'ws_unconfigured');
	await assert_session_current(env, x2_ws, locals.user, locals.session_v ?? 0);
	try {
		await hub_sv_bump(env, x2_ws, locals.user.id);
	} catch (e) {
		if (e instanceof ChatHubError) throw error(503, 'hub_unavailable');
		throw e;
	}
	drop_session_state(locals.user.id);
	cookies.delete('session', { path: '/' });
	cookies.delete('device_id', { path: '/', httpOnly: true, sameSite: 'lax', secure: true });
	return json({ ok: true });
};
