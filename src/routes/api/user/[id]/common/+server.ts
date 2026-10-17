import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { retrieve_one } from '$lib/server/qdrant';
import { whats_in_common } from '$lib/server/common';
import type { User } from '$lib/types';

export const GET: RequestHandler = async ({ params, locals }) => {
	if (!locals.user) throw error(401, 'auth');
	const viewer = (await retrieve_one(env, locals.user.id))?.payload as unknown as User | undefined;
	const other = (await retrieve_one(env, params.id))?.payload as unknown as User | undefined;
	if (!viewer || !other) return json({ ok: false, reason: 'blank_profiles' });

	const r = await whats_in_common(env, viewer, other);
	return json(r, { status: r.ok || r.reason !== 'busy' ? 200 : 503 });
};
