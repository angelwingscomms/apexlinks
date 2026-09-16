<script lang="ts">
	let rows = $state<{ r: 'u' | 'b'; t: string }[]>([]);
	let sid = $state('');
	let q = $state('');
	let busy = $state(false);
	let err = $state('');

	async function send() {
		const prompt = q.trim();
		if (!prompt || busy) return;
		q = '';
		err = '';
		rows = [...rows, { r: 'u', t: prompt }];
		busy = true;
		try {
			const res = await fetch('/api/bot', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ prompt, session: sid || undefined })
			});
			const v = (await res.json().catch(() => ({}))) as { s?: string; o?: string; message?: string };
			if (!res.ok) {
				err = v.message || 'min down';
				return;
			}
			if (v.s) sid = v.s;
			rows = [...rows, { r: 'b', t: v.o || '' }];
		} catch {
			err = 'min down';
		} finally {
			busy = false;
		}
	}
</script>

<div class="wrap flex min-h-0 flex-1 flex-col gap-4 py-6">
	<p class="eyebrow">bot</p>
	<p class="text-sm text-mute">tell it to do stuff. one session until you refresh.</p>
	<div class="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
		{#each rows as row, i (i)}
			<div class="text-sm {row.r === 'u' ? 'text-ink' : 'text-ink-soft'}">
				<span class="text-[10px] uppercase tracking-[0.2em] text-faint"
					>{row.r === 'u' ? 'you' : 'bot'}</span
				>
				<p class="mt-1 whitespace-pre-wrap">{row.t}</p>
			</div>
		{/each}
	</div>
	{#if err}
		<p class="text-sm text-danger">{err}</p>
	{/if}
	<form
		class="flex gap-2"
		onsubmit={(e) => {
			e.preventDefault();
			send();
		}}
	>
		<input
			class="min-w-0 flex-1 rounded-sm border border-line bg-panel px-3 py-2 text-sm text-ink"
			bind:value={q}
			placeholder="change my username…"
			disabled={busy}
		/>
		<button class="btn btn-amber px-3 py-2 text-sm" type="submit" disabled={busy}>send</button>
	</form>
</div>
