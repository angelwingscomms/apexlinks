import { C, L, V, W, qc, range, type QEnv } from './qdrant';
import { embed_many, type AiEnv, type EmbedKind } from './or';
import { EM } from './model';

// Every stored vector is made here, from the point's own text. Writers never wait for the model:
// they stamp `es` with stale() and sweep() catches up, so saving cannot fail because the free
// tier is spent. Each shelf has its own rows in every batch, so one never queues behind another.

export const user_text = (a?: string, i?: string[]): string => {
	const about = (a ?? '').trim();
	const tags = (i ?? []).filter((x) => x.trim());
	return [
		about ? `about_user: ${about}` : '',
		tags.length ? `user_interests: ${tags.join(', ')}` : ''
	]
		.filter(Boolean)
		.join(' | ');
};

export const group_text = (name: string, description: string, tags?: string[]): string =>
	`group_name: ${name}${description.trim() ? ` | group_about: ${description}` : ''}${
		tags?.length ? ` | room_tags: ${tags.join(', ')}` : ''
	}`;

export const wa_text = (n: string, a: string, l: string[]): string =>
	`whatsapp_group: ${n}${a ? ` | about: ${a}` : ''}${l.length ? ` | tags: ${l.join(', ')}` : ''}`;

export const listing_text = (l: { n?: unknown; a?: unknown }): string => `${l.n}. ${l.a}`;

/** the text a point of the main collection is embedded from; '' when it has none */
export function doc_text(p: Record<string, unknown>): string {
	if (p.s === 'u') return user_text(p.a as string, p.i as string[]);
	if (p.s === 'g') return group_text(String(p.nm ?? ''), String(p.ds ?? ''), p.tgs as string[]);
	if (p.s === 'w') return wa_text(String(p.n ?? ''), String(p.a ?? ''), (p.l as string[]) ?? []);
	if (p.s === 'po') return String(p.x ?? '').trim();
	return '';
}

/** spread into a payload whose embed text just changed */
export const stale = (): { es: number } => ({ es: Date.now() });

type Shelf = {
	c: string;
	kind: EmbedKind;
	filter: Record<string, unknown>;
	text: (p: Record<string, unknown>) => string;
};

const SHELVES: Shelf[] = [
	{
		// messages, credit events and the like share this collection and carry no `em` either, so
		// the types that have text are named or they would crowd profiles out of the batch
		c: C,
		kind: 'p',
		filter: {
			must: [{ key: 's', match: { any: ['u', 'g', 'w', 'po'] } }],
			// stale text, or a vector from an older model
			should: [range('es', 1), { must_not: [{ key: 'em', match: { value: EM } }] }]
		},
		text: doc_text
	},
	{ c: L, kind: 'p', filter: { must: [range('es', 1)] }, text: listing_text },
	// a want is matched as the search it was
	{ c: W, kind: 'q', filter: { must: [range('es', 1)] }, text: (p) => String(p.q ?? '') }
];

type Row = { id: string; es: number; text: string; v: number[] };

const es_of = (p: { payload?: Record<string, unknown> | null }) => Number(p.payload?.es) || 0;

/** stores one shelf's batch and clears the flags nobody re-stamped meanwhile */
async function settle(env: QEnv, shelf: Shelf, rows: Row[]): Promise<number> {
	const embedded = rows.filter((r) => r.v.some((x) => x !== 0));
	const emptied = rows.filter((r) => !r.text);
	const done = [...embedded, ...emptied];
	if (!done.length) return 0;
	const c = await qc(env);
	if (embedded.length)
		await c.updateVectors(shelf.c, {
			wait: true,
			points: embedded.map((r) => ({ id: r.id, vector: { [V]: r.v } }))
		});
	if (emptied.length)
		await c
			.deleteVectors(shelf.c, { wait: true, points: emptied.map((r) => r.id), vector: [V] })
			.catch(() => {});
	const now = new Map(
		(
			await c.retrieve(shelf.c, {
				ids: done.map((r) => r.id),
				with_payload: ['es'],
				with_vector: false
			})
		).map((p) => [String(p.id), es_of(p)])
	);
	// a newer save re-stamps es while its older text is embedding; it stays for the next pass
	const same = done.filter((r) => now.get(r.id) === r.es).map((r) => r.id);
	const moved = done.filter((r) => now.has(r.id) && now.get(r.id) !== r.es).map((r) => r.id);
	if (same.length)
		await c.setPayload(shelf.c, { wait: true, points: same, payload: { es: 0, em: EM } });
	if (moved.length) await c.setPayload(shelf.c, { wait: true, points: moved, payload: { em: EM } });
	return embedded.length;
}

/**
 * Embeds up to k stale points of each shelf in one model request; returns how many got a vector.
 * Never throws for one shelf's sake: whatever is not stored stays stale for the next run.
 */
export async function sweep(env: AiEnv, k = 8): Promise<number> {
	const c = await qc(env);
	const batches = await Promise.all(
		SHELVES.map(async (shelf) => {
			const found = await c
				.scroll(shelf.c, {
					filter: shelf.filter,
					limit: k,
					with_payload: true,
					with_vector: false
				})
				// a collection nobody has written to yet does not exist
				.catch(() => ({ points: [] }));
			return {
				shelf,
				rows: found.points.map((p) => ({
					id: String(p.id),
					es: es_of(p),
					text: shelf.text(p.payload ?? {}),
					v: [] as number[]
				}))
			};
		})
	);
	const rows = batches.flatMap((b) => b.rows.map((row) => ({ row, kind: b.shelf.kind })));
	if (!rows.length) return 0;
	const vecs = await embed_many(
		env,
		rows.map((r) => r.row.text),
		rows.map((r) => r.kind)
	);
	rows.forEach((r, n) => (r.row.v = vecs[n]));
	const counts = await Promise.all(
		batches.map((b) =>
			settle(env, b.shelf, b.rows).catch((e) => {
				console.error('[SWEEP]', b.shelf.c, e);
				return 0;
			})
		)
	);
	return counts.reduce((a, b) => a + b, 0);
}

/**
 * sweep() for callers whose own work is already done: it never throws. Takes the app env as it
 * comes, whose generated type does not know the rate limit bindings.
 */
export const catch_up = (env: object): Promise<unknown> =>
	sweep(env as AiEnv).catch((e) => console.error('[SWEEP]', e));
