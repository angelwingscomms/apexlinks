import { get_secret, type QEnv, type SecretVal } from './qdrant';
import { ct_eq, derive_key, hex } from './crypto';
import { find_user_by_email, find_user_by_google_sub, get_user, patch_user } from './user';
import { hub_sv_bump } from './hub_client';
import type { User } from '$lib/types';

// Someone can put a shop up for a friend and then give it away. The link names the account and
// when it runs out, signed by us. Nothing is stored: it only ever works on an account that has a
// password and no google login, and taking the shop ends exactly that, so it works once.
const LIVES = 14 * 86_400_000;

async function sign(secret: SecretVal, text: string): Promise<string> {
	const k = await derive_key(await get_secret(secret), 'give');
	return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text)));
}

export const givable = (u: Pick<User, 'h' | 'o' | 'gl'> | null): boolean =>
	!!u && u.o === 'local' && !!u.h && !u.gl;

export async function give_token(secret: SecretVal, uid: string): Promise<string> {
	const text = `${uid}.${Date.now() + LIVES}`;
	return `${text}.${await sign(secret, text)}`;
}

/** the account a link gives away, or null when it is forged, too old or already taken */
export async function given(
	env: QEnv,
	token: string
): Promise<(User & { id: string }) | null> {
	const [id, until, sig, ...rest] = token.split('.');
	if (rest.length || !/^[0-9a-f-]{36}$/i.test(id) || !/^\d{13}$/.test(until ?? '')) return null;
	if (!/^[0-9a-f]{64}$/.test(sig ?? '')) return null;
	if (!ct_eq(await sign(env.SECRET, `${id}.${until}`), sig) || Number(until) < Date.now())
		return null;
	const u = await get_user(env, id);
	return u && givable(u) ? { ...u, id } : null;
}

/** hands the account to a google login; everything its maker could sign in with stops working */
export async function take(
	env: QEnv,
	ws: Fetcher,
	token: string,
	google: { sub: string; email: string; picture?: string }
): Promise<{ id: string; u: string } | 'gone' | 'has_account'> {
	const shop = await given(env, token);
	if (!shop) return 'gone';
	const mail = google.email.toLowerCase();
	const [by_sub, by_mail] = await Promise.all([
		find_user_by_google_sub(env, google.sub),
		find_user_by_email(env, mail)
	]);
	// two accounts on one email would lock the older one out of its password
	if (by_sub || (by_mail && by_mail.id !== shop.id)) return 'has_account';
	// first, and strict: if the maker's sessions cannot be ended, nothing changes hands
	await hub_sv_bump(env, ws, shop.id);
	const now = await patch_user(env, shop.id, {
		gl: google.sub,
		m: mail,
		p: google.picture ?? shop.p,
		o: 'google',
		h: undefined,
		pn: undefined
	});
	return now ? { id: shop.id, u: now.u } : 'gone';
}
