// Adds the nemotron vector `n` (2048-d) to x2live in place and marks every point that has a
// vector-worthy text as stale, so the app's sweeper (src/lib/server/vectors.ts, run every
// minute by the apexlinks-ws cron) embeds them. Additive only: the old 4096-d vector `t` and every
// payload stay as they are. Rollback: set V back to 't' in src/lib/server/qdrant.ts and deploy;
// dropping `t` later (DELETE /collections/x2live/vectors/t) is a separate, deliberate step.
//
// Usage:
//   node --env-file=.env scripts/add-vector-n.mjs           dry run
//   node --env-file=.env scripts/add-vector-n.mjs --apply   add the vector, mark points stale

const url = process.env.QDRANT_URL.replace(/\/$/, '');
const H = { 'api-key': process.env.QDRANT_KEY, 'content-type': 'application/json' };
const C = 'x2live';
const KINDS = ['u', 'g', 'w', 'po'];
const apply = process.argv.includes('--apply');

const call = async (method, path, body) => {
	const r = await fetch(`${url}${path}`, {
		method,
		headers: H,
		...(body ? { body: JSON.stringify(body) } : {})
	});
	const j = await r.json().catch(() => ({}));
	if (!r.ok) throw new Error(`${method} ${path} -> ${r.status} ${JSON.stringify(j)}`);
	return j;
};

const info = await call('GET', `/collections/${C}`);
const vectors = info.result.config.params.vectors;
console.log(`vectors now: ${JSON.stringify(vectors)}`);
const filter = { must: [{ key: 's', match: { any: KINDS } }] };
const { result } = await call('POST', `/collections/${C}/points/count`, { filter, exact: true });
console.log(`${result.count} point(s) of kinds ${KINDS.join(', ')} to mark stale`);

if (!apply) {
	console.log('\ndry run — pass --apply to add vector n and mark them');
	process.exit(0);
}

if (!vectors.n) {
	// the body shape was checked against a throwaway collection on this cluster (1.18.3)
	await call('PUT', `/collections/${C}/vectors/n?wait=true`, {
		dense: { size: 2048, distance: 'Cosine' }
	});
	console.log('added vector n');
}
await call('PUT', `/collections/${C}/index?wait=true`, {
	field_name: 'es',
	field_schema: 'integer'
});
await call('POST', `/collections/${C}/points/payload?wait=true`, {
	payload: { es: Date.now() },
	filter
});
const after = await call('GET', `/collections/${C}`);
console.log(`vectors after: ${JSON.stringify(after.result.config.params.vectors)}`);
console.log('marked stale; the sweeper embeds 8 a minute once the new code is deployed');
