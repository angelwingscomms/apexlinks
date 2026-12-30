import { env } from '$env/dynamic/private';
import { listing_actions, MAX_MANY } from '$lib/server/listings';
import { named, starting } from '$lib/server/new_listing';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => ({
	...(await starting(event)),
	most: MAX_MANY
});

const { save_many } = listing_actions(env);

export const actions = { save: named(save_many) };
