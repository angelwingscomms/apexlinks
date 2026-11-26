<script lang="ts">
	import Seo from '$lib/components/Seo.svelte';
	import { onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import Chatbot from '$lib/components/Chatbot.svelte';
	let { data } = $props();

	onMount(async () => {
		if (data.user) return;
		const r = await fetch('/api/auth/device', { method: 'POST' }).catch(() => null);
		if (r?.ok) await invalidateAll();
	});
</script>

<Seo title="let the ai write your card · apexlinks" description="talk to the apexlinks ai for a minute. it asks what you do and what you are into, then writes your card so people searching find you." />

<div class="mx-auto w-full max-w-3xl">
	<Chatbot data={{ about: data.about }} signed_in={!!data.user} />
</div>
