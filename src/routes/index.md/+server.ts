import { ORIGIN, SITE, TAGLINE, DESC } from '$lib/seo';

// the homepage as one canonical markdown URL: /index.md. Same words as the Accept:
// text/markdown variant of /, so an agent has a stable address to cite.
const body = `# ${SITE}

${TAGLINE}. ${DESC}

- [search](${ORIGIN}/): products, services and people in one search
- [products](${ORIGIN}/products): things people make and sell
- [services](${ORIGIN}/services): help people offer
- [people](${ORIGIN}/find): find people by what they are into
- [rooms](${ORIGIN}/rooms): group chats by topic
- [list something](${ORIGIN}/new): free, needs an account
- [pricing](${ORIGIN}/pricing): free to use; credits for the AI features
- [docs](${ORIGIN}/docs): the public API
- [agent guide](${ORIGIN}/llms.txt), [auth](${ORIGIN}/auth.md)
- [about](${ORIGIN}/about), [contact](${ORIGIN}/contact), [privacy](${ORIGIN}/privacy), [terms](${ORIGIN}/terms)
`;

export const GET = () =>
	new Response(body, {
		headers: {
			'content-type': 'text/markdown; charset=utf-8',
			'cache-control': 'public, max-age=3600',
			'access-control-allow-origin': '*'
		}
	});
