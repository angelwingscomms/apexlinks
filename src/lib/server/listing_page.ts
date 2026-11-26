import { error } from '@sveltejs/kit';
import type { QEnv } from './qdrant';
import type { listing_store } from './listings';

/** the load behind /products/[id] and /services/[id]: one public, indexable listing */
export function listing_page(store: ReturnType<typeof listing_store>, env: QEnv) {
	return async ({
		params,
		setHeaders
	}: {
		params: { id: string };
		setHeaders: (h: Record<string, string>) => void;
	}) => {
		const l = await store.get(env, params.id).catch(() => {
			throw error(503, 'listings are unavailable. try again shortly.');
		});
		if (!l) throw error(404, 'this listing is gone');
		setHeaders({ 'cache-control': 'public, max-age=300' });
		return { l };
	};
}
