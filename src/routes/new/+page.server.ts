import { env } from '$env/dynamic/private';
import { listings, listing_actions } from '$lib/server/listings';
import { named, starting } from '$lib/server/new_listing';
import { here_of } from '$lib/server/here';
import { wanted } from '$lib/server/wants';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { url, locals, cookies, platform } = event;
	const id = url.searchParams.get('i') ?? '';
	const start = await starting(event);
	const [found, asks] = await Promise.all([
		id ? listings.get(env, id).catch(() => null) : null,
		id ? [] : wanted(env, here_of(cookies, platform)).catch(() => [])
	]);
	const l = found?.u === locals.user!.id ? found : null;
	return {
		...start,
		l,
		k: url.searchParams.get('k') === 's' ? ('s' as const) : ('p' as const),
		wa: l ? (l.wa ?? '') : start.wa,
		asks
	};
};

const { save } = listing_actions(env);

export const actions = { save: named(save) };
