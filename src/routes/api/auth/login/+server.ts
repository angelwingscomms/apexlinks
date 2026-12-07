import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { find_user_by_email, patch_user } from '$lib/server/user';
import { verify_pw } from '$lib/server/pw';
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

	const rec = await find_user_by_email(env, e);
	const now = Date.now();
	if (rec?.pl && rec.pl > now) throw error(429, 'locked');
	const ok = rec?.pw ? await verify_pw(p, rec.pw) : false;
	if (!rec || !ok) {
		if (rec) {
			const fails = (rec.pf ?? 0) + 1;
			const wait = lockout_ms(fails);
			await patch_user(env, rec.id, { pf: fails, pl: wait ? now + wait : 0 });
		}
		throw error(401, 'invalid credentials');
	}
	if ((rec.pf ?? 0) || rec.pl) await patch_user(env, rec.id, { pf: 0, pl: 0 });
	await sign_in(env, locals.x2_ws, cookies, rec.id, {
		username: rec.u,
		picture: rec.p,
		email: rec.m
	});
	return json({ ok: true });
};
