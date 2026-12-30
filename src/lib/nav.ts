import { MessageCircle, Plus, Search, UserRound } from '@lucide/svelte';
import type { Component } from 'svelte';

// The same shell as the android app: four tabs, and the places the first one holds. Everything
// else (feedback, blog, terms, sign out) sits at the foot of /me, or of the page when signed out.
export const PLACES: [href: string, name: string][] = [
	['/', 'all'],
	['/products', 'products'],
	['/services', 'services'],
	['/rooms', 'rooms']
];

export const TABS: { href: string; name: string; icon: Component }[] = [
	{ href: '/', name: 'find', icon: Search },
	{ href: '/new', name: 'list', icon: Plus },
	{ href: '/chats', name: 'chats', icon: MessageCircle },
	{ href: '/me', name: 'me', icon: UserRound }
];

export const MORE: [href: string, name: string][] = [
	['/about', 'about'],
	['/pricing', 'pricing'],
	['/blog', 'blog'],
	['/terms', 'terms'],
	['/privacy', 'privacy']
];

/** which of PLACES a path is, if any */
export const place_of = (path: string) => PLACES.find(([href]) => href === path)?.[0];

/** the page above one that has no tab of its own */
export const up = (path: string): string =>
	/^\/(products|services|blog)(?=\/)/.exec(path)?.[0] ?? '/';
