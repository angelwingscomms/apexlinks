<script lang="ts">
	import Modal from '$lib/components/Modal.svelte';
	import { page } from '$app/stores';
	import { Megaphone } from '@lucide/svelte';
	let open = $state(false);
	let text = $state('');
	let busy = $state(false);
	let sent = $state(false);
	let error = $state('');

	async function send() {
		if (!text.trim() || busy) return;
		busy = true;
		error = '';
		try {
			const r = await fetch('/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, path: $page.url.pathname }) });
			if (!r.ok) throw new Error();
			text = '';
			sent = true;
		} catch {
			error = 'could not send feedback. please try again.';
		} finally {
			busy = false;
		}
	}
</script>

<button
	type="button"
	class="flex h-11 w-11 items-center justify-center rounded-full text-ink-soft transition-colors duration-300 hover:bg-panel hover:text-ink"
	aria-label="feedback"
	title="feedback"
	onclick={() => {
		sent = false;
		open = true;
	}}><Megaphone size={16} /></button
>
<Modal bind:open title="feedback">
	{#if sent}
		<p role="status" class="text-ink">thank you for helping make apexlinks better.</p>
		<button type="button" class="btn mt-4 min-h-11" onclick={() => (open = false)}>done</button>
	{:else}
		<form onsubmit={(e) => { e.preventDefault(); void send(); }} class="flex flex-col gap-3">
			<label for="feedback-text" class="text-sm text-ink">what could we improve?</label>
			<textarea id="feedback-text" bind:value={text} maxlength="2000" required rows="4" placeholder="tell us what you think…" class="w-full resize-y"></textarea>
			<p class="text-[12px] text-ink-soft">we’ll receive your feedback and the page you’re on.</p>
			{#if error}<p role="alert" class="text-danger">{error}</p>{/if}
			<button class="btn btn-amber min-h-11 self-start" disabled={busy || !text.trim()}>{busy ? 'sending…' : 'send feedback'}</button>
		</form>
	{/if}
</Modal>
