<script lang="ts">
	import ChatThread from '$lib/components/ChatThread.svelte';
	let { data } = $props();
</script>

{#key data.peer}<ChatThread {data} />{/key}
