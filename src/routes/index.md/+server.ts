import { home_markdown } from '$lib/home_md';

// the homepage as one canonical markdown URL: /index.md. Same words as the Accept:
// text/markdown variant of /, so an agent has a stable address to cite.
export const GET = () =>
	new Response(home_markdown(), {
		headers: {
			'content-type': 'text/markdown; charset=utf-8',
			'cache-control': 'public, max-age=3600',
			'access-control-allow-origin': '*',
			vary: 'Accept'
		}
	});
