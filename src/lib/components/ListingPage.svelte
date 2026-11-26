<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowLeft, ArrowRight } from '@lucide/svelte';
	import Seo from '$lib/components/Seo.svelte';
	import { ORIGIN, SITE, price_offer } from '$lib/seo';
	import type { ListingView } from '$lib/server/listings';

	let {
		l,
		noun,
		user
	}: { l: ListingView; noun: 'product' | 'service'; user?: { id: string } | null } = $props();

	const base = $derived(`/${noun}s` as const);
	const url = $derived(`${ORIGIN}${base}/${l.i}`);
	const desc = $derived(l.a.replace(/\s+/g, ' ').slice(0, 155));
	const offer = $derived(price_offer(l.p));
	const seller = $derived({ '@type': 'Person', name: `@${l.h}`, url: `${ORIGIN}/@${l.h}` });
	const listed = $derived(new Date(l.d).toISOString().slice(0, 10));
	const chat = $derived(
		user
			? resolve('/@chat/[username]', { username: l.h })
			: `/login?next=${encodeURIComponent(`${base}/${l.i}`)}`
	);
</script>

<Seo
	title="{l.n}{l.p ? ` · ${l.p}` : ''} · {SITE}"
	description={desc}
	type={noun === 'product' ? 'product' : 'website'}
	ld={[
		noun === 'product'
			? offer && {
					'@context': 'https://schema.org',
					'@type': 'Product',
					name: l.n,
					description: l.a,
					url,
					image: `${ORIGIN}/og.png`,
					offers: {
						'@type': 'Offer',
						...offer,
						url,
						availability: 'https://schema.org/InStock',
						seller
					}
				}
			: {
					'@context': 'https://schema.org',
					'@type': 'Service',
					name: l.n,
					description: l.a,
					url,
					provider: seller,
					...(offer ? { offers: { '@type': 'Offer', ...offer, url } } : {})
				},
		{
			'@context': 'https://schema.org',
			'@type': 'BreadcrumbList',
			itemListElement: [
				{ '@type': 'ListItem', position: 1, name: SITE, item: `${ORIGIN}/` },
				{ '@type': 'ListItem', position: 2, name: `${noun}s`, item: ORIGIN + base },
				{ '@type': 'ListItem', position: 3, name: l.n, item: url }
			]
		}
	].filter(Boolean)}
/>

<article class="mx-auto max-w-3xl space-y-8 py-4">
	<nav aria-label="breadcrumb">
		<a
			class="inline-flex min-h-11 items-center gap-1.5 text-sm text-ink-soft hover:text-ink"
			href={base}><ArrowLeft size={15} /> all {noun}s</a
		>
	</nav>

	<header class="space-y-3">
		<div class="eyebrow">{noun}</div>
		<h1 class="h1 break-words">{l.n}</h1>
		{#if l.p}<p class="text-xl text-ink tabular-nums">{l.p}</p>{/if}
	</header>

	<p class="max-w-prose whitespace-pre-wrap break-words text-base leading-relaxed text-ink-soft">
		{l.a}
	</p>

	<footer class="card flex flex-wrap items-center justify-between gap-4 p-6">
		<div class="space-y-1">
			<div class="text-sm text-mute">{noun === 'product' ? 'sold by' : 'offered by'}</div>
			<a class="text-base text-ink underline underline-offset-4" href="/@{l.h}">@{l.h}</a>
			<div class="text-xs text-mute">listed <time datetime={listed}>{listed}</time></div>
		</div>
		{#if user?.id !== l.u}
			<a class="btn btn-amber min-h-11" href={chat}>message @{l.h} <ArrowRight size={16} /></a>
		{/if}
	</footer>
</article>
