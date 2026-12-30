import { error, redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { Google, generateState, generateCodeVerifier } from 'arctic';
import { get_secret } from '$lib/server/qdrant';
import { save_user, get_user, patch_user, find_user_by_google_sub } from '$lib/server/user';
import { sign_in } from '$lib/server/signin';
import { uuid_from } from '$lib/server/qdrant';
import { attribute_referral, ensure_partner_code } from '$lib/server/partner';
import { safe_next } from '$lib/safe_url';
import { take } from '$lib/server/give';
import { ws_relay } from '$lib/server/ws_auth';

const google_client = async (origin: string) =>
	new Google(
		await get_secret(env.GOOGLE_ID),
		await get_secret(env.GOOGLE_SECRET),
		new URL('/google', origin).toString()
	);

export const GET: RequestHandler = async ({ url, cookies, locals }) => {
	// forgot the pin: run the full google login again and drop the pin if it comes back as
	// the same account. A signed-in user normally bounces straight home, so both legs of
	// the reset have to be let through before that.
	const reset = url.searchParams.get('reset') === 'pin' || cookies.get('pin_reset') === '1';
	// taking a shop someone made for you (/give): also let through, it ends in that account
	const give = url.searchParams.has('code')
		? (cookies.get('oauth_give') ?? '')
		: (url.searchParams.get('give') ?? '');
	if (locals.user && !locals.user.is_device && !reset && !give) throw redirect(302, '/');

	const code = url.searchParams.get('code');
	const state = url.searchParams.get('state');

	// callback leg: google redirected back here with a code
	if (code) {
		const stored_state = cookies.get('oauth_state') ?? null;
		const stored_verifier = cookies.get('oauth_verifier') ?? null;
		if (!state || !stored_state || !stored_verifier || state !== stored_state)
			throw error(400, 'bad_oauth');
		const g = await google_client(url.origin);
		let tokens: { accessToken(): string };
		try {
			tokens = await g.validateAuthorizationCode(code, stored_verifier);
		} catch {
			throw error(400, 'oauth_failed');
		}
		const ures = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
			headers: { Authorization: `Bearer ${tokens.accessToken()}` }
		});
		if (!ures.ok) throw error(400, 'userinfo_failed');
		const gu = (await ures.json()) as {
			sub: string;
			picture?: string;
			email?: string;
			email_verified?: boolean;
		};
		if (!gu.email) throw error(400, 'email_required');
		if (gu.email_verified !== true) throw error(400, 'email_unverified');

		if (reset) {
			cookies.delete('pin_reset', { path: '/' });
			cookies.delete('oauth_state', { path: '/' });
			cookies.delete('oauth_verifier', { path: '/' });
			const me = locals.user ? await get_user(env, locals.user.id) : null;
			// the account that just proved itself has to be the account being unlocked, or a
			// second google account would be a way in. email match is not identity.
			if (!me || !locals.user || (me.g !== gu.sub && me.gl !== gu.sub))
				throw error(403, 'wrong_account');
			await patch_user(env, locals.user.id, { px: Date.now() + 86_400_000 });
			await ws_relay(env, locals.x2_ws, { type: 'pin_pending', to: locals.user.id }).catch(
				() => {}
			);
			throw redirect(302, '/lock?pending=1');
		}

		if (give) {
			for (const c of ['oauth_give', 'oauth_state', 'oauth_verifier', 'oauth_next'])
				cookies.delete(c, { path: '/' });
			const got = await take(env, locals.x2_ws, give, gu as typeof gu & { email: string });
			if (got === 'gone') throw error(410, 'this link was used already, or it is too old');
			if (got === 'has_account')
				throw error(409, 'you already have an apexlinks account with this google. use another one');
			await ensure_partner_code(env, got.id);
			await sign_in(env, locals.x2_ws, cookies, got.id, {
				username: got.u,
				picture: gu.picture,
				email: gu.email
			});
			throw redirect(302, `/@${got.u}`);
		}

		let id: string;
		let username: string;
		if (locals.user?.is_device) {
			const existing = await find_user_by_google_sub(env, gu.sub);
			if (existing) {
				id = existing.id;
				username = existing.u;
			} else {
				const updated = await patch_user(env, locals.user.id, {
					gl: gu.sub,
					p: gu.picture,
					m: gu.email,
					o: 'google'
				});
				if (!updated) throw error(404, 'account not found');
				id = locals.user.id;
				username = updated.u;
			}
		} else {
			const linked = await find_user_by_google_sub(env, gu.sub);
			const id_preview = linked ? linked.id : await uuid_from(gu.sub);
			const existed = linked ? true : !!(await get_user(env, id_preview));
			id = linked ? linked.id : await save_user(env, gu.sub, gu.picture, gu.email, 'google');
			username = linked ? linked.u : gu.email.split('@')[0].toLowerCase();

			const ref = (cookies.get('ref_code') ?? '').trim();
			if (!existed && ref) await attribute_referral(env, id, ref);
			await ensure_partner_code(env, id);
			cookies.delete('ref_code', { path: '/' });
		}

		await sign_in(env, locals.x2_ws, cookies, id, {
			username,
			picture: gu.picture,
			email: gu.email
		});
		const next = cookies.get('oauth_next') ?? '';
		cookies.delete('oauth_state', { path: '/' });
		cookies.delete('oauth_verifier', { path: '/' });
		cookies.delete('oauth_next', { path: '/' });
		if (cookies.get('pin_reset')) cookies.delete('pin_reset', { path: '/' });
		throw redirect(302, safe_next(next, url.origin) ?? '/');
	}

	// start leg: optional ?c= from client, else keep existing ref cookie
	const start_ref = (url.searchParams.get('c') ?? '').trim();
	if (start_ref) {
		cookies.set('ref_code', start_ref.toLowerCase(), {
			path: '/',
			httpOnly: true,
			maxAge: 60 * 60 * 24 * 14,
			sameSite: 'lax'
		});
	}

	const next = url.searchParams.get('next') ?? '';
	if (!reset && safe_next(next, url.origin)) {
		cookies.set('oauth_next', next, {
			path: '/',
			httpOnly: true,
			maxAge: 600,
			sameSite: 'lax',
			secure: url.protocol === 'https:'
		});
	}

	// always set or cleared, so a link opened and left alone cannot join a later plain sign-in
	const started = url.searchParams.get('give') ?? '';
	if (started)
		cookies.set('oauth_give', started, {
			path: '/',
			httpOnly: true,
			maxAge: 600,
			sameSite: 'lax',
			secure: url.protocol === 'https:'
		});
	else if (cookies.get('oauth_give')) cookies.delete('oauth_give', { path: '/' });

	const s = generateState();
	const verifier = generateCodeVerifier();
	const g = await google_client(url.origin);
	const auth_url = g.createAuthorizationURL(s, verifier, ['openid', 'profile', 'email']);
	if (reset) {
		// Whoever is holding the phone is already signed in to google on it, so the plain
		// consent screen would wave them straight through and the pin would be worth nothing.
		// `prompt=login` plus `max_age=0` makes google ask for the password again.
		auth_url.searchParams.set('prompt', 'login');
		auth_url.searchParams.set('max_age', '0');
		cookies.set('pin_reset', '1', { path: '/', httpOnly: true, maxAge: 600, sameSite: 'lax' });
	}
	cookies.set('oauth_state', s, { path: '/', httpOnly: true, maxAge: 600, sameSite: 'lax' });
	cookies.set('oauth_verifier', verifier, {
		path: '/',
		httpOnly: true,
		maxAge: 600,
		sameSite: 'lax'
	});
	throw redirect(302, auth_url.toString());
};
