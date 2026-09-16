<script lang="ts">
	type Row = { r: 'u' | 'b' | 'k' | 'c' | 'o'; t: string };
	let rows = $state<Row[]>([]);
	let sid = $state('');
	let q = $state('');
	let live = $state(false);
	let err = $state('');

	function add(r: Row['r'], t: string) {
		rows = [...rows, { r, t }];
	}

	async function read_lines(res: Response) {
		const reader = res.body?.getReader();
		if (!reader) throw new Error('min down');
		const dec = new TextDecoder();
		let buf = '';
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			buf += dec.decode(value, { stream: true });
			const parts = buf.split('\n');
			buf = parts.pop() || '';
			for (const line of parts) {
				if (!line.trim()) continue;
				let v: { s?: string; t?: string; x?: string; n?: string; a?: unknown; q?: boolean } = {};
				try {
					v = JSON.parse(line) as typeof v;
				} catch {
					continue;
				}
				if (v.s) sid = v.s;
				if (v.q) return;
				if (v.t === 'think' && v.x) add('k', v.x);
				else if (v.t === 'call') add('c', v.n ? `${v.n} ${JSON.stringify(v.a ?? {})}` : '');
				else if (v.t === 'out') add('o', v.n ? `${v.n} ${v.x || ''}` : v.x || '');
				else if (v.t === 'say' && v.x) add('b', v.x);
				else if (v.t === 'user' && v.x) add('u', v.x);
				else if (v.t === 'err') err = v.x || 'min bad';
			}
		}
	}

	async function send() {
		const prompt = q.trim();
		if (!prompt) return;
		q = '';
		err = '';
		if (!sid) sid = crypto.randomUUID();
		if (!live) add('u', prompt);
		const follow = live;
		if (!follow) live = true;
		try {
			const res = await fetch('/api/bot', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ prompt, session: sid })
			});
			const ct = res.headers.get('content-type') || '';
			if (ct.includes('ndjson')) {
				await read_lines(res);
			} else {
				const v = (await res.json().catch(() => ({}))) as {
					s?: string;
					q?: boolean;
					message?: string;
				};
				if (!res.ok) {
					err = v.message || 'min down';
					return;
				}
				if (v.s) sid = v.s;
			}
		} catch {
			err = 'min down';
		} finally {
			if (!follow) live = false;
		}
	}
</script>

<div class="wrap flex min-h-0 flex-1 flex-col gap-4 py-6">
	<p class="eyebrow">bot</p>
	<p class="text-sm text-mute">tell it to do stuff. send again while it works.</p>
	<div class="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
		{#each rows as row, i (i)}
			<div class="text-sm {row.r === 'u' ? 'text-ink' : 'text-ink-soft'}">
				<span class="text-[10px] uppercase tracking-[0.2em] text-faint">
					{#if row.r === 'u'}you{:else if row.r === 'k'}think{:else if row.r === 'c'}call{:else if row.r === 'o'}out{:else}bot{/if}
				</span>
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
		/>
		<button class="btn btn-amber px-3 py-2 text-sm" type="submit">send</button>
	</form>
</div>
