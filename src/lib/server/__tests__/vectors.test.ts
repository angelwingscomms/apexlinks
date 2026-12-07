import { describe, it, expect, vi, beforeEach } from 'vitest';

const turso = vi.hoisted(() => ({
	scroll_col: vi.fn(),
	retrieve_many_col: vi.fn(),
	update_vectors_col: vi.fn(),
	delete_vectors_col: vi.fn(),
	set_payload_col: vi.fn()
}));
const embed_many = vi.hoisted(() => vi.fn());

vi.mock('../turso', async (original) => ({
	...(await original<typeof import('../turso')>()),
	...turso
}));
vi.mock('../or', () => ({ embed_many }));

import { doc_text, sweep } from '../vectors';
import { ZV } from '../qdrant';

const ENV = { TURSO_URL: 'https://test.turso.io', TURSO_AUTH_TOKEN: 'k' };
const V1 = [0.1, 0.2];
type Pt = { id: string; payload: Record<string, unknown> };

function shelves(stale: Record<string, Pt[]>, later: Record<string, Pt[]> = stale) {
	turso.scroll_col.mockImplementation(async (_e: unknown, c: string) => stale[c] ?? []);
	turso.retrieve_many_col.mockImplementation(async (_e: unknown, c: string) => later[c] ?? []);
}

beforeEach(() => {
	vi.resetAllMocks();
	turso.update_vectors_col.mockResolvedValue(undefined);
	turso.delete_vectors_col.mockResolvedValue(undefined);
	turso.set_payload_col.mockResolvedValue(undefined);
	embed_many.mockImplementation(async (_e, texts: string[]) => texts.map((t) => (t ? V1 : ZV)));
});

describe('doc_text', () => {
	it('reads apexlinks users and groups only', () => {
		expect(doc_text({ s: 'u', a: 'i like boats', i: ['sailing'] })).toBe(
			'about_user: i like boats | user_interests: sailing'
		);
		expect(doc_text({ s: 'g', nm: 'Ceramics', ds: 'pots', tgs: ['clay'] })).toBe(
			'group_name: Ceramics | group_about: pots | room_tags: clay'
		);
		expect(doc_text({ s: 'm', x: 'a message' })).toBe('');
	});
});

describe('sweep', () => {
	it('embeds every shelf in one request, a search the way searches are', async () => {
		shelves({
			x2live: [{ id: 'u', payload: { s: 'u', a: 'one', es: 5 } }],
			x2_listing: [{ id: 'l', payload: { n: 'websites', a: 'fast', es: 6 } }],
			x2_want: [{ id: 'w', payload: { q: 'plumber', es: 7 } }]
		});
		expect(await sweep(ENV)).toBe(3);
		expect(embed_many).toHaveBeenCalledTimes(1);
		expect(embed_many).toHaveBeenCalledWith(
			ENV,
			['about_user: one', 'websites. fast', 'plumber'],
			['p', 'p', 'q']
		);
		expect(turso.set_payload_col).toHaveBeenCalledWith(ENV, 'x2_listing', 'l', {
			es: 0,
			em: 'n8'
		});
	});

	it('gives each shelf its own slots and only sweeps apexlinks users and groups', async () => {
		shelves({});
		await sweep(ENV);
		expect(turso.scroll_col.mock.calls.map(([, c, , limit]) => [c, limit])).toEqual([
			['x2live', 8],
			['x2_listing', 8],
			['x2_want', 8]
		]);
		expect(turso.scroll_col.mock.calls[0][2].must).toEqual([
			{ key: 's', match: { any: ['u', 'g'] } }
		]);
		expect(embed_many).not.toHaveBeenCalled();
	});

	it('keeps the flag of a point that was edited while it was embedding', async () => {
		shelves(
			{
				x2live: [
					{ id: 'a', payload: { s: 'u', a: 'one', es: 5 } },
					{ id: 'b', payload: { s: 'u', a: 'two', es: 6 } },
					{ id: 'gone', payload: { s: 'u', a: 'three', es: 6 } }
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
		expect(turso.set_payload_col.mock.calls.map(([, , id, p]) => [id, p])).toEqual([
			['a', { es: 0, em: 'n8' }],
			['b', { em: 'n8' }]
		]);
	});

	it('leaves a point stale when the model is down', async () => {
		shelves({ x2_listing: [{ id: 'l', payload: { n: 'a', a: 'b', es: 5 } }] });
		embed_many.mockResolvedValue([ZV]);
		expect(await sweep(ENV)).toBe(0);
		expect(turso.update_vectors_col).not.toHaveBeenCalled();
		expect(turso.set_payload_col).not.toHaveBeenCalled();
	});

	it('drops the vector of a profile that was cleared', async () => {
		shelves({ x2live: [{ id: 'u1', payload: { s: 'u', a: '', es: 5 } }] });
		expect(await sweep(ENV)).toBe(0);
		expect(turso.delete_vectors_col).toHaveBeenCalledWith(ENV, 'x2live', ['u1']);
		expect(turso.set_payload_col).toHaveBeenCalledWith(ENV, 'x2live', 'u1', {
			es: 0,
			em: 'n8'
		});
	});

	it('one shelf failing does not hold back the others', async () => {
		turso.scroll_col.mockImplementation(async (_e: unknown, c: string) => {
			if (c === 'x2_want') throw new Error('no such collection');
			return [{ id: c, payload: { s: 'u', a: 'one', n: 'a', es: 1 } }];
		});
		turso.retrieve_many_col.mockImplementation(async (_e: unknown, c: string) => [
			{ id: c, payload: { es: 1 } }
		]);
		turso.update_vectors_col.mockImplementation(async (_e: unknown, c: string) => {
			if (c === 'x2live') throw new Error('turso down');
		});
		vi.spyOn(console, 'error').mockImplementation(() => {});
		expect(await sweep(ENV)).toBe(1);
		expect(turso.set_payload_col).toHaveBeenCalledTimes(1);
		expect(turso.set_payload_col.mock.calls[0][1]).toBe('x2_listing');
	});
});
