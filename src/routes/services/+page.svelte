<script lang="ts">
	import Listings from '$lib/components/Listings.svelte';
	let { data, form } = $props();
</script>

<svelte:head>
	<link rel="canonical" href="https://red9.me/services" />
	<title>red — services</title>
	<meta
		name="description"
		content="find someone who can help. offer what you do and talk directly on red."
	/>
</svelte:head>

<Listings
	{data}
	{form}
	base="/services"
	noun="service"
	intro="find someone who can help. offer what you do."
/>
