import {
	Bot,
	BriefcaseBusiness,
	DoorOpen,
	House,
	MessageCircle,
	MessagesSquare,
	Newspaper,
	Package,
	Search,
	UserRound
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
	// match the current path exactly instead of by prefix (a prefix match would light up
	// '/' on every page)
	exact?: true;
};

export const NAV: NavItem[] = [
	{
		href: '/',
		label: 'home',
		icon: House,
		line: 'type what you need and see the products, services, people and rooms that match.',
		group: 'talk',
		exact: true,
		keys: ['search', 'discover', 'start', 'interests']
	},
	{
		href: '/chatbot',
		label: 'ai',
		icon: Bot,
		line: 'talk to the ai. it gets to know you and writes who you are, so it can find your people.',
		group: 'you',
		keys: ['voice', 'companion', 'gemini', 'grok', 'chatbot', 'card']
	},
	{
		href: '/rooms',
		label: 'rooms',
		icon: DoorOpen,
		line: 'conversations built around one thing. read any of them without an account.',
		group: 'talk',
		keys: ['group', 'topic', 'community']
	},
	{
		href: '/find',
		label: 'find',
		icon: Search,
		line: 'search people by what they are into — interests, age, place.',
		group: 'talk',
		keys: ['people', 'search', 'discover', 'interests'],
		exact: true
	},
	{
		href: '/board',
		label: 'board',
		icon: MessagesSquare,
		line: 'say it to everyone, your name on it. replies nest as deep as the talk goes.',
		group: 'talk',
		keys: ['post', 'feed', 'public', 'replies']
	},
	{
		href: '/chats',
		label: 'chats',
		icon: MessageCircle,
		line: 'threads with photos, stickers, view-once media and calls.',
		group: 'you',
		auth: true,
		keys: ['messages', 'dm', 'inbox', 'photos', 'calls']
	},
	{
		href: '/services',
		label: 'services',
		icon: BriefcaseBusiness,
		line: 'find someone who can help, offer what you do, and talk directly.',
		group: 'talk',
		keys: ['work', 'hire', 'freelance', 'offer', 'skills']
	},
	{
		href: '/products',
		label: 'products',
		icon: Package,
		line: 'find something made or sold by someone here. list what you make or sell.',
		group: 'talk',
		keys: ['product', 'shop', 'sell', 'buy', 'store', 'make']
	},
	{
		href: '/me',
		label: 'your card',
		short: 'me',
		icon: UserRound,
		line: 'what you are into and a few lines about you. the more it says, the better your matches.',
		group: 'you',
		auth: true,
		keys: ['profile', 'account', 'settings', 'pin', 'interests']
	},
	{
		href: '/blog',
		label: 'blog',
		icon: Newspaper,
		line: 'what we are building and why.',
		group: 'read',
		keys: ['writing', 'posts', 'news']
	}
];

// the handful that fit across the top on desktop and along the bottom on a phone; everything
// else lives one tap away in the sidebar
export const BAR = ['/', '/products', '/services', '/rooms', '/chats', '/me'];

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
