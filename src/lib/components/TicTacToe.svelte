<script lang="ts">
	import { CircleAlert, CircleCheck, CircleDot, LoaderCircle } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import type { TttAction, TttGame, TttReply } from '$lib/ttt';

	let { peer, me, peer_name }: { peer: string; me: string; peer_name: string } = $props();
	let game = $state<TttGame | null>(null);
	let loading = $state(true);
	let pending = $state(false);
	let error_text = $state('');
	let reading = $state(false);

	const me_index = $derived(game ? (game.p[0] === me ? 0 : 1) : 0);
	const my_mark = $derived(game ? (game.x === me_index ? 'x' : 'o') : 'x');
	const can_move = $derived(game?.s === 'p' && game.t === me_index && !pending);

	async function refresh() {
		if (reading || pending) return;
		reading = true;
		try {
			const response = await fetch(`/api/ttt/${peer}`, { cache: 'no-store' });
			const body = (await response.json().catch(() => null)) as TttReply | null;
			if (!response.ok || !body) throw new Error('load');
			game = body.g;
			error_text = '';
		} catch {
			error_text = 'could not load the game. try again.';
		} finally {
			reading = false;
			loading = false;
		}
	}

	async function act(action: TttAction): Promise<TttGame | null> {
		if (pending) return null;
		pending = true;
		error_text = '';
		try {
			const response = await fetch(`/api/ttt/${peer}`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(action)
			});
			const body = (await response.json().catch(() => null)) as TttReply | null;
			if (body?.g) game = body.g;
			if (response.ok && body?.e === null) return body.g;
			if (response.status === 409) {
				error_text = 'the board changed. it is up to date now.';
				return body?.g ?? null;
			}
			error_text = 'that move could not be saved. try again.';
		} catch {
			error_text = 'you are offline. try again when you reconnect.';
		} finally {
			pending = false;
		}
		return null;
	}

	async function notify_peer() {
		await fetch('/api/send', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				to: peer,
				text: 'i invited you to play tic-tac-toe. open games in our chat to join.'
			})
		}).catch(() => null);
	}

	async function start() {
		if (await act({ k: 's' })) await notify_peer();
	}

	async function join() {
		if (game) await act({ k: 'j', i: game.i, v: game.v });
	}

	async function move(cell: number) {
		if (game) await act({ k: 'm', i: game.i, v: game.v, c: cell });
	}

	async function rematch() {
		if (game && (await act({ k: 'r', i: game.i, v: game.v }))) await notify_peer();
	}

	function cell_name(cell: number): string {
		const value = game?.b[cell] ?? 0;
		return value === 1 ? 'x' : value === 2 ? 'o' : '';
	}

	function result_label(): string {
		if (!game || game.w === null) return '';
		if (game.w === 2) return 'it is a draw.';
		return game.w === me_index ? 'you win.' : `${peer_name} wins.`;
	}

	onMount(() => {
		void refresh();
		const timer = setInterval(() => void refresh(), 2500);
		return () => clearInterval(timer);
	});
</script>

<div class="flex flex-col items-center gap-4 py-2 text-center">
	<div
		class="flex items-center justify-center gap-2 text-[13px] leading-relaxed text-ink-soft"
		aria-live="polite"
	>
		{#if loading}
			<LoaderCircle size={15} class="shrink-0 text-mute" />
		{:else if error_text}
			<CircleAlert size={15} class="shrink-0 text-danger" />
		{:else if game?.s === 'f'}
			<CircleCheck size={15} class="shrink-0 text-accent" />
		{:else}
			<CircleDot size={15} class="shrink-0 text-ink-soft" />
		{/if}
		{#if loading}
			checking the game…
		{:else if error_text}
			{error_text}
		{:else if !game}
			invite {peer_name} to a quick game of x and o.
		{:else if game.s === 'i' && game.x === me_index}
			you are x. waiting for {peer_name} to join.
		{:else if game.s === 'i'}
			{peer_name} invited you. join to play as {my_mark}.
		{:else if game.s === 'p' && can_move}
			your turn · you are {my_mark}
		{:else if game.s === 'p'}
			{peer_name}'s turn · you are {my_mark}
		{:else}
			{result_label()}
		{/if}
	</div>

	{#if game?.s === 'p' || game?.s === 'f'}
		<div class="grid w-64 grid-cols-3 gap-2" role="group" aria-label="tic-tac-toe board">
			{#each game.b as cell, index (index)}
				<button
					class="flex aspect-square items-center justify-center rounded-xl border border-line-2 bg-panel text-[32px] font-medium uppercase text-ink transition-all duration-150 hover:border-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel-solid active:scale-[0.97] disabled:cursor-default disabled:hover:border-line-2"
					class:text-accent={cell === 1}
					disabled={!can_move || cell !== 0}
					aria-label="row {Math.floor(index / 3) + 1}, column {(index % 3) + 1}, {cell_name(
						index
					) || 'empty'}"
					onclick={() => move(index)}
				>
					{cell_name(index)}
				</button>
			{/each}
		</div>
	{/if}

	{#if !loading && !error_text && !game}
		<button class="btn btn-amber min-h-11" disabled={pending} onclick={start}>
			{pending ? 'starting…' : 'invite to play'}
		</button>
	{:else if game?.s === 'i' && game.x !== me_index}
		<button class="btn btn-amber min-h-11" disabled={pending} onclick={join}>
			{pending ? 'joining…' : 'join game'}
		</button>
	{:else if game?.s === 'f'}
		<button class="btn btn-amber min-h-11" disabled={pending} onclick={rematch}>
			{pending ? 'starting…' : 'play again'}
		</button>
	{/if}
</div>
