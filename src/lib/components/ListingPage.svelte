<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import {
		ArrowLeft,
		ArrowRight,
		MapPin,
		Globe,
		Share2,
		Check,
		MessageCircle,
		Send
	} from '@lucide/svelte';
	import { photo_src } from '$lib/photo';
	import ListingCard from '$lib/components/ListingCard.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import { ORIGIN, SITE } from '$lib/seo';
	import { listing_path, noun } from '$lib/links';
	import { money } from '$lib/money';
	import type { ListingView } from '$lib/server/listings';

	let {
		l,
		user,
		form,
		waiting = 0,
		more = []
	}: {
		l: ListingView;
		user?: { id: string } | null;
		form?: { e?: string; told?: number } | null;
		waiting?: number;
		more?: ListingView[];
	} = $props();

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

	const photos = $derived((l.ph ?? []).map((id) => ORIGIN + photo_src(id)));
	const wa = $derived(
		l.wa
			? `https://wa.me/${l.wa}?text=${encodeURIComponent(`hi! I saw “${l.n}” on apexlinks: ${url}`)}`
			: ''
	);
	let at = $state(0);
	let telling = $state(false);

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
	image={photos[0]}
	ld={[
		l.k === 'p'
			? offer && {
					'@context': 'https://schema.org',
					'@type': 'Product',
					name: l.n,
					description: l.a,
					url,
					image: photos.length ? photos : `${ORIGIN}/og.png`,
					category: `${name}s`,
					dateModified: new Date(l.d).toISOString(),
					offers: {
						...offer,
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
					dateModified: new Date(l.d).toISOString(),
					...(photos.length && { image: photos }),
					...(l.pl && { areaServed: l.pl }),
					...(offer && { offers: { ...offer, availability: 'https://schema.org/InStock' } })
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

	{#if photos.length}
		<div class="space-y-2">
			<div
				class="gallery"
				onscroll={(e) => {
					const g = e.currentTarget;
					at = Math.round(g.scrollLeft / g.clientWidth);
				}}
			>
				{#each l.ph ?? [] as id, i (id)}
					<img
						src={photo_src(id)}
						alt={i ? '' : l.n}
						loading={i ? 'lazy' : 'eager'}
						fetchpriority={i ? 'auto' : 'high'}
						decoding="async"
					/>
				{/each}
			</div>
			{#if photos.length > 1}
				<div class="flex justify-center gap-1.5" aria-hidden="true">
					{#each photos as _, i (i)}<span class="dot" class:on={i === at}></span>{/each}
				</div>
			{/if}
		</div>
	{/if}

	<header class="space-y-3">
		<div class="eyebrow">{name}</div>
		<h1 class="h1 break-words">{l.n}</h1>
		{#if price}<p class="text-2xl text-ink tabular-nums">{price}</p>
		{:else}<p class="text-sm text-mute">no price listed. ask in a message.</p>{/if}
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

	{#if mine && (!price || !photos.length)}
		<p class="card p-4 text-sm text-ink-soft">
			add {[!photos.length && 'photos', !price && 'a price'].filter(Boolean).join(' and ')} so buyers
			message you. <a class="text-accent underline" href="/new?i={l.i}">edit listing</a>
		</p>
	{/if}

	{#if form?.e}<p class="text-sm text-danger" role="alert">{form.e}</p>{/if}

	{#if mine && (waiting || form?.told !== undefined)}
		<section class="card asked flex flex-wrap items-center justify-between gap-4 p-6">
			{#if form?.told !== undefined}
				<p class="text-base">
					{form.told
						? `sent to ${form.told} ${form.told === 1 ? 'person' : 'people'}. replies land in your chats.`
						: 'nobody new is waiting right now.'}
				</p>
				{#if form.told}<a class="btn min-h-11" href="/chats">open chats</a>{/if}
			{:else}
				<div class="space-y-1">
					<p class="text-base text-ink">
						{waiting}
						{waiting === 1 ? 'person' : 'people'} asked for this.
					</p>
					<p class="text-sm text-ink-soft">send them your listing. they get it as a message.</p>
				</div>
				<form
					method="POST"
					action="?/tell"
					use:enhance={() => {
						telling = true;
						return async ({ update }) => {
							await update();
							telling = false;
						};
					}}
				>
					<input type="hidden" name="i" value={l.i} />
					<button class="btn btn-amber min-h-11" disabled={telling}
						><Send size={15} /> {telling ? 'sending…' : `send to ${waiting}`}</button
					>
				</form>
			{/if}
		</section>
	{/if}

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
			<div class="flex flex-wrap gap-2">
				{#if wa}
					<a class="btn btn-amber min-h-11" href={wa} target="_blank" rel="noopener"
						><MessageCircle size={16} /> WhatsApp</a
					>
				{/if}
				<a class="btn min-h-11 {wa ? '' : 'btn-amber'}" href={chat}
					>message @{l.h} <ArrowRight size={16} /></a
				>
			</div>
		{/if}
	</footer>

	{#if more.length}
		<section class="space-y-3">
			<div class="flex items-baseline justify-between">
				<h2 class="eyebrow">more {name}s to message</h2>
				<a class="text-[12.5px] text-ink-soft hover:text-accent" href={base}>all {name}s</a>
			</div>
			<ul class="grid gap-2.5 sm:grid-cols-2">
				{#each more as m (m.i)}
					<li><ListingCard l={m} /></li>
				{/each}
			</ul>
		</section>
	{/if}
</article>

<style>
	.gallery {
		display: flex;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		border-radius: 18px;
		background: var(--color-panel);
		scrollbar-width: none;
	}
	.gallery::-webkit-scrollbar {
		display: none;
	}
	.gallery img {
		flex: none;
		width: 100%;
		aspect-ratio: 4 / 3;
		max-height: 70vh;
		object-fit: contain;
		scroll-snap-align: center;
	}
	.dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--color-line-2);
		transition: background 0.2s;
	}
	.dot.on {
		background: var(--color-accent);
	}
	.asked {
		border-color: var(--color-accent);
	}
</style>
