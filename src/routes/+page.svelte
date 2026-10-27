<script lang="ts">
	import { onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import Chatbot from '$lib/components/Chatbot.svelte';
	let { data } = $props();

	onMount(async () => {
		if (data.user) return;
		const r = await fetch('/api/auth/device', { method: 'POST' }).catch(() => null);
		if (r?.ok) await invalidateAll();
	});
</script>

<svelte:head>
	<title>red — talk to red</title>
	<meta
		name="description"
		content="talk to red. it gets to know you and helps you find your people. discover services from people on red."
	/>
	<link rel="canonical" href="{data.o}/" />
	<meta property="og:title" content="red — talk to red" />
	<meta
		property="og:description"
		content="a conversation that gets to know you. find your people and what they can do."
	/>
	<meta property="og:url" content="{data.o}/" />
	<meta property="og:image" content="{data.o}/icons/icon-512-maskable.png" />
</svelte:head>

<Chatbot data={{ about: data.about }} signed_in={!!data.user} />
