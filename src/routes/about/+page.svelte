<script lang="ts">
	import Seo from '$lib/components/Seo.svelte';
	import { ADDRESS, CONTACT_EMAIL, ORIGIN, SITE, breadcrumbs } from '$lib/seo';

	const url = `${ORIGIN}/about`;
	const ld = [
		{
			'@context': 'https://schema.org',
			'@type': 'AboutPage',
			'@id': `${url}#page`,
			name: 'about apexlinks',
			url,
			description:
				'what apexlinks is, who it is for, how listing and messaging work, and where the project is based.',
			isPartOf: { '@id': `${ORIGIN}/#site` },
			about: { '@id': `${ORIGIN}/#org` },
			mainEntity: { '@id': `${ORIGIN}/#org` }
		},
		breadcrumbs([
			['apexlinks', '/'],
			['about', '/about']
		])
	];
</script>

<Seo
	title="about apexlinks · a free place to find people, products and services"
	description="apexlinks is a free marketplace and chat site: search for local services, handmade goods and people who can help, message them directly, or list what you make. based in Abuja, Nigeria, used worldwide."
	path="/about"
	{ld}
/>

<article class="mx-auto w-full max-w-3xl space-y-8 py-6 text-[15px] leading-[1.75] text-ink-soft">
	<header>
		<h1 class="display text-[clamp(30px,5vw,46px)] text-ink">about apexlinks</h1>
		<p class="mt-4 text-[16px] text-ink">
			apexlinks is a free place to find what you need and the person who can provide it, then talk to
			them directly.
		</p>
	</header>

	<section class="space-y-3">
		<h2 class="text-xl text-ink">what you can do here</h2>
		<ul class="list-disc space-y-2 pl-5">
			<li>
				<a class="text-accent underline underline-offset-2" href="/">search</a> in plain words for a
				service, a product or a person. matching is by meaning, not just exact keywords, so “someone
				to fix my bike” can find a bicycle mechanic.
			</li>
			<li>
				browse <a class="text-accent underline underline-offset-2" href="/products">products</a> people
				make and sell, and <a class="text-accent underline underline-offset-2" href="/services"
					>services</a
				>
				people offer.
			</li>
			<li>
				<a class="text-accent underline underline-offset-2" href="/find">find people</a> by what they
				are into, and join <a class="text-accent underline underline-offset-2" href="/rooms">rooms</a>
				to chat in groups by topic.
			</li>
			<li>
				message someone directly about a listing, or open a chat with the person behind it. no
				commission is taken and no checkout sits in the middle.
			</li>
			<li>
				<a class="text-accent underline underline-offset-2" href="/new">list what you sell or offer</a>
				for free, with photos, a price if you want one, and the area you work in.
			</li>
		</ul>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl text-ink">who it is for</h2>
		<p>
			people who need something done locally, people who make or sell things, freelancers and small
			businesses who want to be found without paying for ads, and anyone looking for people who share
			their interests. you can browse products, services, profiles and rooms without an account. you
			need an account to list something or send a message, so that replies and reports have a real
			person behind them.
		</p>
		<p>
			you must be 18 or older to use apexlinks, as the
			<a class="text-accent underline underline-offset-2" href="/terms">terms</a> say.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl text-ink">free, and no cut</h2>
		<p>
			listing is free and apexlinks takes no fee from a sale. price, payment and delivery are agreed
			between you and the other person. apexlinks is not a party to the deal, holds no money, and does
			not verify every person or listing, so use the same care you would anywhere online. the
			<a class="text-accent underline underline-offset-2" href="/blog/how-to-stay-safe-meeting-people-online"
				>guide to meeting people safely</a
			>
			is a good start.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl text-ink">how it works, briefly</h2>
		<p>
			listings and profiles live in a searchable index. when you type what you want, apexlinks compares
			the meaning of your words with the meaning of each listing and profile, and ranks the closest
			ones. distance is applied on your own device, so a search never has to hand your exact location
			to a server. messages go through the site's realtime service; photos and files are stored with
			the listing or chat they belong to.
		</p>
		<p>
			what we keep, who processes it, and how to delete it is on the
			<a class="text-accent underline underline-offset-2" href="/privacy">privacy</a> page.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl text-ink">where we are</h2>
		<p>
			apexlinks is made in {ADDRESS.addressLocality}, {ADDRESS.addressRegion}, Nigeria, and is used
			from anywhere. because the work happens online there is no public street address or walk-in
			office. the site is {SITE}.org and that is the only official domain.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl text-ink">contact</h2>
		<p>
			the fastest route is the feedback button (the megaphone at the top of any page): it includes the
			page you were on and reaches us directly. for anything else, write to
			<a class="text-accent underline underline-offset-2" href="mailto:{CONTACT_EMAIL}"
				>{CONTACT_EMAIL}</a
			>.
			press or partnership questions can use the same address.
		</p>
		<p>
			building an agent or a crawler? <a class="text-accent underline underline-offset-2" href="/llms.txt"
				>llms.txt</a
			>
			is the short machine-readable map of the site, and the
			<a class="text-accent underline underline-offset-2" href="/docs">api docs</a> cover the public
			search API.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl text-ink">what it costs</h2>
		<p>
			nothing to use, list or message, and no commission on a sale. the
			<a class="text-accent underline underline-offset-2" href="/pricing">pricing page</a> explains
			the one thing that does cost money: credits for the AI features.
		</p>
	</section>
</article>
