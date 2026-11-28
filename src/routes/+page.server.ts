import { env } from '$env/dynamic/private';
import { discover } from '$lib/server/discover';
import { here_of } from '$lib/server/here';
import { want, WantError } from '$lib/server/wants';
import { guard } from '$lib/server/rl';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

// server-rendered so the first paint already shows what is close and new, and a shared
// /?q=chess link opens on its answer
export const load: PageServerLoad = async ({ url, locals, cookies, platform, setHeaders }) => {
	const q = (url.searchParams.get('q') ?? '').trim().slice(0, 120);
	const here = here_of(cookies, platform);
	const found = await discover(env, q, locals.user?.id, here).catch(() => ({
		people: [],
		listings: []
	}));
	// the answer depends on where the viewer is, so only their own browser may keep it
	setHeaders({ 'cache-control': 'private, max-age=60' });
	return { o: url.origin, q, found, here };
};

export const actions = {
	/** "tell me when someone offers this": the answer to a search that found nothing close */
	want: async ({ request, locals, cookies, platform }) => {
		const q = String((await request.formData()).get('q') ?? '').trim();
		if (!locals.user) throw redirect(303, `/login?next=${encodeURIComponent(`/?q=${encodeURIComponent(q)}&w=1`)}`);
		await guard(platform, 'RL_POST', locals.user.id);
		try {
			await want(env, locals.user.id, q, here_of(cookies, platform));
		} catch (e) {
			return fail(503, { e: e instanceof WantError ? e.message : 'could not save that. try again.' });
		}
		return { wanted: q };
	}
} satisfies Actions;
