import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { put_photo, drop_photos } from '$lib/server/photos';
import { guard } from '$lib/server/rl';
import { assert_session_current } from '$lib/server/hub_client';

/** one listing photo: `f` the full copy, `t` the card copy, both shrunk by the browser */
export const POST: RequestHandler = async ({ request, locals, platform }) => {
	if (!locals.user || locals.user.is_device) throw error(401, 'sign in to add photos');
	await assert_session_current(env, locals.x2_ws, locals.user, locals.session_v ?? 0);
	await guard(platform, 'RL_UPLOAD', locals.user.id);
	const bucket = platform?.env?.MEDIA;
	if (!bucket) throw error(503, 'photos are unavailable right now');
	const form = await request.formData().catch(() => null);
	const id = form && (await put_photo(bucket, locals.user.id, form.get('f'), form.get('t')));
	if (!id) throw error(415, 'that file is not a photo, or it is too big');
	return json({ id });
};

/** a photo removed from the form before the listing was saved */
export const DELETE: RequestHandler = async ({ url, locals, platform }) => {
	if (!locals.user) throw error(401, 'auth');
	await assert_session_current(env, locals.x2_ws, locals.user, locals.session_v ?? 0);
	await drop_photos(platform?.env?.MEDIA, locals.user.id, [url.searchParams.get('id') ?? '']);
	return new Response(null, { status: 204 });
};
