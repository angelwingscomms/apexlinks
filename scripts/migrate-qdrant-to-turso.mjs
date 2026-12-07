/**
 * One-shot filtered migration from Qdrant Cloud (x2live, x2_listing, x2_want)
 * to Turso Cloud (`records` + `unique_keys`).
 *
 * Env vars required:
 *   QDRANT_URL, QDRANT_KEY, TURSO_URL, TURSO_AUTH_TOKEN
 *
 * Usage:
 *   node scripts/migrate-qdrant-to-turso.mjs           # dry-run (counts only)
 *   node scripts/migrate-qdrant-to-turso.mjs --apply   # write to Turso
 */
import { createClient } from '@libsql/client/web';

const QDRANT_URL = (process.env.QDRANT_URL ?? '').replace(/\/$/, '');
const QDRANT_KEY = process.env.QDRANT_KEY ?? '';
const TURSO_URL = (process.env.TURSO_URL ?? '').replace(/^libsql:\/\//i, 'https://');
const TURSO_AUTH_TOKEN = process.env.TURSO_AUTH_TOKEN ?? '';
const APPLY = process.argv.includes('--apply');

if (!QDRANT_URL || !QDRANT_KEY) {
	console.error('Missing QDRANT_URL or QDRANT_KEY');
	process.exit(1);
}
if (APPLY && (!TURSO_URL || !TURSO_AUTH_TOKEN)) {
	console.error('Missing TURSO_URL or TURSO_AUTH_TOKEN');
	process.exit(1);
}

const EXCLUDED_ROOM_SLUGS = new Set([
	'teens',
	'x2-todo',
	'2jt1ZWCY6gNrGa', // back-button-test-room
	'dtpWzwV45cpRvu', // try-everything probe
	'zYWxgClcBTPnR' // account user room
]);
const EXCLUDED_ROOM_NAMES = new Set([
	'back-button-test-room',
	'try-everything probe',
	'x2 todo and feedback',
	'account user room'
]);

const SEARCH_FIELDS = [
	't',
	'x',
	'a',
	'n',
	'c',
	'st',
	'co',
	'ci',
	'pl',
	'i',
	'tg',
	'nm',
	'ds',
	'tgs',
	'q'
];

function extract_search_text(p) {
	if (!p) return '';
	const parts = [];
	for (const key of SEARCH_FIELDS) {
		const v = p[key];
		if (typeof v === 'string' && v.trim()) parts.push(v.trim());
		else if (Array.isArray(v)) {
			for (const item of v) {
				if (typeof item === 'string' && item.trim()) parts.push(item.trim());
			}
		}
	}
	return parts.join(' ');
}

function extract_columns(p) {
	const s = typeof p.s === 'string' ? p.s : null;
	const k = typeof p.k === 'string' ? p.k : null;
	const u = typeof p.u === 'string' ? p.u : null;
	const price = typeof p.pa === 'number' && Number.isFinite(p.pa) ? p.pa : null;
	let lat = null;
	let lng = null;
	if (Array.isArray(p.g) && p.g.length >= 2) {
		lat = Number(p.g[0]);
		lng = Number(p.g[1]);
	} else if (p.g && typeof p.g === 'object') {
		if (typeof p.g.lat === 'number') lat = p.g.lat;
		if (typeof p.g.lon === 'number') lng = p.g.lon;
		else if (typeof p.g.lng === 'number') lng = p.g.lng;
	}
	if (lat !== null && !Number.isFinite(lat)) lat = null;
	if (lng !== null && !Number.isFinite(lng)) lng = null;
	const remote = p.r ? 1 : 0;
	const es = typeof p.es === 'number' && Number.isFinite(p.es) ? Math.trunc(p.es) : null;
	const d = typeof p.d === 'number' && Number.isFinite(p.d) ? Math.trunc(p.d) : null;
	const search_text = extract_search_text(p);
	return { s, k, u, price, lat, lng, remote, es, d, search_text };
}

function should_skip(collection, pt) {
	const p = pt.payload ?? {};
	if (collection !== 'x2live') return null;

	// Skip WhatsApp groups and red9.me whisper board posts
	if (p.s === 'w') return 'whatsapp_group';
	if (p.s === 'po') return 'whisper_post';

	// Skip teens room & QA test rooms
	if (p.s === 'g') {
		const slug = String(p.h ?? p.id ?? pt.id ?? '').toLowerCase();
		const name = String(p.nm ?? p.n ?? '').toLowerCase();
		if (
			EXCLUDED_ROOM_SLUGS.has(slug) ||
			EXCLUDED_ROOM_SLUGS.has(String(p.h ?? p.id ?? pt.id ?? '')) ||
			EXCLUDED_ROOM_NAMES.has(name)
		) {
			return `excluded_room:${slug || name}`;
		}
	}

	// Skip QA/pentest accounts
	if (p.s === 'u') {
		const handle = String(p.u ?? p.n ?? '');
		if (/^todqa_/i.test(handle) || handle === 'script_alert_2_scrip') {
			return `qa_user:${handle}`;
		}
	}

	return null;
}

async function scroll_qdrant(collection) {
	const points = [];
	let offset = null;
	while (true) {
		const r = await fetch(`${QDRANT_URL}/collections/${collection}/points/scroll`, {
			method: 'POST',
			headers: { 'api-key': QDRANT_KEY, 'content-type': 'application/json' },
			body: JSON.stringify({
				limit: 100,
				with_payload: true,
				with_vector: false,
				...(offset !== null ? { offset } : {})
			})
		});
		if (r.status === 404) {
			console.log(`[${collection}] not found in Qdrant, skipping`);
			return [];
		}
		if (!r.ok) {
			throw new Error(`Qdrant ${collection} scroll failed: ${r.status} ${await r.text()}`);
		}
		const j = await r.json();
		const batch = j.result?.points ?? [];
		points.push(...batch);
		offset = j.result?.next_page_offset ?? null;
		if (offset === null || batch.length === 0) break;
	}
	return points;
}

const now = Date.now();
const db = APPLY
	? createClient({
			url: TURSO_URL,
			authToken: TURSO_AUTH_TOKEN,
			fetch: (i, init) => globalThis.fetch(i, init)
		})
	: null;

const COLLECTIONS = ['x2live', 'x2_listing', 'x2_want'];
const summary = {};

for (const col of COLLECTIONS) {
	const pts = await scroll_qdrant(col);
	const skipped = {};
	const kept = [];
	const uniqueStmts = [];

	for (const pt of pts) {
		const reason = should_skip(col, pt);
		if (reason) {
			skipped[reason] = (skipped[reason] ?? 0) + 1;
			continue;
		}
		const p = { ...(pt.payload ?? {}) };
		// Mark searchable items stale so Workers AI bge-m3 re-embeds them to 1024-d
		const searchable = col === 'x2_listing' || col === 'x2_want' || p.s === 'u' || p.s === 'g';
		if (searchable) {
			p.es = now;
			delete p.em;
		}
		kept.push({ id: String(pt.id), payload: p });

		if (col === 'x2live' && p.s === 'pr' && typeof p.r === 'string') {
			uniqueStmts.push({
				sql: 'INSERT OR IGNORE INTO unique_keys (kind, val, owner_id, created_at) VALUES (?, ?, ?, ?)',
				args: ['paystack_ref', p.r, String(p.u ?? pt.id), Number(p.d ?? now)]
			});
		}
	}

	summary[col] = { total: pts.length, kept: kept.length, skipped };

	if (APPLY && kept.length) {
		const BATCH = 40;
		for (let i = 0; i < kept.length; i += BATCH) {
			const chunk = kept.slice(i, i + BATCH);
			const stmts = chunk.map(({ id, payload }) => {
				const cols = extract_columns(payload);
				return {
					sql: `INSERT INTO records (collection, id, s, k, u, price, lat, lng, remote, es, d, search_text, payload, vec)
						VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
						ON CONFLICT(collection, id) DO UPDATE SET
							s = excluded.s,
							k = excluded.k,
							u = excluded.u,
							price = excluded.price,
							lat = excluded.lat,
							lng = excluded.lng,
							remote = excluded.remote,
							es = excluded.es,
							d = excluded.d,
							search_text = excluded.search_text,
							payload = excluded.payload`,
					args: [
						col,
						id,
						cols.s,
						cols.k,
						cols.u,
						cols.price,
						cols.lat,
						cols.lng,
						cols.remote,
						cols.es,
						cols.d,
						cols.search_text,
						JSON.stringify(payload)
					]
				};
			});
			await db.batch(stmts, 'write');
		}
		if (uniqueStmts.length) {
			await db.batch(uniqueStmts, 'write');
		}
	}
}

console.log(JSON.stringify({ mode: APPLY ? 'apply' : 'dry-run', summary }, null, 2));
