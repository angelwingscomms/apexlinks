import type { PageServerLoad } from './$types';
import { env } from '$env/dynamic/private';
import { list_groups } from '$lib/server/group';
import { edge } from '$lib/server/edge';
import { list_folders } from '$lib/server/folders';

export const load: PageServerLoad = async ({ locals, setHeaders }) => {
	const uid = locals.user?.id;
	// rooms are readable signed out — only the per-user lists are empty for a guest
	if (!uid) {
		const rooms = await edge('rooms', locals.bg, () => list_groups(env)).catch(() => []);
		setHeaders({ 'cache-control': 'private, max-age=60' });
		return { mine: [], folders: [], rooms };
	}
	const [mine, folders, rooms] = await Promise.all([
		list_groups(env, uid),
		list_folders(env, uid, 'r'),
		list_groups(env).catch(() => [])
	]);
	return { mine, folders, rooms };
};
