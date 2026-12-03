import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { discover, type Discover } from '$lib/server/discover';
import { norm, searched } from '$lib/server/searched';

export const GET: RequestHandler = async ({ url, locals, platform, getClientAddress }) => {
	const q = norm(url.searchParams.get('q') ?? '');
	const who = locals.user?.id ?? locals.device_id ?? getClientAddress();
	let body: Discover;
	try {
		body = q ? await searched(platform, url.origin, q, who) : await discover(env, q);
	} catch (e) {
		// a JSON API answers with JSON even when it says no
		const status = (e as { status?: number }).status ?? 503;
		return json(
			{ error: status === 429 ? 'slow_down' : 'search_unavailable' },
			{ status, headers: { 'cache-control': 'no-store' } }
		);
	}
	return json(body, {
		headers: { 'cache-control': body.busy ? 'no-store' : 'public, max-age=300' }
	});
};
