<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { ArrowRight, Search, Plus, X } from '@lucide/svelte';
	import type { ListingView } from '$lib/server/listings';

	let {
		data,
		form,
		base,
		noun,
		intro
	}: {
		data: { l: ListingView[]; q: string; e: string; user?: { id: string } | null };
		form?: { ok?: boolean; e?: string } | null;
		base: '/services' | '/products';
		noun: 'service' | 'product';
		intro: string;
	} = $props();

	let editor = $state(false);
	let selected = $state<ListingView | null>(null);
	let busy = $state(false);
	const action =
		'btn min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';
	const login = $derived(
		base === '/services' ? resolve('/login?next=%2Fservices') : resolve('/login?next=%2Fproducts')
	);

	function edit(item: ListingView | null) {
		selected = item;
		editor = true;
	}
</script>

<section class="mx-auto max-w-3xl space-y-8 py-4">
	<header class="flex flex-wrap items-start justify-between gap-5">
		<div class="space-y-3">
			<h1 class="h1">{noun}s from real people</h1>
			<p class="max-w-prose text-base leading-relaxed text-ink-soft">{intro}</p>
		</div>
		{#if data.user}
			<button class="{action} btn-amber" onclick={() => edit(null)}
				><Plus size={16} /> add a {noun}</button
			>
		{:else}
			<a class="{action} btn-amber" href={login}><Plus size={16} /> add a {noun}</a>
		{/if}
	</header>

	<form method="GET" class="flex flex-wrap gap-3" role="search">
		<label for="{noun}-search" class="sr-only">find a {noun}</label>
		<input
			id="{noun}-search"
			name="q"
			type="search"
			value={data.q}
			maxlength="200"
			placeholder="describe what you are looking for"
			class="min-h-11 min-w-0 flex-1 text-base"
		/>
		<button class={action} type="submit"><Search size={16} /> search</button>
		{#if data.q}<a class={action} href={resolve(base)}>show all</a>{/if}
	</form>

	{#if form?.e}<p class="rounded-xl border border-danger p-4 text-sm text-danger" role="alert">
			{form.e}
		</p>{/if}
	{#if form?.ok}<p class="text-sm text-ink-soft" role="status">saved</p>{/if}

	{#if editor && data.user}
		<section class="card space-y-5 p-6" aria-labelledby="{noun}-editor-title">
			<div class="flex items-center justify-between gap-4">
				<h2 id="{noun}-editor-title" class="text-xl">
					{selected ? `edit ${noun}` : `add a ${noun}`}
				</h2>
				<button
					class={action}
					onclick={() => (editor = false)}
					aria-label="close {noun} editor"
					disabled={busy}><X size={18} /></button
				>
			</div>
			{#key selected?.i}
				<form
					method="POST"
					action="?/save"
					class="space-y-5"
					use:enhance={() => {
						busy = true;
						return async ({ result, update }) => {
							await update({ reset: result.type === 'success' });
							busy = false;
							if (result.type === 'success') editor = false;
						};
					}}
				>
					<input type="hidden" name="i" value={selected?.i ?? ''} />
					<div class="space-y-2">
						<label for="{noun}-title" class="block text-sm text-ink-soft">name</label>
						<input
							id="{noun}-title"
							name="n"
							value={selected?.n ?? ''}
							required
							maxlength="80"
							class="min-h-11 text-base"
						/>
					</div>
					<div class="space-y-2">
						<label for="{noun}-description" class="block text-sm text-ink-soft">description</label
						><textarea
							id="{noun}-description"
							name="a"
							required
							maxlength="2000"
							rows="5"
							class="text-base leading-relaxed">{selected?.a ?? ''}</textarea
						>
					</div>
					<div class="space-y-2">
						<label for="{noun}-price" class="block text-sm text-ink-soft"
							>price or terms <span>(optional)</span></label
						><input
							id="{noun}-price"
							name="p"
							value={selected?.p ?? ''}
							maxlength="80"
							class="min-h-11 text-base"
						/>
					</div>
					<div class="flex flex-wrap gap-3">
						<button class="{action} btn-amber" type="submit" disabled={busy}
							>{busy ? 'saving…' : `save ${noun}`}</button
						><button class={action} type="button" onclick={() => (editor = false)} disabled={busy}
							>cancel</button
						>
					</div>
				</form>
			{/key}
		</section>
	{/if}

	{#if data.e}
		<div class="card space-y-4 p-6" role="alert">
			<p class="text-base text-danger">{data.e}</p>
			<a class={action} href={resolve(base)}>try again</a>
		</div>
	{:else if data.l.length}
		<ul class="space-y-4">
			{#each data.l as item (item.i)}
				<li class="card space-y-4 p-6">
					<div class="flex flex-wrap items-baseline justify-between gap-3">
						<h2 class="min-w-0 break-words text-xl font-medium">
							<a class="hover:text-accent" href="{base}/{item.i}">{item.n}</a>
						</h2>
						{#if item.p}<span class="break-words text-base text-ink-soft tabular-nums"
								>{item.p}</span
							>{/if}
					</div>
					<p
						class="max-w-prose whitespace-pre-wrap break-words text-base leading-relaxed text-ink-soft"
					>
						{item.a}
					</p>
					<div class="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
						<span class="flex flex-wrap items-center gap-3">
							<a
								class="inline-flex min-h-11 items-center break-all text-sm text-ink-soft underline underline-offset-4 hover:text-ink"
								href={resolve('/@[username]', { username: item.h })}>@{item.h}</a
							>
							{#if item.sc !== null}<span class="text-xs text-mute tabular-nums"
									>score {item.sc.toFixed(3)}</span
								>{/if}
						</span>
						{#if data.user?.id === item.u}
							<div class="flex flex-wrap gap-2">
								<button class={action} onclick={() => edit(item)}>edit</button>
								<form
									method="POST"
									action="?/remove"
									use:enhance={({ cancel }) => {
										if (!confirm(`remove this ${noun}?`)) cancel();
									}}
								>
									<input type="hidden" name="i" value={item.i} /><button
										class={action}
										type="submit">remove</button
									>
								</form>
							</div>
						{:else}
							<a
								class={action}
								href={data.user ? resolve('/@chat/[username]', { username: item.h }) : login}
								>message <ArrowRight size={16} /></a
							>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
	{:else}
		<div class="flex flex-col items-start gap-4 rounded-xl border border-line p-8">
			<h2 class="text-xl">{data.q ? `no ${noun}s found here` : `be the first to add a ${noun}`}</h2>
			<p class="max-w-prose text-base leading-relaxed text-ink-soft">
				{data.q
					? 'try different words. the closest matches show first.'
					: `put your ${noun} here so people can find it by what it is.`}
			</p>
		</div>
	{/if}
</section>
