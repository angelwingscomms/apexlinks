import { DESC, ORIGIN, SITE, TAGLINE } from './seo';

// the homepage as markdown, in one place: /index.md serves it, and so does / when a client
// asks for text/markdown, so the two can never drift apart.
export const home_markdown = () => `# ${SITE}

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
