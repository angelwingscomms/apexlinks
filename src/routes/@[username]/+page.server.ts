import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { ensure, retrieve_one, V } from '$lib/server/qdrant';
import { uid_by_username } from '$lib/server/username';
import { shared_groups } from '$lib/server/group';
import { is_muted } from '$lib/server/mute';
import { resolve_tz } from '$lib/tz';
import type { User } from '$lib/types';
import { listings as store } from '$lib/server/listings';

export const load: PageServerLoad = async ({ params, locals }) => {
	await ensure(env);
	const id = await uid_by_username(env, params.username);
	if (!id) throw error(404, 'not found');
	const u = (await retrieve_one(env, id))?.payload as unknown as User | undefined;
	if (!u) throw error(404, 'not found');
	const me = locals.user?.id;
	const { Country } = await import('country-state-city');
	// a phone number reaches someone directly and forever, so it is the one field an account
	// buys. Everything else about a profile is open, including to a crawler.
	const w = me ? u.w : undefined;
	const wu =
		w && u.co ? `https://wa.me/${Country.getCountryByCode(u.co)?.phonecode ?? ''}${w}` : undefined;
	const shared = me && me !== id ? await shared_groups(env, id, me) : [];
	const muted = me ? await is_muted(env, locals.x2_ws, me, id) : false;
	const tz = await resolve_tz({ tz: u.tz, co: u.co });
	const listings = await store.list(env, { by: id, limit: 200 }).catch(() => []);
	// the number they put on their listings for buyers, not the one on their profile
	const shop_wa = listings.length ? await store.last_wa(env, id).catch(() => '') : '';
	const alike = me && me !== id ? await alike_of(id, me).catch(() => null) : null;
	// named one by one rather than spread, because everything returned here is serialised into
	// the page html. Spreading leaks whatever field User gains next — that is how the email
	// and the interest list were riding along. A new field is opt-in now.
	return {
		id,
		u: { u: u.u, a: u.a, ag: u.ag, r: u.r, co: u.co, st: u.st, ci: u.ci, w },
		wu,
		shared,
		muted,
		tz,
		listings,
		shop_wa,
		alike
	};
};

const vec_of = (raw: unknown): number[] | null => {
	const v = (raw as Record<string, number[]> | undefined)?.[V];
	return Array.isArray(v) && v.length ? v : null;
};

/** cosine of the two people's vectors as a whole percent; null until both have one */
async function alike_of(a: string, b: string): Promise<number | null> {
	const [pa, pb] = await Promise.all([retrieve_one(env, a, true), retrieve_one(env, b, true)]);
	const x = vec_of(pa?.vector);
	const y = vec_of(pb?.vector);
	if (!x || !y || x.length !== y.length) return null;
	let dot = 0,
		nx = 0,
		ny = 0;
	for (let i = 0; i < x.length; i++) {
		dot += x[i] * y[i];
		nx += x[i] * x[i];
		ny += y[i] * y[i];
	}
	return nx && ny ? Math.round((dot / Math.sqrt(nx * ny)) * 100) : null;
}
