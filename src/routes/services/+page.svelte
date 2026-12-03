<script lang="ts">
	import Listings from '$lib/components/Listings.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import { ORIGIN, breadcrumbs } from '$lib/seo';
	let { data } = $props();
</script>

<Seo
	title="services · apexlinks"
	description="find people offering design, repairs, tutoring, photography, coding, beauty and more — nearby or remote. message them directly, or list what you do for free."
	ld={[
		{
			'@context': 'https://schema.org',
			'@type': 'CollectionPage',
			name: 'services on apexlinks',
			url: `${ORIGIN}/services`,
			mainEntity: {
				'@type': 'ItemList',
				itemListElement: data.l.map((l, i) => ({
					'@type': 'ListItem',
					position: i + 1,
					url: `${ORIGIN}/services/${l.i}`,
					name: l.n
				}))
			}
		},
		breadcrumbs([
			['apexlinks', '/'],
			['services', '/services']
		])
	]}
/>

<Listings
	{data}
	k="s"
	intro="find someone who can help and message them directly — or post what you do for free."
/>
