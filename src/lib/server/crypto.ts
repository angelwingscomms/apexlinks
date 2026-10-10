// HMAC key derivation and compares used by session, pin, ws, media and device cookies.
// One SHA-256 per purpose so a leak of one MAC cannot be replayed as another.

export async function derive_key(secret: string, purpose: string): Promise<CryptoKey> {
	if (!secret) throw new Error('SECRET missing');
	const raw = await crypto.subtle.digest(
		'SHA-256',
		new TextEncoder().encode(`${purpose}:${secret}`)
	);
	return crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, [
		'sign',
		'verify'
	]);
}

export function hex(buf: ArrayBuffer): string {
	return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function ct_eq(a: string, b: string): boolean {
	if (a.length !== b.length) return false;
	let x = 0;
	for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
	return x === 0;
}
