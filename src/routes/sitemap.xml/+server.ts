import { env } from '$env/dynamic/private';
import { posts } from '$lib/blog';
import { ORIGIN } from '$lib/seo';
import { listings } from '$lib/server/listings';
import { listing_path } from '$lib/links';

const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

// google reads only loc and lastmod, so that is all this carries
export async function GET() {
	const all = await listings.list(env, { limit: 1000 }).catch(() => []);
	const prods = all.filter((l) => l.k === 'p');
	const servs = all.filter((l) => l.k === 's');
	const newest = (ls: { d: number }[]) => (ls.length ? day(Math.max(...ls.map((l) => l.d))) : '');
	const urls: [string, string][] = [
		['/', newest([...prods, ...servs])],
		['/products', newest(prods)],
		['/services', newest(servs)],
		['/find', ''],
		['/rooms', ''],
		['/chatbot', ''],
		['/about', ''],
		['/pricing', ''],
		['/docs', ''],
		['/blog', posts.map((p) => p.published).sort().at(-1) ?? ''],
		['/contact', ''],
		['/privacy', ''],
		['/terms', ''],
		...posts.map((p): [string, string] => [`/blog/${p.slug}`, p.published.slice(0, 10)]),
		...all.map((l): [string, string] => [listing_path(l), day(l.d)])
	];
	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([p, m]) => `<url><loc>${ORIGIN}${p}</loc>${m ? `<lastmod>${m}</lastmod>` : ''}</url>`).join('\n')}
</urlset>`;
	return new Response(xml, {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
}
