// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import Page from '../+page.svelte';

const empty = { people: [], listings: [] };

describe('/ (discover)', () => {
	it('tells a new visitor what it is for, and lets them search', () => {
		render(Page, {
			props: {
				data: { o: 'https://x', q: '', found: empty, here: null, user: null } as never,
				form: null
			}
		});
		expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
			'everything you sell, in one link.'
		);
		expect(screen.getByRole('link', { name: 'make my shop' })).toHaveAttribute('href', '/new');
		expect(
			screen.getByRole('searchbox', { name: 'what are you looking for?' })
		).toBeInTheDocument();
	});

	it('shows the shelves a search found', () => {
		const found = {
			...empty,
			people: [{ id: 'p1', n: 'ada', a: 'plays chess every night', s: 0.62 }]
		};
		render(Page, {
			props: {
				data: { o: 'https://x', q: 'chess', found, here: null, user: null } as never,
				form: null
			}
		});
		expect(screen.getByRole('link', { name: 'ada' })).toHaveAttribute('href', '/@ada');
		expect(screen.getByText('62% match')).toBeInTheDocument();
		expect(screen.getByText('1 person for “chess”')).toBeInTheDocument();
	});

	it('turns a search that found nothing into a tell-me-when', () => {
		render(Page, {
			props: {
				data: { o: 'https://x', q: 'falconry', found: empty, here: null, user: null } as never,
				form: null
			}
		});
		expect(screen.getByText('nobody nearby has listed “falconry” yet.')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: /tell me|let me know|message me/ })).toBeInTheDocument();
	});
});
