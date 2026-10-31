import { env } from '$env/dynamic/private';
import { listing_routes } from '$lib/server/listings';
import { products } from '$lib/server/products';

export const { load, actions } = listing_routes(products, 'product', env);
