// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import Page from '../+page.svelte';

describe('/ (landing)', () => {
	it('is the talk screen, with the one button that starts a match', () => {
		render(Page, { props: { data: { o: 'https://x', g: false, about: '', gender: '' } } });
		expect(screen.getByRole('button', { name: /start talking/ })).toBeInTheDocument();
		expect(screen.getByText(/who get you/)).toBeInTheDocument();
	});

	it('leads on to the companion, posts, people and games', () => {
		render(Page, { props: { data: { o: 'https://x', g: false, about: '', gender: '' } } });
		const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
		for (const h of ['/chatbot', '/board', '/find', '/chats']) expect(hrefs).toContain(h);
	});

	it('only offers the guides when the build shipped some', () => {
		const { unmount } = render(Page, {
			props: { data: { o: 'https://x', g: false, about: '', gender: '' } }
		});
		expect(screen.queryByRole('link', { name: /read the guides/ })).toBeNull();
		unmount();
		render(Page, { props: { data: { o: 'https://x', g: true, about: '', gender: '' } } });
		expect(screen.getByRole('link', { name: /read the guides/ })).toHaveAttribute('href', '/blog');
	});

	it('never calls the people on the other end strangers, or the match random', () => {
		const { container } = render(Page, {
			props: { data: { o: 'https://x', g: true, about: '', gender: '' } }
		});
		expect(container.textContent).not.toMatch(/stranger|random/i);
	});
});
