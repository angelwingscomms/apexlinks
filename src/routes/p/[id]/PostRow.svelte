<script lang="ts">
	import { ago } from '$lib/time';
	import type { PostNode } from '$lib/server/posts';
	import Self from './PostRow.svelte';

	let {
		node,
		depth = 0,
		onreply
	}: {
		node: PostNode;
		depth?: number;
		onreply: (pid: string, x: string, anon?: boolean) => Promise<boolean>;
	} = $props();

	let open = $state(false);
	let x = $state('');
	let anon = $state(false);
	let busy = $state(false);

	async function send() {
		if (!x.trim() || busy) return;
		busy = true;
		const ok = await onreply(node.p.id, x, anon);
		busy = false;
		if (ok) {
			x = '';
			anon = false;
			open = false;
		}
	}
</script>

<div class="{depth ? 'mt-2 border-l border-line pl-4' : ''} {depth >= 6 ? 'ml-[-16px]' : ''}">
	<p class="whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-ink">{node.p.x}</p>
	<p class="mt-0.5 flex items-center gap-2 text-[11px] text-mute">
		{#if node.p.an}
			<span>anonymous</span>
		{:else if node.p.u}
			<a href="/@{node.p.u}" class="text-ink hover:underline">@{node.p.u}</a>
		{/if}
		<span>· {ago(node.p.d)}</span>
		<button class="transition-colors hover:text-ink" onclick={() => (open = !open)}>reply</button>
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
			<div class="mt-1 flex items-center justify-between">
				<label class="flex items-center gap-1.5 text-[11px] text-mute">
					<input type="checkbox" bind:checked={anon} />
					anonymous
				</label>
				<button class="btn px-2.5 py-1 text-[11px]" disabled={!x.trim() || busy}>
					{busy ? '…' : 'reply'}
				</button>
			</div>
		</form>
	{/if}

	{#each node.c as child (child.p.id)}
		<Self node={child} depth={depth + 1} {onreply} />
	{/each}
</div>
