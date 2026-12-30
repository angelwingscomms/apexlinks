<script lang="ts">
	import { page } from '$app/state';
	import { COLOURS, choices, key, type Options } from '$lib/options';

	// the owner taps what is gone. The first tap saves at once; taps made meanwhile share the next save
	let { l, id }: { l: Options; id: string } = $props();
	const start = $state.snapshot(l) as Options;
	let so = $state(start.so ?? []);
	let said = $state('');

	const all = choices(start);
	const rows = start.cl ?? [''];
	const sizes = start.sz ?? [''];

	const to = `${page.url.pathname}?/stock`;
	let saving = false;
	let again = false;
	async function save() {
		if (saving) return void (again = true);
		saving = true;
		said = 'saving…';
		const body = new FormData();
		body.append('i', id);
		body.append('so', JSON.stringify(so));
		// keepalive: the save still lands when the owner taps and leaves
		const ok = await fetch(to, {
			method: 'POST',
			body,
			headers: { 'x-sveltekit-action': 'true' },
			keepalive: true
		})
			.then(async (r) => r.ok && (await r.json()).type === 'success')
			.catch(() => false);
		saving = false;
		if (again) {
			again = false;
			return save();
		}
		said = ok ? 'saved' : 'not saved. check your connection and tap again.';
	}
	function set(next: string[]) {
		so = next;
		save();
	}
	const flip = (k: string) => set(so.includes(k) ? so.filter((x) => x !== k) : [...so, k]);
</script>

<section class="space-y-4" aria-label="what is left">
	{#if all.length > 1}
		<div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
			<p class="text-sm text-ink-soft">sold something? tap it and buyers see it’s gone.</p>
			<span class="text-[12px] text-mute" aria-live="polite">{said}</span>
		</div>
		{#each rows as c (c)}
			<div class="space-y-2">
				{#if c && start.sz}<p class="flex items-center gap-2 text-[13px] text-ink-soft">
						{#if COLOURS[c]}<i class="dot" style="background:{COLOURS[c]}"></i>{/if}{c}
					</p>{/if}
				<div class="flex flex-wrap gap-2">
					{#each sizes as s (s)}
						{@const k = key(s, c)}
						<button
							type="button"
							class="pick"
							class:gone={so.includes(k)}
							aria-pressed={so.includes(k)}
							aria-label="{[s, c].filter(Boolean).join(', ')}: sold out"
							onclick={() => flip(k)}
							>{#if !s && COLOURS[c]}<i style="background:{COLOURS[c]}"></i>{/if}{s || c}</button
						>
					{/each}
				</div>
			</div>
		{/each}
	{/if}
	<div class="flex flex-wrap items-center gap-3">
		<button
			type="button"
			class="btn min-h-11"
			onclick={() => set(so.length === all.length ? [] : [...all])}
			>{so.length === all.length ? 'it’s back in stock' : 'mark it all sold out'}</button
		>
		{#if all.length === 1}<span class="text-[12px] text-mute" aria-live="polite">{said}</span>{/if}
	</div>
</section>

<style>
	.dot {
		width: 12px;
		height: 12px;
		border-radius: 50%;
		border: 1px solid var(--color-line-2);
	}
</style>
