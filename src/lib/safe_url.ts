// Same-origin path only. Rejects control chars so `/%09/host` cannot become `//host`.
export function safe_next(v: string | null | undefined, origin: string): string | null {
	if (!v || /[\u0000-\u001f\u007f]/.test(v)) return null;
	try {
		const u = new URL(v, origin);
		if (u.origin !== origin) return null;
		if (!u.pathname.startsWith('/')) return null;
		return `${u.pathname}${u.search}${u.hash}`;
	} catch {
		return null;
	}
}
