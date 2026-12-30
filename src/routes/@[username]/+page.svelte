<script lang="ts">
	import { goto } from '$app/navigation';
	import { MessageCircle, Plus } from '@lucide/svelte';
	import { page } from '$app/stores';
	import MuteButton from '$lib/components/MuteButton.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import ShopLink from '$lib/components/ShopLink.svelte';
	import { listing_path } from '$lib/links';
	import { price_label } from '$lib/money';
	import { sold_out } from '$lib/options';
	import { photo_src } from '$lib/photo';
	import { ORIGIN, clip } from '$lib/seo';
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

	// what is still there comes first
	const items = $derived(
		[...data.listings].sort((a, b) => Number(sold_out(a)) - Number(sold_out(b)))
	);
	const place = $derived([u.ci, u.st, u.co].filter(Boolean).join(', '));
	const wa = $derived(
		data.shop_wa
			? `https://wa.me/${data.shop_wa}?text=${encodeURIComponent(`hi! I’m looking at your shop: ${ORIGIN}/@${username}`)}`
			: data.wu
	);
	const cover = $derived(items.find((l) => l.ph?.length)?.ph?.[0]);

	// profiles stay noindex (see seo.ts), but a page still needs its own title and
	// description: link previews and search engines read them even when they do not index.
	const seo_title = $derived(items.length ? `${username} · shop` : `@${username} on apexlinks`);
	const seo_desc = $derived.by(() => {
		if (items.length) return clip(items.map((l) => l.n).join(', '), 160);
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

<Seo
	title={seo_title}
	description={seo_desc}
	path={`/@${data.u.u}`}
	image={cover && ORIGIN + photo_src(cover)}
	noindex
/>

<section class="mx-auto max-w-[900px] pb-8">
	<header class="flex flex-col items-start gap-4 pt-2 pb-6">
		<div>
			<h1 class="display text-[clamp(30px,8.4vw,48px)] break-words">{username}</h1>
			{#if place}<p class="mt-2 text-[13.5px] text-mute">{place}</p>{/if}
		</div>
		{#if u.a}<p class="max-w-prose text-[15px] leading-[1.6] break-words text-ink-soft">
				{u.a}
			</p>{/if}

		{#if mine}
			{#if items.length}<ShopLink name={username} />{/if}
			<div class="flex flex-wrap gap-2">
				<a class="btn min-h-11" href="/new"
					><Plus size={16} /> add {items.length ? 'another' : 'something you sell'}</a
				>
				<a class="btn min-h-11" href="/new/many">add many</a>
				<a class="btn min-h-11" href="/me">edit {items.length ? 'shop' : 'profile'}</a>
			</div>
		{:else}
			<div class="flex flex-wrap gap-2">
				{#if wa}
					<a class="btn btn-amber min-h-11" href={wa} target="_blank" rel="noopener noreferrer"
						><MessageCircle size={16} /> whatsapp</a
					>
				{/if}
				<button
					class="btn min-h-11 {wa ? '' : 'btn-amber'}"
					onclick={() => goto('/chat/' + data.id)}>message</button
				>
				{#if $page.data.user}
					<MuteButton target={data.id} kind="u" bind:muted label="notifications from this person" />
				{/if}
			</div>
		{/if}
	</header>

	{#if items.length}
		<ul class="shop" aria-label="{username}’s shop">
			{#each items as l, i (l.i)}
				<li class="reveal" style="--i:{Math.min(i, 8)}">
					<a href={listing_path(l)}>
						<div class="pic" class:gone={sold_out(l)}>
							{#if l.ph?.length}
								<img
									src={photo_src(l.ph[0], true)}
									alt=""
									loading={i < 4 ? 'eager' : 'lazy'}
									decoding="async"
								/>
							{:else}<span>{l.n}</span>{/if}
							{#if sold_out(l)}<small>sold out</small>
							{:else if (l.ph?.length ?? 0) > 1}<small>1/{l.ph?.length}</small>{/if}
						</div>
						<h2>{l.n}</h2>
						<p>{price_label(l) || 'ask price'}</p>
					</a>
				</li>
			{/each}
		</ul>
	{/if}

	<div class="mt-10 max-w-[560px]">
		<div class="card mb-6 flex flex-col gap-3 [&:not(:has(*))]:hidden">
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
	</div>

	{#if items.length && !$page.data.user}
		<p class="mt-6 text-[14px] text-ink-soft">
			sell something too?
			<a class="text-accent underline underline-offset-4" href="/new">make a free shop like this</a>
		</p>
	{/if}
</section>

<style>
	.shop {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 22px 12px;
	}
	@media (min-width: 640px) {
		.shop {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 28px 18px;
		}
	}
	.pic {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		border-radius: 16px;
		background: var(--color-panel-solid);
	}
	.pic img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: scale 0.4s;
	}
	a:hover .pic img {
		scale: 1.03;
	}
	.pic.gone img {
		opacity: 0.45;
	}
	.pic span {
		padding: 14px;
		text-align: center;
		font-size: 17px;
		line-height: 1.25;
		color: var(--color-ink-soft);
		overflow-wrap: anywhere;
	}
	.pic small {
		position: absolute;
		right: 8px;
		bottom: 8px;
		padding: 2px 8px;
		border-radius: 999px;
		font-size: 11px;
		background: rgb(0 0 0 / 0.55);
		color: white;
	}
	h2 {
		margin-top: 10px;
		font-size: 14.5px;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	li p {
		margin-top: 3px;
		font-size: 14px;
		font-variant-numeric: tabular-nums;
		color: var(--color-ink-soft);
	}
</style>
