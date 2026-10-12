import { isHttpError } from '@sveltejs/kit';
import type { Message } from '../types';
import { parse_seat_action, SeatError, type SeatEffect, type SeatKind } from '../seat';
import { tod_headers } from '../tod';
import { get_user_names, group_conv_id, send_group_msg } from './chat';
import { get_group, is_member, type GroupView } from './group';
import { assert_session_current, seat_call } from './hub_client';
import type { QEnv } from './qdrant';
import { relay_to } from './msg_relay';
import { guard } from './rl';
import { get_user } from './user';

function seat_http(status: number, e: string): Response {
	return Response.json({ e }, { status, headers: tod_headers });
}

function failed_seat(cause: unknown): Response {
	if (cause instanceof SeatError) return seat_http(400, cause.k);
	if (isHttpError(cause) && cause.status === 401) return seat_http(401, 'auth');
	if (isHttpError(cause) && cause.status === 429) return seat_http(429, 'slow_down');
	console.error('[SEAT] request unavailable', cause instanceof Error ? cause.name : 'unknown');
	return seat_http(503, 'u');
}

const kind_word: Record<SeatKind, string> = { t: 'truth', d: 'dare', p: 'paranoia' };
const quiet_text = { s: 'passed', o: 'ran out of time', x: "wasn't around" } as const;

function seat_message(
	effect: Exclude<SeatEffect, { k: 'c' }>,
	names: Record<string, string>
): { from: string; text: string; sg: NonNullable<Message['sg']> } {
	const holder = names[effect.s.t] ?? effect.s.t;
	if (effect.k === 'd')
		return {
			from: effect.s.f,
			text: `🎲 ${holder} is in the seat`,
			sg: { k: 'd', t: effect.s.t, n: effect.s.n, c: effect.s.c }
		};
	if (effect.k === 'k') {
		const kind = effect.s.k as SeatKind;
		return {
			from: effect.s.t,
			text: `${holder} took ${kind_word[kind]}`,
			sg: { k: 'k', o: kind, c: effect.s.c, q: kind === 'p' ? null : effect.s.q }
		};
	}
	if (effect.k === 'a')
		return { from: effect.s.t, text: effect.x, sg: { k: 'a', c: effect.s.c, q: effect.s.q } };
	if (effect.k === 'n')
		return {
			from: effect.s.t,
			text: `named ${names[effect.m] ?? effect.m} · ${effect.f === 'h' ? 'heads' : 'tails'}`,
			sg: {
				k: 'n',
				c: effect.s.c,
				m: effect.m,
				f: effect.f,
				q: effect.f === 'h' ? effect.s.q : null
			}
		};
	return { from: effect.s.t, text: quiet_text[effect.k], sg: { k: effect.k } };
}

async function post_effect(
	env: QEnv,
	ws: Fetcher,
	g: GroupView,
	effect: SeatEffect
): Promise<void> {
	if (effect.k === 'c') return relay_to(env, ws, g.members, { type: 'seat', group: g.id });
	const names = await get_user_names(env, [
		effect.s.t,
		effect.s.f,
		...(effect.k === 'n' ? [effect.m] : [])
	]);
	const { from, text, sg } = seat_message(effect, names);
	const m = await send_group_msg(env, from, g.id, { text, sg });
	const from_name = names[from] ?? from;
	const payload = {
		id: m.id,
		group: g.id,
		from,
		from_name,
		text,
		sg,
		ts: m.d,
		conv: group_conv_id(g.id),
		mute_key: g.id,
		title: g.name,
		preview: text,
		push_body: `${from_name}: ${text}`,
		url: `/~${g.id}`,
		kind: 'r',
		reply_to: g.id
	};
	const others = g.members.filter((uid) => uid !== from);
	if (effect.k !== 'd') return relay_to(env, ws, others, payload);
	await relay_to(
		env,
		ws,
		others.filter((uid) => uid !== effect.s.t),
		payload
	);
	await relay_to(env, ws, [effect.s.t], {
		...payload,
		push_body: `${from_name} put you in the seat. truth or dare?`
	});
}

async function post_effects(
	env: QEnv,
	ws: Fetcher,
	g: GroupView,
	x: readonly SeatEffect[]
): Promise<void> {
	for (const effect of x)
		await post_effect(env, ws, g, effect).catch((e) => console.error('[SEAT] message failed', e));
}

async function run_seat(
	env: QEnv,
	ws: Fetcher,
	g: GroupView,
	init: RequestInit & { u: string }
): Promise<Response> {
	const res = await seat_call(env, ws, g.id, init);
	const body: unknown = await res.json().catch(() => null);
	if (!body || typeof body !== 'object') return seat_http(503, 'u');
	const { x, ...rest } = body as { x?: SeatEffect[] };
	await post_effects(env, ws, g, x ?? []);
	// effects carry the paranoia question in full; clients only ever get the redacted view
	return Response.json(rest, { status: res.status, headers: tod_headers });
}

export async function get_seat(
	env: QEnv,
	ws: Fetcher,
	room: string,
	actor: string | undefined
): Promise<Response> {
	if (!actor) return seat_http(401, 'auth');
	try {
		const g = await get_group(env, room);
		if (!g) return seat_http(404, 'none');
		if (!(await is_member(env, ws, room, actor))) return seat_http(403, 'member');
		return await run_seat(env, ws, g, { u: actor, method: 'GET' });
	} catch (cause) {
		return failed_seat(cause);
	}
}

export async function post_seat(
	env: QEnv,
	ws: Fetcher,
	room: string,
	actor: string | undefined,
	request: Request,
	session_v: number,
	platform?: App.Platform
): Promise<Response> {
	if (!actor) return seat_http(401, 'auth');
	if (
		request.headers.get('origin') &&
		request.headers.get('origin') !== new URL(request.url).origin
	)
		return seat_http(403, 'denied');
	if (!request.headers.get('content-type')?.match(/^application\/json(?:\s*;|$)/i))
		return seat_http(400, 'input');
	try {
		const g = await get_group(env, room);
		if (!g) return seat_http(404, 'none');
		if (!(await is_member(env, ws, room, actor))) return seat_http(403, 'member');
		await guard(platform, 'RL_SEND', actor);
		const action = parse_seat_action(await request.json().catch(() => null));
		await assert_session_current(env, ws, { id: actor }, session_v, true);
		if (action.k === 'j' && action.a) {
			const user = await get_user(env, actor, true);
			if (user?.ag != null && user.ag < 18) throw new SeatError('adult');
		}
		return await run_seat(env, ws, g, {
			u: actor,
			method: 'POST',
			body: JSON.stringify({ u: actor, h: g.spicy === true, a: action })
		});
	} catch (cause) {
		return failed_seat(cause);
	}
}
