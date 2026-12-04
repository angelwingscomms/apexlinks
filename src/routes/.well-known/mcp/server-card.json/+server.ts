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
			icons: [
				{ src: `${ORIGIN}/icons/icon-512.png`, sizes: '512x512', mimeType: 'image/png' },
				{ src: `${ORIGIN}/icons/icon-192.png`, sizes: '192x192', mimeType: 'image/png' }
			],
			homepage: `${ORIGIN}/`,
			documentation: `${ORIGIN}/docs`,
			remotes: [{ type: 'streamable-http', url: `${ORIGIN}/mcp` }]
		},
		{
			headers: {
				'cache-control': 'public, max-age=300',
				'access-control-allow-origin': '*'
			}
		}
	);
