<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { nerve_line, tod_rules } from '$lib/tod';

	let { data } = $props();

	let adult = $state(false);
	let busy = $state(false);
	let err = $state('');
	let note = $state('');
	let can_share = $state(false);

	const link = $derived(`${data.origin}/d/${data.name}`);
	const login_href = $derived(`/login?next=${encodeURIComponent('/d/' + data.name)}`);
	const blurb = $derived(
		`${nerve_line(data.nerve)} · truth or dare, by text. 9 lives. 90 seconds a card. no edits.`
	);

	onMount(() => {
		can_share = !!navigator.share;
	});

	async function copy_link() {
		try {
			await navigator.clipboard.writeText(link);
			note = 'link copied';
		} catch {
			note = 'copy failed. select the link and copy it.';
		}
	}

	function share() {
		navigator.share({ title: `${data.name} dared you`, url: link }).catch(() => {});
	}

	async function join() {
		busy = true;
		err = '';
		try {
			const got = await fetch(`/api/tod/${data.uid}`);
			const reply = await got.json();
			if (reply.g && ['i', 'p', 'o'].includes(reply.g.s)) {
				await goto(`/@chat/${data.name}?tod`);
				return;
			}
			const res = await fetch(`/api/tod/${data.uid}`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					k: 'i',
					j: crypto.randomUUID(),
					v: reply.g?.v ?? 0,
					i: reply.g?.i ?? null,
					a: true
				})
			});
			if (res.ok) {
				await goto(`/@chat/${data.name}?tod`);
				return;
			}
			const body = await res.json().catch(() => ({}));
			err = body.e === 'e' ? 'adults only.' : 'that didn’t work. try again.';
		} catch {
			err = 'that didn’t work. try again.';
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head>
	<title>{data.name} dared you · red</title>
	<meta name="description" content={blurb} />
	<meta property="og:title" content="{data.name} dared you" />
	<meta property="og:description" content={blurb} />
	<meta property="og:url" content="{data.origin}/d/{data.name}" />
	<meta name="twitter:card" content="summary" />
</svelte:head>

<section class="mx-auto mt-[10vh] max-w-[380px] px-4">
	<div class="eyebrow">red · truth or dare</div>
	<h1 class="font-display mt-4 text-[clamp(30px,7vw,44px)] leading-[0.96]">
		{data.name} dared you.
	</h1>
	<p class="mt-3 text-[13px] text-mute">{nerve_line(data.nerve)}</p>
	<ul class="mt-5 flex flex-col gap-1.5 text-[14px] leading-[1.6] text-ink-soft">
		{#each tod_rules as line}<li>{line}</li>{/each}
	</ul>

	{#if data.self}
		<p class="mt-8 text-[14px] text-ink-soft">this is your dare link. post it anywhere.</p>
		<p class="mt-2 break-all text-[13px] text-mute">{link}</p>
		<div class="mt-4 flex gap-2.5">
			<button class="btn flex-1" onclick={copy_link}>copy link</button>
			{#if can_share}<button class="btn btn-amber flex-1" onclick={share}>share</button>{/if}
		</div>
		{#if note}<p class="mt-2 text-[13px] text-mute">{note}</p>{/if}
	{:else if data.me}
		<label class="mt-8 flex items-center gap-2.5 text-[13.5px] text-ink-soft">
			<input type="checkbox" bind:checked={adult} />
			i’m 18 or older.
		</label>
		<button class="btn btn-amber mt-4 w-full" disabled={!adult || busy} onclick={join}>
			i’m in. no lies.
		</button>
		{#if err}<p class="mt-2 text-[13px] text-[#e2674c]">{err}</p>{/if}
	{:else}
		<a class="btn btn-amber mt-8 flex w-full items-center justify-center" href={login_href}>
			i’m in. no lies.
		</a>
		<p class="mt-2 text-[12px] text-mute">free account. 18+ only.</p>
	{/if}
</section>
