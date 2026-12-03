import { ORIGIN } from '$lib/seo';

// the machine-readable version of /pricing: an agent comparing costs can read this instead
// of scraping the page
const body = `# apexlinks pricing

apexlinks is free to use. No subscription, no commission, no fee to list.

## Free

- searching and browsing products, services, people and rooms
- an account, listing a product or service, messaging, photos and chats
- price: 0 (any currency: nothing is charged)

## Credits (AI features only)

- used by the AI chat and its voice options, which run on paid models
- free daily grant: 5400 kobo (₦54.00) per day, every account
- charged at cost: the model's token price, about ₦5 held per answer and the rest refunded
- top up: 10000, 50000 or 100000 kobo (₦100, ₦500, ₦1,000), paid by card via Paystack
- currency: NGN (Nigerian naira)
- credits do not expire

## Referral

- 54% of what an invited person buys comes back to the inviter as credits

## Notes

- sellers set their own prices, shown on each listing; apexlinks takes no cut
- the site does not hold money for a sale; buyer and seller agree payment between themselves
- questions: ${ORIGIN}/contact
`;

export const GET = () =>
	new Response(body, {
		headers: {
			'content-type': 'text/markdown; charset=utf-8',
			'cache-control': 'public, max-age=3600',
			'access-control-allow-origin': '*'
		}
	});
