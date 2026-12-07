import { fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { C, DIM, L, V, new_id, qc, type QEnv } from './qdrant';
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

// Every product and service is one point in one collection: buyers think in needs, not in
// which shelf a thing sits on, so one search, one form and one ranking serve both.
export type Listing = {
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
	sc: number | null; // cosine similarity to the search; null in the newest-first list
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
const valid_id = (id: string) => /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id);
const embedded = (v: number[]) => v.some((x) => x !== 0);
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

// created on first use; a failed attempt is retried by the next request
let ready: Promise<void> | undefined;

function provision(env: QEnv): Promise<void> {
	ready ??= (async () => {
		const c = await qc(env);
		if (!(await c.collectionExists(L)).exists) {
			await c
				.createCollection(L, { vectors: { [V]: { size: DIM, distance: 'Cosine' } } })
				.catch(() => {});
		}
		await Promise.all([
			c.createPayloadIndex(L, { field_name: 'd', field_schema: 'integer' }).catch(() => {}),
			c.createPayloadIndex(L, { field_name: 'k', field_schema: 'keyword' }).catch(() => {}),
			c.createPayloadIndex(L, { field_name: 'u', field_schema: 'keyword' }).catch(() => {}),
			c.createPayloadIndex(L, { field_name: 'em', field_schema: 'keyword' }).catch(() => {}),
			c.createPayloadIndex(L, { field_name: 'es', field_schema: 'integer' }).catch(() => {})
		]);
	})();
	ready.catch(() => (ready = undefined));
	return ready;
}

async function client(env: QEnv) {
	await provision(env);
	return qc(env);
}

async function handles(env: QEnv, uids: string[]): Promise<Map<string, string>> {
	if (!uids.length) return new Map();
	const users = await (
		await qc(env)
	).retrieve(C, { ids: uids, with_payload: true, with_vector: false });
	return new Map(
		users
			.filter((p) => p.payload?.s === 'u' && typeof p.payload.u === 'string')
			.map((p) => [String(p.id), String(p.payload!.u)])
	);
}

async function owned(env: QEnv, uid: string, id: string): Promise<Listing> {
	if (!valid_id(id)) throw new ListingError(404, 'listing not found');
	const [point] = await (
		await client(env)
	).retrieve(L, { ids: [id], with_payload: true, with_vector: false });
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
	const raw = str(f.pa).replace(/[,\s]/g, '');
	const pa = raw ? Number(raw) : undefined;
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
	if (!a || a.length > 2000) throw new ListingError(400, 'add a description of 1–2000 characters');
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
		...(wa && { wa })
	};
}

export const listings = {
	/** newest first, or closest in meaning to q; `vec` skips the embedding when the caller has one */
	async list(
		env: AiEnv,
		{
			q = '',
			vec,
			k,
			by,
			limit = LIMIT
		}: { q?: string; vec?: number[]; k?: Kind; by?: string; limit?: number } = {}
	) {
		if (q.length > 200) throw new ListingError(400, 'search must be 200 characters or less');
		const c = await client(env);
		const must = [
			...(k ? [{ key: 'k', match: { value: k } }] : []),
			...(by ? [{ key: 'u', match: { value: by } }] : [])
		];
		const filter = must.length ? { must } : undefined;
		if (!q)
			return views(
				env,
				(
					await c.scroll(L, {
						filter,
						order_by: { key: 'd', direction: 'desc' },
						limit,
						with_payload: true,
						with_vector: false
					})
				).points
			);
		const vector = vec ?? (await embed(env, q, 'q'));
		if (!embedded(vector))
			throw new ListingError(503, 'search is unavailable right now. try again shortly.');
		return views(
			env,
			await c.search(L, { vector: { name: V, vector }, filter, limit, with_payload: true })
		);
	},

	/** one listing with its owner's handle, or null when it is gone or its owner is */
	async get(env: QEnv, id: string): Promise<ListingView | null> {
		if (!valid_id(id)) return null;
		const point = (
			await (await client(env)).retrieve(L, { ids: [id], with_payload: true, with_vector: false })
		)[0];
		return point ? ((await views(env, [point], true))[0] ?? null) : null;
	},

	/** the stored embedding of a listing, for matching it against what people asked for */
	async vector(env: QEnv, id: string): Promise<number[] | null> {
		if (!valid_id(id)) return null;
		const [p] = await (
			await client(env)
		).retrieve(L, { ids: [id], with_payload: false, with_vector: [V] });
		const v = (p?.vector as Record<string, number[]> | undefined)?.[V];
		return v && embedded(v) ? v : null;
	},

	/** the WhatsApp number on someone's newest listing, to fill in their next one */
	async last_wa(env: QEnv, uid: string): Promise<string> {
		const { points } = await (
			await client(env)
		).scroll(L, {
			filter: { must: [{ key: 'u', match: { value: uid } }] },
			limit: 20,
			with_payload: ['wa', 'd'],
			with_vector: false
		});
		const rows = points.map((p) => p.payload as Pick<Listing, 'wa' | 'd'>);
		return rows.filter((p) => p.wa).sort((a, b) => b.d - a.d)[0]?.wa ?? '';
	},

	/** creates or updates; returns the listing's id */
	async save(
		env: AiEnv,
		uid: string,
		f: Record<string, unknown>,
		{ country, bucket }: { country?: string | null; bucket?: MediaBucket } = {}
	): Promise<string> {
		const l = parse(uid, f, country);
		const id = str(f.i);
		const current = id ? await owned(env, uid, id) : null;
		const point = id || new_id();
		const changed = !current || listing_text(current) !== listing_text(l);
		const payload = {
			...l,
			d: current?.d ?? Date.now(),
			...(changed ? stale() : { es: current.es ?? 0, em: current.em })
		};
		const c = await client(env);
		// an edit leaves the old vector searchable until the new text is embedded
		if (current) await c.overwritePayload(L, { wait: true, points: [point], payload });
		else await c.upsert(L, { wait: true, points: [{ id: point, vector: {}, payload }] });
		const gone = (current?.ph ?? []).filter((p) => !l.ph?.includes(p));
		if (gone.length) await drop_photos(bucket, uid, gone);
		return point;
	},

	async remove(env: AiEnv, uid: string, id: string, bucket?: MediaBucket): Promise<void> {
		const l = await owned(env, uid, id);
		await (await client(env)).delete(L, { wait: true, points: [id] });
		await drop_photos(bucket, uid, l.ph ?? []);
	}
};

const message = (cause: unknown, fallback: string) =>
	cause instanceof ListingError ? cause.message : fallback;
const code = (cause: unknown) => (cause instanceof ListingError ? cause.c : 503);

/** the browse page behind /products and /services: one kind, newest or closest in meaning */
export function listing_routes(k: Kind, env: AiEnv) {
	return async ({ url, cookies, platform, setHeaders }: RequestEvent) => {
		setHeaders({ 'cache-control': 'private, no-store' });
		const q = (url.searchParams.get('q') ?? '').trim();
		const here = here_of(cookies, platform);
		try {
			return { l: await listings.list(env, { q, k }), q, e: '', here };
		} catch (cause) {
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
		save: async ({ locals, platform, request }: RequestEvent) => {
			if (!locals.user || locals.user.is_device)
				return fail(401, { e: 'sign in to list something' });
			await assert_session_current(env, locals.x2_ws, locals.user, locals.session_v ?? 0);
			await guard(platform, 'RL_POST', locals.user.id);
			const f = Object.fromEntries(await request.formData());
			let id: string;
			try {
				id = await listings.save(env, locals.user.id, f, {
					country: locals.geo?.country,
					bucket: platform?.env?.MEDIA
				});
			} catch (cause) {
				return fail(code(cause), { e: message(cause, 'could not save your listing. try again.') });
			}
			// makes it searchable now when the model has room; the listing is saved either way
			await catch_up(env);
			throw redirect(303, `/${noun(f.k as Kind)}s/${id}`);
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
		remove: async ({ locals, platform, request }: RequestEvent) => {
			if (!locals.user) return fail(401, { e: 'sign in to manage your listings' });
			await assert_session_current(env, locals.x2_ws, locals.user, locals.session_v ?? 0);
			await guard(platform, 'RL_POST', locals.user.id);
			try {
				await listings.remove(
					env,
					locals.user.id,
					String((await request.formData()).get('i') ?? ''),
					platform?.env?.MEDIA
				);
			} catch (cause) {
				return fail(code(cause), {
					e: message(cause, 'could not remove your listing. try again.')
				});
			}
			throw redirect(303, '/');
		}
	};
}
