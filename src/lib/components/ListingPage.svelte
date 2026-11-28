<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { ArrowLeft, ArrowRight, MapPin, Globe, Share2, Check } from '@lucide/svelte';
	import Seo from '$lib/components/Seo.svelte';
	import { ORIGIN, SITE } from '$lib/seo';
	import { listing_path, noun } from '$lib/links';
	import { money } from '$lib/money';
	import type { ListingView } from '$lib/server/listings';

	let {
		l,
		user,
		form
	}: { l: ListingView; user?: { id: string } | null; form?: { e?: string } | null } = $props();

	const name = $derived(noun(l.k));
	const base = $derived(`/${name}s`);
	const url = $derived(ORIGIN + listing_path(l));
	const price = $derived(l.pa !== undefined && l.cu ? money(l.pa, l.cu) : '');
	const desc = $derived(l.a.replace(/\s+/g, ' ').slice(0, 155));
	const offer = $derived(
		l.pa !== undefined && l.cu
			? { '@type': 'Offer', price: String(l.pa), priceCurrency: l.cu, url }
			: null
	);
	const seller = $derived({ '@type': 'Person', name: `@${l.h}`, url: `${ORIGIN}/@${l.h}` });
	const listed = $derived(new Date(l.d).toISOString().slice(0, 10));
	const mine = $derived(user?.id === l.u);
	const chat = $derived(
		user
			? resolve('/@chat/[username]', { username: l.h })
			: `/login?next=${encodeURIComponent(listing_path(l))}`
	);

	let copied = $state(false);
	async function share() {
		try {
			if (navigator.share) return await navigator.share({ title: l.n, url });
			await navigator.clipboard.writeText(url);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {}
	}
</script>

<Seo
	title="{l.n}{price ? ` · ${price}` : ''}{l.pl ? ` · ${l.pl}` : ''} · {SITE}"
	description={desc}
	type={l.k === 'p' ? 'product' : 'website'}
	ld={[
		l.k === 'p'
			? offer && {
					'@context': 'https://schema.org',
					'@type': 'Product',
					name: l.n,
					description: l.a,
					url,
					image: `${ORIGIN}/og.png`,
					offers: { ...offer, availability: 'https://schema.org/InStock', seller }
				}
			: {
					'@context': 'https://schema.org',
					'@type': 'Service',
					name: l.n,
					description: l.a,
					url,
					provider: seller,
					...(l.pl && { areaServed: l.pl }),
					...(offer && { offers: offer })
				},
		{
			'@context': 'https://schema.org',
			'@type': 'BreadcrumbList',
			itemListElement: [
				{ '@type': 'ListItem', position: 1, name: SITE, item: `${ORIGIN}/` },
				{ '@type': 'ListItem', position: 2, name: `${name}s`, item: ORIGIN + base },
				{ '@type': 'ListItem', position: 3, name: l.n, item: url }
			]
		}
	].filter(Boolean)}
/>

<article class="mx-auto max-w-3xl space-y-8 py-4">
	<nav class="flex items-center justify-between gap-3" aria-label="breadcrumb">
		<a
			class="inline-flex min-h-11 items-center gap-1.5 text-sm text-ink-soft hover:text-ink"
			href={base}><ArrowLeft size={15} /> all {name}s</a
		>
		<button class="btn min-h-11" onclick={share}>
			{#if copied}<Check size={15} /> link copied{:else}<Share2 size={15} /> share{/if}
		</button>
	</nav>

	<header class="space-y-3">
		<div class="eyebrow">{name}</div>
		<h1 class="h1 break-words">{l.n}</h1>
		{#if price}<p class="text-2xl text-ink tabular-nums">{price}</p>{/if}
		<p class="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
			{#if l.pl}<span class="inline-flex items-center gap-1.5"><MapPin size={14} />{l.pl}</span
				>{/if}
			{#if l.r}<span class="inline-flex items-center gap-1.5 text-accent"
					><Globe size={14} />{l.k === 'p' ? 'ships, or online' : 'works remotely'}</span
				>{/if}
		</p>
	</header>

	<p class="max-w-prose whitespace-pre-wrap break-words text-base leading-relaxed text-ink-soft">
		{l.a}
	</p>

	{#if form?.e}<p class="text-sm text-danger" role="alert">{form.e}</p>{/if}

	<footer class="card flex flex-wrap items-center justify-between gap-4 p-6">
		<div class="space-y-1">
			<div class="text-sm text-mute">{l.k === 'p' ? 'sold by' : 'offered by'}</div>
			<a class="text-base text-ink underline underline-offset-4" href="/@{l.h}">@{l.h}</a>
			<div class="text-xs text-mute">listed <time datetime={listed}>{listed}</time></div>
		</div>
		{#if mine}
			<div class="flex flex-wrap gap-2">
				<a class="btn min-h-11" href="/new?i={l.i}">edit</a>
				<form
					method="POST"
					action="?/remove"
					use:enhance={({ cancel }) => {
						if (!confirm(`remove this ${name}?`)) cancel();
					}}
				>
					<input type="hidden" name="i" value={l.i} />
					<button class="btn min-h-11" type="submit">remove</button>
				</form>
			</div>
		{:else}
			<a class="btn btn-amber min-h-11" href={chat}>message @{l.h} <ArrowRight size={16} /></a>
		{/if}
	</footer>
</article>
