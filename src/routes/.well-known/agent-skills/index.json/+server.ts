import { json } from '@sveltejs/kit';
import { agent_skills } from '$lib/agent';

// the Agent Skills index: one list of what an agent can do on apexlinks
export const GET = () =>
	json(agent_skills(), {
		headers: {
			'cache-control': 'public, max-age=3600',
			'access-control-allow-origin': '*'
		}
	});
