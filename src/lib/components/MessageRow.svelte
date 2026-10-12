<script lang="ts">
	import {
		CornerUpLeft,
		SmilePlus,
		Forward,
		Copy,
		MessageSquare,
		RotateCw,
		Eye,
		EyeOff,
		Trash2
	} from '@lucide/svelte';
	import Attachment from './Attachment.svelte';
	import MessageMenu from './MessageMenu.svelte';
	import { sticker_src } from '$lib/stickers';
	import { clock } from '$lib/time';
	import { color_dot, emoji_label, tod_forfeit, tod_round } from '$lib/tod';
	import { failed, pending, has_attachment, openable, burnt, type Item, type Row } from '$lib/msg';

	let {
		m,
		me,
		mine,
		sender_name,
		quoted,
		quoted_name,
		actions,
		onaction
	}: {
		m: Row;
		me: string;
		mine: boolean;
		sender_name?: string;
		quoted?: Row | null;
		quoted_name?: string;
		actions: string[];
		onaction: (id: string, m: Row) => void;
	} = $props();

	const LABELS: Record<string, { label: string; icon: Item['icon']; danger?: boolean }> = {
		open: { label: 'open', icon: Eye },
		reply: { label: 'reply', icon: CornerUpLeft },
		react: { label: 'react', icon: SmilePlus },
		forward: { label: 'forward', icon: Forward },
		copy: { label: 'copy text', icon: Copy },
		private: { label: 'reply privately', icon: MessageSquare },
		retry: { label: 'try again', icon: RotateCw },
		delete_me: { label: 'delete for me', icon: Trash2, danger: true },
		delete_all: { label: 'delete for everyone', icon: Trash2, danger: true }
	};

	const BUBBLE_MINE = 'rounded-[14px_4px_14px_14px] border border-accent bg-accent text-accent-ink';
	const BUBBLE_THEIRS = 'rounded-[4px_14px_14px_14px] border border-line bg-panel-solid';

	let rect = $state<DOMRect | null>(null);
	let spent = $derived(burnt(m, me));

	let items = $derived(
		actions.filter((id) => LABELS[id]).map((id) => ({ id, ...LABELS[id] }) as Item)
	);

	function skip_cost(g: NonNullable<Row['gd']>): string {
		if (g.n === tod_forfeit || !g.c || g.u === 1) return '';
		return ' · −1 life';
	}

	function result_line(g: NonNullable<Row['gd']>): string {
		const mine_index = m.c.split('|').indexOf(me);
		const outcome =
			g.r === 'e' ? 'game ended' : g.w === null ? 'draw' : g.w === me ? 'you won' : 'they won';
		const lives = g.l ? ` · ${g.l[mine_index]}–${g.l[1 - mine_index]} lives` : '';
		return `truth or dare · ${outcome}${lives}`;
	}

	function open_menu(e: MouseEvent) {
		// a drag to select text must not also pop a menu over the words being selected
		if (!getSelection()?.isCollapsed) return;
		if (!items.length) return;
		rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
	}
</script>

<div
	class="relative flex max-w-[80%] flex-col gap-0.5 sm:max-w-[68%] {mine
		? 'items-end self-end'
		: 'self-start'}"
>
	{#if !mine && sender_name}
		<span class="px-1 text-[10px] uppercase tracking-[0.14em] text-mute">{sender_name}</span>
	{/if}

	{#if m.dx}
		<div
			class="rounded-[14px] border border-line px-3 py-2 text-[13px] italic text-mute {mine
				? 'self-end'
				: ''}"
		>
			this message was deleted
		</div>
	{:else}
		<button
			type="button"
			class="w-full cursor-default overflow-hidden px-3 py-2 text-left text-[13.5px] leading-[1.45] {mine
				? BUBBLE_MINE
				: BUBBLE_THEIRS} {m.sk ? 'border-0 bg-transparent p-0' : ''} {pending(m) || failed(m)
				? 'opacity-60'
				: ''}"
			onclick={open_menu}
		>
			{#if m.gd}
				{@const g = m.gd}
				{@const dot = g.c ? color_dot[g.c] : ''}
				{@const kind = g.q?.k === 't' ? 'truth' : 'dare'}
				{@const written = g.u === 1 ? ` · written by ${m.t === me ? 'you' : 'them'}` : ''}
				<div class="mb-2 text-[11px] opacity-70">
					{#if g.k === 'a'}
						{dot}
						{kind} · {g.n === tod_forfeit ? 'forfeit' : `round ${tod_round(g.n)}`}{written}
						{#if g.q}<p class="mt-0.5 whitespace-pre-wrap">{g.q.x}</p>{/if}
					{:else if g.k === 's' || g.k === 't' || g.k === 'x'}
						{g.k === 's' ? 'skipped' : g.k === 't' ? 'out of time' : 'expired unopened'}{dot
							? ` ${dot}`
							: ''}{g.q ? ` ${kind}` : ''}{skip_cost(g)}{written}
						{#if g.q}<p class="mt-0.5 whitespace-pre-wrap">{g.q.x}</p>{/if}
					{:else if g.k === 'y'}
						why?
					{:else if g.k === 'o'}
						dodge · −1 life
					{:else if g.k === 'h'}
						why
						{#if !m.x}<p class="mt-0.5 italic">passed on why</p>{/if}
					{:else if g.k === 'e'}
						{g.e ? emoji_label[g.e] : ''}
					{:else}
						{result_line(g)}
					{/if}
				</div>
			{/if}
			{#if m.sg}
				{@const s = m.sg}
				{@const kind = s.o ?? s.q?.k}
				<div class="mb-2 text-[11px] opacity-70">
					{#if s.k === 'd'}
						🎲 truth or dare
					{:else if s.k === 'k' || s.k === 'a'}
						{s.c ? color_dot[s.c] : ''}
						{kind === 't' ? 'truth' : kind === 'd' ? 'dare' : 'paranoia'}
						{#if s.q}<p class="mt-0.5 whitespace-pre-wrap">{s.q.x}</p>{/if}
					{:else if s.k === 'n'}
						🤫 paranoia · {s.f === 'h' ? 'heads' : 'tails'}
						<p class="mt-0.5 whitespace-pre-wrap">{s.q?.x ?? 'the question stays buried'}</p>
					{:else}
						{s.k === 's' ? 'passed' : s.k === 'o' ? 'out of time' : "wasn't around"}
					{/if}
				</div>
			{/if}
			{#if m.fw}
				<div class="mb-1 text-[9.5px] uppercase tracking-[0.12em] opacity-60">forwarded</div>
			{/if}

			{#if m.sk && !m.vo}
				<img
					src={sticker_src(m.sk)}
					alt="{m.sk} sticker"
					class="h-[104px] w-[104px] object-contain"
				/>
			{:else}
				{#if m.rp}
					<div class="mb-1.5 truncate border-l-2 border-current/40 pl-2 text-[11.5px] opacity-70">
						<span class="font-medium">{quoted_name ?? 'someone'}</span>
						<span class="opacity-80"> · {quoted?.x || 'original message'}</span>
					</div>
				{/if}

				{#if has_attachment(m)}
					<div class="mb-1.5">
						<Attachment {m} {me} onopen={() => onaction('open', m)} />
					</div>
				{/if}

				{#if m.x}<span class="whitespace-pre-wrap break-words">{m.x}</span>{/if}
				{#if m.gd?.k === 'a'}
					<div class="mt-1 text-[10.5px] opacity-70">
						answered in {Math.round((m.gd.d ?? 0) / 1000)}s · {m.gd.z
							? `rewrote ${m.gd.z}×`
							: 'no rewrites'}{m.gd.b === 1 ? ' · broke the rule · −1 life' : ''}
					</div>
				{/if}
			{/if}
		</button>
	{/if}

	{#if m.rx && Object.keys(m.rx).length}
		<div class="-mt-1 flex flex-wrap gap-1">
			{#each Object.entries(m.rx).slice(0, 4) as [emoji, uids] (emoji)}
				<button
					type="button"
					class="flex items-center gap-1 rounded-full border border-line bg-panel-solid px-1.5 py-0.5 text-[11px]"
					class:border-accent={uids.includes(me)}
					onclick={() => onaction('react_' + emoji, m)}
				>
					{emoji}
					{uids.length}
				</button>
			{/each}
		</div>
	{/if}

	<div class="flex items-center gap-1.5 px-1">
		{#if failed(m)}
			<button class="text-[10.5px] text-danger underline" onclick={() => onaction('retry', m)}>
				not sent — try again
			</button>
		{:else}
			<time class="text-[9.5px] tabular-nums text-mute">{clock(m.d)}</time>
			{#if m.e}<span class="text-[9.5px] text-mute">edited</span>{/if}
			{#if m.vo && !m.dx}
				<span class="flex items-center gap-1 text-[9.5px] text-mute">
					{#if spent}<EyeOff size={9} />{mine ? 'opened' : 'gone'}{:else}<Eye size={9} />{openable(
							m,
							me
						)
							? 'once'
							: 'sent'}{/if}
				</span>
			{/if}
		{/if}
	</div>

	{#if rect}
		<MessageMenu {rect} {items} onpick={(id) => onaction(id, m)} onclose={() => (rect = null)} />
	{/if}
</div>
