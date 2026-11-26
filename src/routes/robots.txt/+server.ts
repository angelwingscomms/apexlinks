import { ORIGIN } from '$lib/seo';

// app pages stay crawlable: they answer with noindex (hooks.server.ts), which is the only way a
// search engine can drop a url it already holds. only endpoints with nothing to read are closed.
const body = `User-agent: *
Disallow: /api/
Disallow: /media/
Disallow: /share
Disallow: /logout

Sitemap: ${ORIGIN}/sitemap.xml
`;

export const GET = () =>
	new Response(body, {
		headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' }
	});
