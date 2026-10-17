import { ensure, retrieve_one, upsert, uuid_from } from './qdrant';
import { quick, type AiEnv } from './or';
import type { User } from '../types';

/** a blurb only has to be short enough to read while the call connects */
const MAX_WORDS = 14;

type BlurbEnv = AiEnv;

function profile(u: User): string {
	return [u.a, u.i?.join(', '), u.ag, u.ci, u.st, u.co].filter(Boolean).join(' | ');
}

/** the cache key is the conversation id, so the same pair costs one generation ever */
const point_id = (conv: string) => uuid_from(`mb:${conv}`);

async function cached(env: BlurbEnv, conv: string): Promise<string | null> {
	const pt = await retrieve_one(env, await point_id(conv));
	const p = pt?.payload as { s?: string; t?: string } | undefined;
	return p?.s === 'mb' ? (p.t ?? '') : null;
}

async function remember(env: BlurbEnv, conv: string, t: string): Promise<void> {
	await upsert(env, [
		{ id: await point_id(conv), vector: {}, payload: { s: 'mb', t, d: Date.now() } }
	]);
}

/**
 * One line on why these two were paired, written by a model rather than by set
 * intersection — embeddings match on meaning, so the pair that matched best often
 * shares no literal interest token at all.
 *
 * Never throws and never blocks a call: an empty string means "show the plain
 * overlap instead", which is what the caller already has.
 */
export async function match_blurb(env: BlurbEnv, conv: string, a: User, b: User): Promise<string> {
	const pa = profile(a);
	const pb = profile(b);
	// two blank profiles have nothing to compare — never spend a request on them
	if (!pa || !pb) return '';

	await ensure(env);
	const hit = await cached(env, conv).catch(() => null);
	if (hit !== null) return hit;

	// '' when the model is busy: the call is already connecting, so say nothing, and never
	// cache an empty line so the next pairing tries again
	const text = await quick(
		env,
		`you introduce two people who have never met and are about to talk. reply with one line of at most ${MAX_WORDS} words, lowercase, no greeting, no quotes, no emoji. name the real thing they share, in plain words, how they see things before what they like. if they share nothing obvious, name the one thing that would make their conversation interesting anyway. never invent a fact that is not in the profiles.`,
		`person a: ${pa}\nperson b: ${pb}`
	);
	// split before unquoting: a model that answers with a quoted line and then keeps
	// talking leaves the closing quote at the end of the first line, not the string
	const line = text
		.trim()
		.split('\n')[0]
		.trim()
		.replace(/^["']|["']$/g, '')
		.slice(0, 120);
	if (line) await remember(env, conv, line).catch(() => {});
	return line;
}
