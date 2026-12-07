import { describe, expect, it } from 'vitest';
import { BAR, NAV, bar_items, is_active, rank, search } from '$lib/nav';

describe('nav registry', () => {
	it('has no duplicate hrefs and gives every door a line to search', () => {
		expect(new Set(NAV.map((i) => i.href)).size).toBe(NAV.length);
		for (const i of NAV) expect(i.line.length).toBeGreaterThan(0);
	});

	it('resolves every bar href against the registry', () => {
		expect(bar_items().map((i) => i.href)).toEqual(BAR);
	});
});

describe('is_active', () => {
	const chats = NAV.find((i) => i.href === '/chats')!;
	const home = NAV.find((i) => i.href === '/')!;

	it('matches a section by prefix so a child page keeps the parent lit', () => {
		expect(is_active(chats, '/chats')).toBe(true);
		expect(is_active(chats, '/chats/abc')).toBe(true);
		expect(is_active(chats, '/board')).toBe(false);
	});

	it('matches an exact item only on itself, or home would light up everywhere', () => {
		expect(is_active(home, '/')).toBe(true);
		expect(is_active(home, '/board')).toBe(false);
	});
});

describe('search', () => {
	it('is everything, in registry order, when the query is empty', () => {
		expect(search('')).toEqual(NAV);
	});

	it('puts a label prefix above a keyword or body hit', () => {
		expect(search('bl')[0].href).toBe('/blog');
		expect(search('cha')[0].href).toBe('/chats');
	});

	it('finds a page by what it does, not only by its name', () => {
		expect(search('direct messages').map((i) => i.href)).toContain('/chats');
		expect(search('hire').map((i) => i.href)).toContain('/services');
		expect(search('profile').map((i) => i.href)).toContain('/me');
	});

	it('returns nothing for a miss rather than the whole list', () => {
		expect(search('zzzz')).toEqual([]);
	});

	it('ranks prefix 0, keyword 1 and body text last', () => {
		const chats = NAV.find((i) => i.href === '/chats')!;
		expect(rank(chats, 'chat')).toBe(0);
		expect(rank(chats, 'inbox')).toBe(1);
		expect(rank(chats, 'direct')).toBe(4);
		expect(rank(chats, 'nope')).toBeNull();
	});
});
