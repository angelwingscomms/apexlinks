<script lang="ts">
	import { enhance } from '$app/forms';
	import { MapPin, LoaderCircle, Globe } from '@lucide/svelte';
	import { locate, remember } from '$lib/geo-client';
	import type { Kind } from '$lib/links';
	import Seo from '$lib/components/Seo.svelte';

	let { data, form } = $props();

	const l = data.l;
	let k = $state<Kind>(l?.k ?? data.k);
	let spot = $state(l?.g ? { ...l.g, pl: l.pl ?? '', ip: undefined } : data.here);
	let remote = $state(!!l?.r);
	let busy = $state(false);
	let finding = $state(false);
	let denied = $state(false);

	const currencies = (() => {
		try {
			return Intl.supportedValuesOf('currency');
		} catch {
			return [data.cu];
		}
	})();

	async function find() {
		finding = true;
		const h = await locate();
		finding = false;
		denied = !h;
		if (!h) return;
		spot = h;
		remember(h);
	}
</script>

<Seo title="list something · apexlinks" description="list a product or service free" path="/new" />

<section class="mx-auto max-w-xl space-y-7 py-4">
	<header class="space-y-2">
		<div class="eyebrow">{l ? 'edit listing' : 'list it free'}</div>
		<h1 class="h1">{l ? 'edit your listing' : 'what do you offer?'}</h1>
	</header>

	<form
		method="POST"
		action="?/save"
		class="space-y-6"
		use:enhance={() => {
			busy = true;
			return async ({ update }) => {
				await update({ reset: false });
				busy = false;
			};
		}}
	>
		<input type="hidden" name="i" value={l?.i ?? ''} />

		<div class="seg" role="radiogroup" aria-label="type">
			<label class:on={k === 's'}
				><input type="radio" name="k" value="s" bind:group={k} />a service</label
			>
			<label class:on={k === 'p'}
				><input type="radio" name="k" value="p" bind:group={k} />a product</label
			>
		</div>

		<div class="space-y-2">
			<label for="n" class="block text-sm text-ink-soft">title</label>
			<input
				id="n"
				name="n"
				value={l?.n ?? ''}
				required
				maxlength="80"
				placeholder={k === 's' ? 'e.g. phone screen repair' : 'e.g. handmade leather sandals'}
				class="min-h-11 text-base"
			/>
		</div>

		<div class="space-y-2">
			<label for="a" class="block text-sm text-ink-soft">description</label>
			<textarea
				id="a"
				name="a"
				required
				maxlength="2000"
				rows="5"
				placeholder="what it is, what is included, how long it takes"
				class="text-base leading-relaxed">{l?.a ?? ''}</textarea
			>
		</div>

		<div class="space-y-2">
			<label for="pa" class="block text-sm text-ink-soft"
				>price <span class="text-mute">(optional)</span></label
			>
			<div class="flex gap-2">
				<select name="cu" aria-label="currency" class="min-h-11 w-24 text-base">
					{#each currencies as c (c)}<option value={c} selected={c === (l?.cu ?? data.cu)}
							>{c}</option
						>{/each}
				</select>
				<input
					id="pa"
					name="pa"
					inputmode="decimal"
					value={l?.pa ?? ''}
					placeholder="0"
					class="min-h-11 min-w-0 flex-1 text-base tabular-nums"
				/>
			</div>
		</div>

		<div class="space-y-2">
			<span class="block text-sm text-ink-soft">where</span>
			<div class="card flex flex-wrap items-center justify-between gap-3 p-4">
				<span class="inline-flex items-center gap-2 text-base">
					<MapPin size={16} class="text-accent" />
					{spot ? spot.pl || 'location set' : 'not set'}
					{#if spot?.ip}<span class="text-[12px] text-mute">approximate</span>{/if}
				</span>
				<button type="button" class="btn min-h-10" onclick={find} disabled={finding}>
					{#if finding}<LoaderCircle size={14} class="spin" />{/if}
					{spot && !spot.ip ? 'update' : 'use my exact location'}
				</button>
			</div>
			<p class="text-[12px] text-mute">
				{denied
					? 'location is off. allow it in your browser, or switch on remote below.'
					: 'buyers see the area and how far it is, never your exact spot.'}
			</p>
			{#if spot}
				<input type="hidden" name="lat" value={spot.lat} />
				<input type="hidden" name="lon" value={spot.lon} />
				<input type="hidden" name="pl" value={spot.pl} />
			{/if}
		</div>

		<label class="switch card flex cursor-pointer items-center justify-between gap-4 p-4">
			<span class="space-y-0.5">
				<span class="flex items-center gap-2 text-base"
					><Globe size={16} class="text-accent" />{k === 's'
						? 'I can do it remotely'
						: 'I can ship it, or it is online'}</span
				>
				<span class="block text-[12px] text-mute">buyers anywhere will see it, not only nearby</span
				>
			</span>
			<input type="checkbox" name="r" bind:checked={remote} />
		</label>

		{#if form?.e}<p class="text-sm text-danger" role="alert">{form.e}</p>{/if}

		<button class="btn btn-amber min-h-12 w-full text-base" type="submit" disabled={busy}
			>{busy ? 'saving…' : l ? 'save' : 'list it'}</button
		>
	</form>
</section>

<style>
	.seg {
		display: grid;
		grid-template-columns: 1fr 1fr;
		padding: 4px;
		border-radius: 999px;
		background: var(--color-panel);
		border: 1px solid var(--color-line);
	}
	.seg label {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 40px;
		border-radius: 999px;
		font-size: 14px;
		color: var(--color-ink-soft);
		cursor: pointer;
		transition:
			background 0.2s,
			color 0.2s;
	}
	.seg label.on {
		background: var(--color-panel-solid);
		color: var(--color-ink);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.08);
	}
	.seg input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	.switch input {
		appearance: none;
		flex: none;
		width: 44px;
		height: 26px;
		border-radius: 999px;
		background: var(--color-line-2);
		position: relative;
		transition: background 0.2s;
	}
	.switch input::after {
		content: '';
		position: absolute;
		top: 3px;
		left: 3px;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: white;
		transition: transform 0.2s;
	}
	.switch input:checked {
		background: var(--color-accent);
	}
	.switch input:checked::after {
		transform: translateX(18px);
	}
</style>
