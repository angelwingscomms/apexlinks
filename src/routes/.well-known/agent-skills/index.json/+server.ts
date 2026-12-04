import { json } from '@sveltejs/kit';
import { agent_skills } from '$lib/agent';

// the Agent Skills discovery index (v0.2.0): every skill is a real SKILL.md artifact with a
// digest of its bytes, served from /.well-known/agent-skills/<name>/SKILL.md
export const GET = async () =>
	json(await agent_skills(), {
		headers: {
			'cache-control': 'public, max-age=300',
			'access-control-allow-origin': '*'
		}
	});
