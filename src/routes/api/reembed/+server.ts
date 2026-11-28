import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { listings } from '$lib/server/listings';

// One-off: moves listings to the 8B model's vectors, 16 per call. It only re-embeds listings
// still on the old model, so once that is none, a call costs one count. Delete after the move.
export const POST: RequestHandler = async () => json({ left: await listings.reembed(env) });
