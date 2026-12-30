<script lang="ts">
	import { photo_src } from '$lib/photo';
	import Seo from '$lib/components/Seo.svelte';

	let { data } = $props();
	const shop = $derived(data.shop);
</script>

<Seo
	title={shop ? `${shop.name} is yours · apexlinks` : 'link used · apexlinks'}
	description="a shop someone made for you on apexlinks"
	path="/give"
	noindex
/>

<section class="mx-auto max-w-md space-y-6 py-4">
	{#if shop}
		<header class="space-y-3">
			<h1 class="display text-[clamp(30px,8.4vw,44px)] break-words">{shop.name}</h1>
			<p class="text-base leading-relaxed text-ink-soft">
				{#if shop.own}
					send this page’s link to the person you made it for. once they sign in, it’s theirs and
					you can’t open it anymore.
				{:else}
					this shop was made for you. sign in with google and it’s yours: you change the prices, add
					more, and mark what’s sold.
				{/if}
			</p>
		</header>
		{#if shop.ph.length}
			<div class="grid grid-cols-2 gap-3">
				{#each shop.ph as id (id)}
					<img
						src={photo_src(id, true)}
						alt=""
						class="aspect-[4/5] w-full rounded-2xl object-cover"
						decoding="async"
					/>
				{/each}
			</div>
		{/if}
		<div class="flex flex-col gap-2">
			{#if !shop.own}
				<a
					class="btn btn-amber min-h-12 w-full text-base"
					data-sveltekit-reload
					data-sveltekit-preload-data="off"
					href="/google?give={encodeURIComponent(shop.token)}">take it with google</a
				>
			{/if}
			<a class="btn min-h-12 w-full text-base" href="/@{shop.name}">look at the shop first</a>
		</div>
	{:else}
		<h1 class="h1">this link doesn’t work anymore</h1>
		<p class="text-base leading-relaxed text-ink-soft">
			it was used already, or it’s too old. if the shop is yours, sign in. if not, ask for a new
			link.
		</p>
		<a class="btn btn-amber min-h-12" href="/login">sign in</a>
	{/if}
</section>
