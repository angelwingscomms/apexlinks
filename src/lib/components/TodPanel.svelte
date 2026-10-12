<script lang="ts">
	import { media_src } from '$lib/attach';
	import {
		color_dot,
		color_label,
		custom_max,
		emoji_label,
		keeps_rule,
		nerve_line,
		other,
		rule_label,
		streak_days,
		tod_custom_after,
		tod_forfeit,
		tod_heat,
		tod_lives,
		tod_open_ms,
		tod_round,
		tod_rounds,
		tod_rules,
		tod_turns,
		type TodRule
	} from '$lib/tod';
	import type { TodClient } from '$lib/tod_client.svelte';
	import Modal from './Modal.svelte';

	let { c, n, peer }: { c: TodClient; n: string; peer?: string } = $props();
	const ring = 2 * Math.PI * 46;
	const slots = Array.from({ length: tod_lives }, (_, k) => k);
	const segs = Array.from({ length: tod_rounds }, (_, k) => k + 1);

	let adult = $state(false);
	let consent_game = $state<string | null>(null);
	let end_open = $state(false);
	let skip_open = $state(false);
	let dodge_open = $state(false);
	let writing = $state(false);

	const me = $derived(c.player);
	const them = $derived(me === 0 ? 1 : 0);
	const play = $derived(c.play);
	const disabled = $derived(c.busy || !!c.pending || !c.loaded);
	const idle = $derived(!c.game || c.game.s === 'x' || (c.game.s === 'f' && c.game.r === 'e'));
	const round = $derived(play ? tod_round(Math.min(play.n, tod_turns)) : 0);
	const rounds = $derived(play ? Math.max(play.g[0].length, play.g[1].length) : 0);
	const noun = $derived(play?.s === 'o' ? 'forfeit' : 'card');
	const dot = $derived(play?.c ? color_dot[play.c] : '');
	const headline = $derived(play?.w === null ? 'draw' : play?.w === me ? 'you won' : `${n} won`);
	const forfeit = $derived(play && play.w !== null ? play.h[other(play.w)] : null);
	const written_by = $derived(play?.x != null ? ` · written by ${play.t === me ? n : 'you'}` : '');
	const skip_label = $derived(
		play?.s === 'o' ? 'skip forfeit' : play?.x != null ? 'skip · free' : 'skip · you lose a life'
	);
	const held = $derived(
		play?.q
			? [play.u[play.t], play.q.y === 'c' ? play.q.r : undefined].filter(
					(rule): rule is TodRule => !!rule
				)
			: []
	);

	$effect(() => {
		if (consent_game !== (c.game?.i ?? null)) {
			adult = false;
			consent_game = c.game?.i ?? null;
		}
	});
</script>

{#snippet link_block()}
	<div class="flex flex-col gap-2">
		<p class="text-xs text-mute">your dare link</p>
		<p class="break-all font-mono text-xs">{c.dare_link}</p>
		<button class="btn mx-auto" onclick={() => c.copy_link()}>copy link</button>
	</div>
{/snippet}

{#snippet custom_toggle()}
	{#if (c.book?.n ?? 0) >= tod_custom_after && me !== -1}
		<label class="flex items-start gap-2 text-left text-sm"
			><input
				class="!w-auto shrink-0"
				type="checkbox"
				checked={c.takes_custom[me]}
				{disabled}
				onchange={(e) => c.set_custom(e.currentTarget.checked)}
			/>take custom cards from {n}</label
		>
	{/if}
{/snippet}

{#snippet book_line()}
	{#if c.book && c.book.n > 0 && me !== -1}
		<p class="text-xs text-mute">
			game {c.book.n + (c.play?.s === 'p' ? 1 : 0)} · you {c.book.w[me]}–{c.book.w[them]}
		</p>
	{/if}
{/snippet}

<section
	class="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col gap-6 overflow-y-auto px-4 py-6"
	aria-label="truth or dare"
>
	{#if c.fault}
		<div
			class="flex items-center justify-between gap-3 rounded-xl border border-line p-3 text-sm"
			role="status"
		>
			<p class="min-w-0 break-words">{c.fault}</p>
			<button class="btn shrink-0" disabled={c.busy} onclick={() => c.retry()}>retry</button>
		</div>
	{/if}

	{#if !c.loaded}
		<p class="m-auto text-sm text-ink-soft" role="status">loading game…</p>
	{:else if idle}
		<div class="m-auto flex w-full flex-col gap-6 text-center">
			<h2 class="font-display text-5xl">truth or dare</h2>
			<div class="space-y-1 text-sm text-ink-soft">
				{#each tod_rules as rule}<p>{rule}</p>{/each}
			</div>
			{#if c.game?.s === 'x'}
				<p class="text-sm text-mute">{c.game.r === 'd' ? 'they declined' : 'dare withdrawn'}</p>
			{/if}
			{#if c.game?.s === 'f'}
				<p class="text-sm text-mute">game ended · no winner</p>
			{/if}
			<label class="flex items-start gap-2 text-left text-sm"
				><input class="!w-auto shrink-0" type="checkbox" bind:checked={adult} />i’m 18 or older.</label
			>
			<button class="btn btn-amber mx-auto" disabled={!adult || disabled} onclick={() => c.invite()}
				>dare {n}</button
			>
			{@render link_block()}
			{@render custom_toggle()}
		</div>
	{:else if c.game?.s === 'i'}
		<div class="m-auto flex w-full flex-col gap-6 text-center">
			{#if c.game.a === me}
				<p class="font-display text-3xl">{n} hasn’t answered your dare yet.</p>
				<button class="btn mx-auto" {disabled} onclick={() => c.withdraw()}>withdraw</button>
			{:else}
				<p class="font-display text-3xl">{n} dared you.</p>
				<div class="space-y-1 text-sm text-ink-soft">
					{#each tod_rules as rule}<p>{rule}</p>{/each}
				</div>
				<label class="flex items-start gap-2 text-left text-sm"
					><input class="!w-auto shrink-0" type="checkbox" bind:checked={adult} />i’m 18 or older.</label
				>
				<p class="text-sm text-ink-soft">you pick their first card:</p>
				<div class="grid grid-cols-2 gap-3">
					<button
						class="btn btn-amber min-h-16 text-lg"
						disabled={!adult || disabled}
						onclick={() => c.accept('b')}>{color_dot.b} {color_label.b}</button
					>
					<button
						class="btn btn-amber min-h-16 text-lg"
						disabled={!adult || disabled}
						onclick={() => c.accept('r')}>{color_dot.r} {color_label.r}</button
					>
				</div>
				<button class="btn btn-ghost mx-auto" {disabled} onclick={() => c.decline()}>decline</button
				>
			{/if}
		</div>
	{:else if play && me !== -1}
		{#if play.s === 'f'}
			<div class="m-auto flex w-full flex-col gap-6 text-center">
				<div class="flex flex-col gap-2">
					<h2 class="font-display text-5xl">{headline}</h2>
					<p class="text-sm text-ink-soft">
						{play.l[me]}–{play.l[them]} lives · round {rounds}
					</p>
				</div>
				{#if forfeit?.n === tod_forfeit}
					<div
						class="flex flex-col gap-3 rounded-2xl border border-line bg-panel-solid p-5 text-left"
					>
						<p class="eyebrow">forfeit</p>
						<p class="font-display text-xl leading-snug">{forfeit.q?.x}</p>
						<p class="break-words whitespace-pre-wrap">
							{forfeit.k === 'a' ? forfeit.x : 'forfeit skipped'}
						</p>
					</div>
				{/if}
				{#if c.result_line}
					<p class="rounded-xl border border-line p-3 text-left font-mono text-xs break-words">
						{c.result_line}
					</p>
					<button class="btn mx-auto" {disabled} onclick={() => c.share()}>share</button>
				{/if}
				{@render book_line()}
				{@render custom_toggle()}
				<label class="mx-auto flex items-start gap-2 text-left text-sm"
					><input class="!w-auto shrink-0" type="checkbox" bind:checked={adult} />i’m 18 or older.</label
				>
				<button
					class="btn btn-amber mx-auto"
					disabled={!adult || disabled}
					onclick={() => c.invite()}>rematch</button
				>
				{@render link_block()}
			</div>
		{:else}
			<div class="flex flex-col gap-6">
				<header class="flex flex-col gap-4 border-b border-line pb-5">
					{#if play.s === 'o'}
						<p class="eyebrow text-center">forfeit · {headline}</p>
					{/if}
					<div class="flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs text-mute">
						{#if streak_days(c.streak, c.now) > 0}<span>🔥 {streak_days(c.streak, c.now)}</span
							>{/if}
						{@render book_line()}
					</div>
					{#each [me, them] as p (p)}
						<div class="flex items-center gap-3">
							<div class="flex w-32 shrink-0 flex-col">
								<span class="truncate text-sm text-ink-soft">{p === me ? 'you' : n}</span>
								<span class="text-[11px] leading-tight text-mute"
									>{nerve_line(p === me ? c.my_nerve : c.their_nerve)}</span
								>
							</div>
							<span class="flex min-w-0 flex-1 gap-1 text-sm leading-none"
								>{#each slots as k (k)}<span>{k < play.l[p] ? '●' : '○'}</span>{/each}</span
							>
							<span class="font-display text-3xl tabular-nums">{play.l[p]}</span>
						</div>
					{/each}
					<p class="text-xs text-mute">dodges {play.y[me]}</p>
					<div class="flex flex-col gap-2">
						<p class="text-xs text-mute">round {round} of {tod_rounds} · {tod_heat(round)}</p>
						<div class="flex gap-1">
							{#each segs as seg (seg)}
								<span class="h-1.5 flex-1 rounded-full {seg <= round ? 'bg-accent' : 'bg-line'}"
								></span>
							{/each}
						</div>
					</div>
				</header>

				<main class="flex flex-col gap-6">
					{#if c.my_move && play.h[me]?.e}
						<p class="text-center text-sm text-ink-soft">
							{n} reacted {emoji_label[play.h[me]!.e!]}
						</p>
					{/if}
					{#if c.step === 'c'}
						{#if c.my_move}
							<h2 class="text-center font-display text-4xl">pick {n}’s {noun}</h2>
							{#if c.custom_unlocked}
								{#if writing}
									<textarea
										class="rounded-xl border border-line bg-panel-solid p-3 text-sm"
										rows="3"
										maxlength={custom_max}
										bind:value={c.custom}
										placeholder="write their card. they can skip it free."
										aria-label="write their card"></textarea>
								{:else}
									<button
										class="mx-auto text-sm text-ink-soft underline underline-offset-4"
										onclick={() => (writing = true)}>write it yourself</button
									>
								{/if}
							{:else if play.s === 'p' && (c.book?.n ?? 0) < tod_custom_after}
								<p class="text-center text-xs text-mute">
									custom cards unlock after 3 games together.
								</p>
							{/if}
							<div class="grid grid-cols-2 gap-3">
								<button
									class="btn btn-amber min-h-16 text-lg"
									{disabled}
									onclick={() => c.color('b', c.custom)}>{color_dot.b} {color_label.b}</button
								>
								<button
									class="btn btn-amber min-h-16 text-lg"
									{disabled}
									onclick={() => c.color('r', c.custom)}>{color_dot.r} {color_label.r}</button
								>
							</div>
							{#if play.s === 'p'}
								<p class="text-center text-sm text-ink-soft">
									whatever you pick, skipping costs them a life.
								</p>
							{/if}
						{:else}
							<p class="text-center font-display text-3xl">{n} is picking your {noun}…</p>
						{/if}
					{:else if c.step === 'h'}
						{#if c.my_move}
							<p class="text-center text-sm text-ink-soft">{n} asked why.</p>
							<div class="flex flex-col gap-3 rounded-2xl border border-line bg-panel-solid p-5">
								<p class="text-sm text-mute">“{play.h[me]?.q?.x}”</p>
								<p class="break-words whitespace-pre-wrap">“{play.h[me]?.x}”</p>
							</div>
							<p class="text-center text-sm text-ink-soft">answer below, or pass.</p>
							<button class="btn mx-auto" {disabled} onclick={() => c.pass_why()}>pass</button>
						{:else}
							<p class="text-center font-display text-3xl">{n} is answering why…</p>
						{/if}
					{:else if c.step === 'r'}
						{#if c.my_move}
							{@const turn = play.h[them]!}
							<p class="eyebrow text-center">
								{color_dot[turn.c]}
								{turn.q?.k === 't' ? 'truth' : 'dare'} · round {tod_round(turn.n)}
							</p>
							<h2 class="px-2 text-center font-display text-2xl leading-snug">{turn.q?.x}</h2>
							<div class="rounded-2xl border border-line bg-panel-solid p-5">
								<p class="text-lg break-words whitespace-pre-wrap">{turn.x}</p>
								{#if turn.m}<img
										src={media_src(turn.m, peer ? { u: peer } : undefined)}
										alt="their answer"
										class="mx-auto max-h-80 rounded-xl object-contain"
									/>{/if}
							</div>
							<p class="text-center text-xs text-mute">
								answered in {Math.round(turn.d / 1000)}s · {turn.z
									? `rewrote ${turn.z}×`
									: 'no rewrites'}{#if turn.b}<span class="text-danger">
										· broke the rule · −1 life</span
									>{/if}
							</p>
							<div class="flex flex-col gap-2">
								<div class="grid grid-cols-4 gap-2">
									<button
										class="btn min-h-14 min-w-0 text-xl"
										{disabled}
										onclick={() => c.react(1, 1)}>{emoji_label[1]}</button
									>
									<button
										class="btn min-h-14 min-w-0 text-xl"
										{disabled}
										onclick={() => c.react(1, 2)}>{emoji_label[2]}</button
									>
									<button
										class="btn min-h-14 min-w-0 text-xl"
										{disabled}
										onclick={() => c.react(1, 3)}>{emoji_label[3]}</button
									>
									<button
										class="btn btn-amber min-h-14 min-w-0"
										{disabled}
										onclick={() => c.react(1)}>ok</button
									>
								</div>
								<div class="flex gap-2">
									{#if turn.q?.k === 't' && play.n <= tod_turns}
										<button class="btn min-w-0 flex-1" {disabled} onclick={() => c.react(2)}
											>why?</button
										>
									{/if}
									{#if play.y[me] > 0}
										<button
											class="btn min-w-0 flex-1"
											{disabled}
											onclick={() => (dodge_open = true)}
											>dodge · −1 life for {n} ({play.y[me]} left)</button
										>
									{/if}
								</div>
							</div>
						{:else}
							<p class="text-center font-display text-3xl">{n} is reading your answer…</p>
							<div class="rounded-2xl border border-line bg-panel-solid p-5">
								<p class="break-words whitespace-pre-wrap">{play.h[me]?.x}</p>
								{#if play.h[me]?.m}<img
										src={media_src(play.h[me]!.m!, peer ? { u: peer } : undefined)}
										alt="your answer"
										class="mx-auto max-h-60 rounded-xl object-contain"
									/>{/if}
							</div>
						{/if}
					{:else if c.step === 'k'}
						{#if c.my_move}
							<div
								class="flex flex-col items-center gap-3 rounded-3xl border border-line bg-panel-solid px-6 py-12 text-center"
							>
								<span class="text-7xl leading-none">{dot}</span>
								<p class="eyebrow">sealed{written_by}</p>
								<p class="text-sm text-ink-soft">round {round} · picked by {n}</p>
							</div>
							<h2 class="text-center font-display text-3xl">truth or dare?</h2>
							{#if play.s === 'o'}
								<button
									class="btn btn-amber min-h-16 text-lg"
									{disabled}
									onclick={() => c.open('d')}>open your forfeit</button
								>
							{:else}
								<div class="grid grid-cols-2 gap-3">
									<button class="btn min-h-16 text-lg" {disabled} onclick={() => c.open('t')}
										>truth</button
									>
									<button
										class="btn btn-amber min-h-16 text-lg"
										{disabled}
										onclick={() => c.open('d')}>dare</button
									>
								</div>
							{/if}
							<p class="text-center text-xs text-mute">
								burns in {Math.floor(c.step_left_ms / 3_600_000)}h {Math.floor(
									(c.step_left_ms % 3_600_000) / 60_000
								)}m
							</p>
							<button class="btn btn-ghost mx-auto" {disabled} onclick={() => (skip_open = true)}
								>{skip_label}</button
							>
						{:else}
							<p class="text-center font-display text-3xl">
								{n}’s {dot} card is sealed. waiting for them to open it.
							</p>
						{/if}
					{:else if c.step === 'a' && play.q}
						<p class="eyebrow text-center">
							{dot}
							{play.q.k === 't' ? 'truth' : 'dare'} · round {round}{written_by}
						</p>
						<h2 class="px-2 text-center font-display text-3xl leading-snug">{play.q.x}</h2>
						{#each held as rule}
							<p class="text-center text-sm text-ink-soft">rule: {rule_label[rule]}</p>
						{/each}
						{#if c.my_move && c.draft.trim() && held.some((rule) => !keeps_rule(rule, c.draft))}
							<p class="text-center text-sm text-danger">breaks the rule</p>
						{/if}
						<div class="relative mx-auto size-24">
							<svg viewBox="0 0 100 100" class="size-full" aria-hidden="true">
								<circle
									cx="50"
									cy="50"
									r="46"
									fill="none"
									stroke="currentColor"
									stroke-width="4"
									class="text-line"
								/>
								<circle
									cx="50"
									cy="50"
									r="46"
									fill="none"
									stroke="currentColor"
									stroke-width="4"
									class={c.left_ms < 10_000 ? 'text-danger' : 'text-accent'}
									stroke-dasharray={ring}
									stroke-dashoffset={ring * (1 - c.left_ms / tod_open_ms)}
									transform="rotate(-90 50 50)"
								/>
							</svg>
							<span
								class="absolute inset-0 grid place-items-center font-display text-3xl tabular-nums"
								>{Math.ceil(c.left_ms / 1000)}</span
							>
						</div>
						{#if c.my_move}
							<p class="text-center text-sm text-ink-soft">type below. send is final.</p>
							<button class="btn btn-ghost mx-auto" {disabled} onclick={() => (skip_open = true)}
								>{skip_label}</button
							>
						{:else}
							<p class="text-center text-sm text-ink-soft" role="status" aria-live="polite">
								{#if c.peer_typing === 't'}{n} is typing…{:else if c.peer_typing === 'd'}{n} is deleting…{:else}{n}
									is thinking…{/if}
							</p>
						{/if}
					{:else}
						<p class="text-center text-sm text-ink-soft">waiting for {n}…</p>
					{/if}
				</main>

				{#if play.s === 'p'}
					<div class="flex flex-col items-center gap-3 border-t border-line pt-4">
						{@render custom_toggle()}
						<button class="btn btn-ghost" {disabled} onclick={() => (end_open = true)}
							>end game</button
						>
					</div>
				{/if}
			</div>
		{/if}

		{#if end_open}
			<Modal open title="end this game?" onclose={() => (end_open = false)}>
				<p class="mb-4 text-sm text-ink-soft">no winner. no forfeit.</p>
				<div class="flex gap-2">
					<button
						class="btn btn-amber"
						onclick={() => {
							end_open = false;
							c.end();
						}}>end game</button
					><button class="btn" onclick={() => (end_open = false)}>keep playing</button>
				</div>
			</Modal>
		{/if}
		{#if skip_open}
			<Modal open title="skip this card?" onclose={() => (skip_open = false)}>
				<p class="mb-4 text-sm text-ink-soft">{skip_label}. no answer is sent.</p>
				<div class="flex gap-2">
					<button
						class="btn btn-amber"
						onclick={() => {
							skip_open = false;
							c.skip();
						}}>skip</button
					><button class="btn" onclick={() => (skip_open = false)}>keep it</button>
				</div>
			</Modal>
		{/if}
		{#if dodge_open}
			<Modal open title="call dodge?" onclose={() => (dodge_open = false)}>
				<p class="mb-4 text-sm text-ink-soft">
					they lose a life. you have {play.y[me]} dodges left.
				</p>
				<div class="flex gap-2">
					<button
						class="btn btn-amber"
						onclick={() => {
							dodge_open = false;
							c.react(3);
						}}>dodge</button
					><button class="btn" onclick={() => (dodge_open = false)}>keep it</button>
				</div>
			</Modal>
		{/if}
	{/if}

	{#if c.reason}
		<p class="text-center text-xs text-mute" role="status">{c.reason}</p>
	{/if}
</section>
