import { describe, it, expect } from 'vitest';
import { load } from '../+layout.server';

function event(pathname: string, user: unknown = null) {
	return {
		locals: { user },
		url: new URL(`https://x${pathname}`),
		untrack: <T>(fn: () => T) => fn()
	} as unknown as Parameters<
		typeof load
	>[0];
}

describe('root layout redirect', () => {
	it('leaves a logged-in user on / — the homepage is the chatbot, not a redirect', async () => {
		expect(await load(event('/', { id: 'u1' }))).toEqual({ user: { id: 'u1' } });
	});
	it('does not redirect a logged-out user from /', async () => {
		const result = await load(event('/'));
		expect(result).toEqual({ user: null });
	});
	it('sends a logged-in user away from /login to home', async () => {
		await expect(load(event('/login', { id: 'u1' }))).rejects.toMatchObject({
			status: 302,
			location: '/'
		});
	});
	it('sends a logged-out user to /login, remembering where they were going', async () => {
		await expect(load(event('/chats'))).rejects.toMatchObject({
			status: 302,
			location: '/login?next=%2Fchats'
		});
	});
	it('lets a logged-out visitor browse rooms, read one, and look at a profile', async () => {
		for (const path of ['/rooms', '/~abc123', '/@ada', '/products', '/services']) {
			expect(await load(event(path))).toEqual({ user: null });
		}
	});
	it('lets a logged-out visitor through the old room shims, which only redirect', async () => {
		expect(await load(event('/rooms/abc123'))).toEqual({ user: null });
		expect(await load(event('/groups/abc123'))).toEqual({ user: null });
	});
});
