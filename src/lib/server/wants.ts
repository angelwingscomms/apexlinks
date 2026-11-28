import { DIM, V, W, qc, uuid_from, type QEnv } from './qdrant';
import { stale } from './vectors';
import { send_msg } from './chat';
import { deliver_dm } from './msg_relay';
import { listings, type ListingView } from './listings';
import { km, type Spot } from '$lib/near';
import { listing_path } from '$lib/links';
import { ORIGIN } from '$lib/seo';

// A want is a search that found nothing close, saved so the asker hears when someone lists
// it. Buyers get an answer instead of a dead end; sellers see proof that people are waiting.
export type Want = {
	u: string; // who asked
	q: string; // what they typed
	g?: Spot; // where they were, about a kilometre
	pl?: string; // that place's name
	d: number; // asked, ms
	o?: string[]; // listing ids already sent to them
	es?: number; // when it was asked, 0 once embedded (vectors.ts)
};

export class WantError extends Error {}

const DAY = 86_400_000;
const LIVE = 30 * DAY; // a want older than this is stale and nobody is told
const NEAR = 50; // km
const MAX_TOLD = 5; // sellers one want may hear from
const MIN = 0.26; // same bar as search: a want is a search that would now find this listing

let ready: Promise<void> | undefined;
function provision(env: QEnv): Promise<void> {
	ready ??= (async () => {
		const c = await qc(env);
		if (!(await c.collectionExists(W)).exists)
			await c
				.createCollection(W, { vectors: { [V]: { size: DIM, distance: 'Cosine' } } })
				.catch(() => {});
		await Promise.all(
			['d', 'es'].map((field_name) =>
				c.createPayloadIndex(W, { field_name, field_schema: 'integer' }).catch(() => {})
			)
		);
	})();
	ready.catch(() => (ready = undefined));
	return ready;
}
async function client(env: QEnv) {
	await provision(env);
	return qc(env);
}

const fresh = () => ({ must: [{ key: 'd', range: { gte: Date.now() - LIVE } }] });

/** saves "tell me when someone offers q"; asking again only refreshes it */
export async function want(env: QEnv, u: string, q: string, here: (Spot & { pl?: string }) | null) {
	q = q.trim().replace(/\s+/g, ' ').slice(0, 120);
	if (q.length < 2) throw new WantError('type what you need first');
	const c = await client(env);
	const id = await uuid_from(`want|${u}|${q.toLowerCase()}`);
	const [had] = await c.retrieve(W, { ids: [id], with_payload: ['es'], with_vector: false });
	const w: Want = {
		u,
		q,
		...(here && { g: { lat: here.lat, lon: here.lon }, ...(here.pl && { pl: here.pl }) }),
		d: Date.now(),
		...(had ? { es: Number(had.payload?.es) || 0 } : stale())
	};
	// asking again keeps the vector it has
	if (had) await c.overwritePayload(W, { wait: true, points: [id], payload: w });
	else await c.upsert(W, { wait: true, points: [{ id, vector: {}, payload: w }] });
	// stale wants go on their own, a few at a time, instead of on a schedule
	if (Math.random() < 0.05)
		c.delete(W, { filter: { must: [{ key: 'd', range: { lt: Date.now() - 2 * LIVE } }] } }).catch(
			() => {}
		);
}

/** who asked for something this listing answers and has not been sent it yet */
export async function asked(env: QEnv, l: ListingView): Promise<(Want & { i: string })[]> {
	const vector = await listings.vector(env, l.i);
	if (!vector) return [];
	const hits = await (
		await client(env)
	).search(W, {
		vector: { name: V, vector },
		filter: fresh(),
		limit: 40,
		score_threshold: MIN,
		with_payload: true
	});
	return hits
		.map((h) => ({ ...(h.payload as Want), i: String(h.id) }))
		.filter(
			(w) =>
				w.u !== l.u &&
				!w.o?.includes(l.i) &&
				(w.o?.length ?? 0) < MAX_TOLD &&
				(l.r || (w.g && l.g && km(w.g, l.g) <= NEAR))
		)
		.slice(0, 20);
}

/** the seller sends their listing to everyone waiting for it; returns how many */
export async function tell(
	env: QEnv,
	ws: Fetcher,
	me: { id: string; username: string },
	l: ListingView
): Promise<number> {
	const waiting = await asked(env, l);
	const link = ORIGIN + listing_path(l);
	const c = await client(env);
	const sent = await Promise.all(
		waiting.map(async (w) => {
			const text = `hi! you asked to hear when someone offers “${w.q}”. I do: ${l.n}\n${link}`;
			try {
				const m = await send_msg(env, me.id, w.u, { text });
				await Promise.all([
					deliver_dm(env, ws, me, w.u, m, { text }, text.slice(0, 120)),
					c.setPayload(W, { points: [w.i], payload: { o: [...(w.o ?? []), l.i] } })
				]);
				return 1;
			} catch (e) {
				console.error('[WANT] tell failed', e);
				return 0;
			}
		})
	);
	return sent.reduce<number>((a, b) => a + b, 0);
}

/** what people near here asked for lately, newest first: a seller's to-do list */
export async function wanted(env: QEnv, here: Spot | null): Promise<string[]> {
	const { points } = await (
		await client(env)
	).scroll(W, {
		filter: fresh(),
		order_by: { key: 'd', direction: 'desc' },
		limit: 100,
		with_payload: ['q', 'g'],
		with_vector: false
	});
	const seen = new Set<string>();
	const out: string[] = [];
	for (const p of points) {
		const w = p.payload as Pick<Want, 'q' | 'g'>;
		const k = w.q.toLowerCase();
		if (seen.has(k) || /[<>]/.test(k)) continue;
		if (here && !(w.g && km(here, w.g) <= NEAR)) continue;
		seen.add(k);
		out.push(w.q);
		if (out.length === 8) break;
	}
	return out;
}
