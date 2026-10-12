import {
	ZV,
	V,
	ensure,
	upsert,
	retrieve_one,
	search,
	scroll,
	f,
	eq,
	uuid_from,
	type QEnv
} from './qdrant';
import { embed } from './or';

export interface WaLink {
	s: 'w'; // tenant: whatsapp group link
	i: string; // invite code, case-sensitive; link is https://chat.whatsapp.com/<i>
	n: string; // name, <=80
	a: string; // about, <=500, may be ''
	l?: string[]; // tags, stored only when non-empty
	b: string; // uid that added it
	d: number; // added ts
}

// u: canonical invite url, n: name, a: about, l: tags, d: added ts, m: match score (search only)
export type WaView = { u: string; n: string; a: string; l?: string[]; d: number; m?: number };

export class WaError extends Error {}

const W = f(eq('s', 'w'));

const view = (w: WaLink, m?: number): WaView => ({
	u: `https://chat.whatsapp.com/${w.i}`,
	n: w.n,
	a: w.a,
	...(w.l?.length ? { l: w.l } : {}),
	d: w.d,
	...(m === undefined ? {} : { m })
});

export function wa_code(raw: string): string | null {
	try {
		const t = raw.trim();
		const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
		const code = u.pathname.replace(/^\/(invite\/)?/, '').replace(/\/$/, '');
		return ['chat.whatsapp.com', 'www.chat.whatsapp.com'].includes(u.hostname) &&
			/^[A-Za-z0-9]{20,24}$/.test(code)
			? code
			: null;
	} catch {
		return null;
	}
}

const clean_tags = (l?: unknown): string[] =>
	Array.isArray(l)
		? [
				...new Set(
					l
						.filter((x): x is string => typeof x === 'string')
						.map((x) => x.trim().toLowerCase().slice(0, 24))
						.filter(Boolean)
				)
			].slice(0, 8)
		: [];

export async function add_wa(
	env: QEnv,
	b: string,
	body: { u?: string; n?: string; a?: string; l?: unknown }
): Promise<WaView> {
	await ensure(env);
	const i = wa_code(body.u ?? '');
	if (!i) throw new WaError('bad_link');
	const n = (body.n ?? '').trim().slice(0, 80);
	if (!n) throw new WaError('name_required');
	const id = await uuid_from(`wa:${i}`);
	if ((await retrieve_one(env, id, false, true))?.payload?.s === 'w')
		throw new WaError('already_listed');
	const a = (body.a ?? '').trim().slice(0, 500);
	const l = clean_tags(body.l);
	const vec = await embed(
		env,
		`whatsapp_group: ${n}${a ? ` | about: ${a}` : ''}${l.length ? ` | tags: ${l.join(', ')}` : ''}`
	);
	if (vec === ZV) throw new WaError('embed_failed');
	const w: WaLink = { s: 'w', i, n, a, ...(l.length ? { l } : {}), b, d: Date.now() };
	await upsert(env, [
		{ id, vector: { [V]: vec }, payload: w as unknown as Record<string, unknown> }
	]);
	return view(w);
}

export async function search_wa(env: QEnv, q: string, limit = 20): Promise<WaView[]> {
	await ensure(env);
	const vec = q ? await embed(env, q) : ZV;
	if (vec === ZV)
		return (await scroll(env, W, limit, undefined, { key: 'd', direction: 'desc' })).map((p) =>
			view(p.payload as unknown as WaLink)
		);
	return (await search(env, vec, W, limit)).map((h) =>
		view(h.payload as unknown as WaLink, h.score)
	);
}
