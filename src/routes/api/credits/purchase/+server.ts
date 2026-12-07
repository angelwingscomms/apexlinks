import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { new_id } from '$lib/server/qdrant';
import { paystack_init } from '$lib/server/paystack';
import { assert_session_current } from '$lib/server/hub_client';

const MIN_KOBO = 10_000; // ₦100, matches Paystack's practical minimum charge

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) throw error(401, 'auth');
	await assert_session_current(env, locals.x2_ws, locals.user, locals.session_v ?? 0);
	const b = (await request.json().catch(() => null)) as { amount_kobo?: number } | null;
	const amount_kobo = b?.amount_kobo;
	if (!amount_kobo || amount_kobo < MIN_KOBO)
		throw error(400, `amount_kobo must be at least ${MIN_KOBO}`);

	const email = locals.user.email || `${locals.user.id}@apexlinks.org`;
	const reference = new_id();
	const callback_url = `${new URL(request.url).origin}/me`;

	try {
		const result = await paystack_init(env, email, amount_kobo, reference, callback_url, {
			uid: locals.user.id
		});
		return json(result);
	} catch {
		throw error(502, 'payment provider unavailable');
	}
};
