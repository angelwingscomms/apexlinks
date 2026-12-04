import { CONTACT_EMAIL, DESC, ORIGIN, SITE } from './seo';
import { SKILLS, digest } from './skills';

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
		params: [
			{ name: 'q', description: 'what you are looking for, up to 120 characters', required: true }
		]
	},
	{
		path: '/api/discover',
		summary: 'search or browse listings',
		description:
			'JSON search over listings and people. With no q it returns what is new. Same data as /ask, plus the raw listing fields.',
		params: [{ name: 'q', description: 'what you are looking for', required: false }]
	}
] as const;

export const openapi = () => {
	const version_param = {
		name: 'x-api-version',
		in: 'header',
		required: false,
		description:
			'Pin the API version. The current and only version is 1; an unknown value answers 400.',
		schema: { type: 'string', enum: ['1'], default: '1' }
	};
	const problem = (description: string) => ({
		description,
		content: {
			'application/problem+json': { schema: { $ref: '#/components/schemas/Error' } },
			'application/json': { schema: { $ref: '#/components/schemas/Error' } }
		}
	});
	const doc = {
		openapi: '3.1.0',
		info: {
			title: API_TITLE,
			version: API_VERSION,
			description: `${DESC}\n\nRead-only and public: no API key, no OAuth, no scopes. Browsing needs nothing; listing a product or service and sending a message need a signed-in human account in a browser, which this API does not offer. See ${ORIGIN}/auth.md.`,
			contact: { name: SITE, email: CONTACT_EMAIL, url: `${ORIGIN}/contact` },
			license: { name: 'Site terms', url: `${ORIGIN}/terms` }
		},
		servers: [{ url: ORIGIN }],
		// there is nothing to authorize: reads are public
		security: [],
		tags: [{ name: 'search', description: 'find products, services and people' }],
		'x-permission-model': {
			scopes: [],
			note: 'No OAuth scopes and no credentials exist. Every endpoint is public and read-only; account actions are browser-only and for the human.'
		},
		'x-versioning': {
			strategy: 'header',
			header: 'x-api-version',
			current: API_VERSION,
			deprecation: 'Deprecation and Sunset headers are announced at least 90 days ahead.'
		},
		'x-rate-limit': {
			limit: 10,
			window: '60s',
			headers: [
				'RateLimit-Policy',
				'RateLimit-Limit',
				'RateLimit-Remaining',
				'RateLimit-Reset',
				'Retry-After'
			]
		},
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
						},
						{
							name: 'limit',
							in: 'query',
							required: false,
							description: 'how many results to return, 1-100 (default 50)',
							schema: { type: 'integer', minimum: 1, maximum: 100, default: 50 }
						},
						{
							name: 'offset',
							in: 'query',
							required: false,
							description: 'skip this many results (default 0)',
							schema: { type: 'integer', minimum: 0, default: 0 }
						},
						{
							name: 'cursor',
							in: 'query',
							required: false,
							description:
								'an opaque cursor from next_cursor: pass it back to continue the list (it wins over offset)',
							schema: { type: 'string' }
						},
						{
							name: 'prefer.streaming',
							in: 'query',
							required: false,
							description:
								'send NLWeb server-sent events (start, result, complete) instead of one JSON document',
							schema: { type: 'boolean', default: false }
						},
						version_param
					],
					responses: {
						'200': {
							description: 'matches, ranked by meaning',
							headers: {
								'RateLimit-Limit': { schema: { type: 'string' } },
								'RateLimit-Policy': { schema: { type: 'string' } }
							},
							content: {
								'application/json': { schema: { $ref: '#/components/schemas/Answer' } },
								'text/event-stream': {
									schema: {
										type: 'string',
										description: 'NLWeb SSE: start, result, complete events'
									}
								}
							}
						},
						'400': problem('unsupported x-api-version'),
						'429': problem('too many searches in a minute; Retry-After is set'),
						'503': problem('search is temporarily unavailable'),
						default: problem('any other error; the body is Error')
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
						},
						version_param
					],
					responses: {
						'200': {
							description: 'listings and people',
							headers: {
								'RateLimit-Limit': { schema: { type: 'string' } },
								'RateLimit-Policy': { schema: { type: 'string' } }
							},
							content: {
								'application/json': { schema: { $ref: '#/components/schemas/Discover' } }
							}
						},
						'400': problem('unsupported x-api-version'),
						'429': problem('too many searches in a minute; Retry-After is set'),
						'503': problem('search is temporarily unavailable'),
						default: problem('any other error; the body is Error')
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
						total: { type: 'integer', description: 'matches before limit/offset' },
						limit: { type: 'integer' },
						offset: { type: 'integer' },
						next: {
							type: ['string', 'null'],
							format: 'uri',
							description: 'the next page, or null at the end'
						},
						next_cursor: {
							type: ['string', 'null'],
							description: 'opaque token for the next page, or null at the end'
						},
						more: { type: 'string', format: 'uri', description: 'the human search page' }
					}
				},
				Job: {
					type: 'object',
					properties: {
						_meta: {
							type: 'object',
							properties: { response_type: { type: 'string', enum: ['promise'] } }
						},
						job: {
							type: 'object',
							properties: {
								id: { type: 'string' },
								status: { type: 'string', enum: ['pending', 'complete', 'failed'] },
								url: { type: 'string', format: 'uri' }
							}
						}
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
				},
				Error: {
					type: 'object',
					description: 'the error body, RFC 9457 style',
					properties: {
						type: { type: 'string', format: 'uri' },
						title: { type: 'string' },
						status: { type: 'integer' },
						detail: { type: 'string' },
						code: { type: 'string', description: 'machine-readable code, e.g. slow_down' },
						message: { type: 'string', description: 'human-readable explanation' },
						error: {
							type: 'string',
							description: 'alias of code, kept for the first version: e.g. unsupported_api_version'
						},
						hint: { type: 'string', description: 'what to do about it' },
						instance: { type: 'string' }
					},
					required: ['status'],
					anyOf: [{ required: ['error'] }, { required: ['code'] }]
				}
			}
		}
	};
	// the versioned addresses are the same operations, reachable at /v1/... so an agent can pin
	const paths = doc.paths as Record<
		string,
		{ get: Record<string, unknown>; post?: Record<string, unknown> }
	>;
	paths['/ask'].post = {
		tags: ['search'],
		operationId: 'ask_post',
		summary: 'NLWeb POST search',
		description:
			'The NLWeb JSON shape: { "query": "...", "limit"?, "offset"?, "prefer": { "streaming": true } }. Same answer as GET, including server-sent events when streaming is preferred.',
		parameters: [
			version_param,
			{
				name: 'Idempotency-Key',
				in: 'header',
				required: false,
				description:
					'optional client key, echoed back. The API is read-only, so a retry is already idempotent.',
				schema: { type: 'string', maxLength: 255 }
			}
		],
		requestBody: {
			required: true,
			content: {
				'application/json': {
					schema: {
						type: 'object',
						properties: {
							query: { type: 'string', maxLength: 120 },
							limit: { type: 'integer', minimum: 1, maximum: 100, default: 50 },
							offset: { type: 'integer', minimum: 0, default: 0 },
							prefer: {
								type: 'object',
								properties: { streaming: { type: 'boolean', default: false } }
							}
						},
						required: ['query']
					}
				}
			}
		},
		responses: paths['/ask'].get.responses
	};
	paths['/ask'].post = {
		...paths['/ask'].post,
		parameters: [
			...(paths['/ask'].post?.parameters as unknown[]),
			{
				name: 'Prefer',
				in: 'header',
				required: false,
				description:
					'respond-async asks for a 202 with a Location to poll instead of the answer now (RFC 7240).',
				schema: { type: 'string', example: 'respond-async' }
			}
		],
		responses: {
			...(paths['/ask'].get.responses as Record<string, unknown>),
			'202': {
				description: 'accepted: poll the Location, which answers with the result',
				headers: {
					Location: { schema: { type: 'string', format: 'uri' } },
					'Retry-After': { schema: { type: 'string' } }
				},
				content: {
					'application/json': { schema: { $ref: '#/components/schemas/Job' } }
				}
			}
		}
	};
	paths['/ask/jobs/{id}'] = {
		get: {
			tags: ['search'],
			operationId: 'ask_job',
			summary: 'poll an async search',
			description:
				'The result of a /ask submitted with Prefer: respond-async. The job is stateless.',
			parameters: [
				{
					name: 'id',
					in: 'path',
					required: true,
					schema: { type: 'string' },
					description: 'the job id from the 202 answer'
				}
			],
			responses: {
				'200': {
					description: 'the answer, same shape as /ask',
					content: {
						'application/json': { schema: { $ref: '#/components/schemas/Answer' } }
					}
				},
				'404': problem('no such job')
			}
		}
	};
	// post-only, so it is added through the loose record: there is no GET to batch
	(paths as Record<string, unknown>)['/ask/batch'] = {
		post: {
			tags: ['search'],
			operationId: 'ask_batch',
			summary: 'run several searches in one request',
			description:
				'Batch form of /ask: send an array of queries and get one answer per query, in order. Use it when an agent acts on many items instead of looping one call at a time. Each answer has the same shape as /ask, and a failing query answers with an Error object instead of failing the whole batch.',
			parameters: [version_param],
			requestBody: {
				required: true,
				content: {
					'application/json': {
						schema: {
							type: 'object',
							properties: {
								queries: {
									type: 'array',
									minItems: 1,
									maxItems: 20,
									description: 'plain-word queries, or objects with q, limit and offset',
									items: {
										oneOf: [
											{ type: 'string', maxLength: 120 },
											{
												type: 'object',
												properties: {
													q: { type: 'string', maxLength: 120 },
													limit: { type: 'integer', minimum: 1, maximum: 100 },
													offset: { type: 'integer', minimum: 0 }
												},
												required: ['q']
											}
										]
									}
								},
								limit: { type: 'integer', minimum: 1, maximum: 100, default: 50 },
								streaming: { type: 'boolean', default: false }
							},
							required: ['queries']
						}
					}
				}
			},
			responses: {
				'200': {
					description: 'one entry per query, in the same order',
					content: {
						'application/json': {
							schema: {
								type: 'object',
								properties: {
									results: {
										type: 'array',
										items: {
											oneOf: [
												{ $ref: '#/components/schemas/Answer' },
												{ $ref: '#/components/schemas/Error' }
											]
										}
									}
								}
							}
						}
					}
				},
				'400': problem('bad request or unsupported x-api-version'),
				'429': problem('too many searches in a minute; Retry-After is set'),
				'503': problem('search is temporarily unavailable'),
				default: problem('any other error; the body is Error')
			}
		}
	};
	paths['/v1/ask'] = {
		get: { ...paths['/ask'].get, operationId: 'ask_v1' },
		post: { ...(paths['/ask'].post ?? {}), operationId: 'ask_post_v1' }
	};
	paths['/v1/api/discover'] = {
		get: { ...paths['/api/discover'].get, operationId: 'discover_v1' }
	};
	return doc;
};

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
		queries: [
			'find a phone repair near me',
			'handmade leather bag for sale',
			'someone to tutor maths'
		],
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
		publisher: { name: SITE, url: `${ORIGIN}/` },
		// self-asserted identity: the domain is the authority, nothing here claims more
		trustManifest: { identity: 'did:web:apexlinks.org' },
		trustManifests: [
			{
				contributor: 'did:web:apexlinks.org',
				provenance: [
					{
						relation: 'publishedFrom',
						sourceId: 'https://github.com/angelwingscomms/apexlinks'
					}
				]
			}
		]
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

// /.well-known/agent-skills/index.json: the skills this site publishes, in the discovery
// 0.2.0 shape (each entry points at a real SKILL.md artifact and the sha256 of its bytes).
export const agent_skills = async () => ({
	$schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
	skills: await Promise.all(
		SKILLS.map(async (s) => ({
			name: s.name,
			type: 'skill-md',
			description: s.description,
			url: `${ORIGIN}/.well-known/agent-skills/${s.name}/SKILL.md`,
			digest: await digest(s.md)
		}))
	)
});
