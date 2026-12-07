import {
	DIM,
	ZV,
	__reset_turso,
	clear_payload_col,
	ensure_schema,
	get_secret,
	remove_col,
	retrieve_many_col,
	retrieve_one_col,
	scroll_col,
	search_col,
	set_payload_col,
	upsert_col,
	type Cond,
	type Filter,
	type OrderBy,
	type Pt,
	type QEnv,
	type SecretVal
} from './turso';

export { b64u, unb64u } from '../b64';
export { DIM, ZV, get_secret };
export type { Cond, Filter, OrderBy, Pt, QEnv, SecretVal };

export const C = 'x2live';
export const L = 'x2_listing';
export const W = 'x2_want';
export const V = 'n';

export function __reset_qdrant(): void {
	__reset_turso();
}

// deterministic UUID from an external id (e.g. google sub)
export async function uuid_from(s: string): Promise<string> {
	const h = new Uint8Array(
		await crypto.subtle.digest('SHA-256', new TextEncoder().encode('x2:' + s))
	);
	const x = [...h.slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('');
	return `${x.slice(0, 8)}-${x.slice(8, 12)}-4${x.slice(13, 16)}-8${x.slice(17, 20)}-${x.slice(20, 32)}`;
}

export const new_id = (): string => crypto.randomUUID();

// filter helpers: eq('s','o'), f(eq('s','o'), eq('j', id))
export const eq = (key: string, value: string | number): Cond => ({ key, match: { value } });
export const range = (key: string, gte?: number, lte?: number): Cond => ({
	key,
	range: { ...(gte !== undefined ? { gte } : {}), ...(lte !== undefined ? { lte } : {}) }
});
export const f = (...conds: Cond[]): Filter => ({ must: conds });
export const f_or = (musts: Cond[], any_of: Cond[]): Filter => ({
	must: musts,
	min_should: { conditions: any_of, min_count: 1 }
});
export const f_not = (musts: Cond[], nots: Cond[]): Filter => ({ must: musts, must_not: nots });

export function ensure(env: QEnv): Promise<void> {
	return ensure_schema(env).catch(() => {});
}

export async function scroll(
	env: QEnv,
	filter: Filter,
	limit = 1000,
	offset?: number,
	order_by?: OrderBy
): Promise<Pt[]> {
	return scroll_col(env, C, filter, limit, offset, order_by).catch(() => []);
}

export async function retrieve_one(
	env: QEnv,
	id: string,
	with_vector = false,
	strict = false
): Promise<Pt | null> {
	return retrieve_one_col(env, C, id, with_vector, strict);
}

export async function retrieve_many(env: QEnv, ids: string[]): Promise<Pt[]> {
	return retrieve_many_col(env, C, ids).catch(() => []);
}

export async function search(
	env: QEnv,
	vector: number[],
	filter: Filter,
	limit = 12,
	offset?: number
): Promise<Pt[]> {
	return search_col(env, C, vector, filter, limit, offset ?? 0).catch(() => []);
}

export async function remove(env: QEnv, ids: string[]): Promise<void> {
	return remove_col(env, C, ids);
}

export async function upsert(env: QEnv, points: Pt[]): Promise<void> {
	return upsert_col(env, C, points);
}

export async function set_payload(
	env: QEnv,
	id: string,
	payload: Record<string, unknown>
): Promise<void> {
	return set_payload_col(env, C, id, payload);
}

/**
 * Removes keys outright rather than setting them to null. Destroying content — a burnt
 * view-once message, a message deleted for everyone — has to leave nothing behind to read
 * back, and a null still tells you the key was there.
 */
export async function clear_payload(env: QEnv, id: string, keys: string[]): Promise<void> {
	return clear_payload_col(env, C, id, keys);
}
