import { fail, type RequestEvent } from '@sveltejs/kit';
import { C, DIM, V, new_id, qc, type QEnv } from './qdrant';
import { embed, type AiEnv } from './or';
import { guard } from './rl';

// One store per Qdrant collection. A listing is one point: its vector is the embedding of its
// title, description and price, and its payload is the owner and the text shown back.
export type Listing = {
	u: string; // owner uid
	n: string; // title
	a: string; // description
	p: string; // price or terms, optional
	d: number; // created, ms
};

export type ListingView = {
	i: string; // listing id
	u: string; // owner uid
	h: string; // owner's current handle
	n: string;
	a: string;
	p: string;
	d: number;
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
const embed_text = (n: string, a: string, p: string) =>
	`${n}. ${a}${p ? ` price or terms: ${p}` : ''}`;
const embedded = (v: number[]) => v.some((x) => x !== 0);

// collections are created on first use; a failed attempt is retried by the next request
const ready = new Map<string, Promise<void>>();

function provision(env: QEnv, collection: string): Promise<void> {
	let p = ready.get(collection);
	if (!p) {
		p = (async () => {
			const c = await qc(env);
			if (!(await c.collectionExists(collection)).exists) {
				await c
					.createCollection(collection, { vectors: { [V]: { size: DIM, distance: 'Cosine' } } })
					.catch(() => {});
			}
			await c
				.createPayloadIndex(collection, { field_name: 'd', field_schema: 'integer' })
				.catch(() => {});
		})();
		ready.set(collection, p);
		p.catch(() => ready.delete(collection));
	}
	return p;
}

export function listing_store(collection: string, noun: string) {
	async function client(env: QEnv) {
		await provision(env, collection);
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
		if (!valid_id(id)) throw new ListingError(404, `${noun} not found`);
		const [point] = await (
			await client(env)
		).retrieve(collection, { ids: [id], with_payload: true, with_vector: false });
		const p = point?.payload as Listing | undefined;
		if (!p) throw new ListingError(404, `${noun} not found`);
		if (p.u !== uid) throw new ListingError(403, `only the owner can change this ${noun}`);
		return p;
	}

	return {
		/** `vec` skips the embedding when the caller already has one for q */
		async list(env: AiEnv, q = '', vec?: number[], limit = LIMIT): Promise<ListingView[]> {
			if (q.length > 200) throw new ListingError(400, 'search must be 200 characters or less');
			const c = await client(env);
			let hits: { id: string | number; payload?: Record<string, unknown> | null; score?: number }[];
			if (q) {
				const vector = vec ?? (await embed(env, q, 'q'));
				if (!embedded(vector))
					throw new ListingError(503, 'search is unavailable right now. try again shortly.');
				hits = await c.search(collection, {
					vector: { name: V, vector },
					limit,
					with_payload: true
				});
			} else {
				hits = (
					await c.scroll(collection, {
						order_by: { key: 'd', direction: 'desc' },
						limit,
						with_payload: true,
						with_vector: false
					})
				).points;
			}
			const rows = hits.map((h) => ({
				id: String(h.id),
				p: h.payload as Listing,
				sc: h.score ?? null
			}));
			const owners = await handles(env, [...new Set(rows.map((r) => r.p.u))]);
			return rows
				.filter((r) => owners.has(r.p.u))
				.map((r) => ({
					i: r.id,
					u: r.p.u,
					h: owners.get(r.p.u)!,
					n: r.p.n,
					a: r.p.a,
					p: r.p.p,
					d: r.p.d,
					sc: r.sc
				}));
		},

		/** one listing with its owner's handle, or null when it is gone or its owner is */
		async get(env: QEnv, id: string): Promise<ListingView | null> {
			if (!valid_id(id)) return null;
			const [point] = await (
				await client(env)
			).retrieve(collection, { ids: [id], with_payload: true, with_vector: false });
			const p = point?.payload as Listing | undefined;
			if (!p) return null;
			const h = (await handles(env, [p.u])).get(p.u);
			return h ? { i: id, u: p.u, h, n: p.n, a: p.a, p: p.p, d: p.d, sc: null } : null;
		},

		async save(
			env: AiEnv,
			uid: string,
			fields: { i?: unknown; n?: unknown; a?: unknown; p?: unknown }
		): Promise<void> {
			const n = typeof fields.n === 'string' ? fields.n.trim() : '';
			const a = typeof fields.a === 'string' ? fields.a.trim() : '';
			const p = typeof fields.p === 'string' ? fields.p.trim() : '';
			const id = typeof fields.i === 'string' ? fields.i : '';
			if (!n || n.length > 80) throw new ListingError(400, 'add a title of 1–80 characters');
			if (!a || a.length > 2000)
				throw new ListingError(400, 'add a description of 1–2000 characters');
			if (p.length > 80) throw new ListingError(400, 'price must be 80 characters or less');
			const current = id ? await owned(env, uid, id) : null;
			const vector = await embed(env, embed_text(n, a, p), 'p');
			if (!embedded(vector))
				throw new ListingError(503, `could not save your ${noun} right now. try again.`);
			await (
				await client(env)
			).upsert(collection, {
				wait: true,
				points: [
					{
						id: id || new_id(),
						vector: { [V]: vector },
						payload: { u: uid, n, a, p, d: current?.d ?? Date.now() }
					}
				]
			});
		},

		async remove(env: AiEnv, uid: string, id: string): Promise<void> {
			await owned(env, uid, id);
			await (await client(env)).delete(collection, { wait: true, points: [id] });
		}
	};
}

type Store = ReturnType<typeof listing_store>;

/** the load and form actions shared by every listing page; the page only names its store */
export function listing_routes(store: Store, noun: string, env: AiEnv) {
	const load = async ({
		url,
		setHeaders
	}: {
		url: URL;
		setHeaders: (headers: Record<string, string>) => void;
	}) => {
		setHeaders({ 'cache-control': 'private, no-store' });
		const q = (url.searchParams.get('q') ?? '').trim();
		try {
			return { l: await store.list(env, q), q, e: '' };
		} catch (cause) {
			return {
				l: [],
				q,
				e:
					cause instanceof ListingError
						? cause.message
						: `${noun}s are unavailable. try again shortly.`
			};
		}
	};

	const actions = {
		save: async ({ locals, platform, request }: RequestEvent) => {
			if (!locals.user) return fail(401, { e: `sign in to offer a ${noun}` });
			await guard(platform, 'RL_POST', locals.user.id);
			const fields = await request.formData();
			try {
				await store.save(env, locals.user.id, {
					i: fields.get('i'),
					n: fields.get('n'),
					a: fields.get('a'),
					p: fields.get('p')
				});
				return { ok: true };
			} catch (cause) {
				return fail(cause instanceof ListingError ? cause.c : 503, {
					e:
						cause instanceof ListingError
							? cause.message
							: `could not save your ${noun}. try again.`
				});
			}
		},
		remove: async ({ locals, platform, request }: RequestEvent) => {
			if (!locals.user) return fail(401, { e: `sign in to manage your ${noun}s` });
			await guard(platform, 'RL_POST', locals.user.id);
			try {
				await store.remove(env, locals.user.id, String((await request.formData()).get('i') ?? ''));
				return { ok: true };
			} catch (cause) {
				return fail(cause instanceof ListingError ? cause.c : 503, {
					e:
						cause instanceof ListingError
							? cause.message
							: `could not remove your ${noun}. try again.`
				});
			}
		}
	};

	return { load, actions };
}
