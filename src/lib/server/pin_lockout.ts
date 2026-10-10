import { error } from '@sveltejs/kit';
import { get_user, patch_user, type User } from './user';
import { lockout_ms } from './pin';
import type { QEnv } from './qdrant';

// Reserve a miss before the expensive verify so concurrent guesses each increment pf.
export async function reserve_pin_miss(env: QEnv, uid: string): Promise<User> {
	const u = await get_user(env, uid);
	if (!u) throw error(404, 'no_account');
	const now = Date.now();
	if (u.pl && u.pl > now) throw error(429, 'locked');
	const fails = (u.pf ?? 0) + 1;
	const wait = lockout_ms(fails);
	const next = await patch_user(env, uid, { pf: fails, pl: wait ? now + wait : 0 });
	return next ?? { ...u, pf: fails, pl: wait ? now + wait : 0 };
}

export async function clear_pin_miss(env: QEnv, uid: string): Promise<void> {
	await patch_user(env, uid, { pf: 0, pl: 0 });
}
