import { ORIGIN } from '$lib/seo';

// the docs section on its own: an agent working on the API fetches this instead of the sitemap
const body = `# apexlinks docs

> The public API and machine-facing files of apexlinks, a free marketplace and chat site.

## Start

- [API docs](${ORIGIN}/docs): the human page
- [OpenAPI 3.1](${ORIGIN}/openapi.json): every endpoint and schema
- [API catalog](${ORIGIN}/.well-known/api-catalog): RFC 9727 linkset
- [auth guide](${ORIGIN}/auth.md): reads are public; account actions are for a human
- [agent guide](${ORIGIN}/llms.txt): the whole site in one file
- [agent view](${ORIGIN}/?mode=agent): the site as one JSON document

## Endpoints

- \`GET ${ORIGIN}/ask?q={query}\`: natural-language search, JSON (or SSE with prefer.streaming=true)
- \`GET ${ORIGIN}/api/discover?q={query}\`: the same search in the raw shape, newest when q is empty
- \`POST ${ORIGIN}/mcp\`: MCP (Streamable HTTP) with the \`search_apexlinks\` tool

## Conventions

- Version: \`x-api-version: 1\` (optional; unknown values answer 400).
- Rate limit: 10 searches a minute per caller. Every answer carries RateLimit-Policy and
  RateLimit-Limit; a 429 adds Retry-After and RateLimit-Remaining: 0.
- Errors: JSON (or application/problem+json) with \`error\`, \`message\` and \`status\`.
- Pagination: \`limit\` and \`offset\` on /ask; the answer carries \`total\` and \`next\`.
`;

export const GET = () =>
	new Response(body, {
		headers: {
			'content-type': 'text/markdown; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
