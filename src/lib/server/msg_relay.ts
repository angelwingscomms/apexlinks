import type { Message } from '../types';
import { get_group } from './group';
import type { QEnv } from './qdrant';
import { ws_relay } from './ws_auth';

/**
 * Fans one message event out to everyone in the thread. Reactions, deletes and view-once
 * burns all need the same audience, and each route working it out again is how one of them
 * ends up quietly telling nobody.
 */
export async function audience(env: QEnv, m: Message, except?: string): Promise<string[]> {
	const all = m.gr ? ((await get_group(env, m.gr))?.members ?? []) : [m.f, m.t];
	return [...new Set(all)].filter((u) => u && u !== except);
}

export async function relay_to(
	env: QEnv,
	ws: Fetcher,
	targets: string[],
	payload: Record<string, unknown>
): Promise<void> {
	if (!targets.length) return;
	await ws_relay(env, ws, { ...payload, members: targets }).catch((e) =>
		console.error('[RELAY] message event failed', e)
	);
}
