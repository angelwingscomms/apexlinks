<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { ago } from '$lib/time';
	import type { PostView } from '$lib/server/posts';

	let {
		data
	}: {
		data: { posts: PostView[]; next?: number; user?: { id: string; username: string } | null };
	} = $props();

	let x = $state('');
	// whispers: anonymous unless you choose to sign it
	let anon = $state(true);
	let q = $state('');
	let found = $state<PostView[] | null>(null);
	let note = $state('');
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function find(qs: string) {
		note = '';
		const r = await fetch(`/api/posts/search?${qs}`).catch(() => null);
		if (r?.status === 409) {
			found = [];
			note = 'no_profile';
			return;
		}
		if (!r?.ok) {
			found = [];
			note = 'down';
			return;
		}
		found = ((await r.json()) as { posts: PostView[] }).posts;
	}

	function typed() {
		clearTimeout(timer);
		if (!q.trim()) {
			found = null;
			return;
		}
		timer = setTimeout(() => find(`q=${encodeURIComponent(q.trim())}`), 540);
	}

	function latest() {
		clearTimeout(timer);
		q = '';
		found = null;
		note = '';
	}

	let shown = $derived(found ?? data.posts);
	let posting = $state(false);
	let err = $state('');

	async function post() {
		if (!x.trim() || posting) return;
		posting = true;
		err = '';
		const r = await fetch('/api/posts', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ x, anon })
		}).catch(() => null);
		posting = false;
		if (!r?.ok) {
			err = r?.status === 429 ? 'too fast — wait a moment' : 'could not post, try again';
			return;
		}
		x = '';
		await invalidateAll();
	}
</script>

<svelte:head>
	<link rel="canonical" href="https://apexlinks.org/board" />
	<title>apexlinks — the board</title>
	<meta
		name="description"
		content="say what you feel, anonymously. search posts by feeling, or find the ones that sound like you."
	/>
</svelte:head>

<div class="mx-auto w-full max-w-[640px]">
	<p class="eyebrow mb-1">the board</p>
	<h1 class="h1 mb-5">say what you feel.</h1>

	<form
		onsubmit={(e) => {
			e.preventDefault();
			post();
		}}
	>
		<div class="card">
			<textarea
				class="w-full resize-none bg-transparent text-[15px] leading-relaxed text-ink outline-none placeholder:text-mute"
				rows="3"
				maxlength={1000}
				placeholder="anything, to everyone…"
				bind:value={x}></textarea>
			<div class="mt-2 flex items-center justify-between">
				<button
					type="button"
					class="text-[12px] {anon ? 'text-mute' : 'text-ink'}"
					aria-pressed={anon}
					onclick={() => (anon = !anon)}
				>
					{anon ? 'anonymous' : `post as @${data.user?.username ?? 'you'}`}
				</button>
				<div class="flex items-center gap-2">
					<span class="text-[11px] {err ? 'text-danger' : 'text-mute'}">
						{err || `${1000 - x.length}`}
					</span>
					<button class="btn btn-amber" disabled={!x.trim() || posting}>
						{posting ? 'posting…' : 'post'}
					</button>
				</div>
			</div>
		</div>
	</form>

	<div class="mt-4 flex items-center gap-2">
		<input
			class="min-w-0 flex-1"
			type="search"
			placeholder="search by feeling: moved cities, can't sleep, happy today…"
			aria-label="search posts"
			bind:value={q}
			oninput={typed}
		/>
		<button class="btn shrink-0" onclick={() => find('me=1')}>posts like me</button>
	</div>
	{#if found}
		<button class="mt-2 text-[12px] text-mute hover:text-ink" onclick={latest}
			>back to latest</button
		>
	{/if}

	{#if note === 'no_profile'}
		<p class="mt-10 text-center text-[13px] text-mute">
			<a class="text-accent" href="/chatbot">tell apexlinks who you are first</a>, then it can find posts like
			you.
		</p>
	{:else if note === 'down'}
		<p class="mt-10 text-center text-[13px] text-mute">
			search is resting — try again in a minute.
		</p>
	{:else if shown.length === 0}
		<p class="mt-10 text-center text-[13px] text-mute">
			{found ? 'nothing like that yet — post the first one' : 'nothing here yet. be the first.'}
		</p>
	{/if}

	<div class="mt-3 space-y-2">
		{#each shown as p (p.id)}
			<a href="/p/{p.id}" class="card block hover:border-line-2">
				<p class="whitespace-pre-wrap break-words text-[14.5px] leading-relaxed text-ink">
					{p.x}
				</p>
				<p class="mt-1.5 flex items-center gap-2 text-[11px] text-mute">
					{#if p.u && !p.an}
						<span class="text-ink">@{p.u}</span>
					{/if}
					<span>· {ago(p.d)}</span>
					<span class={p.rc ? 'text-accent' : ''}>
						{p.rc}
						{p.rc === 1 ? 'reply' : 'replies'}
					</span>
				</p>
			</a>
			{#if p.u && !p.an && p.au !== data.user?.id}
				<a
					href="/@chat/{p.u}?q={p.id}"
					class="-mt-1 block pl-4 text-[11px] text-mute hover:text-ink">message @{p.u}</a
				>
			{/if}
		{/each}
	</div>

	{#if data.next && !found}
		<a href="/board?c={data.next}" class="btn mt-3 w-full" onclick={() => invalidateAll()}>
			older
		</a>
	{/if}
</div>
