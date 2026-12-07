// Image storage on R2. Keys are `<uid>/<uuid>.<ext>` so a user's uploads are one prefix
// and nothing a client sends decides the path.
const TYPES: Record<string, string> = {
	'image/png': 'png',
	'image/jpeg': 'jpg',
	'image/webp': 'webp',
	'image/gif': 'gif'
};

export const MAX_BYTES = 8 * 1024 * 1024;

// generic (non-image) file attachments — conservative common-document allow-list, plus the
// recorder formats: MediaRecorder gives webm/opus on chrome and firefox, mp4/aac on safari
const FILE_TYPES: Record<string, string> = {
	'audio/webm': 'webm',
	'audio/ogg': 'ogg',
	'audio/mp4': 'm4a',
	'audio/mpeg': 'mp3',
	'application/pdf': 'pdf',
	'application/zip': 'zip',
	'text/plain': 'txt',
	'application/msword': 'doc',
	'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
	'application/vnd.ms-excel': 'xls',
	'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx'
};

export const MAX_FILE_BYTES = 20 * 1024 * 1024;

export function media_url(key: string): string {
	return `/media/${key}`;
}

/**
 * View-once objects live under their own prefix, and `/media` refuses to serve that prefix
 * without a fresh signature. A signed-in stranger who somehow learns the key still gets
 * nothing, and the recipient's one signature is minted at the moment they open it and dies
 * two minutes later — by which time the object itself is usually already deleted.
 */
export const VO_PREFIX = 'vo/';
export const VO_SIG_MS = 120_000;

export const is_vo_key = (key: string): boolean => key.startsWith(VO_PREFIX);

export function owns_key(uid: string, key: string): boolean {
	return key.startsWith(`${uid}/`) || key.startsWith(`${VO_PREFIX}${uid}/`);
}

export async function sign_key(secret: string, key: string, exp: number): Promise<string> {
	const { derive_key, hex } = await import('./crypto');
	const raw = new TextEncoder().encode(`${key}.${exp}`);
	const k = await derive_key(secret, 'media');
	const sig = await crypto.subtle.sign('HMAC', k, raw);
	return hex(sig).slice(0, 32);
}

export function signed_media_url(key: string, exp: number, sig: string): string {
	return `/media/${key}?e=${exp}&s=${sig}`;
}

export function sniff_image_mime(bytes: Uint8Array): string | null {
	if (
		bytes.length >= 8 &&
		bytes[0] === 0x89 &&
		bytes[1] === 0x50 &&
		bytes[2] === 0x4e &&
		bytes[3] === 0x47 &&
		bytes[4] === 0x0d &&
		bytes[5] === 0x0a &&
		bytes[6] === 0x1a &&
		bytes[7] === 0x0a
	) {
		return 'image/png';
	}
	if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
		return 'image/jpeg';
	}
	if (
		bytes.length >= 6 &&
		bytes[0] === 0x47 &&
		bytes[1] === 0x49 &&
		bytes[2] === 0x46 &&
		bytes[3] === 0x38 &&
		(bytes[4] === 0x37 || bytes[4] === 0x39) &&
		bytes[5] === 0x61
	) {
		return 'image/gif';
	}
	if (
		bytes.length >= 12 &&
		bytes[0] === 0x52 &&
		bytes[1] === 0x49 &&
		bytes[2] === 0x46 &&
		bytes[3] === 0x46 &&
		bytes[8] === 0x57 &&
		bytes[9] === 0x45 &&
		bytes[10] === 0x42 &&
		bytes[11] === 0x50
	) {
		return 'image/webp';
	}
	return null;
}

/** null when the file isn't an image we accept, or is too big */
export async function put_image(
	bucket: MediaBucket,
	uid: string,
	file: Blob,
	secret: string,
	view_once = false
): Promise<{ key: string; url: string } | null> {
	if (file.size === 0 || file.size > MAX_BYTES) return null;
	const buf = await file.arrayBuffer();
	const mime = sniff_image_mime(new Uint8Array(buf));
	if (!mime) return null;
	const ext = TYPES[mime];
	const key = `${view_once ? VO_PREFIX : ''}${uid}/${crypto.randomUUID()}.${ext}`;
	await bucket.put(key, buf, {
		httpMetadata: { contentType: mime, cacheControl: 'public, max-age=31536000, immutable' }
	});
	const exp = Date.now() + 86_400_000;
	const sig = await sign_key(secret, key, exp);
	return { key, url: signed_media_url(key, exp, sig) };
}

/** null when the file's type isn't in the document allow-list, or is too big */
export async function put_file(
	bucket: MediaBucket,
	uid: string,
	file: Blob,
	name: string,
	secret: string,
	view_once = false
): Promise<{ key: string; url: string; name: string; size: number; type: string } | null> {
	// MediaRecorder reports `audio/webm;codecs=opus`, so match on the type alone
	const mime = file.type.split(';')[0].trim().toLowerCase();
	const ext = FILE_TYPES[mime];
	if (!ext || file.size === 0 || file.size > MAX_FILE_BYTES) return null;
	const key = `${view_once ? VO_PREFIX : ''}${uid}/${crypto.randomUUID()}.${ext}`;
	await bucket.put(key, await file.arrayBuffer(), {
		httpMetadata: { contentType: file.type, cacheControl: 'public, max-age=31536000, immutable' }
	});
	const exp = Date.now() + 86_400_000;
	const sig = await sign_key(secret, key, exp);
	return { key, url: signed_media_url(key, exp, sig), name, size: file.size, type: file.type };
}

export async function get_image(bucket: MediaBucket, key: string): Promise<MediaObject | null> {
	return (await bucket.get(key)) ?? null;
}

/** only the uploader may delete — ownership is encoded in the key prefix */
export async function delete_image(
	bucket: MediaBucket,
	uid: string,
	key: string
): Promise<boolean> {
	if (!owns_key(uid, key)) return false;
	await bucket.delete(key);
	return true;
}

/**
 * Unconditional delete, for the two moments the server destroys content on its own account:
 * a view-once message every recipient has now seen, and a message deleted for everyone. The
 * uploader is not the one asking, so ownership is not the question.
 */
export async function purge_key(bucket: MediaBucket | undefined, key: string): Promise<void> {
	if (!bucket || !key) return;
	await bucket.delete(key).catch(() => {});
}

/** signs one media key for `ms` from now, as the `/media` route wants it */
export async function signed_for(key: string, secret: string, ms: number): Promise<string> {
	const exp = Date.now() + ms;
	return signed_media_url(key, exp, await sign_key(secret, key, exp));
}
