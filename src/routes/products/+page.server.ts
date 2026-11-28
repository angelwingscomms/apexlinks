import { env } from '$env/dynamic/private';
import { listing_routes } from '$lib/server/listings';

export const load = listing_routes('p', env);
