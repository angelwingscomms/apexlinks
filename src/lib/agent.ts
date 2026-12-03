import { CONTACT_EMAIL, DESC, ORIGIN, SITE } from './seo';

// The machine-facing description of apexlinks: one owner for the public API surface, so the
// OpenAPI document, the ARD/AI catalogs and the skills index can never disagree.
export const API_TITLE = 'apexlinks public API';
export const API_VERSION = '1.0.0';

// the public, read-only endpoints. Writes (listing, messaging) need a signed-in human in a
// browser session, which is deliberately not something an API key can do.
export const PUBLIC_ENDPOINTS = [
	{
		path: '/ask',
		summary: 'natural-language search',
		description:
			'Ask for what you need in plain words and get matching products, services and people back as JSON. No account or key. The same ranking the site search box uses.',
		params: [{ name: 'q', description: 'what you are looking for, up to 120 characters', required: true }]
	},
	{
		path: '/api/discover',
		summary: 'search or browse listings',
		description:
			'JSON search over listings and people. With no q it returns what is new. Same data as /ask, plus the raw listing fields.',
		params: [{ name: 'q', description: 'what you are looking for', required: false }]
	}
] as const;

export const openapi = () => ({
	openapi: '3.1.0',
	info: {
		title: API_TITLE,
		version: API_VERSION,
		description: `${DESC}\n\nRead-only and public: no API key, no OAuth. Browsing needs nothing; listing a product or service and sending a message need a signed-in human account in a browser, which this API does not offer. See ${ORIGIN}/auth.md.`,
		contact: { name: SITE, email: CONTACT_EMAIL, url: `${ORIGIN}/contact` },
		license: { name: 'Site terms', url: `${ORIGIN}/terms` }
	},
	servers: [{ url: ORIGIN }],
	tags: [{ name: 'search', description: 'find products, services and people' }],
	paths: {
		'/ask': {
			get: {
				tags: ['search'],
				operationId: 'ask',
				summary: 'natural-language search',
				description: PUBLIC_ENDPOINTS[0].description,
				parameters: [
					{
						name: 'q',
						in: 'query',
						required: true,
						description: 'what you are looking for',
						schema: { type: 'string', maxLength: 120 }
					}
				],
				responses: {
					'200': {
						description: 'matches, ranked by meaning',
						content: {
							'application/json': {
								schema: { $ref: '#/components/schemas/Answer' }
							}
						}
					},
					'429': { description: 'too many searches in a minute, retry shortly' }
				}
			}
		},
		'/api/discover': {
			get: {
				tags: ['search'],
				operationId: 'discover',
				summary: 'search or browse listings',
				description: PUBLIC_ENDPOINTS[1].description,
				parameters: [
					{
						name: 'q',
						in: 'query',
						required: false,
						description: 'what you are looking for; empty returns the newest listings',
						schema: { type: 'string', maxLength: 120 }
					}
				],
				responses: {
					'200': {
						description: 'listings and people',
						content: {
							'application/json': {
								schema: { $ref: '#/components/schemas/Discover' }
							}
						}
					},
					'429': { description: 'too many searches in a minute, retry shortly' }
				}
			}
		}
	},
	components: {
		schemas: {
			Result: {
				type: 'object',
				description: 'one listing or person',
				properties: {
					name: { type: 'string' },
					url: { type: 'string', format: 'uri', description: 'the page to read or share' },
					kind: { type: 'string', enum: ['product', 'service', 'person'] },
					description: { type: 'string' },
					price: { type: 'string', description: 'display price, or "ask price"' },
					place: { type: 'string' },
					handle: { type: 'string', description: 'the owner, messageable at /@{handle}' },
					score: { type: 'number', description: 'closeness to the query, 0 to 1' }
				}
			},
			Answer: {
				type: 'object',
				properties: {
					query: { type: 'string' },
					results: { type: 'array', items: { $ref: '#/components/schemas/Result' } },
					more: { type: 'string', format: 'uri', description: 'the human search page' }
				}
			},
			Discover: {
				type: 'object',
				description: 'the raw search answer the site itself uses',
				properties: {
					listings: {
						type: 'array',
						items: { type: 'object', additionalProperties: true }
					},
					people: { type: 'array', items: { type: 'object', additionalProperties: true } },
					busy: {
						type: 'boolean',
						description: 'the embedder was unavailable, so these are the latest, not the closest'
					}
				}
			}
		}
	}
});

// the homepage as an agent reads it: one JSON document with the API, the auth story and the
// discovery files, served at /?mode=agent
export const agent_view = () => ({
	site: SITE,
	url: `${ORIGIN}/`,
	description: DESC,
	capabilities: [
		'search products, services and people by plain words',
		'read a listing page for its description, price, place and owner handle',
		'message the person behind a listing (needs a signed-in human)'
	],
	api: {
		openapi: `${ORIGIN}/openapi.json`,
		catalog: `${ORIGIN}/.well-known/api-catalog`,
		ask: `${ORIGIN}/ask?q={query}`,
		discover: `${ORIGIN}/api/discover?q={query}`
	},
	auth: {
		public_reads: 'none',
		account_actions: 'a signed-in human in a browser; agents must not act for them',
		guide: `${ORIGIN}/auth.md`
	},
	discovery: {
		llms_txt: `${ORIGIN}/llms.txt`,
		ard: `${ORIGIN}/.well-known/ard.json`,
		ai_catalog: `${ORIGIN}/.well-known/ai-catalog.json`,
		agent_skills: `${ORIGIN}/.well-known/agent-skills/index.json`,
		mcp: { endpoint: `${ORIGIN}/mcp`, card: `${ORIGIN}/.well-known/mcp/server-card.json` },
		sitemap: `${ORIGIN}/sitemap.xml`,
		rss: `${ORIGIN}/blog/rss.xml`
	},
	contact: { email: CONTACT_EMAIL, page: `${ORIGIN}/contact` }
});

// the artifacts we actually publish, described once for both catalogs and the skills index
const artifacts = [
	{
		key: 'api',
		name: 'apexlinks search API',
		type: 'application/openapi+json',
		url: `${ORIGIN}/openapi.json`,
		description:
			'public read-only search over apexlinks listings, services and people, by plain words',
		queries: ['find a phone repair near me', 'handmade leather bag for sale', 'someone to tutor maths'],
		capabilities: ['search_listings', 'search_people'],
		tags: ['marketplace', 'search', 'local services']
	},
	{
		key: 'ask',
		name: 'apexlinks /ask',
		type: 'application/json',
		url: `${ORIGIN}/ask?q=phone+repair`,
		description: 'one-call natural-language search that returns JSON matches',
		queries: ['who can fix my bike', 'graphic designer for a logo'],
		capabilities: ['search_listings'],
		tags: ['search']
	},
	{
		key: 'mcp',
		name: 'apexlinks MCP server',
		type: 'application/mcp-server-card+json',
		url: `${ORIGIN}/.well-known/mcp/server-card.json`,
		description: 'Model Context Protocol server with a search_apexlinks tool, at /mcp',
		queries: ['search apexlinks for a plumber', 'find handmade gifts on apexlinks'],
		capabilities: ['search_listings'],
		tags: ['mcp', 'search']
	},
	{
		key: 'guide',
		name: 'apexlinks agent guide',
		type: 'text/markdown',
		url: `${ORIGIN}/llms.txt`,
		description: 'what apexlinks is, when an agent should use it, and what it may do',
		queries: ['where can an agent find local services'],
		capabilities: ['read_guide'],
		tags: ['docs']
	},
	{
		key: 'auth',
		name: 'apexlinks auth guide',
		type: 'text/markdown',
		url: `${ORIGIN}/auth.md`,
		description: 'how authentication works: public reads need none, account actions need a human',
		queries: ['how do I authenticate to apexlinks'],
		capabilities: ['read_guide'],
		tags: ['docs', 'auth']
	}
] as const;

const urn = (key: string) => `urn:air:apexlinks.org:${key}`;

// ARD (Agentic Resource Discovery): the document at /.well-known/ard.json. Only `entries` is
// required; each entry needs identifier, displayName, type and exactly one of url/data.
export const ard = () => ({
	entries: artifacts.map((a) => ({
		identifier: urn(a.key),
		displayName: a.name,
		type: a.type,
		url: a.url,
		description: a.description,
		representativeQueries: [...a.queries],
		capabilities: [...a.capabilities],
		tags: [...a.tags],
		publisher: { name: SITE, url: `${ORIGIN}/` }
	}))
});

// AI Catalog: the same entries in the flat specVersion 1.0 shape.
export const ai_catalog = () => ({
	specVersion: '1.0',
	host: { displayName: SITE, identifier: 'did:web:apexlinks.org' },
	entries: artifacts.map((a) => ({
		identifier: urn(a.key),
		displayName: a.name,
		type: a.type,
		url: a.url
	}))
});

// /.well-known/agent-skills/index.json: what an agent can do here, in one list.
export const agent_skills = () => ({
	schemaVersion: '1.0',
	publisher: { name: SITE, url: `${ORIGIN}/` },
	skills: [
		{
			name: 'search-apexlinks',
			description:
				'Search apexlinks for products, services or people by plain words and get JSON matches with links.',
			url: `${ORIGIN}/ask`,
			mcp: `${ORIGIN}/mcp`,
			input: { q: 'what the user needs, in their own words' },
			example: `${ORIGIN}/ask?q=phone+repair`
		},
		{
			name: 'read-a-listing',
			description:
				'Open a listing page for its full description, price, place and the owner handle to contact.',
			url: `${ORIGIN}/products`,
			example: `${ORIGIN}/services`
		},
		{
			name: 'contact-a-seller',
			description:
				'Message the person behind a listing. Needs a signed-in human account in a browser; an agent must never do this without the user present and consenting.',
			url: `${ORIGIN}/auth.md`
		},
		{
			name: 'list-something',
			description:
				'Post a product or service for free. Needs a signed-in human account; an agent may draft the listing but the person must submit it.',
			url: `${ORIGIN}/new`
		}
	]
});
