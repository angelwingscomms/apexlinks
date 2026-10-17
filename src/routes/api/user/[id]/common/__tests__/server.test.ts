import { describe, it, expect, vi, beforeEach } from 'vitest';

const { retrieveOneMock, whatsInCommonMock } = vi.hoisted(() => ({
	retrieveOneMock: vi.fn(),
	whatsInCommonMock: vi.fn()
}));

vi.mock('$env/dynamic/private', () => ({ env: {} }));
vi.mock('$lib/server/qdrant', async () => {
	const actual = await vi.importActual<typeof import('$lib/server/qdrant')>('$lib/server/qdrant');
	return { ...actual, retrieve_one: retrieveOneMock };
});
vi.mock('$lib/server/common', () => ({ whats_in_common: whatsInCommonMock }));

import { GET } from '../+server';

function event(uid: string | null, id: string) {
	return {
		params: { id },
		locals: { user: uid ? { id: uid, username: 'ada' } : null, x2_ws: {} }
	} as unknown as Parameters<typeof GET>[0];
}

beforeEach(() => {
	vi.clearAllMocks();
	retrieveOneMock.mockImplementation(async (_e, id) => ({ id, payload: { s: 'u', u: id, d: 1 } }));
	whatsInCommonMock.mockResolvedValue({ ok: true, text: 'you both love music' });
});

describe('GET /api/user/[id]/common', () => {
	it('401s when signed out', async () => {
		await expect(GET(event(null, 'bob'))).rejects.toMatchObject({ status: 401 });
	});

	it('says there is nothing to compare when the other user does not exist', async () => {
		retrieveOneMock.mockResolvedValueOnce(undefined);
		expect(await (await GET(event('ada', 'ghost'))).json()).toEqual({
			ok: false,
			reason: 'blank_profiles'
		});
	});

	it('is free: compares the two people and returns the line', async () => {
		const body = await (await GET(event('ada', 'bob'))).json();
		expect(whatsInCommonMock).toHaveBeenCalledWith(
			{},
			expect.objectContaining({ u: 'ada' }),
			expect.objectContaining({ u: 'bob' })
		);
		expect(body).toEqual({ ok: true, text: 'you both love music' });
	});

	it('a busy model is a 503 the page turns into "try again in a minute"', async () => {
		whatsInCommonMock.mockResolvedValue({ ok: false, reason: 'busy' });
		const res = await GET(event('ada', 'bob'));
		expect(res.status).toBe(503);
		expect(await res.json()).toEqual({ ok: false, reason: 'busy' });
	});
});
