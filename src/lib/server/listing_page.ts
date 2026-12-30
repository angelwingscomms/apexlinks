import { error, redirect } from '@sveltejs/kit';
import type { QEnv } from './qdrant';
import { card, listings } from './listings';
import { edge } from './edge';
import { asked } from './wants';
import { listing_path, type Kind } from '$lib/links';

/** the load behind /products/[id] and /services/[id]: one public, indexable listing */
export function listing_page(k: Kind, env: QEnv) {
	return async ({
		params,
		locals,
		setHeaders
	}: {
		params: { id: string };
		locals: App.Locals;
		setHeaders: (h: Record<string, string>) => void;
	}) => {
		const kept = await edge(`listing/${params.id}`, locals.bg, () =>
			listings.get(env, params.id)
		).catch(() => {
			throw error(503, 'listings are unavailable. try again shortly.');
		});
		// the owner always sees what is really stored
		const l =
			kept && locals.user?.id === kept.u
				? await listings.get(env, params.id).catch(() => kept)
				: kept;
		if (!l) throw error(404, 'this listing is gone');
		// a listing whose kind changed keeps its old link working
		if (l.k !== k) throw redirect(301, listing_path(l));
		// the owner also sees who is waiting for this, which nobody else may cache
		if (locals.user?.id === l.u) {
			setHeaders({ 'cache-control': 'private, no-store' });
			return { l, waiting: (await asked(env, l).catch(() => [])).length, more: [] };
		}
		// private: the page around the listing carries who is signed in
		// short, because a size can sell out at any moment
		setHeaders({ 'cache-control': 'private, max-age=60' });
		// a few neighbours for a crawlable trail out of every listing: same kind first, same
		// place preferred. a failure just hides the shelf, never the listing.
		const all = await edge(`shelf/${k}`, locals.bg, async () =>
			(await listings.list(env, { k })).map(card)
		).catch(() => []);
		const near = all.filter((x) => x.i !== l.i && l.pl && x.pl === l.pl);
		const rest = all.filter((x) => x.i !== l.i && !near.some((n) => n.i === x.i));
		const more = [...near, ...rest].slice(0, 4);
		return { l, waiting: 0, more };
	};
}
