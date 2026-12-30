import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { is_open } from '$lib/open';

// pin_on stays optional so every page's data type keeps the shape it had before the lock
// existed — an absent flag means the same thing as false everywhere it is read
type Data = { user: App.Locals['user']; pin_on?: boolean };

// The path is read untracked. Tracked, it made this load rerun on every link, so even /about
// cost a round trip to the server just to be told who you are again. The consequences:
// - signed-out clicks into private pages are turned away in hooks.server.ts instead
// - anything that signs someone in or out must navigate with invalidateAll
export const load: LayoutServerLoad = async ({ locals, url, route, untrack }): Promise<Data> => {
	const { path, missing } = untrack(() => ({ path: url.pathname, missing: route?.id === null }));
	if (missing) return { user: null };
	if (!locals.user && !is_open(path))
		throw redirect(302, `/login?next=${encodeURIComponent(path + url.search)}`);
	if (locals.user && path === '/login') throw redirect(302, '/');
	// A locked browser gets the shell of a signed-out visitor: no nav, no username, no avatar.
	// The lock screen is the only page it can reach, and it must give away nothing about the
	// account behind it beyond the one thing it has to ask for.
	return {
		user: locals.pin_locked ? null : locals.user,
		...(locals.pin_on ? { pin_on: true } : {})
	};
};
