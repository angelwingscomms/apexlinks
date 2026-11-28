import { describe, expect, it, vi } from 'vitest';
import { put_photo, drop_photos, valid_photo } from '../photos';

const uid = 'user-aaaa';
const webp = new Blob([new Uint8Array([82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80, 1, 2])]);
const jpg = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2])]);
const html = new Blob(['<script>alert(1)</script>']);
const bucket = () => ({ put: vi.fn(), get: vi.fn(), delete: vi.fn().mockResolvedValue(undefined) });

describe('listing photos', () => {
	it('stores the full and card copies under the uploader, typed by their real bytes', async () => {
		const b = bucket();
		const id = await put_photo(b, uid, webp, jpg);
		expect(valid_photo(uid, id!)).toBe(true);
		expect(b.put.mock.calls.map((c) => [c[0], c[2].httpMetadata.contentType])).toEqual([
			[`l/${id}`, 'image/webp'],
			[`l/${id}.t`, 'image/jpeg']
		]);
	});

	it('refuses anything that is not a photo, without writing', async () => {
		const b = bucket();
		expect(await put_photo(b, uid, html, jpg)).toBeNull();
		expect(await put_photo(b, uid, webp, null)).toBeNull();
		expect(b.put).not.toHaveBeenCalled();
	});

	it('deletes only the caller’s own photos', async () => {
		const b = bucket();
		const mine = `${uid}/00000000-0000-4000-8000-000000000001`;
		await drop_photos(b, uid, [mine, 'other-user/00000000-0000-4000-8000-000000000002']);
		expect(b.delete).toHaveBeenCalledWith([`l/${mine}`, `l/${mine}.t`]);
	});
});
