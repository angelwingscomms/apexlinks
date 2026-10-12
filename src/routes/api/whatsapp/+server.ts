import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { add_wa, search_wa, WaError } from '$lib/server/whatsapp';
import { guard } from '$lib/server/rl';
import { ensure_device_session } from '$lib/server/device';

const CODES: Record<string, number> = { bad_link: 400, name_required: 400, already_listed: 409 };

export const GET: RequestHandler = async ({ url, locals, platform }) => {
	await guard(platform, 'RL_SEARCH', locals.user?.id ?? locals.device_id ?? 'anon');
	return json(await search_wa(env, (url.searchParams.get('q') ?? '').trim().slice(0, 200)));
};

export const POST: RequestHandler = async ({
	request,
	locals,
	platform,
	cookies,
	getClientAddress
}) => {
	const me =
		locals.user ?? (await ensure_device_session(env, platform, locals, cookies, getClientAddress));
	if (!me) throw error(401, 'auth');
	await guard(platform, 'RL_POST', me.id);
	try {
		return json(await add_wa(env, me.id, (await request.json().catch(() => null)) ?? {}), {
			status: 201
		});
	} catch (e) {
		if (e instanceof WaError && CODES[e.message]) throw error(CODES[e.message], e.message);
		throw error(503, 'unavailable');
	}
};
