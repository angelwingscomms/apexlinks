import { ORIGIN } from '$lib/seo';

// A Schema Map: where an agent finds structured feeds of what this site holds. Ours is the blog
// RSS, which is schema.org-friendly item data. There is no standard robots.txt directive for it
// (an unknown one makes robots.txt invalid, which fails Lighthouse's SEO audit), so link it from
// llms.txt instead.
export const GET = () => {
	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:sf="http://schema.org/schemas/schemafeed/0.1">
<url><loc>${ORIGIN}/blog/rss.xml</loc><sf:contentType>structuredData/rss</sf:contentType></url>
</urlset>`;
	return new Response(xml, {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
};
