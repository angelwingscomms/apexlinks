import { normalize_tod_id, tod_pair, parse_tod_pair } from './tod';

export type TttPlayer = 0 | 1;
export type TttCell = 0 | 1 | 2;
export type TttGame = Readonly<{
	i: string; // game id
	p: readonly [string, string]; // sorted player ids
	v: number; // revision
	s: 'i' | 'p' | 'f'; // invited, playing, finished
	b: readonly TttCell[]; // cells, 0 empty, 1 x, 2 o
	x: TttPlayer; // player assigned x
	t: TttPlayer; // player whose turn it is
	w: TttPlayer | 2 | null; // winner player index, 2 for draw
	d: number; // last update time
}>;

export type TttAction = Readonly<
	| { k: 's' }
	| { k: 'j'; i: string; v: number }
	| { k: 'm'; i: string; v: number; c: number }
	| { k: 'r'; i: string; v: number }
>;

export type TttFault = 'input' | 'denied' | 'stale' | 'phase' | 'unavailable';
export type TttReply = Readonly<{ g: TttGame | null; e: TttFault | null }>;

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const wins = [
	[0, 1, 2],
	[3, 4, 5],
	[6, 7, 8],
	[0, 3, 6],
	[1, 4, 7],
	[2, 5, 8],
	[0, 4, 8],
	[2, 4, 6]
] as const;

export class TttError extends Error {
	readonly k: TttFault; // failure code

	constructor(code: TttFault) {
		super(`ttt_${code}`);
		this.name = 'TttError';
		this.k = code;
	}
}

export function is_ttt_game(value: unknown): value is TttGame {
	if (!value || typeof value !== 'object') return false;
	const row = value as Record<string, unknown>;
	return (
		typeof row.i === 'string' &&
		uuid.test(row.i) &&
		Array.isArray(row.p) &&
		row.p.length === 2 &&
		row.p.every((id) => typeof id === 'string' && uuid.test(id)) &&
		row.p[0] < row.p[1] &&
		Number.isSafeInteger(row.v) &&
		(row.s === 'i' || row.s === 'p' || row.s === 'f') &&
		Array.isArray(row.b) &&
		row.b.length === 9 &&
		row.b.every((cell) => cell === 0 || cell === 1 || cell === 2) &&
		(row.x === 0 || row.x === 1) &&
		(row.t === 0 || row.t === 1) &&
		(row.w === null || row.w === 0 || row.w === 1 || row.w === 2) &&
		Number.isSafeInteger(row.d)
	);
}

export function ttt_pair(first: string, second: string): readonly [string, string] {
	try {
		const players = tod_pair(first, second);
		if (players[0] === players[1]) throw new Error();
		return players;
	} catch {
		throw new TttError('input');
	}
}

export function parse_ttt_pair(value: string): readonly [string, string] {
	try {
		const players = parse_tod_pair(value);
		if (value !== players.join('|')) throw new Error();
		return players;
	} catch {
		throw new TttError('input');
	}
}

export function parse_ttt_action(value: unknown): TttAction {
	if (!value || typeof value !== 'object') throw new TttError('input');
	const row = value as Record<string, unknown>;
	if (row.k === 's' && Object.keys(row).length === 1) return { k: 's' };
	if (
		(row.k !== 'j' && row.k !== 'm' && row.k !== 'r') ||
		!Object.keys(row).every((key) =>
			['k', 'i', 'v', ...(row.k === 'm' ? ['c'] : [])].includes(key)
		) ||
		typeof row.i !== 'string' ||
		!uuid.test(row.i) ||
		!Number.isSafeInteger(row.v) ||
		(row.k === 'm' && (!Number.isSafeInteger(row.c) || Number(row.c) < 0 || Number(row.c) > 8))
	)
		throw new TttError('input');
	return row.k === 'm'
		? { k: 'm', i: normalize_tod_id(row.i), v: Number(row.v), c: Number(row.c) }
		: { k: row.k, i: normalize_tod_id(row.i), v: Number(row.v) };
}

export function apply_ttt(
	game: TttGame | null,
	players: readonly [string, string],
	actor: string,
	action: TttAction,
	now: number
): TttGame {
	const user = normalize_tod_id(actor);
	const player = players[0] === user ? 0 : players[1] === user ? 1 : null;
	if (player === null) throw new TttError('denied');
	if (!game) {
		if (action.k !== 's') throw new TttError('phase');
		return {
			i: crypto.randomUUID(),
			p: players,
			v: 1,
			s: 'i',
			b: Array(9).fill(0),
			x: player,
			t: player,
			w: null,
			d: now
		};
	}
	if (game.p[0] !== players[0] || game.p[1] !== players[1]) throw new TttError('denied');
	if (action.k === 's' || action.i !== game.i || action.v !== game.v) throw new TttError('stale');
	if (game.s === 'i') {
		if (action.k !== 'j' || player === game.x) throw new TttError('phase');
		return { ...game, s: 'p', v: game.v + 1, d: now };
	}
	if (game.s === 'f') {
		if (action.k !== 'r') throw new TttError('phase');
		return {
			i: crypto.randomUUID(),
			p: players,
			v: 1,
			s: 'i',
			b: Array(9).fill(0),
			x: player,
			t: player,
			w: null,
			d: now
		};
	}
	if (action.k !== 'm' || player !== game.t) throw new TttError('phase');
	if (game.b[action.c] !== 0) throw new TttError('phase');
	const board = [...game.b] as TttCell[];
	board[action.c] = player === game.x ? 1 : 2;
	const winner = wins.some((line) => line.every((cell) => board[cell] === board[action.c]))
		? player
		: board.every((cell) => cell !== 0)
			? 2
			: null;
	return {
		...game,
		v: game.v + 1,
		b: board,
		t: player === 0 ? 1 : 0,
		s: winner === null ? 'p' : 'f',
		w: winner,
		d: now
	};
}

export function ttt_http(status: number, body: TttReply): Response {
	return Response.json(body, { status, headers: { 'cache-control': 'private, no-store' } });
}
