import { ORIGIN } from '$lib/seo';

// app pages stay crawlable: they answer with noindex (hooks.server.ts), which is the only way a
// search engine can drop a url it already holds. only endpoints with nothing to read are closed.
// named agent groups are listed on purpose: some bot managers treat an unlisted crawler as
// unknown, and being readable is the whole point of this site. each group repeats the closed
// paths because a named group replaces the * group rather than adding to it.
const CLOSED = ['/api/', '/media/', '/share', '/logout'];
const AGENTS = [
	'GPTBot',
	'OAI-SearchBot',
	'ChatGPT-User',
	'ClaudeBot',
	'Claude-User',
	'Claude-SearchBot',
	'PerplexityBot',
	'Perplexity-User',
	'Google-Extended',
	'Applebot-Extended',
	'Amazonbot',
	'Bingbot',
	'DuckDuckBot',
	'YandexBot',
	'CCBot'
];
const group = (ua: string) => `User-agent: ${ua}\n${CLOSED.map((p) => `Disallow: ${p}`).join('\n')}`;
const body = `${group('*')}

${AGENTS.map(group).join('\n\n')}

Sitemap: ${ORIGIN}/sitemap.xml
Schemamap: ${ORIGIN}/schema-map.xml
`;

export const GET = () =>
	new Response(body, {
		headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' }
	});
