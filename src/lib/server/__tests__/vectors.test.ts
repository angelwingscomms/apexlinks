import { describe, it, expect, vi, beforeEach } from 'vitest';

const { scrollMock, retrieveOneMock, setPayloadMock, updateVectorsMock, dropMock, embedManyMock } =
	vi.hoisted(() => ({
		scrollMock: vi.fn(),
		retrieveOneMock: vi.fn(),
		setPayloadMock: vi.fn(),
		updateVectorsMock: vi.fn(),
		dropMock: vi.fn(),
		embedManyMock: vi.fn()
	}));

vi.mock('../qdrant', async () => {
	const actual = await vi.importActual<typeof import('../qdrant')>('../qdrant');
	return {
		...actual,
		scroll: scrollMock,
		retrieve_one: retrieveOneMock,
		set_payload: setPayloadMock,
		update_vectors: updateVectorsMock,
		drop_vector: dropMock
	};
});
vi.mock('../or', () => ({ embed_many: embedManyMock }));

import { doc_text, fresh_vector, sweep } from '../vectors';
import { ZV } from '../qdrant';

const ENV = { QDRANT_URL: 'u', QDRANT_KEY: 'k' };
const V1 = [0.1, 0.2];

beforeEach(() => {
	vi.clearAllMocks();
	setPayloadMock.mockResolvedValue(undefined);
	updateVectorsMock.mockResolvedValue(undefined);
	dropMock.mockResolvedValue(undefined);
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
	it('embeds a batch of stale points and clears each flag it still owns', async () => {
		scrollMock.mockResolvedValue([
			{ id: 'a', payload: { s: 'po', x: 'one', es: 5 } },
			{ id: 'b', payload: { s: 'po', x: 'two', es: 6 } }
		]);
		embedManyMock.mockResolvedValue([V1, V1]);
		retrieveOneMock.mockImplementation((_e, id) =>
			Promise.resolve({ id, payload: { es: id === 'a' ? 5 : 9 } })
		);
		expect(await sweep(ENV)).toBe(2);
		expect(embedManyMock).toHaveBeenCalledWith(ENV, ['one', 'two'], 'p');
		expect(updateVectorsMock).toHaveBeenCalledTimes(2);
		// b was edited again mid-embed (es 6 -> 9), so its flag stays for the next pass
		expect(setPayloadMock).toHaveBeenCalledWith(ENV, 'a', { es: 0, em: 'n8' });
		expect(setPayloadMock).toHaveBeenCalledWith(ENV, 'b', { em: 'n8' });
	});

	it('re-embeds a point made by an older model, though its text did not change', async () => {
		scrollMock.mockResolvedValue([{ id: 'a', payload: { s: 'po', x: 'one' } }]);
		embedManyMock.mockResolvedValue([V1]);
		retrieveOneMock.mockResolvedValue({ id: 'a', payload: {} });
		expect(await sweep(ENV)).toBe(1);
		expect(setPayloadMock).toHaveBeenCalledWith(ENV, 'a', { es: 0, em: 'n8' });
	});

	it('leaves a point stale when the model is down', async () => {
		scrollMock.mockResolvedValue([{ id: 'a', payload: { s: 'po', x: 'one', es: 5 } }]);
		embedManyMock.mockResolvedValue([ZV]);
		expect(await sweep(ENV)).toBe(0);
		expect(updateVectorsMock).not.toHaveBeenCalled();
		expect(setPayloadMock).not.toHaveBeenCalled();
	});

	it('drops the vector of a profile that was cleared', async () => {
		scrollMock.mockResolvedValue([{ id: 'u1', payload: { s: 'u', a: '', es: 5 } }]);
		embedManyMock.mockResolvedValue([ZV]);
		retrieveOneMock.mockResolvedValue({ id: 'u1', payload: { es: 5 } });
		await sweep(ENV);
		expect(dropMock).toHaveBeenCalledWith(ENV, 'u1');
		expect(setPayloadMock).toHaveBeenCalledWith(ENV, 'u1', { es: 0, em: 'n8' });
	});

	it('does nothing when nothing is stale', async () => {
		scrollMock.mockResolvedValue([]);
		expect(await sweep(ENV)).toBe(0);
		expect(embedManyMock).not.toHaveBeenCalled();
	});
});

describe('fresh_vector', () => {
	it('returns the stored vector when nothing changed', async () => {
		retrieveOneMock.mockResolvedValue({
			id: 'u1',
			vector: { n: V1 },
			payload: { s: 'u', a: 'x', em: 'n8' }
		});
		expect(await fresh_vector(ENV, 'u1')).toEqual(V1);
		expect(embedManyMock).not.toHaveBeenCalled();
	});

	it('embeds now when the text changed since the last sweep', async () => {
		const V2 = [0.3, 0.4];
		retrieveOneMock.mockResolvedValue({
			id: 'u1',
			vector: { n: V1 },
			payload: { s: 'u', a: 'new me', es: 7 }
		});
		embedManyMock.mockResolvedValue([V2]);
		expect(await fresh_vector(ENV, 'u1')).toEqual(V2);
		expect(updateVectorsMock).toHaveBeenCalledWith(ENV, 'u1', V2);
	});

	it('falls back to the old vector when the model is down', async () => {
		retrieveOneMock.mockResolvedValue({
			id: 'u1',
			vector: { n: V1 },
			payload: { s: 'u', a: 'new me', es: 7 }
		});
		embedManyMock.mockResolvedValue([ZV]);
		expect(await fresh_vector(ENV, 'u1')).toEqual(V1);
	});
});
