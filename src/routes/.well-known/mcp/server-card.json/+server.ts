import { json } from '@sveltejs/kit';
import { ORIGIN } from '$lib/seo';

// the MCP server card: what an agent needs before connecting to /mcp
export const GET = () =>
	json(
		{
			$schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
			name: 'org.apexlinks/mcp',
			title: 'apexlinks',
			description: 'Search apexlinks listings, services and people by plain words.',
			version: '1.0.0',
			homepage: `${ORIGIN}/`,
			documentation: `${ORIGIN}/docs`,
			remotes: [{ type: 'streamable-http', url: `${ORIGIN}/mcp` }]
		},
		{
			headers: {
				'cache-control': 'public, max-age=3600',
				'access-control-allow-origin': '*'
			}
		}
	);
