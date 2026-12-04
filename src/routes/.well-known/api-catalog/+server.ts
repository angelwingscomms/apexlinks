import { ORIGIN } from '$lib/seo';
import { API_TITLE, API_VERSION } from '$lib/agent';

// RFC 9727 API catalog: where an agent finds the API description and the docs.
export const GET = () => {
	const body = {
		linkset: [
			{
				anchor: `${ORIGIN}/`,
				'service-desc': [
					{ href: `${ORIGIN}/openapi.json`, type: 'application/openapi+json', title: API_TITLE }
				],
				'service-doc': [
					{ href: `${ORIGIN}/docs`, type: 'text/html', title: 'apexlinks API docs' },
					{ href: `${ORIGIN}/llms.txt`, type: 'text/markdown', title: 'agent guide' },
					{ href: `${ORIGIN}/auth.md`, type: 'text/markdown', title: 'auth guide' }
				],
				'api-catalog': [
					{
						href: `${ORIGIN}/.well-known/api-catalog`,
						type: 'application/linkset+json;profile="https://www.rfc-editor.org/info/rfc9727"'
					}
				],
				item: [
					{
						href: `${ORIGIN}/openapi.json`,
						type: 'application/openapi+json',
						title: API_TITLE
					},
					{ href: `${ORIGIN}/docs`, type: 'text/html', title: 'apexlinks API docs' },
					{ href: `${ORIGIN}/mcp`, type: 'application/json', title: 'apexlinks MCP server' },
					{ href: `${ORIGIN}/llms.txt`, type: 'text/markdown', title: 'agent guide' }
				],
				version: [{ href: `${ORIGIN}/openapi.json`, var: API_VERSION }]
			}
		]
	};
	return new Response(JSON.stringify(body, null, 2), {
		headers: {
			'content-type': 'application/linkset+json;profile="https://www.rfc-editor.org/info/rfc9727"',
			'cache-control': 'public, max-age=300',
			'access-control-allow-origin': '*'
		}
	});
};
