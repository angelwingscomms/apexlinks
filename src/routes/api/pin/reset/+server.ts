import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { get_user } from '$lib/server/user';
import { verify_pw } from '$lib/server/pw';
import { clear_pin } from '$lib/server/pin_state';
import { lockout_ms } from '$lib/server/pin';
import { reserve_pin_miss, clear_pin_miss } from '$lib/server/pin_lockout';
import { assert_session_current } from '$lib/server/hub_client';
import { guard } from '$lib/server/rl';

/**
 * Forgot the pin: prove the account itself instead. This is the password half — the google
 * half lives in `/google?reset=pin` and waits 24h. Password reset stays instant because the
 * password is already a full credential.
 */
export const POST: RequestHandler = async ({ request, locals, cookies, platform }) => {
	if (!locals.user) throw error(401, 'auth');
	await assert_session_current(env, locals.x2_ws, locals.user, locals.session_v ?? 0);
	await guard(platform, 'RL_PIN', locals.user.id);

	const u = await get_user(env, locals.user.id);
	if (!u) throw error(404, 'no_account');
	if (!u.h) throw error(409, 'no_password');

	const now = Date.now();
	if (u.pl && u.pl > now) return json({ ok: false, wait: u.pl - now }, { status: 429 });

	const reserved = await reserve_pin_miss(env, locals.user.id);
	const pw = ((await request.json().catch(() => null)) as { password?: string })?.password ?? '';
	if (!pw || !(await verify_pw(pw, u.h))) {
		const wait = lockout_ms(reserved.pf ?? 1);
		return json({ ok: false, wait }, { status: 403 });
	}

	await clear_pin_miss(env, locals.user.id);
	await clear_pin(env, locals.x2_ws, cookies, locals.user);
	return json({ ok: true });
};
