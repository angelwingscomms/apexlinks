import { env } from '$env/dynamic/private';
import { listing_page } from '$lib/server/listing_page';
import { products } from '$lib/server/products';

export const load = listing_page(products, env);
