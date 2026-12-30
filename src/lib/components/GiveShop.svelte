<script lang="ts">
	import { Check, Gift } from '@lucide/svelte';

	// for whoever put a shop up on someone else's behalf
	let link = $state('');
	let said = $state('');
	let busy = $state(false);

	async function make() {
		busy = true;
		said = '';
		const r = await fetch('/api/give', { method: 'POST' }).catch(() => null);
		busy = false;
		if (!r?.ok) return void (said = 'could not make the link. try again.');
		link = ((await r.json()) as { url: string }).url;
		await copy();
	}
	async function copy() {
		said = await navigator.clipboard.writeText(link).then(
			() => 'copied',
			() => ''
		);
	}
</script>

<div class="card mt-4 space-y-3">
	<div class="eyebrow">made this shop for someone else?</div>
	<p class="text-[13.5px] leading-[1.55] text-ink-soft">
		send them a link. they sign in with google and the shop is theirs, chats too. you’ll be signed
		out of it. the link works once, for 14 days.
	</p>
	{#if link}
		<p class="text-[12px] break-all text-ink">{link}</p>
		<button type="button" class="btn min-h-11" onclick={copy}
			>{#if said === 'copied'}<Check size={15} /> copied{:else}copy the link{/if}</button
		>
	{:else}
		<button type="button" class="btn min-h-11" onclick={make} disabled={busy}
			><Gift size={15} /> give it to them</button
		>
	{/if}
	{#if said && said !== 'copied'}<p class="text-[13px] text-danger" role="alert">{said}</p>{/if}
</div>
