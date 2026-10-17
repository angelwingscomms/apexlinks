import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { ensure_device_session } from '$lib/server/device';
import { guard } from '$lib/server/rl';
import { create_post, PostError } from '$lib/server/posts';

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
	} | null;
	try {
		const p = await create_post(env, user.id, body?.x ?? '', body?.pid || undefined, !!body?.anon);
		return json({ p });
	} catch (e) {
		if (e instanceof PostError) throw error(e.c, e.message);
		throw error(503, 'post_failed');
	}
};
