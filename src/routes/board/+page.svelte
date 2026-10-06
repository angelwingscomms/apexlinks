<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { ago } from '$lib/time';
	import type { PostView } from '$lib/server/posts';

	let { data }: { data: { posts: PostView[]; next?: number } } = $props();

	let x = $state('');
	let anon = $state(false);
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
		anon = false;
		await invalidateAll();
	}
</script>

<svelte:head>
	<title>x2 — the board</title>
	<meta
		name="description"
		content="the board — posts are yours by default, or anonymous when you choose."
	/>
</svelte:head>

<div class="mx-auto w-full max-w-[640px]">
	<p class="eyebrow mb-1">the board</p>
	<h1 class="h1 mb-5">say it. your name on it.</h1>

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
				<label class="flex items-center gap-1.5 text-[11px] text-mute">
					<input type="checkbox" bind:checked={anon} class="accent-amber-500" />
					post anonymously
				</label>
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

	{#if data.posts.length === 0}
		<p class="mt-10 text-center text-[13px] text-mute">nothing here yet. be the first.</p>
	{/if}

	<div class="mt-3 space-y-2">
		{#each data.posts as p (p.id)}
			<a href="/p/{p.id}" class="card block hover:border-line-2">
				<p class="whitespace-pre-wrap break-words text-[14.5px] leading-relaxed text-ink">
					{p.x}
				</p>
				<p class="mt-1.5 flex items-center gap-2 text-[11px] text-mute">
					{#if p.an}
						<span>anonymous</span>
					{:else if p.u}
						<span class="text-ink">@{p.u}</span>
					{/if}
					<span>· {ago(p.d)}</span>
					<span class={p.rc ? 'text-accent' : ''}>
						{p.rc}
						{p.rc === 1 ? 'reply' : 'replies'}
					</span>
				</p>
			</a>
		{/each}
	</div>

	{#if data.next}
		<a href="/board?c={data.next}" class="btn mt-3 w-full" onclick={() => invalidateAll()}>
			older
		</a>
	{/if}
</div>
