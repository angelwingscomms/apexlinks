// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import Page from '../+page.svelte';

const empty = { people: [], rooms: [], posts: [], listings: [] };

describe('/ (discover)', () => {
	it('asks what you need and points to listing', () => {
		render(Page, { props: { data: { o: 'https://x', q: '', found: empty, user: null } as never } });
		expect(screen.getByRole('searchbox', { name: 'what do you need?' })).toBeInTheDocument();
		expect(screen.getByRole('link', { name: 'list a product' })).toHaveAttribute('href', '/products');
		expect(screen.getByRole('link', { name: /ai writes my card/ })).toHaveAttribute(
			'href',
			'/chatbot'
		);
	});

	it('shows the shelves a search found', () => {
		const found = {
			...empty,
			people: [{ id: 'p1', n: 'ada', a: 'plays chess every night', s: 0.62 }],
			rooms: [{ id: 'chess', name: 'chess club', description: 'blitz and openings', m: 3 }]
		};
		render(Page, { props: { data: { o: 'https://x', q: 'chess', found, user: null } as never } });
		expect(screen.getByRole('link', { name: 'ada' })).toHaveAttribute('href', '/@ada');
		expect(screen.getByText('62% match')).toBeInTheDocument();
		expect(screen.getByRole('link', { name: /chess club/ })).toHaveAttribute('href', '/~chess');
		expect(screen.getByText('1 person · 1 room for “chess”')).toBeInTheDocument();
	});

	it('invites the first person when nothing matches', () => {
		render(Page, { props: { data: { o: 'https://x', q: 'falconry', found: empty, user: null } as never } });
		expect(screen.getByRole('heading', { name: 'be the first for “falconry”.' })).toBeInTheDocument();
	});
});
