// plays one full 1:1 game between the QA identities through the live local api
// usage: node plan/tod_play.ts [--until=<i|c|k|a|r|h|o>]  (stops there, for screenshots)
import { readFileSync } from 'node:fs';
import * as T from '../src/lib/tod.ts';

type Who = { name: string; uid: string; peer: string; jar: Map<string, string> };

const base = 'http://localhost:7227';
const creds = JSON.parse(
	readFileSync('/home/ed/.local/state/red-tod-qa/credentials.json', 'utf8')
) as Record<string, { email: string; password: string; uid: string }>;
const until = process.argv.find((arg) => arg.startsWith('--until='))?.slice(8) ?? null;
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

function fail(what: string): never {
	console.error(`tod_play: ${what}`);
	process.exit(1);
}

async function call(who: Who, path: string, init: RequestInit = {}): Promise<Response> {
	const res = await fetch(base + path, {
		...init,
		redirect: 'manual',
		headers: {
			'content-type': 'application/json',
			// src/hooks.server.ts refuses a mutating /api call without a same-origin header
			origin: base,
			cookie: [...who.jar].map(([key, value]) => `${key}=${value}`).join('; ')
		}
	});
	for (const line of res.headers.getSetCookie()) {
		const [pair] = line.split(';');
		const at = pair.indexOf('=');
		const key = pair.slice(0, at).trim();
		const value = pair.slice(at + 1).trim();
		if (!value || /max-age=0/i.test(line)) who.jar.delete(key);
		else who.jar.set(key, value);
	}
	return res;
}

async function login(name: string, peer: string): Promise<Who> {
	const who = { name, uid: creds[name].uid, peer: creds[peer].uid, jar: new Map() };
	const res = await call(who, '/api/auth/login', {
		method: 'POST',
		body: JSON.stringify({ e: creds[name].email, p: creds[name].password })
	});
	if (!res.ok) fail(`login ${name}: ${res.status}`);
	return who;
}

async function read(who: Who): Promise<T.TodReply> {
	const res = await call(who, `/api/tod/${who.peer}`);
	const body: unknown = await res.json().catch(() => null);
	if (!res.ok || !T.is_tod_reply(body) || body.e)
		fail(`GET as ${who.name}: ${res.status} ${JSON.stringify(body).slice(0, 300)}`);
	return body;
}

async function act(who: Who, action: Record<string, unknown>): Promise<T.TodReply> {
	await sleep(400);
	const res = await call(who, `/api/tod/${who.peer}`, {
		method: 'POST',
		body: JSON.stringify({ j: crypto.randomUUID(), ...action })
	});
	const body: unknown = await res.json().catch(() => null);
	if (!res.ok || !T.is_tod_reply(body))
		fail(
			`${who.name} ${JSON.stringify(action)}: ${res.status} ${JSON.stringify(body).slice(0, 300)}`
		);
	return body;
}

function stop_at(step: string | null): void {
	if (until === null || step !== until) return;
	console.log(`tod_play: stopped at ${until}`);
	process.exit(0);
}

const a = await login('a', 'b');
const b = await login('b', 'a');
const seat = (g: T.TodGame, p: T.TodPlayer) => (g.p[p] === a.uid ? a : b);

async function play_out(): Promise<T.TodReply> {
	let colors = 0;
	let kinds = 0;
	let whys = 0;
	let dodges = 0;
	let emoji_sent = false;
	for (let guard = 0; guard < 400; guard++) {
		const reply = await read(a);
		const g = reply.g as T.TodPlay;
		if (g.s === 'f') return reply;
		stop_at(g.s === 'o' ? 'o' : null);
		const step = T.tod_step(g);
		stop_at(step);
		const actor = T.tod_actor(g);
		if (step === null || actor === null) fail(`no move in ${JSON.stringify(g).slice(0, 300)}`);
		const who = seat(g, actor);
		const at = { i: g.i, v: g.v };
		if (step === 'c') await act(who, { ...at, k: 'c', c: colors++ % 2 ? 'r' : 'b' });
		else if (step === 'k')
			await act(who, { ...at, k: 'k', d: g.s === 'o' || kinds++ % 2 ? 'd' : 't' });
		else if (step === 'a') await act(who, { ...at, k: 'a', x: 'NO?', z: 0, m: null });
		else if (step === 'h') await act(who, { ...at, k: 'h', x: 'BECAUSE?' });
		else {
			const theirs = g.h[T.other(actor)]!;
			const why = !whys && theirs.q?.k === 't' && g.n <= T.tod_turns;
			const dodge = !why && !dodges && g.n > 6 && g.y[actor] > 0;
			if (why) whys++;
			if (dodge) dodges++;
			const emoji = !why && !dodge && !emoji_sent;
			if (emoji) emoji_sent = true;
			await act(who, { ...at, k: 'r', r: why ? 2 : dodge ? 3 : 1, ...(emoji ? { e: 1 } : {}) });
		}
	}
	fail('the game never finished');
}

let reply = await read(a);
if (reply.g?.s === 'o') reply = await play_out();
if (reply.g?.s === 'i')
	reply = await act(seat(reply.g, reply.g.a) === a ? a : b, {
		k: seat(reply.g, reply.g.a) === a ? 'w' : 'd',
		i: reply.g.i,
		v: reply.g.v
	});
if (reply.g?.s === 'p') reply = await act(a, { k: 'e', i: reply.g.i, v: reply.g.v });
const games_before = reply.b?.n ?? 0;

reply = await act(a, { k: 'i', i: reply.g?.i ?? null, v: reply.g?.v ?? 0, a: true });
stop_at('i');
reply = await act(b, { k: 'j', i: reply.g!.i, v: reply.g!.v, a: true, c: 'r' });
const id = reply.g!.i;
reply = await play_out();
const done = reply.g as T.TodPlay;
if (done.i !== id) fail(`finished a different game ${done.i}`);
if (done.r !== 'n' && done.r !== 'z') fail(`game ended as ${done.r}`);
if ((reply.b?.n ?? 0) !== games_before + 1)
	fail(`book went from ${games_before} to ${reply.b?.n ?? 0}`);

let rows = 0;
let reactions = 0;
for (let tries = 0; tries < 20 && (rows < 18 || reactions < 1); tries++) {
	await sleep(1000);
	const res = await call(a, `/api/messages?u=${b.uid}`);
	const body = (await res.json().catch(() => ({ r: [] }))) as {
		r?: { gd?: { i: string; k?: string } }[];
	};
	const mine = (body.r ?? []).filter((m) => m.gd?.i === id);
	rows = mine.length;
	reactions = mine.filter((m) => m.gd?.k === 'e').length;
}
if (rows < 18) fail(`only ${rows} history rows for game ${id}`);
if (reactions < 1) fail(`no reaction row (gd k e) in history for game ${id}`);
console.log(
	`tod_play ok · game ${id} · ended ${done.r} · lives ${done.l.join('-')} · ${rows} rows`
);
