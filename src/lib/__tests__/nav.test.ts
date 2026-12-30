import { describe, expect, it } from 'vitest';
import { PLACES, TABS, place_of, up } from '$lib/nav';

describe('nav', () => {
	it('has four tabs, find first', () => {
		expect(TABS.map((t) => t.name)).toEqual(['find', 'list', 'chats', 'me']);
	});

	it('knows a place from any other page', () => {
		for (const [href] of PLACES) expect(place_of(href)).toBe(href);
		expect(place_of('/chats')).toBeUndefined();
		expect(place_of('/products/x')).toBeUndefined();
	});

	it('sends a page without a tab to the one above it', () => {
		expect(up('/products/x')).toBe('/products');
		expect(up('/services/x')).toBe('/services');
		expect(up('/blog/x')).toBe('/blog');
		expect(up('/blog')).toBe('/');
		expect(up('/@sam')).toBe('/');
	});
});
