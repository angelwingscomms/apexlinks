<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { ago } from '$lib/time';
	import type { PostNode } from '$lib/server/posts';
	import PostRow from './PostRow.svelte';

	let { data }: { data: { t: PostNode } } = $props();

	let x = $state('');
	let anon = $state(false);
	let busy = $state(false);
	let err = $state('');

	async function send_reply(pid: string, text: string, anon_flag = false): Promise<boolean> {
		err = '';
		const r = await fetch('/api/posts', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ x: text, pid, anon: anon_flag })
		}).catch(() => null);
		if (!r?.ok) {
			err = r?.status === 429 ? 'too fast — wait a moment' : 'could not post, try again';
			return false;
		}
		await invalidateAll();
		return true;
	}

	async function reply_to_root() {
		if (!x.trim() || busy) return;
		busy = true;
		const ok = await send_reply(data.t.p.id, x, anon);
		busy = false;
		if (ok) {
			x = '';
			anon = false;
		}
	}
</script>

<svelte:head>
	<title>thread — x2</title>
	<meta name="description" content={data.t.p.x.slice(0, 150)} />
</svelte:head>

<div class="mx-auto w-full max-w-[640px]">
	<a href="/board" class="eyebrow inline-block transition-colors hover:text-ink">← the board</a>

	<div class="card mt-3">
		<p class="whitespace-pre-wrap break-words text-[16px] leading-relaxed text-ink">
			{data.t.p.x}
		</p>
		<p class="mt-2 flex items-center gap-2 text-[11px] text-mute">
			{#if data.t.p.an}
				<span>anonymous</span>
			{:else if data.t.p.u}
				<a href="/@{data.t.p.u}" class="text-ink hover:underline">@{data.t.p.u}</a>
			{/if}
			<span
				>· {ago(data.t.p.d)} · {data.t.p.rc}
				{data.t.p.rc === 1 ? 'reply' : 'replies'}</span
			>
		</p>
	</div>

	<form
		class="mt-3"
		onsubmit={(e) => {
			e.preventDefault();
			reply_to_root();
		}}
	>
		<textarea
			class="w-full resize-none rounded-[12px] border border-line bg-panel p-3 text-[14px] leading-relaxed text-ink outline-none placeholder:text-mute focus:border-line-2"
			rows="2"
			maxlength={1000}
			placeholder="write a reply…"
			bind:value={x}></textarea>
		<div class="mt-1 flex items-center justify-between">
			<label class="flex items-center gap-1.5 text-[11px] text-mute">
				<input type="checkbox" bind:checked={anon} />
				post anonymously
			</label>
			<div class="flex items-center gap-2">
				<span class="text-[11px] {err ? 'text-danger' : 'text-mute'}">
					{err || `${1000 - x.length}`}
				</span>
				<button class="btn btn-amber" disabled={!x.trim() || busy}>
					{busy ? 'posting…' : 'reply'}
				</button>
			</div>
		</div>
	</form>

	{#if data.t.c.length === 0}
		<p class="mt-8 text-center text-[13px] text-mute">no replies yet.</p>
	{:else}
		<div class="mt-3">
			{#each data.t.c as child (child.p.id)}
				<PostRow node={child} depth={0} onreply={send_reply} />
			{/each}
		</div>
	{/if}
</div>
