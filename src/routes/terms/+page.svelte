<script lang="ts">
	import Seo from '$lib/components/Seo.svelte';
	import { ORIGIN, breadcrumbs } from '$lib/seo';

	const ld = [
		{
			'@context': 'https://schema.org',
			'@type': 'WebPage',
			'@id': `${ORIGIN}/terms#page`,
			name: 'terms · apexlinks',
			url: `${ORIGIN}/terms`,
			isPartOf: { '@id': `${ORIGIN}/#site` },
			about: { '@id': `${ORIGIN}/#org` }
		},
		breadcrumbs([
			['apexlinks', '/'],
			['terms', '/terms']
		])
	];
</script>

<Seo
	title="terms · apexlinks"
	description="who can use apexlinks, what is not allowed, how deals work, what you can expect from others, and how we handle disputes and removal."
	{ld}
/>

<section class="mx-auto max-w-3xl space-y-4 py-6 text-ink-soft">
	<h1 class="h1 text-ink">terms</h1>
	<p>you must be 18 or older to use apexlinks.</p>
	<h2 class="pt-3 text-lg text-ink">not allowed</h2>
	<p>
		scams, stolen or counterfeit goods, weapons, illegal drugs, sexual services or content,
		anything involving children in a sexual way, harassment, hate, impersonation, spam, and
		anything else that is against the law where you or the other person are.
	</p>
	<h2 class="pt-3 text-lg text-ink">deals</h2>
	<p>
		listing is free and apexlinks takes no cut of your sales. you agree price, payment and delivery
		with each other. apexlinks is not a party to the deal, does not hold your money, and does not
		check or guarantee people or listings.
	</p>
	<h2 class="pt-3 text-lg text-ink">your content</h2>
	<p>
		what you post stays yours. you let us show it so apexlinks can work. we may remove listings,
		rooms or accounts that break these terms.
	</p>
	<h2 class="pt-3 text-lg text-ink">reporting</h2>
	<p>
		use the feedback button at the top of any page. it is not an emergency service. in danger, call
		your local emergency number.
	</p>
</section>
