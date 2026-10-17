import type { Message } from '../types';
import { conv_id } from './chat';
import { get_group } from './group';
import { hub_conv } from './hub_client';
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

/**
 * Everything after a 1:1 message is stored, best effort since the message is already durable:
 * the recipient's ChatHub gets the live frame and decides unread and push, and the sender's own
 * inbox gets its row. `frame` is what the message says (text, media, gc, reply_msg...).
 */
export async function deliver_dm(
	env: QEnv,
	ws: Fetcher,
	me: { id: string; username: string },
	to: string,
	m: Pick<Message, 'id' | 'd'>,
	frame: Record<string, unknown>,
	preview: string
): Promise<void> {
	const conv = conv_id(me.id, to);
	await Promise.all([
		ws_relay(env, ws, {
			id: m.id,
			to,
			from: me.id,
			from_name: me.username,
			...frame,
			ts: m.d,
			conv,
			mute_key: me.id,
			title: me.username,
			preview,
			push_body: preview,
			url: `/chat/${me.id}`,
			kind: 'u',
			reply_to: me.id
		}).catch((e) => console.error('[RELAY] send relay failed', e)),
		hub_conv(env, ws, me.id, conv, { peer: to }, m.d, preview).catch((e) =>
			console.error('[HUB-CONV] sender self-index failed', e)
		)
	]);
}
