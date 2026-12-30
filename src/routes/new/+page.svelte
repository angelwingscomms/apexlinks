<script lang="ts">
	import { enhance } from '$app/forms';
	import { MapPin, LoaderCircle, Globe, ImagePlus, X, MessageCircle } from '@lucide/svelte';
	import { locate, remember } from '$lib/geo-client';
	import { add_photo, drop_photo, photo_src, MAX_PHOTOS } from '$lib/photo';
	import type { Kind } from '$lib/links';
	import Choices from '$lib/components/Choices.svelte';
	import Seo from '$lib/components/Seo.svelte';

	let { data, form } = $props();

	const l = data.l;
	let k = $state<Kind>(l?.k ?? data.k);
	let spot = $state(l?.g ? { ...l.g, pl: l.pl ?? '', ip: undefined } : data.here);
	let remote = $state(l ? !!l.r : data.remote);
	let busy = $state(false);
	let finding = $state(false);
	let denied = $state(false);
	let n = $state(l?.n ?? '');
	let a = $state(l?.a ?? '');
	let place = $state(l?.pl ?? data.here?.pl ?? '');

	// a tile is a saved photo (id) or one still shrinking and uploading (local preview only)
	type Tile = { id?: string; src: string; e?: string };
	const kept = new Set(l?.ph ?? []);
	let photos = $state<Tile[]>((l?.ph ?? []).map((id) => ({ id, src: photo_src(id, true) })));
	let uploading = $derived(photos.some((p) => !p.id && !p.e));
	let picker: HTMLInputElement;

	async function pick(e: Event) {
		const files = [...((e.currentTarget as HTMLInputElement).files ?? [])];
		(e.currentTarget as HTMLInputElement).value = '';
		for (const file of files.slice(0, MAX_PHOTOS - photos.length)) {
			const t: Tile = { src: URL.createObjectURL(file) };
			photos.push(t);
			// found by its preview, since tiles can be removed or reordered while this uploads
			const set = (patch: Partial<Tile>) => {
				const j = photos.findIndex((x) => x.src === t.src);
				if (j >= 0) photos[j] = { ...photos[j], ...patch };
				else if (patch.id) drop_photo(patch.id);
			};
			add_photo(file).then(
				(id) => set({ id }),
				(err) => set({ e: (err as Error).message })
			);
		}
	}

	function unpick(i: number) {
		const [t] = photos.splice(i, 1);
		// a photo the saved listing still has is deleted on save, not before
		if (t.id && !kept.has(t.id)) drop_photo(t.id);
	}

	function cover(i: number) {
		if (i) photos.unshift(...photos.splice(i, 1));
	}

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
		if (h.pl) place = h.pl;
		remember(h);
	}
</script>

<Seo
	title="post a listing · apexlinks"
	description="post a product or service for free on apexlinks"
	path="/new"
/>

<section class="mx-auto max-w-xl space-y-7 py-4">
	<header class="space-y-2">
		<h1 class="h1">{l ? 'edit your listing' : 'what do you sell?'}</h1>
		{#if !l && k === 'p'}
			<p class="text-sm text-ink-soft">
				got plenty? <a class="text-accent underline underline-offset-4" href="/new/many"
					>add many at once</a
				>
			</p>
		{/if}
	</header>

	{#if data.asks.length}
		<div class="card space-y-3 p-4">
			<p class="text-sm text-ink-soft">
				people {data.here?.pl ? `around ${data.here.pl}` : 'nearby'} are looking for:
			</p>
			<div class="flex flex-wrap gap-2">
				{#each data.asks as a (a)}
					<button type="button" class="ask" onclick={() => (n = a)}>{a}</button>
				{/each}
			</div>
			<p class="text-[12px] text-mute">
				tap one to fill your title — we’ll let them know once you post.
			</p>
		</div>
	{/if}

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

		<div class="space-y-2">
			<span class="block text-sm text-ink-soft"
				>photos <span class="text-mute">(a couple of clear photos help a lot)</span></span
			>
			<div class="grid grid-cols-3 gap-2">
				{#each photos as p, i (p.src)}
					<div class="tile" class:bad={p.e}>
						<button
							type="button"
							class="h-full w-full"
							onclick={() => cover(i)}
							aria-label={i ? 'make this the cover' : 'cover photo'}
						>
							<img src={p.src} alt="" class="h-full w-full object-cover" />
						</button>
						{#if i === 0}<span class="tag">cover</span>{/if}
						{#if !p.id && !p.e}<span class="veil"><LoaderCircle size={20} class="spin" /></span
							>{/if}
						{#if p.e}<span class="veil text-[12px]">{p.e}</span>{/if}
						<button type="button" class="x" onclick={() => unpick(i)} aria-label="remove photo"
							><X size={14} /></button
						>
					</div>
				{/each}
				{#if photos.length < MAX_PHOTOS}
					<button type="button" class="tile add" onclick={() => picker.click()}>
						<ImagePlus size={22} />
						<span class="text-[12px]">{photos.length ? 'add more' : 'add photos'}</span>
					</button>
				{/if}
			</div>
			<input
				bind:this={picker}
				type="file"
				accept="image/*"
				multiple
				class="hidden"
				onchange={pick}
			/>
			<input
				type="hidden"
				name="ph"
				value={photos
					.filter((p) => p.id)
					.map((p) => p.id)
					.join(',')}
			/>
		</div>

		{#if data.name}
			<div class="space-y-2">
				<label for="u" class="block text-sm text-ink-soft">your shop name</label>
				<div class="relative">
					<span
						class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-base text-mute"
						>apexlinks.org/@</span
					>
					<input
						id="u"
						name="u"
						maxlength="30"
						autocapitalize="none"
						autocomplete="off"
						spellcheck="false"
						placeholder={data.name}
						class="min-h-11 !pl-[137px] text-base"
					/>
				</div>
				<p class="text-[12px] text-mute">this is the link you’ll send people.</p>
			</div>
		{/if}

		<div class="seg" role="radiogroup" aria-label="type">
			<label class:on={k === 'p'}
				><input type="radio" name="k" value="p" bind:group={k} />a product</label
			>
			<label class:on={k === 's'}
				><input type="radio" name="k" value="s" bind:group={k} />a service</label
			>
		</div>

		<div class="space-y-2">
			<div class="flex items-baseline justify-between">
				<label for="n" class="block text-sm text-ink-soft">title</label>
				<span class="text-[11px] tabular-nums text-mute">{n.length}/80</span>
			</div>
			<input
				id="n"
				name="n"
				bind:value={n}
				required
				maxlength="80"
				placeholder={k === 's' ? 'e.g. phone screen repair' : 'e.g. linen wrap dress'}
				class="min-h-11 text-base"
			/>
		</div>

		<div class="space-y-2">
			<div class="flex items-baseline justify-between">
				<label for="a" class="block text-sm text-ink-soft"
					>details <span class="text-mute">(optional)</span></label
				>
				<span class="text-[11px] tabular-nums text-mute">{a.length}/2000</span>
			</div>
			<textarea
				id="a"
				name="a"
				bind:value={a}
				maxlength="2000"
				rows="3"
				placeholder={k === 's'
					? 'what’s included, and how it works'
					: 'what it’s made of, how it fits'}
				class="text-base leading-relaxed"></textarea>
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
					placeholder="optional"
					class="min-h-11 min-w-0 flex-1 text-base tabular-nums"
				/>
			</div>
		</div>

		{#if k === 'p'}<Choices value={l ?? {}} last={l ? [] : data.sizes} />{/if}

		<div class="space-y-2">
			<label for="pl" class="block text-sm text-ink-soft">where</label>
			<div class="card flex flex-wrap items-center justify-between gap-3 p-4">
				<span class="inline-flex items-center gap-2 text-base">
					<MapPin size={16} class="text-accent" />
					{place || (spot ? 'location set' : 'not set')}
					{#if spot?.ip && place === spot.pl}<span class="text-[12px] text-mute">approximate</span
						>{/if}
				</span>
				<button type="button" class="btn min-h-10" onclick={find} disabled={finding}>
					{#if finding}<LoaderCircle size={14} class="spin" />{/if}
					{spot && !spot.ip ? 'update' : 'use my exact location'}
				</button>
			</div>
			<input
				id="pl"
				name="pl"
				bind:value={place}
				maxlength="80"
				placeholder="city or area (optional)"
				class="min-h-11 text-base"
			/>
			<p class="text-[12px] text-mute">
				{denied
					? 'location is off — type your city above, or turn on remote below.'
					: 'people only see your general area and distance, never your exact address.'}
			</p>
			{#if spot}
				<input type="hidden" name="lat" value={spot.lat} />
				<input type="hidden" name="lon" value={spot.lon} />
			{/if}
		</div>

		<label class="switch card flex cursor-pointer items-center justify-between gap-4 p-4">
			<span class="space-y-0.5">
				<span class="flex items-center gap-2 text-base"
					><Globe size={16} class="text-accent" />{k === 's'
						? 'i can do this remotely'
						: 'i can ship it or deliver online'}</span
				>
				<span class="block text-[12px] text-mute">people anywhere can find it, not just nearby</span
				>
			</span>
			<input type="checkbox" name="r" bind:checked={remote} />
		</label>

		<div class="space-y-2">
			<label for="wa" class="block text-sm text-ink-soft"
				>whatsapp <span class="text-mute">(optional)</span></label
			>
			<div class="relative">
				<MessageCircle
					size={16}
					class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-mute"
				/>
				<input
					id="wa"
					name="wa"
					type="tel"
					inputmode="tel"
					autocomplete="tel"
					value={data.wa ? '+' + data.wa : ''}
					placeholder="+{data.dial || '1'} …"
					class="min-h-11 pl-10 text-base tabular-nums"
				/>
			</div>
			<p class="text-[12px] text-mute">lets people reach you on whatsapp in one tap.</p>
		</div>

		{#if form?.e}<p class="text-sm text-danger" role="alert">{form.e}</p>{/if}

		<button
			class="btn btn-amber min-h-12 w-full text-base"
			type="submit"
			disabled={busy || uploading}
			>{busy
				? 'saving…'
				: uploading
					? 'adding photos…'
					: l
						? 'save changes'
						: 'post listing'}</button
		>
	</form>
</section>

<style>
	.tile {
		position: relative;
		aspect-ratio: 1;
		overflow: hidden;
		border-radius: 14px;
		background: var(--color-panel);
		border: 1px solid var(--color-line);
	}
	.tile.bad img {
		opacity: 0.3;
	}
	.tile.add {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 6px;
		color: var(--color-ink-soft);
		border-style: dashed;
		border-color: var(--color-line-2);
		transition:
			color 0.2s,
			border-color 0.2s;
	}
	.tile.add:hover {
		color: var(--color-accent);
		border-color: var(--color-accent);
	}
	.tag {
		position: absolute;
		left: 6px;
		bottom: 6px;
		padding: 2px 8px;
		border-radius: 999px;
		font-size: 11px;
		background: rgb(0 0 0 / 0.6);
		color: white;
	}
	.veil {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 8px;
		text-align: center;
		background: rgb(0 0 0 / 0.35);
		color: white;
	}
	.x {
		position: absolute;
		top: 6px;
		right: 6px;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		border-radius: 50%;
		background: rgb(0 0 0 / 0.6);
		color: white;
	}
	@media (max-width: 640px) {
		.x {
			width: 40px;
			height: 40px;
		}
	}
	.ask {
		min-height: 36px;
		padding: 0 14px;
		border-radius: 999px;
		font-size: 13px;
		border: 1px solid var(--color-line-2);
		color: var(--color-ink);
		transition: border-color 0.2s;
	}
	.ask:hover {
		border-color: var(--color-accent);
	}
	.seg {
		display: grid;
		grid-template-columns: 1fr 1fr;
		padding: 4px;
		border-radius: 999px;
		background: var(--color-panel);
		border: 1px solid var(--color-line);
	}
	.seg label {
		position: relative;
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
		inset: 0;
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
