import { isHttpError } from '@sveltejs/kit';
import {
	is_tod_reply,
	normalize_tod_id,
	parse_tod_action,
	TodError,
	tod_failure,
	tod_http,
	tod_pair,
	type TodAction
} from '../tod';
import { get_secret, type QEnv } from './qdrant';
import { assert_session_current, get_nerve } from './hub_client';
import { guard } from './rl';

async function call_tod(
	env: QEnv,
	ws: Fetcher,
	actor: string,
	peer: string,
	command?: TodAction
): Promise<Response> {
	const players = tod_pair(actor, peer);
	const secret = await get_secret(env.SECRET, env.DEV_SECRET);
	if (!secret) throw new Error('tod_unconfigured');
	const response = await ws.fetch(`https://x2-ws/tod/${encodeURIComponent(players.join('|'))}`, {
		method: command ? 'POST' : 'GET',
		headers: {
			authorization: `Bearer ${secret}`,
			'content-type': 'application/json',
			'x-tod-user': normalize_tod_id(actor)
		},
		...(command ? { body: JSON.stringify(command) } : {}),
		signal: AbortSignal.timeout(9000)
	});
	const body: unknown = await response.json().catch(() => null);
	if (
		!is_tod_reply(body) ||
		![200, 400, 401, 403, 404, 405, 409, 503].includes(response.status) ||
		(response.status === 200 ? body.e !== null : body.e === null) ||
		(response.status === 200 && (command ? !body.g || !body.r : body.r !== null)) ||
		(body.g && (body.g.p[0] !== players[0] || body.g.p[1] !== players[1])) ||
		(response.status === 403 && body.e === 'a')
	)
		throw new Error('tod_bad_response');
	if (response.status !== 200) return tod_http(response.status, body);
	const [first, second] = await Promise.all([
		get_nerve(env, ws, players[0]),
		get_nerve(env, ws, players[1])
	]);
	return tod_http(200, { ...body, n: [first, second] });
}

function failed_tod(cause: unknown): Response {
	if (cause instanceof TodError) {
		const failure = tod_failure(cause.k);
		return tod_http(failure.s, { g: null, r: null, e: failure.e });
	}
	if (isHttpError(cause) && cause.status === 401)
		return tod_http(401, { g: null, r: null, e: 'a' });
	if (isHttpError(cause) && cause.status === 429)
		return tod_http(429, { g: null, r: null, e: 'l' });
	console.error('[TOD] request unavailable', cause instanceof Error ? cause.name : 'unknown');
	return tod_http(503, { g: null, r: null, e: 'u' });
}

export async function get_tod(
	env: QEnv,
	ws: Fetcher,
	actor: string | undefined,
	peer: string
): Promise<Response> {
	if (!actor) return tod_http(401, { g: null, r: null, e: 'a' });
	try {
		return await call_tod(env, ws, actor, peer);
	} catch (cause) {
		return failed_tod(cause);
	}
}

export async function post_tod(
	env: QEnv,
	ws: Fetcher,
	actor: string | undefined,
	peer: string,
	request: Request,
	session_v: number,
	platform?: App.Platform
): Promise<Response> {
	if (!actor) return tod_http(401, { g: null, r: null, e: 'a' });
	if (
		request.headers.get('origin') &&
		request.headers.get('origin') !== new URL(request.url).origin
	)
		return tod_http(403, { g: null, r: null, e: 'd' });
	if (!request.headers.get('content-type')?.match(/^application\/json(?:\s*;|$)/i))
		return tod_http(400, { g: null, r: null, e: 'b' });
	try {
		tod_pair(actor, peer);
		await guard(platform, 'RL_SEND', actor);
		const command = parse_tod_action(await request.json().catch(() => null));
		await assert_session_current(env, ws, { id: actor }, session_v, true);
		return await call_tod(env, ws, actor, peer, command);
	} catch (cause) {
		return failed_tod(cause);
	}
}
