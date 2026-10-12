import {
	apply_seat,
	empty_seat,
	is_seat_record,
	parse_seat_action,
	SeatError,
	seat_level,
	seat_view,
	tick_seat,
	type SeatAction,
	type SeatContext,
	type SeatErrorCode,
	type SeatOutcome,
	type SeatRecord
} from '../../src/lib/seat';
import { seat_card, seat_cell, seat_deck_version } from '../../src/lib/data/seat_deck';
import { next_deck, read_deck, type TodDeck } from './deck_order';

type SeatStore = Pick<DurableObjectStorage, 'get' | 'put' | 'list'>;
type Call = Readonly<{ u: string; h: boolean; a: SeatAction | null }>; // viewer, spicy on, action; null on GET
type Step = Readonly<{ outcome: SeatOutcome; deck: readonly [string, TodDeck] | null }>;

const seat_key = 'seat';

function seat_status(code: SeatErrorCode): number {
	if (code === 'input' || code === 'text' || code === 'adult') return 400;
	if (code === 'member' || code === 'denied') return 403;
	return 409;
}

function random_below(limit: number): number {
	return crypto.getRandomValues(new Uint32Array(1))[0] % limit;
}

function read_query(url: URL): Call {
	const u = url.searchParams.get('u');
	if (!u) throw new SeatError('input');
	return { u, h: false, a: null };
}

function read_body(value: unknown): Call {
	if (!value || typeof value !== 'object') throw new SeatError('input');
	const row = value as Record<string, unknown>;
	if (typeof row.u !== 'string' || typeof row.h !== 'boolean') throw new SeatError('input');
	return { u: row.u, h: row.h, a: parse_seat_action(row.a) };
}

async function read_record(store: SeatStore): Promise<SeatRecord> {
	const value = await store.get(seat_key);
	return is_seat_record(value) ? value : empty_seat();
}

async function step(
	store: SeatStore,
	record: SeatRecord,
	call: Call,
	action: SeatAction,
	now: number
): Promise<Step> {
	let deck: TodDeck | null = null;
	let key = '';
	if (action.k === 'k' && record.s) {
		const level = seat_level(record.s.n);
		const ids = seat_cell(level, record.s.c, action.o).map((card) => card.i);
		key = `seat-deck:${level}${record.s.c}${action.o}`;
		deck = next_deck(
			read_deck(await store.get(key), ids, seat_deck_version),
			ids,
			seat_deck_version
		);
	}
	const ctx: SeatContext = {
		m: [...(await store.list<string>({ prefix: 'm:' })).keys()].map((key) => key.slice(2)),
		h: call.h,
		draw: () => {
			if (!deck) throw new Error('seat_no_deck');
			const card = seat_card(deck.o[deck.c]);
			if (!card) throw new Error('seat_bad_deck');
			return card;
		},
		pick: (uids) => uids[random_below(uids.length)],
		flip: () => (random_below(2) === 0 ? 'h' : 't')
	};
	const outcome = apply_seat(record, action, call.u, now, ctx);
	return { outcome, deck: deck ? [key, { ...deck, c: deck.c + 1 }] : null };
}

export async function handle_seat(
	storage: DurableObjectStorage,
	request: Request
): Promise<Response> {
	try {
		const call =
			request.method === 'GET'
				? read_query(new URL(request.url))
				: read_body(await request.json().catch(() => null));
		return await storage.transaction(async (store) => {
			const now = Date.now();
			const stored = await read_record(store);
			const tick = tick_seat(stored, now);
			const record = tick?.r ?? stored;
			if (tick) await store.put(seat_key, record);
			try {
				if (!call.a) return Response.json({ v: seat_view(record, call.u, now), x: tick?.x ?? [] });
				const { outcome, deck } = await step(store, record, call, call.a, now);
				await store.put(seat_key, outcome.r);
				if (deck) await store.put(deck[0], deck[1]);
				return Response.json({ v: seat_view(outcome.r, call.u, now), x: outcome.x });
			} catch (cause) {
				if (!(cause instanceof SeatError)) throw cause;
				return Response.json(
					{ e: cause.k, v: seat_view(record, call.u, now) },
					{ status: seat_status(cause.k) }
				);
			}
		});
	} catch (cause) {
		if (cause instanceof SeatError)
			return Response.json({ e: cause.k }, { status: seat_status(cause.k) });
		console.error('[SEAT] unavailable', cause instanceof Error ? cause.name : 'unknown');
		return Response.json({ e: 'u' }, { status: 503 });
	}
}
