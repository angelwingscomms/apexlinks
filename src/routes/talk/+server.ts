import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

// talk is the homepage now; keep the query so /talk?talk=1 still starts searching
export const GET: RequestHandler = ({ url }) => {
	throw redirect(301, `/${url.search}`);
};
