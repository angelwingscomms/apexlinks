import { NHIE_DECK } from './data/nhie_deck';
import { DEEP_DECK } from './data/deep_deck';

/** n = never have i ever, q = closer */
export type GameId = 'n' | 'q';

export type GameCard = Readonly<{
	i: string; // card id: n001-n108 or q001-q108
	l?: 1 | 2 | 3; // closer only: warm, real, deep
	x: string; // card text
}>;

export const GAMES: Record<GameId, { name: string; blurb: string }> = {
	n: { name: 'never have i ever', blurb: 'tap i have or never. find out where you overlap.' },
	q: { name: 'closer', blurb: 'questions that go a little deeper every few cards.' }
};

export const is_game = (g: unknown): g is GameId => g === 'n' || g === 'q';

function rng(seed: string): () => number {
	let a = 2166136261;
	for (let i = 0; i < seed.length; i++) a = Math.imul(a ^ seed.charCodeAt(i), 16777619);
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function order(len: number, seed: string): number[] {
	const r = rng(seed);
	const o = Array.from({ length: len }, (_, i) => i);
	for (let i = len - 1; i > 0; i--) {
		const j = Math.floor(r() * (i + 1));
		[o[i], o[j]] = [o[j], o[i]];
	}
	return o;
}

// closer deals 12 warm, 12 real, 12 deep, then the next 12 of each, so a pair climbs again
// on fresh cards instead of staying at the bottom of the deck
const SET = 12;

/**
 * Card n of game g in one conversation. A seeded shuffle per conversation and pass through
 * the deck, so both people always see the same card for the same n with nothing stored.
 */
export function card_at(g: GameId, conv: string, n: number): GameCard {
	if (g === 'n') {
		const len = NHIE_DECK.length;
		const pass = Math.floor(n / len);
		return NHIE_DECK[order(len, `${conv}|n|${pass}`)[n % len]];
	}
	const level = Math.floor((n % (SET * 3)) / SET);
	const cards = DEEP_DECK.filter((c) => c.l === level + 1);
	const k = Math.floor(n / (SET * 3)) * SET + (n % SET);
	const pass = Math.floor(k / cards.length);
	return cards[order(cards.length, `${conv}|q|${level}|${pass}`)[k % cards.length]];
}
