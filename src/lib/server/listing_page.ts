import { error, redirect } from '@sveltejs/kit';
import type { QEnv } from './qdrant';
import { listings } from './listings';
import { listing_path, type Kind } from '$lib/links';

/** the load behind /products/[id] and /services/[id]: one public, indexable listing */
export function listing_page(k: Kind, env: QEnv) {
	return async ({
		params,
		setHeaders
	}: {
		params: { id: string };
		setHeaders: (h: Record<string, string>) => void;
	}) => {
		const l = await listings.get(env, params.id).catch(() => {
			throw error(503, 'listings are unavailable. try again shortly.');
		});
		if (!l) throw error(404, 'this listing is gone');
		// a listing whose kind changed keeps its old link working
		if (l.k !== k) throw redirect(301, listing_path(l));
		setHeaders({ 'cache-control': 'public, max-age=300' });
		return { l };
	};
}
