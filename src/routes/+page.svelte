<script lang="ts">
	import { onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import Chatbot from '$lib/components/Chatbot.svelte';
	import Talk from '$lib/components/Talk.svelte';
	let { data } = $props();
	let choice = $state<'ai' | 'people'>('people');

	onMount(async () => {
		if (data.user || data.talk) return;
		const r = await fetch('/api/auth/device', { method: 'POST' }).catch(() => null);
		if (r?.ok) await invalidateAll();
	});
</script>

<svelte:head>
	<title>red — talk to someone</title>
	<meta name="description" content="talk to a friendly ai or meet someone new on red." />
	<link rel="canonical" href="{data.o}/" />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="red" />
	<meta name="twitter:card" content="summary" />
	<meta property="og:title" content="red — talk to someone" />
	<meta property="og:description" content="talk to a friendly ai or meet someone new on red." />
	<meta property="og:url" content="{data.o}/" />
	<meta property="og:image" content="{data.o}/icons/icon-512-maskable.png" />
	{@html `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', provider: { '@type': 'Organization', name: 'red', url: 'https://red9.me/' }, name: 'red', url: 'https://red9.me/', description: 'meet people through voice or video and chat with a friendly ai.', applicationCategory: 'SocialNetworkingApplication', operatingSystem: 'Any' }).replace(/</g, '\u003c')}</script>`}
</svelte:head>

<div class="mx-auto w-full max-w-3xl">
	<div class="grid grid-cols-2 gap-2" role="group" aria-label="choose who to talk to">
		<button
			class="btn min-h-11 {choice === 'people' ? 'btn-amber' : ''}"
			aria-pressed={choice === 'people'}
			onclick={() => (choice = 'people')}>meet someone</button
		>
		<button
			class="btn min-h-11 {choice === 'ai' ? 'btn-amber' : ''}"
			aria-pressed={choice === 'ai'}
			onclick={() => (choice = 'ai')}>chat with ai</button
		>
	</div>
	{#if choice === 'ai'}
		<Chatbot data={{ about: data.about }} signed_in={!!data.user} />
	{:else}
		<Talk {data} />
	{/if}
</div>
