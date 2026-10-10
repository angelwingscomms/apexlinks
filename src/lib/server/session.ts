import { get_secret, b64u, unb64u, type SecretVal } from './qdrant';
import { derive_key, hex, ct_eq } from './crypto';
import type { Cookies } from '@sveltejs/kit';

export async function get_key(secret: string, purpose = 'session'): Promise<CryptoKey> {
	return derive_key(secret, purpose);
}

export const SESSION_COOKIE = {
	path: '/',
	httpOnly: true,
	maxAge: 604800,
	sameSite: 'lax' as const,
	secure: true
};

export async function sign_device_id(secret: SecretVal, id: string): Promise<string> {
	const k = await get_key(await get_secret(secret), 'device');
	const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(id));
	return `${id}.${hex(sig)}`;
}

export async function decode_device_id(
	secret: SecretVal,
	c: string | undefined | null
): Promise<string | null> {
	if (!c) return null;
	const i = c.indexOf('.');
	if (i <= 0) return null;
	const id = c.slice(0, i);
	const sig = c.slice(i + 1);
	if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[0-9a-f]{64}$/.test(sig)) return null;
	const k = await get_key(await get_secret(secret), 'device');
	const want = hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(id)));
	return ct_eq(want, sig) ? id : null;
}

export function set_session(cookies: Cookies, token: string): void {
	cookies.set('session', token, SESSION_COOKIE);
}

export type SessionUser = {
	id: string;
	username: string;
	picture?: string;
	email?: string;
	v?: number;
	is_device?: boolean;
	/** current pin version, 0 when no pin is set. Signed, so a stolen browser cannot clear it. */
	pin?: number;
};
export type DecodedSession = { user: SessionUser; v: number; pin: number };

export async function encode_session(secret: SecretVal, data: SessionUser): Promise<string> {
	const p = {
		u: data.id,
		n: data.username,
		p: data.picture,
		m: data.email,
		v: data.v ?? 0,
		dv: data.is_device ? 1 : 0,
		pk: data.pin ?? 0,
		e: Date.now() + 604800000
	};
	const raw = b64u(new TextEncoder().encode(JSON.stringify(p)));
	const k = await get_key(await get_secret(secret));
	const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(raw));
	return raw + '.' + b64u(sig);
}

export async function decode_session(
	secret: SecretVal,
	c: string | undefined | null
): Promise<DecodedSession | null> {
	if (!c) return null;
	const [raw, sig] = c.split('.');
	if (!raw || !sig) return null;
	try {
		const k = await get_key(await get_secret(secret));
		const sig_buf = unb64u(sig).buffer as ArrayBuffer;
		const valid = await crypto.subtle.verify('HMAC', k, sig_buf, new TextEncoder().encode(raw));
		if (!valid) return null;
		const p = JSON.parse(new TextDecoder().decode(unb64u(raw)));
		if (p.e < Date.now()) return null;
		return {
			user: { id: p.u, username: p.n, picture: p.p, email: p.m, is_device: !!p.dv },
			v: p.v ?? 0,
			pin: p.pk ?? 0
		};
	} catch {
		return null;
	}
}
