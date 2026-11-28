<script lang="ts">
	import { Search, Plus } from '@lucide/svelte';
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
			<h1 class="h1">{name}s near you or anywhere</h1>
			<p class="max-w-prose text-base leading-relaxed text-ink-soft">{intro}</p>
		</div>
		<a class="btn btn-amber min-h-11" href="/new?k={k}"><Plus size={16} /> list a {name}</a>
	</header>

	<form method="GET" class="flex gap-2" role="search">
		<label for="search" class="sr-only">find a {name}</label>
		<input
			id="search"
			name="q"
			type="search"
			value={data.q}
			maxlength="200"
			placeholder="describe what you need"
			class="min-h-11 min-w-0 flex-1 text-base"
		/>
		<button class="btn min-h-11" type="submit" aria-label="search"><Search size={16} /></button>
	</form>

	<NearBar bind:here bind:view />

	{#if data.e}
		<p class="card p-6 text-danger" role="alert">{data.e}</p>
	{:else if shown.length}
		<ul class="grid gap-2.5 sm:grid-cols-2">
			{#each shown as l (l.i)}
				<li><ListingCard {l} rough={!!here?.ip} /></li>
			{/each}
		</ul>
	{:else}
		<div class="card flex flex-col items-start gap-3 p-8">
			<h2 class="text-xl">
				{data.l.length
					? `no ${name}s match this filter`
					: data.q
						? `no one offers “${data.q}” yet`
						: `be the first to list a ${name}`}
			</h2>
			<a class="btn btn-amber" href="/new?k={k}"><Plus size={15} /> list yours free</a>
		</div>
	{/if}
</section>
