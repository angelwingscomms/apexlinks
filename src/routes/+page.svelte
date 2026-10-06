<script lang="ts">
	import {
		Mic,
		Radio,
		DoorOpen,
		Search,
		MessagesSquare,
		Bot,
		UserRound,
		ArrowRight
	} from '@lucide/svelte';

	let { data }: { data: { o: string; g: boolean } } = $props();

	const ld = $derived(
		JSON.stringify([
			{
				'@context': 'https://schema.org',
				'@type': 'WebSite',
				name: 'x2',
				url: data.o + '/',
				description:
					'meet people by what you are into — voice talks, rooms, people search and a board.'
			},
			{
				'@context': 'https://schema.org',
				'@type': 'WebApplication',
				name: 'x2',
				url: data.o + '/',
				applicationCategory: 'SocialApplication',
				operatingSystem: 'Any',
				offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
			}
		])
	);

	// every door on the site, in the order someone new needs them; a: needs an account
	const parts = [
		{
			href: '/talk',
			icon: Radio,
			name: 'talk',
			line: 'one tap, voice only. we pair you with whoever is waiting whose card sits closest to yours, and put the same question on both screens so nobody has to break the ice.',
			a: false
		},
		{
			href: '/rooms',
			icon: DoorOpen,
			name: 'rooms',
			line: 'conversations built around one thing. read any of them without an account, or start your own.',
			a: false
		},
		{
			href: '/find',
			icon: Search,
			name: 'find',
			line: 'search people by what they are into — interests, age, place — not by who is nearest.',
			a: false
		},
		{
			href: '/board',
			icon: MessagesSquare,
			name: 'the board',
			line: 'say it to everyone, under your name or anonymously. replies nest as deep as the talk goes.',
			a: false
		},
		{
			href: '/chats',
			icon: MessagesSquare,
			name: 'chats',
			line: 'keep it going after a talk — threads with photos, stickers, view-once media and calls.',
			a: true
		},
		{
			href: '/me',
			icon: UserRound,
			name: 'your card',
			line: 'what you are into and a few lines about you. the more it says, the better your matches.',
			a: true
		},
		{
			href: '/chatbot',
			icon: Bot,
			name: 'bot',
			line: 'tell it what to change on your account, in plain words.',
			a: true
		}
	];

	const steps = [
		['fill your card', 'add a few interests. that is what we match on.'],
		['press start talking', 'we pair you by what you share, and tell you what it is.'],
		[
			'let the question work',
			'a shared question moves from easy to real. after the call, message them and it becomes a thread.'
		]
	];

	const promises = [
		'voice only on a first talk — no face, no profile to perform for.',
		'skip waits a minute. report never waits.',
		'no signup wall — you get an account when you press start, and can link a real one later.',
		'lock the whole app behind a pin.'
	];
</script>

<svelte:head>
	<title>x2 — meet people by what you are into</title>
	<meta
		name="description"
		content="x2 matches you by what you are into: one-tap voice talks with a shared question, rooms built around one thing, people search by interests, and a board. no signup to start."
	/>
	<link rel="canonical" href="{data.o}/" />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="x2" />
	<meta property="og:title" content="x2 — meet people by what you are into" />
	<meta
		property="og:description"
		content="one-tap voice talks with someone picked for what you share, rooms, people search and a board. no signup to start."
	/>
	<meta property="og:url" content="{data.o}/" />
	<meta property="og:image" content="{data.o}/icons/icon-512-maskable.png" />
	<meta name="twitter:card" content="summary" />
	<meta name="twitter:title" content="x2 — meet people by what you are into" />
	<meta
		name="twitter:description"
		content="one-tap voice talks with someone picked for what you share, rooms, people search and a board."
	/>
	{@html '<script type="application/ld+json">' + ld + '</script>'}
</svelte:head>

<div class="mx-auto flex w-full max-w-[720px] flex-col gap-16 pb-10">
	<section class="reveal flex flex-col items-start gap-5 pt-6">
		<div class="eyebrow">x2</div>
		<h1 class="display text-[clamp(34px,7vw,64px)]">
			meet people by<br /><em class="italic text-accent">what you are into</em>.
		</h1>
		<p class="max-w-[560px] text-[15px] leading-[1.7] text-ink-soft">
			x2 is one place to find people who get it. talk by voice with someone picked for what you
			share, join rooms built around one thing, search people by their interests, and post to
			everyone on the board. no signup to start.
		</p>
		<div class="flex flex-wrap gap-2">
			<a class="btn btn-amber px-6 py-3 text-[14px]" href="/talk"><Mic size={16} /> start talking</a
			>
			<a class="btn px-6 py-3 text-[14px]" href="/rooms">browse rooms</a>
		</div>
	</section>

	<section class="reveal [--i:2]">
		<div class="eyebrow mb-4">what is here</div>
		<div class="grid gap-2 sm:grid-cols-2">
			{#each parts as p (p.href)}
				<a class="card group flex flex-col gap-2" href={p.href}>
					<span
						class="flex items-center gap-2 font-display text-[18px] transition-colors duration-300 group-hover:text-accent"
					>
						<p.icon size={16} class="text-accent" />
						{p.name}
						{#if p.a}<span class="ml-auto font-ui text-[10.5px] text-mute">needs an account</span
							>{/if}
					</span>
					<p class="text-[13px] leading-[1.55] text-ink-soft">{p.line}</p>
				</a>
			{/each}
		</div>
	</section>

	<section class="reveal [--i:4]">
		<div class="eyebrow mb-4">how a talk goes</div>
		<ol class="grid gap-2 sm:grid-cols-3">
			{#each steps as [t, d], i (t)}
				<li class="card flex flex-col gap-2">
					<span class="font-display text-[28px] leading-none text-accent">{i + 1}</span>
					<span class="text-[14px] text-ink">{t}</span>
					<p class="text-[12.5px] leading-[1.55] text-ink-soft">{d}</p>
				</li>
			{/each}
		</ol>
	</section>

	<section class="reveal [--i:6]">
		<div class="eyebrow mb-4">built so it feels safe</div>
		<ul class="flex flex-col divide-y divide-line border-y border-line">
			{#each promises as line (line)}
				<li class="py-3 text-[14px] text-ink-soft">{line}</li>
			{/each}
		</ul>
	</section>

	<section class="reveal [--i:8] flex flex-col items-start gap-4">
		<h2 class="display text-[clamp(26px,5vw,40px)]">
			talk to someone<br /><em class="italic text-accent">who gets it</em>.
		</h2>
		<div class="flex flex-wrap items-center gap-4">
			<a class="btn btn-amber px-6 py-3 text-[14px]" href="/talk"><Mic size={16} /> start talking</a
			>
			{#if data.g}
				<a
					class="flex items-center gap-1.5 text-[13px] text-mute transition-colors hover:text-ink"
					href="/blog">read the guides <ArrowRight size={13} /></a
				>
			{/if}
		</div>
	</section>
</div>
