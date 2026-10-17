// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import Page from '../../talk/+page.svelte';

describe('/talk', () => {
	it('is the talk screen', () => {
		render(Page, { props: { data: { user: null } } });
		expect(screen.getByRole('button', { name: /start talking/ })).toBeInTheDocument();
	});
});
