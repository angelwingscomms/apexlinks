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
	'id' | 'pair' | 'adult' | 'denied' | 'stale' | 'phase' | 'text' | 'prompt';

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
			require_tod(
				typeof command.q?.i === 'string' &&
					command.q.i.trim().length > 0 &&
					typeof command.q.x === 'string' &&
					command.q.x.trim().length > 0 &&
					command.q.x.length <= prompt_max &&
					(command.q.k === 't' || command.q.k === 'd') &&
					(command.q.e === 0 || command.q.e === 1) &&
					(command.q.a === 'a' || (command.q.k === 'd' && command.q.a === 'c')),
				'prompt'
			);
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
