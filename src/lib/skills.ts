// The Agent Skills this site publishes, as real SKILL.md files in skills/. The index at
// /.well-known/agent-skills/index.json lists them with a digest of the exact bytes served,
// so an agent can verify what it downloads.
import search from '../../skills/apexlinks-search/SKILL.md?raw';
import read_listing from '../../skills/read-a-listing/SKILL.md?raw';
import contact_seller from '../../skills/contact-a-seller/SKILL.md?raw';
import list_something from '../../skills/list-something/SKILL.md?raw';

export type Skill = { name: string; description: string; md: string };

export const SKILLS: Skill[] = [
	{
		name: 'apexlinks-search',
		description:
			'Find products, services and people on apexlinks by plain words, then hand the user a real page or contact. Use when someone needs a local service, something handmade to buy, or a person who shares their interests.',
		md: search
	},
	{
		name: 'read-a-listing',
		description:
			'Read one apexlinks listing page for its full description, price, place and owner handle, then summarize it or hand the user the link. Use when the user has an apexlinks URL or wants details about a product or service found on the site.',
		md: read_listing
	},
	{
		name: 'contact-a-seller',
		description:
			'Explain or prepare a message to the person behind an apexlinks listing, while leaving the actual send to the signed-in human. Use when the user wants to ask a seller a question, negotiate, or arrange a purchase.',
		md: contact_seller
	},
	{
		name: 'list-something',
		description:
			'Draft a product or service listing for apexlinks, ready for the human to review and submit. Use when the user wants to sell or offer something and needs help writing the title, description, price and place.',
		md: list_something
	}
];

/** sha256 of the artifact's raw bytes, as the discovery index expects it */
export async function digest(md: string): Promise<string> {
	const bytes = new TextEncoder().encode(md);
	const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
	return `sha256:${[...hash].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}
