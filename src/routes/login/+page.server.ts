import { in_app } from '$lib/inapp';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ request }) => {
	const ua = request.headers.get('user-agent');
	return { app: in_app(ua), android: /Android/.test(ua ?? '') };
};
