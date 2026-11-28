import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ retrieve_one: vi.fn(), delete_msg: vi.fn() }));
const card = { s: 'm', id: 'c', f: 'me', t: 'you', lk: 'game', gd: { i: 'g', n: 1, k: 't' } };

vi.mock('$env/dynamic/private', () => ({ env: {} }));
vi.mock('$lib/server/qdrant', async (original) => ({
	...(await original<typeof import('$lib/server/qdrant')>()),
	retrieve_one: m.retrieve_one
}));
vi.mock('$lib/server/chat', async (original) => ({
	...(await original<typeof import('$lib/server/chat')>()),
	get_message_raw: async () => card,
	delete_msg: m.delete_msg
}));
vi.mock('$lib/server/msg_relay', () => ({ audience: async () => [], relay_to: vi.fn() }));

import { POST } from '../+server';

const remove = () =>
	POST({
		params: { id: 'c' },
		request: new Request('https://x', { method: 'POST', body: '{"scope":"all"}' }),
		locals: { user: { id: 'me' }, bg: () => {} }
	} as never);

beforeEach(() => vi.clearAllMocks());

describe('unsending a held message', () => {
	it('is refused until the release exists, without asking the game', async () => {
		m.retrieve_one.mockResolvedValue(null);
		await expect(remove()).rejects.toMatchObject({ status: 409 });
		expect(m.delete_msg).not.toHaveBeenCalled();

		m.retrieve_one.mockResolvedValue({ id: 'game', payload: { s: 'lr' } });
		expect((await remove()).status).toBe(200);
		expect(m.delete_msg).toHaveBeenCalled();
	});

	it('is refused when the release cannot be read', async () => {
		m.retrieve_one.mockRejectedValue(new Error('qdrant down'));
		await expect(remove()).rejects.toThrow('qdrant down');
		expect(m.delete_msg).not.toHaveBeenCalled();
	});
});
