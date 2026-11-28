<script lang="ts">
	import { MapPin, Globe } from '@lucide/svelte';
	import { listing_path, noun } from '$lib/links';
	import { away } from '$lib/near';
	import { money } from '$lib/money';
	import type { ListingView } from '$lib/server/listings';

	let { l }: { l: ListingView & { km?: number } } = $props();
</script>

<a class="card person flex h-full flex-col" href={listing_path(l)}>
	<div class="flex items-baseline justify-between gap-3">
		<span class="font-display text-[16px] font-medium">{l.n}</span>
		{#if l.pa !== undefined && l.cu}<span class="shrink-0 text-[14px] text-ink tabular-nums"
				>{money(l.pa, l.cu)}</span
			>{/if}
	</div>
	<p class="clamp mt-1 text-[13px] leading-[1.55] text-ink-soft">{l.a}</p>
	<span class="mt-auto flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-3 text-[12px] text-mute">
		{#if l.km !== undefined}
			<span class="inline-flex items-center gap-1 text-ink"
				><MapPin size={12} />{away(l.km)}{l.pl ? ` · ${l.pl}` : ''}</span
			>
		{:else if l.pl}
			<span class="inline-flex items-center gap-1"><MapPin size={12} />{l.pl}</span>
		{/if}
		{#if l.r}<span class="inline-flex items-center gap-1 text-accent"
				><Globe size={12} />anywhere</span
			>{/if}
		<span>{noun(l.k)} · @{l.h}</span>
	</span>
</a>

<style>
	.clamp {
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
</style>
