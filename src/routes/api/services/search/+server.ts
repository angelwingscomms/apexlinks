import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { ListingError } from '$lib/server/listings';
import { services } from '$lib/server/services';
import { guard } from '$lib/server/rl';

export const GET: RequestHandler = async ({ url, locals, platform }) => {
	await guard(platform, 'RL_SEARCH', locals.user?.id ?? locals.device_id ?? 'anon');
	const q = (url.searchParams.get('q') ?? '').trim();
	try {
		return json({ l: await services.list(env, q) });
	} catch (cause) {
		const known = cause instanceof ListingError;
		return json(
			{ e: known ? cause.message : 'services are unavailable. try again shortly.' },
			{ status: known ? cause.c : 503 }
		);
	}
};
