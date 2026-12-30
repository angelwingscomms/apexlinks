import { decode_session, decode_device_id, sign_device_id } from '$lib/server/session';
import {
	clear_unlock,
	decode_unlock,
	encode_unlock,
	open_while_locked,
	set_unlock,
	unlocks
} from '$lib/server/pin';
import { error, redirect, type Handle } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { building } from '$app/environment';
import { HOST, MOVED, ORIGIN, is_private } from '$lib/seo';
import { html_to_markdown } from '$lib/htmlmd';
import { home_markdown } from '$lib/home_md';
import { agent_view } from '$lib/agent';
import { is_open, is_static } from '$lib/open';
import { kv_bucket } from '$lib/server/kv_bucket';

function devFetcher(): Fetcher {
	return {
		async fetch(input: RequestInfo | URL, init?: RequestInit) {
			const url = new URL(input.toString());
			return fetch(`http://localhost:8787${url.pathname}${url.search}`, init);
		}
	};
}

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const NO_ORIGIN = /^\/api\/(webhooks\/|cron\/)/;

function same_origin(request: Request, origin: string): boolean {
	const o = request.headers.get('origin');
	if (o) return o === origin;
	const r = request.headers.get('referer');
	if (!r) return false;
	try {
		return new URL(r).origin === origin;
	} catch {
		return false;
	}
}

export const handle: Handle = async ({ event, resolve }) => {
	const { url, request } = event;
	// one host and one url per page, so search engines never split a page's rank
	const moved = MOVED[url.pathname.replace(/\/$/, '')];
	if (url.hostname === `www.${HOST}` || moved)
		return new Response(null, {
			status: 301,
			headers: { location: ORIGIN + (moved ?? url.pathname + url.search) }
		});
	// api.apexlinks.org is the API only: no pages, so it can never duplicate the site in an index.
	// It answers JSON for its root and for anything that is not an API path below.
	if (url.hostname === `api.${HOST}`) {
		const cors = { 'access-control-allow-origin': '*', 'cache-control': 'no-store' };
		if (url.pathname === '/')
			return new Response(
				JSON.stringify(
					{
						name: 'apexlinks API',
						version: '1',
						docs: `${ORIGIN}/docs`,
						openapi: `${ORIGIN}/openapi.json`,
						catalog: `${ORIGIN}/.well-known/api-catalog`,
						auth: `${ORIGIN}/auth.md`,
						endpoints: {
							ask: `https://api.${HOST}/ask?q={query}`,
							discover: `https://api.${HOST}/api/discover?q={query}`,
							mcp: `https://api.${HOST}/mcp`
						}
					},
					null,
					2
				),
				{ headers: { ...cors, 'content-type': 'application/json; charset=utf-8' } }
			);
		if (!/^\/(ask|api\/discover|openapi\.json|mcp|\.well-known\/)/.test(url.pathname))
			return new Response(
				JSON.stringify({
					error: 'not_found',
					status: 404,
					message: `${url.pathname} is not on the API host. pages live at ${ORIGIN}${url.pathname}`,
					docs: `${ORIGIN}/docs`
				}),
				{ status: 404, headers: { ...cors, 'content-type': 'application/problem+json' } }
			);
	}
	const accept = request.headers.get('accept') ?? '';
	const ua = request.headers.get('user-agent') ?? '';
	const markdown = accept.includes('text/markdown');
	// an agent fetching a page for a person gets the readable version when it accepts
	// anything; one that explicitly asks for html still gets html
	const agent_wants_md =
		!markdown && /\*\/\*/.test(accept) && /(ChatGPT-User|Claude-User|Perplexity-User)/i.test(ua);
	// one structured view of the whole site for an agent that only wants the facts
	if (
		!building &&
		request.method === 'GET' &&
		url.pathname === '/' &&
		url.searchParams.get('mode') === 'agent'
	)
		return new Response(JSON.stringify(agent_view(), null, 2), {
			headers: {
				'content-type': 'application/json; charset=utf-8',
				'cache-control': 'public, max-age=3600'
			}
		});
	if (request.method === 'GET' && markdown && url.pathname === '/') {
		return new Response(home_markdown(), {
			headers: { 'content-type': 'text/markdown; charset=utf-8', vary: 'Accept' }
		});
	}
	if (request.method === 'GET' && markdown && event.route?.id === null) {
		return new Response(
			'# page not found\n\nthis page does not exist. visit [apexlinks](/) or the [sitemap](/sitemap.xml).\n',
			{
				status: 404,
				headers: { 'content-type': 'text/markdown; charset=utf-8', vary: 'Accept' }
			}
		);
	}
	// Every public page has a markdown twin: /about.md is /about as markdown. A nested page
	// (/blog/post.md, /products/<id>.md) matches its page route first, so the twin is served
	// here, by the same HTML-to-markdown pass the Accept: text/markdown negotiation uses.
	if (
		request.method === 'GET' &&
		url.pathname.endsWith('.md') &&
		!url.pathname.startsWith('/.well-known/') &&
		event.route?.id !== url.pathname
	) {
		const path = url.pathname.slice(0, -3) || '/';
		const md_headers = { 'content-type': 'text/markdown; charset=utf-8', vary: 'Accept' };
		const not_found = () =>
			new Response(
				`# page not found\n\n${path} does not exist. visit [apexlinks](${ORIGIN}/) or the [sitemap](${ORIGIN}/sitemap.xml).\n`,
				{ status: 404, headers: { ...md_headers, 'cache-control': 'no-store' } }
			);
		if (path.endsWith('.md') || is_private(path) || /^\/(api|ask|mcp|v1)(\/|$)/.test(path))
			return not_found();
		const res = await event.fetch(path + url.search, { headers: { accept: 'text/html' } });
		const type = res.headers.get('content-type') ?? '';
		if (!res.ok || !type.includes('text/html')) return not_found();
		const md = html_to_markdown(await res.text(), url.origin);
		if (!md) return not_found();
		return new Response(md.startsWith('#') ? md : `# ${path}\n\n${md}`, {
			headers: {
				...md_headers,
				'cache-control': 'public, max-age=300',
				'access-control-allow-origin': '*'
			}
		});
	}
	if (
		MUTATING.has(request?.method ?? 'GET') &&
		url.pathname.startsWith('/api/') &&
		!NO_ORIGIN.test(url.pathname) &&
		!same_origin(request, url.origin)
	)
		throw error(403, 'bad_origin');

	// adapter-cloudflare's platform.env is a Proxy that throws on any property access while
	// prerendering (e.g. building the static /offline fallback) — there's no real platform then.
	let x2_ws: Fetcher | undefined;
	try {
		const e = event.platform?.env;
		x2_ws = e?.X2_WS as Fetcher | undefined;
		if (e?.MEDIA_KV) e.MEDIA ??= kv_bucket(e.MEDIA_KV);
	} catch {
		x2_ws = undefined;
	}
	event.locals.x2_ws = x2_ws ?? devFetcher();

	// prerender has no secrets store, so signing a device cookie here 500s /offline
	let device_id: string | null = null;
	try {
		const raw_device = event.cookies.get('device_id');
		device_id = await decode_device_id(env.SECRET, raw_device);
		if (!device_id) {
			device_id = crypto.randomUUID();
			// only the api hands the cookie out: on a page it would change the visitor's cookies
			// right after their first view and make their browser throw that page's cache away
			if (url.pathname.startsWith('/api/')) event.cookies.set('device_id', await sign_device_id(env.SECRET, device_id), {
				path: '/',
				httpOnly: true,
				maxAge: 60 * 60 * 24 * 400,
				sameSite: 'lax',
				secure: true
			});
		}
	} catch {
		device_id = crypto.randomUUID();
	}
	event.locals.device_id = device_id;

	const session_id = event.cookies.get('session');
	event.locals.user = null;
	let pin_v = 0;
	if (session_id) {
		const s = await decode_session(env.SECRET, session_id);
		if (s) {
			// trust the signed cookie here. a dead hub must not 503 every page, and a
			// per-request durable-object read is what blew the free-tier quota.
			event.locals.user = s.user;
			event.locals.session_v = s.v;
			pin_v = s.pin;
		} else {
			event.cookies.delete('session', { path: '/' });
		}
	}

	// The app lock. The pin version rides inside the HMAC-signed session cookie, so a browser
	// that holds a session cannot lie about whether that account is locked, and the check
	// costs no round trip. Unlocking mints a second signed cookie tied to that same version —
	// changing or clearing the pin bumps the version and every outstanding unlock dies.
	event.locals.pin_on = pin_v > 0;
	event.locals.pin_v = pin_v;
	event.locals.pin_locked = false;
	if (event.locals.user && pin_v > 0) {
		const uid = event.locals.user.id;
		const tok = await decode_unlock(env.SECRET, event.cookies.get('pin'));
		if (unlocks(tok, uid, pin_v)) {
			set_unlock(event.cookies, await encode_unlock(env.SECRET, uid, pin_v));
		} else {
			event.locals.pin_locked = true;
			if (event.cookies.get('pin')) clear_unlock(event.cookies);
			if (!open_while_locked(event.url.pathname)) {
				// A page gets sent to the lock screen; anything else is simply refused, because a
				// locked browser must never receive a byte of the account's own data.
				if (event.isDataRequest || event.request.headers.get('accept')?.includes('text/html')) {
					const back = event.url.pathname + event.url.search;
					throw redirect(302, '/lock' + (back === '/' ? '' : `?r=${encodeURIComponent(back)}`));
				}
				throw error(423, 'locked');
			}
		}
	}

	// The root layout guards a full page load. A link clicked inside the app does not rerun it,
	// so the same rule is applied here to the data request behind that click.
	if (event.isDataRequest && !event.locals.user && !is_open(url.pathname))
		throw redirect(302, `/login?next=${encodeURIComponent(url.pathname + url.search)}`);

	let geo: App.Geo | null = null;
	try {
		const cf = event.platform?.cf;
		if (cf) {
			const country = cf.country && cf.country !== 'XX' ? cf.country : null;
			const region = cf.regionCode ?? null;
			const region_name = cf.region ?? null;
			const city = cf.city || null;
			const tz = cf.timezone ?? null;
			if (country || region || region_name || city || tz) {
				geo = { country, region, region_name, city, tz };
			}
		}
	} catch {
		geo = null;
	}
	event.locals.geo = geo;

	let wait_until: ((p: Promise<unknown>) => void) | undefined;
	try {
		const ctx = event.platform?.ctx;
		if (ctx) wait_until = (p) => ctx.waitUntil(p);
	} catch {
		wait_until = undefined;
	}
	event.locals.bg = (p) => {
		const t = p.catch((e) => {
			console.error('[BG] background task failed', e);
		});
		if (wait_until) wait_until(t);
	};

	const res = await resolve(event);
	// every public page has a Markdown variant, so every cache in front of it must vary on Accept
	if (!building && !is_private(url.pathname)) {
		const vary = res.headers.get('vary');
		if (!vary) res.headers.set('vary', 'Accept');
		else if (!/\baccept\b/i.test(vary)) res.headers.set('vary', `${vary}, Accept`);
	}
	if (!building && event.locals.pin_on) {
		// nothing behind an app lock may sit on disk
		res.headers.set('cache-control', 'private, no-store');
	} else if (!building && res.status === 200 && request.method === 'GET') {
		// a client-side click on a page with no load of its own never gets this far
		const cc = res.headers.get('cache-control');
		if (is_static(url.pathname) && (!cc || event.isDataRequest))
			res.headers.set('cache-control', 'private, max-age=300');
		// signing in or out, sharing a spot and posting all change a cookie: a page saved before
		// must not be shown after
		if (/private, max-age/.test(res.headers.get('cache-control') ?? ''))
			res.headers.append('vary', 'Cookie');
	}
	if (!building) {
		// responses are ours to shape; these are cheap and true for every page
		res.headers.set('x-content-type-options', 'nosniff');
		res.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
	}
	if (
		!building &&
		(markdown || agent_wants_md) &&
		!is_private(url.pathname) &&
		res.headers.get('content-type')?.includes('text/html')
	) {
		const headers = new Headers(res.headers);
		const html = await res.text();
		const md = html_to_markdown(html, url.origin);
		// never trade a real page for an empty variant: if the pass found nothing, serve the html
		if (!md) return new Response(html, { status: res.status, headers });
		headers.set('content-type', 'text/markdown; charset=utf-8');
		headers.delete('content-length');
		headers.set('vary', 'Accept');
		return new Response(md, {
			status: res.status,
			headers
		});
	}
	if (!building && (is_private(url.pathname) || url.searchParams.has('q')))
		res.headers.set('x-robots-tag', 'noindex');
	// the API surface answers every failure as JSON, even the ones sveltekit renders as a page: an
	// agent must never have to parse html to learn what went wrong
	if (
		!building &&
		res.status >= 400 &&
		/^(\/api(\/|$)|\/ask(\/|$)|\/mcp(\/|$)|\/v1(\/|$)|\/graphql(\/|$))/.test(url.pathname) &&
		res.headers.get('content-type')?.includes('text/html')
	) {
		const body = {
			type: 'about:blank',
			title: res.statusText || 'request failed',
			status: res.status,
			detail:
				res.status === 404
					? `${url.pathname} is not an apexlinks API endpoint. see ${ORIGIN}/openapi.json`
					: res.status === 405
						? `${request.method} is not allowed on ${url.pathname}. see ${ORIGIN}/openapi.json`
						: 'the request could not be completed. retry shortly.',
			error: res.status === 404 ? 'not_found' : res.status === 405 ? 'method_not_allowed' : 'error',
			instance: url.pathname
		};
		return new Response(JSON.stringify(body), {
			status: res.status,
			headers: {
				'content-type': 'application/problem+json; charset=utf-8',
				'cache-control': 'no-store'
			}
		});
	}
	// Tells the service worker whether this account is locked-capable. It stops caching pages
	// and media the moment this turns on, and throws away whatever it already holds — an
	// offline reload must never repaint a thread the pin was supposed to be hiding.
	if (event.locals.user) res.headers.set('x-pin', event.locals.pin_on ? '1' : '0');
	return res;
};
