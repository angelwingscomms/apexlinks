<script lang="ts">
	import Chatbot from '$lib/components/Chatbot.svelte';
	let { data } = $props();
</script>

<Chatbot {data} />
