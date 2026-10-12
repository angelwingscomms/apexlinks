<script lang="ts">
	import { answer_max, color_dot } from '$lib/tod';
	import { seat_min } from '$lib/seat';
	import type { SeatClient } from '$lib/seat_client.svelte';

	let { s, names, spicy }: { s: SeatClient; names: Record<string, string>; spicy: boolean } =
		$props();

	let ticked = $state(false);
	const seat = $derived(s.view?.s ?? null);
	const count = $derived(s.view?.c.length ?? 0);
	const others = $derived((s.view?.c ?? []).map(([uid]) => uid).filter((uid) => uid !== s.me));
	const holder = $derived(seat ? (names[seat.t] ?? 'someone') : '');
	const clock = $derived(Math.ceil((seat?.a ? s.answer_left_ms : s.pick_left_ms) / 1000));
	const disabled = $derived(s.busy || !s.view);
</script>

<section
	class="flex shrink-0 flex-col gap-2 border-b border-line py-2.5 text-[13px] text-ink-soft"
	aria-label="truth or dare in this room"
>
	{#if !s.view}
		<p class="text-mute">loading the seat…</p>
	{:else if !s.in_circle}
		<div class="flex flex-wrap items-center gap-x-3 gap-y-2">
			<span class="font-display text-[15px] text-ink">truth or dare · {count} in</span>
			{#if spicy}
				<label class="flex items-center gap-1.5"
					><input class="!w-auto shrink-0" type="checkbox" bind:checked={ticked} />i’m 18 or older</label
				>
			{/if}
			<button class="btn btn-amber" {disabled} onclick={() => s.join(ticked)}>i’m in</button>
		</div>
	{:else if !seat}
		<div class="flex flex-wrap items-center gap-x-3 gap-y-2">
			{#if count < seat_min}
				<span>need {seat_min} in the circle</span>
			{:else if spicy}
				<button class="btn" {disabled} onclick={() => s.deal('b')}>{color_dot.b} deal</button>
				<button class="btn" disabled={disabled || !s.adult} onclick={() => s.deal('r')}
					>{color_dot.r} deal</button
				>
			{:else}
				<button class="btn btn-amber" {disabled} onclick={() => s.deal('b')}>deal</button>
			{/if}
			<button class="btn btn-ghost" {disabled} onclick={() => s.leave()}>i’m out</button>
		</div>
	{:else if seat.t !== s.me}
		<div class="flex flex-wrap items-center gap-x-3 gap-y-2">
			<span>{color_dot[seat.c]} {holder} is in the seat · {clock}s</span>
			{#if seat.q && seat.k !== 'p'}
				<span class="font-display text-[15px] text-ink">{seat.q.x}</span>
			{:else if seat.k === 'p'}
				<span>took paranoia</span>
			{/if}
		</div>
	{:else if seat.a === 0}
		<div class="flex flex-wrap items-center gap-x-3 gap-y-2">
			<span>{color_dot[seat.c]} you’re in the seat · {clock}s</span>
			<button class="btn btn-amber" {disabled} onclick={() => s.take('t')}>truth</button>
			<button class="btn btn-amber" {disabled} onclick={() => s.take('d')}>dare</button>
			<button class="btn" {disabled} onclick={() => s.take('p')}>paranoia</button>
			<button class="btn btn-ghost" {disabled} onclick={() => s.pass()}>pass</button>
		</div>
	{:else if seat.k === 'p'}
		<div class="flex flex-col gap-2">
			<p class="font-display text-[15px] text-ink">🤫 only you see this: {seat.q?.x}</p>
			<div class="flex flex-wrap items-center gap-2">
				<span>name someone · {clock}s</span>
				{#each others as uid (uid)}
					<button class="btn" {disabled} onclick={() => s.name(uid)}
						>{names[uid] ?? 'someone'}</button
					>
				{/each}
				<button class="btn btn-ghost" {disabled} onclick={() => s.pass()}>pass</button>
			</div>
		</div>
	{:else}
		<div class="flex flex-col gap-2">
			<p class="font-display text-[15px] text-ink">{color_dot[seat.c]} {seat.q?.x}</p>
			<div class="flex flex-wrap items-center gap-2">
				<span>{clock}s</span>
				<textarea
					class="min-w-0 flex-1 rounded-xl border border-line bg-panel-solid p-2 text-sm"
					rows="2"
					maxlength={answer_max}
					bind:value={s.draft}
					placeholder="your answer"
					aria-label="your answer"></textarea>
				<button
					class="btn btn-amber"
					disabled={disabled || !s.draft.trim()}
					onclick={() => s.answer()}>send</button
				>
				<button class="btn btn-ghost" {disabled} onclick={() => s.pass()}>pass</button>
			</div>
		</div>
	{/if}
	{#if s.fault}
		<p class="flex flex-wrap items-center gap-2 text-danger">
			{s.fault}
			<button class="btn btn-ghost" disabled={s.busy} onclick={() => s.refresh()}>retry</button>
		</p>
	{/if}
</section>
