import {
	apply_tod,
	bump_streak,
	invite_tod,
	is_tod_game,
	normalize_tod_id,
	other,
	parse_tod_action,
	nerve_delta,
	parse_tod_pair,
	tick_tod,
	tod_actor,
	tod_custom_after,
	tod_due,
	tod_failure,
	tod_http,
	tod_round,
	tod_step,
	TodError,
	type TodAcknowledgement,
	type TodAction,
	type TodFailure,
	type TodBook,
	type TodCard,
	type TodColor,
	type TodEffect,
	type TodFault,
	type TodGame,
	type TodNerveDelta,
	type TodPlayer,
	type TodStreak
} from '../../src/lib/tod';
import { tod_card, tod_cell, tod_deck_version } from '../../src/lib/data/tod_deck';
import { get_user } from '../../src/lib/server/user';
import { uuid_from, get_secret, type QEnv } from '../../src/lib/server/qdrant';
import { archive_tod_msg } from '../../src/lib/server/chat';
import { encrypt_text } from '../../src/lib/server/msg_crypto';
import type { Message } from '../../src/lib/types';

export type TodEvent = Readonly<{
	type: 't'; // dedicated game event
	p: readonly [string, string]; // participants
	i: string; // game id
	v: number; // revision
	d: number; // commit time
}>;

// the attention label for one player, decided from the game before and after a change
export type TodNotice = Readonly<{
	k: 'i' | 'j' | 'c' | 'o' | 'w' | 'l' | 'f' | 'z'; // invited, joined, colour picked, owed a dare, won, lost, finished, your move
	c?: TodColor; // colour, on j, c and o
}>;

type TodDelivery = Readonly<{
	e: TodEvent; // revision hint, contains no prompt or answer
	m: readonly Message[]; // encrypted messages awaiting archive
	n: readonly [TodNotice | null, TodNotice | null]; // attention label by player
	s: boolean; // event delivered to both hubs
	x?: readonly [TodNerveDelta | null, TodNerveDelta | null]; // nerve change by player
}>;

type TodRecord = Readonly<{
	z: 3; // format version, any other stored value is treated as no record
	g: TodGame; // current game
	a: readonly [number | null, number | null]; // 18+ confirmation times by player
	d: number; // created
	u: number; // last change
	l: string | null; // previous game id, whose receipts stay replayable until e
	e: number; // previous receipt expiry
	b: TodBook; // games and wins between the pair, kept across rematches
	k: TodStreak | null; // pair streak
	o: [boolean, boolean]; // each player takes custom cards from the other
}>;

type TodReceipt = Readonly<{
	u: string; // authenticated actor
	f: string; // normalized request hash
	i: string; // affected game id
	v: number; // committed revision
	d: number; // commit time
}>;

type TodDeck = Readonly<{
	v: number; // deck version
	o: readonly string[]; // shuffled card ids of one level, colour and kind
	c: number; // next card index
}>;

type TodStore = Pick<DurableObjectStorage, 'get' | 'put' | 'list' | 'delete'>;
type Outcome = ReturnType<typeof apply_tod>;
type Notices = readonly [TodNotice | null, TodNotice | null];
type Play = Readonly<{ next: TodRecord; x: TodEffect[]; deck: readonly [string, TodDeck] | null }>;
const receipt_window = 9 * 24 * 60 * 60 * 1000;
const notice_kinds: readonly string[] = ['i', 'j', 'c', 'o', 'w', 'l', 'f', 'z'];

export function is_tod_event(value: unknown): value is TodEvent {
	if (!value || typeof value !== 'object') return false;
	const row = value as Record<string, unknown>;
	try {
		return (
			row.type === 't' &&
			is_stored_id(row.i) &&
			is_int(row.v) &&
			is_int(row.d) &&
			Array.isArray(row.p) &&
			row.p.length === 2 &&
			parse_tod_pair(row.p.join('|')).join('|') === row.p.join('|')
		);
	} catch {
		return false;
	}
}

export function is_tod_notice(value: unknown): value is TodNotice {
	if (!value || typeof value !== 'object') return false;
	const row = value as Record<string, unknown>;
	return (
		typeof row.k === 'string' &&
		notice_kinds.includes(row.k) &&
		(row.c === undefined || row.c === 'b' || row.c === 'r')
	);
}

function is_delivery(value: unknown): value is TodDelivery {
	if (!value || typeof value !== 'object') return false;
	const row = value as Record<string, unknown>;
	return (
		is_tod_event(row.e) &&
		Array.isArray(row.m) &&
		Array.isArray(row.n) &&
		row.n.length === 2 &&
		row.n.every((notice) => notice === null || is_tod_notice(notice)) &&
		typeof row.s === 'boolean'
	);
}

export async function schedule_tod(storage: DurableObjectStorage): Promise<void> {
	try {
		const times: number[] = [...(await storage.list<number>({ prefix: 'tod-due:' })).values()];
		if ((await storage.list({ prefix: 'tod-out:', limit: 1 })).size) times.push(Date.now() + 1000);
		if (!times.length) await storage.deleteAlarm();
		else await storage.setAlarm(Math.min(...times));
	} catch (cause) {
		console.error('[TOD] alarm unavailable', cause instanceof Error ? cause.name : 'unknown');
	}
}

export async function flush_tod(
	storage: DurableObjectStorage,
	env: QEnv & { CHAT_HUB: DurableObjectNamespace }
): Promise<void> {
	try {
		const secret = await get_secret(env.SECRET, env.DEV_SECRET);
		if (!secret) throw new Error('tod_unconfigured');
		for (const [key, value] of await storage.list<unknown>({ prefix: 'tod-out:', limit: 32 })) {
			if (!is_delivery(value)) {
				console.error('[TOD] malformed outbox row');
				await storage.delete(key);
				continue;
			}
			const { e, n, x } = value;
			let next: TodDelivery = value;
			try {
				if (!next.s)
					await Promise.all(
						e.p.map(async (uid, index) => {
							const response = await env.CHAT_HUB.get(env.CHAT_HUB.idFromName(uid)).fetch(
								'https://hub/tod-deliver',
								{
									method: 'POST',
									headers: {
										authorization: `Bearer ${secret}`,
										'content-type': 'application/json'
									},
									body: JSON.stringify({ e, u: uid, n: n[index], x: x?.[index] ?? null })
								}
							);
							if (!response.ok) throw new Error('tod_delivery_failed');
						})
					);
				next = { ...next, s: true };
			} catch (cause) {
				console.error(
					'[TOD] delivery unavailable',
					cause instanceof Error ? cause.name : 'unknown'
				);
			}
			try {
				for (const message of next.m) await archive_tod_msg(env, message);
				next = { ...next, m: [] };
			} catch (cause) {
				console.error('[TOD] archive unavailable', cause instanceof Error ? cause.name : 'unknown');
			}
			if (next.s && !next.m.length) await storage.delete(key);
			else await storage.put(key, next);
		}
	} catch (cause) {
		console.error('[TOD] effects unavailable', cause instanceof Error ? cause.name : 'unknown');
	}
	await schedule_tod(storage);
}

export async function tick_due_tod(storage: DurableObjectStorage): Promise<void> {
	for (const [key, due] of await storage.list<number>({ prefix: 'tod-due:' })) {
		if (due > Date.now()) continue;
		try {
			const players = parse_tod_pair(key.slice('tod-due:'.length));
			const prefix = `tod:${players.join('|')}`;
			await storage.transaction(async (store) =>
				tick_stored(
					store,
					prefix,
					players,
					read_record(await store.get(`${prefix}:c`), players),
					Date.now()
				)
			);
		} catch (cause) {
			console.error('[TOD] tick unavailable', cause instanceof Error ? cause.name : 'unknown');
		}
	}
	await schedule_tod(storage);
}

function stored_object(value: unknown): Record<string, unknown> {
	if (!value || typeof value !== 'object' || Array.isArray(value))
		throw new Error('tod_bad_storage');
	return value as Record<string, unknown>;
}

function is_obj(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === 'object' && !Array.isArray(value);
}

function is_int(value: unknown, min = 0): value is number {
	return Number.isSafeInteger(value) && (value as number) >= min;
}

function is_stored_id(value: unknown): value is string {
	try {
		return typeof value === 'string' && normalize_tod_id(value) === value;
	} catch {
		return false;
	}
}

function is_pair_of(value: unknown, test: (item: unknown) => boolean): boolean {
	return Array.isArray(value) && value.length === 2 && value.every(test);
}

function is_book(value: unknown): value is TodBook {
	return is_obj(value) && is_int(value.n) && is_pair_of(value.w, (item) => is_int(item));
}

function is_streak(value: unknown): value is TodStreak {
	return (
		is_obj(value) &&
		is_int(value.n) &&
		is_int(value.d, -1) &&
		is_pair_of(value.a, (item) => is_int(item, -1)) &&
		is_int(value.f, -1)
	);
}

function confirmed(game: TodGame, a: readonly (number | null)[]): boolean {
	if (game.s === 'i') return a[game.a] !== null && a[other(game.a)] === null;
	if (game.s === 'x') return true;
	return a.every((time) => time !== null);
}

// games stored before custom cards existed have no game x, and turns no u
function upgrade_game(value: unknown): unknown {
	if (!is_obj(value) || (value.s !== 'p' && value.s !== 'o' && value.s !== 'f')) return value;
	const h = Array.isArray(value.h)
		? value.h.map((turn) => (is_obj(turn) && !('u' in turn) ? { ...turn, u: 0 } : turn))
		: value.h;
	return { ...value, x: 'x' in value ? value.x : null, h };
}

function read_record(value: unknown, players: readonly [string, string]): TodRecord | null {
	if (value === undefined) return null;
	const row = stored_object(value);
	if (row.z !== 3) return null;
	row.g = upgrade_game(row.g);
	if (
		!is_tod_game(row.g) ||
		row.g.p[0] !== players[0] ||
		row.g.p[1] !== players[1] ||
		!Array.isArray(row.a) ||
		row.a.length !== 2 ||
		!row.a.every((time) => time === null || is_int(time)) ||
		!confirmed(row.g, row.a) ||
		!is_int(row.d) ||
		!is_int(row.u) ||
		row.u < row.d ||
		!is_int(row.e) ||
		(row.l !== null && !is_stored_id(row.l)) ||
		(row.l === null ? row.e !== 0 : row.e === 0 || row.l === row.g.i) ||
		!is_book(row.b) ||
		(row.k !== null && !is_streak(row.k)) ||
		!is_pair_of(row.o ?? [true, true], (item) => typeof item === 'boolean')
	)
		throw new Error('tod_bad_storage');
	return { ...row, o: row.o ?? [true, true] } as unknown as TodRecord;
}

function read_receipt(value: unknown): TodReceipt | null {
	if (value === undefined) return null;
	const row = stored_object(value);
	if (
		!is_stored_id(row.u) ||
		typeof row.f !== 'string' ||
		!/^[0-9a-f]{64}$/.test(row.f) ||
		!is_stored_id(row.i) ||
		!is_int(row.v) ||
		!is_int(row.d)
	)
		throw new Error('tod_bad_storage');
	return row as unknown as TodReceipt;
}

function read_deck(value: unknown, ids: readonly string[]): TodDeck | null {
	if (!is_obj(value)) return null;
	if (
		value.v !== tod_deck_version ||
		!Array.isArray(value.o) ||
		value.o.length !== ids.length ||
		new Set(value.o).size !== ids.length ||
		!value.o.every((id) => typeof id === 'string' && ids.includes(id)) ||
		!is_int(value.c) ||
		value.c > value.o.length
	)
		return null;
	return value as unknown as TodDeck;
}

function random_index(limit: number): number {
	const range = 0x1_0000_0000;
	const ceiling = Math.floor(range / limit) * limit;
	const bytes = new Uint32Array(1);
	let value = ceiling;
	while (value >= ceiling) {
		crypto.getRandomValues(bytes);
		value = bytes[0];
	}
	return value % limit;
}

function shuffled_deck(ids: readonly string[], last: string | null): TodDeck {
	const order = [...ids];
	for (let index = order.length - 1; index > 0; index--) {
		const next = random_index(index + 1);
		[order[index], order[next]] = [order[next], order[index]];
	}
	if (last && order[0] === last) [order[0], order[1]] = [order[1], order[0]];
	return { v: tod_deck_version, o: order, c: 0 };
}

function next_deck(stored: TodDeck | null, ids: readonly string[]): TodDeck {
	if (stored && stored.c < stored.o.length) return stored;
	return shuffled_deck(ids, stored ? stored.o[stored.o.length - 1] : null);
}

function set_pair<T>(pair: readonly [T, T], p: TodPlayer, value: T): [T, T] {
	return p === 0 ? [value, pair[1]] : [pair[0], value];
}

function book_after(book: TodBook, game: TodGame, x: readonly TodEffect[]): TodBook {
	if (!('w' in game) || game.r === 'e' || !x.some((effect) => effect.k === 'f')) return book;
	return {
		n: book.n + 1,
		w: game.w === null ? book.w : set_pair(book.w, game.w, book.w[game.w] + 1)
	};
}

function notices_for(before: TodGame | null, after: TodGame): Notices {
	const out: [TodNotice | null, TodNotice | null] = [null, null];
	const color = 'c' in after ? after.c : null;
	const was = before?.s;
	if (after.s === 'i') out[other(after.a)] = { k: 'i' };
	else if (was === 'i' && after.s === 'p') out[after.f] = { k: 'j', c: color ?? undefined };
	else if (was === 'p' && after.s === 'o' && after.w !== null) {
		out[after.w] = { k: 'w' };
		out[other(after.w)] = { k: 'l' };
	} else if ((was === 'p' || was === 'o') && after.s === 'f') {
		out[0] = { k: 'f' };
		out[1] = { k: 'f' };
	} else {
		const actor = tod_actor(after);
		if (actor !== null && actor !== (before ? tod_actor(before) : null)) {
			const step = tod_step(after);
			if (after.s === 'o' && step === 'k') out[actor] = { k: 'o', c: color ?? undefined };
			else if ((step === 'k' || step === 'h' || step === 'r') && color)
				out[actor] = { k: 'c', c: color };
			else out[actor] = { k: 'z' };
		}
	}
	return out;
}

async function effect_messages(
	players: readonly [string, string],
	g: TodGame,
	x: readonly TodEffect[],
	actor: string,
	sealed: string,
	now: number
): Promise<Message[]> {
	if (!x.length) return [];
	if (!('w' in g)) throw new Error('tod_bad_effect');
	const out: Message[] = [];
	const c = players.join('|');
	for (const [index, effect] of x.entries()) {
		const d = now + index;
		if (effect.k === 't') {
			const turn = effect.t;
			out.push({
				s: 'm',
				id: await uuid_from(`tod:${g.i}:${turn.n}`),
				c,
				f: players[turn.p],
				t: players[other(turn.p)],
				x: turn.k === 'a' ? sealed : '',
				...(turn.m ? { im: turn.m } : {}),
				d,
				gd: {
					i: g.i,
					n: turn.n,
					k: turn.k,
					q: turn.q,
					c: turn.c,
					d: turn.d,
					z: turn.z,
					b: turn.b,
					l: g.l,
					u: turn.u
				}
			});
		} else if (effect.k === 'y' || effect.k === 'o') {
			out.push({
				s: 'm',
				id: await uuid_from(`tod:${g.i}:${effect.n}:${effect.k}`),
				c,
				f: players[effect.p],
				t: players[other(effect.p)],
				x: '',
				d,
				gd: { i: g.i, n: effect.n, k: effect.k, l: g.l }
			});
		} else if (effect.k === 'h') {
			out.push({
				s: 'm',
				id: await uuid_from(`tod:${g.i}:${effect.n}:h`),
				c,
				f: players[effect.p],
				t: players[other(effect.p)],
				x: effect.x ? sealed : '',
				d,
				gd: { i: g.i, n: effect.n, k: 'h' }
			});
		} else if (effect.k === 'e') {
			out.push({
				s: 'm',
				id: await uuid_from(`tod:${g.i}:${effect.n}:e`),
				c,
				f: players[effect.p],
				t: players[other(effect.p)],
				x: '',
				d,
				gd: { i: g.i, n: effect.n, k: 'e', e: effect.e }
			});
		} else {
			out.push({
				s: 'm',
				id: await uuid_from(`tod:${g.i}:result`),
				c,
				f: actor,
				t: players[actor === players[0] ? 1 : 0],
				x: '',
				d,
				gd: {
					i: g.i,
					n: 0,
					k: 'f',
					l: g.l,
					r: g.r ?? undefined,
					w: g.w === null ? null : players[g.w]
				}
			});
		}
	}
	return out;
}

async function persist_change(
	store: TodStore,
	prefix: string,
	players: readonly [string, string],
	before: TodRecord | null,
	next: TodRecord,
	x: readonly TodEffect[],
	sealed: string,
	actor: string,
	now: number
): Promise<void> {
	const game = next.g;
	if (before && before.g.i !== game.i) await store.put(`${prefix}:g:${before.g.i}`, before);
	if (game.s === 'f') await store.put(`${prefix}:g:${game.i}`, next);
	const due_key = `tod-due:${players.join('|')}`;
	const due = tod_due(game);
	if (due === null) await store.delete(due_key);
	else await store.put(due_key, due);
	await store.put(`${prefix}:c`, next);
	await store.put(`tod-out:${game.i}:${String(game.v).padStart(16, '0')}`, {
		e: { type: 't', p: players, i: game.i, v: game.v, d: now },
		m: await effect_messages(players, game, x, actor, sealed, now),
		n: notices_for(before?.g ?? null, game),
		s: false,
		x: [nerve_delta(x, 0), nerve_delta(x, 1)]
	} satisfies TodDelivery);
}

async function tick_stored(
	store: TodStore,
	prefix: string,
	players: readonly [string, string],
	record: TodRecord | null,
	now: number
): Promise<TodRecord | null> {
	if (!record) return null;
	const outcome = tick_tod(record.g, now);
	if (!outcome) return record;
	const next: TodRecord = {
		...record,
		g: outcome.g,
		u: now,
		b: book_after(record.b, outcome.g, outcome.x)
	};
	await persist_change(store, prefix, players, record, next, outcome.x, '', players[0], now);
	return next;
}

function reply(
	status: number,
	record: TodRecord | null,
	r: TodAcknowledgement | null,
	e: TodFault | null
): Response {
	return tod_http(status, {
		g: record?.g ?? null,
		r,
		e,
		s: Date.now(),
		b: record?.b ?? null,
		k: record?.k ?? null,
		x: record?.o ?? [true, true]
	});
}

function replay_tod(
	record: TodRecord | null,
	value: unknown,
	actor: string,
	fingerprint: string,
	now: number
): Response | null {
	const receipt = read_receipt(value);
	if (!receipt || !record) return null;
	if (receipt.i === record.g.i && receipt.v > record.g.v) throw new Error('tod_bad_storage');
	if (receipt.i !== record.g.i && (receipt.i !== record.l || now >= record.e)) return null;
	if (receipt.u !== actor || receipt.f !== fingerprint) return reply(409, record, null, 'c');
	return reply(200, record, { i: receipt.i, v: receipt.v }, null);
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

function needs_eligibility(command: TodAction, record: TodRecord | null): boolean {
	return (
		command.k === 'j' ||
		(command.k === 'i' && (!record || record.g.s === 'x' || record.g.s === 'f'))
	);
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

async function attempt(
	store: TodStore,
	prefix: string,
	game: TodGame,
	command: Exclude<TodAction, { k: 'i' | 'o' }>,
	actor: string,
	now: number
): Promise<{ out: Outcome; deck: readonly [string, TodDeck] | null }> {
	const base = { i: command.i, v: command.v, u: actor };
	switch (command.k) {
		case 'j':
			return { out: apply_tod(game, { ...base, k: 'j', c: command.c }, now), deck: null };
		case 'k': {
			if (!('c' in game) || game.c === null) throw new TodError('phase');
			const level = tod_round(game.n);
			if (game.x !== null) {
				const q: TodCard = {
					i: `${level}${game.c}${command.d}99`,
					l: level,
					c: game.c,
					k: command.d,
					y: 'a',
					x: game.x
				};
				return { out: apply_tod(game, { ...base, k: 'k', q }, now), deck: null };
			}
			// a forfeit is the last card of the game, so a rule for "your next answer" means nothing
			const forfeit = game.s === 'o';
			const key = `${prefix}:d:${level}${game.c}${command.d}${forfeit ? 'f' : ''}`;
			const ids = tod_cell(level, game.c, command.d)
				.filter((card) => !forfeit || card.y === 'a')
				.map((card) => card.i);
			const deck = next_deck(read_deck(await store.get(key), ids), ids);
			const card: TodCard | undefined = tod_card(deck.o[deck.c]);
			if (!card) throw new Error('tod_bad_deck');
			return {
				out: apply_tod(game, { ...base, k: 'k', q: card }, now),
				deck: [key, { ...deck, c: deck.c + 1 }]
			};
		}
		case 'a':
			return {
				out: apply_tod(game, { ...base, k: 'a', x: command.x, z: command.z, m: command.m }, now),
				deck: null
			};
		case 'c':
			return {
				out: apply_tod(game, { ...base, k: 'c', c: command.c, x: command.x ?? null }, now),
				deck: null
			};
		case 'h':
			return { out: apply_tod(game, { ...base, k: 'h', x: command.x }, now), deck: null };
		case 'r':
			return {
				out: apply_tod(
					game,
					{ ...base, k: 'r', r: command.r, ...(command.e === undefined ? {} : { e: command.e }) },
					now
				),
				deck: null
			};
		case 'd':
		case 'w':
		case 'e':
		case 's':
			return { out: apply_tod(game, { ...base, k: command.k }, now), deck: null };
	}
}

async function play(
	store: TodStore,
	prefix: string,
	players: readonly [string, string],
	record: TodRecord | null,
	command: TodAction,
	actor: string,
	now: number
): Promise<Play> {
	const index: TodPlayer = players[0] === actor ? 0 : 1;
	if (command.k === 'i') {
		if (record && record.g.s !== 'x' && record.g.s !== 'f') throw new TodError('phase');
		if (command.i !== (record?.g.i ?? null) || command.v !== (record?.g.v ?? 0))
			throw new TodError('stale');
		return {
			next: {
				z: 3,
				g: invite_tod(crypto.randomUUID(), actor, players[index === 0 ? 1 : 0]),
				a: set_pair<number | null>([null, null], index, now),
				d: now,
				u: now,
				l: record?.g.i ?? null,
				e: record ? now + receipt_window : 0,
				b: record?.b ?? { n: 0, w: [0, 0] },
				k: record?.k ?? null,
				o: record?.o ?? [true, true]
			},
			x: [],
			deck: null
		};
	}
	if (!record) throw new TodError('phase');
	if (command.k === 'o')
		return { next: { ...record, o: set_pair(record.o, index, command.o) }, x: [], deck: null };
	if (
		command.k === 'c' &&
		command.x !== undefined &&
		(record.g.s !== 'p' || record.b.n < tod_custom_after || !record.o[other(index)])
	)
		throw new TodError('denied');
	const { out, deck } = await attempt(store, prefix, record.g, command, actor, now);
	return {
		next: {
			...record,
			g: out.g,
			a: command.k === 'j' ? set_pair<number | null>(record.a, index, now) : record.a,
			u: now,
			b: book_after(record.b, out.g, out.x),
			k: command.k === 'a' || command.k === 's' ? bump_streak(record.k, index, now) : record.k
		},
		x: out.x,
		deck
	};
}

async function handle_tod(
	storage: DurableObjectStorage,
	env: QEnv,
	request: Request
): Promise<Response> {
	try {
		const players = parse_tod_pair(decodeURIComponent(new URL(request.url).pathname.slice(5)));
		const actor = normalize_tod_id(request.headers.get('x-tod-user'));
		if (!players.includes(actor)) return reply(403, null, null, 'd');
		if (request.method !== 'GET' && request.method !== 'POST') return reply(405, null, null, 'm');
		const prefix = `tod:${players.join('|')}`;
		const current_key = `${prefix}:c`;
		if (request.method === 'GET') {
			return await storage.transaction(async (store) =>
				reply(
					200,
					await tick_stored(
						store,
						prefix,
						players,
						read_record(await store.get(current_key), players),
						Date.now()
					),
					null,
					null
				)
			);
		}
		if (!request.headers.get('content-type')?.match(/^application\/json(?:\s*;|$)/i))
			return reply(400, null, null, 'b');
		const command = parse_tod_action(await request.json().catch(() => null));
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
		const before = read_record(await storage.get(current_key), players);
		const eligibility = needs_eligibility(command, before)
			? await eligible_tod(env, players, actor)
			: undefined;
		const sealed =
			(command.k === 'a' || command.k === 'h') && command.x
				? await encrypt_text(env, command.x)
				: '';

		return await storage.transaction(async (store) => {
			const now = Date.now();
			const values = await store.get<unknown>([current_key, receipt_key]);
			const record = await tick_stored(
				store,
				prefix,
				players,
				read_record(values.get(current_key), players),
				now
			);
			const replay = replay_tod(record, values.get(receipt_key), actor, fingerprint, now);
			if (replay) return replay;
			try {
				if (needs_eligibility(command, record) && eligibility === undefined)
					throw new TodError('stale');
				if (eligibility) return reply(eligibility.s, record, null, eligibility.e);
				const plan = await play(store, prefix, players, record, command, actor, now);
				let next = plan.next;
				if (next.l && now >= next.e) next = { ...next, l: null, e: 0 };
				if (command.k === 'i' || (record?.l && !next.l))
					await compact_receipts(store, prefix, next.g.i, next.l);
				if (command.k === 'o') await store.put(current_key, next);
				else await persist_change(store, prefix, players, record, next, plan.x, sealed, actor, now);
				const receipt: TodReceipt = {
					u: actor,
					f: fingerprint,
					i: next.g.i,
					v: next.g.v,
					d: now
				};
				await store.put({
					[receipt_key]: receipt,
					...(plan.deck ? { [plan.deck[0]]: plan.deck[1] } : {})
				});
				return reply(200, next, { i: receipt.i, v: receipt.v }, null);
			} catch (cause) {
				if (!(cause instanceof TodError)) throw cause;
				const failure = tod_failure(cause.k);
				return reply(failure.s, record, null, failure.e);
			}
		});
	} catch (cause) {
		if (cause instanceof TodError) {
			const failure = tod_failure(cause.k);
			return reply(failure.s, null, null, failure.e);
		}
		if (cause instanceof URIError) return reply(400, null, null, 'b');
		console.error('[TOD] storage unavailable', cause instanceof Error ? cause.name : 'unknown');
		return reply(503, null, null, 'u');
	}
}

export async function fetch_tod(
	storage: DurableObjectStorage,
	env: QEnv,
	request: Request
): Promise<Response> {
	const response = await handle_tod(storage, env, request);
	await schedule_tod(storage);
	return response;
}
