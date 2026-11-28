import {
	V,
	drop_vector,
	type Filter,
	range,
	retrieve_one,
	scroll,
	set_payload,
	update_vectors
} from './qdrant';
import { embed_many, type AiEnv } from './or';
import { EM } from './model';

// Every vector in the collection is made here, from the point's own text. Writers never embed:
// they stamp `es` with stale() and the sweeper embeds a batch a minute. The model's free tier
// allows 20 requests a minute for the whole app, so an inline embed per keystroke-debounced
// profile save would starve every search.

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

/** the text a point is embedded from; '' when it has none */
export function doc_text(p: Record<string, unknown>): string {
	if (p.s === 'u') return user_text(p.a as string, p.i as string[]);
	if (p.s === 'g') return group_text(String(p.nm ?? ''), String(p.ds ?? ''), p.tgs as string[]);
	if (p.s === 'w') return wa_text(String(p.n ?? ''), String(p.a ?? ''), (p.l as string[]) ?? []);
	if (p.s === 'po') return String(p.x ?? '').trim();
	return '';
}

/** spread into a payload whose embed text just changed */
export const stale = (): { es: number } => ({ es: Date.now() });

const vec_of = (raw: unknown): number[] | null => {
	const v = Array.isArray(raw) ? raw : (raw as Record<string, number[]> | undefined)?.[V];
	return Array.isArray(v) && v.some((x) => x !== 0) ? v : null;
};

// Clears the flag only when nobody changed the text while it was being embedded: a newer save
// re-stamps es, and that save must still be embedded on the next pass. Stamps the model either way.
async function settle(env: AiEnv, id: string, es: number): Promise<void> {
	const now = await retrieve_one(env, id);
	const same = (Number(now?.payload?.es) || 0) === (es || 0);
	await set_payload(env, id, same ? { es: 0, em: EM } : { em: EM });
}

// stale text, or a vector from an older model: both need embedding again
const STALE = { should: [range('es', 1), { must_not: [{ key: 'em', match: { value: EM } }] }] };

/** embeds up to k stale points in one request; returns how many got a vector */
export async function sweep(env: AiEnv, k = 8): Promise<number> {
	const pts = await scroll(env, STALE as unknown as Filter, k);
	if (!pts.length) return 0;
	const texts = pts.map((p) => doc_text(p.payload ?? {}));
	const vecs = await embed_many(env, texts, 'p');
	let done = 0;
	for (let n = 0; n < pts.length; n++) {
		const id = String(pts[n].id);
		const es = Number(pts[n].payload?.es);
		if (!texts[n]) {
			await drop_vector(env, id).catch(() => {});
			await settle(env, id, es);
			continue;
		}
		if (!vecs[n].some((x) => x !== 0)) continue;
		await update_vectors(env, id, vecs[n]);
		await settle(env, id, es);
		done++;
	}
	return done;
}

/**
 * The point's vector, embedded now if its text changed since the last sweep. For the moments a
 * minute-old vector is not good enough: someone pressing start right after writing about
 * themselves. Falls back to the stale vector, then null.
 */
export async function fresh_vector(env: AiEnv, id: string): Promise<number[] | null> {
	const p = await retrieve_one(env, id, true);
	if (!p) return null;
	const have = vec_of(p.vector);
	const es = Number(p.payload?.es) || 0;
	if (!es && p.payload?.em === EM) return have;
	const text = doc_text(p.payload ?? {});
	if (!text) return null;
	const [v] = await embed_many(env, [text], 'p');
	if (!v.some((x) => x !== 0)) return have;
	await update_vectors(env, id, v);
	await settle(env, id, es);
	return v;
}
