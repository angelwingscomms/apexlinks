import type { User } from '../types';
import { ensure, type QEnv } from './qdrant';
import { get_user, set_user_fields } from './user';
import { stale, user_text } from './vectors';
import { ABOUT_MAX } from '../limits';
import { normalize_username, validate_username, username_free } from './username';

// save editable profile fields; a changed about or interests is re-embedded by vectors.ts
export async function save_profile(
	env: QEnv,
	uid: string,
	data: {
		username?: string;
		about?: string;
		interests?: string[];
		age?: number;
		gender?: string;
		country?: string;
		state?: string;
		city?: string;
		whatsapp?: string;
	}
): Promise<void> {
	await ensure(env);
	const cur = await get_user(env, uid, true);
	if (!cur) throw new Error('no_user');

	const patch: Partial<User> & { es?: number } = {};
	if (data.username !== undefined && data.username.trim() && data.username.trim() !== cur.u) {
		const want = validate_username(normalize_username(data.username));
		if (!want) throw new Error('bad_username');
		if (!(await username_free(env, want, uid))) throw new Error('username_taken');
		patch.u = want;
	}

	if (data.about !== undefined) patch.a = data.about.slice(0, ABOUT_MAX);
	if (data.interests != null) patch.i = data.interests;
	if (data.age != null) patch.ag = data.age;
	if (data.gender != null) patch.r = data.gender;
	if (data.country != null) patch.co = data.country;
	if (data.state != null) patch.st = data.state;
	if (data.city != null) patch.ci = data.city;
	if (data.whatsapp !== undefined)
		patch.w = data.whatsapp
			? await cleanWhatsApp(data.whatsapp, data.country ?? cur.co)
			: undefined;

	// the sweeper in vectors.ts re-embeds within a minute; the old vector serves until then
	const next = { ...cur, ...patch };
	if (user_text(next.a, next.i) !== user_text(cur.a, cur.i)) Object.assign(patch, stale());
	// only what this form sent: a sign-in or pin write that lands meanwhile survives
	await set_user_fields(env, uid, patch);
}

async function cleanWhatsApp(num: string, country?: string): Promise<string | undefined> {
	const s = num.trim();
	if (!s) return undefined;
	const { Country } = await import('country-state-city');
	const phonecode = country ? Country.getCountryByCode(country)?.phonecode : undefined;
	let cleaned = s;
	if (phonecode && cleaned.startsWith(`+${phonecode}`))
		cleaned = cleaned.slice(phonecode.length + 1);
	else if (cleaned.startsWith('0')) cleaned = cleaned.slice(1);
	return cleaned || undefined;
}
