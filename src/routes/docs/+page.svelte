<script lang="ts">
	import Seo from '$lib/components/Seo.svelte';
	import { ORIGIN, breadcrumbs } from '$lib/seo';

	const url = `${ORIGIN}/docs`;
	const ld = [
		{
			'@context': 'https://schema.org',
			'@type': 'TechArticle',
			'@id': `${url}#page`,
			name: 'apexlinks API docs',
			url,
			description:
				'the public, read-only apexlinks API: search listings, services and people by plain words.',
			isPartOf: { '@id': `${ORIGIN}/#site` },
			author: { '@id': `${ORIGIN}/#org` }
		},
		breadcrumbs([
			['apexlinks', '/'],
			['docs', '/docs']
		])
	];

	const example = `curl -s '${ORIGIN}/ask?q=phone+repair'`;
	const mcp = `curl -s ${ORIGIN}/mcp -H 'content-type: application/json' \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`;
	const sample = `{
  "query": "phone repair",
  "results": [
    {
      "name": "screen replacement, any android",
      "url": "${ORIGIN}/services/…",
      "kind": "service",
      "description": "i fix cracked screens …",
      "price": "ask price",
      "place": "Abuja",
      "handle": "wide_delta_4",
      "score": 0.71
    }
  ],
  "more": "${ORIGIN}/?q=phone+repair"
}`;
</script>

<Seo
	title="api docs · apexlinks public search API"
	description="the apexlinks public API: GET /ask and GET /api/discover for searching products, services and people by plain words. read-only, no key, JSON out. openapi.json is the contract."
	{ld}
/>

<article class="mx-auto w-full max-w-3xl space-y-8 py-6 text-[15px] leading-[1.75] text-ink-soft">
	<header>
		<h1 class="display text-[clamp(28px,5vw,42px)] text-ink">api docs</h1>
		<p class="mt-4 text-[16px] text-ink">
			a small, public, read-only API over everything listed on apexlinks. no key, no oauth, json
			out.
		</p>
	</header>

	<section class="space-y-3">
		<h2 class="text-xl text-ink">get the contract</h2>
		<ul class="list-disc space-y-1 pl-5">
			<li>
				<a class="text-accent underline underline-offset-2" href="/openapi.json">/openapi.json</a>:
				OpenAPI 3.1, every endpoint and schema
			</li>
			<li>
				<a class="text-accent underline underline-offset-2" href="/.well-known/api-catalog"
					>/.well-known/api-catalog</a
				>: the RFC 9727 catalog that points at it
			</li>
			<li>
				<a class="text-accent underline underline-offset-2" href="/llms.txt">/llms.txt</a> and
				<a class="text-accent underline underline-offset-2" href="/auth.md">/auth.md</a>: the agent
				guide and how authentication works
			</li>
		</ul>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl text-ink">search</h2>
		<p><code class="text-ink">GET /ask?q={'{'}what you need{'}'}</code></p>
		<pre class="card overflow-x-auto p-4 text-[12.5px] leading-[1.6] text-ink">{example}</pre>
		<p>answers with the closest listings and people, each with a url, a kind and a handle:</p>
		<pre class="card overflow-x-auto p-4 text-[12.5px] leading-[1.6] text-ink">{sample}</pre>
		<p>
			<code class="text-ink">GET /api/discover?q=</code> returns the same search in the raw shape the
			site itself uses (listing fields, people), and the newest listings when q is empty.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl text-ink">mcp</h2>
		<p>
			there is a small MCP server at <code class="text-ink">{ORIGIN}/mcp</code> (Streamable HTTP,
			stateless) with one tool, <code class="text-ink">search_apexlinks</code>. its card is at
			<a class="text-accent underline underline-offset-2" href="/.well-known/mcp/server-card.json"
				>/.well-known/mcp/server-card.json</a
			>.
		</p>
		<pre class="card overflow-x-auto p-4 text-[12.5px] leading-[1.6] text-ink">{mcp}</pre>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl text-ink">limits</h2>
		<p>
			10 searches a minute per caller. a 429 means wait a few seconds; the answer for the same
			words is cached at the edge for five minutes, so retrying the same query is cheap.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl text-ink">what the API cannot do</h2>
		<p>
			it is read-only. listing something, messaging someone or changing an account needs a
			signed-in person in a browser; agents must not do those for someone. that is the whole of
			<a class="text-accent underline underline-offset-2" href="/auth.md">auth.md</a>.
		</p>
	</section>
</article>
