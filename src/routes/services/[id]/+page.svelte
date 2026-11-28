<script lang="ts">
	import ListingPage from '$lib/components/ListingPage.svelte';
	let { data, form } = $props();
</script>

<ListingPage
	l={data.l}
	user={data.user}
	waiting={data.waiting}
	form={form as { e?: string; told?: number } | null}
/>
