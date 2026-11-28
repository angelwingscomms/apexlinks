import { describe, it, expect, vi, beforeEach } from 'vitest';

const client = vi.hoisted(() => ({
	scroll: vi.fn(),
	retrieve: vi.fn(),
	updateVectors: vi.fn(),
	deleteVectors: vi.fn(),
	setPayload: vi.fn()
}));
const embed_many = vi.hoisted(() => vi.fn());

vi.mock('../qdrant', async (original) => ({
	...(await original<typeof import('../qdrant')>()),
	qc: async () => client
}));
vi.mock('../or', () => ({ embed_many }));

import { doc_text, sweep } from '../vectors';
import { ZV } from '../qdrant';

const ENV = { QDRANT_URL: 'u', QDRANT_KEY: 'k' };
const V1 = [0.1, 0.2];
type Pt = { id: string; payload: Record<string, unknown> };

/** what each collection holds as stale, and what it holds by the time the vectors are stored */
function shelves(stale: Record<string, Pt[]>, later: Record<string, Pt[]> = stale) {
	client.scroll.mockImplementation(async (c: string) => ({ points: stale[c] ?? [] }));
	client.retrieve.mockImplementation(async (c: string) => later[c] ?? []);
}

beforeEach(() => {
	vi.resetAllMocks();
	client.updateVectors.mockResolvedValue({});
	client.deleteVectors.mockResolvedValue({});
	client.setPayload.mockResolvedValue({});
	embed_many.mockImplementation(async (_e, texts: string[]) => texts.map((t) => (t ? V1 : ZV)));
});

describe('doc_text', () => {
	it('reads each kind of point the way it is searched', () => {
		expect(doc_text({ s: 'u', a: 'i like boats', i: ['sailing'] })).toBe(
			'about_user: i like boats | user_interests: sailing'
		);
		expect(doc_text({ s: 'g', nm: 'Ceramics', ds: 'pots', tgs: ['clay'] })).toBe(
			'group_name: Ceramics | group_about: pots | room_tags: clay'
		);
		expect(doc_text({ s: 'w', n: 'runners', a: '', l: [] })).toBe('whatsapp_group: runners');
		expect(doc_text({ s: 'po', x: ' feeling seen today ' })).toBe('feeling seen today');
		expect(doc_text({ s: 'm', x: 'a message' })).toBe('');
	});
});

describe('sweep', () => {
	it('embeds every shelf in one request, a search the way searches are', async () => {
		shelves({
			x2live: [{ id: 'u', payload: { s: 'po', x: 'one', es: 5 } }],
			x2_listing: [{ id: 'l', payload: { n: 'websites', a: 'fast', es: 6 } }],
			x2_want: [{ id: 'w', payload: { q: 'plumber', es: 7 } }]
		});
		expect(await sweep(ENV)).toBe(3);
		expect(embed_many).toHaveBeenCalledTimes(1);
		expect(embed_many).toHaveBeenCalledWith(
			ENV,
			['one', 'websites. fast', 'plumber'],
			['p', 'p', 'q']
		);
		expect(client.setPayload).toHaveBeenCalledWith('x2_listing', {
			wait: true,
			points: ['l'],
			payload: { es: 0, em: 'n8' }
		});
	});

	it('gives each shelf its own slots and names the types that have text', async () => {
		shelves({});
		await sweep(ENV);
		expect(client.scroll.mock.calls.map(([c, o]) => [c, o.limit])).toEqual([
			['x2live', 8],
			['x2_listing', 8],
			['x2_want', 8]
		]);
		expect(client.scroll.mock.calls[0][1].filter.must).toEqual([
			{ key: 's', match: { any: ['u', 'g', 'w', 'po'] } }
		]);
		expect(embed_many).not.toHaveBeenCalled();
	});

	it('keeps the flag of a point that was edited while it was embedding', async () => {
		shelves(
			{
				x2live: [
					{ id: 'a', payload: { s: 'po', x: 'one', es: 5 } },
					{ id: 'b', payload: { s: 'po', x: 'two', es: 6 } },
					{ id: 'gone', payload: { s: 'po', x: 'three', es: 6 } }
				]
			},
			{
				x2live: [
					{ id: 'a', payload: { es: 5 } },
					{ id: 'b', payload: { es: 9 } }
				]
			}
		);
		await sweep(ENV);
		expect(client.setPayload.mock.calls.map(([, o]) => o)).toEqual([
			{ wait: true, points: ['a'], payload: { es: 0, em: 'n8' } },
			{ wait: true, points: ['b'], payload: { em: 'n8' } }
		]);
	});

	it('leaves a point stale when the model is down', async () => {
		shelves({ x2_listing: [{ id: 'l', payload: { n: 'a', a: 'b', es: 5 } }] });
		embed_many.mockResolvedValue([ZV]);
		expect(await sweep(ENV)).toBe(0);
		expect(client.updateVectors).not.toHaveBeenCalled();
		expect(client.setPayload).not.toHaveBeenCalled();
	});

	it('drops the vector of a profile that was cleared', async () => {
		shelves({ x2live: [{ id: 'u1', payload: { s: 'u', a: '', es: 5 } }] });
		expect(await sweep(ENV)).toBe(0);
		expect(client.deleteVectors).toHaveBeenCalledWith('x2live', {
			wait: true,
			points: ['u1'],
			vector: ['n']
		});
		expect(client.setPayload).toHaveBeenCalledWith('x2live', {
			wait: true,
			points: ['u1'],
			payload: { es: 0, em: 'n8' }
		});
	});

	it('one shelf failing does not hold back the others', async () => {
		shelves({
			x2live: [{ id: 'u', payload: { s: 'po', x: 'one', es: 5 } }],
			x2_listing: [{ id: 'l', payload: { n: 'a', a: 'b', es: 6 } }]
		});
		client.scroll.mockImplementation(async (c: string) => {
			if (c === 'x2_want') throw new Error('no such collection');
			return {
				points: [{ id: c, payload: { s: 'po', x: 'one', n: 'a', a: 'b', es: 1 } }]
			};
		});
		client.retrieve.mockImplementation(async (c: string) => [{ id: c, payload: { es: 1 } }]);
		client.updateVectors.mockImplementation(async (c: string) => {
			if (c === 'x2live') throw new Error('qdrant down');
		});
		vi.spyOn(console, 'error').mockImplementation(() => {});
		expect(await sweep(ENV)).toBe(1);
		expect(client.setPayload).toHaveBeenCalledTimes(1);
		expect(client.setPayload.mock.calls[0][0]).toBe('x2_listing');
	});
});
