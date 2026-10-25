<script lang="ts">
	import Talk from '$lib/components/Talk.svelte';
	let { data } = $props();
</script>

<svelte:head>
	<title>red — talk to someone</title>
	<meta
		name="description"
		content="one tap to a voice or video talk with someone who sees things like you."
	/>
</svelte:head>

<Talk {data} />
