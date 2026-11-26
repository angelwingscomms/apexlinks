<script lang="ts">
	import Listings from '$lib/components/Listings.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import { ORIGIN } from '$lib/seo';
	let { data, form } = $props();
</script>

<Seo
	title="products made and sold by real people · apexlinks"
	description="browse products people make and sell on apexlinks: handmade goods, food, art, gadgets and more. search by what you need, message the maker directly, or list your own for free."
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
		}
	]}
/>

<Listings
	{data}
	{form}
	base="/products"
	noun="product"
	intro="things people make and sell. describe what you need, then message the maker. list yours free."
/>
