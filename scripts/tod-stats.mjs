#!/usr/bin/env node
// Funnel for 1:1 truth-or-dare from archived game rows (payload.gd). Counts and medians
// only: never prints uids, names, answers or card text.
//
// Usage:
//   node scripts/tod-stats.mjs [options]
//
// Options (each also accepted as env var):
//   --url=<QDRANT_URL>    Qdrant base URL            (required; env QDRANT_URL)
//   --key=<QDRANT_KEY>    Qdrant api key             (required; env QDRANT_KEY)
//   --collection=<name>   Qdrant collection          (default x2live)
//   --since=<epoch-ms>    only game rows at/after this ts
//   --help                print this usage

const opt = {};
for (const a of process.argv.slice(2)) {
	const eq = a.indexOf('=');
	if (a.startsWith('--') && eq > 0) opt[a.slice(2, eq)] = a.slice(eq + 1);
	else opt[a.slice(2)] = true;
}
const get = (k, envK) => opt[k] ?? process.env[envK];

if (opt.help) {
	console.log(`node scripts/tod-stats.mjs [options]
  --url=<QDRANT_URL>    Qdrant base URL (env QDRANT_URL)
  --key=<QDRANT_KEY>    Qdrant api key (env QDRANT_KEY)
  --collection=<name>   Qdrant collection (default x2live)
  --since=<epoch-ms>    only game rows at/after this ts`);
	process.exit(0);
}

const QURL = get('url', 'QDRANT_URL');
const QKEY = get('key', 'QDRANT_KEY');
const COLLECTION = get('collection', 'QDRANT_COLLECTION') ?? 'x2live';
const SINCE = opt.since ? Number(opt.since) : 0;

if (!QURL || !QKEY) {
	console.error('missing --url or --key (QDRANT_URL/QDRANT_KEY required)');
	process.exit(1);
}

async function scroll() {
	const pts = [];
	for (let offset = null; ;) {
		const body = {
			filter: { must: [{ key: 's', match: { value: 'm' } }] },
			limit: 1000,
			with_payload: ['gd', 'c', 'd']
		};
		if (offset) body.offset = offset;
		const r = await fetch(`${QURL}/collections/${COLLECTION}/points/scroll`, {
			method: 'POST',
			headers: { 'content-type': 'application/json', 'api-key': QKEY },
			body: JSON.stringify(body)
		});
		if (!r.ok) throw new Error(`scroll failed ${r.status}`);
		const b = await r.json();
		pts.push(...b.result.points);
		offset = b.result.next_page_offset;
		if (!offset) break;
	}
	return pts;
}

const median = (xs) => {
	if (!xs.length) return 0;
	const s = [...xs].sort((a, b) => a - b);
	const m = s.length >> 1;
	return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};

const games = new Map();
for (const pt of await scroll()) {
	const p = pt.payload;
	if (!p.gd || (SINCE && p.d < SINCE)) continue;
	const g = games.get(p.gd.i) ?? { pair: p.c, first: p.d, rows: [] };
	g.first = Math.min(g.first, p.d);
	g.rows.push(p.gd);
	games.set(p.gd.i, g);
}

const list = [...games.values()];
const rows = list.flatMap((g) => g.rows);
const finished = list.filter((g) => g.rows.some((r) => r.k === 'f'));
const result = (g) => g.rows.find((r) => r.k === 'f')?.r;
const max_turn = (g) => g.rows.reduce((m, r) => (r.n >= 1 && r.n <= 18 ? Math.max(m, r.n) : m), 0);

const out = [];
const put = (k, v) => out.push(`${k} ${v}`);

put('games', list.length);
put('finished', finished.length);
put('ended_zero', finished.filter((g) => result(g) === 'z').length);
put('ended_nine', finished.filter((g) => result(g) === 'n').length);
put('ended_early', finished.filter((g) => result(g) === 'e').length);
for (let round = 1; round <= 9; round++) {
	put(`reached_round_${round}`, list.filter((g) => Math.ceil(max_turn(g) / 2) >= round).length);
}

put('forfeits_answered', rows.filter((r) => r.n === 19 && r.k === 'a').length);
const actions = { a: 'answered', s: 'skipped', t: 'timed_out', x: 'expired' };
for (const [k, name] of Object.entries(actions)) {
	for (const c of ['b', 'r'])
		put(`${name}_${c}`, rows.filter((r) => r.k === k && r.c === c).length);
}
put('why_asked', rows.filter((r) => r.k === 'y').length);
put('dodges', rows.filter((r) => r.k === 'o').length);
for (const e of [1, 2, 3])
	put(`reactions_${e}`, rows.filter((r) => r.k === 'e' && r.e === e).length);
put('custom_turns', rows.filter((r) => r.u === 1).length);
put(
	'median_answer_ms',
	median(rows.filter((r) => r.k === 'a' && typeof r.d === 'number').map((r) => r.d))
);
put(
	'median_rewrites',
	median(rows.filter((r) => r.k === 'a' && typeof r.z === 'number').map((r) => r.z))
);

const games_per_pair = new Map();
for (const g of list) {
	if (g.pair) games_per_pair.set(g.pair, (games_per_pair.get(g.pair) ?? 0) + 1);
}
put('pairs_with_2plus_games', [...games_per_pair.values()].filter((n) => n >= 2).length);

const per_day = new Map();
for (const g of list) {
	const day = new Date(g.first).toISOString().slice(0, 10);
	per_day.set(day, (per_day.get(day) ?? 0) + 1);
}
const today = Date.now();
for (let i = 13; i >= 0; i--) {
	const day = new Date(today - i * 86400000).toISOString().slice(0, 10);
	put(`games_per_day_${day}`, per_day.get(day) ?? 0);
}

console.log(out.join('\n'));
