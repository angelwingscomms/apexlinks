import { json } from '@sveltejs/kit';
import { ai_catalog } from '$lib/agent';

// the AI Catalog shape of the same entries as ard.json
export const GET = () =>
	json(ai_catalog(), {
		headers: {
			'cache-control': 'public, max-age=3600',
			'access-control-allow-origin': '*'
		}
	});
