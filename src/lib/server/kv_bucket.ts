// The three bucket calls the app makes, on top of Workers KV, because R2 is switched off on the
// account. KV's free plan holds 1 GB, takes 1,000 writes a day (a photo is two) and 25 MB a value,
// which is more than our biggest file.
import type { KVNamespace } from '@cloudflare/workers-types';

type Meta = { contentType?: string; cacheControl?: string };

export const kv_bucket = (kv: KVNamespace): MediaBucket => ({
	put: (key, value, o) => kv.put(key, value, { metadata: o?.httpMetadata }),
	async get(key) {
		const { value, metadata } = await kv.getWithMetadata<Meta>(key, 'stream');
		if (!value) return null;
		const body = value as unknown as ReadableStream;
		return {
			body,
			httpEtag: `"${key}"`,
			httpMetadata: metadata ?? undefined,
			arrayBuffer: () => new Response(body).arrayBuffer(),
			writeHttpMetadata(h) {
				if (metadata?.contentType) h.set('content-type', metadata.contentType);
				if (metadata?.cacheControl) h.set('cache-control', metadata.cacheControl);
			}
		};
	},
	async delete(keys) {
		await Promise.all([keys].flat().map((k) => kv.delete(k)));
	}
});
