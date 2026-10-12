import { randomBytes, randomUUID } from 'node:crypto';
import { chmod, readFile, writeFile } from 'node:fs/promises';

type Person = { email: string; password: string; uid: string; username?: string };
type Who = { name: string; p: Person; jar: Map<string, string> };
type View = {
	v: number;
	c: [string, 0 | 1][];
	n: number;
	s: null | { t: string; a: number; k: string | null; q: unknown };
};
type Reply = {
	v?: View;
	e?: string;
	uid?: string;
	g?: { id: string; members: string[] };
	r?: { sg?: { k?: string; f?: 'h' | 't' } }[];
};

const base = 'http://localhost:7227';
const path = '/home/ed/.local/state/red-tod-qa/credentials.json';
const creds = JSON.parse(await readFile(path, 'utf8')) as Record<string, Person>;
const keep = process.argv.includes('--keep');
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

function fail(what: string): never {
	throw new Error(`seat_play: ${what}`);
}

async function call(
	who: Who,
	url: string,
	init: RequestInit = {}
): Promise<{ res: Response; body: Reply }> {
	const res = await fetch(base + url, {
		...init,
		redirect: 'manual',
		headers: {
			'content-type': 'application/json',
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
	return { res, body: (await res.json().catch(() => ({}))) as Reply };
}

async function person(name: string): Promise<Who> {
	const p = creds[name];
	const who = { name, p, jar: new Map<string, string>() };
	const { res } = await call(who, '/api/auth/login', {
		method: 'POST',
		body: JSON.stringify({ e: p.email, p: p.password })
	});
	if (!res.ok) fail(`login ${name}: ${res.status}`);
	return who;
}

async function register_c(): Promise<void> {
	const suffix = randomBytes(3).toString('hex');
	const email = `todqa_c_${suffix}@example.invalid`;
	const password = randomBytes(12).toString('base64url');
	const who = {
		name: 'register',
		p: { email, password, uid: '', username: email.split('@')[0] },
		jar: new Map<string, string>()
	};
	const { res } = await call(who, '/api/auth/register', {
		method: 'POST',
		body: JSON.stringify({ e: email, p: password })
	});
	if (!res.ok) fail(`register c: ${res.status}`);
	const token = await call(who, '/api/wstoken');
	if (!token.res.ok || typeof token.body.uid !== 'string') fail(`token c: ${token.res.status}`);
	who.p.uid = token.body.uid;
	creds.c = who.p;
	await writeFile(path, JSON.stringify(creds, null, 2) + '\n', { mode: 0o600 });
	await chmod(path, 0o600);
}

async function request(
	who: Who,
	url: string,
	method = 'GET',
	body?: unknown
): Promise<{ res: Response; body: Reply }> {
	return call(who, url, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
}

async function get_view(who: Who, room: string): Promise<View> {
	const { res, body } = await request(who, `/api/seat/${room}`);
	if (!res.ok || !body.v) fail(`seat GET ${who.name}: ${res.status} ${body.e ?? ''}`);
	return body.v;
}

async function move(
	who: Who,
	room: string,
	action: Record<string, unknown>,
	status = 200
): Promise<Reply> {
	await sleep(400);
	const { res, body } = await request(who, `/api/seat/${room}`, 'POST', action);
	if (res.status !== status)
		fail(`${who.name} ${JSON.stringify(action)}: ${res.status} ${body.e ?? ''}, wanted ${status}`);
	return body;
}

function player(uid: string, people: Who[]): Who {
	const who = people.find((p) => p.p.uid === uid);
	if (!who) return fail(`unknown holder ${uid}`);
	return who;
}

let room = '';
let a: Who | undefined;
let b: Who | undefined;
let c: Who | undefined;
try {
	if (!creds.c) await register_c();
	a = await person('a');
	b = await person('b');
	c = await person('c');
	const people = [a, b, c];
	const created = await request(a, '/api/groups', 'POST', {
		name: `tod qa ${randomUUID().slice(0, 8)}`
	});
	if (!created.res.ok || !created.body.g?.id) fail(`create room: ${created.res.status}`);
	room = created.body.g.id;
	for (const who of [b, c]) {
		const joined = await request(who, `/api/groups/${room}`, 'POST', { action: 'join' });
		if (!joined.res.ok) fail(`join room ${who.name}: ${joined.res.status}`);
	}

	if (keep) {
		for (const who of people) {
			const v = await get_view(who, room);
			await move(who, room, { k: 'j', v: v.v, a: false });
		}
		console.log(`seat_play: room ${room}`);
		process.exit(0);
	}

	for (const who of people) {
		const v = await get_view(who, room);
		await move(who, room, { k: 'j', v: v.v, a: false });
	}

	for (const kind of ['t', 'd', 'p'] as const) {
		let v = await get_view(a, room);
		if (kind === 't') {
			await move(a, room, { k: 'd', v: v.v, c: 'b' });
			v = await get_view(a, room);
			await move(player(v.s!.t, people), room, { k: 'k', v: v.v, o: 't' });
			v = await get_view(a, room);
			await move(player(v.s!.t, people), room, { k: 'a', v: v.v, x: 'yes' });
		} else if (kind === 'd') {
			v = await get_view(a, room);
			await move(a, room, { k: 'd', v: v.v, c: 'b' });
			v = await get_view(a, room);
			await move(player(v.s!.t, people), room, { k: 'k', v: v.v, o: 'd' });
			v = await get_view(a, room);
			await move(player(v.s!.t, people), room, { k: 'a', v: v.v, x: 'done' });
		} else {
			v = await get_view(a, room);
			await move(a, room, { k: 'd', v: v.v, c: 'b' });
			v = await get_view(a, room);
			await move(player(v.s!.t, people), room, { k: 'k', v: v.v, o: 'p' });
			v = await get_view(a, room);
			const holder = player(v.s!.t, people);
			const target = people.find((p) => p.p.uid !== holder.p.uid)!;
			await move(holder, room, { k: 'n', v: v.v, m: target.p.uid });
			let coin: 'h' | 't' | undefined;
			for (let tries = 0; tries < 20 && !coin; tries++) {
				await sleep(250);
				const history = await request(a, `/api/messages?g=${room}`);
				coin = history.body.r?.find((m) => m.sg?.k === 'n')?.sg?.f;
			}
			if (!coin) fail('paranoia flip missing from history');
			console.log(`seat_play: paranoia coin ${coin}`);
		}
	}

	let v = await get_view(a, room);
	await move(a, room, { k: 'd', v: v.v, c: 'b' });
	v = await get_view(a, room);
	await move(player(v.s!.t, people), room, { k: 's', v: v.v });

	v = await get_view(a, room);
	const denied = await move(a, room, { k: 'd', v: v.v, c: 'r' }, 403);
	if (denied.e !== 'denied') fail(`spicy refusal was ${denied.e}`);

	const spicy = await request(a, `/api/groups/${room}`, 'PATCH', { spicy: true });
	if (!spicy.res.ok) fail(`enable spicy: ${spicy.res.status}`);
	for (const who of people) {
		v = await get_view(who, room);
		await move(who, room, { k: 'j', v: v.v, a: true });
	}
	v = await get_view(a, room);
	await move(a, room, { k: 'd', v: v.v, c: 'r' });
	v = await get_view(a, room);
	await move(player(v.s!.t, people), room, { k: 'k', v: v.v, o: 't' });

	let kinds = new Set<string>();
	for (
		let tries = 0;
		tries < 20 && !['d', 'k', 'a', 'n', 's'].every((k) => kinds.has(k));
		tries++
	) {
		await sleep(1000);
		const history = await request(a, `/api/messages?g=${room}`);
		kinds = new Set(
			((history.body as { r?: { sg?: { k?: string } }[] }).r ?? [])
				.map((m) => m.sg?.k)
				.filter((k): k is string => !!k)
		);
	}
	for (const kind of ['d', 'k', 'a', 'n', 's'])
		if (!kinds.has(kind)) fail(`history missing ${kind}`);
	console.log(`seat_play ok · room ${room} · history ${[...kinds].sort().join('')}`);
} finally {
	if (room && !keep && a) {
		const deleted = await request(a, `/api/groups/${room}`, 'DELETE');
		if (!deleted.res.ok) console.error(`seat_play: room cleanup returned ${deleted.res.status}`);
	}
}
