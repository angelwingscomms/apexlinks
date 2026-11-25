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
	<title>talk to apexlinks — let the ai write your card</title>
	<meta
		name="description"
		content="talk to the apexlinks ai. it asks about you and writes what you are into, so it can find your people."
	/>
</svelte:head>

<div class="mx-auto w-full max-w-3xl">
	<Chatbot data={{ about: data.about }} signed_in={!!data.user} />
</div>
