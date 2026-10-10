import { hub_auth_state } from './hub_client';
import type { QEnv } from './qdrant';

const TTL = 45_000;
const cache = new Map<string, { sv: number; pv: number; exp: number }>();

export function drop_session_state(uid: string): void {
	cache.delete(uid);
}

export async function load_session_state(
	env: QEnv,
	ws: Fetcher,
	uid: string
): Promise<{ sv: number; pv: number }> {
	const hit = cache.get(uid);
	if (hit && hit.exp > Date.now()) return { sv: hit.sv, pv: hit.pv };
	const rec = await hub_auth_state(env, ws, uid);
	cache.set(uid, { ...rec, exp: Date.now() + TTL });
	return rec;
}

export function __reset_session_state(): void {
	cache.clear();
}
