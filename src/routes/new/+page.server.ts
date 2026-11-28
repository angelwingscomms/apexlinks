import { redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { listings, listing_actions } from '$lib/server/listings';
import { here_of } from '$lib/server/here';
import { currency_for } from '$lib/money';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, locals, cookies, platform, setHeaders }) => {
	if (!locals.user)
		throw redirect(303, `/login?next=${encodeURIComponent(url.pathname + url.search)}`);
	// a browser-only account has no name buyers can trust yet; linking one keeps its chats
	if (locals.user.is_device)
		throw redirect(303, `/google?next=${encodeURIComponent(url.pathname + url.search)}`);
	setHeaders({ 'cache-control': 'private, no-store' });
	const id = url.searchParams.get('i') ?? '';
	const l = id ? await listings.get(env, id).catch(() => null) : null;
	return {
		l: l?.u === locals.user.id ? l : null,
		k: url.searchParams.get('k') === 'p' ? ('p' as const) : ('s' as const),
		here: here_of(cookies, platform),
		cu: currency_for(locals.geo?.country)
	};
};

export const actions = { save: listing_actions(env).save };
