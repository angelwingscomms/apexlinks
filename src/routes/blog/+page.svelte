<script lang="ts">
	let { data } = $props();
	const ld = JSON.stringify([
		{
			'@context': 'https://schema.org',
			'@type': 'Blog',
			name: 'apexlinks blog',
			url: `${data.origin}/blog`,
			description: 'Notes from apexlinks: meeting people by what they are into, rooms, the board, and what we build next.'
		}
	]);
</script>

<svelte:head>
	<title>apexlinks blog</title>
	<meta name="description" content="Notes from apexlinks: meeting people by what they are into, rooms, the board, and what we build next." />
	<link rel="canonical" href="{data.origin}/blog" />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="apexlinks" />
	<meta property="og:title" content="apexlinks blog" />
	<meta property="og:description" content="Notes from apexlinks: meeting people by what they are into, rooms, the board, and what we build next." />
	<meta property="og:url" content="{data.origin}/blog" />
	<meta property="og:image" content="{data.origin}/icons/icon-512-maskable.png" />
	<meta name="twitter:card" content="summary" />
	<meta name="twitter:title" content="apexlinks blog" />
	<meta name="twitter:description" content="Notes from apexlinks: meeting people by what they are into, rooms, the board, and what we build next." />
	{@html '<script type="application/ld+json">' + ld + '</script>'}
</svelte:head>

<div class="mx-auto w-full max-w-[760px] py-10">
	<div class="eyebrow">apexlinks · blog</div>
	<h1 class="display text-[clamp(28px,5vw,44px)]">what we are building and why</h1>
	<p class="mt-4 max-w-[620px] leading-[1.7] text-ink-soft">
		Notes on meeting people by what they are into, the rooms and the board, and what comes next.
	</p>

	<div class="mt-10 grid gap-4">
		{#each data.posts as post (post.slug)}
			<a
				href="/blog/{post.slug}"
				class="card group flex flex-col gap-2 p-5 transition-colors duration-300 hover:border-accent/40"
			>
				<span class="text-[11px] uppercase tracking-[0.18em] text-mute">{post.date}</span>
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
			>search rooms on apexlinks</a
		> right now — no account to look.
	</p>
</div>
