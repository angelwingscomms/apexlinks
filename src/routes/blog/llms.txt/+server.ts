import { posts } from '$lib/blog';
import { ORIGIN } from '$lib/seo';

// the blog section on its own, for an agent asked to read or cite the guides
export const GET = () => {
	const body = `# apexlinks blog

> Short, practical guides on finding services and products, selling what you make, meeting people online and staying safe. Written for people; readable by agents.

- [all guides](${ORIGIN}/blog)
- [RSS](${ORIGIN}/blog/rss.xml)
- [the site](${ORIGIN}/) · [agent guide](${ORIGIN}/llms.txt)

## Posts

${posts.map((p) => `- [${p.title}](${ORIGIN}/blog/${p.slug}) (${p.published}): ${p.description}`).join('\n')}
`;
	return new Response(body, {
		headers: {
			'content-type': 'text/markdown; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
};
