// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';

const { hooks } = vi.hoisted(() => ({ hooks: { onlearn: (_a: string) => {} } }));
vi.mock('$lib/live', () => ({
	LiveSession: class {
		constructor(h: { onlearn: (a: string) => void }) {
			hooks.onlearn = h.onlearn;
		}
		async start() {}
		stop() {}
		mute() {}
	}
}));

import Page from '../+page.svelte';

describe('/chatbot', () => {
	it('shows the description and updates it when apexlinks learns something', async () => {
		render(Page, { props: { data: { about: 'i like boats', user: { id: 'u1', username: 'u1' } } as never } });
		expect(screen.getByLabelText('your description')).toHaveValue('i like boats');
		await fireEvent.click(screen.getByRole('button', { name: /talk/ }));
		hooks.onlearn('i like boats and rain');
		await vi.waitFor(() =>
			expect(screen.getByLabelText('your description')).toHaveValue('i like boats and rain')
		);
		expect(screen.getByText('apexlinks just added to this')).toBeInTheDocument();
	});
});
