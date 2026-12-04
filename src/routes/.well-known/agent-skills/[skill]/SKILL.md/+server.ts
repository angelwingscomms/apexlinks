import { error } from '@sveltejs/kit';
import { SKILLS } from '$lib/skills';
import type { RequestHandler } from './$types';

// the SKILL.md artifact each discovery index entry points at
export const GET: RequestHandler = ({ params }) => {
	const skill = SKILLS.find((s) => s.name === params.skill);
	if (!skill) throw error(404, 'no such skill');
	return new Response(skill.md, {
		headers: {
			'content-type': 'text/markdown; charset=utf-8',
			'cache-control': 'public, max-age=300',
			'access-control-allow-origin': '*'
		}
	});
};
