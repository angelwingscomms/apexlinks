import type { PageServerLoad } from './$types';
import { env } from '$env/dynamic/private';
import { given } from '$lib/server/give';
import { listings } from '$lib/server/listings';

export const load: PageServerLoad = async ({ params, locals, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	const shop = await given(env, params.token);
	if (!shop) return { shop: null };
	const l = await listings.list(env, { by: shop.id, limit: 200 }).catch(() => []);
	return {
		shop: {
			token: params.token,
			name: shop.u,
			n: l.length,
			ph: l.flatMap((x) => x.ph?.[0] ?? []).slice(0, 4),
			// the one who made it, looking at their own link
			own: locals.user?.id === shop.id
		}
	};
};
