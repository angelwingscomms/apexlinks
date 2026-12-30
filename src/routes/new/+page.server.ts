import { fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { listings, listing_actions } from '$lib/server/listings';
import { here_of } from '$lib/server/here';
import { currency_for } from '$lib/money';
import { dial_for, intl } from '$lib/phone';
import { get_user } from '$lib/server/user';
import { save_profile } from '$lib/server/profile';
import { wanted } from '$lib/server/wants';
import type { PageServerLoad } from './$types';

const BAD_NAME: Record<string, string> = {
	username_taken: 'someone already has that shop name. try another.',
	bad_username: 'use letters, numbers or _ in your shop name.'
};

export const load: PageServerLoad = async ({ url, locals, cookies, platform, setHeaders }) => {
	if (!locals.user)
		throw redirect(303, `/login?next=${encodeURIComponent(url.pathname + url.search)}`);
	// a browser-only account has no name buyers can trust yet; linking one keeps its chats
	if (locals.user.is_device)
		throw redirect(303, `/google?next=${encodeURIComponent(url.pathname + url.search)}`);
	setHeaders({ 'cache-control': 'private, no-store' });
	const id = url.searchParams.get('i') ?? '';
	const here = here_of(cookies, platform);
	const [found, wa, me, asks, any] = await Promise.all([
		id ? listings.get(env, id).catch(() => null) : null,
		id ? '' : listings.last_wa(env, locals.user.id).catch(() => ''),
		id ? null : get_user(env, locals.user.id).catch(() => null),
		id ? [] : wanted(env, here).catch(() => []),
		id ? [1] : listings.list(env, { by: locals.user.id, limit: 1 }).catch(() => [1])
	]);
	const l = found?.u === locals.user.id ? found : null;
	return {
		l,
		k: url.searchParams.get('k') === 's' ? ('s' as const) : ('p' as const),
		here,
		cu: currency_for(locals.geo?.country),
		dial: dial_for(locals.geo?.country),
		// the number from their last listing, else the one on their profile
		wa: l ? (l.wa ?? '') : wa || (me?.w ? intl(me.w, me.co ?? locals.geo?.country) : ''),
		asks,
		// a new account has a made-up name, and it is about to be the name of a shop
		name: any.length ? '' : (me?.u ?? '')
	};
};

const { save } = listing_actions(env);

export const actions = {
	save: async (event: RequestEvent) => {
		const name = String((await event.request.clone().formData()).get('u') ?? '').trim();
		if (name && event.locals.user && !event.locals.user.is_device) {
			const e = await save_profile(env, event.locals.user.id, { username: name }).then(
				() => '',
				(x: Error) => x.message
			);
			if (e) return fail(400, { e: BAD_NAME[e] ?? 'could not save that name. try again.' });
		}
		return save(event);
	}
};
