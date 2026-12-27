<script lang="ts">
	import Seo from '$lib/components/Seo.svelte';
	import { ORIGIN } from '$lib/seo';
	import { Share2, Check } from '@lucide/svelte';
	let { data } = $props();
	const post = data.post;
	const url = `${ORIGIN}/blog/${post.slug}`;
	let copied = $state(false);
	async function share() {
		try {
			if (navigator.share) return await navigator.share({ title: post.title, url });
			await navigator.clipboard.writeText(url);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {}
	}

	const ld = [
		{
			'@context': 'https://schema.org',
			'@type': 'BlogPosting',
			headline: post.title,
			description: post.description,
			datePublished: post.published,
			dateModified: post.published,
			mainEntityOfPage: url,
			image: `${ORIGIN}/og.png`,
			keywords: post.keywords.join(', '),
			author: { '@type': 'Organization', name: 'apexlinks', url: ORIGIN },
			publisher: {
				'@type': 'Organization',
				name: 'apexlinks',
				url: ORIGIN,
				logo: { '@type': 'ImageObject', url: `${ORIGIN}/icons/icon-512.png` }
			}
		},
		...(post.faq.length
			? [
					{
						'@context': 'https://schema.org',
						'@type': 'FAQPage',
						mainEntity: post.faq.map((f) => ({
							'@type': 'Question',
							name: f.q,
							acceptedAnswer: { '@type': 'Answer', text: f.a }
						}))
					}
				]
			: []),
		{
			'@context': 'https://schema.org',
			'@type': 'BreadcrumbList',
			itemListElement: [
				{ '@type': 'ListItem', position: 1, name: 'apexlinks', item: `${ORIGIN}/` },
				{ '@type': 'ListItem', position: 2, name: 'apexlinks blog', item: `${ORIGIN}/blog` },
				{ '@type': 'ListItem', position: 3, name: post.title, item: url }
			]
		}
	];
</script>

<Seo
	title={post.title}
	description={post.description}
	path="/blog/{post.slug}"
	type="article"
	{ld}
/>

<article class="mx-auto w-full max-w-[720px] py-10">
	<nav class="text-[12px] text-mute">
		<a href="/" class="hover:text-ink">apexlinks</a>
		<span aria-hidden="true"> · </span>
		<a href="/blog" class="hover:text-ink">blog</a>
	</nav>

	<header class="mt-4">
		<h1 class="display text-[clamp(24px,4.6vw,38px)] leading-[1.15]">{post.title}</h1>
		<div class="mt-3 flex items-center justify-between gap-3">
			<p class="text-[12px] text-mute">{post.date}</p>
			<button class="btn px-3 text-[12px]" onclick={share}>
				{#if copied}<Check size={13} /> copied{:else}<Share2 size={13} /> share{/if}
			</button>
		</div>
	</header>

	<div class="prose mt-8 text-[15px] leading-[1.75] text-ink-soft">{@html post.html}</div>

	{#if post.faq.length}
		<section class="mt-12">
			<h2 class="font-display text-[1.4em] font-medium tracking-[-0.01em] text-ink">questions</h2>
			<dl class="mt-4 grid grid-cols-1 gap-5">
				{#each post.faq as f (f.q)}
					<div>
						<dt class="text-[15px] font-medium text-ink">{f.q}</dt>
						<dd class="mt-1 text-[14px] leading-[1.7] text-ink-soft">{f.a}</dd>
					</div>
				{/each}
			</dl>
		</section>
	{/if}

	<div class="mt-10 flex flex-wrap gap-1.5">
		{#each post.tags as tag (tag)}
			<span class="rounded-full border border-line px-2.5 py-0.5 text-[11px] text-mute">{tag}</span>
		{/each}
	</div>

	<footer class="mt-10 border-t border-line pt-6">
		<p class="text-[14px] leading-[1.6] text-ink-soft">
			Prefer talking to reading? <a href="/" class="text-accent underline underline-offset-2"
				>search apexlinks</a
			>. No account needed to look.
		</p>
	</footer>

	{#if data.related.length}
		<section class="mt-12 border-t border-line pt-8">
			<h2 class="font-display text-[1.4em] font-medium tracking-[-0.01em] text-ink">more guides</h2>
			<ul class="mt-4 grid grid-cols-1 gap-2.5">
				{#each data.related as r (r.slug)}
					<li>
						<a
							class="card flex flex-col gap-1 p-4 transition-colors duration-300 hover:border-accent/40"
							href="/blog/{r.slug}"
						>
							<span class="text-[15px] text-ink">{r.title}</span>
							<span class="text-[12.5px] leading-[1.6] text-ink-soft">{r.description}</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</article>

<style>
	/* served markdown is arbitrary element HTML, so it needs a scoped stylesheet —
	   utilities can't reach into the rendered nodes. Tokens stay on the theme vars. */
	.prose :global(h2) {
		margin: 2.2em 0 0.6em;
		font-family: var(--font-display);
		font-size: 1.4em;
		font-weight: 500;
		letter-spacing: -0.01em;
		color: var(--color-ink);
	}
	.prose :global(h2:first-child) {
		margin-top: 0;
	}
	.prose :global(p) {
		margin: 0 0 1.15em;
	}
	.prose :global(strong) {
		color: var(--color-ink);
		font-weight: 500;
	}
	.prose :global(em) {
		color: var(--color-ink);
	}
	.prose :global(a) {
		color: var(--color-accent);
		text-decoration: underline;
		text-underline-offset: 2px;
	}
	.prose :global(ul) {
		list-style: disc;
	}
	.prose :global(ol) {
		list-style: decimal;
	}
	.prose :global(ul),
	.prose :global(ol) {
		margin: 0 0 1.15em;
		padding-left: 1.2em;
	}
	.prose :global(li) {
		margin: 0 0 0.55em;
	}
	.prose :global(blockquote) {
		margin: 1.5em 0;
		border-left: 2px solid var(--color-accent);
		padding-left: 1em;
		color: var(--color-ink);
	}
	.prose :global(hr) {
		margin: 2.5em 0;
		border: 0;
		border-top: 1px solid var(--color-line);
	}
	.prose :global(table) {
		margin: 1.5em 0;
		width: 100%;
		border-collapse: collapse;
		font-size: 0.92em;
	}
	.prose :global(th),
	.prose :global(td) {
		border: 1px solid var(--color-line);
		padding: 0.5em 0.7em;
		text-align: left;
		vertical-align: top;
	}
	.prose :global(th) {
		color: var(--color-ink);
		font-weight: 500;
	}
	@media (max-width: 640px) {
		.prose :global(table) {
			font-size: 0.82em;
		}
	}
</style>
