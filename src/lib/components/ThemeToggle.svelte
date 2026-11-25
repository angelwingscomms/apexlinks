<script lang="ts">
	import { Moon, Sun } from '@lucide/svelte';
	import { onMount } from 'svelte';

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

<button
	type="button"
	class="flex h-11 w-11 items-center justify-center rounded-full text-ink-soft transition-colors duration-300 hover:bg-panel hover:text-ink"
	onclick={flip}
	aria-label={light ? 'switch to dark theme' : 'switch to light theme'}
	title={light ? 'dark theme' : 'light theme'}
>
	{#if light}<Moon size={16} />{:else}<Sun size={16} />{/if}
</button>
