// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import DescriptionBox from '../DescriptionBox.svelte';

const DELAY = 2160;
let posts: Record<string, unknown>[];

beforeEach(() => {
	posts = [];
	globalThis.fetch = vi.fn((_url: string, init?: RequestInit) => {
		posts.push(JSON.parse(init!.body as string));
		return Promise.resolve({ ok: true });
	}) as unknown as typeof fetch;
	vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

const box = () => screen.getByLabelText('who');
const type = (value: string) => fireEvent.input(box(), { target: { value } });

function show(value = '') {
	render(DescriptionBox, { props: { value, id: 'd' } });
	const label = document.createElement('label');
	label.htmlFor = 'd';
	label.textContent = 'who';
	document.body.appendChild(label);
}

describe('DescriptionBox', () => {
	it('saves once, 2160 ms after the last keystroke, and not before', async () => {
		show();
		await type('i like');
		await vi.advanceTimersByTimeAsync(DELAY - 1);
		await type('i like boats');
		await vi.advanceTimersByTimeAsync(DELAY - 1);
		expect(posts).toHaveLength(0);
		await vi.advanceTimersByTimeAsync(2);
		expect(posts).toEqual([{ about: 'i like boats' }]);
		expect(screen.getByText('saved')).toBeTruthy();
	});

	it('saves at once when the box loses focus', async () => {
		show();
		await type('quiet but curious');
		await fireEvent.blur(box());
		await vi.advanceTimersByTimeAsync(0);
		expect(posts).toEqual([{ about: 'quiet but curious' }]);
	});

	it('does not save what the server already has', async () => {
		show('same');
		await fireEvent.blur(box());
		await vi.advanceTimersByTimeAsync(DELAY * 2);
		expect(posts).toHaveLength(0);
	});

	it('says so when a save fails', async () => {
		globalThis.fetch = vi.fn(() => Promise.resolve({ ok: false })) as unknown as typeof fetch;
		show();
		await type('x');
		await vi.advanceTimersByTimeAsync(DELAY);
		expect(screen.getByText('not saved — check your connection')).toBeTruthy();
	});
});
