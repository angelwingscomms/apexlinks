<script lang="ts">
	import ListingPage from '$lib/components/ListingPage.svelte';
	let { data } = $props();
</script>

<ListingPage l={data.l} noun="service" user={data.user} />
