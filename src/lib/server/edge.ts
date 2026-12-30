// Answers that are the same for every visitor, kept in Cloudflare's cache beside the worker so
// a page view does not wait on the database. Never put anything about the viewer in here.
const FRESH = 30_000;
const KEEP = 300;

type Bg = (p: Promise<unknown>) => void;

const store = () => (globalThis.caches as unknown as { default?: Cache } | undefined)?.default;
const key_of = (key: string) => new Request(`https://apexlinks.org/__edge/${key}`);

/** the kept answer for `key`, refreshed behind the visitor's back once it is 30 seconds old */
export async function edge<T>(key: string, bg: Bg | undefined, fn: () => Promise<T>): Promise<T> {
	const cache = store();
	if (!cache) return fn();
	const refresh = async () => {
		const body = await fn();
		// some reads answer an outage with nothing, and nothing is cheap to ask for again
		if (body == null || (Array.isArray(body) && !body.length)) return body;
		const put = cache.put(
			key_of(key),
			new Response(JSON.stringify(body), {
				headers: { 'cache-control': `public, max-age=${KEEP}`, 'x-at': String(Date.now()) }
			})
		);
		if (bg) bg(put);
		else await put.catch(() => {});
		return body;
	};
	const hit = await cache.match(key_of(key)).catch(() => undefined);
	if (!hit) return refresh();
	if (bg && Date.now() - Number(hit.headers.get('x-at')) > FRESH) bg(refresh());
	return hit.json() as Promise<T>;
}

/** drops kept answers after a change, so the person who made it sees it straight away */
export async function edge_drop(...keys: string[]): Promise<void> {
	const cache = store();
	if (cache) await Promise.all(keys.map((k) => cache.delete(key_of(k)).catch(() => false)));
}
