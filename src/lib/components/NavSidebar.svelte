<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { NAV, is_active, search, type NavItem } from '$lib/nav';
	import { Search, X } from '@lucide/svelte';

	let { open = $bindable(false), signed_in = false }: { open?: boolean; signed_in?: boolean } =
		$props();

	const GROUPS: { id: NavItem['group']; title: string }[] = [
		{ id: 'talk', title: 'find' },
		{ id: 'you', title: 'yours' },
		{ id: 'read', title: 'about' }
	];

	let el: HTMLDialogElement | undefined = $state();
	let field: HTMLInputElement | undefined = $state();
	let q = $state('');
	let cursor = $state(0);

	let hits = $derived(search(q));
	// grouping is what makes a long list readable, but while searching the ranking is the
	// order that matters, so the sections collapse into one list
	let sections = $derived(
		q.trim()
			? [{ title: '', items: hits }]
			: GROUPS.map((g) => ({ title: g.title, items: hits.filter((i) => i.group === g.id) })).filter(
					(s) => s.items.length
				)
	);
	let here = $derived($page.url.pathname);

	$effect(() => {
		if (!el) return;
		if (open && !el.open) {
			el.showModal();
			q = '';
			cursor = 0;
			// on a phone this would throw the keyboard over the list someone opened to read
			if (matchMedia?.('(pointer: coarse)').matches) el.focus();
			else field?.focus();
		} else if (!open && el.open) el.close();
	});

	// keep the highlight on something that exists as the list narrows
	$effect(() => {
		if (cursor > hits.length - 1) cursor = Math.max(0, hits.length - 1);
	});

	function go(item: NavItem) {
		open = false;
		void goto(item.href);
	}

	function keydown(e: KeyboardEvent) {
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			if (!hits.length) return;
			const d = e.key === 'ArrowDown' ? 1 : -1;
			cursor = (cursor + d + hits.length) % hits.length;
		} else if (e.key === 'Enter' && hits[cursor]) {
			e.preventDefault();
			go(hits[cursor]);
		}
	}
</script>

<svelte:window
	onkeydown={(e) => {
		if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
			e.preventDefault();
			open = !open;
		}
	}}
/>

<dialog
	bind:this={el}
	tabindex="-1"
	class="drawer m-0 outline-none h-[100dvh] max-h-none w-[min(340px,88vw)] rounded-none border-r border-line bg-panel-solid p-0 text-ink shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-md"
	aria-label="all pages"
	onclose={() => (open = false)}
	onclick={(e) => {
		if (e.target === el) open = false;
	}}
	onkeydown={keydown}
>
	<div class="flex h-full flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
		<header class="flex items-center gap-2 border-b border-line px-3 py-2.5">
			<Search size={15} class="shrink-0 text-mute" />
			<input
				bind:this={field}
				bind:value={q}
				class="min-w-0 flex-1 border-0 bg-transparent p-0 text-[13px] text-ink outline-none placeholder:text-faint"
				placeholder="search pages"
				aria-label="search pages"
				autocomplete="off"
			/>
			<button
				class="-my-2 -mr-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-soft transition-colors duration-300 hover:bg-panel hover:text-accent"
				onclick={() => (open = false)}
				aria-label="close"
			>
				<X size={16} />
			</button>
		</header>

		<nav class="min-h-0 flex-1 overflow-y-auto overscroll-contain py-2">
			{#each sections as sec (sec.title)}
				{#if sec.title}
					<p class="eyebrow px-3 pb-1 pt-2">{sec.title}</p>
				{/if}
				{#each sec.items as item (item.href)}
					{@const i = hits.indexOf(item)}
					{@const on = is_active(item, here)}
					<a
						href={item.href}
						onclick={() => (open = false)}
						onmouseenter={() => (cursor = i)}
						aria-current={on ? 'page' : undefined}
						class="flex items-start gap-2.5 px-3 py-2 transition-colors duration-200 {i === cursor
							? 'bg-panel'
							: ''} {on ? 'text-accent' : 'text-ink'}"
					>
						<item.icon size={16} class="mt-0.5 shrink-0 {on ? '' : 'text-mute'}" />
						<span class="min-w-0">
							<span class="flex items-center gap-1.5 text-[13px] leading-tight">
								{item.label}
								{#if item.auth && !signed_in}
									<span class="text-[12px] text-faint">account</span>
								{/if}
							</span>
							<span class="mt-0.5 block text-[12px] text-mute">{item.line}</span>
						</span>
					</a>
				{/each}
			{:else}
				<p class="px-3 py-6 text-[12.5px] text-faint">nothing here by that name.</p>
			{/each}
		</nav>

		<footer
			class="hidden shrink-0 border-t border-line px-3 py-2 text-[11px] text-mute [@media(pointer:fine)]:block"
		>
			<kbd>ctrl</kbd> + <kbd>k</kbd> anywhere · arrows to move · enter to open
		</footer>
	</div>
</dialog>

<style>
	.drawer {
		animation: drawer-in 0.3s cubic-bezier(0.16, 1, 0.3, 1) both;
	}
	.drawer::backdrop {
		animation: drawer-backdrop-in 0.3s ease both;
	}
	@keyframes drawer-in {
		from {
			transform: translateX(-16px);
			opacity: 0;
		}
		to {
			transform: none;
			opacity: 1;
		}
	}
	@keyframes drawer-backdrop-in {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}
</style>
