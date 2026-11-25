<script lang="ts">
	import { onDestroy } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { Search, X, LoaderCircle, ArrowRight, Users, Sparkles } from '@lucide/svelte';
	import { chat_url } from '$lib/links';
	import type { Discover } from '$lib/server/discover';

	let { data } = $props();

	const IDEAS = ['chess', 'music production', 'football', 'startups', 'anime', 'fitness', 'faith', 'new in town'];

	let q = $state(data.q);
	let found = $state<Discover>(data.found);
	// the words the shelves below are answering, which lag q while a search is in flight
	let shown_q = $state(data.q);
	let loading = $state(false);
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

	function pick(idea: string) {
		q = idea;
		clearTimeout(timer);
		run(idea);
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

	let total = $derived(
		found.people.length + found.rooms.length + found.posts.length + found.listings.length
	);
	let searching = $derived(!!shown_q && !found.busy);

	const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
	let summary = $derived(
		[
			found.people.length && plural(found.people.length, 'person', 'people'),
			found.rooms.length && plural(found.rooms.length, 'room'),
			found.posts.length && plural(found.posts.length, 'post'),
			found.listings.length && plural(found.listings.length, 'listing')
		]
			.filter(Boolean)
			.join(' · ')
	);

	const pct = (s?: number) => (s === undefined ? '' : `${Math.round(s * 100)}%`);
	const DESC =
		'find people who share what you are into. type an interest and see the people, live rooms, posts and listings that match.';
</script>

<svelte:head>
	<title>apexlinks — meet people by what they are into</title>
	<meta name="description" content={DESC} />
	<link rel="canonical" href="{data.o}/" />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="apexlinks" />
	<meta name="twitter:card" content="summary" />
	<meta property="og:title" content="apexlinks — meet people by what they are into" />
	<meta property="og:description" content={DESC} />
	<meta property="og:url" content="{data.o}/" />
	<meta property="og:image" content="{data.o}/icons/icon-512-maskable.png" />
	{@html `<script type="application/ld+json">${JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'WebSite',
		name: 'apexlinks',
		url: `${data.o}/`,
		description: DESC,
		potentialAction: {
			'@type': 'SearchAction',
			target: `${data.o}/?q={search_term_string}`,
			'query-input': 'required name=search_term_string'
		}
	}).replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<div class="mx-auto w-full max-w-[900px] pb-16">
	<section class="pt-8 sm:pt-14">
		<div class="eyebrow">apexlinks</div>
		<h1 class="display mt-3 text-[clamp(34px,7vw,64px)]">
			meet people by what<br class="hidden sm:block" /> they are <span class="text-accent">into.</span>
		</h1>

		<form class="mt-7" role="search" onsubmit={(e) => (e.preventDefault(), clearTimeout(timer), run(norm(q)))}>
			<label class="sr-only" for="into">what are you into?</label>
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
					placeholder="what are you into?"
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

		<div class="ideas -mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" aria-label="ideas">
			{#each IDEAS as idea (idea)}
				<button
					type="button"
					class="idea {norm(q) === idea ? 'on' : ''}"
					onclick={() => pick(idea)}>{idea}</button
				>
			{/each}
		</div>

		<p class="mt-4 min-h-5 text-[12.5px] text-mute" aria-live="polite">
			{#if failed}
				search did not answer. <button class="text-accent underline" onclick={() => run(norm(q))}
					>try again</button
				>
			{:else if found.busy}
				search is busy for a moment — here is what is new instead.
			{:else if searching}
				{total ? `${summary} for “${shown_q}”` : `nothing for “${shown_q}” yet`}
			{:else}
				type anything: a hobby, a craft, a city, a belief.
			{/if}
		</p>
	</section>

	<div class="results mt-6 grid gap-10" class:dim={loading}>
		{#if searching && !total}
			<section class="card p-6 sm:p-8">
				<h2 class="font-display text-[22px] tracking-[-0.01em]">be the first for “{shown_q}”.</h2>
				<p class="mt-2 max-w-[52ch] text-[14px] leading-[1.6] text-ink-soft">
					no one has said they are into this yet. put it on your card so the next person who
					searches finds you, or start a room for it.
				</p>
				<div class="mt-5 flex flex-wrap gap-2">
					<a class="btn btn-amber" href="/chatbot">add it to my card</a>
					<a class="btn" href="/rooms">start a room</a>
				</div>
			</section>
		{/if}

		{#if found.people.length}
			<section>
				<header class="shelf">
					<h2>people</h2>
					<a href="/find?q={encodeURIComponent(shown_q)}">see all <ArrowRight size={13} /></a>
				</header>
				<ul class="grid gap-2.5 sm:grid-cols-2">
					{#each found.people as p, i (p.id)}
						<li class="card person reveal relative flex flex-col" style="--i:{i}">
							<div class="flex items-baseline justify-between gap-3">
								<a class="font-display text-[16px] font-medium after:absolute after:inset-0" href="/@{p.n}"
									>{p.n}</a
								>
								{#if p.s !== undefined}<span class="text-[12px] text-accent">{pct(p.s)} match</span>{/if}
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

		{#if found.rooms.length}
			<section>
				<header class="shelf">
					<h2>{searching ? 'rooms' : 'live rooms'}</h2>
					<a href="/rooms">all rooms <ArrowRight size={13} /></a>
				</header>
				<ul class="grid gap-2.5 sm:grid-cols-2">
					{#each found.rooms as r, i (r.id)}
						<li class="reveal" style="--i:{i}">
							<a class="card person flex h-full flex-col" href="/~{r.id}">
								<span class="font-display text-[16px] font-medium">{r.name}</span>
								{#if r.description}<p class="clamp mt-1 text-[13px] leading-[1.55] text-ink-soft">
										{r.description}
									</p>{/if}
								<span class="mt-auto flex items-center gap-1.5 pt-3 text-[12px] text-mute">
									<Users size={13} />
									{plural(r.m, 'member')}
								</span>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if found.posts.length}
			<section>
				<header class="shelf">
					<h2>{searching ? 'on the board' : 'new on the board'}</h2>
					<a href="/board">the board <ArrowRight size={13} /></a>
				</header>
				<ul class="grid gap-2.5">
					{#each found.posts as p, i (p.id)}
						<li class="reveal" style="--i:{i}">
							<a href="/p/{p.id}" class="card block hover:border-line-2">
								<p class="clamp break-words text-[14.5px] leading-relaxed text-ink">{p.x}</p>
								<p class="mt-1.5 flex items-center gap-2 text-[11.5px] text-mute">
									{#if p.u && !p.an}<span class="text-ink">@{p.u}</span>{/if}
									<span class={p.rc ? 'text-accent' : ''}>{plural(p.rc, 'reply', 'replies')}</span>
								</p>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if found.listings.length}
			<section>
				<header class="shelf">
					<h2>{searching ? 'made and offered' : 'just listed'}</h2>
					<a href="/products">products <ArrowRight size={13} /></a>
				</header>
				<ul class="grid gap-2.5 sm:grid-cols-2">
					{#each found.listings as l, i (l.i)}
						<li class="reveal" style="--i:{i}">
							<a
								class="card person flex h-full flex-col"
								href={l.k === 'product' ? '/products' : '/services'}
							>
								<div class="flex items-baseline justify-between gap-3">
									<span class="font-display text-[16px] font-medium">{l.n}</span>
									{#if l.p}<span class="shrink-0 text-[13px] text-ink">{l.p}</span>{/if}
								</div>
								<p class="clamp mt-1 text-[13px] leading-[1.55] text-ink-soft">{l.a}</p>
								<span class="mt-auto pt-3 text-[12px] text-mute">{l.k} · @{l.h}</span>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		<section class="cta card flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
			<div class="flex-1">
				<h2 class="font-display text-[22px] tracking-[-0.01em]">want people to find you?</h2>
				<p class="mt-1.5 max-w-[48ch] text-[14px] leading-[1.6] text-ink-soft">
					talk to the ai for a minute. it asks what you are into and writes your card, so you show
					up when someone searches for it.
				</p>
			</div>
			<a class="btn btn-amber shrink-0 self-start sm:self-auto" href="/chatbot">
				<Sparkles size={14} /> let the ai write my card
			</a>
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
	.ideas {
		scrollbar-width: none;
	}
	.idea {
		flex: none;
		min-height: 36px;
		padding: 0 14px;
		border-radius: 999px;
		border: 1px solid var(--color-line);
		font-size: 13px;
		color: var(--color-ink-soft);
		transition:
			border-color 0.2s,
			color 0.2s,
			background 0.2s;
	}
	.idea:hover {
		border-color: var(--color-line-2);
		color: var(--color-ink);
	}
	.idea.on {
		border-color: var(--color-accent);
		background: var(--color-accent-soft);
		color: var(--color-ink);
	}
	.shelf {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		margin-bottom: 12px;
	}
	.shelf h2 {
		font-size: 10px;
		letter-spacing: 0.24em;
		text-transform: uppercase;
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
