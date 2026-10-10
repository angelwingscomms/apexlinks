import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { get_user, patch_user, verify_user_pw } from '$lib/server/user';
import { uuid_from } from '$lib/server/qdrant';
import { sign_in } from '$lib/server/signin';
import { guard_all } from '$lib/server/rl';
import { lockout_ms } from '$lib/server/pin';

export const POST: RequestHandler = async ({
	request,
	cookies,
	locals,
	platform,
	getClientAddress
}) => {
	if (locals.user) return json({ ok: true });
	const body = (await request.json().catch(() => null)) as { e?: string; p?: string };
	const e = body?.e?.trim().toLowerCase();
	const p = body?.p ?? '';
	if (!e || !p) throw error(400, 'email and password required');
	await guard_all(platform, 'RL_AUTH', e, getClientAddress());

	const found = await verify_user_pw(env, e, p);
	const id = found?.id ?? (await uuid_from(e));
	const rec = found ?? (await get_user(env, id));
	const now = Date.now();
	if (rec?.pl && rec.pl > now) throw error(429, 'locked');
	if (!found) {
		if (rec) {
			const fails = (rec.pf ?? 0) + 1;
			const wait = lockout_ms(fails);
			await patch_user(env, id, { pf: fails, pl: wait ? now + wait : 0 });
		}
		throw error(401, 'invalid credentials');
	}
	if ((found.pf ?? 0) || found.pl) await patch_user(env, found.id, { pf: 0, pl: 0 });
	await sign_in(env, locals.x2_ws, cookies, found.id, {
		username: found.u,
		picture: found.p,
		email: found.m
	});
	return json({ ok: true });
};
