import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ cookies }) => {
	cookies.delete('session', { path: '/' });
	cookies.delete('device_id', { path: '/', httpOnly: true, sameSite: 'lax', secure: true });
	throw redirect(302, '/login');
};
