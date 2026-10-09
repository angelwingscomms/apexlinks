export const start_points = 9;
export const win_points = 18;
export const lose_points = 0;
export const answer_max = 1800;
export const prompt_max = 900;

export type TodPlayer = 0 | 1;
export type TodKind = 't' | 'd';

export type TodPrompt = Readonly<{
	i: string; // stable prompt id
	k: TodKind; // truth or dare
	x: string; // prompt text
	e: 0 | 1; // explicit content
	a: 'a' | 'c'; // address the prompt or report completion
}>;

type TodBase = Readonly<{
	i: string; // game id
	p: readonly [string, string]; // user ids in sorted order
	v: number; // game revision
}>;

export type TodInvitation = TodBase &
	Readonly<{
		s: 'i'; // awaiting acceptance
		a: TodPlayer; // inviter
	}>;

type TodSession = TodBase &
	Readonly<{
		c: readonly [number, number]; // points by player index
		f: TodPlayer; // first player
		t: TodPlayer; // current player
		n: number; // current turn number, starting at 1
	}>;

export type TodChoice = TodSession &
	Readonly<{
		s: 'c'; // choosing truth or dare
	}>;

export type TodQuestion = TodSession &
	Readonly<{
		s: 'p'; // answering a fixed prompt
		q: TodPrompt; // selected prompt
	}>;

export type TodReview = TodSession &
	Readonly<{
		s: 'r'; // awaiting peer approval
		q: TodPrompt; // selected prompt
		x: string; // explicitly shared answer
	}>;

export type TodActive = TodChoice | TodQuestion | TodReview;

export type TodClosedInvitation = TodBase &
	Readonly<{
		s: 'f'; // closed invitation
		r: 'd' | 'c'; // declined or cancelled
		w: null; // no winner
	}>;

export type TodFinished = TodSession &
	Readonly<{
		s: 'f'; // finished game
		r: 'w' | 'l' | 't' | 'e'; // 18 points, 0 points, tie, or ended
		w: TodPlayer | null; // winner, absent for a tie or neutral end
	}>;

export type TodGame = TodInvitation | TodActive | TodClosedInvitation | TodFinished;

type TodCommandBase = Readonly<{
	i: string; // expected game id
	v: number; // expected revision
	u: string; // authenticated actor id
}>;

export type TodCommand = TodCommandBase &
	(
		| Readonly<{
				k: 'j'; // accept invitation
				a: boolean; // actor confirms 18+
				f: TodPlayer; // first player chosen by the server
		  }>
		| Readonly<{
				k: 'p'; // choose a prompt
				q: TodPrompt; // prompt drawn by the server
		  }>
		| Readonly<{
				k: 'a' | 'r'; // accepted answer or request peer review
				x: string; // submitted answer
		  }>
		| Readonly<{
				k: 'd' | 'w' | 'y' | 'n' | 'c' | 's' | 'e'; // decline, withdraw, approve, reject, cancel review, skip, end
		  }>
	);

export type TodErrorCode =
	'id' | 'pair' | 'adult' | 'denied' | 'stale' | 'phase' | 'text' | 'prompt' | 'input';

type TodRequestBase = Readonly<{
	j: string; // request id
	v: number; // expected revision, 0 before the first invitation
}>;

export type TodLifecycle = TodRequestBase &
	(
		| Readonly<{
				k: 'i'; // invite or rematch
				i: string | null; // expected prior game, absent for the first invitation
				a: true; // actor confirms 18+ and the mixed content disclosure
		  }>
		| Readonly<{
				k: 'j'; // accept invitation
				i: string; // expected game id
				a: true; // actor confirms 18+ and the mixed content disclosure
		  }>
		| Readonly<{
				k: 'd' | 'w' | 'e'; // decline, withdraw, or end
				i: string; // expected game id
		  }>
	);

export type TodAcknowledgement = Readonly<{
	i: string; // game affected by this request
	v: number; // committed revision
}>;

export type TodFault =
	| 'a' // authentication
	| 'b' // invalid input
	| 'c' // request id reused for different content
	| 'd' // denied actor or origin
	| 'e' // adult eligibility
	| 'l' // rate limit
	| 'm' // unsupported method
	| 'n' // missing user
	| 'p' // invalid game phase
	| 's' // stale game or revision
	| 'u'; // unavailable dependency

export type TodReply = Readonly<{
	g: TodGame | null; // current pair snapshot
	r: TodAcknowledgement | null; // original committed outcome, including on a retry
	e: TodFault | null; // failure code
}>;

export type TodFailure = Readonly<{
	s: number; // http status
	e: TodFault; // failure code
}>;

export const tod_headers = { 'cache-control': 'private, no-store' };
const tod_uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function normalize_tod_id(value: unknown): string {
	require_tod(typeof value === 'string' && tod_uuid.test(value), 'input');
	return value.toLowerCase();
}

export function tod_pair(first: string, second: string): readonly [string, string] {
	const players = [normalize_tod_id(first), normalize_tod_id(second)].sort();
	require_tod(players[0] !== players[1], 'pair');
	return [players[0], players[1]];
}

export function parse_tod_pair(value: string): readonly [string, string] {
	const parts = value.split('|');
	require_tod(parts.length === 2, 'pair');
	const players = tod_pair(parts[0], parts[1]);
	require_tod(value === players.join('|'), 'pair');
	return players;
}

export function parse_tod_lifecycle(value: unknown): TodLifecycle {
	require_tod(value && typeof value === 'object' && !Array.isArray(value), 'input');
	const body = value as Record<string, unknown>;
	require_tod(
		body.k === 'i' || body.k === 'j' || body.k === 'd' || body.k === 'w' || body.k === 'e',
		'input'
	);
	require_tod(
		Object.keys(body).every((key) =>
			(body.k === 'i' || body.k === 'j'
				? ['k', 'j', 'i', 'v', 'a']
				: ['k', 'j', 'i', 'v']
			).includes(key)
		),
		'input'
	);
	require_tod(typeof body.v === 'number' && Number.isSafeInteger(body.v) && body.v >= 0, 'input');
	const base = { j: normalize_tod_id(body.j), v: body.v };
	if (body.k === 'i') {
		require_tod(body.a === true, 'adult');
		require_tod(body.i !== null || body.v === 0, 'input');
		return { ...base, k: 'i', i: body.i === null ? null : normalize_tod_id(body.i), a: true };
	}
	const id = normalize_tod_id(body.i);
	if (body.k === 'j') {
		require_tod(body.a === true, 'adult');
		return { ...base, k: 'j', i: id, a: true };
	}
	return { ...base, k: body.k, i: id };
}

function is_tod_object(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === 'object' && !Array.isArray(value);
}

function is_tod_prompt(value: unknown): value is TodPrompt {
	return (
		is_tod_object(value) &&
		typeof value.i === 'string' &&
		value.i.trim().length > 0 &&
		typeof value.x === 'string' &&
		value.x.trim().length > 0 &&
		value.x.length <= prompt_max &&
		(value.k === 't' || value.k === 'd') &&
		(value.e === 0 || value.e === 1) &&
		(value.a === 'a' || (value.k === 'd' && value.a === 'c'))
	);
}

export function is_tod_game(value: unknown): value is TodGame {
	if (
		!is_tod_object(value) ||
		typeof value.i !== 'string' ||
		!tod_uuid.test(value.i) ||
		value.i !== value.i.toLowerCase() ||
		typeof value.v !== 'number' ||
		!Number.isSafeInteger(value.v) ||
		value.v < 0 ||
		!Array.isArray(value.p) ||
		value.p.length !== 2 ||
		!value.p.every(
			(id) => typeof id === 'string' && tod_uuid.test(id) && id === id.toLowerCase()
		) ||
		value.p[0] >= value.p[1]
	)
		return false;
	if (value.s === 'i')
		return (
			(value.a === 0 || value.a === 1) && !('c' in value) && !('q' in value) && !('x' in value)
		);
	if (value.s === 'f' && (value.r === 'd' || value.r === 'c'))
		return value.w === null && !('c' in value) && !('q' in value) && !('x' in value);
	if (
		!Array.isArray(value.c) ||
		value.c.length !== 2 ||
		!value.c.every(
			(score) => Number.isInteger(score) && score >= lose_points && score <= win_points
		) ||
		(value.f !== 0 && value.f !== 1) ||
		(value.t !== 0 && value.t !== 1) ||
		typeof value.n !== 'number' ||
		!Number.isSafeInteger(value.n) ||
		value.n < 1
	)
		return false;
	if (value.s === 'c') return !('q' in value) && !('x' in value);
	if (value.s === 'p') return is_tod_prompt(value.q) && !('x' in value);
	if (value.s === 'r')
		return (
			is_tod_prompt(value.q) &&
			typeof value.x === 'string' &&
			value.x.trim().length > 0 &&
			value.x.length <= answer_max
		);
	return (
		value.s === 'f' &&
		!('q' in value) &&
		!('x' in value) &&
		(value.r === 'w' || value.r === 'l'
			? value.w === 0 || value.w === 1
			: (value.r === 't' || value.r === 'e') && value.w === null)
	);
}

export function is_tod_reply(value: unknown): value is TodReply {
	return (
		is_tod_object(value) &&
		(value.g === null || is_tod_game(value.g)) &&
		(value.r === null || value.g !== null) &&
		(value.r === null ||
			(is_tod_object(value.r) &&
				typeof value.r.i === 'string' &&
				tod_uuid.test(value.r.i) &&
				value.r.i === value.r.i.toLowerCase() &&
				typeof value.r.v === 'number' &&
				Number.isSafeInteger(value.r.v) &&
				value.r.v >= 0)) &&
		(value.e === null ||
			(typeof value.e === 'string' &&
				['a', 'b', 'c', 'd', 'e', 'l', 'm', 'n', 'p', 's', 'u'].includes(value.e))) &&
		(value.e === null || value.r === null)
	);
}

export function tod_failure(code: TodErrorCode): TodFailure {
	if (code === 'adult') return { s: 400, e: 'e' };
	if (code === 'denied') return { s: 403, e: 'd' };
	if (code === 'stale') return { s: 409, e: 's' };
	if (code === 'phase') return { s: 409, e: 'p' };
	return { s: 400, e: 'b' };
}

export function tod_http(status: number, body: TodReply): Response {
	return Response.json(body, { status, headers: tod_headers });
}

export class TodError extends Error {
	readonly k: TodErrorCode; // failure code

	constructor(code: TodErrorCode) {
		super(`tod_${code}`);
		this.name = 'TodError';
		this.k = code;
	}
}

function require_tod(value: unknown, code: TodErrorCode): asserts value {
	if (!value) throw new TodError(code);
}

export function normalize_tod_answer(text: string): string {
	require_tod(typeof text === 'string', 'text');
	require_tod(text.trim().length > 0 && text.trim().length <= answer_max, 'text');
	return text.trim();
}

export function invite_tod(
	id: string,
	inviter: string,
	peer: string,
	adult: boolean
): TodInvitation {
	require_tod(typeof id === 'string' && id.trim().length > 0, 'id');
	require_tod(
		typeof inviter === 'string' &&
			typeof peer === 'string' &&
			inviter.trim().length > 0 &&
			peer.trim().length > 0 &&
			inviter !== peer,
		'pair'
	);
	require_tod(adult === true, 'adult');
	const players: readonly [string, string] = inviter < peer ? [inviter, peer] : [peer, inviter];
	return { i: id, p: players, v: 0, s: 'i', a: players[0] === inviter ? 0 : 1 };
}

function settle_tod_turn(game: TodSession, delta: 1 | -1): TodChoice | TodFinished {
	const scores: [number, number] = [game.c[0], game.c[1]];
	scores[game.t] += delta;
	const other = game.t === 0 ? 1 : 0;
	const next = { ...game, c: scores };
	if (scores[game.t] === lose_points) return { ...next, s: 'f', r: 'l', w: other };
	if (scores[0] === win_points && scores[1] === win_points)
		return { ...next, s: 'f', r: 't', w: null };
	if (scores[game.t] === win_points) {
		if (game.t === game.f && scores[other] === win_points - 1)
			return { ...next, s: 'c', t: other, n: game.n + 1 };
		return { ...next, s: 'f', r: 'w', w: game.t };
	}
	if (scores[game.f] === win_points) return { ...next, s: 'f', r: 'w', w: game.f };
	return { ...next, s: 'c', t: other, n: game.n + 1 };
}

export function apply_tod(game: TodGame, command: TodCommand): TodGame {
	require_tod(game.p.includes(command.u), 'denied');
	require_tod(command.i === game.i && command.v === game.v, 'stale');
	const actor = game.p[0] === command.u ? 0 : 1;
	const base = { i: game.i, p: game.p, v: game.v + 1 };

	if (game.s === 'i') {
		switch (command.k) {
			case 'j':
				require_tod(actor !== game.a, 'denied');
				require_tod(command.a === true, 'adult');
				require_tod(command.f === 0 || command.f === 1, 'pair');
				return {
					...base,
					s: 'c',
					c: [start_points, start_points],
					f: command.f,
					t: command.f,
					n: 1
				};
			case 'd':
				require_tod(actor !== game.a, 'denied');
				return { ...base, s: 'f', r: 'd', w: null };
			case 'w':
				require_tod(actor === game.a, 'denied');
				return { ...base, s: 'f', r: 'c', w: null };
			default:
				throw new TodError('phase');
		}
	}

	require_tod(game.s !== 'f', 'phase');
	const session = { ...base, c: game.c, f: game.f, t: game.t, n: game.n };
	if (command.k === 'e') return { ...session, s: 'f', r: 'e', w: null };

	if (command.k === 'y' || command.k === 'n') {
		require_tod(game.s === 'r', 'phase');
		require_tod(actor !== game.t, 'denied');
		return command.k === 'y' ? settle_tod_turn(session, 1) : { ...session, s: 'p', q: game.q };
	}

	require_tod(actor === game.t, 'denied');
	switch (command.k) {
		case 'p':
			require_tod(game.s === 'c', 'phase');
			require_tod(is_tod_prompt(command.q), 'prompt');
			return { ...session, s: 'p', q: { ...command.q } };
		case 'a':
			require_tod(game.s === 'p', 'phase');
			normalize_tod_answer(command.x);
			return settle_tod_turn(session, 1);
		case 'r':
			require_tod(game.s === 'p', 'phase');
			return { ...session, s: 'r', q: game.q, x: normalize_tod_answer(command.x) };
		case 'c':
			require_tod(game.s === 'r', 'phase');
			return { ...session, s: 'p', q: game.q };
		case 's':
			require_tod(game.s === 'p' || game.s === 'r', 'phase');
			return settle_tod_turn(session, -1);
		default:
			throw new TodError('phase');
	}
}
