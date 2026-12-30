import type { KVNamespace } from '@cloudflare/workers-types';
import { describe, expect, it } from 'vitest';
import { kv_bucket } from '../kv_bucket';

function fake_kv() {
	const at = new Map<string, { v: ArrayBuffer; m: unknown }>();
	const kv = {
		put: async (k: string, v: ArrayBuffer, o?: { metadata?: unknown }) =>
			void at.set(k, { v, m: o?.metadata ?? null }),
		getWithMetadata: async (k: string) => {
			const x = at.get(k);
			return { value: x ? new Response(x.v).body : null, metadata: x?.m ?? null };
		},
		delete: async (k: string) => void at.delete(k)
	};
	return { at, bucket: kv_bucket(kv as unknown as KVNamespace) };
}

describe('kv_bucket', () => {
	it('gives back the same bytes and type', async () => {
		const { bucket } = fake_kv();
		const bytes = new Uint8Array([1, 2, 3]).buffer;
		await bucket.put('l/a', bytes, { httpMetadata: { contentType: 'image/webp' } });
		const o = (await bucket.get('l/a'))!;
		const h = new Headers();
		o.writeHttpMetadata(h);
		expect(h.get('content-type')).toBe('image/webp');
		expect(new Uint8Array(await o.arrayBuffer())).toEqual(new Uint8Array(bytes));
	});

	it('is null for a missing key, and deletes one or many', async () => {
		const { at, bucket } = fake_kv();
		expect(await bucket.get('nope')).toBeNull();
		for (const k of ['a', 'b', 'c']) await bucket.put(k, new ArrayBuffer(1));
		await bucket.delete(['a', 'b']);
		await bucket.delete('c');
		expect(at.size).toBe(0);
	});
});
