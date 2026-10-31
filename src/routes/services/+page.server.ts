import { env } from '$env/dynamic/private';
import { listing_routes } from '$lib/server/listings';
import { services } from '$lib/server/services';

export const { load, actions } = listing_routes(services, 'service', env);
