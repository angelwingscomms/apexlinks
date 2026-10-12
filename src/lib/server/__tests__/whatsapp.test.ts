import { describe, it, expect, vi, beforeEach } from 'vitest';

const { ensureMock, upsertMock, retrieveOneMock, scrollMock, searchMock, embedMock } = vi.hoisted(
	() => ({
		ensureMock: vi.fn(),
		upsertMock: vi.fn(),
		retrieveOneMock: vi.fn(),
		scrollMock: vi.fn(),
		searchMock: vi.fn(),
		embedMock: vi.fn()
	})
);

vi.mock('../qdrant', async () => {
	const actual = await vi.importActual<typeof import('../qdrant')>('../qdrant');
	return {
		...actual,
		ensure: ensureMock,
		upsert: upsertMock,
		retrieve_one: retrieveOneMock,
		scroll: scrollMock,
		search: searchMock
	};
});
vi.mock('../or', () => ({ embed: embedMock }));

import { wa_code, add_wa, search_wa } from '../whatsapp';
import { ZV, uuid_from } from '../qdrant';

const CODE = 'AbCdEfGhIjKlMnOpQrStUv';
const env = {} as never;
const vec = [0.1, 0.2];

beforeEach(() => {
	vi.clearAllMocks();
	retrieveOneMock.mockResolvedValue(null);
	embedMock.mockResolvedValue(vec);
	scrollMock.mockResolvedValue([]);
	searchMock.mockResolvedValue([]);
});

describe('wa_code', () => {
	it.each([
		`https://chat.whatsapp.com/${CODE}`,
		`chat.whatsapp.com/${CODE}`,
		`https://chat.whatsapp.com/invite/${CODE}`,
		`https://chat.whatsapp.com/${CODE}?mode=ac_t`,
		`https://chat.whatsapp.com/${CODE}/`,
		`HTTPS://CHAT.WHATSAPP.COM/${CODE}`
	])('reads the code from %s, case kept', (raw) => {
		expect(wa_code(raw)).toBe(CODE);
	});

	it.each([
		`https://chat.whatsapp.com.evil.com/${CODE}`,
		`https://chat.whatsapp.com@evil.com/${CODE}`,
		'https://wa.me/15551234567',
		`https://whatsapp.com/channel/${CODE}`,
		'not a link at all'
	])('rejects %s', (raw) => {
		expect(wa_code(raw)).toBeNull();
	});
});

describe('add_wa', () => {
	it('rejects a bad link without embedding', async () => {
		await expect(add_wa(env, 'me', { u: 'https://wa.me/1', n: 'x' })).rejects.toThrow('bad_link');
		expect(embedMock).not.toHaveBeenCalled();
	});

	it('409s an already listed link before embedding', async () => {
		retrieveOneMock.mockResolvedValue({ id: 'x', payload: { s: 'w' } });
		await expect(add_wa(env, 'me', { u: `chat.whatsapp.com/${CODE}`, n: 'x' })).rejects.toThrow(
			'already_listed'
		);
		expect(retrieveOneMock).toHaveBeenCalledWith(env, await uuid_from(`wa:${CODE}`), false, true);
		expect(embedMock).not.toHaveBeenCalled();
	});

	it('refuses to store a link it could not embed', async () => {
		embedMock.mockResolvedValue(ZV);
		await expect(add_wa(env, 'me', { u: `chat.whatsapp.com/${CODE}`, n: 'x' })).rejects.toThrow(
			'embed_failed'
		);
		expect(upsertMock).not.toHaveBeenCalled();
	});

	it('stores the embedded link and returns the canonical url', async () => {
		const w = await add_wa(env, 'me', {
			u: `chat.whatsapp.com/invite/${CODE}`,
			n: ' Lagos runners ',
			a: 'sunday runs',
			l: [' Running', 'running', '', 'lagos']
		});
		expect(w).toMatchObject({
			u: `https://chat.whatsapp.com/${CODE}`,
			n: 'Lagos runners',
			a: 'sunday runs',
			l: ['running', 'lagos']
		});
		expect(embedMock).toHaveBeenCalledWith(
			env,
			'whatsapp_group: Lagos runners | about: sunday runs | tags: running, lagos'
		);
		expect(upsertMock).toHaveBeenCalledWith(env, [
			{
				id: await uuid_from(`wa:${CODE}`),
				vector: { t: vec },
				payload: expect.objectContaining({ s: 'w', i: CODE, b: 'me' })
			}
		]);
	});
});

describe('search_wa', () => {
	const pt = { id: 'p', payload: { s: 'w', i: CODE, n: 'g', a: '', b: 'me', d: 1 } };

	it('lists newest first without embedding when the query is empty', async () => {
		scrollMock.mockResolvedValue([pt]);
		expect(await search_wa(env, '')).toEqual([
			{ u: `https://chat.whatsapp.com/${CODE}`, n: 'g', a: '', d: 1 }
		]);
		expect(scrollMock).toHaveBeenCalledWith(env, expect.anything(), 20, undefined, {
			key: 'd',
			direction: 'desc'
		});
		expect(embedMock).not.toHaveBeenCalled();
	});

	it('searches by meaning and returns the match score', async () => {
		searchMock.mockResolvedValue([{ ...pt, score: 0.8 }]);
		expect((await search_wa(env, 'running'))[0].m).toBe(0.8);
		expect(searchMock).toHaveBeenCalledWith(
			env,
			vec,
			{ must: [{ key: 's', match: { value: 'w' } }] },
			20
		);
	});

	it('falls back to the newest list when embedding fails', async () => {
		embedMock.mockResolvedValue(ZV);
		await search_wa(env, 'running');
		expect(scrollMock).toHaveBeenCalled();
		expect(searchMock).not.toHaveBeenCalled();
	});
});
