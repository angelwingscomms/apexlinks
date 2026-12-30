import { describe, it, expect, vi, beforeEach } from 'vitest';

const { listGroupsMock, listFoldersMock } = vi.hoisted(() => ({
	listGroupsMock: vi.fn(),
	listFoldersMock: vi.fn()
}));

vi.mock('$env/dynamic/private', () => ({ env: {} }));
vi.mock('$lib/server/group', () => ({ list_groups: listGroupsMock }));
vi.mock('$lib/server/folders', () => ({ list_folders: listFoldersMock }));

import { load } from '../+page.server';

beforeEach(() => {
	vi.clearAllMocks();
	listGroupsMock.mockResolvedValue([{ id: 'g1', name: 'room1', members: ['ada'], score: 0 }]);
	listFoldersMock.mockResolvedValue([{ id: 'f1', name: 'gaming', convs: ['g1'], k: 'r' }]);
});

describe('/rooms page server', () => {
	it('shows a guest the public rooms, kept briefly, and nothing of their own', async () => {
		const setHeaders = vi.fn();
		const data = (await load({ locals: { user: null }, setHeaders } as any))!;
		expect(data.mine).toEqual([]);
		expect(data.folders).toEqual([]);
		expect(data.rooms).toHaveLength(1);
		expect(listGroupsMock).toHaveBeenCalledWith({});
		expect(setHeaders).toHaveBeenCalledWith({ 'cache-control': 'private, max-age=60' });
	});

	it('returns the rooms the user belongs to, and lets no browser keep them', async () => {
		const setHeaders = vi.fn();
		const data = (await load({
			locals: { user: { id: 'ada', username: 'ada' } },
			setHeaders
		} as any))!;
		expect(setHeaders).not.toHaveBeenCalled();
		expect(data.mine).toHaveLength(1);
		expect(data.mine[0].id).toBe('g1');
	});

	it('returns only room-kind folders', async () => {
		await load({ locals: { user: { id: 'ada', username: 'ada' } } } as any);
		expect(listFoldersMock).toHaveBeenCalledWith({}, 'ada', 'r');
	});
});
