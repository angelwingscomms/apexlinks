import { beforeEach, describe, expect, it, vi } from 'vitest';

const client = vi.hoisted(() => ({
	collectionExists: vi.fn().mockResolvedValue({ exists: true }),
	createPayloadIndex: vi.fn().mockResolvedValue(undefined),
	search: vi.fn(),
	setPayload: vi.fn().mockResolvedValue(undefined),
	retrieve: vi.fn(),
	upsert: vi.fn(),
	overwritePayload: vi.fn(),
	delete: vi.fn().mockResolvedValue(undefined)
}));
const listing_vector = vi.hoisted(() => vi.fn());
const sent = vi.hoisted(() => ({ send_msg: vi.fn(), deliver_dm: vi.fn() }));

vi.mock('../qdrant', async (original) => ({
	...(await original<typeof import('../qdrant')>()),
	qc: async () => client
}));
vi.mock('../listings', () => ({ listings: { vector: listing_vector } }));
vi.mock('../chat', () => ({ send_msg: sent.send_msg }));
vi.mock('../msg_relay', () => ({ deliver_dm: sent.deliver_dm }));

import { asked, tell, want } from '../wants';

const abuja = { lat: 9.07, lon: 7.4 };
const lagos = { lat: 6.52, lon: 3.37 };
const l = {
	i: 'L1',
	u: 'seller',
	k: 's',
	n: 'plumbing',
	a: 'fix pipes',
	g: abuja,
	d: 1,
	h: 's',
	sc: null
};
const hit = (id: string, p: Record<string, unknown>) => ({
	id,
	score: 0.4,
	payload: { q: 'plumber', d: 1, ...p }
});

beforeEach(() => {
	vi.clearAllMocks();
	listing_vector.mockResolvedValue([1, 0]);
	client.search.mockResolvedValue([
		hit('near', { u: 'a', g: abuja }),
		hit('far', { u: 'b', g: lagos }),
		hit('self', { u: 'seller', g: abuja }),
		hit('told', { u: 'c', g: abuja, o: ['L1'] }),
		hit('nowhere', { u: 'd' })
	]);
});

describe('wants', () => {
	it('finds only nearby askers who are not the seller and were not told yet', async () => {
		expect((await asked({} as never, l as never)).map((w) => w.i)).toEqual(['near']);
	});

	it('reaches anyone, anywhere, for a remote listing', async () => {
		const ids = (await asked({} as never, { ...l, r: true } as never)).map((w) => w.i);
		expect(ids).toEqual(['near', 'far', 'nowhere']);
	});

	it('messages each asker once and remembers it', async () => {
		sent.send_msg.mockResolvedValue({ id: 'm', d: 1 });
		const n = await tell({} as never, {} as never, { id: 'seller', username: 's' }, l as never);
		expect(n).toBe(1);
		expect(sent.send_msg.mock.calls[0][2]).toBe('a');
		expect(client.setPayload).toHaveBeenCalledWith('x2_want', {
			points: ['near'],
			payload: { o: ['L1'] }
		});
	});
});

describe('want', () => {
	it('is saved without the model and marked for embedding', async () => {
		client.retrieve.mockResolvedValue([]);
		await want({} as never, 'a', '  a  plumber ', null);
		const [name, { points }] = client.upsert.mock.calls[0];
		expect(name).toBe('x2_want');
		expect(points[0]).toMatchObject({ vector: {}, payload: { u: 'a', q: 'a plumber' } });
		expect(points[0].payload.es).toBeGreaterThan(0);
	});

	it('asked again only refreshes it, keeping its vector', async () => {
		client.retrieve.mockResolvedValue([{ id: 'w', payload: { es: 0 } }]);
		await want({} as never, 'a', 'a plumber', null);
		expect(client.upsert).not.toHaveBeenCalled();
		expect(client.overwritePayload.mock.calls[0][1].payload).toMatchObject({ es: 0 });
	});

	it('refuses an empty ask', async () => {
		await expect(want({} as never, 'a', ' ', null)).rejects.toThrow('type what you need');
	});
});
