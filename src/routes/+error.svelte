<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head>
	<title>{page.status === 404 ? 'page not found' : 'something went wrong'} · apexlinks</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<section class="mx-auto max-w-xl space-y-5 py-16">
	<div class="eyebrow">{page.status}</div>
	<h1 class="h1">{page.status === 404 ? 'this page is not here.' : 'something went wrong.'}</h1>
	<p class="text-[16px] text-ink-soft">{page.error?.message}</p>
	<div class="flex flex-wrap gap-2">
		<a class="btn btn-amber min-h-11" href="/">search apexlinks</a>
		<a class="btn min-h-11" href="/products">products</a>
		<a class="btn min-h-11" href="/services">services</a>
	</div>
</section>
