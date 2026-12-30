import { createClient, type Client, type InStatement, type InValue } from '@libsql/client/web';

export type SecretVal = string | { get?: () => Promise<string> } | undefined;

// Reads a Secrets Store binding or a plain string. `fallback` covers local dev, where a
// secrets_store_secrets binding exists but the local store is empty, so .get() throws
// `Secret "X" not found` — .dev.vars cannot override a store binding, so callers pass a
// separately-named plain var instead.
export async function get_secret(v: SecretVal, fallback?: SecretVal): Promise<string> {
	if (v && typeof (v as { get?: unknown }).get === 'function') {
		try {
			const s = await (v as { get: () => Promise<string> }).get();
			if (s) return s;
		} catch {
			/* empty local store — fall through */
		}
	} else if (typeof v === 'string' && v) return v;
	return fallback ? await get_secret(fallback) : '';
}

// @cf/baai/bge-m3 produces 1024-dimensional embeddings
export const DIM = 1024;
export const ZV: number[] = new Array(DIM).fill(0);

export type QEnv = {
	TURSO_URL?: SecretVal;
	TURSO_AUTH_TOKEN?: SecretVal;
	DEV_TURSO_URL?: SecretVal;
	DEV_TURSO_AUTH_TOKEN?: SecretVal;
	AI?: { run: (model: string, input: unknown) => Promise<unknown> };
	SUBQ_API_KEY?: SecretVal;
	OPENROUTER?: SecretVal;
	SECRET?: SecretVal;
	DEV_SECRET?: SecretVal;
	VOXELL_KEY?: SecretVal;
	MESSAGE_ENC_KEY?: SecretVal;
	DEV_MESSAGE_ENC_KEY?: SecretVal;
	[key: string]: unknown;
};

export type Cond =
	| { key: string; match: { value?: string | number; any?: (string | number)[] } }
	| { key: string; range: { gte?: number; lte?: number; gt?: number; lt?: number } }
	| { must?: Cond[]; should?: Cond[]; must_not?: Cond[]; min_should?: { conditions: Cond[]; min_count: number } };

export type Filter = {
	must?: Cond[];
	should?: Cond[];
	must_not?: Cond[];
	min_should?: { conditions: Cond[]; min_count: number };
};

export type OrderBy = { key: string; direction: 'asc' | 'desc'; start_from?: number };

export type Pt = {
	id: string | number;
	vector?: number[] | Record<string, number[]>;
	payload: Record<string, unknown> | null;
	score?: number;
};

let client: Client | null = null;
let client_key = '';
let schema_ready: Promise<void> | null = null;

export function __reset_turso(): void {
	client = null;
	client_key = '';
	schema_ready = null;
}

export async function turso_client(env: QEnv): Promise<Client> {
	const rawUrl = await get_secret(env.TURSO_URL, env.DEV_TURSO_URL);
	const authToken = await get_secret(env.TURSO_AUTH_TOKEN, env.DEV_TURSO_AUTH_TOKEN);
	const url = rawUrl.replace(/^libsql:\/\//i, 'https://');
	const cacheKey = `${url}|${authToken}`;
	if (!client || client_key !== cacheKey) {
		client = createClient({
			url,
			authToken: authToken || undefined,
			fetch: (i: RequestInfo | URL, init?: RequestInit) => globalThis.fetch(i, init)
		});
		client_key = cacheKey;
	}
	return client;
}

const SCHEMA_DDL: InStatement[] = [
	`CREATE TABLE IF NOT EXISTS records (
		rowid INTEGER PRIMARY KEY AUTOINCREMENT,
		collection TEXT NOT NULL,
		id TEXT NOT NULL,
		s TEXT,
		k TEXT,
		u TEXT,
		price REAL,
		lat REAL,
		lng REAL,
		remote INTEGER,
		es INTEGER,
		d INTEGER,
		search_text TEXT NOT NULL DEFAULT '',
		payload TEXT NOT NULL DEFAULT '{}',
		vec F32_BLOB(1024),
		UNIQUE(collection, id)
	)`,
	`CREATE INDEX IF NOT EXISTS idx_records_col_s ON records (collection, s)`,
	`CREATE INDEX IF NOT EXISTS idx_records_col_k_price ON records (collection, k, price)`,
	`CREATE INDEX IF NOT EXISTS idx_records_col_geo ON records (collection, lat, lng)`,
	`CREATE INDEX IF NOT EXISTS idx_records_col_es ON records (collection, es)`,
	`CREATE INDEX IF NOT EXISTS idx_records_col_d ON records (collection, d DESC)`,
	`CREATE INDEX IF NOT EXISTS idx_records_vec ON records (libsql_vector_idx(vec, 'metric=cosine'))`,
	`CREATE VIRTUAL TABLE IF NOT EXISTS records_fts USING fts5(
		search_text,
		content='records',
		content_rowid='rowid',
		tokenize='unicode61 remove_diacritics 2'
	)`,
	`CREATE TRIGGER IF NOT EXISTS records_ai AFTER INSERT ON records BEGIN
		INSERT INTO records_fts(rowid, search_text) VALUES (new.rowid, new.search_text);
	END`,
	`CREATE TRIGGER IF NOT EXISTS records_ad AFTER DELETE ON records BEGIN
		INSERT INTO records_fts(records_fts, rowid, search_text) VALUES ('delete', old.rowid, old.search_text);
	END`,
	`CREATE TRIGGER IF NOT EXISTS records_au AFTER UPDATE OF search_text ON records BEGIN
		INSERT INTO records_fts(records_fts, rowid, search_text) VALUES ('delete', old.rowid, old.search_text);
		INSERT INTO records_fts(rowid, search_text) VALUES (new.rowid, new.search_text);
	END`,
	`CREATE TABLE IF NOT EXISTS unique_keys (
		kind TEXT NOT NULL,
		val TEXT NOT NULL,
		owner_id TEXT NOT NULL,
		created_at INTEGER NOT NULL,
		PRIMARY KEY (kind, val)
	)`
];

export function ensure_schema(env: QEnv): Promise<void> {
	return (schema_ready ??= (async () => {
		const db = await turso_client(env);
		await db.batch(SCHEMA_DDL, 'write');
	})().catch((err) => {
		schema_ready = null;
		throw err;
	}));
}

export async function claim_unique(
	env: QEnv,
	kind: string,
	val: string,
	owner_id: string
): Promise<boolean> {
	const db = await turso_client(env);
	const res = await db.execute({
		sql: 'INSERT OR IGNORE INTO unique_keys (kind, val, owner_id, created_at) VALUES (?, ?, ?, ?)',
		args: [kind, val, owner_id, Date.now()]
	});
	return (res.rowsAffected ?? 0) > 0;
}

const SEARCH_FIELDS = ['t', 'x', 'a', 'n', 'c', 'st', 'co', 'ci', 'pl', 'i', 'tg', 'nm', 'ds', 'tgs', 'q', 'sz', 'cl'] as const;

export function extract_search_text(payload: Record<string, unknown> | null | undefined): string {
	if (!payload) return '';
	const parts: string[] = [];
	for (const key of SEARCH_FIELDS) {
		const v = payload[key];
		if (typeof v === 'string' && v.trim()) {
			parts.push(v.trim());
		} else if (Array.isArray(v)) {
			for (const item of v) {
				if (typeof item === 'string' && item.trim()) parts.push(item.trim());
			}
		}
	}
	return parts.join(' ');
}

function extract_columns(payload: Record<string, unknown> | null | undefined) {
	const p = payload ?? {};
	const s = typeof p.s === 'string' ? p.s : null;
	const k = typeof p.k === 'string' ? p.k : null;
	const u = typeof p.u === 'string' ? p.u : null;
	const price = typeof p.pa === 'number' && Number.isFinite(p.pa) ? p.pa : null;
	let lat: number | null = null;
	let lng: number | null = null;
	if (Array.isArray(p.g) && p.g.length >= 2) {
		lat = Number(p.g[0]);
		lng = Number(p.g[1]);
	} else if (p.g && typeof p.g === 'object') {
		const g = p.g as { lat?: unknown; lon?: unknown; lng?: unknown };
		if (typeof g.lat === 'number') lat = g.lat;
		if (typeof g.lon === 'number') lng = g.lon;
		else if (typeof g.lng === 'number') lng = g.lng;
	}
	if (lat !== null && !Number.isFinite(lat)) lat = null;
	if (lng !== null && !Number.isFinite(lng)) lng = null;
	const remote = p.r ? 1 : 0;
	const es = typeof p.es === 'number' && Number.isFinite(p.es) ? Math.trunc(p.es) : null;
	const d = typeof p.d === 'number' && Number.isFinite(p.d) ? Math.trunc(p.d) : null;
	const search_text = extract_search_text(p);
	return { s, k, u, price, lat, lng, remote, es, d, search_text };
}

function extract_vector(vector: Pt['vector']): number[] | null {
	if (!vector) return null;
	if (Array.isArray(vector)) {
		return vector.length === DIM && vector.some((x) => x !== 0) ? vector : null;
	}
	if (typeof vector === 'object') {
		for (const v of Object.values(vector)) {
			if (Array.isArray(v) && v.length === DIM && v.some((x) => x !== 0)) return v;
		}
	}
	return null;
}

const INDEXED_COLS = new Set(['s', 'k', 'u', 'es', 'd']);

function col_expr(key: string, alias = ''): string {
	const p = alias ? `${alias}.` : '';
	if (INDEXED_COLS.has(key)) return `${p}${key}`;
	if (key === 'pa') return `${p}price`;
	// Validate key to prevent SQL injection in json_extract path
	const safe = key.replace(/[^a-zA-Z0-9_]/g, '');
	return `json_extract(${p}payload, '$.${safe}')`;
}

function compile_cond(cond: Cond, args: InValue[], alias = ''): string {
	if ('key' in cond) {
		const expr = col_expr(cond.key, alias);
		if ('match' in cond && cond.match) {
			if (Array.isArray(cond.match.any) && cond.match.any.length) {
				const ph = cond.match.any.map(() => '?').join(', ');
				args.push(...cond.match.any);
				return `${expr} IN (${ph})`;
			}
			if (cond.match.value !== undefined) {
				args.push(cond.match.value);
				return `${expr} = ?`;
			}
		}
		if ('range' in cond && cond.range) {
			const parts: string[] = [];
			if (cond.range.gte !== undefined) {
				args.push(cond.range.gte);
				parts.push(`${expr} >= ?`);
			}
			if (cond.range.gt !== undefined) {
				args.push(cond.range.gt);
				parts.push(`${expr} > ?`);
			}
			if (cond.range.lte !== undefined) {
				args.push(cond.range.lte);
				parts.push(`${expr} <= ?`);
			}
			if (cond.range.lt !== undefined) {
				args.push(cond.range.lt);
				parts.push(`${expr} < ?`);
			}
			return parts.length ? `(${parts.join(' AND ')})` : '1=1';
		}
		return '1=1';
	}
	return compile_filter(cond, args, alias);
}

export function compile_filter(filter: Filter | undefined, args: InValue[], alias = ''): string {
	if (!filter) return '1=1';
	const parts: string[] = [];
	if (filter.must?.length) {
		for (const c of filter.must) parts.push(compile_cond(c, args, alias));
	}
	if (filter.should?.length) {
		const ors = filter.should.map((c) => compile_cond(c, args, alias));
		parts.push(`(${ors.join(' OR ')})`);
	}
	if (filter.min_should?.conditions?.length) {
		const ors = filter.min_should.conditions.map((c) => compile_cond(c, args, alias));
		parts.push(`(${ors.join(' OR ')})`);
	}
	if (filter.must_not?.length) {
		for (const c of filter.must_not) {
			parts.push(`NOT (${compile_cond(c, args, alias)})`);
		}
	}
	return parts.length ? parts.join(' AND ') : '1=1';
}

function parse_payload(raw: unknown): Record<string, unknown> | null {
	if (raw == null) return null;
	if (typeof raw === 'string') {
		try {
			return JSON.parse(raw) as Record<string, unknown>;
		} catch {
			return null;
		}
	}
	if (typeof raw === 'object') return raw as Record<string, unknown>;
	return null;
}

function parse_vec_blob(raw: unknown): number[] | undefined {
	if (!raw) return undefined;
	if (Array.isArray(raw)) return raw as number[];
	if (raw instanceof Uint8Array || raw instanceof ArrayBuffer) {
		const buf = raw instanceof Uint8Array ? raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) : raw;
		return Array.from(new Float32Array(buf));
	}
	if (typeof raw === 'string') {
		try {
			const arr = JSON.parse(raw);
			if (Array.isArray(arr)) return arr as number[];
		} catch {
			/* ignore */
		}
	}
	return undefined;
}

export async function scroll_col(
	env: QEnv,
	collection: string,
	filter?: Filter,
	limit = 1000,
	offset?: number,
	order_by?: OrderBy
): Promise<Pt[]> {
	const db = await turso_client(env);
	const args: InValue[] = [collection];
	const where = compile_filter(filter, args);
	let sql = `SELECT id, payload FROM records WHERE collection = ? AND (${where})`;
	if (order_by) {
		const expr = col_expr(order_by.key);
		if (order_by.start_from !== undefined) {
			args.push(order_by.start_from);
			sql += order_by.direction === 'desc' ? ` AND ${expr} <= ?` : ` AND ${expr} >= ?`;
		}
		sql += ` ORDER BY ${expr} ${order_by.direction === 'desc' ? 'DESC' : 'ASC'}`;
	}
	sql += ` LIMIT ?`;
	args.push(limit);
	if (offset !== undefined && offset > 0) {
		sql += ` OFFSET ?`;
		args.push(offset);
	}
	const res = await db.execute({ sql, args });
	return res.rows.map((r) => ({
		id: String(r.id),
		payload: parse_payload(r.payload)
	}));
}

export async function retrieve_one_col(
	env: QEnv,
	collection: string,
	id: string,
	with_vector = false,
	strict = false
): Promise<Pt | null> {
	try {
		const db = await turso_client(env);
		const cols = with_vector ? 'id, payload, vector_extract(vec) AS vec_json' : 'id, payload';
		const res = await db.execute({
			sql: `SELECT ${cols} FROM records WHERE collection = ? AND id = ? LIMIT 1`,
			args: [collection, id]
		});
		const r = res.rows[0];
		if (!r) return null;
		const pt: Pt = { id: String(r.id), payload: parse_payload(r.payload) };
		if (with_vector) {
			const v = parse_vec_blob(r.vec_json ?? r.vec);
			if (v) pt.vector = { n: v };
		}
		return pt;
	} catch (cause) {
		if (strict) throw cause;
		return null;
	}
}

export async function retrieve_many_col(
	env: QEnv,
	collection: string,
	ids: string[]
): Promise<Pt[]> {
	if (!ids.length) return [];
	const db = await turso_client(env);
	const ph = ids.map(() => '?').join(', ');
	const res = await db.execute({
		sql: `SELECT id, payload FROM records WHERE collection = ? AND id IN (${ph})`,
		args: [collection, ...ids]
	});
	return res.rows.map((r) => ({
		id: String(r.id),
		payload: parse_payload(r.payload)
	}));
}

export async function search_col(
	env: QEnv,
	collection: string,
	vector: number[],
	filter?: Filter,
	limit = 12,
	offset = 0,
	score_threshold?: number
): Promise<Pt[]> {
	const db = await turso_client(env);
	const overfetch = Math.max((limit + offset) * 4, 40);
	const args: InValue[] = [JSON.stringify(vector), overfetch, collection];
	const where = compile_filter(filter, args, 'r');
	const sql = `
		SELECT r.id, r.payload, vector_distance_cos(r.vec, vector32(?)) AS vec_dist
		FROM vector_top_k('idx_records_vec', vector32(?), ?) AS vt
		JOIN records AS r ON r.rowid = vt.id
		WHERE r.collection = ? AND (${where})
		ORDER BY vec_dist ASC
		LIMIT ? OFFSET ?
	`;
	const fullArgs: InValue[] = [JSON.stringify(vector), ...args, limit, offset];
	const res = await db.execute({ sql, args: fullArgs });
	const pts = res.rows.map((r) => {
		const dist = Number(r.vec_dist ?? 1);
		return {
			id: String(r.id),
			payload: parse_payload(r.payload),
			score: Math.max(0, 1 - dist)
		};
	});
	return score_threshold !== undefined ? pts.filter((p) => (p.score ?? 0) >= score_threshold) : pts;
}

export async function upsert_col(env: QEnv, collection: string, points: Pt[]): Promise<void> {
	if (!points.length) return;
	const db = await turso_client(env);
	const stmts: InStatement[] = points.map((pt) => {
		const p = pt.payload ?? {};
		const cols = extract_columns(p);
		const vec = extract_vector(pt.vector);
		if (vec) {
			return {
				sql: `INSERT INTO records (collection, id, s, k, u, price, lat, lng, remote, es, d, search_text, payload, vec)
					VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, vector32(?))
					ON CONFLICT(collection, id) DO UPDATE SET
						s=excluded.s, k=excluded.k, u=excluded.u, price=excluded.price,
						lat=excluded.lat, lng=excluded.lng, remote=excluded.remote,
						es=excluded.es, d=excluded.d, search_text=excluded.search_text,
						payload=excluded.payload, vec=excluded.vec`,
				args: [
					collection,
					String(pt.id),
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
					JSON.stringify(p),
					JSON.stringify(vec)
				]
			};
		}
		return {
			sql: `INSERT INTO records (collection, id, s, k, u, price, lat, lng, remote, es, d, search_text, payload, vec)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
				ON CONFLICT(collection, id) DO UPDATE SET
					s=excluded.s, k=excluded.k, u=excluded.u, price=excluded.price,
					lat=excluded.lat, lng=excluded.lng, remote=excluded.remote,
					es=excluded.es, d=excluded.d, search_text=excluded.search_text,
					payload=excluded.payload`,
			args: [
				collection,
				String(pt.id),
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
				JSON.stringify(p)
			]
		};
	});
	if (stmts.length === 1) await db.execute(stmts[0]);
	else await db.batch(stmts, 'write');
}

export async function remove_col(env: QEnv, collection: string, ids: string[]): Promise<void> {
	if (!ids.length) return;
	const db = await turso_client(env);
	const ph = ids.map(() => '?').join(', ');
	await db.execute({
		sql: `DELETE FROM records WHERE collection = ? AND id IN (${ph})`,
		args: [collection, ...ids]
	});
}

export async function remove_by_filter_col(
	env: QEnv,
	collection: string,
	filter: Filter
): Promise<void> {
	const db = await turso_client(env);
	const args: InValue[] = [collection];
	const where = compile_filter(filter, args);
	await db.execute({
		sql: `DELETE FROM records WHERE collection = ? AND (${where})`,
		args
	});
}

export async function set_payload_col(
	env: QEnv,
	collection: string,
	id: string,
	patch: Record<string, unknown>
): Promise<void> {
	const existing = await retrieve_one_col(env, collection, id);
	const merged = { ...(existing?.payload ?? {}), ...patch };
	const cols = extract_columns(merged);
	const db = await turso_client(env);
	await db.execute({
		sql: `UPDATE records SET s=?, k=?, u=?, price=?, lat=?, lng=?, remote=?, es=?, d=?, search_text=?, payload=? WHERE collection = ? AND id = ?`,
		args: [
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
			JSON.stringify(merged),
			collection,
			id
		]
	});
}

export async function clear_payload_col(
	env: QEnv,
	collection: string,
	id: string,
	keys: string[]
): Promise<void> {
	if (!keys.length) return;
	const existing = await retrieve_one_col(env, collection, id);
	if (!existing?.payload) return;
	const next = { ...existing.payload };
	for (const k of keys) delete next[k];
	const cols = extract_columns(next);
	const db = await turso_client(env);
	await db.execute({
		sql: `UPDATE records SET s=?, k=?, u=?, price=?, lat=?, lng=?, remote=?, es=?, d=?, search_text=?, payload=? WHERE collection = ? AND id = ?`,
		args: [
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
			JSON.stringify(next),
			collection,
			id
		]
	});
}

export async function update_vectors_col(
	env: QEnv,
	collection: string,
	items: { id: string; vector: number[] }[]
): Promise<void> {
	if (!items.length) return;
	const db = await turso_client(env);
	const stmts: InStatement[] = items.map((item) => ({
		sql: `UPDATE records SET vec = vector32(?) WHERE collection = ? AND id = ?`,
		args: [JSON.stringify(item.vector), collection, item.id]
	}));
	if (stmts.length === 1) await db.execute(stmts[0]);
	else await db.batch(stmts, 'write');
}

export async function delete_vectors_col(
	env: QEnv,
	collection: string,
	ids: string[]
): Promise<void> {
	if (!ids.length) return;
	const db = await turso_client(env);
	const ph = ids.map(() => '?').join(', ');
	await db.execute({
		sql: `UPDATE records SET vec = NULL WHERE collection = ? AND id IN (${ph})`,
		args: [collection, ...ids]
	});
}

function haversine_km(lat1: number, lng1: number, lat2: number, lng2: number): number {
	const R = 6371;
	const toRad = (deg: number) => (deg * Math.PI) / 180;
	const dLat = toRad(lat2 - lat1);
	const dLng = toRad(lng2 - lng1);
	const a =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
	return 2 * R * Math.asin(Math.sqrt(a));
}

function sanitize_fts_query(q: string): string {
	const tokens = q
		.trim()
		.replace(/[^\p{L}\p{N}\s]+/gu, ' ')
		.split(/\s+/)
		.filter(Boolean);
	return tokens.map((t) => `"${t}"`).join(' OR ');
}

export type HybridSearchOpts = {
	collection: string;
	query_text?: string;
	query_vector?: number[];
	kind?: string;
	by?: string;
	min_price?: number;
	max_price?: number;
	geo?: { lat: number; lng: number; radius_km: number };
	limit?: number;
	offset?: number;
};

export async function hybrid_search(env: QEnv, opts: HybridSearchOpts): Promise<Pt[]> {
	const db = await turso_client(env);
	const limit = opts.limit ?? 24;
	const offset = opts.offset ?? 0;
	const overfetch = Math.max((limit + offset) * 4, 40);

	const filterClauses: string[] = ['r.collection = ?'];
	const filterArgs: InValue[] = [opts.collection];

	if (opts.kind) {
		filterClauses.push('r.k = ?');
		filterArgs.push(opts.kind);
	}
	if (opts.by) {
		filterClauses.push('r.u = ?');
		filterArgs.push(opts.by);
	}
	if (opts.min_price !== undefined) {
		filterClauses.push('r.price >= ?');
		filterArgs.push(opts.min_price);
	}
	if (opts.max_price !== undefined) {
		filterClauses.push('r.price <= ?');
		filterArgs.push(opts.max_price);
	}
	if (opts.geo) {
		const dLat = opts.geo.radius_km / 111.32;
		const cosLat = Math.max(Math.cos((opts.geo.lat * Math.PI) / 180), 0.01);
		const dLng = opts.geo.radius_km / (111.32 * cosLat);
		filterClauses.push(
			'(r.remote = 1 OR (r.lat BETWEEN ? AND ? AND r.lng BETWEEN ? AND ?))'
		);
		filterArgs.push(
			opts.geo.lat - dLat,
			opts.geo.lat + dLat,
			opts.geo.lng - dLng,
			opts.geo.lng + dLng
		);
	}

	const whereSql = filterClauses.join(' AND ');
	const stmts: InStatement[] = [];
	const hasVec = Array.isArray(opts.query_vector) && opts.query_vector.some((x) => x !== 0);
	const ftsQuery = opts.query_text ? sanitize_fts_query(opts.query_text) : '';

	if (hasVec) {
		const vecJson = JSON.stringify(opts.query_vector);
		stmts.push({
			sql: `SELECT r.id, r.payload, r.lat, r.lng, r.remote, vector_distance_cos(r.vec, vector32(?)) AS vec_dist
				FROM vector_top_k('idx_records_vec', vector32(?), ?) AS vt
				JOIN records AS r ON r.rowid = vt.id
				WHERE ${whereSql}
				ORDER BY vec_dist ASC
				LIMIT ?`,
			args: [vecJson, vecJson, overfetch, ...filterArgs, overfetch]
		});
	}

	if (ftsQuery) {
		stmts.push({
			sql: `SELECT r.id, r.payload, r.lat, r.lng, r.remote, bm25(records_fts) AS bm25_score
				FROM records_fts
				JOIN records AS r ON r.rowid = records_fts.rowid
				WHERE records_fts MATCH ? AND ${whereSql}
				ORDER BY bm25_score ASC
				LIMIT ?`,
			args: [ftsQuery, ...filterArgs, overfetch]
		});
	}

	if (!stmts.length) return [];

	const results = await db.batch(stmts, 'read');
	const RRF_K = 60;
	const scores = new Map<string, { score: number; payload: Record<string, unknown> | null; lat: number | null; lng: number | null; remote: number }>();

	for (const res of results) {
		const rows = res.rows ?? [];
		rows.forEach((row, rank) => {
			const id = String(row.id);
			const rrf = 1 / (RRF_K + rank + 1);
			const cur = scores.get(id);
			if (cur) {
				cur.score += rrf;
			} else {
				scores.set(id, {
					score: rrf,
					payload: parse_payload(row.payload),
					lat: row.lat != null ? Number(row.lat) : null,
					lng: row.lng != null ? Number(row.lng) : null,
					remote: Number(row.remote ?? 0)
				});
			}
		});
	}

	const fused: Pt[] = [];
	for (const [id, item] of scores.entries()) {
		if (opts.geo && item.remote !== 1) {
			if (item.lat === null || item.lng === null) continue;
			if (haversine_km(opts.geo.lat, opts.geo.lng, item.lat, item.lng) > opts.geo.radius_km) {
				continue;
			}
		}
		fused.push({ id, payload: item.payload, score: item.score });
	}

	fused.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
	return fused.slice(offset, offset + limit);
}
