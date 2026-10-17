// Lints the never-have-i-ever and closer decks. Exit 1 on any problem, one line per card.
// Usage: node scripts/check-game-decks.mjs   (Node 22.6+ strips the deck files' types)

import { NHIE_DECK } from '../src/lib/data/nhie_deck.ts';
import { DEEP_DECK } from '../src/lib/data/deep_deck.ts';

const BANS = [
	'selfie',
	'photo',
	'pic',
	'picture',
	'video',
	'voice',
	'camera',
	'screenshot',
	'address',
	'phone number',
	'instagram',
	'snapchat',
	'tiktok',
	'whatsapp',
	'meet up',
	'in person',
	'group chat',
	'suicide',
	'self-harm',
	'cut yourself',
	'drugs',
	'sex',
	'nude',
	'naked'
];
// a card that names someone the player may not have reads as an assumption, and Ed's rule is
// that no card may assume anything that could be false for two people who just met
const PRESUME =
	/\b(your|my)\s+(mom|mum|dad|mother|father|parents|brother|sister|siblings|wife|husband|boyfriend|girlfriend|partner|ex|boss|job|coworker|colleague|teacher|school|kids|children|roommate|car|pet|church|mosque)\b/;

const bad = [];
const flag = (id, why) => bad.push(`${id}: ${why}`);
const word = (b) => new RegExp(`\\b${b.replace(/[-]/g, '\\-')}\\b`);
const squash = (x) => x.replace(/[^a-z]/g, '');

function common(deck, prefix, seen) {
	deck.forEach((c, n) => {
		const want = `${prefix}${String(n + 1).padStart(3, '0')}`;
		if (c.i !== want) flag(c.i, `id should be ${want}`);
		if (c.x !== c.x.toLowerCase()) flag(c.i, 'not lowercase');
		if (/\p{Extended_Pictographic}/u.test(c.x)) flag(c.i, 'emoji');
		if (/\s{2}|\n/.test(c.x) || c.x !== c.x.trim()) flag(c.i, 'whitespace');
		for (const b of BANS) if (word(b).test(c.x)) flag(c.i, `banned: ${b}`);
		if (PRESUME.test(c.x)) flag(c.i, `presumes: ${c.x.match(PRESUME)[0]}`);
		const k = squash(c.x);
		if (seen.has(k)) flag(c.i, `duplicate of ${seen.get(k)}`);
		seen.set(k, c.i);
	});
}

const seen = new Map();
if (NHIE_DECK.length !== 108) flag('nhie', `has ${NHIE_DECK.length} cards, want 108`);
common(NHIE_DECK, 'n', seen);
for (const c of NHIE_DECK) {
	if (!c.x.startsWith('never have i ever ')) flag(c.i, 'must start with "never have i ever "');
	if (c.x.length < 28 || c.x.length > 120) flag(c.i, `length ${c.x.length}, want 28-120`);
	if (/[.!?,;:]$/.test(c.x)) flag(c.i, 'no trailing punctuation');
	if ('l' in c) flag(c.i, 'never have i ever cards have no level');
}

if (DEEP_DECK.length !== 108) flag('closer', `has ${DEEP_DECK.length} cards, want 108`);
common(DEEP_DECK, 'q', seen);
DEEP_DECK.forEach((c, n) => {
	const want = Math.floor(n / 36) + 1;
	if (c.l !== want) flag(c.i, `level ${c.l}, want ${want}`);
	if (!c.x.endsWith('?')) flag(c.i, 'must end with "?"');
	if (c.x.length < 16 || c.x.length > 140) flag(c.i, `length ${c.x.length}, want 16-140`);
});

if (bad.length) {
	console.error(bad.join('\n'));
	process.exit(1);
}
console.log(`OK: ${NHIE_DECK.length} never have i ever, ${DEEP_DECK.length} closer`);
