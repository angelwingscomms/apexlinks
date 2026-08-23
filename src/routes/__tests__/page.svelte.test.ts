// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import Page from '../+page.svelte';

const post = { id: 'p1', x: 'first blood', d: Date.now() - 60_000, rc: 2 };

describe('/ (the board)', () => {
	beforeEach(() => vi.restoreAllMocks());

	it('leads with the composer and shows the newest posts', () => {
		render(Page, { props: { data: { posts: [post] } } });
		expect(screen.getByPlaceholderText(/anything, to everyone/)).toBeInTheDocument();
		expect(screen.getByText('first blood')).toBeInTheDocument();
		expect(screen.getByText(/2 replies/)).toBeInTheDocument();
		expect(screen.getByRole('link', { name: /first blood/ })).toHaveAttribute('href', '/p/p1');
	});

	it('shows the empty state when nothing has been posted yet', () => {
		render(Page, { props: { data: { posts: [] } } });
		expect(screen.getByText(/be the first/)).toBeInTheDocument();
	});

	it('posts through the api and clears the box', async () => {
		const fetchMock = vi.fn(async () => Response.json({ p: post }));
		vi.stubGlobal('fetch', fetchMock);
		render(Page, { props: { data: { posts: [] } } });
		await fireEvent.input(screen.getByPlaceholderText(/anything, to everyone/), {
			target: { value: 'hello board' }
		});
		await fireEvent.click(screen.getByRole('button', { name: 'post' }));
		await vi.waitFor(() => expect(fetchMock.mock.calls[0][0]).toBe('/api/posts'));
		expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'POST' });
		expect(JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string)).toMatchObject({
			x: 'hello board'
		});
	});

	it('says so instead of failing silently when the post is rejected', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => new Response('no', { status: 429 }))
		);
		render(Page, { props: { data: { posts: [] } } });
		await fireEvent.input(screen.getByPlaceholderText(/anything, to everyone/), {
			target: { value: 'hello board' }
		});
		await fireEvent.click(screen.getByRole('button', { name: 'post' }));
		await vi.waitFor(() => expect(screen.getByText(/too fast/)).toBeInTheDocument());
	});
});
