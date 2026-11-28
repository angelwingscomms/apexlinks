import { get_secret, DIM, ZV, type QEnv, type SecretVal } from './qdrant';

const OPENROUTER = 'https://openrouter.ai/api/v1';
const EMBED_MODEL = 'nvidia/nemotron-3.5-embed-8b:free';
const QUICK_MODEL = 'liquid/lfm-2.5-2.6b:free';

// The 8B model returns 4096 numbers. Its first 2048, rescaled to length 1, rank as well as all
// 4096 (bench in 5ca74b7) and fit the collections' size, so nothing has to be rebuilt.
function fit(v: unknown): number[] | null {
	if (!Array.isArray(v) || v.length < DIM) return null;
	const c = (v as number[]).slice(0, DIM);
	let n = 0;
	for (const x of c) n += x * x;
	n = Math.sqrt(n);
	return n ? c.map((x) => x / n) : null;
}

type Limiter = { limit(o: { key: string }): Promise<{ success: boolean }> };
export type AiEnv = QEnv & {
	OPENROUTER?: SecretVal;
	RL_OR_P?: Limiter;
	RL_OR_Q?: Limiter;
	RL_OR_QUICK?: Limiter;
};

// OpenRouter's free tier allows 20 requests a minute for the whole key, and red9.me shares the
// key. Each use spends its own slice (wrangler.jsonc ratelimits, same namespace ids in both
// apps), so a burst of searches cannot starve the sweeper, and the reverse. No binding, no cap.
const slice = async (l?: Limiter) => !l || (await l.limit({ key: 'or' })).success;

/** p = a document someone may find (profile, post, room), q = what a person typed to search */
export type EmbedKind = 'p' | 'q';

// nemotron is trained with these prefixes and OpenRouter does not add them
const prefix = (kind: EmbedKind, text: string) =>
	`${kind === 'q' ? 'query' : 'passage'}: ${text.trim().slice(0, 8000)}`;

/**
 * One vector per text, in order. A text that could not be embedded comes back as ZV, so callers
 * keep their existing "all zeros means no vector" checks, also when the slice of the free tier
 * is spent. Stored text is batched by the sweeper in vectors.ts; only search queries embed
 * inline. A list of kinds gives each text its own; such a mixed batch is background indexing
 * and spends the document slice.
 */
export async function embed_many(
	env: AiEnv,
	texts: string[],
	kind: EmbedKind | EmbedKind[] = 'p'
): Promise<number[][]> {
	const key = await get_secret(env.OPENROUTER);
	const out = texts.map(() => ZV);
	const todo = texts.map((t, i) => [t, i] as const).filter(([t]) => t.trim());
	if (!key || !todo.length || !(await slice(kind === 'q' ? env.RL_OR_Q : env.RL_OR_P)))
		return out;
	try {
		const r = await fetch(`${OPENROUTER}/embeddings`, {
			method: 'POST',
			headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
			body: JSON.stringify({
				model: EMBED_MODEL,
				input: todo.map(([t, i]) => prefix(Array.isArray(kind) ? kind[i] : kind, t))
			}),
			signal: AbortSignal.timeout(15_000)
		});
		if (!r.ok) {
			console.error('[EMBED]', r.status, (await r.text().catch(() => '')).slice(0, 200));
			return out;
		}
		const j = (await r.json()) as { data?: { embedding?: unknown; index?: number }[] };
		(j.data ?? []).forEach((d, n) => {
			const v = fit(d.embedding);
			const slot = todo[d.index ?? n]?.[1];
			if (slot !== undefined && v) out[slot] = v;
		});
	} catch (e) {
		console.error('[EMBED] failed', e);
	}
	return out;
}

export async function embed(env: AiEnv, text: string, kind: EmbedKind = 'p'): Promise<number[]> {
	return (await embed_many(env, [text], kind))[0];
}

/**
 * One short completion from the small fast model, or '' when it is down, rate limited or says
 * nothing. Callers treat '' as "skip this nicety", never as an error the user has to see.
 */
export async function quick(
	env: AiEnv,
	system: string,
	user: string,
	max_tokens = 1200
): Promise<string> {
	const key = await get_secret(env.OPENROUTER);
	if (!key || !(await slice(env.RL_OR_QUICK))) return '';
	try {
		const r = await fetch(`${OPENROUTER}/chat/completions`, {
			method: 'POST',
			headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
			// lfm always reasons first, so max_tokens has to leave room for that before the answer
			body: JSON.stringify({
				model: QUICK_MODEL,
				messages: [
					{ role: 'system', content: system },
					{ role: 'user', content: user }
				],
				max_tokens,
				temperature: 0.4
			}),
			signal: AbortSignal.timeout(30_000)
		});
		if (!r.ok) {
			console.error('[QUICK]', r.status, (await r.text().catch(() => '')).slice(0, 200));
			return '';
		}
		const j = (await r.json()) as { choices?: { message?: { content?: unknown } }[] };
		const c = j.choices?.[0]?.message?.content;
		return typeof c === 'string' ? c.trim() : '';
	} catch (e) {
		console.error('[QUICK] failed', e);
		return '';
	}
}
