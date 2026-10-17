import { ABOUT_MAX } from '../limits';
import { quick, type AiEnv } from './or';
import { save_profile } from './profile';
import { get_user, patch_user } from './user';

const SYSTEM =
	'you keep a short description a person wrote about themselves on a site for meeting people who are like them. merge the new facts into it. write in first person, lowercase, plain words, no lists or headings. keep everything the new facts do not contradict; when a fact contradicts the description, the fact wins. fold repeats together. prefer how they think, feel, value and see the world over trivia. never add names of other people, contact details, exact places or health details. stay under 1500 characters. reply with the description only.';

const KEEP = 27;

/** the small model's answer, or null when it is not a description we can trust */
export function clean(answer: string, before: string): string | null {
	const a = answer
		.trim()
		.replace(/^description:\s*/i, '')
		.replace(/^["“']+|["”']+$/g, '')
		.trim()
		.toLowerCase();
	if (!a || a.length > ABOUT_MAX) return null;
	// a small model that drops most of what was there has lost the person, not summarised them
	if (before.length > 200 && a.length < before.length * 0.6) return null;
	return a;
}

/**
 * Merges what the companion learned into the person's description. Facts that cannot be merged
 * right now (model down, rate limited, a bad answer) wait in lq for the next call.
 */
export async function learn(
	env: AiEnv,
	uid: string,
	facts: string[]
): Promise<{ a: string; saved: boolean }> {
	const u = await get_user(env, uid, true);
	if (!u) throw new Error('no_user');
	const before = u.a ?? '';
	const pending = [
		...(u.lq ?? []),
		...facts.map((f) => f.trim().slice(0, 300)).filter(Boolean)
	].slice(-KEEP);
	if (!pending.length) return { a: before, saved: false };
	const answer = await quick(
		env,
		SYSTEM,
		`description:\n${before || '(empty)'}\n\nnew facts:\n${pending.map((f) => `- ${f}`).join('\n')}`
	);
	const a = clean(answer, before);
	if (!a) {
		await patch_user(env, uid, { lq: pending });
		return { a: before, saved: false };
	}
	await save_profile(env, uid, { about: a });
	await patch_user(env, uid, { lq: undefined });
	return { a, saved: true };
}
