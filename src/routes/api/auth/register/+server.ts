import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { create_pw_user, get_user, find_user_by_email } from '$lib/server/user';
import { uuid_from } from '$lib/server/qdrant';
import { attribute_referral, ensure_partner_code } from '$lib/server/partner';
import { sign_in } from '$lib/server/signin';
import { guard_all } from '$lib/server/rl';

export const POST: RequestHandler = async ({
	request,
	cookies,
	locals,
	platform,
	getClientAddress
}) => {
	const body = (await request.json().catch(() => null)) as { e?: string; p?: string; c?: string };
	const e = body?.e?.trim().toLowerCase();
	const p = body?.p ?? '';
	if (!e || !p || p.length < 6) throw error(400, 'email + password(>=6) required');
	await guard_all(platform, 'RL_AUTH', e, getClientAddress());

	const id = await uuid_from(e);
	if ((await find_user_by_email(env, e)) || (await get_user(env, id)))
		throw error(409, 'check your email');
	await create_pw_user(env, e, p);

	const code = (body?.c ?? cookies.get('ref_code') ?? '').trim();
	if (code) await attribute_referral(env, id, code);
	await ensure_partner_code(env, id);

	cookies.delete('ref_code', { path: '/' });
	await sign_in(env, locals.x2_ws, cookies, id, { username: e.split('@')[0], email: e });
	return json({ ok: true });
};
