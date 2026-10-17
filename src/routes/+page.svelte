<script lang="ts">
	import { ArrowRight } from '@lucide/svelte';
	import Talk from '$lib/components/Talk.svelte';

	let {
		data
	}: {
		data: {
			o: string;
			g: boolean;
			user?: { id: string; username: string } | null;
			about: string;
			gender: string;
		};
	} = $props();

	const ld = $derived(
		JSON.stringify([
			{
				'@context': 'https://schema.org',
				'@type': 'WebSite',
				name: 'red',
				url: data.o + '/',
				description:
					'meet people who get you — one-tap voice or video talks, posts, people search and games.'
			},
			{
				'@context': 'https://schema.org',
				'@type': 'WebApplication',
				name: 'red',
				url: data.o + '/',
				applicationCategory: 'SocialApplication',
				operatingSystem: 'Any',
				offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
			}
		])
	);

	const TITLE = 'red — meet people who get you';
	const DESC =
		'one tap to a voice or video talk with someone picked by how you see things. tell red who you are, or let it get to know you. free gender filter, no signup.';

	const more = [
		[
			'/chatbot',
			'let red get to know you',
			'talk for a while. red asks about you and writes who you are, so it can find people like you.'
		],
		[
			'/board',
			'read what people feel',
			'post anonymously, then search by feeling or find posts that sound like you.'
		],
		['/find', 'find your people', 'search people by how they see things, then message them.'],
		[
			'/chats',
			'games that go deeper',
			'truth or dare, never have i ever, and closer: questions that go a little deeper each time.'
		]
	];
</script>

<svelte:head>
	<title>{TITLE}</title>
	<meta name="description" content={DESC} />
	<link rel="canonical" href="{data.o}/" />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="red" />
	<meta property="og:title" content={TITLE} />
	<meta property="og:description" content={DESC} />
	<meta property="og:url" content="{data.o}/" />
	<meta property="og:image" content="{data.o}/icons/icon-512-maskable.png" />
	<meta name="twitter:card" content="summary" />
	<meta name="twitter:title" content={TITLE} />
	<meta name="twitter:description" content={DESC} />
	{@html '<script type="application/ld+json">' + ld + '</script>'}
</svelte:head>

<Talk {data} />

<div class="mx-auto mt-16 grid w-full max-w-[720px] gap-2 pb-10 sm:grid-cols-2">
	{#each more as [href, title, line] (href)}
		<a class="card group flex flex-col gap-1.5" {href}>
			<span class="font-display text-[17px] transition-colors duration-300 group-hover:text-accent"
				>{title}</span
			>
			<p class="text-[13px] leading-[1.55] text-ink-soft">{line}</p>
		</a>
	{/each}
	{#if data.g}
		<a
			class="flex items-center gap-1.5 text-[13px] text-mute transition-colors hover:text-ink"
			href="/blog">read the guides <ArrowRight size={13} /></a
		>
	{/if}
</div>
