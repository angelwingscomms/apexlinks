import { posts } from '$lib/blog';
import { ORIGIN, SITE, DESC } from '$lib/seo';

const esc = (s: string) =>
	s
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');

// the same posts the blog page renders, as a feed readers and agents can poll
export const GET = () => {
	const newest = posts[0]?.published;
	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(SITE)} blog</title>
<link>${ORIGIN}/blog</link>
<description>${esc(DESC)}</description>
<language>en</language>
${newest ? `<lastBuildDate>${new Date(newest).toUTCString()}</lastBuildDate>` : ''}
<atom:link href="${ORIGIN}/blog/rss.xml" rel="self" type="application/rss+xml"/>
${posts
	.map(
		(p) => `<item>
<title>${esc(p.title)}</title>
<link>${ORIGIN}/blog/${p.slug}</link>
<guid isPermaLink="true">${ORIGIN}/blog/${p.slug}</guid>
<pubDate>${new Date(p.published).toUTCString()}</pubDate>
<description>${esc(p.description)}</description>
</item>`
	)
	.join('\n')}
</channel>
</rss>`;
	return new Response(xml, {
		headers: {
			'content-type': 'application/rss+xml; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
};
