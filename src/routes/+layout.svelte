<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { warm } from '$lib/warm';
	import { page } from '$app/stores';
	import { dev } from '$app/environment';
	import { onMount } from 'svelte';
	import '../app.css';
	import NotifyPrompt from '$lib/components/NotifyPrompt.svelte';
	import InstallBanner from '$lib/components/InstallBanner.svelte';
	import { sync_badge } from '$lib/badge';
	import { sync_subscription } from '$lib/push-client';
	import { arm_lock } from '$lib/pin-client';
	import Feedback from '$lib/components/Feedback.svelte';
	import ThemeToggle from '$lib/components/ThemeToggle.svelte';
	import { MORE, PLACES, TABS, place_of, up } from '$lib/nav';
	import { ORGANIZATION, ld as json_ld } from '$lib/seo';
	import { ArrowLeft } from '@lucide/svelte';

	let { children, data } = $props();
	let vapid_key = $state('');
	// messages waiting, for the dot on the chats tab
	let news = $state(0);
	const count = async () => (news = await sync_badge());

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
		await count();
		document.addEventListener('visibilitychange', () => {
			if (document.visibilityState === 'visible') count();
		});
	});

	let here = $derived($page.url.pathname);
	let place = $derived(place_of(here));
	// the first tab goes back to whichever place was open last
	let last = $state('/');
	let tab = $derived(place ? '/' : here);
	// the listing form is a page of its own, with a way back, not a place to rest
	let root = $derived(!!place || here === '/chats' || here === '/me');

	$effect(() => warm(here, !data.user));

	// the lock screen must reveal nothing about the account behind it
	let bare = $derived(!data.user && !!data.pin_on);

	// pages that own the whole viewport and scroll inside themselves — they must never
	// hand the shell a page-level scrollbar
	let fit = $derived(/^\/(chat\/[^/]+|@chat\/[^/]+|~[^/]+)$/.test(here));

	// the page scrolls inside <main>, which the browser neither rewinds nor remembers by itself
	let main = $state<HTMLElement>();
	export const snapshot = {
		capture: () => main?.scrollTop ?? 0,
		restore: (y: number) => main?.scrollTo(0, y)
	};
	let inside = $state(false);
	afterNavigate(({ from, to, type }) => {
		if (place) last = place;
		if (!from) return;
		inside = true;
		if (type !== 'popstate' && !to?.url.hash && to?.url.pathname !== from.url.pathname)
			main?.scrollTo(0, 0);
		// reading a chat clears its count
		if (data.user && /^\/(@?chat\/|~)/.test(from.url.pathname)) count();
	});
</script>

<svelte:head>
	{@html json_ld(ORGANIZATION)}
	<link rel="alternate" type="application/rss+xml" title="apexlinks blog" href="/blog/rss.xml" />
</svelte:head>

<!-- drawn edge to edge, so the notch and the rounded corners are ours to stay clear of.
     pinned, not 100dvh: in the android app chrome counts its hidden address bar in that after a full
     load, and the bottom menu slid off the screen -->
<div
	class="fixed inset-0 flex flex-col overflow-hidden pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]"
>
	{#if !bare}
		<!-- a phone has these four along the bottom; a wide screen has room for them up here -->
		<header class="hidden shrink-0 sm:block">
			<nav class="wrap flex items-center gap-7 pt-3" aria-label="main">
				<a
					href="/"
					aria-label="apexlinks home"
					class="mr-auto flex min-h-11 items-center gap-2 text-[15px] font-medium"
				>
					<img src="/logo.svg" alt="" class="h-5 w-5" />apexlinks
				</a>
				{#each TABS as t (t.name)}
					<a
						href={t.href === '/' ? last : t.href}
						aria-current={tab === t.href ? 'page' : undefined}
						class="relative flex min-h-11 items-center text-[14px] transition-colors duration-200 {tab ===
						t.href
							? 'text-ink'
							: 'text-ink-soft hover:text-ink'}"
						>{t.name}{#if t.href === '/chats' && news}<span
								class="absolute top-2.5 -right-2.5 h-2 w-2 rounded-full bg-accent"
								aria-label="new messages"
							></span>{/if}</a
					>
				{/each}
				{#if !data.user}<a href="/login" class="btn">sign in</a>{/if}
			</nav>
		</header>
		{#if place}
			<nav class="wrap flex shrink-0 gap-5 pt-2" aria-label="places">
				{#each PLACES as [href, name] (href)}
					<a
						{href}
						aria-current={place === href ? 'page' : undefined}
						class="relative flex min-h-11 items-center text-[17px] font-medium tracking-[-0.02em] transition-colors duration-200 {place ===
						href
							? 'text-ink'
							: 'text-mute hover:text-ink'}"
						>{name}{#if place === href}<span
								class="absolute bottom-1 left-0 h-[2px] w-4 rounded-full bg-accent"
							></span>{/if}</a
					>
				{/each}
			</nav>
		{:else if !root && !fit}
			<div class="shrink-0 px-1 pt-1 sm:hidden">
				<a
					href={up(here)}
					onclick={(e) => {
						if (!inside) return;
						e.preventDefault();
						history.back();
					}}
					class="flex h-11 w-11 items-center justify-center text-ink-soft"
					aria-label="back"><ArrowLeft size={20} /></a
				>
			</div>
		{/if}
	{/if}
	{#if data.user?.is_device && here === '/chats'}
		<div
			class="wrap flex shrink-0 flex-wrap items-center gap-2 bg-accent-soft py-2 text-[12px] text-ink-soft"
		>
			<span class="min-w-0 flex-1"
				>these chats live only on this device. link an account to keep them.</span
			>
			<a href="/me#link-account" class="btn btn-amber">link account</a>
		</div>
	{/if}

	<main
		bind:this={main}
		class="min-h-0 flex-1 {fit
			? 'overflow-hidden pb-[env(safe-area-inset-bottom)]'
			: 'overflow-x-hidden overflow-y-auto'}"
	>
		<div class="wrap {fit ? 'h-full' : `pb-6 ${root && !place ? 'pt-6' : 'pt-3'}`}">
			{@render children()}
		</div>
		{#if !data.user && !bare && !fit}
			<footer class="wrap flex flex-wrap items-center gap-x-5 pt-6 pb-4 text-[12.5px] text-mute">
				{#each here === '/login' ? MORE : [['/login', 'sign in'], ...MORE] as [href, name] (href)}
					<a {href} class="flex min-h-11 items-center hover:text-ink">{name}</a>
				{/each}
				<Feedback class="min-h-11 hover:text-ink">feedback</Feedback>
				<ThemeToggle class="flex min-h-11 items-center gap-1.5 hover:text-ink" />
			</footer>
		{/if}
	</main>

	<!-- a conversation has its own back button and needs the room, most of all above a keyboard -->
	{#if !bare && root}
		<nav
			class="flex shrink-0 border-t border-line pb-[env(safe-area-inset-bottom)] sm:hidden"
			aria-label="tabs"
		>
			{#each TABS as t (t.name)}
				<a
					href={t.href === '/' ? last : t.href}
					aria-current={tab === t.href ? 'page' : undefined}
					class="flex min-h-[54px] flex-1 flex-col items-center justify-center gap-1 text-[11px] {tab ===
					t.href
						? 'text-ink'
						: 'text-ink-soft'}"
				>
					<span class="relative {tab === t.href ? 'text-accent' : ''}">
						<t.icon size={22} />
						{#if t.href === '/chats' && news && tab !== '/chats'}<span
								class="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-accent"
								aria-label="new messages"
							></span>{/if}
					</span>
					{t.name}
				</a>
			{/each}
		</nav>
	{/if}
	{#if data.user}
		<InstallBanner />
		{#if vapid_key}
			<NotifyPrompt {vapid_key} />
		{/if}
	{/if}
</div>
