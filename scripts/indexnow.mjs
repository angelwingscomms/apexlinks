#!/usr/bin/env node
// Tell IndexNow (Bing, Yandex, Seznam and friends) about every page in the sitemap.
// Run after a deploy: `node scripts/indexnow.mjs` (or --dry-run to just count).
// Google does not take part in IndexNow; its sitemap discovery does the work there.
import { readdirSync, readFileSync } from 'node:fs';

const ORIGIN = process.env.ORIGIN ?? 'https://apexlinks.org';
const HOST = new URL(ORIGIN).host;
const dry = process.argv.includes('--dry-run');

const keyFile = readdirSync('static').find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) throw new Error('no IndexNow key file in static/ (32 hex chars + .txt)');
const key = readFileSync(`static/${keyFile}`, 'utf8').trim();

const xml = await (await fetch(`${ORIGIN}/sitemap.xml`)).text();
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!urls.length) throw new Error('sitemap has no urls');

console.log(`${urls.length} urls from ${ORIGIN}/sitemap.xml, key ${keyFile}`);
if (dry) process.exit(0);

for (let i = 0; i < urls.length; i += 10000) {
	const batch = urls.slice(i, i + 10000);
	const res = await fetch('https://api.indexnow.org/indexnow', {
		method: 'POST',
		headers: { 'content-type': 'application/json; charset=utf-8' },
		body: JSON.stringify({
			host: HOST,
			key,
			keyLocation: `${ORIGIN}/${keyFile}`,
			urlList: batch
		})
	});
	console.log(`batch ${i / 10000 + 1}: ${res.status} ${res.statusText}`);
}
