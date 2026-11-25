<script lang="ts">
	import Listings from '$lib/components/Listings.svelte';
	let { data, form } = $props();
</script>

<svelte:head>
	<link rel="canonical" href="https://apexlinks.org/products" />
	<title>apexlinks — products</title>
	<meta
		name="description"
		content="find something made or sold by someone on apexlinks. list what you make or sell."
	/>
</svelte:head>

<Listings
	{data}
	{form}
	base="/products"
	noun="product"
	intro="find something made or sold by someone here. list what you make or sell."
/>
