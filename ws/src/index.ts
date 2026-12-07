import { relay } from './relay';
import { online } from './online';
import { get_secret, type SecretVal } from '../../src/lib/server/qdrant';

interface Env {
	CHAT_HUB: DurableObjectNamespace;
	CREDIT_ACCOUNT: DurableObjectNamespace;
	ROOM: DurableObjectNamespace;
	SECRET: SecretVal;
	DEV_SECRET?: SecretVal;
	QDRANT_URL: string | { get?: () => Promise<string> };
	QDRANT_KEY: string | { get?: () => Promise<string> };
	X2_ORIGIN: SecretVal;
}

const worker: ExportedHandler<Env> = {
	async fetch(request, env): Promise<Response> {
		const url = new URL(request.url);

		if (url.pathname === '/ws') {
			const proto = request.headers.get('sec-websocket-protocol') ?? '';
			const parts = proto.match(/^x2\.([^.]+)\.\d+\.[0-9a-f]{64}$/);
			if (!parts) {
				console.warn('[WS-WORKER] /ws request with no auth subprotocol, rejecting');
				return new Response('denied', { status: 400 });
			}
			const uid = parts[1];
			const id = env.CHAT_HUB.idFromName(uid);
			const stub = env.CHAT_HUB.get(id);
			return stub.fetch(request);
		}

		if (url.pathname === '/relay') {
			const secret = await get_secret(env.SECRET, env.DEV_SECRET);
			const auth = request.headers.get('authorization');
			if (!secret || auth !== `Bearer ${secret}`) return new Response('denied', { status: 403 });
			const body = await request.json().catch(() => null);
			const result = await relay(body, env.CHAT_HUB);
			if (!result) return new Response('no target', { status: 400 });
			return Response.json(result, { status: result.ok ? 200 : 502 });
		}

		// a post's author hears someone answered privately; the text is fixed here, so the app
		// still cannot push arbitrary words at anyone
		if (url.pathname === '/notice/private-reply' && request.method === 'POST') {
			const secret = await get_secret(env.SECRET, env.DEV_SECRET);
			const auth = request.headers.get('authorization');
			if (!secret || auth !== `Bearer ${secret}`) return new Response('denied', { status: 403 });
			const b = (await request.json().catch(() => null)) as {
				uid?: unknown;
				post?: unknown;
			} | null;
			if (typeof b?.uid !== 'string' || typeof b.post !== 'string')
				return new Response('bad body', { status: 400 });
			await env.CHAT_HUB.get(env.CHAT_HUB.idFromName(b.uid)).fetch(
				new Request('https://dummy/push', {
					method: 'POST',
					body: JSON.stringify({
						title: 'red',
						body: 'someone replied privately to your post',
						url: `/p/${encodeURIComponent(b.post)}`
					})
				})
			);
			return new Response('ok');
		}

		if (url.pathname === '/online' && request.method === 'POST') {
			const secret = await get_secret(env.SECRET, env.DEV_SECRET);
			const auth = request.headers.get('authorization');
			if (!secret || auth !== `Bearer ${secret}`) return new Response('denied', { status: 403 });
			const body = await request.json().catch(() => null);
			const uids = await online(body, env.CHAT_HUB);
			if (!uids) return new Response('bad body', { status: 400 });
			return Response.json({ online: uids });
		}

		const hub = url.pathname.match(
			/^\/hub\/([^/]+)\/(unread|read|mute|unmute|mutes|sub|unsub|convs|conv|sv|auth)$/
		);
		if (hub) {
			const secret = await get_secret(env.SECRET, env.DEV_SECRET);
			const auth = request.headers.get('authorization');
			if (!secret || auth !== `Bearer ${secret}`) return new Response('denied', { status: 403 });
			const [, uid, action] = hub;
			const id = env.CHAT_HUB.idFromName(uid);
			const stub = env.CHAT_HUB.get(id);
			const body = request.method === 'POST' ? await request.text() : undefined;
			return stub.fetch(
				new Request(`https://dummy/${action}`, {
					method: request.method,
					headers: { 'content-type': 'application/json' },
					body
				})
			);
		}

		const credits = url.pathname.match(/^\/credits\/([^/]+)\/(balance|deduct|credit)$/);
		if (credits) {
			const secret = await get_secret(env.SECRET, env.DEV_SECRET);
			const auth = request.headers.get('authorization');
			if (!secret || auth !== `Bearer ${secret}`) return new Response('denied', { status: 403 });
			const [, uid, action] = credits;
			const id = env.CREDIT_ACCOUNT.idFromName(uid);
			const stub = env.CREDIT_ACCOUNT.get(id);
			const body = request.method === 'POST' ? await request.text() : undefined;
			return stub.fetch(
				new Request(`https://dummy/${action}`, {
					method: request.method,
					headers: { 'content-type': 'application/json' },
					body
				})
			);
		}

		if (url.pathname.startsWith('/room/')) {
			const secret = await get_secret(env.SECRET, env.DEV_SECRET);
			const auth = request.headers.get('authorization');
			if (!secret || auth !== `Bearer ${secret}`) return new Response('denied', { status: 403 });
			const segments = url.pathname.split('/');
			if (segments.length < 4) return new Response('bad', { status: 400 });
			const [, , id] = segments;
			const stub = env.ROOM.get(env.ROOM.idFromName(id));
			const body = request.method === 'POST' ? await request.text() : undefined;
			return stub.fetch(
				new Request(`https://dummy/${segments.slice(3).join('/')}${url.search}`, {
					method: request.method,
					headers: { 'content-type': 'application/json' },
					body
				})
			);
		}

		return new Response('x2-ws relay+presence worker', { status: 200 });
	},

	async scheduled(_event, env): Promise<void> {
		const origin = await get_secret(env.X2_ORIGIN);
		if (!origin) return;
		const secret = await get_secret(env.SECRET, env.DEV_SECRET);
		if (!secret) return;
		await Promise.all(
			['dispatch-scheduled', 'vectors'].map((job) =>
				fetch(`${origin}/api/cron/${job}`, {
					method: 'POST',
					headers: { authorization: `Bearer ${secret}` }
				}).catch(() => {})
			)
		);
		const now = new Date();
		if (now.getUTCHours() === 0 && now.getUTCMinutes() === 0) {
			await fetch(`${origin}/api/cron/snapshot`, {
				method: 'POST',
				headers: { authorization: `Bearer ${secret}` }
			}).catch(() => {});
		}
	}
};

export default worker;
export { ChatHub } from './hub';
export { CreditAccount } from './credit_account';
export { Room } from './room';
