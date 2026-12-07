import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { get_image, sign_key, is_vo_key, owns_key } from '$lib/server/media';
import { get_secret } from '$lib/server/qdrant';
import { ct_eq } from '$lib/server/crypto';
import { get_group } from '$lib/server/group';
import { dm_history_exists } from '$lib/server/chat';

export const GET: RequestHandler = async ({ params, url, locals, platform }) => {
	if (params.key.startsWith('qdrant/')) throw error(403, 'forbidden');

	const exp = Number(url.searchParams.get('e'));
	const sig = url.searchParams.get('s');
	const vo = is_vo_key(params.key);

	if (exp && sig) {
		if (exp < Date.now()) throw error(403, 'expired');
		const secret = await get_secret(env.SECRET);
		if (!secret || !ct_eq(sig, await sign_key(secret, params.key, exp))) throw error(403, 'bad_sig');
	} else {
		// A view-once object is never readable on a session alone. The only way in is the
		// two-minute signature that /api/messages/[id]/view mints, once, per recipient.
		if (vo) throw error(403, 'signature_required');
		if (!locals.user) throw error(401, 'auth');
		if (!(await may_read_key(env, locals.user.id, params.key, url))) throw error(403, 'forbidden');
	}

	const bucket = platform?.env?.MEDIA;
	if (!bucket) throw error(503, 'media_unconfigured');
	const obj = await get_image(bucket, params.key);
	if (!obj) throw error(404, 'not found');
	const h = new Headers();
	obj.writeHttpMetadata(h);
	h.set('etag', obj.httpEtag);
	const filename = (params.key.split('/').pop() ?? 'file').replace(/[^a-zA-Z0-9._-]/g, '_');
	h.set('content-disposition', `inline; filename="${filename}"`);
	h.set('x-content-type-options', 'nosniff');
	// view-once bytes must not survive in a disk cache after the object itself is destroyed
	h.set('cache-control', vo ? 'no-store, private' : 'private, max-age=86400');
	return new Response(obj.body, { headers: h });
};

async function may_read_key(
	qenv: typeof env,
	uid: string,
	key: string,
	url: URL
): Promise<boolean> {
	if (owns_key(uid, key)) return true;
	const owner = key.split('/')[0];
	if (!owner) return false;
	const g = url.searchParams.get('g');
	if (g) {
		const group = await get_group(qenv, g);
		return !!group?.members.includes(uid) && group.members.includes(owner);
	}
	if (owner === uid) return true;
	return dm_history_exists(qenv, uid, owner);
}
