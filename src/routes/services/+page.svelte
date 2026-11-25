<script lang="ts">
	import Listings from '$lib/components/Listings.svelte';
	let { data, form } = $props();
</script>

<svelte:head>
	<link rel="canonical" href="https://apexlinks.org/services" />
	<title>apexlinks — services</title>
	<meta
		name="description"
		content="find someone who can help. offer what you do and talk directly on apexlinks."
	/>
</svelte:head>

<Listings
	{data}
	{form}
	base="/services"
	noun="service"
	intro="find someone who can help. offer what you do."
/>
