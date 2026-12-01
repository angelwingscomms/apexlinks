<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { Search, X, LoaderCircle, Plus, BellRing, Check } from '@lucide/svelte';
	import { chat_url } from '$lib/links';
	import { arrange, type Here, type View } from '$lib/near';
	import ListingCard from '$lib/components/ListingCard.svelte';
	import NearBar from '$lib/components/NearBar.svelte';
	import type { Discover } from '$lib/server/discover';
	import Seo from '$lib/components/Seo.svelte';
	import { ORIGIN, SITE, TAGLINE, DESC } from '$lib/seo';

	let { data, form } = $props();

	let q = $state(data.q);
	let found = $state<Discover>(data.found);
	// the words the shelves below are answering, which lag q while a search is in flight
	let shown_q = $state(data.q);
	let loading = $state(false);
	let here = $state<Here | null>(data.here);
	let view = $state<View>('best');
	let failed = $state(false);

	const cache = new Map<string, Discover>([[data.q.trim().toLowerCase(), data.found]]);
	let timer: ReturnType<typeof setTimeout> | undefined;
	let ctl: AbortController | undefined;

	const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

	function show(key: string, d: Discover) {
		const me = data.user?.id;
		found = me ? { ...d, people: d.people.filter((p) => p.id !== me) } : d;
		shown_q = key;
		loading = false;
		const url = key ? `/?q=${encodeURIComponent(key)}` : '/';
		try {
			replaceState(url, {});
		} catch {}
	}

	async function run(key: string) {
		ctl?.abort();
		const have = cache.get(key);
		if (have) return show(key, have);
		ctl = new AbortController();
		loading = true;
		failed = false;
		try {
			const r = await fetch(`/api/discover?q=${encodeURIComponent(key)}`, { signal: ctl.signal });
			if (!r.ok) throw new Error(String(r.status));
			const d = (await r.json()) as Discover;
			if (!d.busy) cache.set(key, d);
			if (norm(q) === key) show(key, d);
		} catch (e) {
			if ((e as Error).name === 'AbortError') return;
			loading = false;
			failed = true;
		}
	}

	// every keystroke would spend one of the app's 20 embeddings a minute, so wait for a pause
	function typed() {
		clearTimeout(timer);
		const key = norm(q);
		if (key.length === 1) return;
		timer = setTimeout(() => run(key), key ? 450 : 0);
	}

	function clear() {
		q = '';
		clearTimeout(timer);
		run('');
	}

	onDestroy(() => {
		clearTimeout(timer);
		ctl?.abort();
	});

	let total = $derived(found.people.length + found.listings.length);
	let searching = $derived(!!shown_q && !found.busy);
	let shown = $derived(arrange(found.listings, here, view).slice(0, 12));
	let close = $derived(shown.some((l) => l.km !== undefined && l.km < 50));
	// a search with nothing close is a lead: the asker hears when someone lists it
	let lead = $derived(
		searching && !arrange(found.listings, here, 'near').some((l) => l.km !== undefined && l.km < 50)
	);
	let asking = $state(false);
	let wanted = $derived(form?.wanted && norm(form.wanted) === shown_q ? form.wanted : '');
	let want_form = $state<HTMLFormElement>();

	// back from sign-in with the ask still pending
	onMount(() => {
		if (page.url.searchParams.get('w') !== '1') return;
		if (data.user && shown_q) want_form?.requestSubmit();
		try {
			replaceState(`/?q=${encodeURIComponent(shown_q)}`, {});
		} catch {}
	});

	const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
	let summary = $derived(
		[
			found.listings.length && plural(found.listings.length, 'listing'),
			found.people.length && plural(found.people.length, 'person', 'people')
		]
			.filter(Boolean)
			.join(' · ')
	);

	const pct = (s?: number) => (s === undefined ? '' : `${Math.round(s * 100)}%`);
</script>

<Seo
	title="{TAGLINE} · {SITE}"
	description={DESC}
	path="/"
	ld={[
		{
			'@context': 'https://schema.org',
			'@type': 'WebSite',
			'@id': `${ORIGIN}/#site`,
			name: SITE,
			alternateName: 'apex links',
			url: `${ORIGIN}/`,
			description: DESC,
			publisher: { '@id': `${ORIGIN}/#org` },
			potentialAction: {
				'@type': 'SearchAction',
				target: { '@type': 'EntryPoint', urlTemplate: `${ORIGIN}/?q={search_term_string}` },
				'query-input': 'required name=search_term_string'
			}
		},
		{
			'@context': 'https://schema.org',
			'@type': 'Organization',
			'@id': `${ORIGIN}/#org`,
			name: SITE,
			url: `${ORIGIN}/`,
			logo: `${ORIGIN}/icons/icon-512.png`
		}
	]}
/>

<div class="mx-auto w-full max-w-[900px] pb-16">
	<section class="pt-8 sm:pt-14">
		<h1 class="display text-[clamp(32px,6vw,56px)]">
			find what you need,<br class="max-sm:hidden" /> near you or
			<span class="text-accent">anywhere.</span>
		</h1>

		<form
			class="mt-7"
			role="search"
			onsubmit={(e) => (e.preventDefault(), clearTimeout(timer), run(norm(q)))}
		>
			<label class="sr-only" for="into">what are you looking for?</label>
			<div class="relative">
				<Search
					size={20}
					class="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-mute"
				/>
				<input
					id="into"
					class="into w-full"
					type="search"
					enterkeyhint="search"
					autocomplete="off"
					maxlength="120"
					placeholder="try phone repair, logo design, leather bag…"
					bind:value={q}
					oninput={typed}
				/>
				<div class="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-1">
					{#if loading}
						<LoaderCircle size={18} class="spin mr-2 text-mute" aria-label="searching" />
					{:else if q}
						<button
							type="button"
							class="flex h-10 w-10 items-center justify-center rounded-full text-mute hover:bg-panel hover:text-ink"
							onclick={clear}
							aria-label="clear search"><X size={17} /></button
						>
					{/if}
				</div>
			</div>
		</form>

		<div class="mt-3"><NearBar bind:here bind:view /></div>

		<p class="mt-4 min-h-5 text-[12.5px] text-mute" aria-live="polite">
			{#if failed}
				search didn’t respond. <button class="text-accent underline" onclick={() => run(norm(q))}
					>try again</button
				>
			{:else if found.busy}
				search is a little busy right now, so here’s what’s new instead.
			{:else if searching}
				{total ? `${summary} for “${shown_q}”` : `nothing for “${shown_q}” yet.`}
			{:else}
				just type what you’re looking for — we’ll match nearby and remote listings.
			{/if}
		</p>
	</section>

	<div class="results mt-6 grid gap-10" class:dim={loading}>
		{#if shown.length}
			<section>
				<header class="shelf">
					<h2>{searching ? 'products and services' : close ? 'near you' : 'just listed'}</h2>
				</header>
				<ul class="grid gap-2.5 sm:grid-cols-2">
					{#each shown as l, i (l.i)}
						<li class="reveal" style="--i:{i}"><ListingCard {l} rough={!!here?.ip} /></li>
					{/each}
				</ul>
			</section>
		{:else if found.listings.length}
			<p class="text-[13px] text-mute">
				nothing {view === 'remote' ? 'remote or shippable' : 'near you'} yet.
				<button class="text-accent underline" onclick={() => (view = 'best')}
					>show best match</button
				>
			</p>
		{/if}

		{#if found.people.length}
			<section>
				<header class="shelf">
					<h2>people</h2>
				</header>
				<ul class="grid gap-2.5 sm:grid-cols-2">
					{#each found.people as p, i (p.id)}
						<li class="card person reveal relative flex flex-col" style="--i:{i}">
							<div class="flex items-baseline justify-between gap-3">
								<a
									class="font-display text-[16px] font-medium after:absolute after:inset-0"
									href="/@{p.n}">{p.n}</a
								>
								{#if p.s !== undefined}<span class="text-[12px] text-accent">{pct(p.s)} match</span
									>{/if}
							</div>
							{#if p.at || p.g}
								<div class="mt-0.5 text-[12px] text-mute">
									{[p.g, p.at].filter(Boolean).join(' · ')}
								</div>
							{/if}
							{#if p.a}<p class="clamp mt-2 text-[13px] leading-[1.55] text-ink-soft">{p.a}</p>{/if}
							<a href={chat_url(p.n, p.id)} class="btn relative mt-3 self-start">message</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if lead}
			<section class="card lead flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
				{#if wanted}
					<Check size={22} class="shrink-0 text-accent" />
					<p class="flex-1 text-[15px]">
						got it — we’ll message you as soon as someone lists “{wanted}”.
					</p>
				{:else}
					<div class="flex-1">
						<h2 class="font-display text-[19px]">
							nobody {here?.pl ? `around ${here.pl}` : 'nearby'} has listed “{shown_q}” yet.
						</h2>
						<p class="mt-1 text-[13.5px] text-ink-soft">
							leave a heads-up and we’ll message you when someone posts it.
						</p>
						{#if form?.e}<p class="mt-2 text-sm text-danger" role="alert">{form.e}</p>{/if}
					</div>
					<form
						bind:this={want_form}
						method="POST"
						action="?/want"
						use:enhance={() => {
							asking = true;
							return async ({ update }) => {
								await update({ reset: false, invalidateAll: false });
								asking = false;
							};
						}}
					>
						<input type="hidden" name="q" value={shown_q} />
						<button class="btn btn-amber shrink-0" disabled={asking}
							><BellRing size={15} /> {asking ? 'saving…' : 'let me know when someone posts it'}</button
						>
					</form>
				{/if}
			</section>
		{/if}

		<section class="cta card flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
			<div class="flex-1">
				<h2 class="font-display text-[22px] tracking-[-0.01em]">got something to sell or offer?</h2>
				<p class="mt-1.5 max-w-[48ch] text-[14px] leading-[1.6] text-ink-soft">
					post it in a minute and get your own link to share. people nearby can find you — or anyone,
					if you ship or work online. completely free.
				</p>
			</div>
			<a class="btn btn-amber shrink-0" href="/new"><Plus size={15} /> post a listing</a>
		</section>
	</div>
</div>

<style>
	.into {
		height: 60px;
		padding: 0 56px 0 48px;
		font-size: 17px;
		border-radius: 16px;
		border: 1px solid var(--color-line-2);
		background: var(--color-panel-solid);
		color: var(--color-ink);
		transition:
			border-color 0.2s,
			box-shadow 0.2s;
	}
	.into:focus {
		outline: none;
		border-color: var(--color-accent);
		box-shadow: 0 0 0 4px var(--color-accent-soft);
	}
	.into::-webkit-search-cancel-button {
		display: none;
	}
	.shelf {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		margin-bottom: 12px;
	}
	.shelf h2 {
		font-size: 13px;
		color: var(--color-mute);
	}
	.shelf a {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-height: 32px;
		font-size: 12.5px;
		color: var(--color-ink-soft);
	}
	.shelf a:hover {
		color: var(--color-accent);
	}
	.clamp {
		display: -webkit-box;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.lead {
		border-color: var(--color-accent);
	}
	.results {
		transition: opacity 0.2s;
	}
	.results.dim {
		opacity: 0.55;
	}
	:global(.spin) {
		animation: spin 0.8s linear infinite;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
</style>
