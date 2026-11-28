// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import Page from '../+page.svelte';

const post = { id: 'p1', x: 'first blood', d: Date.now() - 60_000, rc: 2 };

describe('/board', () => {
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

	it('posts anonymously unless you choose to sign it', async () => {
		const fetchMock = vi.fn(async () => Response.json({ p: post }));
		vi.stubGlobal('fetch', fetchMock);
		render(Page, { props: { data: { posts: [], user: { username: 'ada' } } } });
		expect(screen.getByRole('button', { name: 'anonymous' })).toBeInTheDocument();
		await fireEvent.input(screen.getByPlaceholderText(/anything, to everyone/), {
			target: { value: 'hello' }
		});
		await fireEvent.click(screen.getByRole('button', { name: 'post' }));
		await vi.waitFor(() =>
			expect(JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string)).toEqual({
				x: 'hello',
				anon: true
			})
		);
		await fireEvent.click(screen.getByRole('button', { name: 'anonymous' }));
		expect(screen.getByRole('button', { name: 'post as @ada' })).toBeInTheDocument();
	});

	it('searches once the typing pauses and shows the results', async () => {
		vi.useFakeTimers();
		const fetchMock = vi.fn(async () =>
			Response.json({ posts: [{ id: 'p9', x: 'cannot sleep again', d: Date.now(), rc: 0, an: 1 }] })
		);
		vi.stubGlobal('fetch', fetchMock);
		render(Page, { props: { data: { posts: [post] } } });
		await fireEvent.input(screen.getByLabelText('search posts'), { target: { value: 'sleep' } });
		await vi.advanceTimersByTimeAsync(539);
		expect(fetchMock).not.toHaveBeenCalled();
		await vi.advanceTimersByTimeAsync(1);
		expect(fetchMock).toHaveBeenCalledWith('/api/posts/search?q=sleep');
		vi.useRealTimers();
		await vi.waitFor(() => expect(screen.getByText('cannot sleep again')).toBeInTheDocument());
		expect(screen.queryByText('first blood')).toBeNull();
	});

	it('posts like me without a description sends you to say who you are', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => new Response('{}', { status: 409 }))
		);
		render(Page, { props: { data: { posts: [post] } } });
		await fireEvent.click(screen.getByRole('button', { name: 'posts like me' }));
		await vi.waitFor(() =>
			expect(
				screen.getByRole('link', { name: /tell apexlinks who you are first/ })
			).toHaveAttribute('href', '/chatbot')
		);
	});
});
