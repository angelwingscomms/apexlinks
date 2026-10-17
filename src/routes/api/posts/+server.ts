import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { ensure_device_session } from '$lib/server/device';
import { guard } from '$lib/server/rl';
import { create_post, PostError } from '$lib/server/posts';
import { ws_headers } from '$lib/server/ws_auth';

export const POST: RequestHandler = async ({
	request,
	locals,
	platform,
	cookies,
	getClientAddress
}) => {
	const user = await ensure_device_session(env, platform, locals, cookies, getClientAddress);
	if (!user) throw error(401, 'auth');
	await guard(platform, 'RL_POST', user.id);
	const body = (await request.json().catch(() => null)) as {
		x?: string;
		pid?: string;
		anon?: boolean;
		pv?: boolean;
	} | null;
	try {
		const { to, ...p } = await create_post(
			env,
			user.id,
			body?.x ?? '',
			body?.pid || undefined,
			!!body?.anon,
			!!body?.pv
		);
		if (to && to !== user.id)
			locals.bg(
				(async () =>
					locals.x2_ws.fetch('https://x2-ws/notice/private-reply', {
						method: 'POST',
						headers: await ws_headers(env),
						body: JSON.stringify({ uid: to, post: p.id })
					}))().catch((e) => console.error('[POSTS] private reply notice failed', e))
			);
		return json({ p });
	} catch (e) {
		if (e instanceof PostError) throw error(e.c, e.message);
		throw error(503, 'post_failed');
	}
};
