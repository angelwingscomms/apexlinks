<script lang="ts">
	import Seo from '$lib/components/Seo.svelte';
	import { ORIGIN, breadcrumbs } from '$lib/seo';
	let { data } = $props();
	const ld = [
		{
			'@context': 'https://schema.org',
			'@type': 'Blog',
			'@id': `${ORIGIN}/blog#page`,
			name: 'apexlinks blog',
			url: `${ORIGIN}/blog`,
			isPartOf: { '@id': `${ORIGIN}/#site` },
			description: 'guides from apexlinks on finding products, services and people online, and on listing what you make or offer.',
			blogPost: data.posts.map((p) => ({
				'@type': 'BlogPosting',
				headline: p.title,
				url: `${ORIGIN}/blog/${p.slug}`,
				datePublished: p.published
			}))
		},
		breadcrumbs([
			['apexlinks', '/'],
			['blog', '/blog']
		])
	];
</script>

<Seo title="blog: find people, products and services online · apexlinks" description="guides from apexlinks on finding products, services and people online, and on listing what you make or offer." {ld} />

<div class="mx-auto w-full max-w-[760px] py-10">
	<div class="eyebrow">apexlinks · blog</div>
	<h1 class="display text-[clamp(28px,5vw,44px)]">guides</h1>
	<p class="mt-4 max-w-[620px] leading-[1.7] text-ink-soft">
		Short guides on finding and listing products and services, and on rooms and chats.
	</p>

	<div class="mt-10 grid grid-cols-1 gap-4">
		{#each data.posts as post (post.slug)}
			<a
				href="/blog/{post.slug}"
				class="card group flex flex-col gap-2 p-5 transition-colors duration-300 hover:border-accent/40"
			>
				<span class="text-[12px] text-mute">{post.date}</span>
				<h2 class="font-display text-[17px] font-medium leading-[1.35] group-hover:text-accent">
					{post.title}
				</h2>
				<p class="text-[13px] leading-[1.6] text-ink-soft">{post.description}</p>
				<div class="mt-1 flex flex-wrap gap-1.5">
					{#each post.tags as tag (tag)}
						<span class="rounded-full border border-line px-2.5 py-0.5 text-[11px] text-mute"
							>{tag}</span
						>
					{/each}
				</div>
			</a>
		{:else}
			<p class="card p-5 text-[13px] text-mute">No posts yet. The first one is on its way.</p>
		{/each}
	</div>

	<p class="mt-10 text-[13px] text-mute">
		Prefer talking to reading? <a href="/" class="text-accent underline underline-offset-2"
			>search apexlinks</a
		> now. No account needed to look. The same posts are in the
		<a href="/blog/rss.xml" class="text-accent underline underline-offset-2">rss feed</a>.
	</p>
</div>
