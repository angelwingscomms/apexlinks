import { posts } from '$lib/blog';
import type { PageServerLoad } from './$types';

// o: site origin for canonical and structured data
// g: true when this build shipped guides — content/ is local-only, so a deploy can have none
export const load: PageServerLoad = ({ url }) => ({ o: url.origin, g: posts.length > 0 });
