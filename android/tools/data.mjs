// packs the lists the site's pickers use into one small file: node tools/data.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { deflateRawSync } from 'node:zlib';
const site = new URL('../../', import.meta.url);
const need = createRequire(new URL('package.json', site));
const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const { Country, State } = need('country-state-city');
const meta = json(need.resolve('libphonenumber-js/metadata.min.json')).countries;

// country code, name, time zone when it has just one, digits a phone number may have
const land = Country.getAllCountries().map((c) => [
	c.isoCode, c.name, c.timezones?.length === 1 ? c.timezones[0].zoneName : '', (meta[c.isoCode]?.[3] ?? []).join(' ')
]);
const states = Country.getAllCountries().flatMap((c) => State.getStatesOfCountry(c.isoCode).map((s) => [c.isoCode, s.isoCode, s.name]));
// the phone box's own list: code, name, dial code, flag
const src = readFileSync(new URL('src/lib/data/countries.ts', site), 'utf8');
const dial = [...src.matchAll(/\{ n: (?:'((?:[^'\\]|\\.)*)'|"([^"]*)"), f: '([^']*)', c: '([^']*)', d: '([^']*)' \}/g)].map((m) => [m[4], (m[1] ?? m[2]).replace(/\\(.)/g, '$1'), m[5], m[3]]);
const emoji = json(need.resolve('emojibase-data/en/data.json')).filter((e) => e.group !== undefined).map((e) => [e.emoji, e.group, e.label, (e.tags ?? []).join(' ')]);
const groups = json(need.resolve('emojibase-data/en/messages.json')).groups.map((g) => [g.message]);
const stick = json(new URL('static/stickers/manifest.json', site)).packs.flatMap((p) => p.stickers.map((s) => [s.id, s.file, s.keywords.join(' ')]));
const out = [land, states, dial, emoji, groups, stick].map((t) => t.map((r) => r.join('\t')).join('\n')).join('\0');
const z = deflateRawSync(out, { level: 9 });
writeFileSync(new URL('../core/src/data.bin', import.meta.url), z);
console.log(land.length, states.length, dial.length, emoji.length, groups.length, stick.length, out.length, '→', z.length);
