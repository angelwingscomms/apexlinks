// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';

const { opened } = vi.hoisted(() => ({ opened: [] as boolean[] }));
vi.mock('$lib/call', async () => {
	const actual = await vi.importActual<typeof import('$lib/call')>('$lib/call');
	return {
		...actual,
		CallMesh: class {
			async open(video: boolean) {
				opened.push(video);
				return { getVideoTracks: () => (video ? [{}] : []) };
			}
			announce() {}
			handle() {}
			hangup() {}
			setMic() {}
			setVideo() {}
		}
	};
});
vi.mock('$lib/ws', () => ({ ws_on: () => () => {}, ws_send: vi.fn() }));
vi.mock('$app/navigation', () => ({ invalidateAll: vi.fn() }));

import Talk from '../Talk.svelte';

class FakeSocket {
	static all: FakeSocket[] = [];
	sent: Record<string, unknown>[] = [];
	onmessage: ((ev: { data: string }) => void) | null = null;
	onclose: unknown;
	onerror: unknown;
	constructor(public url: string) {
		FakeSocket.all.push(this);
	}
	send(raw: string) {
		this.sent.push(JSON.parse(raw));
	}
	close() {}
}

const user = { id: 'me', username: 'me' };

beforeEach(() => {
	// jsdom has no media playback; the call tiles call play() on mount
	HTMLMediaElement.prototype.play = () => Promise.resolve();
	FakeSocket.all = [];
	opened.length = 0;
	localStorage.clear();
	vi.stubGlobal('WebSocket', FakeSocket);
	vi.stubGlobal(
		'fetch',
		vi.fn(async (url: string) =>
			url === '/api/wstoken'
				? Response.json({ uid: 'me', match: 'ws://x/match', t: 'a', exp: 1 })
				: Response.json({})
		)
	);
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

const lobby = () => FakeSocket.all.find((s) => s.url.startsWith('ws://x/match'))!;

async function start() {
	await fireEvent.click(screen.getByRole('button', { name: /start talking/ }));
	await vi.waitFor(() => expect(lobby()).toBeTruthy());
}

describe('Talk', () => {
	it('leads with the one button that starts a match', () => {
		render(Talk, { props: { data: { user: null } } });
		expect(screen.getByRole('button', { name: /start talking/ })).toBeInTheDocument();
		expect(screen.getByText(/who get you/)).toBeInTheDocument();
	});

	it('mints a session and opens the lobby socket when you press start', async () => {
		render(Talk, { props: { data: { user } } });
		await start();
		expect(fetch).toHaveBeenCalledWith('/api/wstoken', { method: 'POST' });
		expect(screen.getByText(/finding someone/)).toBeInTheDocument();
	});

	it('says the matching service failed instead of hanging on the spinner', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => new Response('no', { status: 503 }))
		);
		render(Talk, { props: { data: { user } } });
		await fireEvent.click(screen.getByRole('button', { name: /start talking/ }));
		await vi.waitFor(() =>
			expect(screen.getByText(/could not reach the matching service/)).toBeInTheDocument()
		);
	});

	it('remembers the camera choice and calls with it', async () => {
		render(Talk, { props: { data: { user } } });
		await fireEvent.click(screen.getByRole('button', { name: 'camera on' }));
		expect(localStorage.getItem('talk-cam')).toBe('0');
		await start();
		lobby().onmessage!({ data: JSON.stringify({ type: 'matched', peer: 'you', conv: 'c' }) });
		await vi.waitFor(() => expect(opened).toEqual([false]));
	});

	it('moves on when a match has not connected in 15 seconds', async () => {
		render(Talk, { props: { data: { user } } });
		await start();
		vi.useFakeTimers();
		lobby().onmessage!({ data: JSON.stringify({ type: 'matched', peer: 'you', conv: 'c' }) });
		await vi.advanceTimersByTimeAsync(0);
		await vi.advanceTimersByTimeAsync(15_000);
		expect(lobby().sent).toContainEqual({ type: 'again', skip: 'you' });
	});

	it('sends who you want to meet to the lobby', async () => {
		render(Talk, { props: { data: { user, gender: 'm' } } });
		await fireEvent.click(screen.getByRole('button', { name: 'girls' }));
		await start();
		expect(lobby().url).toBe('ws://x/match?w=f');
		expect(localStorage.getItem('talk-want')).toBe('f');
	});

	it('asks your gender once, only when you filter and red does not know it', async () => {
		render(Talk, { props: { data: { user } } });
		await fireEvent.click(screen.getByRole('button', { name: /start talking/ }));
		expect(screen.queryByText('and you are?')).toBeNull();
	});

	it('asks before filtering when your gender is unknown, then starts', async () => {
		render(Talk, { props: { data: { user } } });
		await fireEvent.click(screen.getByRole('button', { name: 'guys' }));
		await fireEvent.click(screen.getByRole('button', { name: /start talking/ }));
		expect(screen.getByText('and you are?')).toBeInTheDocument();
		await fireEvent.click(screen.getByRole('button', { name: 'a girl' }));
		await vi.waitFor(() => expect(lobby().url).toBe('ws://x/match?w=m'));
		expect(fetch).toHaveBeenCalledWith('/api/profile', expect.objectContaining({ method: 'POST' }));
	});

	it('does not search when red could not save your gender', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async (url: string) =>
				url === '/api/profile'
					? new Response('no', { status: 500 })
					: Response.json({ uid: 'me', match: 'ws://x/match', t: 'a', exp: 1 })
			)
		);
		render(Talk, { props: { data: { user } } });
		await fireEvent.click(screen.getByRole('button', { name: 'guys' }));
		await fireEvent.click(screen.getByRole('button', { name: /start talking/ }));
		await fireEvent.click(screen.getByRole('button', { name: 'a girl' }));

		expect(await screen.findByText(/could not save that/)).toBeInTheDocument();
		expect(lobby()).toBeUndefined();
	});
});
