<script lang="ts">
	let { value = [], id = 'interests' }: { value?: string[]; id?: string } = $props();
	let tags = $state<string[]>(value);
	let input = $state('');
	let status = $state('');
	let pending: Promise<void> = Promise.resolve();

	function save() {
		const interests = [...tags];
		status = 'saving…';
		pending = pending.catch(() => {}).then(async () => {
			const r = await fetch('/api/profile', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ interests }),
				keepalive: true
			});
			status = r.ok ? 'saved' : 'not saved — try again';
		}).catch(() => { status = 'not saved — try again'; });
	}

	function add() {
		const tag = input.trim();
		if (!tag || tags.some((t) => t.toLowerCase() === tag.toLowerCase())) return;
		tags = [...tags, tag];
		input = '';
		save();
	}
</script>

<div class="flex min-h-11 flex-wrap items-center gap-2 rounded-[10px] border border-line bg-panel-solid px-3 py-2 focus-within:border-accent">
	{#each tags as tag (tag)}
		<span class="flex items-center gap-1 rounded-full border border-line bg-panel px-3 py-1 text-[13px] text-ink">
			{tag}
			<button type="button" class="min-h-9 min-w-9 text-ink-soft" aria-label="remove {tag}" onclick={() => { tags = tags.filter((t) => t !== tag); save(); }}>&times;</button>
		</span>
	{/each}
	<input {id} class="min-w-[120px] flex-1 border-none bg-transparent px-1 py-1 text-[13px] text-ink outline-none placeholder:text-mute" bind:value={input} maxlength="100" placeholder="add an interest…" onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
	<button type="button" class="btn min-h-11" onclick={add}>add</button>
</div>
<p class="min-h-4 text-[12px] text-ink-soft" aria-live="polite">{status}</p>
