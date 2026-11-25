// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import Page from '../+page.svelte';

describe('/ (chatbot)', () => {
	it('shows the chatbot and a sign-in action to a signed-out visitor', () => {
		render(Page, { props: { data: { o: 'https://x', about: '', user: null } } });
		expect(screen.getByRole('heading', { name: 'talk to apexlinks' })).toBeInTheDocument();
		expect(screen.getByRole('link', { name: 'sign in to talk' })).toHaveAttribute(
			'href',
			'/login?next=%2F'
		);
		expect(screen.queryByLabelText('your description')).toBeNull();
		expect(screen.queryByRole('button', { name: /start talking/ })).toBeNull();
	});

	it('shows the existing voice chatbot and profile editor to a signed-in user', () => {
		render(Page, {
			props: {
				data: { o: 'https://x', about: 'i build websites', user: { id: 'me', username: 'ed' } }
			}
		});
		expect(screen.getByRole('button', { name: 'talk' })).toBeInTheDocument();
		expect(screen.getByLabelText('your description')).toHaveValue('i build websites');
	});
});
