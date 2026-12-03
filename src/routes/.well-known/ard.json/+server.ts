import { json } from '@sveltejs/kit';
import { ard } from '$lib/agent';

// ARD: what an agent can find here. Open CORS so a browser-based agent can read it.
export const GET = () =>
	json(ard(), {
		headers: {
			'cache-control': 'public, max-age=3600',
			'access-control-allow-origin': '*'
		}
	});
