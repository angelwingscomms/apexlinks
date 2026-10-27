import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { ensure_device_session } from '$lib/server/device';

// called by the homepage from the browser, not its load, so crawlers that never run js
// never mint accounts
export const POST: RequestHandler = async ({ platform, locals, cookies, getClientAddress }) => {
	if (!(await ensure_device_session(env, platform, locals, cookies, getClientAddress)))
		throw error(400, 'no device');
	return json({ ok: true });
};
