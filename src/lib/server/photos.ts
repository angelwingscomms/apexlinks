// Listing photos live in R2 under `l/<uid>/<uuid>` (full) and `l/<uid>/<uuid>.t` (card size).
// They are public on purpose: a listing is an advert, and its photo must show in search
// results, Google and WhatsApp link previews to anyone, signed in or not.
const ID = /^[\w-]{6,64}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MAX_FULL = 1_500_000;
const MAX_THUMB = 250_000;

export const valid_photo = (uid: string, id: string) => ID.test(id) && id.startsWith(`${uid}/`);
export const photo_key = (id: string, t = false) => `l/${id}${t ? '.t' : ''}`;

/** the type the bytes really are, from their first bytes; null for anything but webp or jpeg */
function sniff(b: Uint8Array): string | null {
	if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
	const tag = (o: number) => String.fromCharCode(...b.subarray(o, o + 4));
	if (tag(0) === 'RIFF' && tag(8) === 'WEBP') return 'image/webp';
	return null;
}

async function bytes(v: FormDataEntryValue | Blob | null, max: number) {
	if (!(v instanceof Blob) || !v.size || v.size > max) return null;
	const b = await v.arrayBuffer();
	const type = sniff(new Uint8Array(b.slice(0, 12)));
	return type ? { b, type } : null;
}

/** stores both copies; returns the new photo id, or null when the files are not photos */
export async function put_photo(
	bucket: MediaBucket,
	uid: string,
	full: FormDataEntryValue | Blob | null,
	thumb: FormDataEntryValue | Blob | null
): Promise<string | null> {
	const [f, t] = await Promise.all([bytes(full, MAX_FULL), bytes(thumb, MAX_THUMB)]);
	if (!f || !t) return null;
	const id = `${uid}/${crypto.randomUUID()}`;
	const meta = (type: string) => ({
		httpMetadata: { contentType: type, cacheControl: 'public, max-age=31536000, immutable' }
	});
	await Promise.all([
		bucket.put(photo_key(id), f.b, meta(f.type)),
		bucket.put(photo_key(id, true), t.b, meta(t.type))
	]);
	return id;
}

/** deletes photos the uploader owns; ids that are not theirs are ignored */
export async function drop_photos(
	bucket: MediaBucket | undefined,
	uid: string,
	ids: string[]
): Promise<void> {
	const mine = ids.filter((id) => valid_photo(uid, id));
	if (!bucket || !mine.length) return;
	await bucket.delete(mine.flatMap((id) => [photo_key(id), photo_key(id, true)])).catch(() => {});
}
