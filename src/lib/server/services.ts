import { C, ensure, eq, f, new_id, qc, type QEnv } from './qdrant';

export type Service = {
	s: 'v'; // service listing
	u: string; // owner uid
	n: string; // title
	a: string; // description
	p: string; // price or terms, optional
	d: number; // created timestamp
};

export type ServiceView = Omit<Service, 's'> & {
	i: string; // listing id
	h: string; // owner's current handle
};

export class ServiceError extends Error {
	constructor(
		public c: number,
		message: string
	) {
		super(message);
	}
}

const page_size = 24;
const valid_id = (id: string) => /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id);

export async function list_services(
	env: QEnv,
	query = '',
	cursor?: string
): Promise<{ l: ServiceView[]; c: string | null }> {
	if (cursor && !valid_id(cursor)) throw new ServiceError(400, 'invalid page');
	if (query.length > 200) throw new ServiceError(400, 'search must be 200 characters or less');
	const client = await qc(env);
	const matches: { id: string; payload: Service }[] = [];
	let offset = cursor;
	for (let page = 0; page < 10; page++) {
		const result = await client.scroll(C, {
			filter: f(eq('s', 'v')),
			limit: page_size - matches.length,
			...(offset ? { offset } : {}),
			with_payload: true,
			with_vector: false
		});
		for (const point of result.points) {
			const p = point.payload as Service;
			if (p?.s === 'v' && `${p.n} ${p.a} ${p.p}`.toLowerCase().includes(query.trim().toLowerCase()))
				matches.push({ id: String(point.id), payload: p });
		}
		offset = result.next_page_offset ? String(result.next_page_offset) : undefined;
		if (!offset || matches.length === page_size) break;
	}
	const owners = [...new Set(matches.map((p) => p.payload.u))];
	const users = owners.length
		? await client.retrieve(C, { ids: owners, with_payload: true, with_vector: false })
		: [];
	const handles = new Map(
		users
			.filter((p) => p.payload?.s === 'u' && typeof p.payload.u === 'string')
			.map((p) => [String(p.id), String(p.payload!.u)])
	);
	return {
		l: matches
			.filter((p) => handles.has(p.payload.u))
			.map(({ id, payload: p }) => ({
				i: id,
				n: p.n,
				a: p.a,
				p: p.p,
				d: p.d,
				u: p.u,
				h: handles.get(p.u)!
			})),
		c: offset ?? null
	};
}

async function owned_service(env: QEnv, uid: string, id: string): Promise<Service> {
	if (!valid_id(id)) throw new ServiceError(404, 'service not found');
	const points = await (
		await qc(env)
	).retrieve(C, { ids: [id], with_payload: true, with_vector: false });
	const p = points[0]?.payload as Service | undefined;
	if (p?.s !== 'v') throw new ServiceError(404, 'service not found');
	if (p.u !== uid) throw new ServiceError(403, 'only the owner can change this service');
	return p;
}

export async function save_service(
	env: QEnv,
	uid: string,
	fields: { i?: unknown; n?: unknown; a?: unknown; p?: unknown }
): Promise<void> {
	const n = typeof fields.n === 'string' ? fields.n.trim() : '';
	const a = typeof fields.a === 'string' ? fields.a.trim() : '';
	const p = typeof fields.p === 'string' ? fields.p.trim() : '';
	const id = typeof fields.i === 'string' ? fields.i : '';
	if (!n || n.length > 80) throw new ServiceError(400, 'add a title of 1–80 characters');
	if (!a || a.length > 2000) throw new ServiceError(400, 'add a description of 1–2000 characters');
	if (p.length > 80) throw new ServiceError(400, 'price must be 80 characters or less');
	const current = id ? await owned_service(env, uid, id) : null;
	await ensure(env);
	await (
		await qc(env)
	).upsert(C, {
		wait: true,
		points: [
			{
				id: id || new_id(),
				vector: {},
				payload: { s: 'v', u: uid, n, a, p, d: current?.d ?? Date.now() }
			}
		]
	});
}

export async function delete_service(env: QEnv, uid: string, id: string): Promise<void> {
	await owned_service(env, uid, id);
	await (await qc(env)).delete(C, { wait: true, points: [id] });
}
