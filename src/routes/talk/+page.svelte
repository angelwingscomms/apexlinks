<script lang="ts">
	import { page } from '$app/stores';
	import Talk from '$lib/components/Talk.svelte';

	let { data } = $props();

	let origin = $derived($page.url?.origin ?? '');
</script>

<svelte:head>
	<title>red — talk to someone who gets it</title>
	<meta
		name="description"
		content="press one button and you are talking to someone picked by what you are into, not by luck. voice only, no profile to perform for."
	/>
	<link rel="canonical" href="{origin}/talk" />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="red" />
	<meta property="og:title" content="red — talk to someone who gets it" />
	<meta
		property="og:description"
		content="an omegle alternative that matches you by what you are into, not by luck. voice first, no signup wall before you talk."
	/>
	<meta property="og:url" content="{origin}/talk" />
	<meta property="og:image" content="{origin}/icons/icon-512-maskable.png" />
	<meta name="twitter:card" content="summary" />
	<meta name="twitter:title" content="red — talk to someone who gets it" />
	<meta
		name="twitter:description"
		content="an omegle alternative that matches you by what you are into — voice first, no signup wall."
	/>
</svelte:head>

<Talk {data} />
