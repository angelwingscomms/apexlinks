<script lang="ts">
	import Seo from '$lib/components/Seo.svelte';
	import { onMount, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { LogIn, UserPlus } from '@lucide/svelte';
	import { safe_next } from '$lib/safe_url';

	const REF_KEY = 'ref_code';

	let { data } = $props();
	// someone who followed a link inside another app is nearly always new

	let mode = $state<'login' | 'register'>(untrack(() => (data.app ? 'register' : 'login')));
	let copied = $state(false);
	// android can hand the page to chrome; elsewhere copying the link is all that works
	const chrome = $derived(
		`intent://${page.url.host}${page.url.pathname}${page.url.search}#Intent;scheme=https;package=com.android.chrome;end`
	);

	async function copy() {
		await navigator.clipboard.writeText(page.url.href);
		copied = true;
	}
	let email = $state('');
	let pw = $state('');
	let msg = $state('');
	let ref_code = $state('');

	const next = $derived(safe_next(page.url.searchParams.get('next'), page.url.origin));

	onMount(() => {
		const from_url = page.url.searchParams.get('c')?.trim().toLowerCase() ?? '';
		if (from_url) {
			localStorage.setItem(REF_KEY, from_url);
			// non-httpOnly so Google start can also read via query; server cookie set on /google?c=
			document.cookie = `ref_code=${encodeURIComponent(from_url)};path=/;max-age=${60 * 60 * 24 * 14};samesite=lax`;
			ref_code = from_url;
		} else {
			ref_code = localStorage.getItem(REF_KEY)?.trim().toLowerCase() ?? '';
		}
	});

	// say why they are here: a seller or a buyer, not a returning chatter
	const why = $derived(
		next?.startsWith('/new')
			? 'list'
			: /^\/(services|products|chat|@)/.test(next ?? '')
				? 'message'
				: ''
	);
	const HEAD = { list: 'make your\nshop', message: 'sign in to\nmessage', '': 'sign\nin' };
	const SUB = {
		list: 'sign in with google, then add what you sell.',
		message: 'sign in or create an account so you can send messages.',
		'': 'sign in to post listings and message people.'
	};

	// ref_code is synced from localStorage in onMount (browser-only) — reading localStorage
	// again here would 500 on SSR, which runs this on the server for every logged-out visitor
	function google_href() {
		const q = new URLSearchParams();
		if (ref_code) q.set('c', ref_code);
		if (next) q.set('next', next);
		const qs = q.toString();
		return qs ? `/google?${qs}` : '/google';
	}

	async function submit(e: Event) {
		e.preventDefault();
		msg = '';
		const c = ref_code;
		const res = await fetch(`/api/auth/${mode}`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(mode === 'register' ? { e: email, p: pw, c } : { e: email, p: pw })
		});
		if (res.ok) {
			if (mode === 'register') localStorage.removeItem(REF_KEY);
			goto(next ?? '/', { invalidateAll: true });
		} else
			msg =
				(await res.json().catch(() => ({}))).message ??
				(mode === 'login' ? 'bad credentials' : 'failed');
	}
</script>

<Seo
	title="sign in or join · apexlinks"
	description="sign in to apexlinks to list products and services and message people."
	noindex
/>

<section class="reveal mx-auto mt-[8vh] max-w-[380px]">
	<div class="eyebrow">apexlinks</div>
	<h1 class="display mt-4 whitespace-pre-line text-[clamp(26px,5vw,38px)] leading-[0.96]">
		{mode === 'login' ? HEAD[why] : 'create\naccount'}
	</h1>
	<p class="mt-5 text-[13px] leading-[1.6] text-ink-soft">
		{#if data.app}
			use your email here. google sign-in doesn’t work inside {data.app}.
		{:else}
			{SUB[why]}
		{/if}
	</p>

	{#if !data.app}
		<a class="btn btn-amber mt-5 w-full" href={google_href()}>continue with google</a>

		<div class="my-4 flex items-center gap-2.5 text-[12px] text-faint">
			<span class="h-px flex-1 bg-line"></span>or<span class="h-px flex-1 bg-line"></span>
		</div>
	{/if}

	<form onsubmit={submit} class="flex flex-col gap-2.5" class:mt-5={data.app}>
		<input type="email" placeholder="email" bind:value={email} required />
		<input
			type="password"
			placeholder="password (6+ characters)"
			bind:value={pw}
			required
			minlength="6"
		/>
		<button
			class="btn btn-amber mt-1.5 flex w-full items-center justify-center gap-2"
			type="submit"
		>
			{#if mode === 'login'}<LogIn size={16} />{:else}<UserPlus size={16} />{/if}
			{mode === 'login' ? 'log in' : 'create account'}
		</button>
	</form>

	{#if msg}<p class="mt-2 text-[13px] text-[#e2674c]">{msg}</p>{/if}

	{#if data.app && data.android}
		<a class="btn mt-3 w-full" href={chrome}>use google in chrome instead</a>
	{:else if data.app}
		<button class="btn mt-3 w-full" type="button" onclick={copy}>
			{copied ? 'copied. paste it in your browser' : 'copy link to use google in your browser'}
		</button>
	{/if}

	<p class="mt-4 text-[13.5px] text-mute">
		{mode === 'login' ? 'new to apexlinks?' : 'already a member?'}
		<button
			class="min-h-11 bg-none px-1 text-accent underline-offset-[3px] hover:underline"
			onclick={() => (mode = mode === 'login' ? 'register' : 'login')}
		>
			{mode === 'login' ? 'create an account' : 'log in'}
		</button>
	</p>
	<p class="mt-4 text-[12px] text-mute">
		18 or older. by continuing you accept the <a class="text-accent" href="/terms">terms</a> and
		<a class="text-accent" href="/privacy">privacy notes</a>.
	</p>
</section>
