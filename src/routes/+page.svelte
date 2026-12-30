<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { Search, X, LoaderCircle, Plus, BellRing, Check } from '@lucide/svelte';
	import { chat_url } from '$lib/links';
	import { arrange, type Here, type View } from '$lib/near';
	import ListingCard from '$lib/components/ListingCard.svelte';
	import NearBar from '$lib/components/NearBar.svelte';
	import type { Discover } from '$lib/server/discover';
	import Seo from '$lib/components/Seo.svelte';
	import { ORIGIN, SITE, TAGLINE, DESC, WEBSITE } from '$lib/seo';

	let { data, form } = $props();

	// someone with an account; a guest who has only chatted still gets told what this is
	let known = $derived(!!data.user && !data.user.is_device);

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

	// WebMCP: when the browser gives the page an agent context, offer the search as a tool so
	// an in-browser agent can use this site the way a person does. Nothing happens without it.
	onMount(() => {
		const mc = (
			navigator as unknown as {
				modelContext?: {
					provideContext?: (o: unknown) => void;
					registerTool?: (t: unknown) => void;
				};
			}
		).modelContext;
		if (!mc) return;
		const tool = {
			name: 'search_apexlinks',
			description:
				'Search apexlinks for products, services or people by plain words. Returns matching listings and people with their page URLs.',
			inputSchema: {
				type: 'object',
				properties: { query: { type: 'string', description: 'what the user needs' } },
				required: ['query']
			},
			execute: async ({ query }: { query: string }) => {
				const r = await fetch(`/ask?q=${encodeURIComponent(query)}`);
				return await r.json();
			}
		};
		try {
			if (mc.provideContext) mc.provideContext({ tools: [tool] });
			else mc.registerTool?.(tool);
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

	// plain answers to the questions the front page gets asked, kept visible (and in FAQPage
	// JSON-LD) so a person and an agent read the same thing
	const faq = [
		{
			q: 'what is apexlinks?',
			a: 'a free place to find local services, handmade goods and people who can help, then message them directly. you can also list what you sell or offer.'
		},
		{
			q: 'is it free?',
			a: 'browsing and listing are free, and apexlinks takes no cut of a sale. price, payment and delivery are agreed between you and the other person.'
		},
		{
			q: 'do i need an account?',
			a: 'no to look around: products, services, people and rooms are readable signed out. an account is needed to list something or send a message.'
		},
		{
			q: 'how do i find something near me?',
			a: 'type what you need in plain words and set your area with the near bar. listings that are close, remote or shipping to you are ranked together.'
		},
		{
			q: 'how do i sell or offer something?',
			a: 'post it from the list button in a minute: a title, a description, photos, an optional price and the area you work in. you get your own link to share.'
		},
		{
			q: 'is it safe?',
			a: 'it is for adults 18 and over. listings are not verified, so meet in public if you meet at all, never pay in advance to a stranger, and report anyone who pressures you with the feedback button.'
		}
	];
	const faq_ld = {
		'@context': 'https://schema.org',
		'@type': 'FAQPage',
		mainEntity: faq.map((f) => ({
			'@type': 'Question',
			name: f.q,
			acceptedAnswer: { '@type': 'Answer', text: f.a }
		}))
	};
</script>

<Seo title="{TAGLINE} · {SITE}" description={DESC} path="/" ld={[WEBSITE, faq_ld]} />

<div class="mx-auto w-full max-w-[900px] pb-16">
	<section>
		{#if known}
			<h1 class="sr-only">find what you need, near you or anywhere</h1>
		{:else}
			<div class="flex flex-col items-start gap-5 pt-5 pb-9 sm:pt-12 sm:pb-14">
				<p class="flex items-center gap-2 text-[15px] font-medium sm:hidden">
					<img src="/logo.svg" alt="" class="h-5 w-5" />apexlinks
				</p>
				<h1 class="display text-[clamp(40px,11.4vw,72px)]">
					everything you sell, in <span class="text-accent">one link.</span>
				</h1>
				<p class="max-w-[40ch] text-[16px] leading-[1.5] text-ink-soft">
					add your photos and prices, then send the link to anyone. it’s free, and they don’t need
					an app to open it.
				</p>
				<a class="btn btn-amber min-h-13 px-7 text-[16px]" href="/new">make my shop</a>
			</div>
		{/if}

		<form role="search" onsubmit={(e) => (e.preventDefault(), clearTimeout(timer), run(norm(q)))}>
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
					placeholder="try phone repair or leather bag"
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
				type what you’re looking for. we’ll match what’s near you and what ships.
			{/if}
		</p>
	</section>

	<div class="results mt-6 grid grid-cols-1 gap-10" class:dim={loading}>
		{#if shown.length}
			<section>
				<header class="shelf">
					<h2>{searching ? 'products and services' : close ? 'near you' : 'just listed'}</h2>
				</header>
				<ul class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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
				<ul class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
					{#each found.people as p, i (p.id)}
						<li class="card person reveal relative flex flex-col" style="--i:{i}">
							<div class="flex items-baseline justify-between gap-3">
								<a
									class="min-w-0 font-display text-[16px] font-medium after:absolute after:inset-0"
									href="/@{p.n}">{p.n}</a
								>
								{#if p.s !== undefined}<span class="shrink-0 text-[12px] text-accent"
										>{pct(p.s)} match</span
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
							><BellRing size={15} />
							{asking ? 'saving…' : 'let me know when someone posts it'}</button
						>
					</form>
				{/if}
			</section>
		{/if}

		{#if known}<section
				class="cta card mt-4 flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8"
			>
				<div class="flex-1">
					<h2 class="font-display text-[22px] tracking-[-0.01em]">
						got something to sell or offer?
					</h2>
					<p class="mt-1.5 max-w-[48ch] text-[14px] leading-[1.6] text-ink-soft">
						post it in a minute and get your own link to share. people nearby can find you — or
						anyone, if you ship or work online. completely free.
					</p>
				</div>
				<a class="btn btn-amber shrink-0" href="/new"><Plus size={15} /> post a listing</a>
			</section>{/if}

		<section>
			<div class="shelf"><h2>common questions</h2></div>
			<div class="grid grid-cols-1 gap-2">
				{#each faq as f (f.q)}
					<details class="card px-4 py-3">
						<summary class="-mx-4 -my-3 cursor-pointer px-4 py-3 text-[14px] text-ink"
							>{f.q}</summary
						>
						<p class="mt-5 text-[13.5px] leading-[1.65] text-ink-soft">{f.a}</p>
					</details>
				{/each}
			</div>
		</section>

		<p class="text-[13px] leading-[1.7] text-mute">
			for developers and agents: the <a
				class="text-accent underline underline-offset-2"
				href={resolve('/docs')}>api docs</a
			>
			cover the public search API, and
			<a class="text-accent underline underline-offset-2" href="{resolve('/docs')}#mcp"
				><code>/mcp</code></a
			>
			is the MCP server.
		</p>
	</div>
</div>

<style>
	.into {
		height: 60px;
		padding: 0 56px 0 48px;
		font-size: 17px;
		text-overflow: ellipsis;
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
