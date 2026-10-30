import { isHttpError } from '@sveltejs/kit';
import { get_secret, type QEnv } from './qdrant';
import { assert_session_current } from './hub_client';
import { get_user } from './user';
import { guard } from './rl';
import { is_ttt_game, parse_ttt_action, TttError, ttt_http, ttt_pair, type TttReply } from '../ttt';

async function call_ttt(
	env: QEnv,
	ws: Fetcher,
	actor: string,
	peer: string,
	action?: unknown
): Promise<Response> {
	const players = ttt_pair(actor, peer);
	const secret = await get_secret(env.SECRET, env.DEV_SECRET);
	if (!secret) throw new Error('ttt_unconfigured');
	const response = await ws.fetch(`https://x2-ws/ttt/${encodeURIComponent(players.join('|'))}`, {
		method: action ? 'POST' : 'GET',
		headers: {
			authorization: `Bearer ${secret}`,
			'content-type': 'application/json',
			'x-ttt-user': actor
		},
		...(action ? { body: JSON.stringify(action) } : {}),
		signal: AbortSignal.timeout(9000)
	});
	const body: unknown = await response.json().catch(() => null);
	if (
		!is_ttt_reply(body) ||
		![200, 400, 403, 409, 503].includes(response.status) ||
		(response.status === 200 ? body.e !== null : body.e === null)
	)
		throw new Error('ttt_bad_response');
	return ttt_http(response.status, body);
}

export async function get_ttt(
	env: QEnv,
	ws: Fetcher,
	actor: string | undefined,
	peer: string
): Promise<Response> {
	if (!actor) return ttt_http(401, { g: null, e: 'denied' });
	try {
		return await call_ttt(env, ws, actor, peer);
	} catch (cause) {
		if (isHttpError(cause) && cause.status === 401) return ttt_http(401, { g: null, e: 'denied' });
		console.error('[TTT] request unavailable', cause instanceof Error ? cause.name : 'unknown');
		return ttt_http(503, { g: null, e: 'unavailable' });
	}
}

export async function post_ttt(
	env: QEnv,
	ws: Fetcher,
	actor: string | undefined,
	peer: string,
	request: Request,
	session_v: number,
	platform?: App.Platform
): Promise<Response> {
	if (!actor) return ttt_http(401, { g: null, e: 'denied' });
	if (
		request.headers.get('origin') &&
		request.headers.get('origin') !== new URL(request.url).origin
	)
		return ttt_http(403, { g: null, e: 'denied' });
	if (!request.headers.get('content-type')?.match(/^application\/json(?:\s*;|$)/i))
		return ttt_http(400, { g: null, e: 'input' });
	try {
		ttt_pair(actor, peer);
		await guard(platform, 'RL_SEND', actor);
		const action = parse_ttt_action(await request.json().catch(() => null));
		await assert_session_current(env, ws, { id: actor }, session_v, true);
		if ((action.k === 's' || action.k === 'r') && !(await get_user(env, peer)))
			return ttt_http(404, { g: null, e: 'input' });
		return await call_ttt(env, ws, actor, peer, action);
	} catch (cause) {
		if (cause instanceof TttError)
			return ttt_http(cause.k === 'input' ? 400 : cause.k === 'denied' ? 403 : 409, {
				g: null,
				e: cause.k
			});
		if (isHttpError(cause) && cause.status === 401) return ttt_http(401, { g: null, e: 'denied' });
		if (isHttpError(cause) && cause.status === 429) return ttt_http(429, { g: null, e: 'input' });
		console.error('[TTT] request unavailable', cause instanceof Error ? cause.name : 'unknown');
		return ttt_http(503, { g: null, e: 'unavailable' });
	}
}

function is_ttt_reply(value: unknown): value is TttReply {
	if (!value || typeof value !== 'object') return false;
	const row = value as Record<string, unknown>;
	return (
		(row.g === null || is_ttt_game(row.g)) &&
		(row.e === null ||
			row.e === 'input' ||
			row.e === 'denied' ||
			row.e === 'stale' ||
			row.e === 'phase' ||
			row.e === 'unavailable')
	);
}
