import { normalize_tod_answer, normalize_tod_id, type TodColor } from './tod.ts';

export const seat_min = 3;
export const seat_open_ms = 90_000;
export const seat_grace_ms = 5_000;
export const seat_pick_ms = 120_000;
export const seat_idle_ms = 7_200_000;

export type SeatKind = 't' | 'd' | 'p'; // truth, dare, paranoia

export type SeatCard = Readonly<{
	i: string; // card id: level, color, kind, number, e.g. 2bp07
	l: number; // level 1-3
	c: TodColor; // blue real or red spicy
	k: SeatKind; // truth, dare or paranoia
	x: string; // card text
}>;

export type SeatTurn = Readonly<{
	t: string; // holder, the circle member in the seat
	f: string; // dealer, the circle member who dealt
	c: TodColor; // color dealt
	n: number; // seat number this session
	k: SeatKind | null; // kind taken, null while choosing
	q: SeatCard | null; // card, null until drawn; hidden from others while paranoia is open
	o: number; // dealt at
	a: number; // opened at, 0 while choosing
}>;

export type SeatRecord = Readonly<{
	z: 1; // schema version
	v: number; // revision
	c: Readonly<Record<string, readonly [number, 0 | 1]>>; // circle: joined at, 1 when 18+
	u: number; // last activity
	n: number; // seats taken this session
	s: SeatTurn | null; // current seat
	l: string | null; // last holder
}>;

export type SeatAction = Readonly<
	{
		v: number; // expected revision
	} & (
		| { k: 'j'; a: boolean } // join the circle; a: 18+ ticked
		| { k: 'l' } // leave the circle
		| { k: 'd'; c: TodColor } // deal a card of this color
		| { k: 'k'; o: SeatKind } // take truth, dare or paranoia
		| { k: 'a'; x: string } // answer the open card
		| { k: 'n'; m: string } // name a circle member for paranoia
		| { k: 's' } // pass, costs face
	)
>;

export type SeatEffect = Readonly<
	| { k: 'c' } // circle changed
	| { k: 'd' | 'k' | 's' | 'o' | 'x'; s: SeatTurn } // dealt, kind taken, passed, open card ran out, choosing ran out
	| { k: 'a'; s: SeatTurn; x: string } // answered
	| { k: 'n'; s: SeatTurn; m: string; f: 'h' | 't' } // named a member, coin flip heads or tails
>;

export type SeatView = Readonly<{
	v: number; // revision
	c: readonly (readonly [string, 0 | 1])[]; // circle, oldest first: uid, 1 when 18+
	n: number; // seats taken this session
	s: SeatTurn | null; // current seat, q hidden from everyone but the holder while paranoia is open
	e: number; // server time
}>;

export type SeatContext = Readonly<{
	m: readonly string[]; // room member uids
	h: boolean; // the room owner switched spicy on
	draw: (l: number, c: TodColor, k: SeatKind) => SeatCard; // card for a level, color and kind
	pick: (uids: readonly string[]) => string; // one of them
	flip: () => 'h' | 't'; // coin flip
}>;

export type SeatOutcome = Readonly<{
	r: SeatRecord; // record after the move or tick
	x: readonly SeatEffect[]; // effects to show
}>;

export type SeatErrorCode =
	'input' | 'member' | 'adult' | 'denied' | 'stale' | 'phase' | 'few' | 'text';

export class SeatError extends Error {
	readonly k: SeatErrorCode; // failure code

	constructor(code: SeatErrorCode) {
		super(`seat_${code}`);
		this.name = 'SeatError';
		this.k = code;
	}
}

const action_keys: Record<SeatAction['k'], readonly string[]> = {
	j: ['a'],
	l: [],
	d: ['c'],
	k: ['o'],
	a: ['x'],
	n: ['m'],
	s: []
};

function require_seat(value: unknown, code: SeatErrorCode): asserts value {
	if (!value) throw new SeatError(code);
}

function is_obj(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === 'object' && !Array.isArray(value);
}

function is_int(value: unknown, min = 0): value is number {
	return Number.isSafeInteger(value) && (value as number) >= min;
}

function is_id(value: unknown): value is string {
	try {
		return normalize_tod_id(value) === value;
	} catch {
		return false;
	}
}

function is_color(value: unknown): value is TodColor {
	return value === 'b' || value === 'r';
}

function is_action_kind(value: unknown): value is SeatAction['k'] {
	return typeof value === 'string' && Object.hasOwn(action_keys, value);
}

function is_kind(value: unknown): value is SeatKind {
	return value === 't' || value === 'd' || value === 'p';
}

function seat_text(value: unknown): string {
	try {
		return normalize_tod_answer(value);
	} catch {
		throw new SeatError('text');
	}
}

function seat_id(value: unknown): string {
	try {
		return normalize_tod_id(value);
	} catch {
		throw new SeatError('input');
	}
}

export function seat_level(n: number): 1 | 2 | 3 {
	return n <= 3 ? 1 : n <= 8 ? 2 : 3;
}

export function parse_seat_action(value: unknown): SeatAction {
	require_seat(is_obj(value), 'input');
	const k = value.k;
	require_seat(is_action_kind(k), 'input');
	require_seat(
		Object.keys(value).every((key) => ['k', 'v', ...action_keys[k]].includes(key)),
		'input'
	);
	require_seat(is_int(value.v), 'input');
	const v = value.v;
	if (k === 'j') {
		require_seat(typeof value.a === 'boolean', 'input');
		return { v, k, a: value.a };
	}
	if (k === 'l' || k === 's') return { v, k };
	if (k === 'd') {
		require_seat(is_color(value.c), 'input');
		return { v, k, c: value.c };
	}
	if (k === 'k') {
		require_seat(is_kind(value.o), 'input');
		return { v, k, o: value.o };
	}
	if (k === 'a') return { v, k, x: seat_text(value.x) };
	return { v, k, m: seat_id(value.m) };
}

function is_seat_card(value: unknown): value is SeatCard {
	return (
		is_obj(value) &&
		typeof value.i === 'string' &&
		/^[1-3][br][tdp]\d{2}$/.test(value.i) &&
		value.i.slice(0, 3) === `${value.l}${value.c}${value.k}` &&
		is_int(value.l, 1) &&
		is_color(value.c) &&
		is_kind(value.k) &&
		typeof value.x === 'string' &&
		value.x.length > 0
	);
}

function is_seat_turn(value: unknown): value is SeatTurn {
	return (
		is_obj(value) &&
		is_id(value.t) &&
		is_id(value.f) &&
		is_color(value.c) &&
		is_int(value.n, 1) &&
		(value.k === null || is_kind(value.k)) &&
		(value.q === null || is_seat_card(value.q)) &&
		is_int(value.o) &&
		is_int(value.a)
	);
}

export function is_seat_record(value: unknown): value is SeatRecord {
	return (
		is_obj(value) &&
		value.z === 1 &&
		is_int(value.v) &&
		is_obj(value.c) &&
		Object.entries(value.c).every(
			([uid, entry]) =>
				is_id(uid) &&
				Array.isArray(entry) &&
				entry.length === 2 &&
				is_int(entry[0]) &&
				(entry[1] === 0 || entry[1] === 1)
		) &&
		is_int(value.u) &&
		is_int(value.n) &&
		(value.s === null || is_seat_turn(value.s)) &&
		(value.l === null || is_id(value.l))
	);
}

export function empty_seat(): SeatRecord {
	return { z: 1, v: 0, c: {}, u: 0, n: 0, s: null, l: null };
}

export function seat_view(record: SeatRecord, viewer: string, now: number): SeatView {
	const s =
		record.s && record.s.k === 'p' && record.s.t !== viewer ? { ...record.s, q: null } : record.s;
	return {
		v: record.v,
		c: Object.entries(record.c)
			.sort(([, a], [, b]) => a[0] - b[0])
			.map(([uid, [, adult]]): readonly [string, 0 | 1] => [uid, adult]),
		n: record.n,
		s,
		e: now
	};
}

function bump(record: SeatRecord, change: Partial<SeatRecord>, now: number): SeatRecord {
	return { ...record, ...change, v: record.v + 1, u: now };
}

function end_seat(
	record: SeatRecord,
	seat: SeatTurn,
	change: Partial<SeatRecord>,
	now: number
): SeatRecord {
	return bump(record, { ...change, s: null, l: seat.t }, now);
}

function without(circle: SeatRecord['c'], uid: string): SeatRecord['c'] {
	return Object.fromEntries(Object.entries(circle).filter(([id]) => id !== uid));
}

export function tick_seat(record: SeatRecord, now: number): SeatOutcome | null {
	const seat = record.s;
	if (seat && seat.a === 0 && now > seat.o + seat_pick_ms) {
		const change = { s: null, c: without(record.c, seat.t) };
		return { r: bump(record, change, record.u), x: [{ k: 'x', s: seat }] };
	}
	if (seat && seat.a > 0 && now > seat.a + seat_open_ms + seat_grace_ms) {
		return { r: end_seat(record, seat, {}, record.u), x: [{ k: 'o', s: seat }] };
	}
	const idle = Object.keys(record.c).length > 0 || record.n > 0 || record.l !== null;
	if (!seat && idle && now - record.u > seat_idle_ms) {
		return { r: bump(record, { c: {}, n: 0, l: null }, record.u), x: [] };
	}
	return null;
}

export function apply_seat(
	record: SeatRecord,
	action: SeatAction,
	actor: string,
	now: number,
	ctx: SeatContext
): SeatOutcome {
	require_seat(ctx.m.includes(actor), 'member');
	if (action.k === 'j') {
		const adult = action.a && ctx.h ? 1 : 0;
		const joined = record.c[actor]?.[0] ?? now;
		return {
			r: bump(record, { c: { ...record.c, [actor]: [joined, adult] } }, now),
			x: [{ k: 'c' }]
		};
	}
	if (action.k === 'l') {
		const change = { c: without(record.c, actor) };
		const seat = record.s?.t === actor ? record.s : null;
		if (!seat) return { r: bump(record, change, now), x: [{ k: 'c' }] };
		return { r: end_seat(record, seat, change, now), x: [{ k: 's', s: seat }] };
	}
	require_seat(action.v === record.v, 'stale');
	if (action.k === 'd') {
		require_seat(record.s === null, 'phase');
		const dealer = record.c[actor];
		require_seat(dealer !== undefined, 'denied');
		require_seat(action.c === 'b' || (ctx.h && dealer[1] === 1), 'denied');
		const pool = Object.keys(record.c).filter(
			(uid) => ctx.m.includes(uid) && (action.c === 'b' || record.c[uid][1] === 1)
		);
		require_seat(pool.length >= seat_min, 'few');
		const others = pool.filter((uid) => uid !== actor);
		const fresh = others.filter((uid) => uid !== record.l);
		const seat: SeatTurn = {
			t: ctx.pick(fresh.length > 0 ? fresh : others),
			f: actor,
			c: action.c,
			n: record.n + 1,
			k: null,
			q: null,
			o: now,
			a: 0
		};
		return { r: bump(record, { s: seat, n: seat.n }, now), x: [{ k: 'd', s: seat }] };
	}
	const seat = record.s;
	require_seat(seat !== null, 'phase');
	require_seat(seat.t === actor, 'denied');
	if (action.k === 'k') {
		require_seat(seat.a === 0, 'phase');
		const opened: SeatTurn = {
			...seat,
			k: action.o,
			q: ctx.draw(seat_level(seat.n), seat.c, action.o),
			a: now
		};
		return { r: bump(record, { s: opened }, now), x: [{ k: 'k', s: opened }] };
	}
	if (action.k === 'a') {
		require_seat(seat.k === 't' || seat.k === 'd', 'phase');
		require_seat(now <= seat.a + seat_open_ms + seat_grace_ms, 'phase');
		return { r: end_seat(record, seat, {}, now), x: [{ k: 'a', s: seat, x: action.x }] };
	}
	if (action.k === 'n') {
		require_seat(seat.k === 'p', 'phase');
		require_seat(
			action.m !== seat.t && record.c[action.m] !== undefined && ctx.m.includes(action.m),
			'member'
		);
		const f = ctx.flip();
		return { r: end_seat(record, seat, {}, now), x: [{ k: 'n', s: seat, m: action.m, f }] };
	}
	return { r: end_seat(record, seat, {}, now), x: [{ k: 's', s: seat }] };
}
