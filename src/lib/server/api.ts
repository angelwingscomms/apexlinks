// one owner for the public API's conventions: the version an agent may pin, and the rate
// limit fields it can read. Shared by /ask and /api/discover so they never disagree.
export const API_VERSION = '1';
export const API_VERSION_HEADER = 'x-api-version';

// the same limit Cloudflare enforces for RL_SEARCH, stated where a client can read it
export const RATE = { limit: 10, window: 60 };

// RFC-style rate limit fields. remaining is only known when the request was refused (0), so it
// is only claimed then: a made-up number would be worse than none.
export const rate_headers = (status = 200): Record<string, string> => ({
	'RateLimit-Policy': `${RATE.limit};w=${RATE.window}`,
	'RateLimit-Limit': String(RATE.limit),
	...(status === 429
		? {
				'RateLimit-Remaining': '0',
				'RateLimit-Reset': String(RATE.window),
				'Retry-After': String(RATE.window)
			}
		: {})
});

/** the version header, checked. null means it was absent or is the one we serve. */
export const bad_version = (header: string | null): string | null =>
	header && header !== API_VERSION
		? `this API is version ${API_VERSION}. send ${API_VERSION_HEADER}: ${API_VERSION} or none.`
		: null;

/** a stateless job id: the query itself, packed. Any instance can answer the poll. */
export const job_id = (o: { q: string; limit: number; offset: number }) =>
	btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
