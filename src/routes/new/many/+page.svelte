<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { enhance } from '$app/forms';
	import { ImagePlus, LoaderCircle, Plus, X } from '@lucide/svelte';
	import { add_photo, drop_photo, photo_src, MAX_PHOTOS } from '$lib/photo';
	import Choices from '$lib/components/Choices.svelte';
	import Seo from '$lib/components/Seo.svelte';

	let { data, form } = $props();

	// one row is one thing for sale; a photo without an id is still on its way up
	type Photo = { id?: string; src: string; e?: string };
	type Row = { key: string; n: string; pa: string; ph: Photo[] };
	let rows = $state<Row[]>([]);
	let place = $state(data.here?.pl ?? '');
	let busy = $state(false);
	let picker: HTMLInputElement;
	let into: string | null = null; // the row the next picked photos belong to

	let uploading = $derived(rows.some((r) => r.ph.some((p) => !p.id && !p.e)));
	let items = $derived(
		rows.map((r) => ({
			n: r.n,
			pa: r.pa,
			ph: r.ph
				.filter((p) => p.id)
				.map((p) => p.id)
				.join(',')
		}))
	);

	// twenty names typed on a phone must survive a call, a refresh or a closed tab
	const DRAFT = `new_many:${page.data.user?.id}`;
	let ready = false;
	onMount(() => {
		try {
			const kept = JSON.parse(localStorage.getItem(DRAFT) ?? '[]') as {
				n: string;
				pa: string;
				ph: string[];
			}[];
			rows = kept.map((r) => ({
				key: crypto.randomUUID(),
				n: r.n,
				pa: r.pa,
				ph: r.ph.map((id) => ({ id, src: photo_src(id, true) }))
			}));
		} catch {}
		ready = true;
	});
	$effect(() => {
		const kept = rows
			.map((r) => ({ n: r.n, pa: r.pa, ph: r.ph.flatMap((p) => p.id ?? []) }))
			.filter((r) => r.ph.length || r.n);
		if (!ready) return;
		try {
			if (kept.length) localStorage.setItem(DRAFT, JSON.stringify(kept));
			else localStorage.removeItem(DRAFT);
		} catch {}
	});

	function choose(key: string | null) {
		into = key;
		picker.multiple = true;
		picker.click();
	}

	function pick(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const files = [...(input.files ?? [])];
		input.value = '';
		const row = rows.find((r) => r.key === into);
		const room = row ? MAX_PHOTOS - row.ph.length : data.most - rows.length;
		for (const file of files.slice(0, room)) {
			const src = URL.createObjectURL(file);
			if (row) row.ph.push({ src });
			else rows.push({ key: crypto.randomUUID(), n: '', pa: '', ph: [{ src }] });
			const set = (patch: Partial<Photo>) => {
				const p = rows.flatMap((r) => r.ph).find((x) => x.src === src);
				if (p) Object.assign(p, patch);
				else if (patch.id) drop_photo(patch.id);
			};
			add_photo(file).then(
				(id) => set({ id }),
				(err) => set({ e: (err as Error).message })
			);
		}
	}

	function remove(key: string) {
		const i = rows.findIndex((r) => r.key === key);
		const [r] = rows.splice(i, 1);
		for (const p of r.ph) if (p.id) drop_photo(p.id);
	}

	// enter walks down the boxes instead of posting a half-filled page
	function next(e: KeyboardEvent) {
		if (e.key !== 'Enter') return;
		e.preventDefault();
		const all = [...document.querySelectorAll<HTMLInputElement>('.row input')];
		const to = all[all.indexOf(e.currentTarget as HTMLInputElement) + 1];
		if (to) to.focus();
		else (e.currentTarget as HTMLInputElement).blur();
	}

	const currencies = (() => {
		try {
			return Intl.supportedValuesOf('currency');
		} catch {
			return [data.cu];
		}
	})();
	const count = (n: number) => (n === 1 ? '1 thing' : `${n} things`);
</script>

<Seo
	title="add many · apexlinks"
	description="put your whole shop up at once"
	path="/new/many"
	noindex
/>

<section class="mx-auto max-w-xl space-y-6 py-4">
	<header class="space-y-2">
		<h1 class="h1">add many at once</h1>
		<p class="text-sm text-ink-soft">
			pick one photo for each thing you sell. then give each one a name and a price.
		</p>
	</header>

	<form
		method="POST"
		action="?/save"
		class="space-y-6"
		use:enhance={() => {
			busy = true;
			return async ({ result, update }) => {
				if (result.type === 'redirect') {
					ready = false;
					localStorage.removeItem(DRAFT);
				}
				await update({ reset: false });
				busy = false;
			};
		}}
	>
		<input type="hidden" name="k" value="p" />
		<input type="hidden" name="items" value={JSON.stringify(items)} />

		{#if rows.length}
			<ul class="space-y-3">
				{#each rows as r (r.key)}
					<li class="row">
						<button
							type="button"
							class="pic"
							onclick={() => choose(r.key)}
							disabled={r.ph.length >= MAX_PHOTOS}
							aria-label="add another photo of this"
						>
							{#if r.ph[0]}<img src={r.ph[0].src} alt="" class:dim={r.ph[0].e} />{/if}
							{#if r.ph.some((p) => !p.id && !p.e)}
								<span class="veil"><LoaderCircle size={18} class="spin" /></span>
							{:else}
								<span class="more"
									>{#if r.ph.length > 1}{r.ph.length} photos{:else}<Plus
											size={12}
										/>photo{/if}</span
								>
							{/if}
						</button>
						<div class="min-w-0 flex-1 space-y-2">
							<input
								bind:value={r.n}
								required
								maxlength="80"
								placeholder="name"
								aria-label="name"
								enterkeyhint="next"
								class="min-h-11 text-base"
								onkeydown={next}
							/>
							<input
								bind:value={r.pa}
								inputmode="decimal"
								placeholder="price"
								aria-label="price"
								enterkeyhint="next"
								class="min-h-11 text-base tabular-nums"
								onkeydown={next}
							/>
							{#if r.ph.some((p) => p.e)}<p class="text-[12px] text-danger">
									{r.ph.find((p) => p.e)?.e}
								</p>{/if}
						</div>
						<button type="button" class="x" onclick={() => remove(r.key)} aria-label="remove"
							><X size={16} /></button
						>
					</li>
				{/each}
			</ul>
		{/if}

		{#if rows.length < data.most}
			<button type="button" class="add" class:tall={!rows.length} onclick={() => choose(null)}>
				<ImagePlus size={24} />
				<span class="text-base">{rows.length ? 'add more' : 'choose your photos'}</span>
				{#if !rows.length}<span class="text-[12px] text-mute">up to {data.most} at a time</span
					>{/if}
			</button>
		{/if}
		<input
			bind:this={picker}
			type="file"
			accept="image/*"
			multiple
			class="hidden"
			onchange={pick}
		/>

		{#if rows.length}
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
				</div>
			{/if}

			<div class="space-y-5 border-t border-line pt-6">
				<h2 class="text-base text-ink">the same for all of them</h2>
				<Choices last={data.sizes} />
				<div class="grid grid-cols-2 gap-2">
					<label class="space-y-2">
						<span class="block text-sm text-ink-soft">currency</span>
						<select name="cu" class="min-h-11 text-base">
							{#each currencies as c (c)}<option value={c} selected={c === data.cu}>{c}</option
								>{/each}
						</select>
					</label>
					<label class="space-y-2">
						<span class="block text-sm text-ink-soft">where</span>
						<input
							name="pl"
							bind:value={place}
							maxlength="80"
							placeholder="city or area"
							class="min-h-11 text-base"
						/>
					</label>
				</div>
				<label class="space-y-2">
					<span class="block text-sm text-ink-soft">whatsapp</span>
					<input
						name="wa"
						type="tel"
						inputmode="tel"
						autocomplete="tel"
						value={data.wa ? '+' + data.wa : ''}
						placeholder="+{data.dial || '1'} …"
						class="min-h-11 text-base tabular-nums"
					/>
				</label>
				<label class="flex min-h-11 cursor-pointer items-center gap-3 text-base">
					<input type="checkbox" name="r" checked={data.remote || !data.here} class="size-5" />
					i can deliver or ship
				</label>
				{#if data.here}
					<input type="hidden" name="lat" value={data.here.lat} />
					<input type="hidden" name="lon" value={data.here.lon} />
				{/if}
			</div>

			{#if form?.e}<p class="text-sm text-danger" role="alert">{form.e}</p>{/if}

			<button
				class="btn btn-amber min-h-12 w-full text-base"
				type="submit"
				disabled={busy || uploading}
				>{busy ? 'posting…' : uploading ? 'adding photos…' : `post ${count(rows.length)}`}</button
			>
		{/if}
	</form>
</section>

<style>
	.row {
		display: flex;
		align-items: flex-start;
		gap: 12px;
	}
	.pic {
		position: relative;
		flex: none;
		width: 96px;
		height: 96px;
		overflow: hidden;
		border-radius: 14px;
		background: var(--color-panel-solid);
	}
	.pic img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.dim {
		opacity: 0.3;
	}
	.veil {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		background: rgb(0 0 0 / 0.35);
		color: white;
	}
	.more {
		position: absolute;
		left: 6px;
		bottom: 6px;
		display: inline-flex;
		align-items: center;
		gap: 3px;
		padding: 2px 8px 2px 6px;
		border-radius: 999px;
		font-size: 11px;
		background: rgb(0 0 0 / 0.6);
		color: white;
	}
	.x {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		margin-right: -12px;
		color: var(--color-mute);
	}
	.add {
		display: flex;
		width: 100%;
		min-height: 64px;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 6px;
		border-radius: 18px;
		border: 1px dashed var(--color-line-2);
		color: var(--color-ink-soft);
	}
	.add.tall {
		min-height: 220px;
	}
</style>
