import { sold_out } from '$lib/options';
import { json } from '@sveltejs/kit';
import { norm, searched } from '$lib/server/searched';
import { listing_path } from '$lib/links';
import { ORIGIN, SITE } from '$lib/seo';
import type { RequestHandler } from './$types';

// A small, stateless MCP server (Streamable HTTP transport) so an agent can search apexlinks
// with one tool call. Read-only on purpose: listing something or messaging a person is an act
// for the human, never for an agent.
const PROTOCOL = '2025-06-18';
const SERVER = { name: 'apexlinks', version: '1.0.0' };

const UI_URI = 'ui://apexlinks/search.html';
const UI_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="color-scheme" content="light dark"><title>apexlinks search</title>
<style>
body{font:14px/1.5 system-ui,sans-serif;margin:0;padding:14px;background:transparent;color:#ece7dd}
form{display:flex;gap:8px}input{flex:1;padding:9px 11px;border-radius:9px;border:1px solid #3a3a3f;background:#151517;color:inherit}
button{padding:9px 13px;border-radius:9px;border:0;background:#4f76d6;color:#fff;font:inherit}
pre{white-space:pre-wrap;font:12px/1.55 ui-monospace,monospace;margin-top:12px}
</style></head><body>
<form id="f"><input id="q" placeholder="what do you need?" autocomplete="off"><button>search</button></form>
<pre id="out"></pre>
<script>
let id = 0; const pending = new Map();
addEventListener('message', (e) => {
  const m = e.data;
  if (!m || m.jsonrpc !== '2.0' || m.id == null) return;
  const done = pending.get(m.id);
  if (done) { pending.delete(m.id); done(m); }
});
const call = (method, params) => new Promise((done) => {
  const i = ++id; pending.set(i, done);
  parent.postMessage({ jsonrpc: '2.0', id: i, method, params }, '*');
});
document.getElementById('f').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const q = document.getElementById('q').value.trim();
  if (!q) return;
  document.getElementById('out').textContent = 'searching…';
  const r = await call('tools/call', { name: 'search_apexlinks', arguments: { query: q } });
  document.getElementById('out').textContent = r.result?.content?.[0]?.text ?? JSON.stringify(r, null, 2);
});
parent.postMessage({ jsonrpc: '2.0', method: 'ui/ready' }, '*');
</script></body></html>`;

const TOOLS = [
	{
		name: 'search_apexlinks',
		title: 'Search apexlinks',
		description:
			'Search apexlinks for products, services or people by plain words. Returns matching listings and people with their page URLs, so you can read the page or give the user the link.',
		inputSchema: {
			type: 'object',
			properties: {
				query: {
					type: 'string',
					description:
						'what the user needs, in their own words, e.g. "phone repair" or "handmade leather bag"',
					maxLength: 120
				}
			},
			required: ['query']
		},
		annotations: { readOnlyHint: true, openWorldHint: true },
		_meta: { ui: { resourceUri: UI_URI }, 'ui/resourceUri': UI_URI }
	},
	{
		name: 'search_people',
		title: 'Search people',
		description:
			'Search the people on apexlinks by what they are into: a skill, a hobby, a place. Returns each person with their profile URL and a short bio.',
		inputSchema: {
			type: 'object',
			properties: {
				query: {
					type: 'string',
					description: 'an interest, skill or place, e.g. "chess" or "graphic design"',
					maxLength: 120
				}
			},
			required: ['query']
		},
		annotations: { readOnlyHint: true, openWorldHint: true }
	},
	{
		name: 'latest_listings',
		title: 'Latest listings',
		description:
			'List the newest products and services posted on apexlinks, with their page URLs. Use it to show what is available when you have no specific query.',
		inputSchema: { type: 'object', properties: {} },
		annotations: { readOnlyHint: true, openWorldHint: true }
	}
];

type Req = {
	jsonrpc?: string;
	id?: string | number | null;
	method?: string;
	params?: Record<string, unknown>;
};

const rpc = (id: Req['id'], result: unknown) => ({ jsonrpc: '2.0', id, result });
const fail = (id: Req['id'], code: number, message: string) => ({
	jsonrpc: '2.0',
	id,
	error: { code, message }
});

async function call_tool(
	name: string,
	args: Record<string, unknown>,
	event: Parameters<RequestHandler>[0]
) {
	const q = norm(String(args.query ?? ''));
	if (name !== 'latest_listings' && !q)
		return { content: [{ type: 'text', text: 'query is required' }], isError: true };
	const who = event.locals.user?.id ?? event.getClientAddress();
	const found = await searched(event.platform, event.url.origin, q, who).catch(() => ({
		people: [],
		listings: []
	}));
	const listing_lines = found.listings.map(
		(l) =>
			`- ${l.n} (${l.k === 'p' ? 'product' : 'service'}${l.pa !== undefined && l.cu ? `, ${l.pa} ${l.cu}` : ', ask price'}${l.sz ? `, sizes ${l.sz.join('/')}` : ''}${l.cl ? `, colours ${l.cl.join('/')}` : ''}${sold_out(l) ? ', sold out' : ''}${l.pl ? `, ${l.pl}` : ''}) ${ORIGIN}${listing_path(l)} by @${l.h}\n  ${l.a.replace(/\s+/g, ' ').slice(0, 200)}`
	);
	const people_lines = found.people.map(
		(p) =>
			`- @${p.n} (person${p.at ? `, ${p.at}` : ''}) ${ORIGIN}/@${p.n}\n  ${(p.a ?? '').replace(/\s+/g, ' ').slice(0, 200)}`
	);
	const lines =
		name === 'search_people'
			? people_lines
			: name === 'latest_listings'
				? listing_lines
				: [...listing_lines, ...people_lines];
	const what =
		name === 'search_people' ? 'people' : name === 'latest_listings' ? 'listings' : 'matches';
	const text = lines.length
		? `${lines.length} ${what} on ${SITE}:\n\n${lines.join('\n')}\n\nThe human page: ${ORIGIN}/${q ? `?q=${encodeURIComponent(q)}` : ''}`
		: q
			? `nothing on ${SITE} matches "${q}" yet. The human search page: ${ORIGIN}/?q=${encodeURIComponent(q)}`
			: `nothing is listed on ${SITE} yet.`;
	return { content: [{ type: 'text', text }] };
}

export const POST: RequestHandler = async (event) => {
	const body = (await event.request.json().catch(() => null)) as Req | Req[] | null;
	if (!body) return json(fail(null, -32700, 'parse error'), { status: 400 });
	if (Array.isArray(body) && body.length > 10) {
		return json(fail(null, -32600, 'batch too large (max 10)'), { status: 400 });
	}
	// a batch is answered one by one; a single request is the common case
	const one = async (m: Req): Promise<unknown> => {
		switch (m.method) {
			case 'initialize':
				return rpc(m.id, {
					protocolVersion: PROTOCOL,
					capabilities: { tools: { listChanged: false } },
					serverInfo: SERVER,
					instructions:
						'Search apexlinks for products, services and people with search_apexlinks. Reads are public; listing or messaging needs the human in a browser.'
				});
			case 'ping':
				return rpc(m.id, {});
			case 'tools/list':
				return rpc(m.id, { tools: TOOLS });
			case 'tools/call': {
				const p = (m.params ?? {}) as { name?: string; arguments?: Record<string, unknown> };
				const name = String(p.name ?? '');
				if (!TOOLS.some((t) => t.name === name)) return fail(m.id, -32602, `unknown tool: ${name}`);
				return rpc(m.id, await call_tool(name, p.arguments ?? {}, event));
			}
			case 'resources/list':
				return rpc(m.id, {
					resources: [
						{
							uri: UI_URI,
							name: 'apexlinks search',
							description: 'a small search box that calls the search_apexlinks tool',
							mimeType: 'text/html;profile=mcp-app',
							_meta: {
								ui: {
									csp: {
										connectDomains: [],
										resourceDomains: [],
										frameDomains: [],
										baseUriDomains: []
									}
								}
							}
						}
					]
				});
			case 'resources/templates/list':
				return rpc(m.id, { resourceTemplates: [] });
			case 'resources/read': {
				const uri = ((m.params ?? {}) as { uri?: string }).uri;
				if (uri !== UI_URI) return fail(m.id, -32602, `unknown resource: ${uri}`);
				return rpc(m.id, {
					contents: [
						{
							uri: UI_URI,
							mimeType: 'text/html;profile=mcp-app',
							text: UI_HTML,
							_meta: {
								ui: {
									csp: {
										connectDomains: [],
										resourceDomains: [],
										frameDomains: [],
										baseUriDomains: []
									}
								}
							}
						}
					]
				});
			}
			case 'prompts/list':
				return rpc(m.id, { prompts: [] });
			default:
				// notifications (no id) are acknowledged with no body
				if (m.id === undefined || m.id === null) return null;
				return fail(m.id, -32601, `method not found: ${m.method}`);
		}
	};
	const answers = (Array.isArray(body) ? body : [body])
		.map(one)
		.filter((p): p is Promise<unknown> => !!p);
	const out = (await Promise.all(answers)).filter((x) => x !== null);
	if (!out.length) return new Response(null, { status: 202 });
	return json(Array.isArray(body) ? out : out[0], {
		headers: { 'cache-control': 'no-store', 'access-control-allow-origin': '*' }
	});
};

// the spec allows a server to refuse the GET stream; this one keeps no session to stream
export const GET: RequestHandler = () =>
	json(
		{
			jsonrpc: '2.0',
			id: null,
			error: { code: -32000, message: 'this MCP server is stateless: POST JSON-RPC to /mcp' }
		},
		{ status: 405, headers: { allow: 'POST', 'cache-control': 'no-store' } }
	);

export const OPTIONS: RequestHandler = () =>
	new Response(null, {
		status: 204,
		headers: {
			'access-control-allow-origin': '*',
			'access-control-allow-methods': 'POST, OPTIONS',
			'access-control-allow-headers': 'content-type, mcp-protocol-version'
		}
	});
