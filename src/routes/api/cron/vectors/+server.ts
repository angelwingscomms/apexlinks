import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { get_secret } from '$lib/server/qdrant';
import { sweep } from '$lib/server/vectors';

// called every minute by the apexlinks-ws cron, like dispatch-scheduled
export const POST: RequestHandler = async ({ request }) => {
	const auth = request.headers.get('authorization');
	const expected = await get_secret(env.SECRET);
	if (!expected || auth !== `Bearer ${expected}`) throw error(401, 'unauthorized');
	return json({ ok: true, n: await sweep(env) });
};
