<script lang="ts">
	import Seo from '$lib/components/Seo.svelte';
	import { ADDRESS, CONTACT_EMAIL, ORIGIN, breadcrumbs } from '$lib/seo';

	const ld = [
		{
			'@context': 'https://schema.org',
			'@type': 'ContactPage',
			'@id': `${ORIGIN}/contact#page`,
			name: 'contact apexlinks',
			url: `${ORIGIN}/contact`,
			isPartOf: { '@id': `${ORIGIN}/#site` },
			about: { '@id': `${ORIGIN}/#org` }
		},
		breadcrumbs([
			['apexlinks', '/'],
			['contact', '/contact']
		])
	];
</script>

<Seo
	title="contact · apexlinks"
	description="send feedback, report a bug or a person, ask for help, or delete your account on apexlinks. feedback button on every page, or hi@apexlinks.org."
	{ld}
/>

<section class="mx-auto max-w-3xl space-y-4 py-6 text-ink-soft">
	<h1 class="h1 text-ink">contact</h1>
	<p>
		got a question, an idea, or ran into a bug? hit the feedback button (the megaphone at the top of
		the page) from anywhere on the site.
	</p>
	<p>
		let us know what you were trying to do and what happened. the form automatically includes the
		page you’re on, so you don’t need to copy the link. just don’t put passwords or payment details
		in there.
	</p>
	<p>
		if you need to report someone, send their username and what happened through the same button. we
		read reports before anything else. if you are in danger, contact your local emergency number
		first, not us.
	</p>
	<p>
		you can also write to
		<a class="text-accent underline underline-offset-2" href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a
		>
		for anything that does not fit the button: press, partnerships, a legal request, or a security
		report. if you want your account deleted, sign in and ask through the feedback button so we can
		confirm it is really you.
	</p>
	<p>
		apexlinks is made in {ADDRESS.addressLocality}, {ADDRESS.addressRegion}, Nigeria. there is no
		walk-in office; the site is online and the address above is the only place to write.
	</p>
	<p>
		building an agent? the <a class="text-accent underline underline-offset-2" href="/about">about</a>
		page explains what the site is, and
		<a class="text-accent underline underline-offset-2" href="/llms.txt">llms.txt</a> is the short
		machine-readable map.
	</p>
</section>
