import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { discover, type Discover } from '$lib/server/discover';
import { norm, searched } from '$lib/server/searched';
import { API_VERSION, API_VERSION_HEADER, bad_version, rate_headers } from '$lib/server/api';

export const GET: RequestHandler = async ({ request, url, locals, platform, getClientAddress }) => {
	const version_error = bad_version(request.headers.get(API_VERSION_HEADER));
	if (version_error)
		return json(
			{ error: 'unsupported_api_version', message: version_error, status: 400 },
			{
				status: 400,
				headers: {
					'cache-control': 'no-store',
					'access-control-allow-origin': '*',
					...rate_headers()
				}
			}
		);
	const q = norm(url.searchParams.get('q') ?? '');
	const who = locals.user?.id ?? locals.device_id ?? getClientAddress();
	let body: Discover;
	try {
		body = q ? await searched(platform, url.origin, q, who) : await discover(env, q);
	} catch (e) {
		// a JSON API answers with JSON even when it says no
		const status = (e as { status?: number }).status ?? 503;
		return json(
			{
				error: status === 429 ? 'slow_down' : 'search_unavailable',
				message:
					status === 429
						? 'too many searches in a minute. retry shortly.'
						: 'search is unavailable right now. retry shortly.',
				status
			},
			{
				status,
				headers: {
					'cache-control': 'no-store',
					'access-control-allow-origin': '*',
					...rate_headers(status)
				}
			}
		);
	}
	return json(body, {
		headers: {
			'cache-control': body.busy ? 'no-store' : 'public, max-age=300',
			'access-control-allow-origin': '*',
			'x-api-version': API_VERSION,
			...rate_headers()
		}
	});
};
