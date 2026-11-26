import { env } from '$env/dynamic/private';
import { listing_page } from '$lib/server/listing_page';
import { services } from '$lib/server/services';

export const load = listing_page(services, env);
