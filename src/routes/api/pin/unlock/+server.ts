import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { get_user, patch_user } from '$lib/server/user';
import { assert_session_current } from '$lib/server/hub_client';
import {
	verify_pin,
	encode_unlock,
	set_unlock,
	lockout_ms,
	valid_pin,
	FREE_TRIES
} from '$lib/server/pin';
import { clear_pin } from '$lib/server/pin_state';
import { reserve_pin_miss } from '$lib/server/pin_lockout';
import { guard } from '$lib/server/rl';

export const POST: RequestHandler = async ({ request, locals, cookies, platform }) => {
	if (!locals.user) throw error(401, 'auth');
	await assert_session_current(env, locals.x2_ws, locals.user, locals.session_v ?? 0);
	await guard(platform, 'RL_PIN', locals.user.id);

	const u = await get_user(env, locals.user.id);
	if (!u?.pn) return json({ ok: true, off: true });
	if ((u.pv ?? 0) !== (locals.pin_v ?? 0) && !(u.px && u.px <= Date.now()))
		throw error(401, 'revoked');

	const now = Date.now();
	if (u.px && u.px <= now) {
		await clear_pin(env, locals.x2_ws, cookies, locals.user);
		return json({ ok: true, off: true });
	}

	if (u.pl && u.pl > now) return json({ ok: false, wait: u.pl - now }, { status: 429 });

	const pin = ((await request.json().catch(() => null)) as { pin?: string })?.pin ?? '';
	const reserved = await reserve_pin_miss(env, locals.user.id);
	if (valid_pin(pin) && (await verify_pin(env.SECRET, locals.user.id, pin, u.pn))) {
		await patch_user(env, locals.user.id, { pf: 0, pl: 0, px: 0 });
		set_unlock(cookies, await encode_unlock(env.SECRET, locals.user.id, u.pv ?? 0));
		return json({ ok: true });
	}

	const wait = lockout_ms(reserved.pf ?? 1);
	return json(
		{ ok: false, wait, left: Math.max(0, FREE_TRIES - (reserved.pf ?? 1)) },
		{ status: 403 }
	);
};
