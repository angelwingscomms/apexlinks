// one owner for how search engines see apexlinks: the brand line, the canonical host,
// which paths stay out of the index, and where old urls now live.

export const SITE = 'apexlinks';
export const HOST = 'apexlinks.org';
export const ORIGIN = `https://${HOST}`;
export const TAGLINE = 'find what you need, near you or anywhere';
export const DESC =
	'search for local services, handmade goods, and people who can help — then message them directly. free to list what you sell or offer.';
export const OG_IMAGE = `${ORIGIN}/og.png`;
// the one public mailbox, also the push (VAPID) contact. Prefer the feedback button for
// anything about a page; this is for people, press and agents that need an address.
export const CONTACT_EMAIL = 'hi@apexlinks.org';

// where the business is. No street line: the work happens online, and inventing one would be
// worse than saying only what is true.
export const ADDRESS = {
	'@type': 'PostalAddress',
	addressLocality: 'Abuja',
	addressRegion: 'FCT',
	addressCountry: 'NG'
} as const;

// one Organization node for every page, so an agent resolving apexlinks anywhere gets the
// same @id, the same contact and the same address.
export const ORGANIZATION = {
	'@context': 'https://schema.org',
	'@type': 'Organization',
	'@id': `${ORIGIN}/#org`,
	name: SITE,
	alternateName: 'apex links',
	url: `${ORIGIN}/`,
	logo: {
		'@type': 'ImageObject',
		url: `${ORIGIN}/icons/icon-512.png`,
		width: 512,
		height: 512
	},
	description: DESC,
	email: CONTACT_EMAIL,
	contactPoint: [
		{
			'@type': 'ContactPoint',
			contactType: 'customer support',
			email: CONTACT_EMAIL,
			url: `${ORIGIN}/contact`,
			availableLanguage: ['en']
		}
	],
	address: ADDRESS,
	areaServed: 'Worldwide',
	// real public profiles only: the source repository and the Wikidata item
	sameAs: [
		'https://github.com/angelwingscomms/apexlinks',
		'https://www.wikidata.org/wiki/Q142367364'
	]
};

// the site node: one name, one search entry point. Pages reference it by @id.
export const WEBSITE = {
	'@context': 'https://schema.org',
	'@type': 'WebSite',
	'@id': `${ORIGIN}/#site`,
	name: SITE,
	alternateName: 'apex links',
	url: `${ORIGIN}/`,
	description: DESC,
	publisher: { '@id': `${ORIGIN}/#org` },
	potentialAction: {
		'@type': 'SearchAction',
		target: { '@type': 'EntryPoint', urlTemplate: `${ORIGIN}/?q={search_term_string}` },
		'query-input': 'required name=search_term_string'
	}
};

export const breadcrumbs = (trail: [string, string][]) => ({
	'@context': 'https://schema.org',
	'@type': 'BreadcrumbList',
	itemListElement: trail.map(([name, path], i) => ({
		'@type': 'ListItem',
		position: i + 1,
		name,
		item: ORIGIN + path
	}))
});

// signed-in or one-person pages. they are crawlable so a stale index entry can be dropped, but
// every response carries noindex.
const PRIVATE =
	/^\/[@~]|^\/(app|me|chats?|groups|lock|login|logout|offline|share|scheduled|ua|admin|d|i|user|google)(\/|$)/;
export const is_private = (path: string) => PRIVATE.test(path);

// the old app lived under /~/ and google still holds a few of those urls
export const MOVED: Record<string, string> = {
	'/~/find': '/services',
	'/find': '/services',
	'/chatbot': '/',
	'/~/posts': '/',
	'/~/zones': '/rooms',
	'/~/chats': '/chats',
	'/~/items': '/products',
	'/~/items/create': '/products',
	// removed pages
	'/board': '/',
	'/whatsapp': '/rooms',
	'/blog/someone-to-talk-to-online': '/blog',
	'/blog/meet-people-by-what-they-are-into': '/blog',
	'/blog/how-to-make-friends-online-as-an-adult': '/blog',
	'/blog/find-people-with-the-same-interests': '/blog'
};

// search results cut titles and descriptions at fixed lengths, so keep them inside the
// limit on purpose: whole words, an ellipsis, never a half word.
export function clip(s: string, max: number): string {
	const t = s.replace(/\s+/g, ' ').trim();
	if (t.length <= max) return t;
	const cut = t.slice(0, max - 1);
	const at = cut.lastIndexOf(' ');
	return (at > max * 0.5 ? cut.slice(0, at) : cut).trimEnd() + '…';
}

export const ld = (o: unknown) =>
	`<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;


