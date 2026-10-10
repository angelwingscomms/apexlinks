import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { env } from '$env/dynamic/private';
import { get_user } from '$lib/server/user';
import { clear_pin } from '$lib/server/pin_state';
import { FREE_TRIES } from '$lib/server/pin';
import { safe_next } from '$lib/safe_url';

export const load: PageServerLoad = async ({ locals, url, cookies }) => {
	if (!locals.user) throw redirect(302, '/login');
	const u = await get_user(env, locals.user.id);
	if (u?.px && u.px <= Date.now() && u.pn) {
		await clear_pin(env, locals.x2_ws, cookies, locals.user);
		throw redirect(302, '/me#pin');
	}
	if (!locals.pin_locked && !u?.px)
		throw redirect(302, back(url.searchParams.get('r'), url.origin));

	const wait = u?.pl && u.pl > Date.now() ? u.pl - Date.now() : 0;
	// nothing here names the account. A lock screen that greets you by username has already
	// told a stranger holding the phone who they stole it from.
	return {
		has_google: u?.o === 'google' || !!u?.gl,
		has_pw: !!u?.h,
		left: Math.max(0, FREE_TRIES - (u?.pf ?? 0)),
		wait,
		pending: !!(u?.px && u.px > Date.now()),
		pending_until: u?.px && u.px > Date.now() ? u.px : 0,
		r: back(url.searchParams.get('r'), url.origin)
	};
};

function back(r: string | null, origin: string): string {
	const n = safe_next(r, origin);
	if (!n || n.startsWith('/lock')) return '/';
	return n;
}
