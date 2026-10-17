<script lang="ts">
	import { ago } from '$lib/time';
	import type { PostNode } from '$lib/server/posts';
	import Self from './PostRow.svelte';
	import { chat_url } from '$lib/links';
	import { invalidateAll } from '$app/navigation';

	let {
		node,
		depth = 0,
		onreply,
		mine = false,
		me = ''
	}: {
		node: PostNode;
		depth?: number;
		onreply: (pid: string, x: string) => Promise<boolean>;
		/** the viewer wrote the root post: private replies are theirs to answer */
		mine?: boolean;
		me?: string;
	} = $props();

	let open = $state(false);
	let flagged = $state(false);

	async function remove() {
		if (!confirm('delete this post?')) return;
		const r = await fetch(`/api/posts/${node.p.id}`, { method: 'DELETE' }).catch(() => null);
		if (r?.ok) await invalidateAll();
	}

	async function report() {
		const r = await fetch('/api/report', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ post: node.p.id })
		}).catch(() => null);
		flagged = !!r?.ok;
	}
	let x = $state('');
	let busy = $state(false);

	async function send() {
		if (!x.trim() || busy) return;
		busy = true;
		const ok = await onreply(node.p.id, x);
		busy = false;
		if (ok) {
			x = '';
			open = false;
		}
	}
</script>

<div class="{depth ? 'mt-2 border-l border-line pl-4' : ''} {depth >= 6 ? 'ml-[-16px]' : ''}">
	<p class="whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-ink">{node.p.x}</p>
	<p class="mt-0.5 flex items-center gap-2 text-[11px] text-mute">
		{#if node.p.u && !node.p.an}
			<a href="/@{node.p.u}" class="text-ink hover:underline">@{node.p.u}</a>
		{/if}
		<span>· {ago(node.p.d)}</span>
		{#if node.p.pv}
			<span class="text-accent">only you two can see this</span>
			{#if mine && node.p.au}
				<a href={chat_url(node.p.u, node.p.au)} class="text-ink hover:underline">message them</a>
			{/if}
		{/if}
		<button class="transition-colors hover:text-ink" onclick={() => (open = !open)}>reply</button>
		{#if !node.p.dl && me && node.p.au === me}
			<button class="transition-colors hover:text-danger" onclick={remove}>delete</button>
		{:else if !node.p.dl}
			<button class="transition-colors hover:text-ink" onclick={report} disabled={flagged}
				>{flagged ? 'reported' : 'report'}</button
			>
		{/if}
		{#if node.p.u && !node.p.an && !node.p.pv && node.p.au !== me}
			<a href="/@chat/{node.p.u}?q={node.p.id}" class="transition-colors hover:text-ink">message</a>
		{/if}
	</p>

	{#if open}
		<form
			class="mt-2 pl-4"
			onsubmit={(e) => {
				e.preventDefault();
				send();
			}}
		>
			<textarea
				class="w-full resize-none rounded-[10px] border border-line bg-panel p-2.5 text-[13px] leading-relaxed text-ink outline-none placeholder:text-mute focus:border-line-2"
				rows="2"
				maxlength={1000}
				placeholder="write a reply…"
				bind:value={x}></textarea>
			<div class="mt-1 flex items-center justify-end">
				<button class="btn px-2.5 py-1 text-[11px]" disabled={!x.trim() || busy}>
					{busy ? '…' : 'reply'}
				</button>
			</div>
		</form>
	{/if}

	{#each node.c as child (child.p.id)}
		<Self node={child} depth={depth + 1} {onreply} {mine} {me} />
	{/each}
</div>
