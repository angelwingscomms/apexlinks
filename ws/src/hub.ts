import { get_secret, uuid_from, type SecretVal } from '../../src/lib/server/qdrant';
import { derive_key, hex, ct_eq } from '../../src/lib/server/crypto';
import {
	fetch_tod,
	flush_tod,
	is_tod_event,
	is_tod_notice,
	tick_due_tod,
	type TodNotice
} from './tod_store';
import {
	bump_nerve,
	tod_http,
	normalize_tod_id,
	type TodNerve,
	type TodNerveDelta
} from '../../src/lib/tod';
import { get_user_name } from '../../src/lib/server/user';
import { chat_url } from '../../src/lib/links';
import { parse_ttt_pair, ttt_http } from '../../src/lib/ttt';
import { fetch_ttt } from './ttt_store';
import {
	send_push,
	clamp_payload,
	push_topic,
	valid_sub,
	type PushKeys
} from '../../src/lib/server/push';

interface Env {
	CHAT_HUB: DurableObjectNamespace;
	SECRET: SecretVal;
	DEV_SECRET?: SecretVal;
	QDRANT_URL: SecretVal;
	QDRANT_KEY: SecretVal;
	MESSAGE_ENC_KEY?: SecretVal;
	DEV_MESSAGE_ENC_KEY?: SecretVal;
	DEV_QDRANT_URL?: SecretVal;
	DEV_QDRANT_KEY?: SecretVal;
	VAPID_PUBLIC?: SecretVal;
	VAPID_PRIVATE?: SecretVal;
	VAPID_SUBJECT?: SecretVal;
	DEV_VAPID_PUBLIC?: SecretVal;
	DEV_VAPID_PRIVATE?: SecretVal;
	DEV_VAPID_SUBJECT?: SecretVal;
}

type UnreadEntry = { n: number; mute_key: string };
type ConvEntry = { peer?: string; group?: string; last: number; preview: string };
type MuteEntry = { k: 'u' | 'r'; until: number };
type SubEntry = { ep: string; k: string; au: string; ua?: string; d: number };

const is_mute_active = (m: MuteEntry, now = Date.now()): boolean => m.until === 0 || m.until > now;

export const MAX_WATCHERS = 200;

export class ChatHub implements DurableObject {
	private state: DurableObjectState;
	private env: Env;
	private tod_work: Promise<void> | null = null;

	constructor(state: DurableObjectState, env: Env) {
		this.state = state;
		this.env = env;
		state.setWebSocketAutoResponse(
			new WebSocketRequestResponsePair(
				JSON.stringify({ type: 'ping' }),
				JSON.stringify({ type: 'pong' })
			)
		);
	}

	async fetch(request: Request): Promise<Response> {
		const url = new URL(request.url);
		if (url.pathname.startsWith('/ttt/')) {
			const secret = await get_secret(this.env.SECRET, this.env.DEV_SECRET);
			if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`)
				return ttt_http(403, { g: null, e: 'denied' });
			try {
				const players = parse_ttt_pair(decodeURIComponent(url.pathname.slice(5)));
				const actor = request.headers.get('x-ttt-user') ?? '';
				if (!players.includes(actor.toLowerCase())) return ttt_http(403, { g: null, e: 'denied' });
				if (!this.state.id.equals(this.env.CHAT_HUB.idFromName(players[0])))
					return ttt_http(403, { g: null, e: 'denied' });
				return fetch_ttt(this.state.storage, request, players, actor);
			} catch {
				return ttt_http(400, { g: null, e: 'input' });
			}
		}
		if (url.pathname === '/tod-deliver' && request.method === 'POST') {
			const secret = await get_secret(this.env.SECRET, this.env.DEV_SECRET);
			if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`)
				return new Response('denied', { status: 403 });
			const body = (await request.json().catch(() => null)) as {
				e?: unknown;
				u?: unknown;
				n?: unknown;
				x?: unknown;
			} | null;
			if (
				!body ||
				!is_tod_event(body.e) ||
				typeof body.u !== 'string' ||
				!body.e.p.includes(body.u) ||
				(body.n !== null && !is_tod_notice(body.n)) ||
				(body.x !== undefined && body.x !== null && !is_nerve_delta(body.x))
			)
				return new Response('bad', { status: 400 });
			const notice = is_tod_notice(body.n) ? body.n : null;
			const delta = is_nerve_delta(body.x) ? body.x : null;
			const uid = normalize_tod_id(body.u);
			if (!this.state.id.equals(this.env.CHAT_HUB.idFromName(uid)))
				return new Response('denied', { status: 403 });
			const event = body.e;
			const peer = event.p[uid === event.p[0] ? 1 : 0];
			const conv = event.p.join('|');
			const fresh = await this.state.storage.transaction(async (store) => {
				const previous = await store.get<{ i: string; v: number; d: number }>('tod-seen:' + conv);
				if (previous && (previous.d > event.d || (previous.i === event.i && previous.v >= event.v)))
					return false;
				await store.put('tod-seen:' + conv, { i: event.i, v: event.v, d: event.d });
				const current = await store.get<ConvEntry>('conv:' + conv);
				if (!current || current.last <= event.d)
					await store.put('conv:' + conv, { peer, last: event.d, preview: 'truth or dare' });
				if (delta) {
					const nerve = await store.get<TodNerve>('tod-nerve');
					await store.put('tod-nerve', bump_nerve(nerve ?? null, delta));
				}
				return true;
			});
			if (!fresh) return new Response('ok');
			this.deliver(uid, event);
			const watching = this.state.getWebSockets(uid).some((socket) => {
				const attachment = socket.deserializeAttachment() as {
					active?: boolean;
					peer?: string;
				} | null;
				return attachment?.active !== false && attachment?.peer === peer;
			});
			if (notice && !watching && !(await this.is_muted(peer))) {
				await this.bump_unread(conv, peer);
				const name = await get_user_name(this.env, peer);
				await this.send_push_notification({
					title: 'red',
					body: tod_attention(name, notice),
					url: chat_url(name, peer) + '?tod',
					conv,
					id: `${event.i}:${event.v}`,
					ts: event.d
				}).catch(() => console.error('[TOD] push unavailable'));
			}
			return new Response('ok');
		}
		if (url.pathname.startsWith('/tod/')) {
			const secret = await get_secret(this.env.SECRET, this.env.DEV_SECRET);
			if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`)
				return tod_http(403, { g: null, r: null, e: 'a' });
			const response = await fetch_tod(
				this.state.storage,
				{
					...this.env,
					QDRANT_URL: this.env.QDRANT_URL,
					QDRANT_KEY: this.env.QDRANT_KEY
				},
				request
			);
			this.state.waitUntil(this.drain_tod());
			return response;
		}
		if (request.headers.get('upgrade') === 'websocket') {
			const proto = request.headers.get('sec-websocket-protocol') ?? '';
			const parts = proto.match(/^x2\.([^.]+)\.(\d+)\.([0-9a-f]{64})$/);
			if (!parts) {
				console.warn('[HUB-WS-UPGRADE] missing or malformed auth subprotocol');
				return new Response('denied', { status: 403 });
			}
			const [, uid, exp, token] = parts;
			const secret = await get_secret(this.env.SECRET, this.env.DEV_SECRET);
			const valid = await verify_token(secret, uid, Number(exp), token);
			if (!valid) {
				console.warn(`[HUB-WS-UPGRADE] DENIED uid=${uid}`);
				return new Response('denied', { status: 403 });
			}
			const pair = new WebSocketPair();
			const [client, server] = Object.values(pair) as unknown as [WebSocket, WebSocket];
			this.state.acceptWebSocket(server, [uid]);
			this.announce(uid, true);
			await this.notify_watchers(uid, true);
			return new Response(null, {
				status: 101,
				webSocket: client,
				headers: { 'sec-websocket-protocol': proto }
			});
		}
		if (url.pathname === '/relay' && request.method === 'POST') {
			const body = (await request.json()) as Record<string, unknown>;
			const to = body.to as string;
			const type = (body.type as string) ?? 'msg';
			const payload = build_relay_payload(type, body);
			const conv = typeof body.conv === 'string' ? body.conv : undefined;
			const mute_key = typeof body.mute_key === 'string' ? body.mute_key : undefined;
			if (type === 'msg' && conv) {
				await this.bump_unread(conv, mute_key ?? '');
				await this.state.storage.put('conv:' + conv, {
					...(body.group ? { group: body.group as string } : { peer: body.from as string }),
					last: body.ts as number,
					// the sender already worked out what this thread is allowed to say about the
					// message — a view-once one says only its kind, never its content
					preview:
						(body.preview as string) ||
						(body.text as string) ||
						(body.file ? '📎 file' : '📷 image')
				});
			}
			const delivered = this.deliver(to, payload);
			if (type === 'msg' && !delivered) {
				const muted = mute_key ? await this.is_muted(mute_key) : false;
				if (!muted) {
					await this.send_push_notification({
						title: body.title as string | undefined,
						body: body.push_body as string | undefined,
						url: body.url as string | undefined,
						conv,
						id: body.id as string | undefined,
						ts: body.ts as number | undefined,
						kind: body.kind as string | undefined,
						reply_to: body.reply_to as string | undefined,
						image: body.image as string | undefined
					}).catch((e) => {
						console.error('[HUB-PUSH] fan-out failed — message still delivered/unread:', e);
					});
				}
			}
			return Response.json({ delivered });
		}
		if (url.pathname === '/signal') {
			const msg = (await request.json()) as { to: string };
			this.deliver(msg.to, msg);
			return new Response('ok');
		}
		if (url.pathname === '/check') {
			const online = this.state.getWebSockets().some((ws) => {
				const att = ws.deserializeAttachment() as { active?: boolean } | null;
				return att?.active !== false;
			});
			return new Response(JSON.stringify({ online }));
		}
		if (url.pathname === '/watch' && request.method === 'POST') {
			const { uid } = (await request.json()) as { uid: string };
			const watchers = (await this.state.storage.get<string[]>('watchers')) ?? [];
			if (!watchers.includes(uid)) {
				watchers.push(uid);
				if (watchers.length > MAX_WATCHERS) watchers.shift();
				await this.state.storage.put('watchers', watchers);
			}
			return new Response('ok');
		}
		if (url.pathname === '/unwatch' && request.method === 'POST') {
			const { uid } = (await request.json()) as { uid: string };
			const watchers = (await this.state.storage.get<string[]>('watchers')) ?? [];
			const next = watchers.filter((w) => w !== uid);
			if (next.length !== watchers.length) await this.state.storage.put('watchers', next);
			return new Response('ok');
		}
		if (url.pathname === '/notify' && request.method === 'POST') {
			const { uid, online } = (await request.json()) as { uid: string; online: boolean };
			this.announce(uid, online);
			return new Response('ok');
		}
		// push that is not a message. Deliberately not reachable from ws/src/index.ts's
		// /hub/:uid/* router — only another Durable Object in this worker may send one, so
		// there is no endpoint anyone could use to push arbitrary text at a user.
		if (url.pathname === '/push' && request.method === 'POST') {
			const msg = (await request.json()) as { title?: string; body?: string; url?: string };
			await this.send_push_notification(msg);
			return new Response('ok');
		}
		if (url.pathname === '/convs' && request.method === 'GET') {
			const convs = await this.list_convs();
			return Response.json({ convs });
		}
		if (url.pathname === '/nerve' && request.method === 'GET') {
			return Response.json((await this.state.storage.get<TodNerve>('tod-nerve')) ?? null);
		}
		if (url.pathname === '/sv' && request.method === 'GET') {
			const sv = (await this.state.storage.get<number>('sv')) ?? 0;
			return Response.json({ sv });
		}
		if (url.pathname === '/sv' && request.method === 'POST') {
			const body = (await request.json().catch(() => null)) as {
				bump?: unknown;
				sv?: unknown;
			} | null;
			if (body?.bump === true) {
				const next = await this.state.storage.transaction(async (store) => {
					const cur = (await store.get<number>('sv')) ?? 0;
					const sv = cur + 1;
					await store.put('sv', sv);
					return sv;
				});
				return Response.json({ sv: next });
			}
			if (typeof body?.sv !== 'number' || !Number.isSafeInteger(body.sv) || body.sv < 0)
				return new Response('bad', { status: 400 });
			await this.state.storage.put('sv', body.sv);
			return Response.json({ sv: body.sv });
		}
		if (url.pathname === '/auth' && request.method === 'GET') {
			const sv = (await this.state.storage.get<number>('sv')) ?? 0;
			const pv = (await this.state.storage.get<number>('pv')) ?? 0;
			return Response.json({ sv, pv });
		}
		if (url.pathname === '/auth' && request.method === 'POST') {
			const body = (await request.json().catch(() => null)) as { pv?: unknown } | null;
			if (typeof body?.pv !== 'number' || !Number.isSafeInteger(body.pv) || body.pv < 0)
				return new Response('bad', { status: 400 });
			const next = await this.state.storage.transaction(async (store) => {
				const cur = (await store.get<number>('sv')) ?? 0;
				const sv = cur + 1;
				await store.put('sv', sv);
				await store.put('pv', body.pv as number);
				return sv;
			});
			return Response.json({ sv: next, pv: body.pv });
		}
		if (url.pathname === '/conv' && request.method === 'POST') {
			const body = (await request.json()) as {
				conv: string;
				peer?: string;
				group?: string;
				last: number;
				preview: string;
			};
			await this.state.storage.put('conv:' + body.conv, {
				...(body.group ? { group: body.group } : { peer: body.peer }),
				last: body.last,
				preview: body.preview
			});
			return new Response('ok');
		}
		if (url.pathname === '/unread' && request.method === 'GET') {
			const { total, by_conv } = await this.unread_totals();
			return Response.json({ total, by_conv });
		}
		if (url.pathname === '/read' && request.method === 'POST') {
			const { conv, ts } = (await request.json()) as { conv: string; ts?: number };
			const prev = (await this.state.storage.get<number>('read:' + conv)) ?? 0;
			await this.state.storage.put('read:' + conv, Math.max(prev, ts ?? Date.now()));
			await this.state.storage.delete('unread:' + conv);
			const { total } = await this.unread_totals();
			return Response.json({ total });
		}
		if (url.pathname === '/mute' && request.method === 'POST') {
			const { target, kind, until } = (await request.json()) as {
				target: string;
				kind: 'u' | 'r';
				until: number;
			};
			await this.state.storage.put('mute:' + target, { k: kind, until });
			return new Response('ok');
		}
		if (url.pathname === '/unmute' && request.method === 'POST') {
			const { target } = (await request.json()) as { target: string };
			await this.state.storage.delete('mute:' + target);
			return new Response('ok');
		}
		if (url.pathname === '/mutes' && request.method === 'GET') {
			const list = await this.state.storage.list<MuteEntry>({ prefix: 'mute:' });
			const now = Date.now();
			const mutes = [...list.entries()]
				.filter(([, m]) => is_mute_active(m, now))
				.map(([key, m]) => ({ tg: key.slice('mute:'.length), k: m.k, until: m.until }));
			return Response.json({ mutes });
		}
		if (url.pathname === '/sub' && request.method === 'POST') {
			const body = (await request.json()) as { ep: string; k: string; au: string; ua?: string };
			if (!valid_sub(body.ep, body.k, body.au))
				return new Response('invalid subscription', { status: 400 });
			const key = 'sub:' + (await uuid_from(body.ep));
			const entry: SubEntry = {
				ep: body.ep,
				k: body.k,
				au: body.au,
				...(body.ua ? { ua: body.ua } : {}),
				d: Date.now()
			};
			await this.state.storage.put(key, entry);
			return new Response('ok');
		}
		if (url.pathname === '/unsub' && request.method === 'POST') {
			const { ep } = (await request.json()) as { ep: string };
			await this.state.storage.delete('sub:' + (await uuid_from(ep)));
			return new Response('ok');
		}
		return new Response('bad', { status: 400 });
	}

	async webSocketMessage(ws: WebSocket, data: string): Promise<void> {
		const msg = JSON.parse(data);
		const self = this.state.getTags(ws)[0];
		if (!self) return;
		if (msg.type === 'signal') {
			msg.from = self;
			const id = this.env.CHAT_HUB.idFromName(msg.to);
			const stub = this.env.CHAT_HUB.get(id);
			await stub.fetch('https://dummy/signal', { method: 'POST', body: JSON.stringify(msg) });
		} else if (msg.type === 'active') {
			ws.serializeAttachment({ ...ws.deserializeAttachment(), active: msg.on === true });
		} else if (msg.type === 'watch') {
			ws.serializeAttachment({ ...ws.deserializeAttachment(), peer: msg.peer });
			const id = this.env.CHAT_HUB.idFromName(msg.peer);
			const stub = this.env.CHAT_HUB.get(id);
			await stub.fetch('https://dummy/watch', {
				method: 'POST',
				body: JSON.stringify({ uid: self })
			});
		} else if (msg.type === 'unwatch') {
			const attachment = ws.deserializeAttachment() as { active?: boolean; peer?: string } | null;
			if (attachment?.peer === msg.peer) ws.serializeAttachment({ ...attachment, peer: undefined });
			const id = this.env.CHAT_HUB.idFromName(msg.peer);
			const stub = this.env.CHAT_HUB.get(id);
			await stub.fetch('https://dummy/unwatch', {
				method: 'POST',
				body: JSON.stringify({ uid: self })
			});
		} else if (msg.type === 'check') {
			const id = this.env.CHAT_HUB.idFromName(msg.peer);
			const stub = this.env.CHAT_HUB.get(id);
			const res = await stub.fetch('https://dummy/check');
			const body = (await res.json()) as { online: boolean };
			ws.send(JSON.stringify({ type: 'presence', uid: msg.peer, online: body.online }));
		}
	}

	async alarm(): Promise<void> {
		await tick_due_tod(this.state.storage);
		await this.drain_tod();
	}

	private drain_tod(): Promise<void> {
		if (!this.tod_work)
			this.tod_work = flush_tod(this.state.storage, this.env).finally(() => {
				this.tod_work = null;
			});
		return this.tod_work;
	}

	async webSocketClose(ws: WebSocket): Promise<void> {
		const uid = this.state.getTags(ws)[0];
		ws.close();
		if (uid && this.state.getWebSockets(uid).length === 0) {
			this.announce(uid, false);
			await this.notify_watchers(uid, false);
		}
	}

	private async notify_watchers(uid: string, online: boolean): Promise<void> {
		const watchers = (await this.state.storage.get<string[]>('watchers')) ?? [];
		await Promise.all(
			watchers.slice(0, MAX_WATCHERS).map(async (watcher) => {
				try {
					const id = this.env.CHAT_HUB.idFromName(watcher);
					const stub = this.env.CHAT_HUB.get(id);
					await stub.fetch('https://dummy/notify', {
						method: 'POST',
						body: JSON.stringify({ uid, online })
					});
				} catch {}
			})
		);
	}

	private deliver(uid: string, payload: unknown): boolean {
		const data = JSON.stringify(payload);
		const sockets = this.state.getWebSockets(uid);
		let seen = false;
		for (const ws of sockets) {
			try {
				ws.send(data);
				const att = ws.deserializeAttachment() as { active?: boolean } | null;
				if (att?.active !== false) seen = true;
			} catch (e) {
				console.error(`[HUB-DELIVER] send FAILED for uid=${uid}:`, e);
				try {
					ws.close(1011, 'delivery failed');
				} catch {}
			}
		}
		return seen;
	}

	private announce(uid: string, online: boolean): void {
		const data = JSON.stringify({ type: 'presence', uid, online });
		const allSockets = this.state.getWebSockets();
		for (const ws of allSockets) {
			try {
				ws.send(data);
			} catch {}
		}
	}

	// Atomic by construction: Workers serializes concurrent fetch() calls to the same DO
	// instance, so this read-modify-write needs no CAS — same guarantee credit_account.ts
	// documents and relies on.
	private async bump_unread(conv: string, mute_key: string): Promise<void> {
		const key = 'unread:' + conv;
		const cur = (await this.state.storage.get<UnreadEntry>(key)) ?? { n: 0, mute_key };
		await this.state.storage.put(key, { n: cur.n + 1, mute_key: cur.mute_key || mute_key });
	}

	private async unread_totals(): Promise<{ total: number; by_conv: Record<string, number> }> {
		const entries = await this.state.storage.list<UnreadEntry>({ prefix: 'unread:' });
		const by_conv: Record<string, number> = {};
		let total = 0;
		for (const [key, entry] of entries) {
			if (entry.mute_key && (await this.is_muted(entry.mute_key))) continue;
			const conv = key.slice('unread:'.length);
			by_conv[conv] = entry.n;
			total += entry.n;
		}
		return { total, by_conv };
	}

	private async list_convs(): Promise<
		{ peer?: string; group?: string; last: number; preview: string; unread: number }[]
	> {
		const raw = await this.state.storage.list<ConvEntry>({ prefix: 'conv:' });
		const out: { peer?: string; group?: string; last: number; preview: string; unread: number }[] =
			[];
		for (const [key, entry] of raw) {
			const conv = key.slice('conv:'.length);
			if (entry.peer && (await this.is_muted(entry.peer))) continue;
			const unread = (await this.state.storage.get<UnreadEntry>('unread:' + conv))?.n ?? 0;
			out.push({ ...entry, unread });
		}
		return out.sort((a, b) => b.last - a.last);
	}

	private async is_muted(target: string): Promise<boolean> {
		const m = await this.state.storage.get<MuteEntry>('mute:' + target);
		return !!m && is_mute_active(m);
	}

	private async send_push_notification(msg: {
		title?: string;
		body?: string;
		url?: string;
		conv?: string;
		id?: string;
		ts?: number;
		kind?: string;
		reply_to?: string;
		image?: string;
	}): Promise<void> {
		const pub = await get_secret(this.env.VAPID_PUBLIC, this.env.DEV_VAPID_PUBLIC);
		const priv = await get_secret(this.env.VAPID_PRIVATE, this.env.DEV_VAPID_PRIVATE);
		const subject = await get_secret(this.env.VAPID_SUBJECT, this.env.DEV_VAPID_SUBJECT);
		if (!pub || !priv || !subject) {
			console.warn('[HUB-PUSH] VAPID not configured — web push disabled');
			return;
		}
		const keys: PushKeys = { public: pub, private: priv, subject };

		const subs = await this.state.storage.list<SubEntry>({ prefix: 'sub:' });
		if (!subs.size) return;

		const { total: unread } = await this.unread_totals();
		const payload = clamp_payload({ ...msg, unread });
		const opts = msg.conv ? { topic: push_topic(msg.conv) } : {};

		const gone: string[] = [];
		await Promise.all(
			[...subs.entries()].map(async ([key, sub]) => {
				try {
					const r = await send_push(
						{ endpoint: sub.ep, keys: { p256dh: sub.k, auth: sub.au } },
						payload,
						keys,
						opts
					);
					if (r.gone) gone.push(key);
				} catch (e) {
					// one corrupt sub must not silence the other devices — log and prune it
					console.error(`[HUB-PUSH] sub ${key} failed — pruning:`, e);
					gone.push(key);
				}
			})
		);
		if (gone.length) await this.state.storage.delete(gone);
	}
}

function is_nerve_delta(value: unknown): value is TodNerveDelta {
	if (!value || typeof value !== 'object') return false;
	const row = value as Record<string, unknown>;
	return (
		Number.isSafeInteger(row.a) &&
		(row.a as number) >= 0 &&
		typeof row.w === 'string' &&
		/^[as]{0,50}$/.test(row.w)
	);
}

function tod_attention(name: string, notice: TodNotice): string {
	const dot = notice.c === 'r' ? '🔴' : '🔵';
	if (notice.k === 'i') return `${name} dared you. truth or dare?`;
	if (notice.k === 'j') return `${name} is in. they picked ${dot} for you.`;
	if (notice.k === 'c') return `${name} picked ${dot} for you.`;
	if (notice.k === 'o') return `you owe ${name} a dare. they picked ${dot}.`;
	if (notice.k === 'w') return `you beat ${name}. pick their forfeit.`;
	if (notice.k === 'l') return `${name} won. you owe them a dare.`;
	if (notice.k === 'f') return `truth or dare with ${name} is over.`;
	return `your move vs ${name}.`;
}

function build_relay_payload(type: string, body: Record<string, unknown>): Record<string, unknown> {
	if (type === 'hide') return { type: 'hide', id: body.id };
	if (type === 'edit') {
		return { type: 'edit', id: body.id, from: body.from, text: body.text, e: body.e, ts: body.ts };
	}
	if (type === 'delete') {
		return { type: 'delete', id: body.id };
	}
	if (type === 'reaction') {
		return { type: 'reaction', id: body.id, rx: body.rx };
	}
	// a view-once message was opened. Falling through to the 'msg' shape would turn a burn
	// notice into a message and grow a phantom row in the thread.
	if (type === 'viewed') {
		return { type: 'viewed', id: body.id, by: body.by, gone: body.gone };
	}
	if (type === 'seat') return { type: 'seat', group: body.group };
	return {
		type: 'msg',
		id: body.id,
		from: body.from,
		from_name: body.from_name,
		text: body.text,
		image: body.image,
		file: body.file,
		sticker: body.sticker,
		fw: body.fw,
		group: body.group,
		reply_msg: body.reply_msg,
		sg: body.sg,
		gc: body.gc,
		ts: body.ts
	};
}

export async function verify_token(
	secret: string,
	uid: string,
	exp: number,
	token: string
): Promise<boolean> {
	if (!secret || !token || !exp) return false;
	if (exp < Date.now()) return false;
	const k = await derive_key(secret, 'ws');
	const raw = new TextEncoder().encode(`${uid}.${exp}`);
	const sig = await crypto.subtle.sign('HMAC', k, raw);
	return ct_eq(hex(sig), token);
}
