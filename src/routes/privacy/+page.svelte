<script lang="ts">
	import Seo from '$lib/components/Seo.svelte';
	import { ORIGIN, breadcrumbs } from '$lib/seo';

	const ld = [
		{
			'@context': 'https://schema.org',
			'@type': 'WebPage',
			'@id': `${ORIGIN}/privacy#page`,
			name: 'privacy · apexlinks',
			url: `${ORIGIN}/privacy`,
			isPartOf: { '@id': `${ORIGIN}/#site` },
			about: { '@id': `${ORIGIN}/#org` }
		},
		breadcrumbs([
			['apexlinks', '/'],
			['privacy', '/privacy']
		])
	];
</script>

<Seo title="privacy · apexlinks" description="what apexlinks keeps, who processes it, who can see it, and how to delete it." {ld} />

<section class="mx-auto max-w-3xl space-y-4 py-6 text-ink-soft">
	<h1 class="h1 text-ink">privacy</h1>
	<p>apexlinks is for people 18 or older.</p>
	<h2 class="pt-3 text-lg text-ink">what we keep</h2>
	<p>
		your sign-in details, your profile, your listings and photos, your messages and files, what you
		ask to be told about, and your feedback. cookies keep you signed in and remember your area.
	</p>
	<h2 class="pt-3 text-lg text-ink">who can see it</h2>
	<p>
		your profile and listings are public. a listing shows its area, never your exact spot, and shows
		your WhatsApp number if you add one. a number on your profile is shown only to signed-in people.
	</p>
	<h2 class="pt-3 text-lg text-ink">who helps us process it</h2>
	<p>
		we use hosting and database providers, AI services for search, matching and the AI you talk to, a
		service that turns your coordinates into a place name when you share your location, Google if you
		sign in with it, and Paystack if you buy credits. they handle data under their own terms.
	</p>
	<h2 class="pt-3 text-lg text-ink">deleting it</h2>
	<p>
		you can edit your profile and edit or remove your listings yourself. to delete your account, sign
		in and ask with the feedback button at the top of any page. messages you already sent may stay in
		the other person’s chat.
	</p>
</section>
