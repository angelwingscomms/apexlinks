import { env } from '$env/dynamic/private';
import { listing_page } from '$lib/server/listing_page';
import { listing_actions } from '$lib/server/listings';

export const load = listing_page('s', env);
export const actions = { remove: listing_actions(env).remove };
