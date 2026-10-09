import {
	apply_tod,
	invite_tod,
	is_tod_game,
	normalize_tod_id,
	parse_tod_lifecycle,
	parse_tod_pair,
	TodError,
	tod_failure,
	tod_http,
	type TodFailure,
	type TodGame
} from '../../src/lib/tod';
import { get_user } from '../../src/lib/server/user';
import type { QEnv } from '../../src/lib/server/qdrant';

type TodRecord = Readonly<{
	g: TodGame; // current game
	a: readonly [number | null, number | null]; // 18+ confirmation times by player
	p: 1; // mixed content disclosure version
	d: number; // creation time
	u: number; // last game change
	l: string | null; // previous game with retained receipts
	e: number; // previous receipt expiry
}>;

type TodReceipt = Readonly<{
	u: string; // authenticated actor
	f: string; // normalized request hash
	i: string; // affected game id
	v: number; // committed revision
	d: number; // commit time
}>;

type TodStore = Pick<DurableObjectStorage, 'get' | 'put' | 'list' | 'delete'>;
const receipt_window = 9 * 24 * 60 * 60 * 1000;

function stored_object(value: unknown): Record<string, unknown> {
	if (!value || typeof value !== 'object' || Array.isArray(value))
		throw new Error('tod_bad_storage');
	return value as Record<string, unknown>;
}

function is_epoch(value: unknown): value is number {
	return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function is_stored_id(value: unknown): value is string {
	try {
		return typeof value === 'string' && normalize_tod_id(value) === value;
	} catch {
		return false;
	}
}

function read_record(value: unknown, players: readonly [string, string]): TodRecord | null {
	if (value === undefined) return null;
	const row = stored_object(value);
	if (
		!is_tod_game(row.g) ||
		row.g.p[0] !== players[0] ||
		row.g.p[1] !== players[1] ||
		!Array.isArray(row.a) ||
		row.a.length !== 2 ||
		!row.a.every((time) => time === null || is_epoch(time)) ||
		row.p !== 1 ||
		!is_epoch(row.d) ||
		!is_epoch(row.u) ||
		row.u < row.d ||
		!is_epoch(row.e) ||
		(row.l !== null && !is_stored_id(row.l)) ||
		(row.l === null ? row.e !== 0 : row.e === 0 || row.l === row.g.i) ||
		(row.g.s === 'i'
			? row.a[row.g.a] === null || row.a[row.g.a === 0 ? 1 : 0] !== null
			: 'c' in row.g
				? row.a.some((time) => time === null)
				: row.a.every((time) => time === null))
	)
		throw new Error('tod_bad_storage');
	return row as unknown as TodRecord;
}

function read_receipt(value: unknown): TodReceipt | null {
	if (value === undefined) return null;
	const row = stored_object(value);
	if (
		!is_stored_id(row.u) ||
		typeof row.f !== 'string' ||
		!/^[0-9a-f]{64}$/.test(row.f) ||
		!is_stored_id(row.i) ||
		typeof row.v !== 'number' ||
		!Number.isSafeInteger(row.v) ||
		row.v < 0 ||
		!is_epoch(row.d)
	)
		throw new Error('tod_bad_storage');
	return row as unknown as TodReceipt;
}

function replay_tod(
	record: TodRecord | null,
	value: unknown,
	actor: string,
	fingerprint: string,
	now: number
): Response | null {
	const receipt = read_receipt(value);
	if (!receipt) return null;
	if (!record) throw new Error('tod_bad_storage');
	if (receipt.i === record.g.i && receipt.v > record.g.v) throw new Error('tod_bad_storage');
	if (receipt.i !== record.g.i && (receipt.i !== record.l || now >= record.e)) return null;
	if (receipt.u !== actor || receipt.f !== fingerprint)
		return tod_http(409, { g: record.g, r: null, e: 'c' });
	return tod_http(200, { g: record.g, r: { i: receipt.i, v: receipt.v }, e: null });
}

async function eligible_tod(
	env: QEnv,
	players: readonly [string, string],
	actor: string
): Promise<TodFailure | null> {
	const users = await Promise.all(players.map((uid) => get_user(env, uid, true)));
	if (!users[players[0] === actor ? 0 : 1]) return { s: 401, e: 'a' };
	if (!users[players[0] === actor ? 1 : 0]) return { s: 404, e: 'n' };
	if (
		users.some(
			(user) =>
				user?.ag != null &&
				(typeof user.ag !== 'number' || !Number.isFinite(user.ag) || user.ag < 18)
		)
	)
		return { s: 400, e: 'e' };
	return null;
}

async function compact_receipts(
	store: TodStore,
	prefix: string,
	current: string,
	previous: string | null
): Promise<void> {
	let after: string | undefined;
	for (;;) {
		const rows = await store.list<unknown>({
			prefix: `${prefix}:r:`,
			limit: 128,
			...(after ? { startAfter: after } : {})
		});
		if (!rows.size) return;
		const old: string[] = [];
		for (const [key, value] of rows) {
			const receipt = read_receipt(value);
			if (!receipt || (receipt.i !== current && receipt.i !== previous)) old.push(key);
			after = key;
		}
		if (old.length) await store.delete(old);
	}
}

export async function fetch_tod(
	storage: DurableObjectStorage,
	env: QEnv,
	request: Request
): Promise<Response> {
	try {
		const players = parse_tod_pair(decodeURIComponent(new URL(request.url).pathname.slice(5)));
		const actor = normalize_tod_id(request.headers.get('x-tod-user'));
		if (!players.includes(actor)) return tod_http(403, { g: null, r: null, e: 'd' });
		if (request.method !== 'GET' && request.method !== 'POST')
			return tod_http(405, { g: null, r: null, e: 'm' });
		const prefix = `tod:${players.join('|')}`;
		const current_key = `${prefix}:c`;
		if (request.method === 'GET')
			return tod_http(200, {
				g: read_record(await storage.get(current_key), players)?.g ?? null,
				r: null,
				e: null
			});
		if (!request.headers.get('content-type')?.match(/^application\/json(?:\s*;|$)/i))
			return tod_http(400, { g: null, r: null, e: 'b' });
		const command = parse_tod_lifecycle(await request.json().catch(() => null));
		const receipt_key = `${prefix}:r:${command.j}`;
		const fingerprint = Array.from(
			new Uint8Array(
				await crypto.subtle.digest(
					'SHA-256',
					new TextEncoder().encode(JSON.stringify([actor, command]))
				)
			),
			(byte) => byte.toString(16).padStart(2, '0')
		).join('');
		const initial = await storage.get<unknown>([current_key, receipt_key]);
		const before = read_record(initial.get(current_key), players);
		const cached = replay_tod(before, initial.get(receipt_key), actor, fingerprint, Date.now());
		if (cached) return cached;
		const eligibility =
			command.k === 'j' || (command.k === 'i' && (!before || before.g.s === 'f'))
				? await eligible_tod(env, players, actor)
				: undefined;

		return await storage.transaction(async (store) => {
			const now = Date.now();
			const values = await store.get<unknown>([current_key, receipt_key]);
			const current = read_record(values.get(current_key), players);
			const replay = replay_tod(current, values.get(receipt_key), actor, fingerprint, now);
			if (replay) return replay;
			try {
				let next: TodRecord;
				let fresh = false;
				if (command.k === 'i') {
					if (current && current.g.s !== 'f') next = current;
					else {
						if (
							command.i !== (current?.g.i ?? null) ||
							command.v !== (current?.g.v ?? 0) ||
							eligibility === undefined
						)
							throw new TodError('stale');
						if (eligibility)
							return tod_http(eligibility.s, { g: current?.g ?? null, r: null, e: eligibility.e });
						const confirmations: [number | null, number | null] = [null, null];
						confirmations[players[0] === actor ? 0 : 1] = now;
						next = {
							g: invite_tod(
								crypto.randomUUID(),
								actor,
								players[0] === actor ? players[1] : players[0],
								true
							),
							a: confirmations,
							p: 1,
							d: now,
							u: now,
							l: current?.g.i ?? null,
							e: current ? now + receipt_window : 0
						};
						fresh = true;
					}
				} else {
					if (!current) throw new TodError('phase');
					const game =
						command.k === 'j'
							? apply_tod(current.g, {
									i: command.i,
									v: command.v,
									u: actor,
									k: 'j',
									a: true,
									f: crypto.getRandomValues(new Uint8Array(1))[0] & 1 ? 1 : 0
								})
							: apply_tod(current.g, { i: command.i, v: command.v, u: actor, k: command.k });
					if (command.k === 'j' && eligibility)
						return tod_http(eligibility.s, { g: current.g, r: null, e: eligibility.e });
					const confirmations: [number | null, number | null] = [current.a[0], current.a[1]];
					if (command.k === 'j') confirmations[players[0] === actor ? 0 : 1] = now;
					next = { ...current, g: game, a: confirmations, u: now };
				}
				if (fresh && current) await store.put(`${prefix}:g:${current.g.i}`, current);
				if (next.l && now >= next.e) next = { ...next, l: null, e: 0 };
				if (fresh || (current?.l && !next.l))
					await compact_receipts(store, prefix, next.g.i, next.l);
				const receipt: TodReceipt = { u: actor, f: fingerprint, i: next.g.i, v: next.g.v, d: now };
				await store.put({ [current_key]: next, [receipt_key]: receipt });
				if (next.g.s === 'f') await store.put(`${prefix}:g:${next.g.i}`, next);
				return tod_http(200, { g: next.g, r: { i: receipt.i, v: receipt.v }, e: null });
			} catch (cause) {
				if (!(cause instanceof TodError)) throw cause;
				const failure = tod_failure(cause.k);
				return tod_http(failure.s, { g: current?.g ?? null, r: null, e: failure.e });
			}
		});
	} catch (cause) {
		if (cause instanceof TodError) {
			const failure = tod_failure(cause.k);
			return tod_http(failure.s, { g: null, r: null, e: failure.e });
		}
		if (cause instanceof URIError) return tod_http(400, { g: null, r: null, e: 'b' });
		console.error('[TOD] storage unavailable', cause instanceof Error ? cause.name : 'unknown');
		return tod_http(503, { g: null, r: null, e: 'u' });
	}
}
