<script lang="ts">
	import { GAMES } from '$lib/games';
	import type { Row } from '$lib/msg';

	let {
		m,
		peer_name,
		answers,
		latest,
		onanswer,
		onreply,
		onnext
	}: {
		m: Row & { gc: NonNullable<Row['gc']> };
		peer_name: string;
		/** replies to this card, oldest first */
		answers: { mine: boolean; text: string }[];
		/** only the newest card of a game offers the next one */
		latest: boolean;
		onanswer: (text: string) => void;
		onreply: () => void;
		onnext: () => void;
	} = $props();

	let nhie = $derived(m.gc.g === 'n');
	let answered = $derived(answers.some((a) => a.mine));
</script>

<div class="card my-2 flex w-full max-w-[420px] flex-col gap-2.5 self-center text-center">
	<span class="eyebrow">{GAMES[m.gc.g].name}</span>
	<p class="font-display text-[17px] leading-[1.4] text-ink">{m.x}</p>
	{#if answers.length}
		<ul class="flex flex-col gap-0.5 text-[12.5px] text-ink-soft">
			{#each answers as a, i (i)}
				<li><span class="text-mute">{a.mine ? 'you' : peer_name}:</span> {a.text}</li>
			{/each}
		</ul>
	{/if}
	<div class="flex flex-wrap justify-center gap-2">
		{#if nhie && !answered}
			<button class="btn" onclick={() => onanswer('i have')}>i have</button>
			<button class="btn" onclick={() => onanswer('never')}>never</button>
		{:else if !nhie && !answered}
			<button class="btn" onclick={onreply}>answer</button>
		{/if}
		{#if latest}
			<button class="btn btn-ghost text-mute" onclick={onnext}>next card</button>
		{/if}
	</div>
</div>
