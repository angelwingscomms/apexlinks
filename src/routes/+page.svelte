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
	<title>apexlinks — meet people by what they are into</title>
	<meta name="description" content="talk to a friendly ai on apexlinks." />
	<link rel="canonical" href="{data.o}/" />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="apexlinks" />
	<meta name="twitter:card" content="summary" />
	<meta property="og:title" content="apexlinks — meet people by what they are into" />
	<meta property="og:description" content="talk to a friendly ai on apexlinks." />
	<meta property="og:url" content="{data.o}/" />
	<meta property="og:image" content="{data.o}/icons/icon-512-maskable.png" />
	{@html `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', provider: { '@type': 'Organization', name: 'apexlinks', url: 'https://apexlinks.org/' }, name: 'apexlinks', url: 'https://apexlinks.org/', description: 'talk to a friendly ai on apexlinks.', applicationCategory: 'SocialNetworkingApplication', operatingSystem: 'Any' }).replace(/</g, '<')}</script>`}
</svelte:head>

<div class="mx-auto w-full max-w-3xl">
	<Chatbot data={{ about: data.about }} signed_in={!!data.user} />
</div>
