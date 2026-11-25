import { get_secret, DIM, ZV, type QEnv, type SecretVal } from './qdrant';

const OPENROUTER = 'https://openrouter.ai/api/v1';
const EMBED_MODEL = 'nvidia/nemotron-3.5-embed-1b:free';
const QUICK_MODEL = 'liquid/lfm-2.5-2.6b:free';

export type AiEnv = QEnv & { OPENROUTER?: SecretVal };

/** p = a document someone may find (profile, post, room), q = what a person typed to search */
export type EmbedKind = 'p' | 'q';

// nemotron is trained with these prefixes and OpenRouter does not add them
const prefix = (kind: EmbedKind, text: string) =>
	`${kind === 'q' ? 'query' : 'passage'}: ${text.trim().slice(0, 8000)}`;

/**
 * One vector per text, in order. A text that could not be embedded comes back as ZV, so
 * callers keep their existing "all zeros means no vector" checks. Free-tier limits are 20
 * requests a minute for the whole app, which is why documents are batched by the sweeper in
 * vectors.ts and only search queries embed inline.
 */
export async function embed_many(
	env: AiEnv,
	texts: string[],
	kind: EmbedKind = 'p'
): Promise<number[][]> {
	const key = await get_secret(env.OPENROUTER);
	const out = texts.map(() => ZV);
	const todo = texts.map((t, i) => [t, i] as const).filter(([t]) => t.trim());
	if (!key || !todo.length) return out;
	try {
		const r = await fetch(`${OPENROUTER}/embeddings`, {
			method: 'POST',
			headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
			body: JSON.stringify({ model: EMBED_MODEL, input: todo.map(([t]) => prefix(kind, t)) }),
			signal: AbortSignal.timeout(15_000)
		});
		if (!r.ok) {
			console.error('[EMBED]', r.status, (await r.text().catch(() => '')).slice(0, 200));
			return out;
		}
		const j = (await r.json()) as { data?: { embedding?: unknown; index?: number }[] };
		(j.data ?? []).forEach((d, n) => {
			const v = d.embedding;
			const slot = todo[d.index ?? n]?.[1];
			if (slot !== undefined && Array.isArray(v) && v.length === DIM) out[slot] = v as number[];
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
	if (!key) return '';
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
