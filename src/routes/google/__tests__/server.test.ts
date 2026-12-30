import { describe, it, expect, vi, beforeEach } from 'vitest';

const {
	saveUserMock,
	getUserMock,
	patchUserMock,
	findUserByGoogleSubMock,
	uuidFromMock,
	attributeReferralMock,
	ensurePartnerCodeMock,
	signInMock,
	takeMock
} = vi.hoisted(() => ({
	saveUserMock: vi.fn(),
	getUserMock: vi.fn(),
	patchUserMock: vi.fn(),
	findUserByGoogleSubMock: vi.fn(),
	uuidFromMock: vi.fn(),
	attributeReferralMock: vi.fn(),
	ensurePartnerCodeMock: vi.fn(),
	signInMock: vi.fn(),
	takeMock: vi.fn()
}));

vi.mock('$env/dynamic/private', () => ({ env: { SECRET: 's' } }));
vi.mock('arctic', () => ({
	Google: class {
		validateAuthorizationCode() {
			return { accessToken: () => 'tok' };
		}
		createAuthorizationURL() {
			return new URL('https://accounts.google.com/auth');
		}
	},
	generateState: () => 'st',
	generateCodeVerifier: () => 'vc'
}));
vi.mock('$lib/server/qdrant', () => ({
	get_secret: vi.fn(async () => 'x'),
	uuid_from: uuidFromMock
}));
vi.mock('$lib/server/user', () => ({
	save_user: saveUserMock,
	get_user: getUserMock,
	patch_user: patchUserMock,
	find_user_by_google_sub: findUserByGoogleSubMock
}));
vi.mock('$lib/server/give', () => ({ take: takeMock }));
vi.mock('$lib/server/signin', () => ({ sign_in: signInMock }));
vi.mock('$lib/server/partner', () => ({
	attribute_referral: attributeReferralMock,
	ensure_partner_code: ensurePartnerCodeMock
}));

import { GET } from '../+server';

const gu = { sub: 'google-sub-9', picture: 'pic.png', email: 'ada@gmail.com' };

function callbackEvent(device: boolean) {
	const cookies = {
		get: vi.fn((k: string) =>
			k === 'oauth_state' ? 'st' : k === 'oauth_verifier' ? 'vc' : undefined
		),
		set: vi.fn(),
		delete: vi.fn()
	};
	return {
		url: new URL('https://x/google?code=abc&state=st'),
		cookies,
		locals: { user: device ? { id: 'dev-uid', username: 'ada', is_device: true } : null }
	} as unknown as Parameters<typeof GET>[0];
}

beforeEach(() => {
	vi.clearAllMocks();
	globalThis.fetch = vi.fn(
		async () =>
			new Response(JSON.stringify({ ...gu, email_verified: true }), {
				status: 200,
				headers: { 'content-type': 'application/json' }
			})
	) as unknown as typeof fetch;
	uuidFromMock.mockResolvedValue('derived-uid');
	getUserMock.mockResolvedValue(null);
	findUserByGoogleSubMock.mockResolvedValue(null);
	patchUserMock.mockResolvedValue({ s: 'u', u: 'ada', d: 1 });
	saveUserMock.mockResolvedValue('derived-uid');
	signInMock.mockResolvedValue(undefined);
	attributeReferralMock.mockResolvedValue({ ok: true });
	ensurePartnerCodeMock.mockResolvedValue('code');
});

describe('GET /google — linking a device account', () => {
	it('patches the device account in place, keeping its id, with no referral attribution', async () => {
		await expect(GET(callbackEvent(true))).rejects.toMatchObject({
			status: 302,
			location: '/'
		});
		expect(patchUserMock).toHaveBeenCalledWith(expect.anything(), 'dev-uid', {
			gl: 'google-sub-9',
			p: 'pic.png',
			m: 'ada@gmail.com',
			o: 'google'
		});
		expect(saveUserMock).not.toHaveBeenCalled();
		expect(attributeReferralMock).not.toHaveBeenCalled();
		expect(signInMock).toHaveBeenCalledWith(
			expect.anything(),
			undefined,
			expect.anything(),
			'dev-uid',
			{ username: 'ada', picture: 'pic.png', email: 'ada@gmail.com' }
		);
	});
});

describe('GET /google — fresh login/signup', () => {
	it('bounces a non-device logged-in user away from the start leg', async () => {
		const event = {
			url: new URL('https://x/google'),
			cookies: { get: vi.fn(), set: vi.fn(), delete: vi.fn() },
			locals: { user: { id: 'real', username: 'ada' } }
		} as unknown as Parameters<typeof GET>[0];
		await expect(GET(event)).rejects.toMatchObject({ status: 302, location: '/' });
	});

	it('logs a returning visitor into the account already linked to their sub, not a fresh derived id', async () => {
		findUserByGoogleSubMock.mockResolvedValue({
			id: 'linked-uid',
			s: 'u',
			u: 'ada',
			d: 1,
			g: 'device-xyz',
			gl: 'google-sub-9'
		});
		await expect(GET(callbackEvent(false))).rejects.toMatchObject({
			status: 302,
			location: '/'
		});
		expect(signInMock).toHaveBeenCalledWith(
			expect.anything(),
			undefined,
			expect.anything(),
			'linked-uid',
			expect.anything()
		);
		expect(saveUserMock).not.toHaveBeenCalled();
	});

	it('creates a fresh account at the derived id for a brand-new sub', async () => {
		await expect(GET(callbackEvent(false))).rejects.toMatchObject({
			status: 302,
			location: '/'
		});
		expect(saveUserMock).toHaveBeenCalledWith(
			expect.anything(),
			'google-sub-9',
			'pic.png',
			'ada@gmail.com',
			'google'
		);
		expect(ensurePartnerCodeMock).toHaveBeenCalled();
	});
});

describe('GET /google — taking a shop someone made for you', () => {
	const jar = (more: Record<string, string>) => ({
		get: vi.fn((k: string) => more[k]),
		set: vi.fn(),
		delete: vi.fn()
	});
	const run = (url: string, cookies: ReturnType<typeof jar>, user: unknown = null) =>
		GET({ url: new URL(url), cookies, locals: { user } } as unknown as Parameters<typeof GET>[0]);
	const back = { oauth_state: 'st', oauth_verifier: 'vc', oauth_give: 'tok' };

	it('remembers the link on the way out, even for someone signed in', async () => {
		const c = jar({});
		await expect(run('https://x/google?give=tok', c, { id: 'a' })).rejects.toMatchObject({
			status: 302,
			location: expect.stringContaining('accounts.google.com')
		});
		expect(c.set).toHaveBeenCalledWith(
			'oauth_give',
			'tok',
			expect.objectContaining({ maxAge: 600 })
		);
	});

	it('forgets an abandoned link when a plain sign-in starts, and still bounces who is signed in', async () => {
		const c = jar({ oauth_give: 'tok' });
		await expect(run('https://x/google', c)).rejects.toMatchObject({ status: 302 });
		expect(c.delete).toHaveBeenCalledWith('oauth_give', { path: '/' });
		await expect(run('https://x/google', c, { id: 'a' })).rejects.toMatchObject({ location: '/' });
	});

	it('signs in to the shop that was given, not to a new account', async () => {
		takeMock.mockResolvedValue({ id: 'shop', u: 'amina' });
		await expect(run('https://x/google?code=a&state=st', jar(back))).rejects.toMatchObject({
			status: 302,
			location: '/@amina'
		});
		expect(takeMock.mock.calls[0][2]).toBe('tok');
		expect(takeMock.mock.calls[0][3]).toMatchObject({ sub: gu.sub, email: gu.email });
		expect(signInMock.mock.calls[0][3]).toBe('shop');
		expect(saveUserMock).not.toHaveBeenCalled();
	});

	it.each([
		['gone', 410],
		['has_account', 409]
	])('stops when the answer is %s, signing nobody in', async (got, status) => {
		takeMock.mockResolvedValue(got);
		await expect(run('https://x/google?code=a&state=st', jar(back))).rejects.toMatchObject({
			status
		});
		expect(signInMock).not.toHaveBeenCalled();
		expect(saveUserMock).not.toHaveBeenCalled();
	});
});
