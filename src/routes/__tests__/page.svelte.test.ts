// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import Page from '../+page.svelte';

const empty = { people: [], listings: [] };

describe('/ (discover)', () => {
	it('asks what you need and points to listing', () => {
		render(Page, {
			props: {
				data: { o: 'https://x', q: '', found: empty, here: null, user: null } as never,
				form: null
			}
		});
		expect(screen.getByRole('searchbox', { name: 'what do you need?' })).toBeInTheDocument();
		expect(screen.getByRole('link', { name: /list it free/ })).toHaveAttribute('href', '/new');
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
		expect(screen.getByText('no one near you offers “falconry” yet.')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: /tell me when someone does/ })).toBeInTheDocument();
	});
});
