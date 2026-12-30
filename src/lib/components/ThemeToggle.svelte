<script lang="ts">
	import { Moon, Sun } from '@lucide/svelte';
	import { onMount } from 'svelte';

	let { class: cls, size = 14 }: { class: string; size?: number } = $props();

	// the inline script in app.html sets data-theme before paint; this only flips it
	let light = $state(false);

	onMount(() => {
		const m = window.matchMedia?.('(prefers-color-scheme: light)');
		const read = () => {
			const t = document.documentElement.dataset.theme;
			light = t ? t === 'light' : !!m?.matches;
		};
		read();
		m?.addEventListener('change', read);
		return () => m?.removeEventListener('change', read);
	});

	function flip() {
		light = !light;
		const t = light ? 'light' : 'dark';
		document.documentElement.dataset.theme = t;
		try {
			localStorage.setItem('theme', t);
		} catch {}
	}
</script>

<button type="button" class={cls} onclick={flip}>
	{#if light}<Moon {size} />dark theme{:else}<Sun {size} />light theme{/if}
</button>
