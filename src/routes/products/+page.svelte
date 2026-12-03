<script lang="ts">
	import Listings from '$lib/components/Listings.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import { ORIGIN, breadcrumbs } from '$lib/seo';
	let { data } = $props();
</script>

<Seo
	title="products · apexlinks"
	description="browse things people make and sell on apexlinks — handmade goods, food, art, gadgets and more. message sellers directly or list your own for free."
	ld={[
		{
			'@context': 'https://schema.org',
			'@type': 'CollectionPage',
			name: 'products on apexlinks',
			url: `${ORIGIN}/products`,
			mainEntity: {
				'@type': 'ItemList',
				itemListElement: data.l.map((l, i) => ({
					'@type': 'ListItem',
					position: i + 1,
					url: `${ORIGIN}/products/${l.i}`,
					name: l.n
				}))
			}
		},
		breadcrumbs([
			['apexlinks', '/'],
			['products', '/products']
		])
	]}
/>

<Listings
	{data}
	k="p"
	intro="browse things people make and sell, message them directly, or list your own for free."
/>
