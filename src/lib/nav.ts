import {
	Bot,
	BriefcaseBusiness,
	House,
	MessageCircle,
	Newspaper,
	Package,
	Plus,
	ShieldCheck,
	ScrollText,
	MessagesSquare,
	UserRound,
	UsersRound,
	Info,
	BadgeDollarSign
} from '@lucide/svelte';
import type { Component } from 'svelte';

// Every door in the app, in one place: the sidebar, the header bar, the phone bar and the
// landing page all read this list, so a new feature becomes reachable everywhere by adding
// one row here. `line` is the sentence shown under the label — it is also searched, which is
// what makes the sidebar findable by what a page does rather than by what it is called.
export type NavItem = {
	href: string;
	label: string;
	icon: Component;
	line: string;
	// label for the cramped top/bottom bar, when the full one is too long
	short?: string;
	group: 'talk' | 'you' | 'read';
	// needs an account; shown to signed-out visitors too, marked, since they are doors worth
	// knowing about — the route itself redirects to /login
	auth?: true;
	// words someone might search that are not in the label or the line
	keys?: string[];
	// the one action the site exists for; drawn as a button rather than a tab
	cta?: true;
	// match the current path exactly instead of by prefix (a prefix match would light up
	// '/' on every page)
	exact?: true;
};

export const NAV: NavItem[] = [
	{
		href: '/',
		label: 'home',
		icon: House,
		line: 'search for anything you need.',
		group: 'talk',
		exact: true,
		keys: ['search', 'discover', 'start', 'tags', 'interests']
	},
	{
		href: '/new',
		label: 'list',
		icon: Plus,
		line: 'sell or offer something, free.',
		group: 'you',
		cta: true,
		keys: ['sell', 'offer', 'add', 'post', 'listing', 'new']
	},
	{
		href: '/chatbot',
		label: 'ai',
		icon: Bot,
		line: 'talk, and it writes your profile.',
		group: 'you',
		keys: ['voice', 'companion', 'gemini', 'grok', 'chatbot', 'card']
	},
	{
		href: '/chats',
		label: 'chats',
		icon: MessageCircle,
		line: 'calls, stickers and view-once media.',
		group: 'you',
		auth: true,
		keys: ['messages', 'dm', 'inbox', 'photos', 'calls']
	},
	{
		href: '/services',
		label: 'services',
		icon: BriefcaseBusiness,
		line: 'hire someone for a job.',
		group: 'talk',
		keys: ['work', 'hire', 'freelance', 'offer', 'skills']
	},
	{
		href: '/products',
		label: 'products',
		icon: Package,
		line: 'buy what people make and sell.',
		group: 'talk',
		keys: ['product', 'shop', 'sell', 'buy', 'store', 'make']
	},
	{
		href: '/find',
		label: 'people',
		icon: UsersRound,
		line: 'find someone by what they are into.',
		group: 'talk',
		keys: ['find', 'friends', 'tags', 'interests']
	},
	{
		href: '/rooms',
		label: 'rooms',
		icon: MessagesSquare,
		line: 'group chats and calls by topic.',
		group: 'talk',
		keys: ['groups', 'communities', 'topics']
	},
	{
		href: '/me',
		label: 'your profile',
		short: 'me',
		icon: UserRound,
		line: 'your profile and settings.',
		group: 'you',
		auth: true,
		keys: ['profile', 'account', 'settings', 'pin', 'tags', 'interests']
	},
	{
		href: '/blog',
		label: 'blog',
		icon: Newspaper,
		line: 'short guides.',
		group: 'read',
		keys: ['writing', 'posts', 'news']
	},
	{
		href: '/about',
		label: 'about',
		icon: Info,
		line: 'who runs this, and where.',
		group: 'read',
		keys: ['about', 'company', 'contact', 'address', 'press', 'who']
	},
	{
		href: '/pricing',
		label: 'pricing',
		icon: BadgeDollarSign,
		line: 'free to use. what costs money, and how much.',
		group: 'read',
		keys: ['price', 'cost', 'credits', 'free', 'commission', 'pay']
	},
	{
		href: '/terms',
		label: 'terms',
		icon: ScrollText,
		line: 'what is allowed here.',
		group: 'read',
		keys: ['rules', 'legal', 'age']
	},
	{
		href: '/privacy',
		label: 'privacy',
		icon: ShieldCheck,
		line: 'what we keep, and deleting it.',
		group: 'read',
		keys: ['data', 'delete', 'legal']
	}
];

// the handful that fit across the top on desktop and along the bottom on a phone; everything
// else lives one tap away in the sidebar
export const BAR = ['/', '/new', '/chats', '/me'];

export const bar_items = (): NavItem[] =>
	BAR.map((h) => NAV.find((i) => i.href === h)).filter((i): i is NavItem => !!i);

export const is_active = (item: NavItem, path: string): boolean =>
	item.exact ? path === item.href : path.startsWith(item.href);

// lower is a better match; null means no match at all. Prefix hits beat contains hits so
// typing "ch" puts chats above "stickers" even though both contain it.
export function rank(item: NavItem, q: string): number | null {
	const n = q.trim().toLowerCase();
	if (!n) return 0;
	const label = item.label.toLowerCase();
	const keys = item.keys ?? [];
	if (label.startsWith(n)) return 0;
	if (keys.some((k) => k.startsWith(n))) return 1;
	if (label.includes(n)) return 2;
	if (keys.some((k) => k.includes(n))) return 3;
	if (item.line.toLowerCase().includes(n)) return 4;
	if (item.href.slice(1).startsWith(n)) return 5;
	return null;
}

// ties keep NAV order, which is the order someone new needs these in
export function search(q: string, items: NavItem[] = NAV): NavItem[] {
	return items
		.map((item, i) => ({ item, i, r: rank(item, q) }))
		.filter((x): x is { item: NavItem; i: number; r: number } => x.r !== null)
		.sort((a, b) => a.r - b.r || a.i - b.i)
		.map((x) => x.item);
}
