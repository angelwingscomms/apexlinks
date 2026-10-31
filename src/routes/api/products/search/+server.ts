import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { ListingError } from '$lib/server/listings';
import { products } from '$lib/server/products';
import { guard } from '$lib/server/rl';

export const GET: RequestHandler = async ({ url, locals, platform }) => {
	await guard(platform, 'RL_SEARCH', locals.user?.id ?? locals.device_id ?? 'anon');
	const q = (url.searchParams.get('q') ?? '').trim();
	try {
		return json({ l: await products.list(env, q) });
	} catch (cause) {
		const known = cause instanceof ListingError;
		return json(
			{ e: known ? cause.message : 'products are unavailable. try again shortly.' },
			{ status: known ? cause.c : 503 }
		);
	}
};
