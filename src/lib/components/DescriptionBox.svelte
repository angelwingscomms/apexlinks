<script lang="ts">
	import { onMount } from 'svelte';
	import { ABOUT_MAX } from '$lib/limits';

	let {
		value = '',
		id = 'about',
		onsaved
	}: { value?: string; id?: string; onsaved?: (a: string) => void } = $props();

	const WAIT_MS = 2160;
	const placeholder =
		'what are you like? what do you care about, what do you believe, how do you see things? the more you say, the closer your match.';
	const BOX =
		'field-sizing-content min-h-24 w-full resize-none leading-[1.6] placeholder:text-faint';

	let text = $state(value);
	// what the server last confirmed; not reactive, it only gates saves
	let sent = value;
	let status = $state<'' | 'saving' | 'saved' | 'failed'>('');
	let el: HTMLTextAreaElement | undefined = $state();
	let timer: ReturnType<typeof setTimeout> | undefined;
	let flight: Promise<void> | null = null;

	// the companion page hands in what red just learned; never yank text from under a typist
	$effect(() => {
		const v = value;
		if (v !== sent && document.activeElement !== el) {
			text = v;
			sent = v;
		}
	});

	function schedule() {
		clearTimeout(timer);
		timer = setTimeout(save, WAIT_MS);
	}

	async function save(): Promise<void> {
		clearTimeout(timer);
		if (text === sent) return;
		if (flight) {
			await flight;
			return save();
		}
		const a = text;
		status = 'saving';
		let ok = false;
		flight = fetch('/api/profile', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ about: a }),
			keepalive: true
		})
			.then((r) => {
				if (!r.ok) throw new Error(String(r.status));
				sent = a;
				status = 'saved';
				ok = true;
				onsaved?.(a);
			})
			.catch(() => {
				status = 'failed';
			})
			.finally(() => {
				flight = null;
			});
		await flight;
		if (ok && text !== sent) schedule();
	}

	onMount(() => {
		const hide = () => {
			if (document.visibilityState === 'hidden') void save();
		};
		document.addEventListener('visibilitychange', hide);
		return () => {
			document.removeEventListener('visibilitychange', hide);
			clearTimeout(timer);
		};
	});
</script>

<textarea
	{id}
	bind:this={el}
	bind:value={text}
	class={BOX}
	maxlength={ABOUT_MAX}
	{placeholder}
	oninput={() => {
		status = '';
		schedule();
	}}
	onblur={save}></textarea>
<p class="mt-1.5 flex min-h-4 justify-between text-[11.5px] text-mute" aria-live="polite">
	<span class={status === 'failed' ? 'text-danger' : ''}>
		{status === 'saving'
			? 'saving…'
			: status === 'saved'
				? 'saved'
				: status === 'failed'
					? 'not saved — check your connection'
					: ''}
	</span>
	{#if text.length > 1500}<span>{text.length}/{ABOUT_MAX}</span>{/if}
</p>
