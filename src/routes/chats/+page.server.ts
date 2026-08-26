import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { get_user_names } from '$lib/server/chat';
import { get_user } from '$lib/server/user';
import { list_folders } from '$lib/server/folders';
import { hub_convs, ChatHubError } from '$lib/server/hub_client';
import { list_mutes } from '$lib/server/mute';
import { get_group } from '$lib/server/group';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) throw error(401, 'auth');
	const uid = locals.user.id;
	const [folders, mutes, self] = await Promise.all([
		list_folders(env, uid, 'c'),
		list_mutes(env, locals.x2_ws, uid),
		get_user(env, uid)
	]);
	// a preview is the message itself, on a screen anyone can read over your shoulder. It is
	// stripped on the server rather than hidden in the markup, so it never reaches the page.
	const previews = self?.mp === 1;
	let convs: Awaited<ReturnType<typeof hub_convs>> = [];
	let hub_error: string | null = null;
	try {
		convs = await hub_convs(env, locals.x2_ws, uid);
	} catch (e) {
		// a dead/mismatched/older ws worker must render the "unavailable" banner, NOT
		// the misleading "no conversations yet" empty state
		hub_error = e instanceof ChatHubError ? e.reason : 'unknown';
	}
	const peer_ids = convs.filter((c) => c.peer).map((c) => c.peer as string);
	const group_ids = convs.filter((c) => c.group).map((c) => c.group as string);
	const [names, groups] = await Promise.all([
		peer_ids.length ? get_user_names(env, peer_ids) : Promise.resolve({} as Record<string, string>),
		group_ids.length
			? Promise.all(group_ids.map((id) => get_group(env, id).catch(() => null)))
			: Promise.resolve([] as unknown[])
	]);
	const group_map = new Map<string, string>();
	group_ids.forEach((id, i) => {
		const g = (groups as unknown as { id: string; name: string }[])[i];
		if (g) group_map.set(id, g.name);
	});
	const muted_u = new Set(mutes.filter((m) => m.k === 'u').map((m) => m.tg));
	const muted_r = new Set(mutes.filter((m) => m.k === 'r').map((m) => m.tg));
	const r = convs.map((c) => {
		if (c.group) {
			return {
				...c,
				preview: previews ? c.preview : '',
				name: group_map.get(c.group) ?? c.group,
				muted: muted_r.has(c.group),
				href: `/~${c.group}`
			};
		}
		return {
			...c,
			preview: previews ? c.preview : '',
			name: names[c.peer ?? ''] ?? c.peer ?? '',
			muted: muted_u.has(c.peer ?? ''),
			href: `/chat/${c.peer}`
		};
	});
	const by_conv: Record<string, number> = {};
	for (const c of convs) {
		if (c.unread) {
			const key = c.peer ?? c.group ?? '';
			if (key) by_conv[key] = c.unread;
		}
	}
	return { convs: r, folders, unread: by_conv, hub_error, previews };
};
