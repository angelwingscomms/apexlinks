import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { save_profile } from '$lib/server/profile';
import { get_user, patch_user } from '$lib/server/user';
import { ensure } from '$lib/server/qdrant';
import { phone_length_error } from '$lib/phone';
import { ensure_device_session } from '$lib/server/device';
import { assert_session_current } from '$lib/server/hub_client';
import { guard } from '$lib/server/rl';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.user) throw error(401, 'auth');
	await ensure(env);
	const p = await get_user(env, locals.user.id);
	if (!p) return json({ p: { u: locals.user.username } });
	// field by field: this record also holds the password and pin hashes
	const { a, ag, ci, co, i, m, r, st, u, w, tz, sp, ac, mp } = p;
	return json({ p: { a, ag, ci, co, i, m, r, st, u, w, tz, sp, ac, mp } });
};

export const POST: RequestHandler = async ({
	request,
	locals,
	platform,
	cookies,
	getClientAddress
}) => {
	// a visitor typing who they are on the homepage gets their guest account here, as a send does
	if (locals.user) {
		await assert_session_current(env, locals.x2_ws, locals.user, locals.session_v ?? 0);
	}
	const me =
		locals.user ?? (await ensure_device_session(env, platform, locals, cookies, getClientAddress));
	if (!me) throw error(401, 'auth');
	await guard(platform, 'RL_POST', me.id);
	const b = (await request.json().catch(() => null)) as {
		username?: string;
		about?: string;
		interests?: string[];
		age?: number;
		gender?: string;
		country?: string;
		state?: string;
		city?: string;
		whatsapp?: string;
		previews?: boolean;
		picture?: string;
	} | null;
	if (!b || typeof b !== 'object') throw error(400, 'invalid body');
	if (typeof b?.previews === 'boolean') {
		await patch_user(env, me.id, b.previews ? { mp: 1 } : { mp: undefined });
		return json({ ok: true });
	}
	if (typeof b?.picture === 'string' && b.picture.trim()) {
		const pic = b.picture.trim();
		if (!/^https:\/\/.+/.test(pic) && !/^\/(?!\/)/.test(pic)) {
			throw error(400, 'invalid picture url');
		}
		await patch_user(env, me.id, { p: pic });
		return json({ ok: true });
	}

	const phoneErr = b.whatsapp ? phone_length_error(b.whatsapp, b.country ?? null) : null;
	if (phoneErr) throw error(400, phoneErr);

	await save_profile(env, me.id, {
		username: b.username,
		about: b.about,
		interests: b.interests,
		age: b.age,
		gender: b.gender,
		country: b.country,
		state: b.state,
		city: b.city,
		whatsapp: b.whatsapp
	}).catch((e: Error) => {
		if (e.message === 'bad_username' || e.message === 'username_taken') throw error(400, e.message);
		throw e;
	});
	return json({ ok: true });
};
