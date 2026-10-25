import { env } from '$env/dynamic/private';
import { fail } from '@sveltejs/kit';
import { delete_service, list_services, save_service, ServiceError } from '$lib/server/services';
import { guard } from '$lib/server/rl';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	const q = (url.searchParams.get('q') ?? '').trim();
	const c = url.searchParams.get('c') || undefined;
	try {
		return { ...(await list_services(env, q, c)), q, e: '' };
	} catch (cause) {
		return {
			l: [],
			c: null,
			q,
			e:
				cause instanceof ServiceError
					? cause.message
					: 'services are unavailable. try again shortly.'
		};
	}
};

export const actions: Actions = {
	save: async ({ locals, platform, request }) => {
		if (!locals.user) return fail(401, { e: 'sign in to offer a service' });
		await guard(platform, 'RL_POST', locals.user.id);
		const fields = await request.formData();
		try {
			await save_service(env, locals.user.id, {
				i: fields.get('i'),
				n: fields.get('n'),
				a: fields.get('a'),
				p: fields.get('p')
			});
			return { ok: true };
		} catch (cause) {
			return fail(cause instanceof ServiceError ? cause.c : 503, {
				e: cause instanceof ServiceError ? cause.message : 'could not save your service. try again.'
			});
		}
	},
	remove: async ({ locals, platform, request }) => {
		if (!locals.user) return fail(401, { e: 'sign in to manage your services' });
		await guard(platform, 'RL_POST', locals.user.id);
		try {
			await delete_service(env, locals.user.id, String((await request.formData()).get('i') ?? ''));
			return { ok: true };
		} catch (cause) {
			return fail(cause instanceof ServiceError ? cause.c : 503, {
				e:
					cause instanceof ServiceError
						? cause.message
						: 'could not remove your service. try again.'
			});
		}
	}
};
