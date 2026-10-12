import type { PageServerLoad } from './$types';
import { env } from '$env/dynamic/private';
import { search_wa } from '$lib/server/whatsapp';

export const load: PageServerLoad = async () => ({ w: await search_wa(env, '') });
