import { describe, it, expect, vi, beforeEach } from 'vitest';

const { loadMock, decodeMock } = vi.hoisted(() => ({
	loadMock: vi.fn(async () => ({ sv: 0, pv: 0 })),
	decodeMock: vi.fn(async () => ({ user: { id: 'u1', n: 'ed' }, v: 0, pin: 0 }))
}));

vi.mock('$lib/server/session_state', () => ({ load_session_state: loadMock }));
vi.mock('$lib/server/session', async () => {
	const actual = await vi.importActual<typeof import('$lib/server/session')>('$lib/server/session');
	return {
		...actual,
		decode_session: decodeMock,
		decode_device_id: vi.fn(async () => 'dev-1'),
		sign_device_id: vi.fn(async () => 'dev-1.sig')
	};
});
vi.mock('$app/environment', () => ({ dev: false, browser: false, building: false }));
vi.mock('$env/dynamic/private', () => ({ env: { SECRET: 'a-test-secret-at-least-32-bytes' } }));

import { handle } from '../hooks.server';

function evt(session?: string) {
	const jar = new Map<string, string>();
	if (session) jar.set('session', session);
	return {
		cookies: {
			get: (k: string) => jar.get(k),
			set: (k: string, v: string) => jar.set(k, v),
			delete: (k: string) => jar.delete(k)
		},
		platform: { env: { X2_WS: { fetch: vi.fn() } } },
		locals: {} as Record<string, unknown>,
		request: new Request('https://x2.local/find'),
		url: new URL('https://x2.local/find')
	} as never;
}

const resolve = vi.fn(async () => new Response('ok'));

describe('handle trusts the signed session cookie', () => {
	beforeEach(() => {
		loadMock.mockClear();
		decodeMock.mockClear();
		resolve.mockClear();
	});

	it('never loads hub state for a signed-in request', async () => {
		await handle({ event: evt('signed-cookie'), resolve } as never);
		expect(loadMock).not.toHaveBeenCalled();
	});

	it('never loads hub state for an anonymous request', async () => {
		await handle({ event: evt(), resolve } as never);
		expect(loadMock).not.toHaveBeenCalled();
	});

	it('still populates locals.user from the signature alone', async () => {
		const event = evt('signed-cookie');
		await handle({ event, resolve } as never);
		expect((event as unknown as { locals: { user: { id: string } | null } }).locals.user).toEqual({
			id: 'u1',
			n: 'ed'
		});
	});

	it('still clears the cookie when the signature does not verify', async () => {
		decodeMock.mockResolvedValueOnce(null as never);
		const event = evt('tampered');
		await handle({ event, resolve } as never);
		expect((event as unknown as { locals: { user: unknown } }).locals.user).toBeNull();
		expect(
			(event as unknown as { cookies: { get: (k: string) => string | undefined } }).cookies.get(
				'session'
			)
		).toBeUndefined();
	});

	it('verifies the session exactly once per request', async () => {
		await handle({ event: evt('signed-cookie'), resolve } as never);
		expect(decodeMock).toHaveBeenCalledTimes(1);
	});

	it('always resolves the request', async () => {
		await handle({ event: evt('signed-cookie'), resolve } as never);
		expect(resolve).toHaveBeenCalledTimes(1);
	});
});
