<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { BriefcaseBusiness, Search, Plus, ArrowRight, X } from '@lucide/svelte';
	import type { ServiceView } from '$lib/server/services';
	let { data, form } = $props();
	let editor = $state(false);
	let selected = $state<ServiceView | null>(null);
	let busy = $state(false);
	const action =
		'btn min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';
	const more = $derived(
		resolve(
			`/services?${new URLSearchParams({ ...(data.q ? { q: data.q } : {}), ...(data.c ? { c: data.c } : {}) })}`
		)
	);

	function edit(service: ServiceView | null) {
		selected = service;
		editor = true;
	}
</script>

<svelte:head>
	<link rel="canonical" href="https://red9.me/services" />
	<title>red — services</title>
	<meta
		name="description"
		content="find someone who can help. offer what you do and talk directly on red."
	/>
</svelte:head>

<section class="mx-auto max-w-3xl space-y-8 py-4">
	<header class="flex flex-wrap items-start justify-between gap-5">
		<div class="space-y-3">
			<h1 class="h1">services</h1>
			<p class="max-w-prose text-base leading-relaxed text-ink-soft">
				find someone who can help. offer what you do.
			</p>
		</div>
		{#if data.user}
			<button class="{action} btn-amber" onclick={() => edit(null)}
				><Plus size={16} /> offer a service</button
			>
		{:else}
			<a class="{action} btn-amber" href={resolve('/login?next=%2Fservices')}
				><Plus size={16} /> offer a service</a
			>
		{/if}
	</header>

	<form method="GET" class="flex flex-wrap gap-3" role="search">
		<label for="service-search" class="sr-only">find a service</label>
		<input
			id="service-search"
			name="q"
			type="search"
			value={data.q}
			maxlength="200"
			placeholder="what do you need help with?"
			class="min-h-11 min-w-0 flex-1 text-base"
		/>
		<button class={action} type="submit"><Search size={16} /> search</button>
		{#if data.q || data.c}<a class={action} href={resolve('/services')}>show all</a>{/if}
	</form>

	{#if form?.e}<p class="rounded-xl border border-danger p-4 text-sm text-danger" role="alert">
			{form.e}
		</p>{/if}
	{#if form?.ok}<p class="text-sm text-ink-soft" role="status">saved</p>{/if}

	{#if editor && data.user}
		<section class="card space-y-5 p-6" aria-labelledby="service-editor-title">
			<div class="flex items-center justify-between gap-4">
				<h2 id="service-editor-title" class="text-xl">
					{selected ? 'edit service' : 'offer a service'}
				</h2>
				<button
					class={action}
					onclick={() => (editor = false)}
					aria-label="close service editor"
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
						<label for="service-title" class="block text-sm text-ink-soft">what do you offer?</label
						><input
							id="service-title"
							name="n"
							value={selected?.n ?? ''}
							required
							maxlength="80"
							placeholder="e.g. i build fast websites"
							class="min-h-11 text-base"
						/>
					</div>
					<div class="space-y-2">
						<label for="service-description" class="block text-sm text-ink-soft"
							>what's included?</label
						><textarea
							id="service-description"
							name="a"
							required
							maxlength="2000"
							rows="5"
							class="text-base leading-relaxed"
							placeholder="say what you do, who it's for, and what they get"
							>{selected?.a ?? ''}</textarea
						>
					</div>
					<div class="space-y-2">
						<label for="service-price" class="block text-sm text-ink-soft"
							>price or terms <span>(optional)</span></label
						><input
							id="service-price"
							name="p"
							value={selected?.p ?? ''}
							maxlength="80"
							placeholder="e.g. from $150, or let's discuss"
							class="min-h-11 text-base"
						/>
					</div>
					<div class="flex flex-wrap gap-3">
						<button class="{action} btn-amber" type="submit" disabled={busy}
							>{busy ? 'saving…' : 'save service'}</button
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
			<a class={action} href={resolve('/services')}>try again</a>
		</div>
	{:else if data.l.length}
		<ul class="space-y-4">
			{#each data.l as service (service.i)}
				<li class="card space-y-4 p-6">
					<div class="flex flex-wrap items-baseline justify-between gap-3">
						<h2 class="min-w-0 break-words text-xl font-medium">{service.n}</h2>
						{#if service.p}<span class="break-words text-base text-ink-soft tabular-nums"
								>{service.p}</span
							>{/if}
					</div>
					<p
						class="max-w-prose whitespace-pre-wrap break-words text-base leading-relaxed text-ink-soft"
					>
						{service.a}
					</p>
					<div class="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
						<a
							class="inline-flex min-h-11 items-center break-all text-sm text-ink-soft underline underline-offset-4 hover:text-ink"
							href={resolve('/@[username]', { username: service.h })}>@{service.h}</a
						>
						{#if data.user?.id === service.u}
							<div class="flex flex-wrap gap-2">
								<button class={action} onclick={() => edit(service)}>edit</button>
								<form
									method="POST"
									action="?/remove"
									use:enhance={({ cancel }) => {
										if (!confirm('remove this service?')) cancel();
									}}
								>
									<input type="hidden" name="i" value={service.i} /><button
										class={action}
										type="submit">remove</button
									>
								</form>
							</div>
						{:else}
							<a
								class={action}
								href={data.user
									? resolve('/@chat/[username]', { username: service.h })
									: resolve(
											`/login?next=${encodeURIComponent(resolve('/@chat/[username]', { username: service.h }))}`
										)}>message <ArrowRight size={16} /></a
							>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
	{:else}
		<div class="flex flex-col items-start gap-4 rounded-xl border border-line p-8">
			<BriefcaseBusiness size={28} class="text-ink-soft" />
			<h2 class="text-xl">
				{data.q ? 'no services found here' : 'be the first to offer a service'}
			</h2>
			<p class="max-w-prose text-base leading-relaxed text-ink-soft">
				{data.q
					? 'try different words or look through more services.'
					: 'have a skill someone needs? tell people what you do and let them message you.'}
			</p>
			{#if !data.q}<button
					class={action}
					onclick={() =>
						data.user ? edit(null) : (location.href = resolve('/login?next=%2Fservices'))}
					>offer a service</button
				>{/if}
		</div>
	{/if}
	{#if data.c}<a class={action} href={more}>more services <ArrowRight size={16} /></a>{/if}
</section>
