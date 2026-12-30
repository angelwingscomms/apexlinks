<script lang="ts">
	import { Plus } from '@lucide/svelte';
	import { COLOURS, MAX_COLOURS, MAX_SIZES, SCALES, add_names, type Options } from '$lib/options';

	// the sizes and colours of a product, picked by tapping. `last` is what they sold before
	let {
		value = {},
		last = [],
		label = ''
	}: { value?: Options; last?: string[]; label?: string } = $props();

	const start = $state.snapshot(value) as Options;
	let sz = $state(start.sz ?? []);
	let cl = $state(start.cl ?? []);
	let sp = $state<Record<string, string>>(
		Object.fromEntries(Object.entries(start.sp ?? {}).map(([s, p]) => [s, String(p)]))
	);
	let sizes_open = $state(!!start.sz);
	let colours_open = $state(!!start.cl);
	let priced = $state(!!start.sp);
	const scale_of = (s?: string) =>
		Math.max(
			0,
			SCALES.findIndex(([, l]) => l.includes(s ?? ''))
		);
	let scale = $state(scale_of(start.sz?.[0] ?? last[0]));
	let own_size = $state('');
	let own_colour = $state('');

	// sizes stay in their natural order, whatever order they were tapped in
	const rank = SCALES.flatMap(([, l]) => l);
	const at = (s: string) => (rank.includes(s) ? rank.indexOf(s) : rank.length);
	const sorted = (l: string[]) => [...l].sort((a, b) => at(a) - at(b));
	const flip = (l: string[], x: string, max: number) =>
		l.includes(x) ? l.filter((y) => y !== x) : l.length < max ? [...l, x] : l;

	let size_chips = $derived([...new Set([...SCALES[scale][1], ...sz])]);
	let colour_chips = $derived([...new Set([...Object.keys(COLOURS), ...cl])]);
	let op = $derived(
		JSON.stringify({
			sz,
			cl,
			sp: priced
				? Object.fromEntries(
						Object.entries(sp)
							.map(([s, p]) => [s, p.replace(/[,\s]/g, '')])
							.filter(([s, p]) => p && sz.includes(s))
					)
				: {},
			so: start.so ?? []
		})
	);

	function own(e: KeyboardEvent, add: () => void) {
		if (e.key !== 'Enter' && e.key !== ',') return;
		e.preventDefault();
		add();
	}
	function add_size() {
		sz = sorted(add_names(sz, own_size, MAX_SIZES));
		own_size = '';
	}
	function add_colour() {
		cl = add_names(cl, own_colour, MAX_COLOURS);
		own_colour = '';
	}
</script>

<input type="hidden" name="op" value={op} />

{#if !sizes_open || !colours_open}
	<div class="flex flex-wrap gap-2">
		{#if !sizes_open}<button type="button" class="btn min-h-11" onclick={() => (sizes_open = true)}
				><Plus size={15} /> sizes{label}</button
			>{/if}
		{#if !colours_open}<button
				type="button"
				class="btn min-h-11"
				onclick={() => (colours_open = true)}><Plus size={15} /> colours{label}</button
			>{/if}
	</div>
{/if}

{#if sizes_open}
	<div class="space-y-3" role="group" aria-label="sizes">
		<div class="flex flex-wrap items-baseline justify-between gap-x-4">
			<span class="text-sm text-ink-soft"
				>sizes{label} <span class="text-mute">(tap the ones you have)</span></span
			>
			<div class="flex flex-wrap gap-x-4">
				{#each SCALES as [name], i (name)}
					<button
						type="button"
						class="min-h-9 text-[13px] {i === scale
							? 'text-ink underline underline-offset-4'
							: 'text-mute'}"
						aria-pressed={i === scale}
						onclick={() => (scale = i)}>{name}</button
					>
				{/each}
			</div>
		</div>
		{#if last.length && !sz.length}
			<button type="button" class="btn min-h-11" onclick={() => (sz = [...last])}
				>same as last time: {last.join(', ')}</button
			>
		{/if}
		<div class="flex flex-wrap gap-2">
			{#each size_chips as s (s)}
				<button
					type="button"
					class="pick"
					aria-pressed={sz.includes(s)}
					onclick={() => (sz = sorted(flip(sz, s, MAX_SIZES)))}>{s}</button
				>
			{/each}
			<input
				class="own"
				bind:value={own_size}
				maxlength="60"
				placeholder="other…"
				aria-label="another size"
				enterkeyhint="done"
				onkeydown={(e) => own(e, add_size)}
				onblur={add_size}
			/>
		</div>
		{#if sz.length > 1}
			{#if priced}
				<div class="grid grid-cols-2 gap-2">
					{#each sz as s (s)}
						<label class="flex items-center gap-2">
							<span class="w-14 shrink-0 text-sm text-ink-soft">{s}</span>
							<input
								class="min-h-11 min-w-0 tabular-nums"
								inputmode="decimal"
								placeholder="price"
								bind:value={() => sp[s] ?? '', (v) => (sp[s] = v)}
							/>
						</label>
					{/each}
				</div>
				<p class="text-[12px] text-mute">leave one empty to use the main price.</p>
			{:else}
				<button
					type="button"
					class="min-h-9 text-[13px] text-ink-soft underline underline-offset-4"
					onclick={() => (priced = true)}>some sizes cost more</button
				>
			{/if}
		{/if}
	</div>
{/if}

{#if colours_open}
	<div class="space-y-3" role="group" aria-label="colours">
		<span class="block text-sm text-ink-soft"
			>colours{label} <span class="text-mute">(tap the ones you have)</span></span
		>
		<div class="flex flex-wrap gap-2">
			{#each colour_chips as c (c)}
				<button
					type="button"
					class="pick"
					aria-pressed={cl.includes(c)}
					onclick={() => (cl = flip(cl, c, MAX_COLOURS))}
					>{#if COLOURS[c]}<i style="background:{COLOURS[c]}"></i>{/if}{c}</button
				>
			{/each}
			<input
				class="own"
				bind:value={own_colour}
				maxlength="60"
				placeholder="other…"
				aria-label="another colour"
				enterkeyhint="done"
				onkeydown={(e) => own(e, add_colour)}
				onblur={add_colour}
			/>
		</div>
	</div>
{/if}

<style>
	.own {
		width: 104px;
		min-height: 44px;
		border-radius: 999px;
		padding-inline: 16px;
		border-style: dashed;
	}
</style>
