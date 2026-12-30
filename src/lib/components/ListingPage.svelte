<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import {
		ArrowLeft,
		ArrowRight,
		MapPin,
		Globe,
		Plus,
		Share2,
		Check,
		MessageCircle,
		Send
	} from '@lucide/svelte';
	import { on_broken, photo_src } from '$lib/photo';
	import ListingCard from '$lib/components/ListingCard.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import ShopLink from '$lib/components/ShopLink.svelte';
	import Stock from '$lib/components/Stock.svelte';
	import { ORIGIN, SITE, clip } from '$lib/seo';
	import { listing_path, noun } from '$lib/links';
	import { money, price_label } from '$lib/money';
	import { COLOURS, price_from, price_of, sold_out } from '$lib/options';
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
	const price = $derived(price_label(l));
	const desc = $derived(
		l.a.replace(/\s+/g, ' ').slice(0, 155) ||
			`${l.n}, ${l.k === 'p' ? 'sold' : 'offered'} by @${l.h}`
	);
	// the name is the only part that can be long: keep the price and place, and cut the
	// name so the whole title stays inside the ~60 characters search results show.
	const seo_title = $derived.by(() => {
		const tail = ` · ${SITE}`;
		const extra = [price, l.pl].filter(Boolean).join(' · ');
		const room = 60 - tail.length - (extra ? extra.length + 3 : 0);
		return clip(l.n, Math.max(room, 16)) + (extra ? ` · ${extra}` : '') + tail;
	});
	const offer = $derived.by(() => {
		const from = price_from(l);
		if (!from || !l.cu) return null;
		const base = { priceCurrency: l.cu, url };
		if (!from.from) return { '@type': 'Offer', price: String(from.pa), ...base };
		const all = (l.sz ?? []).map((s) => price_of(l, s)).filter((p) => p !== undefined);
		return {
			'@type': 'AggregateOffer',
			lowPrice: String(from.pa),
			highPrice: String(Math.max(...all)),
			offerCount: all.length,
			...base
		};
	});
	const gone = $derived(sold_out(l));
	const seller = $derived({ '@type': 'Person', name: `@${l.h}`, url: `${ORIGIN}/@${l.h}` });
	const listed = $derived(new Date(l.d).toISOString().slice(0, 10));
	const mine = $derived(user?.id === l.u);

	// what the buyer tapped; one tap on it again lets it go
	let size = $state('');
	let colour = $state('');
	const picked_out = $derived(sold_out(l, size, colour));
	const now = $derived.by(() => {
		const p = price_of(l, size);
		return size && p !== undefined && l.cu ? money(p, l.cu) : price;
	});
	// the seller reads what is wanted without asking back
	const words = $derived.by(() => {
		if (gone || picked_out) {
			const what = [l.n, size && `size ${size}`, colour].filter(Boolean).join(', ');
			return `hi! is this coming back? ${what}\n${url}`;
		}
		if (!size && !colour) return `hi! I saw “${l.n}” on apexlinks: ${url}`;
		const what = [l.n, size && `size ${size}`, colour, now].filter(Boolean).join(', ');
		return `hi! I want this: ${what}\n${url}`;
	});
	const chatPath = $derived(
		resolve('/@chat/[username]', { username: l.h }) +
			(size || colour ? `?text=${encodeURIComponent(words)}` : '')
	);
	const chat = $derived(user ? chatPath : `/login?next=${encodeURIComponent(chatPath)}`);

	function linkify(text: string): { text: string; href?: string }[] {
		const parts: { text: string; href?: string }[] = [];
		const re = /https?:\/\/[^\s<>"']+/g;
		let last = 0;
		for (const m of text.matchAll(re)) {
			const idx = m.index ?? 0;
			if (idx > last) parts.push({ text: text.slice(last, idx) });
			let url = m[0];
			let trail = '';
			while (/[.,;:!?)]$/.test(url)) {
				trail = url.slice(-1) + trail;
				url = url.slice(0, -1);
			}
			parts.push({ text: url, href: url });
			if (trail) parts.push({ text: trail });
			last = idx + m[0].length;
		}
		if (last < text.length) parts.push({ text: text.slice(last) });
		return parts;
	}
	const descParts = $derived(linkify(l.a));

	let broken = $state<string[]>([]);
	const ph = $derived((l.ph ?? []).filter((id) => !broken.includes(id)));
	const photos = $derived((l.ph ?? []).map((id) => ORIGIN + photo_src(id)));
	const wa = $derived(l.wa ? `https://wa.me/${l.wa}?text=${encodeURIComponent(words)}` : '');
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
	title={seo_title}
	description={desc}
	type={l.k === 'p' ? 'product' : 'website'}
	image={photos[0]}
	ld={[
		l.k === 'p'
			? offer && {
					'@context': 'https://schema.org',
					'@type': 'Product',
					name: l.n,
					description: desc,
					url,
					image: photos.length ? photos : `${ORIGIN}/og.png`,
					category: `${name}s`,
					dateModified: new Date(l.d).toISOString(),
					offers: {
						...offer,
						availability: `https://schema.org/${gone ? 'OutOfStock' : 'InStock'}`,
						seller
					}
				}
			: {
					'@context': 'https://schema.org',
					'@type': 'Service',
					name: l.n,
					description: desc,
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

{#snippet choose(
	what: 'size' | 'colour',
	list: string[] | undefined,
	on: string,
	set: (v: string) => void
)}
	{#if list?.length}
		<div class="space-y-2">
			<p class="text-sm text-ink-soft">{what}</p>
			<div class="flex flex-wrap gap-2">
				{#each list as v (v)}
					{@const none = what === 'size' ? sold_out(l, v, colour) : sold_out(l, size, v)}
					<button
						type="button"
						class="pick"
						class:gone={none}
						aria-pressed={on === v}
						aria-label={none ? `${v}, sold out` : v}
						onclick={() => set(on === v ? '' : v)}
						>{#if what === 'colour' && COLOURS[v]}<i style="background:{COLOURS[v]}"
							></i>{/if}{v}</button
					>
				{/each}
			</div>
		</div>
	{/if}
{/snippet}

{#snippet share_btn()}
	<button class="btn min-h-11" onclick={share}>
		{#if copied}<Check size={15} /> link copied{:else}<Share2 size={15} /> share{/if}
	</button>
{/snippet}

<article class="mx-auto max-w-3xl space-y-8 sm:py-4">
	<nav class="max-sm:hidden" aria-label="breadcrumb">
		<a
			class="inline-flex min-h-11 items-center gap-1.5 text-sm text-ink-soft hover:text-ink"
			href={base}><ArrowLeft size={15} /> all {name}s</a
		>
	</nav>

	{#if ph.length}
		<div class="space-y-2">
			<div
				class="gallery"
				onscroll={(e) => {
					const g = e.currentTarget;
					at = Math.round(g.scrollLeft / g.clientWidth);
				}}
			>
				{#each ph as id, i (id)}
					<img
						use:on_broken={() => (broken = [...broken, id])}
						src={photo_src(id)}
						alt={i ? '' : l.n}
						loading={i ? 'lazy' : 'eager'}
						fetchpriority={i ? 'auto' : 'high'}
						decoding="async"
					/>
				{/each}
			</div>
			{#if ph.length > 1}
				<div class="flex justify-center gap-1.5" aria-hidden="true">
					{#each ph as _, i (i)}<span class="dot" class:on={i === at}></span>{/each}
				</div>
			{/if}
		</div>
	{/if}

	<header class="space-y-3">
		<div class="eyebrow">{name}</div>
		<h1 class="h1 break-words">{l.n}</h1>
		{#if price}<p class="text-2xl text-ink tabular-nums">
				{now}{#if gone}<span class="ml-3 text-base text-mute">sold out</span>{/if}
			</p>
		{:else if gone}<p class="text-base text-mute">sold out</p>
		{:else}<p class="text-sm text-mute">no price listed. ask in a message.</p>{/if}
		<p class="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
			{#if l.pl}<span class="inline-flex items-center gap-1.5"><MapPin size={14} />{l.pl}</span
				>{/if}
			{#if l.r}<span class="inline-flex items-center gap-1.5 text-accent"
					><Globe size={14} />{l.k === 'p' ? 'ships, or online' : 'works remotely'}</span
				>{/if}
		</p>
		{#if !mine && (l.sz || l.cl)}
			<div class="space-y-4 pt-2">
				{@render choose('size', l.sz, size, (v) => (size = v))}
				{@render choose('colour', l.cl, colour, (v) => (colour = v))}
			</div>
		{/if}
		{#if mine}
			<div class="space-y-3 pt-3">
				<p class="text-sm text-ink-soft">it’s in your shop. send this link to anyone:</p>
				<ShopLink name={l.h} />
				<div class="flex flex-wrap gap-2">
					<a class="btn min-h-11" href="/new?k={l.k}"><Plus size={16} /> add another</a>
					<a class="btn min-h-11" href="/@{l.h}">see your shop</a>
					{@render share_btn()}
				</div>
			</div>
			{#if l.k === 'p'}<div class="pt-4">
					{#key l.i}<Stock {l} id={l.i} />{/key}
				</div>{/if}
		{:else}
			<div class="flex flex-wrap gap-2 pt-2">
				{#if wa}
					<a class="btn btn-amber min-h-11" href={wa} target="_blank" rel="noopener noreferrer"
						><MessageCircle size={16} />
						{picked_out ? 'ask on whatsapp' : size || colour ? 'order on whatsapp' : 'whatsapp'}</a
					>
				{/if}
				<a class="btn min-h-11 {wa ? '' : 'btn-amber'}" href={chat}
					>message @{l.h} <ArrowRight size={16} /></a
				>
				{@render share_btn()}
			</div>
		{/if}
	</header>

	{#if l.a}<p
			class="max-w-prose whitespace-pre-wrap break-words text-base leading-relaxed text-ink-soft"
		>
			{#each descParts as part}
				{#if part.href}
					<a
						href={part.href}
						target="_blank"
						rel="noopener noreferrer"
						class="text-accent underline underline-offset-2">{part.text}</a
					>
				{:else}{part.text}{/if}
			{/each}
		</p>{/if}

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
		<div class="min-w-0 space-y-1">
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
			<div class="flex items-center justify-between">
				<h2 class="eyebrow">more {name}s to message</h2>
				<a
					class="inline-flex min-h-11 items-center text-[12.5px] text-ink-soft hover:text-accent"
					href={base}>all {name}s</a
				>
			</div>
			<ul class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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
		aspect-ratio: 4 / 5;
		max-height: 70vh;
		object-fit: contain;
		scroll-snap-align: center;
	}
	@media (min-width: 640px) {
		.gallery img {
			aspect-ratio: 4 / 3;
		}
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
