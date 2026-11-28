import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { discover } from '$lib/server/discover';
import { norm, searched } from '$lib/server/searched';

export const GET: RequestHandler = async ({ url, locals, platform, getClientAddress }) => {
	const q = norm(url.searchParams.get('q') ?? '');
	const who = locals.user?.id ?? locals.device_id ?? getClientAddress();
	const body = q ? await searched(platform, url.origin, q, who) : await discover(env, q);
	return json(body, {
		headers: { 'cache-control': body.busy ? 'no-store' : 'public, max-age=300' }
	});
};
