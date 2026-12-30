<script lang="ts">
	import { Check, Copy } from '@lucide/svelte';
	import { HOST } from '$lib/seo';

	// a seller's whole shop as one line they can paste anywhere: the button shows what it copies
	let { name }: { name: string } = $props();
	let done = $state(false);

	async function copy() {
		await navigator.clipboard.writeText(`https://${HOST}/@${name}`);
		done = true;
		setTimeout(() => (done = false), 2400);
	}
</script>

<button
	type="button"
	class="flex min-h-14 w-full max-w-[420px] items-center gap-3 rounded-full bg-accent py-2 pr-2 pl-5 text-left text-accent-ink"
	onclick={copy}
	aria-label="copy your shop link"
>
	<span class="min-w-0 flex-1 truncate text-[16px] font-medium">{HOST}/@{name}</span>
	<span
		class="flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-[14px] font-medium text-black"
		aria-live="polite"
		>{#if done}<Check size={15} />copied{:else}<Copy size={15} />copy{/if}</span
	>
</button>
