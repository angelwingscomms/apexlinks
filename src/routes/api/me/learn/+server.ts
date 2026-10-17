import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { guard } from '$lib/server/rl';
import { learn } from '$lib/server/learn';

// the companion's learn tool, batched by the browser: 1-9 facts at a time
export const POST: RequestHandler = async ({ request, locals, platform }) => {
	if (!locals.user) throw error(401, 'auth');
	await guard(platform, 'RL_AI', locals.user.id);
	const b = (await request.json().catch(() => null)) as { facts?: unknown } | null;
	const facts = Array.isArray(b?.facts) ? b.facts.filter((f) => typeof f === 'string') : [];
	if (!facts.length || facts.length > 9) throw error(400, 'facts');
	return json(await learn(env, locals.user.id, facts as string[]));
};
