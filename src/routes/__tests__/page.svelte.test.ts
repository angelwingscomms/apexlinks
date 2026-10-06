// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import Page from '../+page.svelte';

describe('/ (landing)', () => {
	it('opens with the one thing to do, then a way in that needs no account', () => {
		render(Page, { props: { data: { o: 'https://x', g: false } } });
		const talk = screen.getAllByRole('link', { name: /start talking/ });
		expect(talk[0]).toHaveAttribute('href', '/talk');
		expect(screen.getByRole('link', { name: 'browse rooms' })).toHaveAttribute('href', '/rooms');
	});

	it('links every part of the site', () => {
		render(Page, { props: { data: { o: 'https://x', g: false } } });
		const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
		for (const h of ['/talk', '/rooms', '/find', '/board', '/chats', '/me', '/chatbot']) {
			expect(hrefs).toContain(h);
		}
	});

	it('only offers the guides when the build shipped some', () => {
		const { unmount } = render(Page, { props: { data: { o: 'https://x', g: false } } });
		expect(screen.queryByRole('link', { name: /read the guides/ })).toBeNull();
		unmount();
		render(Page, { props: { data: { o: 'https://x', g: true } } });
		expect(screen.getByRole('link', { name: /read the guides/ })).toHaveAttribute('href', '/blog');
	});

	it('never calls the people on the other end strangers, or the match random', () => {
		const { container } = render(Page, { props: { data: { o: 'https://x', g: true } } });
		expect(container.textContent).not.toMatch(/stranger|random/i);
	});
});
