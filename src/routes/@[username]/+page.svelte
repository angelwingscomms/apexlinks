<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import ListingCard from '$lib/components/ListingCard.svelte';
	import MuteButton from '$lib/components/MuteButton.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import { clip } from '$lib/seo';
	import { local_time } from '$lib/tz';
	let { data } = $props();
	let u = $state(data.u);
	let muted = $state(data.muted as boolean);
	let username = $derived(u.u || 'user');
	let mine = $derived(data.id === $page.data.user?.id);
	let shared = $derived((data.shared ?? []) as { id: string; name: string }[]);
	let showAllShared = $state(false);

	let viewerTz = $derived(
		typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : undefined
	);

	let localTime = $derived.by(() => {
		if (!data.tz) return null;
		const now = Date.now();
		const t = local_time(data.tz, now);
		if (!viewerTz || viewerTz === data.tz) return t;
		const here = offset(viewerTz, now);
		const there = offset(data.tz, now);
		const diff = (there - here) / 60;
		if (diff === 0) return t;
		const dir = diff > 0 ? 'ahead' : 'behind';
		return `${t} · ${Math.abs(diff)}h ${dir} you`;
	});

	function offset(tz: string, ts: number): number {
		try {
			const parts = new Intl.DateTimeFormat('en', {
				timeZone: tz,
				timeZoneName: 'longOffset',
				hour12: false
			}).formatToParts(new Date(ts));
			const off = parts.find((p) => p.type === 'timeZoneName')?.value;
			if (!off) return 0;
			const m = off.match(/UTC([+-])(\d+):?(\d+)?/);
			if (!m) return 0;
			return (parseInt(m[2]) * 60 + (parseInt(m[3]) || 0)) * (m[1] === '+' ? 1 : -1);
		} catch {
			return 0;
		}
	}

	// profiles stay noindex (see seo.ts), but a page still needs its own title and
	// description: link previews and search engines read them even when they do not index.
	const seo_title = $derived(`@${username} on apexlinks`);
	const seo_desc = $derived.by(() => {
		const place = [u.ci, u.st, u.co].filter(Boolean).join(', ');
		const about = (u.a ?? '').replace(/\s+/g, ' ').trim();
		let d = about || `the apexlinks profile of @${username}`;
		if (place) d += ` · ${place}`;
		if (d.length < 70) d += ' find their listings and message them on apexlinks.';
		return clip(d, 160);
	});

	let commonText = $state<string | null>(null);
	let commonLoading = $state(false);
	let commonError = $state<'busy' | 'blank_profiles' | null>(null);

	async function findCommon() {
		commonLoading = true;
		commonError = null;
		const res = await fetch(`/api/user/${data.id}/common`);
		const body = await res.json();
		commonLoading = false;
		if (body.ok) commonText = body.text;
		else commonError = body.reason ?? 'busy';
	}
</script>

<Seo title={seo_title} description={seo_desc} path={`/@${data.u.u}`} noindex />

<section class="prof reveal mx-auto max-w-[560px]">
	<h1 class="display mb-6 text-[clamp(24px,4vw,34px)]">{username}</h1>

	<div class="card mb-6 flex flex-col gap-3 [&:not(:has(*))]:hidden">
		{#if u.co}
			<div class="flex items-baseline gap-3">
				<span class="eyebrow w-[100px] shrink-0">country</span>
				<span class="text-[13px] text-ink">{u.co}</span>
			</div>
		{/if}
		{#if u.st}
			<div class="flex items-baseline gap-3">
				<span class="eyebrow w-[100px] shrink-0">state</span>
				<span class="text-[13px] text-ink">{u.st}</span>
			</div>
		{/if}
		{#if u.ci}
			<div class="flex items-baseline gap-3">
				<span class="eyebrow w-[100px] shrink-0">city</span>
				<span class="text-[13px] text-ink">{u.ci}</span>
			</div>
		{/if}
		{#if u.ag}
			<div class="flex items-baseline gap-3">
				<span class="eyebrow w-[100px] shrink-0">age</span>
				<span class="text-[13px] text-ink">{u.ag}</span>
			</div>
		{/if}
		{#if u.r}
			<div class="flex items-baseline gap-3">
				<span class="eyebrow w-[100px] shrink-0">gender</span>
				<span class="text-[13px] text-ink">{u.r}</span>
			</div>
		{/if}
		{#if u.w}
			<div class="flex items-baseline gap-3">
				<span class="eyebrow w-[100px] shrink-0">phone</span>
				<span class="text-[13px] text-ink">{u.w}</span>
			</div>
		{/if}
		{#if localTime}
			<div class="flex items-baseline gap-3">
				<span class="eyebrow w-[100px] shrink-0">local time</span>
				<span class="text-[13px] text-ink">{localTime}</span>
			</div>
		{/if}
	</div>

	{#if data.alike !== null && data.alike !== undefined}
		<p class="mb-3 font-display text-[15px] text-accent">you're {data.alike}% alike</p>
	{/if}

	{#if u.a}
		<div class="card mb-6">
			<p class="text-[13px] leading-[1.6] text-ink-soft">{u.a}</p>
		</div>
	{/if}

	{#if data.listings.length}
		<section class="mb-6">
			<h2 class="eyebrow mb-2">{mine ? 'your listings' : 'listings'}</h2>
			<ul class="grid grid-cols-1 gap-2.5">
				{#each data.listings as l (l.i)}
					<li><ListingCard {l} /></li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if shared.length}
		<div class="card mb-6">
			<button
				class="flex w-full items-center justify-between text-left"
				onclick={() => (showAllShared = !showAllShared)}
			>
				<span class="text-[13px] text-ink-soft">
					{shared.length} group{shared.length === 1 ? '' : 's'} in common
				</span>
				<span
					class="text-[10px] text-faint transition-transform duration-300 {showAllShared
						? 'rotate-180'
						: ''}">▾</span
				>
			</button>
			{#if showAllShared}
				<ul class="mt-3 flex flex-col gap-2">
					{#each shared as g (g.id)}
						<li>
							<a
								href="/~{g.id}"
								class="text-[13px] text-ink transition-colors duration-300 hover:text-accent"
							>
								{g.name}
							</a>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	{/if}

	{#if $page.data.user && !mine}
		<div class="mb-6">
			{#if commonText}
				<p class="card text-[13px] text-ink">{commonText}</p>
			{:else}
				<button class="btn text-[13px]" disabled={commonLoading} onclick={findCommon}>
					{commonLoading ? 'looking…' : 'find our common ground'}
				</button>
				{#if commonError === 'blank_profiles'}
					<p class="mt-2 text-[12px] text-mute">
						one of you has an empty profile. <a class="text-accent" href="/me">write yours</a>.
					</p>
				{:else if commonError === 'busy'}
					<p class="mt-2 text-[12px] text-mute">try again in a minute.</p>
				{/if}
			{/if}
		</div>
	{/if}

	<div class="flex flex-wrap gap-3">
		{#if mine}
			<a class="btn" href="/me">edit profile</a>
		{:else}
			<button class="btn btn-amber" onclick={() => goto('/chat/' + data.id)}>message</button>
			{#if $page.data.user}
				<MuteButton target={data.id} kind="u" bind:muted label="notifications from this person" />
			{/if}
		{/if}
		{#if data.wu && !mine}
			<a
				href={data.wu}
				target="_blank"
				rel="noopener noreferrer"
				class="btn text-[13px] no-underline"
			>
				whatsapp
			</a>
		{/if}
	</div>
</section>
