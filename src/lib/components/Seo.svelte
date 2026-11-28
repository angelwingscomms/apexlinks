<script lang="ts">
	import { page } from '$app/state';
	import { SITE, ORIGIN, OG_IMAGE, ld as json_ld } from '$lib/seo';

	// every public page's head: one title, one description, one canonical, and the cards that
	// show when a link is shared. `path` defaults to the current path without its query.
	let {
		title,
		description,
		path = page.url.pathname,
		type = 'website',
		image = OG_IMAGE,
		noindex = false,
		ld = []
	}: {
		title: string;
		description: string;
		path?: string;
		type?: 'website' | 'article' | 'product';
		image?: string;
		noindex?: boolean;
		ld?: unknown[];
	} = $props();

	const url = $derived(ORIGIN + path);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	{#if noindex}
		<meta name="robots" content="noindex" />
	{:else}
		<link rel="canonical" href={url} />
		<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
	{/if}
	<meta property="og:type" content={type} />
	<meta property="og:site_name" content={SITE} />
	<meta property="og:locale" content="en_US" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={url} />
	<meta property="og:image" content={image} />
	{#if image === OG_IMAGE}
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
	{/if}
	<meta property="og:image:alt" content="{SITE}: {title}" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={image} />
	{#each ld as o, i (i)}
		{@html json_ld(o)}
	{/each}
</svelte:head>
