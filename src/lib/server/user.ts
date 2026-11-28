import type { User } from '../types';
export type { User }; // re-export so device.ts can type its returns
import {
	ensure,
	upsert,
	set_payload,
	clear_payload,
	retrieve_one,
	retrieve_many,
	uuid_from,
	scroll,
	f,
	f_or,
	eq,
	type QEnv
} from './qdrant';
import { validate_username, available_username } from './username';
import { friendly_handle } from './handle';
import { hash_pw, verify_pw } from './pw';

// Identity is the username, derived once from the email local-part. Google's display
// name is deliberately never requested or stored — the user edits their username instead.
async function claim_username(
	env: QEnv,
	id: string,
	from: string,
	existing?: User,
	provider?: 'google' | 'local' | 'device'
): Promise<string> {
	if (existing?.u && validate_username(existing.u)) return existing.u;
	// a device account's "email" is a raw uuid, and normalising that gives the other
	// person `3dfcae71_f891_4e65_a` to look at on every random match
	const base = provider === 'device' ? await friendly_handle(from) : from;
	return available_username(env, base, id);
}

export async function save_user(
	env: QEnv,
	sub: string,
	picture?: string,
	email?: string,
	provider: 'google' | 'local' | 'device' = 'google'
): Promise<string> {
	await ensure(env);
	const id = await uuid_from(sub);
	// strict: a failed read must not pass for a new account and write over the old one
	const pt = await retrieve_one(env, id, true, true);
	const prev = pt?.payload as unknown as User | undefined;
	const existing = prev?.s === 'u' ? prev : undefined;
	const username = await claim_username(env, id, email ?? sub, existing, provider);
	// only what this sign-in knows: an existing record keeps every field it did not name
	const own: Partial<User> = {
		g: sub,
		...(picture !== undefined && { p: picture }),
		...(email !== undefined && { m: email }),
		...(username !== existing?.u && { u: username }),
		...(!existing?.d && { d: Date.now() }),
		...(!existing?.o && { o: provider })
	};
	if (existing) await set_user_fields(env, id, own);
	else
		await upsert(env, [
			{
				id,
				vector: pt?.vector ?? {},
				payload: { s: 'u', ...own } as unknown as Record<string, unknown>
			}
		]);
	return id;
}

export async function get_user(env: QEnv, id: string, strict = false): Promise<User | null> {
	const p = (await retrieve_one(env, id, false, strict))?.payload as unknown as User | undefined;
	return p?.s === 'u' ? p : null;
}

export function is_device_only(u: Pick<User, 'h' | 'o'>): boolean {
	return !u.h && u.o !== 'google';
}

/**
 * A pin may only be set on an account that can prove itself again from scratch, because
 * re-authenticating is the only way back in once the pin is forgotten. That means a real
 * login — google or a password — and the email it belongs to.
 */
export function can_lock(u: Pick<User, 'h' | 'o' | 'm' | 'gl'>): boolean {
	return !!u.m && (!!u.h || u.o === 'google' || !!u.gl);
}

export async function find_user_by_email(
	env: QEnv,
	email: string
): Promise<(User & { id: string }) | null> {
	await ensure(env);
	const pts = await scroll(env, f(eq('s', 'u'), eq('m', email)), 1);
	const p = pts[0];
	return p ? { ...(p.payload as unknown as User), id: String(p.id) } : null;
}

export async function find_user_by_google_sub(
	env: QEnv,
	sub: string
): Promise<(User & { id: string }) | null> {
	await ensure(env);
	const pts = await scroll(env, f_or([eq('s', 'u')], [eq('g', sub), eq('gl', sub)]), 1);
	const p = pts[0];
	return p ? { ...(p.payload as unknown as User), id: String(p.id) } : null;
}

/**
 * Writes only the keys named in `patch`; an undefined value removes its key. Every change to an
 * existing account goes through here, so writers of different fields never undo each other.
 */
export async function set_user_fields(env: QEnv, uid: string, patch: Partial<User>): Promise<void> {
	const set = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
	if (Object.keys(set).length) await set_payload(env, uid, set);
	await clear_payload(
		env,
		uid,
		Object.keys(patch).filter((k) => patch[k as keyof User] === undefined)
	);
}

/** set_user_fields for an account that may not exist; the merged record, or null */
export async function patch_user(
	env: QEnv,
	uid: string,
	patch: Partial<User>
): Promise<User | null> {
	await ensure(env);
	const cur = await get_user(env, uid);
	if (!cur) return null;
	await set_user_fields(env, uid, patch);
	return { ...cur, ...patch };
}

export async function create_pw_user(env: QEnv, email: string, password: string): Promise<string> {
	await ensure(env);
	const id = await uuid_from(email);
	// strict: a failed read must not pass for a new account and write over the old one
	const pt = await retrieve_one(env, id, true, true);
	const prev = pt?.payload as unknown as User | undefined;
	const existing = prev?.s === 'u' ? prev : undefined;
	const username = await claim_username(env, id, email, existing);
	const own: Partial<User> = {
		g: email,
		m: email,
		o: 'local',
		h: await hash_pw(password),
		...(username !== existing?.u && { u: username }),
		...(!existing?.d && { d: Date.now() })
	};
	if (existing) await set_user_fields(env, id, own);
	else
		await upsert(env, [
			{
				id,
				vector: pt?.vector ?? {},
				payload: { s: 'u', ...own } as unknown as Record<string, unknown>
			}
		]);
	return id;
}

export async function verify_user_pw(
	env: QEnv,
	email: string,
	password: string
): Promise<(User & { id: string }) | null> {
	const found = await find_user_by_email(env, email);
	const id = found ? found.id : await uuid_from(email);
	const u = found ?? (await get_user(env, id));
	if (!u || u.o !== 'local' || !u.h) return null;
	return (await verify_pw(password, u.h)) ? { ...u, id } : null;
}

/** username for display — the only user-facing identity. */
export async function get_user_name(env: QEnv, uid: string): Promise<string> {
	return (await get_user(env, uid))?.u ?? uid;
}

export async function get_user_names(env: QEnv, ids: string[]): Promise<Record<string, string>> {
	const pts = await retrieve_many(env, [...new Set(ids)]);
	const out: Record<string, string> = {};
	for (const p of pts) {
		const u = p.payload as unknown as User;
		if (u?.s === 'u') out[String(p.id)] = u.u ?? String(p.id);
	}
	for (const id of ids) out[id] ??= id;
	return out;
}
