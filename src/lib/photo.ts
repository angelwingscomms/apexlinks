// Listing photos are shrunk in the browser before upload: a 12 MB phone photo leaves as
// ~250 KB, and every card loads a ~25 KB thumbnail instead of the full picture.
export const MAX_PHOTOS = 6;
const FULL = 1600; // longest side, px
const THUMB = 640;

/** photo id → its public url; `t` asks for the card-sized copy */
export const photo_src = (id: string, t = false) => `/img/${id}${t ? '.t' : ''}`;

async function encode(bmp: ImageBitmap, side: number, q: number): Promise<Blob> {
	const s = Math.min(1, side / Math.max(bmp.width, bmp.height));
	const c = document.createElement('canvas');
	c.width = Math.round(bmp.width * s);
	c.height = Math.round(bmp.height * s);
	c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
	const as = (type: string) => new Promise<Blob | null>((r) => c.toBlob(r, type, q));
	// Safari before 18 cannot encode webp and silently hands back a png
	const webp = await as('image/webp');
	if (webp?.type === 'image/webp') return webp;
	const jpg = await as('image/jpeg');
	if (!jpg) throw new Error('could not read that photo');
	return jpg;
}

/** a picked file → the two copies the server stores */
export async function shrink(file: File): Promise<{ f: Blob; t: Blob }> {
	const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
	try {
		return { f: await encode(bmp, FULL, 0.82), t: await encode(bmp, THUMB, 0.72) };
	} finally {
		bmp.close();
	}
}

// twenty photos picked at once go up three at a time: a phone runs out of memory otherwise
let going = 0;
const waiting: (() => void)[] = [];
async function turn<T>(fn: () => Promise<T>): Promise<T> {
	if (going >= 3) await new Promise<void>((r) => waiting.push(r));
	else going++;
	try {
		return await fn();
	} finally {
		const next = waiting.shift();
		if (next) next();
		else going--;
	}
}

/** shrinks and uploads one photo; resolves to its id */
export const add_photo = (file: File): Promise<string> => turn(() => upload(file));

async function upload(file: File): Promise<string> {
	const { f, t } = await shrink(file);
	const body = new FormData();
	body.append('f', f);
	body.append('t', t);
	let r = await fetch('/api/photo', { method: 'POST', body });
	// too many in a minute is a reason to wait, not to lose the photo
	for (let i = 0; r.status === 429 && i < 12; i++) {
		await new Promise((ok) => setTimeout(ok, 6000));
		r = await fetch('/api/photo', { method: 'POST', body });
	}
	if (!r.ok) throw new Error((await r.text().catch(() => '')) || 'upload failed');
	return ((await r.json()) as { id: string }).id;
}

/** drops a photo that never made it into a saved listing */
export const drop_photo = (id: string) =>
	fetch(`/api/photo?id=${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});

/** calls `cb` when an image cannot load, also when it failed before the page woke up */
export function on_broken(img: HTMLImageElement, cb: () => void) {
	if (img.complete && img.currentSrc && !img.naturalWidth) cb();
	img.addEventListener('error', cb);
	return { destroy: () => img.removeEventListener('error', cb) };
}
