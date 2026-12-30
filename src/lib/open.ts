// Pages a signed-out visitor may read. Watching is free; talking is what needs an account, so
// a link shared with a stranger always lands somewhere real.
const EXACT = new Set([
	'/',
	'/login',
	'/rooms',
	'/offline',
	'/services',
	'/products',
	'/contact',
	'/about',
	'/pricing',
	'/docs',
	'/privacy',
	'/terms'
]);
// /rooms/ and /groups/ are the 308 shims for old room urls a stranger may still be holding
const PREFIX = ['/products/', '/services/', '/blog', '/~', '/@', '/rooms/', '/groups/', '/give/'];

export const is_open = (path: string) => EXACT.has(path) || PREFIX.some((p) => path.startsWith(p));

/** pages that are the same words for everyone and only change with a deploy */
export const is_static = (path: string) =>
	/^\/(about|docs|pricing|privacy|terms|contact|blog(\/[^/.]+)?)$/.test(path);
