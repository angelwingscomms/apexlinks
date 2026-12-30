import { fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { listings } from './listings';
import { here_of } from './here';
import { get_user } from './user';
import { save_profile } from './profile';
import { currency_for } from '$lib/money';
import { dial_for, intl } from '$lib/phone';

const BAD_NAME: Record<string, string> = {
	username_taken: 'someone already has that shop name. try another.',
	bad_username: 'use letters, numbers or _ in your shop name.'
};

/** what a new listing starts from: the seller's last one, so nobody types the same thing twice */
export async function starting({
	url,
	locals,
	cookies,
	platform,
	setHeaders
}: Pick<RequestEvent, 'url' | 'locals' | 'cookies' | 'platform' | 'setHeaders'>) {
	if (!locals.user)
		throw redirect(303, `/login?next=${encodeURIComponent(url.pathname + url.search)}`);
	// a browser-only account has no name buyers can trust yet; linking one keeps its chats
	if (locals.user.is_device)
		throw redirect(303, `/google?next=${encodeURIComponent(url.pathname + url.search)}`);
	setHeaders({ 'cache-control': 'private, no-store' });
	const country = locals.geo?.country;
	const [last, me] = await Promise.all([
		listings.last(env, locals.user.id).catch(() => null),
		get_user(env, locals.user.id).catch(() => null)
	]);
	const here = here_of(cookies, platform);
	return {
		here: last?.g ? { ...last.g, pl: last.pl ?? '' } : here,
		remote: !!last?.r,
		cu: last?.cu ?? currency_for(country),
		dial: dial_for(country),
		// the number from their last listing, else the one on their profile
		wa: last?.wa || (me?.w ? (intl(me.w, me.co ?? country) ?? '') : ''),
		sizes: last?.sz ?? [],
		// a new account has a made-up name, and it is about to be the name of a shop
		name: last && !last.n ? (me?.u ?? '') : ''
	};
}

/** runs a save, first taking the shop name a new seller chose on the same form */
export const named =
	<T>(save: (event: RequestEvent) => Promise<T>) =>
	async (event: RequestEvent) => {
		const name = String((await event.request.clone().formData()).get('u') ?? '').trim();
		if (name && event.locals.user && !event.locals.user.is_device) {
			const e = await save_profile(env, event.locals.user.id, { username: name }).then(
				() => '',
				(x: Error) => x.message
			);
			if (e) return fail(400, { e: BAD_NAME[e] ?? 'could not save that name. try again.' });
		}
		return save(event);
	};
