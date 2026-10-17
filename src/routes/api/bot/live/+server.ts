import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { guard } from '$lib/server/rl';
import { env } from '$env/dynamic/private';
import { live_grant, type LiveEnv } from '$lib/server/companion';
import { get_user } from '$lib/server/user';

// Mints a short-lived voice token (gemini auth_token or xAI client secret) so the long-lived
// key never reaches the browser. On gemini the system prompt rides in the token's constraints,
// so the client cannot replace it; on grok it has to be sent client side (see grok_token).
export const POST: RequestHandler = async ({ locals, platform, url }) => {
	if (!locals.user) throw error(401, 'auth');
	await guard(platform, 'RL_AI', locals.user.id);
	const provider = url.searchParams.get('p') === 'grok' ? 'grok' : 'gemini';
	const about = (await get_user(env, locals.user.id).catch(() => null))?.a ?? '';
	try {
		return Response.json(await live_grant((platform?.env ?? {}) as LiveEnv, provider, about), {
			headers: { 'cache-control': 'no-store' }
		});
	} catch {
		throw error(503, 'voice down');
	}
};
