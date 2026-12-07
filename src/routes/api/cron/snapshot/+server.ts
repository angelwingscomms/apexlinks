import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { C, L, W, get_secret } from '$lib/server/qdrant';
import { turso_client } from '$lib/server/turso';
import { ct_eq } from '$lib/server/crypto';

const COLLECTIONS = [C, L, W] as const;
const PAGE_SIZE = 500;

// Daily Turso snapshot shipped to R2 as chunked NDJSON (one file per collection per UTC day),
// covering x2live, x2_listing, and x2_want without holding the entire DB in Worker memory.
export const POST: RequestHandler = async ({ request, platform }) => {
	const auth = request.headers.get('authorization');
	const expected = await get_secret(env.SECRET);
	if (!expected || !auth || !ct_eq(auth, `Bearer ${expected}`)) throw error(401, 'unauthorized');

	const bucket = platform?.env?.SNAPSHOTS ?? platform?.env?.MEDIA;
	if (!bucket) throw error(500, 'no snapshot binding');

	const db = await turso_client(env);
	const day = new Date().toISOString().slice(0, 10);
	const summary: Record<string, number> = {};

	for (const collection of COLLECTIONS) {
		let lastRowid = 0;
		let part = 0;
		let total = 0;

		while (true) {
			const res = await db.execute({
				sql: `SELECT rowid, id, payload FROM records WHERE collection = ? AND rowid > ? ORDER BY rowid ASC LIMIT ?`,
				args: [collection, lastRowid, PAGE_SIZE]
			});
			if (!res.rows.length) break;

			const lines = res.rows.map((r) =>
				JSON.stringify({
					id: String(r.id),
					payload: typeof r.payload === 'string' ? JSON.parse(r.payload) : r.payload
				})
			);
			const key = `turso/${collection}/${day}.part-${String(part).padStart(4, '0')}.ndjson`;
			await bucket.put(key, new TextEncoder().encode(lines.join('\n') + '\n').buffer, {
				httpMetadata: { contentType: 'application/x-ndjson' }
			});

			lastRowid = Number(res.rows[res.rows.length - 1].rowid);
			total += res.rows.length;
			part += 1;
			if (res.rows.length < PAGE_SIZE) break;
		}
		summary[collection] = total;
	}

	return json({ ok: true, day, counts: summary });
};
