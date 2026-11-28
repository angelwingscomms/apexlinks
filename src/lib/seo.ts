// one owner for how search engines see apexlinks: the brand line, the canonical host,
// which paths stay out of the index, and where old urls now live.

export const SITE = 'apexlinks';
export const HOST = 'apexlinks.org';
export const ORIGIN = `https://${HOST}`;
export const TAGLINE = 'find products and services near you or anywhere';
export const DESC =
	'apexlinks is where people list what they make, sell and offer. search by what you need, see who offers it, and message them directly. free to list.';
export const OG_IMAGE = `${ORIGIN}/og.png`;

// signed-in or one-person pages. they are crawlable so a stale index entry can be dropped, but
// every response carries noindex.
const PRIVATE =
	/^\/[@~]|^\/(app|me|chats?|groups|lock|login|logout|offline|share|scheduled|ua|admin|d|i|user|google)(\/|$)/;
export const is_private = (path: string) => PRIVATE.test(path);

// the old app lived under /~/ and google still holds a few of those urls
export const MOVED: Record<string, string> = {
	'/~/find': '/find',
	'/~/posts': '/',
	'/~/zones': '/rooms',
	'/~/chats': '/chats',
	'/~/items': '/products',
	'/~/items/create': '/products',
	// removed pages
	'/board': '/',
	'/whatsapp': '/rooms',
	'/blog/someone-to-talk-to-online': '/blog',
	'/blog/meet-people-by-what-they-are-into': '/blog'
};

export const ld = (o: unknown) =>
	`<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;


