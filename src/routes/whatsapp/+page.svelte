<script lang="ts">
	import Modal from '$lib/components/Modal.svelte';
	import type { WaView } from '$lib/server/whatsapp';
	import { Search, Plus } from '@lucide/svelte';

	const ERRS: Record<string, string> = {
		bad_link: 'paste a chat.whatsapp.com invite link',
		name_required: 'give it a name',
		already_listed: 'that group is already listed'
	};

	let { data } = $props();
	let list = $state(data.w as WaView[]);
	let q = $state('');
	let searched = $state('');
	let searching = $state(false);

	let open = $state(false);
	let u = $state('');
	let n = $state('');
	let a = $state('');
	let l = $state('');
	let adding = $state(false);
	let err = $state('');

	async function search() {
		searching = true;
		const res = await fetch(`/api/whatsapp?${new URLSearchParams({ q: q.trim() })}`);
		list = res.ok ? await res.json() : [];
		searched = q.trim();
		searching = false;
	}

	async function add() {
		err = '';
		adding = true;
		const res = await fetch('/api/whatsapp', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ u, n, a, l: l.split(',') })
		});
		adding = false;
		if (!res.ok) {
			err = ERRS[(await res.json().catch(() => null))?.message] ?? "couldn't add it, try again";
			return;
		}
		list = [await res.json(), ...list];
		u = n = a = l = '';
		open = false;
	}
</script>

<svelte:head>
	<title>apexlinks — whatsapp groups</title>
	<meta name="description" content="find whatsapp groups by what they're about, or add yours." />
</svelte:head>

<section class="mb-8">
	<h1 class="display mb-2 text-[clamp(24px,4vw,34px)] leading-[0.98]">whatsapp groups</h1>
	<p class="mb-5 text-[13px] text-mute">
		find whatsapp groups by what they're about, or add yours.
	</p>

	<div class="flex flex-col gap-3 sm:flex-row">
		<div class="relative min-w-0 flex-1">
			<Search
				size={15}
				class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-faint"
			/>
			<input
				class="w-full py-2.5 pr-3 pl-9 text-[13px]"
				placeholder="search by topic, e.g. lagos runners"
				bind:value={q}
				onkeydown={(e) => e.key === 'Enter' && search()}
			/>
		</div>
		<button
			class="btn btn-amber flex items-center justify-center"
			onclick={search}
			disabled={searching}
			aria-label="search whatsapp groups"
		>
			<Search size={15} />
		</button>
		<button class="btn flex items-center gap-1.5" onclick={() => ((err = ''), (open = true))}>
			<Plus size={15} /> add a group
		</button>
	</div>

	{#if list.length}
		<ul class="mt-4 grid gap-2.5">
			{#each list as w, i (w.u)}
				<li class="card reveal" style="--i:{i}">
					<div class="flex flex-wrap items-baseline justify-between gap-2">
						<span class="font-display text-[16px] font-medium tracking-[-0.01em]">{w.n}</span>
						{#if w.m !== undefined}
							<span class="font-display text-[13px] text-accent"
								>{(w.m * 100).toFixed(0)}<span class="text-[10px] opacity-70">%</span></span
							>
						{/if}
					</div>
					{#if w.a}<p class="mt-1.5 text-[13px] text-mute">{w.a}</p>{/if}
					{#if w.l}
						<div class="mt-2 flex flex-wrap gap-1.5">
							{#each w.l as t (t)}
								<span class="rounded-full border border-line px-2.5 py-0.5 text-[11.5px] text-mute"
									>{t}</span
								>
							{/each}
						</div>
					{/if}
					<div class="mt-3 flex">
						<a class="btn ml-auto" href={w.u} target="_blank" rel="noopener noreferrer"
							>open in whatsapp</a
						>
					</div>
				</li>
			{/each}
		</ul>
	{:else if !searching}
		<p class="mt-6 text-[13px] text-faint">
			{searched ? 'no matches' : 'no groups yet. add the first one.'}
		</p>
	{/if}
</section>

<Modal bind:open title="add a whatsapp group">
	<form class="flex flex-col gap-3" onsubmit={(e) => (e.preventDefault(), add())}>
		<input type="text" bind:value={u} placeholder="invite link (https://chat.whatsapp.com/…)" />
		<input bind:value={n} placeholder="name" maxlength="80" />
		<textarea bind:value={a} rows="3" maxlength="500" placeholder="about (what's the group for?)"
		></textarea>
		<input bind:value={l} placeholder="tags (comma separated, e.g. running, lagos)" />
		<button
			class="btn btn-amber flex items-center gap-1.5 self-start"
			type="submit"
			disabled={adding}
		>
			<Plus size={15} /> add
		</button>
		{#if err}<p class="text-[13px] text-red-400">{err}</p>{/if}
	</form>
</Modal>
