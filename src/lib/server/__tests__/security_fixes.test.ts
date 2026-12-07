import { describe, it, expect, vi, beforeEach } from 'vitest';

const {
	getUserMock,
	saveUserMock,
	patchUserMock,
	findUserByEmailMock,
	findUserByGoogleSubMock,
	verifyPwMock,
	encodeSessionMock,
	setSessionMock,
	signInMock,
	guardMock,
	guardAllMock,
	searchedMock,
	paystackInitMock
} = vi.hoisted(() => ({
	getUserMock: vi.fn(),
	saveUserMock: vi.fn(),
	patchUserMock: vi.fn(),
	findUserByEmailMock: vi.fn(),
	findUserByGoogleSubMock: vi.fn(),
	verifyPwMock: vi.fn(),
	encodeSessionMock: vi.fn(),
	setSessionMock: vi.fn(),
	signInMock: vi.fn(),
	guardMock: vi.fn(),
	guardAllMock: vi.fn(),
	searchedMock: vi.fn(),
	paystackInitMock: vi.fn()
}));

vi.mock('$env/dynamic/private', () => ({
	env: { SECRET: 'test-secret', DEV_SECRET: 'test-secret' }
}));

vi.mock('$lib/server/user', async (orig) => {
	const actual = await orig<typeof import('$lib/server/user')>();
	return {
		...actual,
		get_user: getUserMock,
		save_user: saveUserMock,
		patch_user: patchUserMock,
		find_user_by_email: findUserByEmailMock,
		find_user_by_google_sub: findUserByGoogleSubMock
	};
});

vi.mock('$lib/server/pw', async (orig) => {
	const actual = await orig<typeof import('$lib/server/pw')>();
	return {
		...actual,
		verify_pw: verifyPwMock
	};
});

vi.mock('$lib/server/session', () => ({
	encode_session: encodeSessionMock,
	set_session: setSessionMock
}));

vi.mock('$lib/server/signin', () => ({
	sign_in: signInMock
}));

vi.mock('$lib/server/rl', () => ({
	guard: guardMock,
	guard_all: guardAllMock
}));

vi.mock('$lib/server/searched', () => ({
	norm: (s: string) => s.trim(),
	searched: searchedMock
}));

vi.mock('$lib/server/paystack', async (orig) => {
	const actual = await orig<typeof import('$lib/server/paystack')>();
	return {
		...actual,
		paystack_init: paystackInitMock
	};
});

vi.mock('arctic', () => ({
	Google: class {
		async validateAuthorizationCode() {
			return { accessToken: () => 'tok' };
		}
	},
	generateState: () => 'st',
	generateCodeVerifier: () => 'ver'
}));

import { POST as logoutPOST } from '../../../routes/logout/+server';
import { POST as logoutAllPOST } from '../../../routes/api/logout-all/+server';
import { ensure_device_session } from '../device';
import { assert_session_current } from '../hub_client';
import { POST as loginPOST } from '../../../routes/api/auth/login/+server';
import { GET as googleGET } from '../../../routes/google/+server';
import { POST as mcpPOST } from '../../../routes/mcp/+server';
import { GET as askGET } from '../../../routes/ask/+server';
import { GET as discoverGET } from '../../../routes/api/discover/+server';
import { POST as profilePOST } from '../../../routes/api/profile/+server';
import { POST as purchasePOST } from '../../../routes/api/credits/purchase/+server';
import { GET as mediaGET } from '../../../routes/media/[...key]/+server';
import { sniff_image_mime, put_image, sign_key } from '../media';
import { CONTACT_EMAIL } from '$lib/seo';

function mockWs(sv: number | 'fail' = 0): Fetcher {
	return {
		fetch: vi.fn(async () => {
			if (sv === 'fail') throw new Error('network down');
			return new Response(JSON.stringify({ sv }), { status: 200 });
		})
	} as unknown as Fetcher;
}

function mockCookies(initial: Record<string, string> = {}) {
	const store = new Map(Object.entries(initial));
	const deleted: Array<{ name: string; opts: unknown }> = [];
	return {
		get: (k: string) => store.get(k),
		set: (k: string, v: string) => store.set(k, v),
		delete: (name: string, opts?: unknown) => {
			store.delete(name);
			deleted.push({ name, opts });
		},
		deleted
	};
}

beforeEach(() => {
	vi.clearAllMocks();
	guardMock.mockResolvedValue(undefined);
	guardAllMock.mockResolvedValue(undefined);
	searchedMock.mockResolvedValue({ people: [], listings: [] });
});

describe('1. Logout & device-upgraded account protection', () => {
	it('logout deletes both session and device_id cookies', async () => {
		const cookies = mockCookies({ session: 's', device_id: 'd' });
		await expect(logoutPOST({ cookies } as never)).rejects.toMatchObject({ status: 302 });
		expect(cookies.deleted.map((d) => d.name)).toEqual(
			expect.arrayContaining(['session', 'device_id'])
		);
	});

	it('logout-all deletes both session and device_id cookies', async () => {
		const cookies = mockCookies({ session: 's', device_id: 'd' });
		const ws = mockWs(1);
		const res = await logoutAllPOST({
			locals: { user: { id: 'u1', username: 'alice' }, session_v: 1 },
			platform: { env: { X2_WS: ws } },
			cookies
		} as never);
		expect(res.status).toBe(200);
		expect(cookies.deleted.map((d) => d.name)).toEqual(
			expect.arrayContaining(['session', 'device_id'])
		);
	});

	it('ensure_device_session refuses to mint a session for an upgraded (non-device-only) account', async () => {
		getUserMock.mockResolvedValue({ u: 'alice', o: 'google', gl: 'sub-1' });
		const cookies = mockCookies();
		const locals = { user: null, device_id: 'dev-1', x2_ws: mockWs(0) } as unknown as App.Locals;
		const res = await ensure_device_session(
			{ SECRET: 'test-secret' },
			undefined,
			locals,
			cookies as never,
			() => '1.2.3.4'
		);
		expect(res).toBeNull();
		expect(encodeSessionMock).not.toHaveBeenCalled();
		expect(setSessionMock).not.toHaveBeenCalled();
	});
});

describe('2. Revoked sessions & fail-closed', () => {
	it('assert_session_current throws 503 when x2-ws is unreachable', async () => {
		await expect(
			assert_session_current({ SECRET: 'test-secret' }, mockWs('fail'), { id: 'u1' }, 0)
		).rejects.toMatchObject({ status: 503 });
	});

	it('assert_session_current throws 401 when session is revoked', async () => {
		await expect(
			assert_session_current({ SECRET: 'test-secret' }, mockWs(2), { id: 'u1' }, 1)
		).rejects.toMatchObject({ status: 401 });
	});
});

describe('3. Password lockout bypass', () => {
	it('checks lockout before PBKDF2 and does not call verify_pw when locked', async () => {
		findUserByEmailMock.mockResolvedValue({
			id: 'device-upgraded-id',
			u: 'alice',
			pw: 'salt.hash',
			pf: 5,
			pl: Date.now() + 60_000
		});
		const req = new Request('https://apexlinks.org/api/auth/login', {
			method: 'POST',
			body: JSON.stringify({ e: 'alice@example.com', p: 'wrong' })
		});
		await expect(
			loginPOST({
				request: req,
				cookies: mockCookies(),
				locals: { user: null, x2_ws: mockWs(0) },
				platform: undefined,
				getClientAddress: () => '1.2.3.4'
			} as never)
		).rejects.toMatchObject({ status: 429 });
		expect(verifyPwMock).not.toHaveBeenCalled();
	});

	it('updates lockout counters on rec.id (not uuid_from(email))', async () => {
		findUserByEmailMock.mockResolvedValue({
			id: 'device-upgraded-id',
			u: 'alice',
			pw: 'salt.hash',
			pf: 2,
			pl: 0
		});
		verifyPwMock.mockResolvedValue(false);
		const req = new Request('https://apexlinks.org/api/auth/login', {
			method: 'POST',
			body: JSON.stringify({ e: 'alice@example.com', p: 'wrong' })
		});
		await expect(
			loginPOST({
				request: req,
				cookies: mockCookies(),
				locals: { user: null, x2_ws: mockWs(0) },
				platform: undefined,
				getClientAddress: () => '1.2.3.4'
			} as never)
		).rejects.toMatchObject({ status: 401 });
		expect(patchUserMock).toHaveBeenCalledWith(
			expect.anything(),
			'device-upgraded-id',
			expect.objectContaining({ pf: 3 })
		);
	});
});

describe('4. Google OAuth duplicate account collision', () => {
	it('logs into existing Google account when device user signs in with already-linked Google sub', async () => {
		const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
			new Response(
				JSON.stringify({
					sub: 'g-sub-123',
					email: 'alice@example.com',
					email_verified: true,
					picture: 'https://example.com/p.png'
				}),
				{ status: 200 }
			)
		);
		findUserByGoogleSubMock.mockResolvedValue({ id: 'existing-google-uid', u: 'alice' });
		const cookies = mockCookies({ oauth_state: 'st', oauth_verifier: 'ver' });
		await expect(
			googleGET({
				url: new URL('https://apexlinks.org/google?code=abc&state=st'),
				cookies,
				locals: { user: { id: 'dev-uid', username: 'guest', is_device: true }, x2_ws: mockWs(0) }
			} as never)
		).rejects.toMatchObject({ status: 302 });
		expect(patchUserMock).not.toHaveBeenCalled();
		expect(signInMock).toHaveBeenCalledWith(
			expect.anything(),
			expect.anything(),
			cookies,
			'existing-google-uid',
			expect.objectContaining({ username: 'alice' })
		);
		fetchSpy.mockRestore();
	});
});

describe('6. Rate-limit bypasses, MCP batch cap, profile validation, and media hardening', () => {
	it('ask uses IP instead of device_id when unauthenticated', async () => {
		await askGET({
			request: new Request('https://apexlinks.org/ask?q=shoes'),
			url: new URL('https://apexlinks.org/ask?q=shoes'),
			locals: { user: null, device_id: 'fresh-device-uuid' },
			platform: undefined,
			getClientAddress: () => '203.0.113.5'
		} as never);
		expect(searchedMock).toHaveBeenCalledWith(undefined, 'https://apexlinks.org', 'shoes', '203.0.113.5');
	});

	it('discover uses IP instead of device_id when unauthenticated', async () => {
		await discoverGET({
			request: new Request('https://apexlinks.org/api/discover?q=shoes'),
			url: new URL('https://apexlinks.org/api/discover?q=shoes'),
			locals: { user: null, device_id: 'fresh-device-uuid' },
			platform: undefined,
			getClientAddress: () => '203.0.113.9'
		} as never);
		expect(searchedMock).toHaveBeenCalledWith(undefined, 'https://apexlinks.org', 'shoes', '203.0.113.9');
	});

	it('mcp rejects JSON-RPC batch > 10 with 400', async () => {
		const batch = Array.from({ length: 11 }, (_, i) => ({
			jsonrpc: '2.0',
			id: i + 1,
			method: 'ping'
		}));
		const res = await mcpPOST({
			request: new Request('https://apexlinks.org/mcp', {
				method: 'POST',
				body: JSON.stringify(batch)
			}),
			url: new URL('https://apexlinks.org/mcp'),
			locals: { user: null, device_id: 'dev' },
			platform: undefined,
			getClientAddress: () => '203.0.113.7'
		} as never);
		expect(res.status).toBe(400);
	});

	it('profile handles null body with 400 and rejects javascript: picture URLs', async () => {
		const baseEvent = {
			locals: { user: { id: 'u1', username: 'alice' }, session_v: 0, x2_ws: mockWs(0) },
			platform: undefined,
			cookies: mockCookies(),
			getClientAddress: () => '1.2.3.4'
		};

		await expect(
			profilePOST({
				...baseEvent,
				request: new Request('https://apexlinks.org/api/profile', {
					method: 'POST',
					body: 'not-json'
				})
			} as never)
		).rejects.toMatchObject({ status: 400 });

		await expect(
			profilePOST({
				...baseEvent,
				request: new Request('https://apexlinks.org/api/profile', {
					method: 'POST',
					body: JSON.stringify({ picture: 'javascript:alert(1)' })
				})
			} as never)
		).rejects.toMatchObject({ status: 400 });

		const okRes = await profilePOST({
			...baseEvent,
			request: new Request('https://apexlinks.org/api/profile', {
				method: 'POST',
				body: JSON.stringify({ picture: 'https://cdn.apexlinks.org/a.png' })
			})
		} as never);
		expect(okRes.status).toBe(200);
		expect(guardMock).toHaveBeenCalledWith(undefined, 'RL_POST', 'u1');
	});

	it('media sniffs magic bytes and rejects spoofed image/png', async () => {
		const fakePng = new Blob(['<html><script>alert(1)</script></html>'], { type: 'image/png' });
		const bucket = { put: vi.fn() } as unknown as MediaBucket;
		expect(await put_image(bucket, 'u1', fakePng, 'secret')).toBeNull();
		expect(bucket.put).not.toHaveBeenCalled();

		const realPngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
		expect(sniff_image_mime(realPngBytes)).toBe('image/png');
		const realPng = new Blob([realPngBytes], { type: 'application/octet-stream' });
		const saved = await put_image(bucket, 'u1', realPng, 'secret');
		expect(saved?.key).toMatch(/^u1\/.+\.png$/);
	});

	it('media GET sets Content-Disposition and X-Content-Type-Options: nosniff', async () => {
		const exp = Date.now() + 60_000;
		const key = 'u1/photo.png';
		const sig = await sign_key('test-secret', key, exp);
		const bucket = {
			get: vi.fn(async () => ({
				body: new Uint8Array([1, 2, 3]),
				httpEtag: '"etag"',
				writeHttpMetadata: (h: Headers) => h.set('content-type', 'image/png')
			}))
		};
		const res = await mediaGET({
			params: { key },
			url: new URL(`https://apexlinks.org/media/${key}?e=${exp}&s=${sig}`),
			locals: { user: null },
			platform: { env: { MEDIA: bucket } }
		} as never);
		expect(res.headers.get('x-content-type-options')).toBe('nosniff');
		expect(res.headers.get('content-disposition')).toBe('inline; filename="photo.png"');
	});
});

describe('7. Branding', () => {
	it('uses hi@apexlinks.org in seo.ts and @apexlinks.org in credits/purchase', async () => {
		expect(CONTACT_EMAIL).toBe('hi@apexlinks.org');
		paystackInitMock.mockResolvedValue({
			authorization_url: 'https://paystack.co/x',
			access_code: 'ac',
			reference: 'ref'
		});
		const res = await purchasePOST({
			request: new Request('https://apexlinks.org/api/credits/purchase', {
				method: 'POST',
				body: JSON.stringify({ amount_kobo: 10_000 })
			}),
			locals: { user: { id: 'u1', username: 'alice' }, session_v: 0, x2_ws: mockWs(0) }
		} as never);
		expect(res.status).toBe(200);
		expect(paystackInitMock).toHaveBeenCalledWith(
			expect.anything(),
			'u1@apexlinks.org',
			10_000,
			expect.any(String),
			'https://apexlinks.org/me',
			{ uid: 'u1' }
		);
	});
});
