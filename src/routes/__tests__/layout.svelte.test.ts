import { describe, it, expect, vi, beforeEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { writable, type Writable } from 'svelte/store';
import { page } from '$app/stores';
import type { Snippet } from 'svelte';

vi.mock('$app/stores', () => ({
	page: writable({ url: new URL('https://x/'), data: {} })
}));
vi.mock('$app/navigation', () => ({ afterNavigate: vi.fn() }));

const { devEnv, registerMock } = vi.hoisted(() => ({
	devEnv: { value: true },
	registerMock: vi.fn()
}));

vi.mock('$app/environment', () => ({
	get dev() {
		return devEnv.value;
	}
}));

import Layout from '../+layout.svelte';

const fakeUser = { id: 'me', username: 'me' };

beforeEach(() => {
	vi.clearAllMocks();
	devEnv.value = true;
	Object.defineProperty(navigator, 'serviceWorker', {
		value: { register: registerMock },
		writable: true,
		configurable: true
	});
	registerMock.mockResolvedValue(undefined);
});

describe('service worker registration', () => {
	it('registers as a module in dev', () => {
		devEnv.value = true;
		render(Layout, { props: { data: { user: fakeUser }, children: (() => '') as never } });
		expect(registerMock).toHaveBeenCalledWith('/service-worker.js', { type: 'module' });
	});

	it('registers as classic in production', () => {
		devEnv.value = false;
		render(Layout, { props: { data: { user: fakeUser }, children: (() => '') as never } });
		expect(registerMock).toHaveBeenCalledWith('/service-worker.js', { type: 'classic' });
	});
});

const at = (path: string, data: object = {}) =>
	(page as unknown as Writable<object>).set({ url: new URL(`https://x${path}`), data });
const show = (data: object) =>
	render(Layout, { props: { data, children: (() => '') as unknown as Snippet } });
const names = (nav: string) => {
	const el = screen.queryByRole('navigation', { name: nav });
	return el && [...el.querySelectorAll('a')].map((l) => l.textContent?.trim());
};

describe('shell', () => {
	beforeEach(() => at('/'));

	it('has four tabs, with or without an account', () => {
		show({ user: fakeUser });
		expect(names('tabs')).toEqual(['find', 'list', 'chats', 'me']);
		cleanup();
		show({ user: null });
		expect(names('tabs')).toEqual(['find', 'list', 'chats', 'me']);
	});

	it('names the four places on each of them, and lights the one that is open', () => {
		at('/products');
		show({ user: fakeUser });
		expect(names('places')).toEqual(['all', 'products', 'services', 'rooms']);
		expect(
			screen.getByRole('navigation', { name: 'places' }).querySelector('[aria-current]')
		).toHaveTextContent('products');
	});

	it('gives a page without a tab a way back and nothing else', () => {
		at('/products/x');
		show({ user: fakeUser });
		expect(names('tabs')).toBeNull();
		expect(screen.getByRole('link', { name: 'back' })).toHaveAttribute('href', '/products');
	});

	it('leaves a conversation the whole screen', () => {
		at('/chat/abc');
		show({ user: fakeUser });
		expect(names('tabs')).toBeNull();
		expect(screen.queryByRole('link', { name: 'back' })).toBeNull();
	});

	it('shows nothing at all on the lock screen', () => {
		show({ user: null, pin_on: true });
		expect(screen.queryAllByRole('link')).toEqual([]);
	});
});

describe('device-account upgrade banner', () => {
	it('shows the banner with a link-account anchor for a device-only user', () => {
		at('/chats');
		render(Layout, {
			props: {
				data: { user: { ...fakeUser, is_device: true } },
				children: (() => '') as unknown as Snippet
			}
		});
		expect(screen.getByText(/live only on this device/)).toBeInTheDocument();
		const link = screen.getByRole('link', { name: 'link account' });
		expect(link).toHaveAttribute('href', '/me#link-account');
	});

	it('hides the banner for a fully linked user', () => {
		render(Layout, {
			props: { data: { user: fakeUser }, children: (() => '') as unknown as Snippet }
		});
		expect(screen.queryByText(/live only on this device/)).toBeNull();
	});

	it('hides the banner when signed out', () => {
		render(Layout, {
			props: { data: { user: null }, children: (() => '') as unknown as Snippet }
		});
		expect(screen.queryByText(/live only on this device/)).toBeNull();
	});
});
