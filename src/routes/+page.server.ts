import { env } from '$env/dynamic/private';
import { discover } from '$lib/server/discover';
import { searched } from '$lib/server/searched';
import { here_of } from '$lib/server/here';
import { want, WantError } from '$lib/server/wants';
import { catch_up } from '$lib/server/vectors';
import { guard } from '$lib/server/rl';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

// server-rendered so the first paint already shows what is close and new, and a shared
// /?q=chess link opens on its answer
export const load: PageServerLoad = async ({
	url,
	locals,
	cookies,
	platform,
	setHeaders,
	getClientAddress
}) => {
	const q = (url.searchParams.get('q') ?? '').trim().slice(0, 120);
	const here = here_of(cookies, platform);
	const me = locals.user?.id;
	// a search shares the edge cache with /api/discover, so reloading a shared link is free
	const found = await (
		q
			? searched(platform, url.origin, q, me ?? locals.device_id ?? getClientAddress()).then(
					(f) => ({ ...f, people: f.people.filter((p) => p.id !== me) })
				)
			: discover(env, q, me, here, locals.bg)
	).catch(() => ({ people: [], listings: [] }));
	// the answer depends on where the viewer is, so only their own browser may keep it
	setHeaders({
		'cache-control': 'private, max-age=60',
		// RFC 8288 discovery: the sitemap, the markdown twin, the API contract and its catalog
		link: [
			'</sitemap.xml>; rel="sitemap"',
			'</index.md>; rel="alternate"; type="text/markdown"',
			'</openapi.json>; rel="service-desc"; type="application/openapi+json"',
			'</.well-known/api-catalog>; rel="api-catalog"',
			'</llms.txt>; rel="describedby"; type="text/markdown"'
		].join(', ')
	});
	return { o: url.origin, q, found, here };
};

export const actions = {
	/** "tell me when someone offers this": the answer to a search that found nothing close */
	want: async ({ request, locals, cookies, platform }) => {
		const q = String((await request.formData()).get('q') ?? '').trim();
		if (!locals.user)
			throw redirect(303, `/login?next=${encodeURIComponent(`/?q=${encodeURIComponent(q)}&w=1`)}`);
		await guard(platform, 'RL_POST', locals.user.id);
		try {
			await want(env, locals.user.id, q, here_of(cookies, platform));
		} catch (e) {
			return fail(503, {
				e: e instanceof WantError ? e.message : 'could not save that. try again.'
			});
		}
		await catch_up(env);
		return { wanted: q };
	}
} satisfies Actions;
