<script lang="ts">
	import { Search, Plus } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { arrange, type Here, type View } from '$lib/near';
	import { noun, type Kind } from '$lib/links';
	import type { ListingView } from '$lib/server/listings';
	import ListingCard from './ListingCard.svelte';
	import NearBar from './NearBar.svelte';

	let {
		data,
		k,
		intro
	}: {
		data: { l: ListingView[]; q: string; e: string; here: Here | null };
		k: Kind;
		intro: string;
	} = $props();

	const name = noun(k);
	let here = $state<Here | null>(data.here);
	let view = $state<View>('best');
	let shown = $derived(arrange(data.l, here, view));
</script>

<section class="mx-auto max-w-[900px] space-y-6 py-4">
	<header class="flex flex-wrap items-start justify-between gap-5">
		<div class="space-y-3">
			<h1 class="h1">{name}s</h1>
			<p class="max-w-prose text-base leading-relaxed text-ink-soft">{intro}</p>
		</div>
		<a class="btn btn-amber min-h-11" href="/new?k={k}"><Plus size={16} /> post a {name}</a>
	</header>

	<form method="GET" class="flex gap-2" role="search">
		<label for="search" class="sr-only">find a {name}</label>
		<input
			id="search"
			name="q"
			type="search"
			value={data.q}
			maxlength="200"
			placeholder="what are you looking for?"
			class="min-h-11 min-w-0 flex-1 text-base"
		/>
		<button class="btn min-h-11" type="submit" aria-label="search"><Search size={16} /></button>
	</form>

	<NearBar bind:here bind:view />

	{#if data.e}
		<p class="card p-6 text-danger" role="alert">{data.e}</p>
	{:else if shown.length}
		<ul class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
			{#each shown as l (l.i)}
				<li><ListingCard {l} rough={!!here?.ip} /></li>
			{/each}
		</ul>
	{:else}
		<div class="card flex flex-col items-start gap-3 p-8">
			<h2 class="text-xl">
				{data.l.length
					? `no ${name}s match that filter`
					: data.q
						? `nobody has listed “${data.q}” yet`
						: `be the first to post a ${name}`}
			</h2>
			<a class="btn btn-amber" href="{resolve('/new')}?k={k}"><Plus size={15} /> post yours free</a>
		</div>
	{/if}

	<section class="card space-y-3 p-6 text-[14px] leading-[1.7] text-ink-soft">
		<h2 class="font-display text-[18px] text-ink">how {name}s work on apexlinks</h2>
		{#if k === 'p'}
			<p>
				every product here is listed by a real person who makes or sells it: handmade goods, food,
				art, clothing, gadgets and small-batch things you will not find in a supermarket. each
				listing page has the full description, the price if one is set, the place it ships from, and
				the owner's handle.
			</p>
		{:else}
			<p>
				every service here is offered by a real person: repairs, design, tutoring, photography,
				cleaning, coding, catering and more. each listing page has what they do, the price if one is
				set, the area they work in, and the owner's handle.
			</p>
		{/if}
		<p>
			message the person directly from their listing or profile, agree the details between you, and
			meet in public for a local handoff. apexlinks takes no commission and sits in the middle of no
			payment: price, delivery and payment are agreed with the other person.
		</p>
		<p>
			listing is free and browsing needs no account. set your area with the near bar to rank what is
			close, remote or shipping to you, and search in plain words rather than exact keywords.
		</p>
	</section>
</section>
