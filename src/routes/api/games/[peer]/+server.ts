import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { conv_id, send_msg } from '$lib/server/chat';
import { get_user } from '$lib/server/user';
import { retrieve_one, uuid_from } from '$lib/server/qdrant';
import { guard } from '$lib/server/rl';
import { ensure_device_session } from '$lib/server/device';
import { assert_session_current } from '$lib/server/hub_client';
import { deliver_dm } from '$lib/server/msg_relay';
import { card_at, is_game } from '$lib/games';

// deals card n of a light game into a dm: the card is an ordinary message carrying gc
export const POST: RequestHandler = async ({
	params,
	request,
	locals,
	platform,
	cookies,
	getClientAddress
}) => {
	const me =
		locals.user ?? (await ensure_device_session(env, platform, locals, cookies, getClientAddress));
	if (!me) throw error(401, 'auth');
	if (locals.user)
		await assert_session_current(env, locals.x2_ws, locals.user, locals.session_v ?? 0);
	await guard(platform, 'RL_SEND', me.id);
	const b = (await request.json().catch(() => null)) as { g?: unknown; n?: unknown } | null;
	const g = b?.g;
	const n = b?.n;
	if (!is_game(g) || typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0 || n > 9999)
		throw error(400, 'bad card');
	const peer = params.peer;
	if (peer === me.id) throw error(400, 'not with yourself');
	if (!(await get_user(env, peer))) throw error(404, 'no such person');

	const conv = conv_id(me.id, peer);
	// two taps on next, from either side, land on one card
	const id = await uuid_from(`gc:${conv}:${g}:${n}`);
	if (await retrieve_one(env, id)) return json({ ok: true, m: { id, dup: true } });

	const card = card_at(g, conv, n);
	const m = await send_msg(env, me.id, peer, { text: card.x, gc: { g, n }, id }).catch((e) => {
		console.error('[GAMES] not_stored', e);
		throw error(503, 'not_stored');
	});
	locals.bg(deliver_dm(env, locals.x2_ws, me, peer, m, { text: card.x, gc: m.gc }, card.x));
	return json({ ok: true, m: { id: m.id, from: m.f, to: m.t, ts: m.d, gc: m.gc, x: m.x } });
};
