<script lang="ts">
	import { MapPin, LoaderCircle } from '@lucide/svelte';
	import { locate, remember } from '$lib/geo-client';
	import type { Here, View } from '$lib/near';

	let { here = $bindable(), view = $bindable() }: { here: Here | null; view: View } = $props();

	let busy = $state(false);
	let denied = $state(false);

	async function share() {
		busy = true;
		const h = await locate();
		busy = false;
		denied = !h;
		if (!h) return;
		here = h;
		remember(h);
	}

	const VIEWS: { v: View; label: string }[] = [
		{ v: 'best', label: 'best match' },
		{ v: 'near', label: 'nearest' }
	];
</script>

<div class="flex flex-wrap items-center gap-2">
	<button
		type="button"
		class="chip"
		onclick={share}
		disabled={busy}
		title={here?.ip ? 'roughly, from your network. tap for your exact area' : 'tap to update'}
	>
		{#if busy}<LoaderCircle size={13} class="spin" />{:else}<MapPin size={13} />{/if}
		{#if here}near {here.pl || 'you'}{#if here.ip}<span class="text-mute">
					· set exact</span
				>{/if}{:else}set your location{/if}
	</button>
	<div class="seg" role="radiogroup" aria-label="sort">
		{#each VIEWS as o (o.v)}
			{#if o.v !== 'near' || here}
				<button
					type="button"
					role="radio"
					aria-checked={view === o.v}
					class:on={view === o.v}
					onclick={() => (view = o.v)}>{o.label}</button
				>
			{/if}
		{/each}
	</div>
	<button
		type="button"
		class="chip"
		class:on={view === 'remote'}
		aria-pressed={view === 'remote'}
		onclick={() => (view = view === 'remote' ? 'best' : 'remote')}>remote or ships</button
	>
	{#if denied}<span class="text-[12px] text-mute">location is off. allow it in your browser.</span
		>{/if}
</div>

<style>
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 14px;
		border-radius: 999px;
		border: 1px solid var(--color-line-2);
		font-size: 13px;
		color: var(--color-ink);
		transition: border-color 0.2s;
	}
	.chip:hover {
		border-color: var(--color-accent);
	}
	.chip.on {
		border-color: var(--color-accent);
		background: var(--color-accent-soft);
	}
	.seg {
		display: inline-flex;
		padding: 3px;
		border-radius: 999px;
		background: var(--color-panel);
		border: 1px solid var(--color-line);
	}
	.seg button {
		min-height: 36px;
		padding: 0 12px;
		border-radius: 999px;
		font-size: 12.5px;
		color: var(--color-ink-soft);
		transition:
			background 0.2s,
			color 0.2s;
	}
	@media (max-width: 640px) {
		.chip,
		.seg button {
			min-height: 40px;
		}
	}
	.seg button.on {
		background: var(--color-panel-solid);
		color: var(--color-ink);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.08);
	}
</style>
