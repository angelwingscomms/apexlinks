export const tod_lives = 9;
export const tod_rounds = 9;
export const tod_turns = 18;
export const tod_forfeit = 19;
export const tod_dodges = 3;
export const tod_open_ms = 90_000;
// the ring shows 90s; the server still takes an answer this long after, for the network
export const tod_grace_ms = 5_000;
export const tod_step_ms = 86_400_000;
export const answer_max = 1800;
export const custom_max = 200;
export const tod_custom_after = 3;
export const nerve_window = 50;
export const nerve_min = 10;

export const tod_rules = [
	'9 lives. 9 rounds. hotter every round.',
	'they pick 🔵 or 🔴 for you. you pick truth or dare.',
	'open it: 90 seconds. no edits.',
	'skip any card, you lose a life.'
] as const;

export type TodPlayer = 0 | 1;
export type TodKind = 't' | 'd';
export type TodColor = 'b' | 'r';
export type TodRule = 'e' | 'w' | 'u' | 'q';
export type TodReaction = 1 | 2 | 3;
export type TodEmoji = 1 | 2 | 3;
export type TodStep = 'c' | 'h' | 'r' | 'k' | 'a';

export const rule_label: Record<TodRule, string> = {
	e: 'no letter e',
	w: '5 words max',
	u: 'all caps',
	q: 'end with a question mark'
};
export const color_dot: Record<TodColor, string> = { b: '🔵', r: '🔴' };
export const color_label: Record<TodColor, string> = { b: 'real', r: 'spicy' };
export const emoji_label: Record<TodEmoji, string> = { 1: '😂', 2: '🔥', 3: '😳' };

export type TodCard = Readonly<{
	i: string; // card id: level, color, kind, number, e.g. 7rd12
	l: number; // level 1-9, the round it is played in
	c: TodColor; // blue real or red spicy
	k: TodKind; // truth or dare
	y: 'a' | 'c'; // answer now, or a rule on this answer and the next
	x: string; // card text
	r?: TodRule; // rule a constraint card sets
}>;

export type TodTurn = Readonly<{
	n: number; // turn number, tod_forfeit for the forfeit
	p: TodPlayer; // who answered
	c: TodColor; // color the other player picked
	q: TodCard | null; // the card, null when it was never opened
	k: 'a' | 's' | 't' | 'x'; // answered, skipped, out of time, expired unopened
	x: string; // answer, empty unless answered
	d: number; // ms from opening to sending, tod_open_ms unless answered
	z: number; // rewrites counted while typing
	b: 0 | 1; // the answer broke a rule and cost a life
	r: 0 | TodReaction; // the other player's reaction: pending, ok, why, dodge
	w: string | null; // answer to why, empty when passed, null until then
	m: string | null; // image key sent with the answer
	u: 0 | 1; // the other player wrote this card
	e?: TodEmoji; // reaction emoji, only with r 1
}>;

type TodBase = Readonly<{
	i: string; // game id
	p: readonly [string, string]; // user ids in sorted order
	v: number; // revision
}>;

export type TodInvitation = TodBase &
	Readonly<{
		s: 'i'; // waiting for the other player
		a: TodPlayer; // who dared
	}>;

export type TodClosed = TodBase &
	Readonly<{
		s: 'x'; // invitation closed
		r: 'd' | 'w'; // declined or withdrawn
	}>;

export type TodPlay = TodBase &
	Readonly<{
		s: 'p' | 'o' | 'f'; // playing, forfeit owed, finished
		f: TodPlayer; // first player, the one who dared
		n: number; // current turn 1-18, 19 after the last turn and for the forfeit
		t: TodPlayer; // who answers the current turn
		l: readonly [number, number]; // lives
		y: readonly [number, number]; // dodges left
		m: readonly [number, number]; // ms spent answering, lower wins a tie
		u: readonly [TodRule | null, TodRule | null]; // rule each player's next answer must keep
		g: readonly [string, string]; // each player's turns: b or r answered, k not answered
		h: readonly [TodTurn | null, TodTurn | null]; // each player's latest turn
		c: TodColor | null; // color picked for the current card, null while it is picked
		q: TodCard | null; // the current card once opened
		o: number; // when the current card opened, 0 while sealed
		e: number; // when the current step runs out
		w: TodPlayer | null; // winner
		r: 'z' | 'n' | 'e' | null; // how it ended: zero lives, nine rounds, ended early
		x: string | null; // card the other player wrote for the current turn
	}>;

export type TodGame = TodInvitation | TodClosed | TodPlay;

export type TodBook = Readonly<{
	n: number; // games decided between the pair
	w: readonly [number, number]; // wins by player
}>;

export type TodStreak = Readonly<{
	n: number; // days in a row both played
	d: number; // last counted day
	a: readonly [number, number]; // each player's last day with a move
	f: number; // day a freeze covered, -1 never
}>;

export type TodNerve = Readonly<{
	w: string; // last blue cards, oldest first: a answered, s skipped
	n: number; // cards answered, all time
}>;

export type TodNerveDelta = Readonly<{
	a: number; // cards answered
	w: string; // blue outcomes to append, in order
}>;

export type TodEffect = Readonly<
	| { k: 't'; t: TodTurn } // a turn resolved
	| { k: 'y' | 'o'; p: TodPlayer; n: number } // p asked why, or called dodge, on turn n
	| { k: 'h'; p: TodPlayer; n: number; x: string } // p answered why on turn n, empty when passed
	| { k: 'f' } // the winner was decided or the game ended
	| { k: 'n'; p: TodPlayer; c: TodColor } // p ended the game on their own sealed or open card
	| { k: 'e'; p: TodPlayer; n: number; e: TodEmoji } // p reacted with an emoji on turn n
>;

export type TodCommand = Readonly<
	{
		i: string; // expected game id
		v: number; // expected revision
		u: string; // authenticated actor id
	} & (
		| { k: 'j'; c: TodColor } // accept and color their first card
		| { k: 'd' | 'w' | 'e' | 's' } // decline, withdraw, end, skip
		| { k: 'c'; c: TodColor; x: string | null } // color their card, x when they wrote it
		| { k: 'k'; q: TodCard } // card the server drew for the chosen kind
		| { k: 'a'; x: string; z: number; m: string | null } // answer the open card, text and/or image
		| { k: 'r'; r: TodReaction; e?: TodEmoji } // ok, why, dodge; e: reaction emoji, only with r 1
		| { k: 'h'; x: string } // answer why, empty to pass
	)
>;

export type TodAction = Readonly<
	{
		j: string; // request id
		v: number; // expected revision, 0 before the first invitation
	} & (
		| { k: 'i'; i: string | null; a: true } // dare them, or a rematch
		| { k: 'j'; i: string; a: true; c: TodColor } // take the dare, color their first card
		| { k: 'd' | 'w' | 'e' | 's'; i: string } // decline, withdraw, end, skip
		| { k: 'c'; i: string; c: TodColor; x?: string } // color their card, x to write it yourself
		| { k: 'o'; i: string | null; o: boolean } // take custom cards from this player or not
		| { k: 'k'; i: string; d: TodKind } // truth or dare, opens the card
		| { k: 'a'; i: string; x: string; z: number; m: string | null } // answer the open card, text and/or image
		| { k: 'r'; i: string; r: TodReaction; e?: TodEmoji } // ok, why, dodge; e: reaction emoji, only with r 1
		| { k: 'h'; i: string; x: string } // answer why, empty to pass
	)
>;

export type TodErrorCode =
	'id' | 'pair' | 'adult' | 'denied' | 'stale' | 'phase' | 'text' | 'card' | 'input';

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
	g: TodGame | null; // current pair game
	r: TodAcknowledgement | null; // committed outcome, also on a retry
	e: TodFault | null; // failure code
	s?: number; // server time, for the countdown
	b?: TodBook | null; // games and wins between the pair
	k?: TodStreak | null; // pair streak
	n?: readonly [TodNerve | null, TodNerve | null]; // nerve by player
	x?: readonly [boolean, boolean]; // each player takes custom cards from the other
}>;

export type TodFailure = Readonly<{
	s: number; // http status
	e: TodFault; // failure code
}>;

export const tod_headers = { 'cache-control': 'private, no-store' };
const tod_uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const day_ms = 86_400_000;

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

export const other = (p: TodPlayer): TodPlayer => (p === 0 ? 1 : 0);
export const tod_round = (n: number): number => Math.min(tod_rounds, Math.ceil(n / 2));
export const tod_heat = (l: number): string => (l <= 3 ? 'warm' : l <= 6 ? 'close' : 'deep');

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

export function normalize_custom(text: unknown): string {
	require_tod(typeof text === 'string', 'text');
	require_tod(text.trim().length >= 4 && text.trim().length <= custom_max, 'text');
	return text.trim();
}

export function normalize_tod_answer(text: unknown): string {
	require_tod(typeof text === 'string', 'text');
	require_tod(text.trim().length > 0 && text.trim().length <= answer_max, 'text');
	return text.trim();
}

const action_keys: Record<string, readonly string[]> = {
	i: ['a'],
	j: ['a', 'c'],
	d: [],
	w: [],
	e: [],
	s: [],
	c: ['c', 'x'],
	o: ['o'],
	k: ['d'],
	a: ['x', 'z', 'm'],
	r: ['r', 'e'],
	h: ['x']
};

export function parse_tod_action(value: unknown): TodAction {
	require_tod(is_obj(value), 'input');
	const k = value.k as string;
	require_tod(typeof k === 'string' && k in action_keys, 'input');
	require_tod(
		Object.keys(value).every((key) => ['k', 'j', 'i', 'v', ...action_keys[k]].includes(key)),
		'input'
	);
	require_tod(is_int(value.v), 'input');
	const base = { j: normalize_tod_id(value.j), v: value.v };
	if (k === 'i') {
		require_tod(value.a === true, 'adult');
		require_tod(value.i !== null || value.v === 0, 'input');
		return { ...base, k, i: value.i === null ? null : normalize_tod_id(value.i), a: true };
	}
	if (k === 'o') {
		require_tod(typeof value.o === 'boolean', 'input');
		return { ...base, k, i: value.i === null ? null : normalize_tod_id(value.i), o: value.o };
	}
	const i = normalize_tod_id(value.i);
	if (k === 'j') {
		require_tod(value.a === true, 'adult');
		require_tod(is_color(value.c), 'input');
		return { ...base, k, i, a: true, c: value.c };
	}
	if (k === 'c') {
		require_tod(is_color(value.c), 'input');
		return {
			...base,
			k,
			i,
			c: value.c,
			...(value.x === undefined ? {} : { x: normalize_custom(value.x) })
		};
	}
	if (k === 'k') {
		require_tod(value.d === 't' || value.d === 'd', 'input');
		return { ...base, k, i, d: value.d };
	}
	if (k === 'a') {
		require_tod(is_int(value.z, 0, 99), 'input');
		const m = value.m ?? null;
		require_tod(m === null || is_image_key(m), 'input');
		require_tod(typeof value.x === 'string', 'input');
		return {
			...base,
			k,
			i,
			x: m && !value.x.trim() ? '' : normalize_tod_answer(value.x),
			z: value.z,
			m
		};
	}
	if (k === 'r') {
		require_tod(value.r === 1 || value.r === 2 || value.r === 3, 'input');
		if (value.e === undefined) return { ...base, k, i, r: value.r };
		require_tod(is_emoji(value.e) && value.r === 1, 'input');
		return { ...base, k, i, r: value.r, e: value.e };
	}
	if (k === 'h') {
		require_tod(typeof value.x === 'string', 'input');
		return { ...base, k, i, x: value.x.trim() ? normalize_tod_answer(value.x) : '' };
	}
	return { ...base, k: k as 'd' | 'w' | 'e' | 's', i };
}

function is_obj(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === 'object' && !Array.isArray(value);
}

function is_int(value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): value is number {
	return Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max;
}

function is_id(value: unknown): value is string {
	return typeof value === 'string' && tod_uuid.test(value) && value === value.toLowerCase();
}

function is_color(value: unknown): value is TodColor {
	return value === 'b' || value === 'r';
}

function is_emoji(value: unknown): value is TodEmoji {
	return value === 1 || value === 2 || value === 3;
}

function is_rule(value: unknown): value is TodRule {
	return value === 'e' || value === 'w' || value === 'u' || value === 'q';
}

function is_two(value: unknown, test: (item: unknown) => boolean): boolean {
	return Array.isArray(value) && value.length === 2 && value.every(test);
}

export function is_image_key(value: unknown): value is string {
	return (
		typeof value === 'string' &&
		/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|gif|avif|heic)$/.test(value)
	);
}

function is_text(value: unknown): value is string {
	return typeof value === 'string' && value.length <= answer_max;
}

export function is_tod_card(value: unknown): value is TodCard {
	return (
		is_obj(value) &&
		typeof value.i === 'string' &&
		/^[1-9][br][td]\d{2}$/.test(value.i) &&
		value.i.slice(0, 3) === `${value.l}${value.c}${value.k}` &&
		is_int(value.l, 1, tod_rounds) &&
		is_color(value.c) &&
		(value.k === 't' || value.k === 'd') &&
		(value.y === 'a'
			? value.r === undefined
			: value.y === 'c' && value.k === 'd' && is_rule(value.r)) &&
		typeof value.x === 'string' &&
		value.x.length > 0 &&
		value.x.length <= 200
	);
}

function is_tod_turn(value: unknown): value is TodTurn {
	return (
		is_obj(value) &&
		is_int(value.n, 1, tod_forfeit) &&
		(value.p === 0 || value.p === 1) &&
		is_color(value.c) &&
		(value.q === null || is_tod_card(value.q)) &&
		(value.k === 'a' || value.k === 's' || value.k === 't' || value.k === 'x') &&
		is_text(value.x) &&
		(value.m === null || is_image_key(value.m)) &&
		(value.u === 0 || value.u === 1) &&
		(value.k === 'a') === (value.x.length > 0 || value.m !== null) &&
		is_int(value.d, 0, tod_open_ms) &&
		is_int(value.z, 0, 99) &&
		(value.b === 0 || value.b === 1) &&
		is_int(value.r, 0, 3) &&
		(value.e === undefined || (is_emoji(value.e) && value.r === 1)) &&
		(value.w === null || is_text(value.w))
	);
}

export function is_tod_game(value: unknown): value is TodGame {
	if (
		!is_obj(value) ||
		!is_id(value.i) ||
		!is_int(value.v) ||
		!is_two(value.p, is_id) ||
		(value.p as string[])[0] >= (value.p as string[])[1]
	)
		return false;
	if (value.s === 'i') return value.a === 0 || value.a === 1;
	if (value.s === 'x') return value.r === 'd' || value.r === 'w';
	if (value.s !== 'p' && value.s !== 'o' && value.s !== 'f') return false;
	return (
		(value.f === 0 || value.f === 1) &&
		is_int(value.n, 1, tod_forfeit) &&
		(value.t === 0 || value.t === 1) &&
		is_two(value.l, (item) => is_int(item, 0, tod_lives)) &&
		is_two(value.y, (item) => is_int(item, 0, tod_dodges)) &&
		is_two(value.m, (item) => is_int(item)) &&
		is_two(value.u, (item) => item === null || is_rule(item)) &&
		is_two(value.g, (item) => typeof item === 'string' && /^[brk]{0,9}$/.test(item)) &&
		is_two(value.h, (item) => item === null || is_tod_turn(item)) &&
		(value.c === null || is_color(value.c)) &&
		(value.q === null || is_tod_card(value.q)) &&
		is_int(value.o) &&
		is_int(value.e) &&
		(value.w === null || value.w === 0 || value.w === 1) &&
		(value.r === null || value.r === 'z' || value.r === 'n' || value.r === 'e') &&
		(value.x === null ||
			(typeof value.x === 'string' && value.x.length > 0 && value.x.length <= custom_max)) &&
		(value.s === 'p'
			? value.r === null && value.w === null
			: value.s === 'o'
				? value.r !== null && value.w !== null
				: value.r !== null)
	);
}

function is_book(value: unknown): value is TodBook {
	return is_obj(value) && is_int(value.n) && is_two(value.w, (item) => is_int(item));
}

function is_streak(value: unknown): value is TodStreak {
	return (
		is_obj(value) &&
		is_int(value.n) &&
		is_int(value.d, -1) &&
		is_two(value.a, (item) => is_int(item, -1)) &&
		is_int(value.f, -1)
	);
}

export function is_tod_reply(value: unknown): value is TodReply {
	return (
		is_obj(value) &&
		(value.g === null || is_tod_game(value.g)) &&
		(value.r === null || value.g !== null) &&
		(value.r === null || (is_obj(value.r) && is_id(value.r.i) && is_int(value.r.v))) &&
		(value.e === null ||
			(typeof value.e === 'string' &&
				['a', 'b', 'c', 'd', 'e', 'l', 'm', 'n', 'p', 's', 'u'].includes(value.e))) &&
		(value.e === null || value.r === null) &&
		(value.s === undefined || is_int(value.s)) &&
		(value.b === undefined || value.b === null || is_book(value.b)) &&
		(value.k === undefined || value.k === null || is_streak(value.k)) &&
		(value.n === undefined || is_two(value.n, (item) => item === null || is_nerve(item))) &&
		(value.x === undefined || is_two(value.x, (item) => typeof item === 'boolean'))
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

export function keeps_rule(rule: TodRule, text: string): boolean {
	if (rule === 'e') return !/e/i.test(text);
	if (rule === 'w') return text.trim().split(/\s+/).length <= 5;
	if (rule === 'u') return text === text.toUpperCase();
	return text.trim().endsWith('?');
}

export function tod_step(game: TodGame): TodStep | null {
	if (game.s === 'o') return game.c === null ? 'c' : game.q ? 'a' : 'k';
	if (game.s !== 'p') return null;
	if (game.n <= tod_turns && game.c === null) return 'c';
	const mine = game.h[game.t];
	if (mine && mine.r === 2 && mine.w === null) return 'h';
	const theirs = game.h[other(game.t)];
	if (theirs && theirs.r === 0) return 'r';
	if (game.n > tod_turns) return null;
	return game.q ? 'a' : 'k';
}

export function tod_actor(game: TodGame): TodPlayer | null {
	const step = tod_step(game);
	if (!step || !('t' in game)) return null;
	return step === 'c' ? other(game.t) : game.t;
}

export function tod_due(game: TodGame): number | null {
	const step = tod_step(game);
	if (!step || !('e' in game)) return null;
	return step === 'a' ? game.o + tod_open_ms + tod_grace_ms : game.e;
}

export function invite_tod(id: string, inviter: string, peer: string): TodInvitation {
	require_tod(typeof id === 'string' && id.trim().length > 0, 'id');
	const players = tod_pair(inviter, peer);
	return { i: id, p: players, v: 0, s: 'i', a: players[0] === inviter ? 0 : 1 };
}

type Draft = { -readonly [K in keyof TodPlay]: TodPlay[K] };
type Outcome = { g: TodGame; x: TodEffect[] };

function pair_set<T>(pair: readonly [T, T], p: TodPlayer, value: T): readonly [T, T] {
	return p === 0 ? [value, pair[1]] : [pair[0], value];
}

function lose_life(g: Draft, p: TodPlayer): void {
	g.l = pair_set(g.l, p, Math.max(0, g.l[p] - 1));
}

function resolve_turn(
	g: Draft,
	k: TodTurn['k'],
	at: number,
	x = '',
	z = 0,
	m: string | null = null
): TodEffect {
	const p = g.t;
	const c = g.c ?? 'b';
	const q = g.q;
	const answered = k === 'a';
	const playing = g.s === 'p';
	const custom = g.x !== null;
	const rules = [g.u[p], q?.y === 'c' ? (q.r ?? null) : null].filter(
		(rule): rule is TodRule => rule !== null
	);
	const b: 0 | 1 = answered && rules.some((rule) => !keeps_rule(rule, x)) ? 1 : 0;
	const d = answered ? Math.min(Math.max(at - g.o, 0), tod_open_ms) : tod_open_ms;
	if (playing) {
		if (b) lose_life(g, p);
		if (!answered && !custom) lose_life(g, p);
		g.m = pair_set(g.m, p, g.m[p] + d);
		g.g = pair_set(g.g, p, g.g[p] + (answered ? c : 'k'));
	}
	g.u = pair_set(g.u, p, answered && q?.y === 'c' ? (q.r ?? null) : null);
	const turn: TodTurn = {
		n: g.n,
		p,
		c,
		q: k === 'x' ? null : q,
		k,
		x: answered ? x : '',
		d,
		z: answered ? z : 0,
		b,
		r: answered && playing ? 0 : 1,
		w: null,
		m: answered ? m : null,
		u: custom ? 1 : 0
	};
	g.h = pair_set(g.h, p, turn);
	if (playing) {
		g.n += 1;
		g.t = other(p);
	}
	g.c = null;
	g.x = null;
	g.q = null;
	g.o = 0;
	g.e = at + tod_step_ms;
	return { k: 't', t: turn };
}

function finish(g: Draft, x: TodEffect[], w: TodPlayer | null, r: 'z' | 'n', at: number): void {
	g.w = w;
	g.r = r;
	x.push({ k: 'f' });
	if (w === null) {
		g.s = 'f';
		return;
	}
	g.s = 'o';
	g.n = tod_forfeit;
	g.t = other(w);
	g.c = null;
	g.x = null;
	g.q = null;
	g.o = 0;
	g.e = at + tod_step_ms;
}

function settle(g: Draft, x: TodEffect[], at: number): void {
	if (g.s === 'o') {
		if (x.some((effect) => effect.k === 't')) g.s = 'f';
		return;
	}
	if (g.s !== 'p') return;
	if (g.l[0] === 0 || g.l[1] === 0) return finish(g, x, g.l[0] === 0 ? 1 : 0, 'z', at);
	if (g.n > tod_turns && tod_step(g) === null) {
		const w =
			g.l[0] !== g.l[1]
				? g.l[0] > g.l[1]
					? 0
					: 1
				: g.m[0] !== g.m[1]
					? g.m[0] < g.m[1]
						? 0
						: 1
					: null;
		finish(g, x, w, 'n', at);
	}
}

function start_tod(game: TodInvitation, color: TodColor, at: number): TodPlay {
	return {
		i: game.i,
		p: game.p,
		v: game.v + 1,
		s: 'p',
		f: game.a,
		n: 1,
		t: game.a,
		l: [tod_lives, tod_lives],
		y: [tod_dodges, tod_dodges],
		m: [0, 0],
		u: [null, null],
		g: ['', ''],
		h: [null, null],
		c: color,
		q: null,
		o: 0,
		e: at + tod_step_ms,
		w: null,
		r: null,
		x: null
	};
}

export function apply_tod(game: TodGame, command: TodCommand, now: number): Outcome {
	require_tod(game.p.includes(command.u), 'denied');
	require_tod(command.i === game.i && command.v === game.v, 'stale');
	const actor: TodPlayer = game.p[0] === command.u ? 0 : 1;
	const base = { i: game.i, p: game.p, v: game.v + 1 };
	if (game.s === 'i') {
		if (command.k === 'j') {
			require_tod(actor !== game.a, 'denied');
			return { g: start_tod(game, command.c, now), x: [] };
		}
		if (command.k === 'd' || command.k === 'w') {
			require_tod(command.k === 'd' ? actor !== game.a : actor === game.a, 'denied');
			return { g: { ...base, s: 'x', r: command.k }, x: [] };
		}
		throw new TodError('phase');
	}
	require_tod(game.s === 'p' || game.s === 'o', 'phase');
	const g: Draft = { ...game, v: base.v };
	const x: TodEffect[] = [];
	if (command.k === 'e') {
		require_tod(game.s === 'p', 'phase');
		const step = tod_step(game);
		g.s = 'f';
		g.r = 'e';
		// ending the game on your own card would otherwise be a skip that costs nothing
		const fled =
			actor === game.t && (step === 'k' || step === 'a') && game.c !== null && game.x === null;
		return { g, x: [{ k: 'f' }, ...(fled ? [{ k: 'n' as const, p: actor, c: game.c! }] : [])] };
	}
	require_tod(actor === tod_actor(game), 'denied');
	const step = tod_step(game);
	switch (command.k) {
		case 'c':
			require_tod(step === 'c' && (command.x === null || game.s === 'p'), 'phase');
			g.c = command.c;
			g.x = command.x;
			g.e = now + tod_step_ms;
			break;
		case 'h': {
			require_tod(step === 'h', 'phase');
			const turn = game.h[actor]!;
			g.h = pair_set(g.h, actor, { ...turn, w: command.x });
			x.push({ k: 'h', p: actor, n: turn.n, x: command.x });
			break;
		}
		case 'r': {
			require_tod(step === 'r', 'phase');
			const them = other(actor);
			const turn = game.h[them]!;
			if (command.r === 2) require_tod(turn.q?.k === 't' && game.n <= tod_turns, 'phase');
			if (command.r === 3) require_tod(game.y[actor] > 0, 'phase');
			g.h = pair_set(g.h, them, {
				...turn,
				r: command.r,
				...(command.e === undefined ? {} : { e: command.e })
			});
			if (command.r === 3) {
				g.y = pair_set(g.y, actor, game.y[actor] - 1);
				lose_life(g, them);
			}
			if (command.r !== 1) x.push({ k: command.r === 2 ? 'y' : 'o', p: actor, n: turn.n });
			if (command.e !== undefined) x.push({ k: 'e', p: actor, n: turn.n, e: command.e });
			break;
		}
		case 'k':
			require_tod(step === 'k', 'phase');
			require_tod(
				is_tod_card(command.q) &&
					command.q.l === tod_round(game.n) &&
					command.q.c === game.c &&
					command.q.i.endsWith('99') === (game.x !== null) &&
					(game.x === null || (command.q.x === game.x && command.q.y === 'a')) &&
					(game.s === 'p' || (command.q.k === 'd' && command.q.y === 'a')),
				'card'
			);
			g.q = command.q;
			g.o = now;
			break;
		case 'a':
			require_tod(step === 'a' && now <= game.o + tod_open_ms + tod_grace_ms, 'phase');
			require_tod(
				command.m === null || (game.x === null && command.m.startsWith(`${command.u}/`)),
				'input'
			);
			x.push(
				resolve_turn(
					g,
					'a',
					now,
					command.m && !command.x.trim() ? '' : normalize_tod_answer(command.x),
					command.z,
					command.m
				)
			);
			break;
		case 's':
			require_tod(step === 'k' || step === 'a', 'phase');
			x.push(resolve_turn(g, 's', now));
			break;
		default:
			throw new TodError('phase');
	}
	settle(g, x, now);
	return { g, x };
}

export function tick_tod(game: TodGame, now: number): Outcome | null {
	if (game.s !== 'p' && game.s !== 'o') return null;
	const g: Draft = { ...game };
	const x: TodEffect[] = [];
	for (let guard = 0; guard < 12; guard++) {
		const due = tod_due(g);
		if (due === null || now < due) break;
		const step = tod_step(g);
		if (step === 'a') x.push(resolve_turn(g, 't', due));
		else if (step === 'c') {
			g.c = 'b';
			g.e = due + tod_step_ms;
		} else if (step === 'h') {
			const turn = g.h[g.t]!;
			g.h = pair_set(g.h, g.t, { ...turn, w: '' });
		} else if (step === 'r') {
			const them = other(g.t);
			g.h = pair_set(g.h, them, { ...g.h[them]!, r: 1 });
		} else if (step === 'k') {
			x.push(resolve_turn(g, 'x', due));
			// the idle player also owes the next color; 🔵 keeps the game moving
			if (g.s === 'p' && tod_step(g) === 'c') g.c = 'b';
		}
		settle(g, x, due);
	}
	if (x.length === 0 && JSON.stringify(g) === JSON.stringify(game)) return null;
	return { g: { ...g, v: game.v + 1 }, x };
}

export function bump_streak(k: TodStreak | null, p: TodPlayer, now: number): TodStreak {
	const day = Math.floor(now / day_ms);
	const s = k ?? { n: 0, d: -1, a: [-1, -1], f: -1 };
	const a = pair_set(s.a, p, day);
	if (a[0] !== day || a[1] !== day || s.d === day) return { ...s, a };
	if (s.d === day - 1) return { n: s.n + 1, d: day, a, f: s.f };
	if (s.d === day - 2 && s.n > 0 && day - 1 - s.f >= 7)
		return { n: s.n + 1, d: day, a, f: day - 1 };
	return { n: 1, d: day, a, f: s.f };
}

export function streak_days(k: TodStreak | null | undefined, now: number): number {
	if (!k) return 0;
	const day = Math.floor(now / day_ms);
	if (k.d >= day - 1) return k.n;
	return k.d === day - 2 && day - 1 - k.f >= 7 ? k.n : 0;
}

export function tod_result_line(
	game: TodPlay,
	me: TodPlayer,
	link: string,
	nerve?: TodNerve | null
): string {
	const dots = [...game.g[me]].map((c) => (c === 'k' ? '⚫' : color_dot[c as TodColor])).join('');
	const round = Math.max(game.g[0].length, game.g[1].length);
	const pct = nerve_pct(nerve);
	return `tod ${game.l[me]}–${game.l[other(me)]} · round ${round} · ${dots}${pct === null ? '' : ` · nerve ${pct}%`} · ${link}`;
}

export function nerve_pct(nerve: TodNerve | null | undefined): number | null {
	if (!nerve || nerve.w.length < nerve_min) return null;
	return Math.round((100 * [...nerve.w].filter((c) => c === 'a').length) / nerve.w.length);
}

export function nerve_line(nerve: TodNerve | null | undefined): string {
	const pct = nerve_pct(nerve);
	return `nerve ${pct === null ? 'new' : `${pct}%`} · ${nerve?.n ?? 0} cards`;
}

export function is_nerve(value: unknown): value is TodNerve {
	return (
		is_obj(value) &&
		typeof value.w === 'string' &&
		new RegExp(`^[as]{0,${nerve_window}}$`).test(value.w) &&
		is_int(value.n)
	);
}

// red skips and cards the other player wrote never touch the percentage: nobody's public
// number should drop for saying no to sexual cards or to a stranger's own words
export function nerve_delta(effects: readonly TodEffect[], p: TodPlayer): TodNerveDelta | null {
	let a = 0;
	let w = '';
	for (const effect of effects) {
		if (effect.k === 't' && effect.t.p === p) {
			if (effect.t.k === 'a') a += 1;
			if (effect.t.c === 'b' && !effect.t.u) w += effect.t.k === 'a' ? 'a' : 's';
		}
		if (effect.k === 'n' && effect.p === p && effect.c === 'b') w += 's';
	}
	return a || w ? { a, w } : null;
}

export function bump_nerve(nerve: TodNerve | null, delta: TodNerveDelta): TodNerve {
	return { w: ((nerve?.w ?? '') + delta.w).slice(-nerve_window), n: (nerve?.n ?? 0) + delta.a };
}
