<script lang="ts">
	import Listings from '$lib/components/Listings.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import { ORIGIN } from '$lib/seo';
	let { data, form } = $props();
</script>

<Seo
	title="services from real people near you · apexlinks"
	description="find someone who can help: design, repairs, tutoring, photography, coding, beauty and more. search by what you need, message them directly, or offer your own service for free."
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
		}
	]}
/>

<Listings
	{data}
	{form}
	base="/services"
	noun="service"
	intro="people who can help. describe the job, then message them. offer yours free."
/>
