import { get_secret, type QEnv } from './qdrant';

export async function ws_headers(env: QEnv, extra?: HeadersInit): Promise<Headers> {
	const h = new Headers(extra);
	h.set('authorization', `Bearer ${await get_secret(env.SECRET, env.DEV_SECRET)}`);
	if (!h.has('content-type')) h.set('content-type', 'application/json');
	return h;
}

export async function ws_relay(
	env: QEnv,
	ws: Fetcher,
	payload: Record<string, unknown>
): Promise<Response> {
	return ws.fetch('https://x2-ws/relay', {
		method: 'POST',
		headers: await ws_headers(env),
		body: JSON.stringify(payload)
	});
}
