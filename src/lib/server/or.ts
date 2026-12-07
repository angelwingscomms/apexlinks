import { get_secret, DIM, ZV, type QEnv, type SecretVal } from './qdrant';

const SUBQ_URL = 'https://api.subq.ai/v1';
const EMBED_MODEL = '@cf/baai/bge-m3';
const QUICK_MODEL = 'subq-savant-latest';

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
	AI?: { run: (model: string, input: unknown) => Promise<unknown> };
	SUBQ_API_KEY?: SecretVal;
	OPENROUTER?: SecretVal;
	RL_OR_P?: Limiter;
	RL_OR_Q?: Limiter;
	RL_OR_QUICK?: Limiter;
};

const slice = async (l?: Limiter) => !l || (await l.limit({ key: 'or' })).success;

/** p = a document someone may find (profile, post, room), q = what a person typed to search */
export type EmbedKind = 'p' | 'q';

/**
 * One vector per text, in order. Uses Cloudflare Workers AI (@cf/baai/bge-m3, 1024-d, normalized).
 * A text that could not be embedded comes back as ZV, so callers keep their existing
 * "all zeros means no vector" checks.
 */
export async function embed_many(
	env: AiEnv,
	texts: string[],
	kind: EmbedKind | EmbedKind[] = 'p'
): Promise<number[][]> {
	const out = texts.map(() => ZV);
	const todo = texts.map((t, i) => [t.trim().slice(0, 8000), i] as const).filter(([t]) => t);
	if (!env.AI || !todo.length || !(await slice(kind === 'q' ? env.RL_OR_Q : env.RL_OR_P)))
		return out;
	try {
		const res = (await env.AI.run(EMBED_MODEL, {
			text: todo.map(([t]) => t)
		})) as { data?: unknown[] } | null;
		const data = res?.data ?? [];
		data.forEach((raw, n) => {
			const v = fit(raw);
			const slot = todo[n]?.[1];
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
 * One short completion from SubQ Savant, or '' when it is down, rate limited or says
 * nothing. Callers treat '' as "skip this nicety", never as an error the user has to see.
 */
export async function quick(
	env: AiEnv,
	system: string,
	user: string,
	max_tokens = 1200
): Promise<string> {
	const key = await get_secret(env.SUBQ_API_KEY, env.OPENROUTER);
	if (!key || !(await slice(env.RL_OR_QUICK))) return '';
	try {
		const r = await fetch(`${SUBQ_URL}/chat/completions`, {
			method: 'POST',
			headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
			body: JSON.stringify({
				model: QUICK_MODEL,
				messages: [
					{ role: 'system', content: system },
					{ role: 'user', content: user }
				],
				max_tokens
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
