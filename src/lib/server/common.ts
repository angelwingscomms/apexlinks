import { quick, type AiEnv } from './or';
import type { User } from '../types';

function profile_summary(u: User): string {
	return [u.a, u.i?.join(', '), u.ag, u.co, u.st, u.ci].filter(Boolean).join(' | ');
}

export type CommonReason = 'busy' | 'blank_profiles';

const SYSTEM =
	'you tell one person what they share with another. reply with one sentence, lowercase, no greeting, no quotes, no emoji. name the real thing they share, in plain words, about how they see things where you can. never invent a fact that is not in the profiles.';

/** free: it is the heart of the product, and the model is free */
export async function whats_in_common(
	env: AiEnv,
	a: User,
	b: User
): Promise<{ ok: true; text: string } | { ok: false; reason: CommonReason }> {
	const pa = profile_summary(a);
	const pb = profile_summary(b);
	if (!pa || !pb) return { ok: false, reason: 'blank_profiles' };
	const line = (await quick(env, SYSTEM, `person a: ${pa}\nperson b: ${pb}`))
		.split('\n')[0]
		.trim()
		.replace(/^["']|["']$/g, '')
		.slice(0, 200);
	return line ? { ok: true, text: line } : { ok: false, reason: 'busy' };
}
