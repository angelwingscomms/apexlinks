import { describe, it, expect, vi, beforeEach } from 'vitest';

const { decodeSessionMock, loadStateMock, decodeDeviceMock, signDeviceMock } = vi.hoisted(() => ({
	decodeSessionMock: vi.fn(),
	loadStateMock: vi.fn(),
	decodeDeviceMock: vi.fn(),
	signDeviceMock: vi.fn()
}));

vi.mock('$env/dynamic/private', () => ({ env: { SECRET: 's' } }));
vi.mock('$app/environment', () => ({ dev: false, building: false }));
vi.mock('$lib/server/session', () => ({
	decode_session: decodeSessionMock,
	decode_device_id: decodeDeviceMock,
	sign_device_id: signDeviceMock
}));
vi.mock('$lib/server/session_state', () => ({ load_session_state: loadStateMock }));

import { handle } from '../hooks.server';

function event(platform?: unknown, session?: string) {
	const resolve = vi.fn(async () => new Response());
	return {
		event: {
			request: new Request('https://x/'),
			url: new URL('https://x/'),
			cookies: { get: vi.fn(() => session ?? null), set: vi.fn(), delete: vi.fn() },
			locals: {} as Record<string, unknown>,
			platform
		} as unknown as Parameters<typeof handle>[0]['event'],
		resolve
	};
}

beforeEach(() => {
	vi.clearAllMocks();
	decodeSessionMock.mockResolvedValue(null);
	loadStateMock.mockResolvedValue({ sv: 0, pv: 0 });
	decodeDeviceMock.mockResolvedValue('dev-1');
	signDeviceMock.mockResolvedValue('dev-1.sig');
});

describe('session signature check', () => {
	it('trusts the signed cookie without a hub read', async () => {
		decodeSessionMock.mockResolvedValue({ user: { id: 'u1', username: 'a' }, v: 1, pin: 0 });
		const { event: e, resolve } = event({ env: { X2_WS: {} } }, 'tok');
		await handle({ event: e, resolve });
		expect(e.locals.user).toEqual({ id: 'u1', username: 'a' });
		expect(loadStateMock).not.toHaveBeenCalled();
	});

	it('deletes the cookie when decode_session returns null (expired/tampered)', async () => {
		decodeSessionMock.mockResolvedValue(null);
		const { event: e, resolve } = event({ env: { X2_WS: {} } }, 'tok');
		await handle({ event: e, resolve });
		expect(e.locals.user).toBeNull();
		expect(e.cookies.delete).toHaveBeenCalledWith('session', { path: '/' });
	});

	it('leaves user null with no session cookie at all', async () => {
		const { event: e, resolve } = event({ env: { X2_WS: {} } });
		await handle({ event: e, resolve });
		expect(e.locals.user).toBeNull();
		expect(e.cookies.delete).not.toHaveBeenCalled();
	});

	it('verifies the signature when X2_WS is absent (prerender)', async () => {
		decodeSessionMock.mockResolvedValue({ user: { id: 'u1', username: 'a' }, v: 0 });
		const { event: e, resolve } = event(undefined, 'tok');
		await handle({ event: e, resolve });
		expect(e.locals.user).toEqual({ id: 'u1', username: 'a' });
	});
});

describe('geo context from platform.cf', () => {
	it('reads country, region, city and timezone off platform.cf', async () => {
		const { event: e, resolve } = event({
			cf: {
				country: 'NG',
				regionCode: 'LA',
				region: 'Lagos',
				city: 'Lagos',
				timezone: 'Africa/Lagos'
			}
		});
		await handle({ event: e, resolve });
		expect(e.locals.geo).toEqual({
			country: 'NG',
			region: 'LA',
			region_name: 'Lagos',
			city: 'Lagos',
			tz: 'Africa/Lagos'
		});
		expect(resolve).toHaveBeenCalled();
	});

	it('leaves geo null with no platform', async () => {
		const { event: e, resolve } = event(undefined);
		await handle({ event: e, resolve });
		expect(e.locals.geo).toBeNull();
	});

	it('survives a platform proxy that throws', async () => {
		const platform = {};
		Object.defineProperty(platform, 'cf', {
			get: () => {
				throw new Error('proxy');
			}
		});
		const { event: e, resolve } = event(platform);
		await handle({ event: e, resolve });
		expect(e.locals.geo).toBeNull();
		expect(resolve).toHaveBeenCalled();
	});

	it('drops placeholder values', async () => {
		const { event: e, resolve } = event({
			cf: { country: 'XX', city: '' }
		});
		await handle({ event: e, resolve });
		expect(e.locals.geo).toBeNull();
	});
});
