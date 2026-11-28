import { redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { listings, listing_actions } from '$lib/server/listings';
import { here_of } from '$lib/server/here';
import { currency_for } from '$lib/money';
import { dial_for, intl } from '$lib/phone';
import { get_user } from '$lib/server/user';
import { wanted } from '$lib/server/wants';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, locals, cookies, platform, setHeaders }) => {
	if (!locals.user)
		throw redirect(303, `/login?next=${encodeURIComponent(url.pathname + url.search)}`);
	// a browser-only account has no name buyers can trust yet; linking one keeps its chats
	if (locals.user.is_device)
		throw redirect(303, `/google?next=${encodeURIComponent(url.pathname + url.search)}`);
	setHeaders({ 'cache-control': 'private, no-store' });
	const id = url.searchParams.get('i') ?? '';
	const here = here_of(cookies, platform);
	const [found, wa, me, asks] = await Promise.all([
		id ? listings.get(env, id).catch(() => null) : null,
		id ? '' : listings.last_wa(env, locals.user.id).catch(() => ''),
		id ? null : get_user(env, locals.user.id).catch(() => null),
		id ? [] : wanted(env, here).catch(() => [])
	]);
	const l = found?.u === locals.user.id ? found : null;
	return {
		l,
		k: url.searchParams.get('k') === 'p' ? ('p' as const) : ('s' as const),
		here,
		cu: currency_for(locals.geo?.country),
		dial: dial_for(locals.geo?.country),
		// the number from their last listing, else the one on their profile
		wa: l ? (l.wa ?? '') : wa || (me?.w ? intl(me.w, me.co ?? locals.geo?.country) : ''),
		asks
	};
};

export const actions = { save: listing_actions(env).save };
