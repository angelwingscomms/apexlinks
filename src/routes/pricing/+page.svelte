<script lang="ts">
	import Seo from '$lib/components/Seo.svelte';
	import { ORIGIN, breadcrumbs } from '$lib/seo';

	const url = `${ORIGIN}/pricing`;
	const ld = [
		{
			'@context': 'https://schema.org',
			'@type': 'WebPage',
			'@id': `${url}#page`,
			name: 'pricing · apexlinks',
			url,
			description:
				'apexlinks is free for browsing, listing and messaging, and takes no commission. credits, for the AI features, cost what the model costs and can be topped up from ₦100.',
			isPartOf: { '@id': `${ORIGIN}/#site` },
			about: { '@id': `${ORIGIN}/#org` }
		},
		{
			'@context': 'https://schema.org',
			'@type': 'Product',
			name: 'apexlinks credits',
			description: 'prepaid credits for the AI features on apexlinks, priced at cost',
			brand: { '@id': `${ORIGIN}/#org` },
			offers: {
				'@type': 'AggregateOffer',
				lowPrice: '100',
				highPrice: '1000',
				priceCurrency: 'NGN',
				url,
				availability: 'https://schema.org/InStock'
			}
		},
		breadcrumbs([
			['apexlinks', '/'],
			['pricing', '/pricing']
		])
	];
</script>

<Seo
	title="pricing · apexlinks is free, with no commission"
	description="browsing, listing and messaging on apexlinks are free and there is no commission on a sale. credits, only for the AI features, are charged at cost and can be topped up from ₦100."
	{ld}
/>

<article class="mx-auto w-full max-w-3xl space-y-8 py-6 text-[15px] leading-[1.75] text-ink-soft">
	<header>
		<h1 class="display text-[clamp(28px,5vw,42px)] text-ink">pricing</h1>
		<p class="mt-4 text-[16px] text-ink">
			using apexlinks is free. there is no subscription, no commission, and no fee to list.
		</p>
	</header>

	<section class="space-y-3">
		<h2 class="text-xl text-ink">free, for everything that matters</h2>
		<ul class="list-disc space-y-2 pl-5">
			<li>searching, browsing products, services, people and rooms</li>
			<li>creating an account, listing a product or service, and messaging people</li>
			<li>photos, files and chats between people</li>
		</ul>
		<p>
			apexlinks takes no cut of a sale. you agree price, payment and delivery with the other
			person, and the money never passes through the site.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl text-ink">credits, only for the AI features</h2>
		<p>
			the AI chat (the bot tab, and the voice options) runs on paid models, so it uses credits.
			you get <strong class="text-ink">₦5,400 of credits free every day</strong>, which is plenty
			for normal use. credits are charged at cost: a short answer is a fraction of a naira, and
			the balance shown in your account is the running total.
		</p>
		<p>
			if you run out, top up from your profile page in amounts of
			<strong class="text-ink">₦100, ₦500 or ₦1,000</strong>, paid by card through Paystack.
			credits don't expire. prices are in Nigerian naira (NGN).
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl text-ink">referrals</h2>
		<p>
			if someone you invite signs up and buys credits, you get 54% of what they bought back as
			credits.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl text-ink">questions</h2>
		<p>
			a charge that looks wrong? use the feedback button on any page, or write to
			<a class="text-accent underline underline-offset-2" href="/contact">contact</a>. the
			<a class="text-accent underline underline-offset-2" href="/terms">terms</a> and
			<a class="text-accent underline underline-offset-2" href="/privacy">privacy</a> pages cover
			the rest.
		</p>
	</section>
</article>
