<script lang="ts">
	import { MapPin, Globe } from '@lucide/svelte';
	import { on_broken, photo_src } from '$lib/photo';
	import { listing_path, noun } from '$lib/links';
	import { away } from '$lib/near';
	import { price_label } from '$lib/money';
	import { sold_out } from '$lib/options';
	import type { ListingView } from '$lib/server/listings';

	// rough: the viewer's spot is only a guess from their network, so no distance is claimed
	let { l, rough = false }: { l: ListingView & { km?: number }; rough?: boolean } = $props();
	let broken = $state(false);
</script>

<a class="card person h-full !flex-row !gap-3.5" href={listing_path(l)}>
	{#if l.ph?.length && !broken}
		<div class="thumb">
			<img
				use:on_broken={() => (broken = true)}
				src={photo_src(l.ph[0], true)}
				alt=""
				loading="lazy"
				decoding="async"
			/>
		</div>
	{/if}
	<div class="flex min-w-0 flex-1 flex-col">
		<div class="flex flex-wrap items-baseline justify-between gap-x-3">
			<span class="min-w-0 grow basis-[55%] font-display text-[16px] font-medium">{l.n}</span>
			<span
				class="shrink-0 text-[13px] tabular-nums {price_label(l) && !sold_out(l)
					? 'text-ink'
					: 'text-mute'}">{sold_out(l) ? 'sold out' : price_label(l) || 'ask price'}</span
			>
		</div>
		<p class="clamp mt-1 text-[13px] leading-[1.55] text-ink-soft">{l.a}</p>
		<span class="mt-auto flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-3 text-[12px] text-mute">
			{#if l.km !== undefined && !rough}
				<span class="inline-flex items-center gap-1 text-ink"
					><MapPin size={12} />{away(l.km)}{l.pl ? ` · ${l.pl}` : ''}</span
				>
			{:else if l.pl}
				<span class="inline-flex items-center gap-1"><MapPin size={12} />{l.pl}</span>
			{/if}
			{#if l.r}<span class="inline-flex items-center gap-1 text-accent"
					><Globe size={12} />{l.k === 'p' ? 'ships' : 'remote'}</span
				>{/if}
			<span>{noun(l.k)} · @{l.h}</span>
		</span>
	</div>
</a>

<style>
	.thumb {
		flex: none;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 84px;
		height: 84px;
		overflow: hidden;
		border-radius: 12px;
		background: var(--color-panel);
		color: var(--color-mute);
	}
	.thumb img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	@media (min-width: 640px) {
		.thumb {
			width: 96px;
			height: 96px;
		}
	}
	.clamp {
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
</style>
