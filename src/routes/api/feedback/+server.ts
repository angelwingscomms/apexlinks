import { error, json } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { ensure, upsert, uuid_from, new_id } from '$lib/server/qdrant';
import { guard } from '$lib/server/rl';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, locals, platform, getClientAddress }) => {
	await guard(platform, 'RL_SEND', getClientAddress());
	const body = (await request.json().catch(() => null)) as { text?: unknown; path?: unknown } | null;
	const text = typeof body?.text === 'string' ? body.text.trim() : '';
	if (!text || text.length > 2000) throw error(400, 'enter feedback up to 2000 characters');
	const path = typeof body?.path === 'string' ? body.path.slice(0, 200) : '';
	await ensure(env);
	await upsert(env, [{ id: await uuid_from(`feedback:${new_id()}`), vector: {}, payload: {
		s: 'fb', x: text, p: path, d: Date.now(), ...(locals.user ? { f: locals.user.id } : {})
	} }]);
	return json({ ok: true });
};
