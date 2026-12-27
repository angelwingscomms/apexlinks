import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { photo_key } from '$lib/server/photos';

const ID = /^[\w-]{6,64}\/[0-9a-f-]{36}(\.t)?$/;

// listing photos never change once stored (an edit makes a new id), so the edge keeps them a
// day: R2 is read about once a day per photo per data centre, and a deleted photo is gone
// everywhere within a day
export const GET: RequestHandler = async ({ params, request, platform }) => {
	if (!ID.test(params.id)) throw error(404, 'not found');
	const cache = (platform?.caches as unknown as { default?: Cache } | undefined)?.default;
	const key = new Request(new URL(request.url).origin + '/img/' + params.id);
	const hit = await cache?.match(key).catch(() => undefined);
	// a cached response's headers are frozen, and the app may still need to add a cookie
	if (hit) return new Response(hit.body, hit);

	const bucket = platform?.env?.MEDIA;
	if (!bucket) throw error(503, 'photos are unavailable right now');
	const t = params.id.endsWith('.t');
	const obj = await bucket
		.get(photo_key(t ? params.id.slice(0, -2) : params.id, t))
		.catch((cause) => {
			console.error('photo storage', cause);
			throw error(503, 'photos are unavailable right now');
		});
	if (!obj) throw error(404, 'not found');
	const h = new Headers();
	obj.writeHttpMetadata(h);
	h.set('etag', obj.httpEtag);
	h.set('cache-control', 'public, max-age=86400');
	const res = new Response(obj.body, { headers: h });
	if (cache) platform?.ctx?.waitUntil(cache.put(key, res.clone()));
	return res;
};
