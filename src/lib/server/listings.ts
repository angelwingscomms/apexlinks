import { fail, redirect, type Cookies, type RequestEvent } from '@sveltejs/kit';
import { C, L, V, ensure, eq, f, new_id, type QEnv } from './qdrant';
import {
	hybrid_search,
	remove_col,
	retrieve_many_col,
	retrieve_one_col,
	scroll_col,
	set_payload_col,
	upsert_col
} from './turso';
import { embed, type AiEnv } from './or';
import { catch_up, listing_text, stale } from './vectors';
import { guard } from './rl';
import { here_of } from './here';
import { coarse, type Spot } from '$lib/near';
import { noun, type Kind } from '$lib/links';
import { intl } from '$lib/phone';
import { MAX_PHOTOS } from '$lib/photo';
import { valid_photo, drop_photos } from './photos';
import { assert_session_current } from './hub_client';
import { edge, edge_drop } from './edge';
import { clean, type Options } from '$lib/options';

// Every product and service is one point in one collection: buyers think in needs, not in
// which shelf a thing sits on, so one search, one form and one ranking serve both.
export type Listing = Options & {
	u: string; // owner uid
	k: Kind; // p product, s service
	n: string; // title
	a: string; // description
	pa?: number; // price
	cu?: string; // ISO currency of pa
	g?: Spot; // where it is, rounded to about a kilometre
	pl?: string; // place name shown beside the distance
	r?: true; // works remotely, or ships
	ph?: string[]; // photo ids, cover first; served at /img/<id>
	wa?: string; // WhatsApp number, international digits; only on the listing's own page
	d: number; // created, ms
	es?: number; // when the text changed, 0 once embedded (vectors.ts)
	em?: string; // the model that embedded it
};

export type ListingView = Listing & {
	i: string; // listing id
	h: string; // owner's current handle
	sc: number | null; // similarity/RRF score to the search; null in the newest-first list
};

export class ListingError extends Error {
	constructor(
		public c: number,
		message: string
	) {
		super(message);
	}
}

const LIMIT = 24;
export const MAX_MANY = 20;
const valid_id = (id: string) => /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id);
const embedded = (v: number[]) => v.some((x) => x !== 0);
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const json = (v: unknown): unknown => {
	try {
		return JSON.parse(str(v));
	} catch {
		return null;
	}
};

async function handles(env: QEnv, uids: string[]): Promise<Map<string, string>> {
	if (!uids.length) return new Map();
	const users = await retrieve_many_col(env, C, uids);
	return new Map(
		users
			.filter((p) => p.payload?.s === 'u' && typeof p.payload.u === 'string')
			.map((p) => [String(p.id), String(p.payload!.u)])
	);
}

async function owned(env: QEnv, uid: string, id: string): Promise<Listing> {
	if (!valid_id(id)) throw new ListingError(404, 'listing not found');
	await ensure(env);
	const point = await retrieve_one_col(env, L, id);
	const p = point?.payload as Listing | undefined;
	if (!p) throw new ListingError(404, 'listing not found');
	if (p.u !== uid) throw new ListingError(403, 'only the owner can change this listing');
	return p;
}

type Hit = { id: string | number; payload?: Record<string, unknown> | null; score?: number };

// a number in every search answer would hand scrapers a phone book; it shows on the listing alone
async function views(env: QEnv, hits: Hit[], full = false): Promise<ListingView[]> {
	const rows = hits.map((h) => {
		const { wa, ...p } = h.payload as Listing;
		return { i: String(h.id), p: (full && wa ? { ...p, wa } : p) as Listing, sc: h.score ?? null };
	});
	const owners = await handles(env, [...new Set(rows.map((r) => r.p.u))]);
	return rows
		.filter((r) => owners.has(r.p.u))
		.map((r) => ({ ...r.p, i: r.i, h: owners.get(r.p.u)!, sc: r.sc }));
}

/** the checked payload a form describes, or a ListingError naming the first problem */
export function parse(
	uid: string,
	f: Record<string, unknown>,
	country?: string | null
): Omit<Listing, 'd'> {
	const k = f.k === 'p' || f.k === 's' ? f.k : null;
	const n = str(f.n);
	const a = str(f.a);
	const o = k === 'p' ? clean(json(f.op)) : {};
	const raw = str(f.pa).replace(/[,\s]/g, '');
	// prices typed only beside the sizes still give the product one: the lowest
	const pa = raw ? Number(raw) : o.sp ? Math.min(...Object.values(o.sp)) : undefined;
	const cu = str(f.cu).toUpperCase();
	const lat = Number(str(f.lat) || NaN);
	const lon = Number(str(f.lon) || NaN);
	const g =
		Math.abs(lat) <= 90 && Math.abs(lon) <= 180
			? { lat: coarse(lat), lon: coarse(lon) }
			: undefined;
	const pl = str(f.pl).slice(0, 80);
	const r = f.r === 'on' || f.r === 'true' ? (true as const) : undefined;
	const ph = [...new Set(str(f.ph).split(',').filter(Boolean))];
	const wa_raw = str(f.wa);
	const wa = wa_raw ? intl(wa_raw, country) : '';
	if (!k) throw new ListingError(400, 'choose product or service');
	if (!n || n.length > 80) throw new ListingError(400, 'add a title of 1–80 characters');
	if (a.length > 2000) throw new ListingError(400, 'keep the description under 2000 characters');
	if (pa !== undefined && !(pa >= 0 && pa <= 1e12))
		throw new ListingError(400, 'price must be a number');
	if (pa !== undefined && !/^[A-Z]{3}$/.test(cu)) throw new ListingError(400, 'choose a currency');
	if (!g && !r) throw new ListingError(400, 'add where it is, or switch on remote');
	if (ph.length > MAX_PHOTOS || ph.some((id) => !valid_photo(uid, id)))
		throw new ListingError(400, `add up to ${MAX_PHOTOS} photos`);
	if (wa_raw && !wa)
		throw new ListingError(400, 'add your WhatsApp number with its country code, like +234…');
	return {
		u: uid,
		k,
		n,
		a,
		...(pa !== undefined && { pa, cu }),
		...(g && { g, ...(pl && { pl }) }),
		...(r && { r }),
		...(ph.length && { ph }),
		...(wa && { wa }),
		...o
	};
}

export const listings = {
	/** newest first, or hybrid vector+FTS5 closest in meaning to q; `vec` skips the embedding when the caller has one */
	async list(
		env: AiEnv,
		{
			q = '',
			vec,
			k,
			by,
			min_price,
			max_price,
			geo,
			limit = LIMIT
		}: {
			q?: string;
			vec?: number[];
			k?: Kind;
			by?: string;
			min_price?: number;
			max_price?: number;
			geo?: { lat: number; lng: number; radius_km: number };
			limit?: number;
		} = {}
	) {
		if (q.length > 200) throw new ListingError(400, 'search must be 200 characters or less');
		const must = [...(k ? [eq('k', k)] : []), ...(by ? [eq('u', by)] : [])];
		const filter = must.length ? f(...must) : undefined;
		if (!q) {
			const points = await scroll_col(env, L, filter, limit, undefined, {
				key: 'd',
				direction: 'desc'
			});
			return views(env, points);
		}
		const vector = vec ?? (await embed(env, q, 'q'));
		const hits = await hybrid_search(env, {
			collection: L,
			query_text: q,
			query_vector: embedded(vector) ? vector : undefined,
			kind: k,
			by,
			min_price,
			max_price,
			geo,
			limit
		});
		return views(env, hits);
	},

	/** one listing with its owner's handle, or null when it is gone or its owner is */
	async get(env: QEnv, id: string): Promise<ListingView | null> {
		if (!valid_id(id)) return null;
		const point = await retrieve_one_col(env, L, id);
		return point ? ((await views(env, [point], true))[0] ?? null) : null;
	},

	/** the stored embedding of a listing, for matching it against what people asked for */
	async vector(env: QEnv, id: string): Promise<number[] | null> {
		if (!valid_id(id)) return null;
		await ensure(env);
		const p = await retrieve_one_col(env, L, id, true);
		const v = (p?.vector as Record<string, number[]> | undefined)?.[V];
		return v && embedded(v) ? v : null;
	},

	/** the WhatsApp number on someone's newest listing, to fill in their next one */
	async last_wa(env: QEnv, uid: string): Promise<string> {
		await ensure(env);
		const points = await scroll_col(env, L, f(eq('u', uid)), 20);
		const rows = points.map((p) => p.payload as Pick<Listing, 'wa' | 'd'>);
		return rows.filter((p) => p.wa).sort((a, b) => b.d - a.d)[0]?.wa ?? '';
	},

	/** what someone's newest listing says about them, to fill in their next one */
	async last(env: QEnv, uid: string): Promise<Partial<Listing>> {
		const points = await scroll_col(env, L, f(eq('u', uid)), 20, undefined, {
			key: 'd',
			direction: 'desc'
		});
		const rows = points.map((p) => p.payload as Listing);
		const sized = rows.find((p) => p.sz) ?? {};
		return { ...rows[0], wa: rows.find((p) => p.wa)?.wa, sz: (sized as Options).sz };
	},

	/** creates or updates; returns the listing's id */
	async save(
		env: AiEnv,
		uid: string,
		form: Record<string, unknown>,
		{ country, bucket }: { country?: string | null; bucket?: MediaBucket } = {}
	): Promise<string> {
		const l = parse(uid, form, country);
		const id = str(form.i);
		const current = id ? await owned(env, uid, id) : null;
		const point = id || new_id();
		// an app from before sizes and colours sends none: that is not a wish to remove them
		if (current && l.k === 'p' && form.op === undefined) Object.assign(l, clean(current));
		const changed = !current || listing_text(current) !== listing_text(l);
		const payload = {
			...l,
			d: current?.d ?? Date.now(),
			...(changed ? stale() : { es: current.es ?? 0, em: current.em })
		};
		await ensure(env);
		// an edit leaves the old vector searchable until the new text is embedded
		await upsert_col(env, L, [{ id: point, payload }]);
		const gone = (current?.ph ?? []).filter((p) => !l.ph?.includes(p));
		if (gone.length) await drop_photos(bucket, uid, gone);
		return point;
	},

	/** posts several at once: `items` differ, `form` is what they share. All of them, or none */
	async save_many(
		env: AiEnv,
		uid: string,
		form: Record<string, unknown>,
		items: unknown,
		country?: string | null
	): Promise<string[]> {
		if (!Array.isArray(items) || !items.length) throw new ListingError(400, 'add a photo first');
		if (items.length > MAX_MANY)
			throw new ListingError(400, `add up to ${MAX_MANY} things at a time`);
		const now = Date.now();
		const points = items.map((it, i) => {
			const { n, pa, ph } = (it ?? {}) as Record<string, unknown>;
			try {
				// the first one picked comes first in the shop, which shows the newest first
				const l = parse(uid, { ...form, n, pa, ph }, country);
				return { id: new_id(), payload: { ...l, d: now - i, ...stale() } };
			} catch (cause) {
				if (!(cause instanceof ListingError)) throw cause;
				throw new ListingError(cause.c, `${str(n) || `number ${i + 1}`}: ${cause.message}`);
			}
		});
		await ensure(env);
		await upsert_col(env, L, points);
		return points.map((p) => p.id);
	},

	/** the owner says which choices are gone; returns what is stored */
	async stock(env: QEnv, uid: string, id: string, so: unknown): Promise<string[]> {
		const l = await owned(env, uid, id);
		const next = clean({ ...l, so }).so ?? [];
		await set_payload_col(env, L, id, { so: next });
		return next;
	},

	async remove(env: AiEnv, uid: string, id: string, bucket?: MediaBucket): Promise<void> {
		const l = await owned(env, uid, id);
		await remove_col(env, L, [id]);
		await drop_photos(bucket, uid, l.ph ?? []);
	}
};

/** what a card shows of a listing: two lines of the description, not all 2000 characters */
export const card = (l: ListingView): ListingView =>
	l.a.length > 240 ? { ...l, a: l.a.slice(0, 240) } : l;

// after someone changes a listing: drop the kept shelves, and change a cookie so their own
// browser stops reusing the pages it saved (every page varies on cookie)
async function changed(cookies: Cookies, id: string) {
	await edge_drop('latest', 'shelf/p', 'shelf/s', `listing/${id}`);
	cookies.set('fresh', Date.now().toString(36), { path: '/', maxAge: 300, sameSite: 'lax' });
}

const message = (cause: unknown, fallback: string) =>
	cause instanceof ListingError ? cause.message : fallback;
const code = (cause: unknown) => (cause instanceof ListingError ? cause.c : 503);

/** the browse page behind /products and /services: one kind, newest or closest in meaning */
export function listing_routes(k: Kind, env: AiEnv) {
	return async ({ url, cookies, platform, locals, setHeaders }: RequestEvent) => {
		const q = (url.searchParams.get('q') ?? '').trim();
		const here = here_of(cookies, platform);
		try {
			const l = q
				? (await listings.list(env, { q, k })).map(card)
				: await edge(`shelf/${k}`, locals.bg, async () =>
						(await listings.list(env, { k })).map(card)
					);
			setHeaders({ 'cache-control': q ? 'private, no-store' : 'private, max-age=60' });
			return { l, q, e: '', here };
		} catch (cause) {
			setHeaders({ 'cache-control': 'private, no-store' });
			return {
				l: [],
				q,
				e: message(cause, `${noun(k)}s are unavailable. try again shortly.`),
				here
			};
		}
	};
}

/** the save and remove actions; a saved listing opens on its own page, ready to share */
export function listing_actions(env: AiEnv) {
	return {
		save: async ({ locals, platform, request, cookies }: RequestEvent) => {
			if (!locals.user || locals.user.is_device)
				return fail(401, { e: 'sign in to list something' });
			await assert_session_current(env, locals.x2_ws, locals.user, locals.session_v ?? 0);
			await guard(platform, 'RL_POST', locals.user.id);
			const form = Object.fromEntries(await request.formData());
			let id: string;
			try {
				id = await listings.save(env, locals.user.id, form, {
					country: locals.geo?.country,
					bucket: platform?.env?.MEDIA
				});
			} catch (cause) {
				return fail(code(cause), { e: message(cause, 'could not save your listing. try again.') });
			}
			// makes it searchable now when the model has room; the listing is saved either way
			await catch_up(env);
			await changed(cookies, id);
			throw redirect(303, `/${noun(form.k as Kind)}s/${id}`);
		},
		save_many: async ({ locals, platform, request, cookies }: RequestEvent) => {
			if (!locals.user || locals.user.is_device)
				return fail(401, { e: 'sign in to list something' });
			await assert_session_current(env, locals.x2_ws, locals.user, locals.session_v ?? 0);
			await guard(platform, 'RL_POST', locals.user.id);
			const form = Object.fromEntries(await request.formData());
			let ids: string[];
			try {
				ids = await listings.save_many(
					env,
					locals.user.id,
					form,
					json(form.items),
					locals.geo?.country
				);
			} catch (cause) {
				return fail(code(cause), { e: message(cause, 'could not save them. try again.') });
			}
			await catch_up(env);
			await changed(cookies, ids[0]);
			const name = (await handles(env, [locals.user.id]).catch(() => null))?.get(locals.user.id);
			throw redirect(303, name ? `/@${name}` : '/me');
		},
		/** what is sold out, saved as the owner taps */
		stock: async ({ locals, platform, request, cookies }: RequestEvent) => {
			if (!locals.user) return fail(401, { e: 'sign in first' });
			await assert_session_current(env, locals.x2_ws, locals.user, locals.session_v ?? 0);
			await guard(platform, 'RL_SEND', locals.user.id);
			const form = Object.fromEntries(await request.formData());
			const id = str(form.i);
			try {
				const so = await listings.stock(env, locals.user.id, id, json(form.so));
				await changed(cookies, id);
				return { so };
			} catch (cause) {
				return fail(code(cause), { e: message(cause, 'could not save that. try again.') });
			}
		},
		/** the owner sends this listing to everyone who asked for it */
		tell: async ({ locals, platform, request }: RequestEvent) => {
			if (!locals.user || locals.user.is_device) return fail(401, { e: 'sign in first' });
			await assert_session_current(env, locals.x2_ws, locals.user, locals.session_v ?? 0);
			await guard(platform, 'RL_POST', locals.user.id);
			const l = await listings
				.get(env, String((await request.formData()).get('i') ?? ''))
				.catch(() => null);
			if (!l || l.u !== locals.user.id) return fail(403, { e: 'only the owner can send this' });
			const { tell } = await import('./wants');
			return { told: await tell(env, locals.x2_ws, locals.user, l) };
		},
		remove: async ({ locals, platform, request, cookies }: RequestEvent) => {
			if (!locals.user) return fail(401, { e: 'sign in to manage your listings' });
			await assert_session_current(env, locals.x2_ws, locals.user, locals.session_v ?? 0);
			await guard(platform, 'RL_POST', locals.user.id);
			const id = String((await request.formData()).get('i') ?? '');
			try {
				await listings.remove(env, locals.user.id, id, platform?.env?.MEDIA);
			} catch (cause) {
				return fail(code(cause), {
					e: message(cause, 'could not remove your listing. try again.')
				});
			}
			await changed(cookies, id);
			throw redirect(303, '/');
		}
	};
}
