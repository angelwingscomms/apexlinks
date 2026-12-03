import { json } from '@sveltejs/kit';
import { openapi } from '$lib/agent';

// the machine-readable contract for the public API; linked from llms.txt, the api catalog and
// the Link header on the homepage
export const GET = () =>
	json(openapi(), {
		headers: {
			'cache-control': 'public, max-age=3600',
			'access-control-allow-origin': '*'
		}
	});
