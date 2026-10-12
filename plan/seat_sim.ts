// fuzzes the group rules: 2000 random sessions plus fixed checks; any BUG line exits 1
import * as S from '../src/lib/seat.ts';

const uid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const pick = <V>(items: readonly V[]): V => items[Math.floor(Math.random() * items.length)];

let failures = 0;
const counts = { moves: 0, refused: 0, deals: 0, named: 0, ticks: 0, flips: { h: 0, t: 0 } };

function check(ok: boolean, what: string): void {
	if (ok) return;
	failures++;
	console.log(`BUG ${what}`);
}

function throws(fn: () => unknown, code: string, what: string): void {
	try {
		fn();
		check(false, `${what} did not throw`);
	} catch (cause) {
		check(cause instanceof S.SeatError && cause.k === code, `${what} threw ${String(cause)}`);
	}
}

const draw = (l: number, c: 'b' | 'r', k: S.SeatKind): S.SeatCard => ({
	i: `${l}${c}${k}01`,
	l,
	c,
	k,
	x: 'card'
});

type Attempt = { out: S.SeatOutcome } | { code: string };

function attempt(
	record: S.SeatRecord,
	action: S.SeatAction,
	actor: string,
	now: number,
	ctx: S.SeatContext
): Attempt {
	try {
		return { out: S.apply_seat(record, action, actor, now, ctx) };
	} catch (cause) {
		if (cause instanceof S.SeatError) return { code: cause.k };
		check(false, `apply_seat threw ${String(cause)}`);
		return { code: 'crash' };
	}
}

function random_action(record: S.SeatRecord, people: string[]): S.SeatAction {
	const v = Math.random() < 0.9 ? record.v : record.v + 1;
	switch (pick(['j', 'l', 'd', 'k', 'a', 'n', 's'] as const)) {
		case 'j':
			return { k: 'j', a: Math.random() < 0.5, v };
		case 'l':
			return { k: 'l', v };
		case 'd':
			return { k: 'd', c: Math.random() < 0.3 ? 'r' : 'b', v };
		case 'k':
			return { k: 'k', o: pick(['t', 'd', 'p'] as const), v };
		case 'a':
			return { k: 'a', x: 'yes', v };
		case 'n':
			return { k: 'n', m: pick(people), v };
		default:
			return { k: 's', v };
	}
}

function holder_move(record: S.SeatRecord, seat: S.SeatTurn): S.SeatAction {
	const v = record.v;
	if (seat.a === 0) return { k: 'k', o: pick(['t', 'd', 'p'] as const), v };
	if (seat.k === 'p') {
		return Math.random() < 0.8 ? { k: 'n', m: pick(Object.keys(record.c)), v } : { k: 's', v };
	}
	return Math.random() < 0.85 ? { k: 'a', x: 'yes', v } : { k: 's', v };
}

function verify_move(
	before: S.SeatRecord,
	action: S.SeatAction,
	actor: string,
	now: number,
	out: S.SeatOutcome,
	h: boolean,
	room: string[]
): void {
	const after = out.r;
	const effect = out.x[0];
	check(S.is_seat_record(after), `invalid record after ${action.k}`);
	check(after.v === before.v + 1 && after.u === now, `${action.k} did not bump v and u`);
	if (after.s) check(after.c[after.s.t] !== undefined, `holder left the circle on ${action.k}`);
	if (action.k === 'j') {
		check(after.c[actor]?.[1] === (action.a && h ? 1 : 0), 'join adult flag');
		check(effect?.k === 'c', 'join did not refresh the circle');
	}
	if (action.k === 'l') {
		check(after.c[actor] === undefined, 'leave kept the member');
		check(effect?.k === (before.s?.t === actor ? 's' : 'c'), 'leave did not refresh the circle');
	}
	if (action.k === 'd') {
		const seat = after.s;
		if (!seat) {
			check(false, 'deal left no seat');
			return;
		}
		const pool = Object.keys(before.c).filter(
			(uid) => room.includes(uid) && (seat.c === 'b' || before.c[uid][1] === 1)
		);
		check(pool.length >= S.seat_min, `deal with ${pool.length} eligible`);
		check(pool.includes(seat.t) && seat.t !== actor, 'deal target not an eligible other member');
		check(seat.f === actor && seat.n === before.n + 1 && after.n === before.n + 1, 'deal books');
		check(
			seat.c === 'b' || (h && before.c[actor]?.[1] === 1 && before.c[seat.t]?.[1] === 1),
			'spicy deal reached a non-adult'
		);
		counts.deals++;
	}
	if (action.k === 'k') {
		check(after.s?.k === action.o && after.s?.a === now, 'take kind');
		check(
			after.s?.q?.k === action.o && after.s?.q?.l === S.seat_level(before.s?.n ?? 0),
			'drawn card'
		);
	}
	if (action.k === 'a' || action.k === 'n' || action.k === 's') {
		check(after.s === null && after.l === before.s?.t, `${action.k} did not end the seat`);
	}
	if (action.k === 'a') {
		check(effect?.k === 'a' && effect.x === action.x, 'answer effect');
	}
	if (action.k === 'n') {
		counts.named++;
		check(
			before.s?.k === 'p' && action.m !== before.s?.t,
			'name needs paranoia and another member'
		);
		check(
			effect?.k === 'n' && effect.m === action.m && (effect.f === 'h' || effect.f === 't'),
			'name effect'
		);
	}
	for (const viewer of [...room, uid(99)]) {
		const view = S.seat_view(after, viewer, now);
		check(view.e === now && view.v === after.v, 'view header');
		const joined = view.c.map(([id]) => after.c[id][0]);
		check(
			joined.every((t, i) => i === 0 || joined[i - 1] <= t),
			'circle not oldest first'
		);
		if (after.s) {
			const hidden = after.s.k === 'p' && after.s.t !== viewer;
			check(hidden ? view.s?.q === null : view.s?.q === after.s.q, 'paranoia question visibility');
		}
	}
}

function settle(record: S.SeatRecord, now: number): S.SeatRecord {
	let current = record;
	for (let i = 0; i < 4; i++) {
		const tick = S.tick_seat(current, now);
		if (!tick) break;
		counts.ticks++;
		check(S.is_seat_record(tick.r) && tick.r.v === current.v + 1, 'tick did not bump v');
		const effect = tick.x[0];
		if (effect?.k === 'x') {
			check(
				current.s?.a === 0 && tick.r.s === null && tick.r.c[current.s.t] === undefined,
				'choosing timeout'
			);
		} else if (effect?.k === 'o') {
			check(
				current.s !== null && current.s.a > 0 && tick.r.s === null && tick.r.l === current.s.t,
				'open timeout'
			);
		} else {
			check(
				tick.x.length === 0 &&
					Object.keys(tick.r.c).length === 0 &&
					tick.r.n === 0 &&
					tick.r.l === null,
				'idle reset'
			);
		}
		current = tick.r;
	}
	check(S.tick_seat(current, now) === null, 'tick did not settle');
	return current;
}

for (let run = 0; run < 2000; run++) {
	const people = Array.from({ length: 3 + Math.floor(Math.random() * 4) }, (_, i) => uid(i + 1));
	const room = [...people];
	const outsider = uid(99);
	const h = Math.random() < 0.5;
	const ctx: S.SeatContext = {
		m: room,
		h,
		draw,
		pick: (uids) => pick(uids),
		flip: () => {
			const f = pick(['h', 't'] as const);
			counts.flips[f]++;
			return f;
		}
	};
	let record = S.empty_seat();
	let now = 1e12;
	for (let step = 0; step < 300; step++) {
		now += Math.floor(Math.random() * 20_000);
		const roll = Math.random();
		if (roll < 0.05) {
			const who = pick(people);
			const at = room.indexOf(who);
			if (at >= 0) room.splice(at, 1);
			else room.push(who);
			continue;
		}
		if (roll < 0.12) {
			now += pick([0, 100_000, 200_000, 7_300_000]);
			record = settle(record, now);
			continue;
		}
		const holder = Math.random() < 0.7 ? record.s : null;
		const actor = Math.random() < 0.03 ? outsider : holder ? holder.t : pick(people);
		const action = holder ? holder_move(record, holder) : random_action(record, people);
		const result = attempt(record, action, actor, now, ctx);
		counts.moves++;
		const stale = ['d', 'k', 'a', 'n', 's'].includes(action.k) && action.v !== record.v;
		const want = !room.includes(actor) ? 'member' : stale ? 'stale' : null;
		if ('code' in result) {
			counts.refused++;
			if (want) check(result.code === want, `${action.k} gave ${result.code}, want ${want}`);
			continue;
		}
		check(want === null, `${action.k} accepted but want ${want}`);
		verify_move(record, action, actor, now, result.out, h, room);
		record = result.out.r;
		check(S.is_seat_record(record), 'record invalid');
	}
	record = settle(record, now + 7_300_000);
}

check(counts.flips.h > 0 && counts.flips.t > 0, 'a coin side never occurred');
check(counts.deals > 0 && counts.named > 0, 'the session never reached a deal or a name');

{
	const [A, B, C] = [uid(1), uid(2), uid(3)];
	const solo: S.SeatContext = {
		m: [A, B, C],
		h: false,
		draw,
		pick: (uids) => uids[0],
		flip: () => 'h'
	};
	const parse_fails = (value: unknown, code: string): void => {
		try {
			S.parse_seat_action(value);
			check(false, `parse accepted ${JSON.stringify(value)}`);
		} catch (cause) {
			check(
				cause instanceof S.SeatError && cause.k === code,
				`parse ${JSON.stringify(value)} gave ${String(cause)}`
			);
		}
	};
	parse_fails({ k: 's', v: 0, x: 'y' }, 'input');
	parse_fails({ k: 'x', v: 0 }, 'input');
	parse_fails({ k: 'toString', v: 0 }, 'input');
	parse_fails({ k: 'a', v: 0, x: '   ' }, 'text');
	parse_fails({ k: 'n', v: 0, m: 'nope' }, 'input');
	parse_fails({ k: 'd', v: 1.5, c: 'b' }, 'input');
	parse_fails({ k: 'd', v: 0, c: 'x' }, 'input');
	check(
		JSON.stringify(S.parse_seat_action({ k: 'j', v: 0, a: true })) === '{"v":0,"k":"j","a":true}',
		'parse join'
	);

	let record = S.empty_seat();
	record = S.apply_seat(record, { k: 'j', a: true, v: 0 }, A, 1, solo).r;
	record = S.apply_seat(record, { k: 'j', a: false, v: 0 }, B, 2, solo).r;
	throws(
		() => S.apply_seat(record, { k: 'd', c: 'b', v: record.v }, A, 3, solo),
		'few',
		'two members deal'
	);
	throws(
		() => S.apply_seat(record, { k: 'd', c: 'b', v: record.v }, uid(99), 3, solo),
		'member',
		'outsider deals'
	);
	record = S.apply_seat(record, { k: 'j', a: false, v: 0 }, C, 4, solo).r;
	throws(
		() => S.apply_seat(record, { k: 'd', c: 'r', v: record.v }, A, 5, solo),
		'denied',
		'spicy deal without the room flag'
	);
	throws(
		() => S.apply_seat(record, { k: 's', v: record.v + 5 }, A, 5, solo),
		'stale',
		'stale revision'
	);
	const dealt = S.apply_seat(record, { k: 'd', c: 'b', v: record.v }, A, 6, solo).r;
	check(dealt.s?.t === B, 'deal picks the first eligible other member');
	check(S.tick_seat(S.empty_seat(), 1e12) === null, 'an empty record ticks to nothing');

	const shown: S.SeatRecord = {
		...S.empty_seat(),
		c: { [A]: [1, 0], [B]: [2, 0] },
		s: { t: B, f: A, c: 'b', n: 1, k: 'p', q: draw(1, 'b', 'p'), o: 3, a: 4 }
	};
	check(S.seat_view(shown, A, 5).s?.q === null, 'the dealer sees the paranoia question');
	check(S.seat_view(shown, B, 5).s?.q?.k === 'p', 'the holder loses the paranoia question');
}

if (failures) {
	console.log(`seat_sim: ${failures} failures`);
	process.exit(1);
}
console.log(`seat_sim ok ${JSON.stringify(counts)}`);
