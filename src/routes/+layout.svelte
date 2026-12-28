<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { dev } from '$app/environment';
	import { onMount } from 'svelte';
	import '../app.css';
	import NotifyPrompt from '$lib/components/NotifyPrompt.svelte';
	import InstallBanner from '$lib/components/InstallBanner.svelte';
	import { sync_badge } from '$lib/badge';
	import { sync_subscription } from '$lib/push-client';
	import { arm_lock } from '$lib/pin-client';
	import NavSidebar from '$lib/components/NavSidebar.svelte';
	import Feedback from '$lib/components/Feedback.svelte';
	import ThemeToggle from '$lib/components/ThemeToggle.svelte';
	import { bar_items, is_active } from '$lib/nav';
	import { ORGANIZATION, ld as json_ld } from '$lib/seo';
	import { LogOut, Menu } from '@lucide/svelte';

	let { children, data } = $props();
	let vapid_key = $state('');
	let menu = $state(false);

	onMount(() => {
		if (data.pin_on) return arm_lock();
	});

	// the telegram sdk is only fetched inside telegram, so it never blocks the first paint for
	// everyone else (search engines included)
	onMount(() => {
		const w = window as unknown as {
			TelegramWebviewProxy?: unknown;
			Telegram?: { WebApp?: { ready(): void; expand(): void } };
		};
		if (!w.TelegramWebviewProxy && !location.hash.includes('tgWebApp')) return;
		const s = document.createElement('script');
		s.src = 'https://telegram.org/js/telegram-web-app.js';
		s.onload = () => (w.Telegram?.WebApp?.ready(), w.Telegram?.WebApp?.expand());
		document.head.append(s);
	});

	onMount(async () => {
		if (!data.user) return;
		if ('serviceWorker' in navigator) {
			navigator.serviceWorker
				.register('/service-worker.js', { type: dev ? 'module' : 'classic' })
				.catch(() => {});
		}
		try {
			const res = await fetch('/api/push');
			if (res.ok) {
				const { key } = (await res.json()) as { key: string };
				vapid_key = key;
				await sync_subscription(key);
			}
		} catch {
			/* push unavailable — the app still works without it */
		}
		await sync_badge();
		document.addEventListener('visibilitychange', () => {
			if (document.visibilityState === 'visible') sync_badge();
		});
	});

	// the bar shows a few doors; the sidebar shows every one of them, searchable
	const nav = bar_items();
	let here = $derived($page.url.pathname);

	// the lock screen must reveal nothing about the account behind it
	let bare = $derived(here === '/login' || (!data.user && !!data.pin_on));

	// pages that own the whole viewport and scroll inside themselves — they must never
	// hand the shell a page-level scrollbar
	let fit = $derived(/^\/(chat\/[^/]+|@chat\/[^/]+|~[^/]+)$/.test(here));

	async function sign_out() {
		await fetch('/logout', { method: 'POST' });
		goto('/login');
	}
</script>

<svelte:head>
	{@html json_ld(ORGANIZATION)}
	<link
		rel="alternate"
		type="application/rss+xml"
		title="apexlinks blog"
		href="/blog/rss.xml"
	/>
</svelte:head>

<!-- drawn edge to edge, so the notch and the rounded corners are ours to stay clear of.
     pinned, not 100dvh: in the android app chrome counts its hidden address bar in that after a full
     load, and the bottom menu slid off the screen -->
<div
	class="fixed inset-0 flex flex-col overflow-hidden pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]"
>
	{#if !bare}
		<header class="shrink-0 border-b border-line bg-ground/80 backdrop-blur-md">
			<nav class="wrap flex items-center justify-between gap-4 py-2.5">
				<div class="flex shrink-0 items-center gap-2.5">
					<button
						class="flex h-11 w-11 items-center justify-center rounded-full text-ink-soft transition-colors duration-300 hover:bg-panel hover:text-ink"
						onclick={() => (menu = true)}
						aria-label="all pages"
						aria-haspopup="dialog"
					>
						<Menu size={17} />
					</button>
					<a href="/" class="flex min-h-11 min-w-11 items-center justify-center gap-2" aria-label="apexlinks home">
						<img src="/logo.svg" alt="" class="h-5 w-5" />
						<span class="text-[15px] font-medium max-[359px]:hidden">apexlinks</span>
					</a>
				</div>
				<!-- links live in the bottom bar on phones; only the sign-out stays up here -->
				<div class="flex items-center justify-end gap-2 sm:gap-5">
					<ThemeToggle />
					<Feedback />
					<div class="hidden items-center gap-5 sm:flex">
						{#each nav as item (item.href)}
							{#if item.cta}
								<a href={item.href} class="btn btn-amber min-h-9 px-3.5 text-[12px]"
									><item.icon size={14} /> {item.label}</a
								>
							{:else}
								<a
									href={item.href}
									class="group relative inline-flex min-h-11 items-center pb-0.5 text-[12px] transition-colors duration-300 {is_active(
										item,
										here
									)
										? 'text-ink'
										: 'text-ink-soft hover:text-ink'}"
								>
									{item.short ?? item.label}
									<span
										class="absolute -bottom-px left-0 h-px w-full origin-left scale-x-0 bg-accent transition-transform duration-300 ease-studio group-hover:scale-x-100 {is_active(
											item,
											here
										)
											? 'scale-x-100'
											: ''}"
									></span>
								</a>
							{/if}
						{/each}
					</div>
					{#if data.user}
						<button
							class="flex min-h-11 items-center gap-1.5 text-[12px] whitespace-nowrap text-mute transition-colors duration-300 hover:text-ink"
							onclick={sign_out}
						>
							<LogOut size={12} /> sign out
						</button>
					{:else}
						<a href="/login" class="btn btn-amber px-3.5 text-[12px]">sign in</a>
					{/if}
				</div>
			</nav>
		</header>
	{:else}
		<div class="flex justify-end gap-2 px-4"><ThemeToggle /><Feedback /></div>
	{/if}
	{#if data.user?.is_device}
		<div
			class="wrap flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-accent-soft py-1.5 text-[11.5px] text-ink-soft"
		>
			<span>you're chatting without an account — link one so you don't lose access.</span>
			<a href="/me#link-account" class="btn btn-amber ml-auto px-2.5 py-1 text-[11px]"
				>link account</a
			>
		</div>
	{/if}

	<main class="min-h-0 flex-1 {fit
			? 'overflow-hidden pb-[env(safe-area-inset-bottom)]'
			: 'overflow-x-hidden overflow-y-auto'}">
		<div class="wrap {fit ? 'h-full' : 'py-6'}">
			{@render children()}
		</div>
	</main>

	<!-- a conversation has its own back button and needs the room, most of all above a keyboard -->
	{#if !bare && !fit}
		<nav
			class="grid shrink-0 border-t border-line bg-ground/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden"
			style="grid-template-columns: repeat({nav.length}, minmax(0, 1fr))"
		>
			{#each nav as item (item.href)}
				<a
					href={item.href}
					class="flex flex-col items-center gap-1 py-1.5 text-center text-[12px] max-[359px]:text-[11px] transition-colors duration-300 {is_active(
						item,
						here
					)
						? 'text-accent'
						: 'text-ink-soft'}"
				>
					{#if item.cta}
						<span
							class="-my-0.5 flex h-[22px] w-9 items-center justify-center rounded-full bg-accent text-white"
							><item.icon size={16} /></span
						>
					{:else}
						<item.icon size={17} />
					{/if}
					{item.short ?? item.label}
				</a>
			{/each}
		</nav>
	{/if}
	{#if !bare}
		<NavSidebar bind:open={menu} signed_in={!!data.user} />
	{/if}
	{#if data.user}
		<InstallBanner />
		{#if vapid_key}
			<NotifyPrompt {vapid_key} />
		{/if}
	{/if}
</div>
