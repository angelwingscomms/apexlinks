import { env } from '$env/dynamic/private';
import { listing_page } from '$lib/server/listing_page';
import { listing_actions } from '$lib/server/listings';

export const load = listing_page('p', env);
const act = listing_actions(env);
export const actions = { remove: act.remove, tell: act.tell, stock: act.stock };
