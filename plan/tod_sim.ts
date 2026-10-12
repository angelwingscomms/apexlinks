// fuzzes the 1:1 rules: 3000 random games plus fixed checks; any BUG line exits 1
import * as T from '../src/lib/tod.ts';

const A = '00000000-0000-4000-8000-000000000001';
const B = '00000000-0000-4000-8000-000000000002';
const IMG = '11111111-1111-4111-8111-111111111111.jpg';
let failures = 0;

function check(ok: boolean, what: string): void {
	if (ok) return;
	failures++;
	console.log(`BUG ${what}`);
}

function throws(fn: () => unknown, code: T.TodErrorCode, what: string): void {
	try {
		fn();
		check(false, `${what} did not throw`);
	} catch (cause) {
		check(cause instanceof T.TodError && cause.k === code, `${what} threw ${String(cause)}`);
	}
}

const pick = <V>(items: readonly V[]): V => items[Math.floor(Math.random() * items.length)];

function card(l: number, c: T.TodColor, k: T.TodKind, rule = false): T.TodCard {
	return rule
		? { i: `${l}${c}${k}01`, l, c, k, y: 'c', r: 'e', x: 'no e' }
		: { i: `${l}${c}${k}01`, l, c, k, y: 'a', x: 'card' };
}

function game(id: string): { g: T.TodGame; at: number } {
	return { g: T.invite_tod(id, A, B), at: 1e12 };
}

function play(s: { g: T.TodGame; at: number }, u: string, c: Record<string, unknown>) {
	const o = T.apply_tod(s.g, { i: s.g.i, v: s.g.v, u, ...c } as T.TodCommand, s.at);
	check(T.is_tod_game(o.g), `invalid game ${JSON.stringify(o.g).slice(0, 300)}`);
	s.g = o.g;
	return o;
}

const endings: Record<string, number> = {};
for (let run = 0; run < 3000; run++) {
	const s = game('11111111-1111-4111-8111-111111111111');
	play(s, B, { k: 'j', c: 'r' });
	for (let guard = 0; (s.g.s === 'p' || s.g.s === 'o') && guard < 200; guard++) {
		const g = s.g as T.TodPlay;
		const step = T.tod_step(g)!;
		const actor = T.tod_actor(g)!;
		const u = g.p[actor];
		if (Math.random() < 0.05) {
			s.at = T.tod_due(g)! + 1;
			const t = T.tick_tod(g, s.at);
			if (t) {
				check(T.is_tod_game(t.g), 'tick produced an invalid game');
				s.g = t.g;
			}
			continue;
		}
		s.at += Math.floor(Math.random() * 40_000);
		if (step === 'c') play(s, u, { k: 'c', c: pick(['b', 'r']), x: null });
		else if (step === 'h') play(s, u, { k: 'h', x: pick(['because', '']) });
		else if (step === 'r') {
			const theirs = g.h[T.other(actor)]!;
			const options = [1];
			if (theirs.q?.k === 't' && g.n <= T.tod_turns) options.push(2);
			if (g.y[actor] > 0) options.push(3);
			const r = pick(options);
			const e = r === 1 && Math.random() < 0.5 ? pick([1, 2, 3]) : undefined;
			play(s, u, { k: 'r', r, ...(e === undefined ? {} : { e }) });
			check(
				e === undefined || (s.g as T.TodPlay).h[T.other(actor)]?.e === e,
				`reaction lost its emoji ${e}`
			);
		} else if (step === 'k') {
			const kind = g.s === 'o' ? 'd' : pick(['t', 'd'] as const);
			const rule = kind === 'd' && g.s === 'p' && Math.random() < 0.2;
			play(s, u, { k: 'k', q: card(T.tod_round(g.n), g.c!, kind, rule) });
		} else if (step === 'a') {
			if (Math.random() < 0.15) play(s, u, { k: 's' });
			else {
				const image = Math.random() < 0.5;
				const x = image && Math.random() < 0.5 ? '' : 'yes';
				play(s, u, { k: 'a', x, z: 1, m: image ? `${u}/${IMG}` : null });
			}
		}
	}
	if (s.g.s !== 'f') {
		check(false, `stuck game ${JSON.stringify(s.g).slice(0, 300)}`);
		break;
	}
	const done = s.g as T.TodPlay;
	const key = `${done.r}:${done.w === null ? 'draw' : 'winner'}`;
	endings[key] = (endings[key] ?? 0) + 1;
}

{
	const s = game('11111111-1111-4111-8111-111111111111');
	throws(() => play(s, A, { k: 'j', c: 'b' }), 'denied', 'the inviter accepting');
	s.at = 0;
	play(s, B, { k: 'j', c: 'b' });
	throws(() => play(s, B, { k: 's' }), 'denied', 'the wrong player skipping');
	throws(
		() => T.apply_tod(s.g, { i: s.g.i, v: s.g.v + 1, u: A, k: 's' }, s.at),
		'stale',
		'a stale revision'
	);
	const t = T.tick_tod(s.g, T.tod_step_ms + 1)!;
	const g = t.g as T.TodPlay;
	check(JSON.stringify(g.l) === '[8,9]' && g.n === 2, 'an expired sealed card costs a life');
	check(T.tod_step(g) === 'k' && t.x.length === 1, 'expiry colors the next card and moves on');
	check(
		T.tod_result_line(g, 0, 'red.apexlinks.org/d/ed') ===
			'tod 8–9 · round 1 · ⚫ · red.apexlinks.org/d/ed',
		'result line'
	);
}

{
	const s = game('22222222-2222-4222-8222-222222222222');
	play(s, B, { k: 'j', c: 'b' });
	let o = play(s, A, { k: 's' });
	check(JSON.stringify((s.g as T.TodPlay).l) === '[8,9]', 'skipping a blue card costs a life');
	check(
		JSON.stringify(T.nerve_delta(o.x, 0)) === '{"a":0,"w":"s"}',
		'a blue skip counts against nerve'
	);
	const custom = 'tell me a secret about your shoes';
	play(s, A, { k: 'c', c: 'r', x: custom });
	play(s, B, { k: 'k', q: { i: '1rt99', l: 1, c: 'r', k: 't', y: 'a', x: custom } });
	throws(
		() => play(s, B, { k: 'a', x: 'x', z: 0, m: `${B}/${IMG}` }),
		'input',
		'an image on a custom card'
	);
	o = play(s, B, { k: 's' });
	check(JSON.stringify((s.g as T.TodPlay).l) === '[8,9]', 'skipping a custom card is free');
	check(T.nerve_delta(o.x, 1) === null, 'a custom skip leaves nerve alone');
	play(s, B, { k: 'c', c: 'b', x: null });
	play(s, A, { k: 'k', q: { i: '2bt01', l: 2, c: 'b', k: 't', y: 'a', x: 'q' } });
	o = play(s, A, { k: 'e' });
	check(
		JSON.stringify(o.x) === '[{"k":"f"},{"k":"n","p":0,"c":"b"}]',
		'ending on your own card is recorded'
	);
	check(
		JSON.stringify(T.nerve_delta(o.x, 0)) === '{"a":0,"w":"s"}',
		'fleeing counts against nerve'
	);
	check(T.nerve_line({ w: 'aaaaaaaaas', n: 12 }) === 'nerve 90% · 12 cards', 'nerve line');
	check(T.nerve_line({ w: 'aaa', n: 3 }) === 'nerve new · 3 cards', 'new nerve line');
	const nerve = T.bump_nerve({ w: 'a'.repeat(50), n: 60 }, { a: 1, w: 's' });
	check(nerve.w === `${'a'.repeat(49)}s` && nerve.n === 61, 'nerve keeps the last 50');
}

if (failures) {
	console.log(`tod_sim: ${failures} failures`);
	process.exit(1);
}
console.log('tod_sim ok', JSON.stringify(endings));
