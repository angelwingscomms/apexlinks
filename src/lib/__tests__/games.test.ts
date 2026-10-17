import { describe, it, expect } from 'vitest';
import { card_at, is_game } from '../games';
import { NHIE_DECK } from '../data/nhie_deck';
import { DEEP_DECK } from '../data/deep_deck';

describe('card_at', () => {
	it('gives both people the same card for the same n', () => {
		expect(card_at('n', 'a|b', 5)).toEqual(card_at('n', 'a|b', 5));
		expect(card_at('q', 'a|b', 40)).toEqual(card_at('q', 'a|b', 40));
	});

	it('shuffles differently per conversation', () => {
		const a = Array.from({ length: 12 }, (_, n) => card_at('n', 'a|b', n).i);
		const b = Array.from({ length: 12 }, (_, n) => card_at('n', 'c|d', n).i);
		expect(a).not.toEqual(b);
	});

	it('deals every never have i ever card once before repeating', () => {
		const ids = Array.from({ length: NHIE_DECK.length }, (_, n) => card_at('n', 'a|b', n).i);
		expect(new Set(ids).size).toBe(NHIE_DECK.length);
	});

	it('climbs closer warm, real, deep in sets of 12, then climbs again', () => {
		const levels = Array.from({ length: 72 }, (_, n) => card_at('q', 'a|b', n).l);
		expect(levels.slice(0, 12).every((l) => l === 1)).toBe(true);
		expect(levels.slice(12, 24).every((l) => l === 2)).toBe(true);
		expect(levels.slice(24, 36).every((l) => l === 3)).toBe(true);
		expect(levels.slice(36, 48).every((l) => l === 1)).toBe(true);
	});

	it('deals every closer card once in the first 108', () => {
		const ids = Array.from({ length: DEEP_DECK.length }, (_, n) => card_at('q', 'a|b', n).i);
		expect(new Set(ids).size).toBe(DEEP_DECK.length);
	});

	it('keeps dealing past the end of the deck', () => {
		expect(card_at('n', 'a|b', 1000).x).toMatch(/^never have i ever /);
		expect(card_at('q', 'a|b', 1000).x).toMatch(/\?$/);
	});
});

describe('is_game', () => {
	it('accepts only the two light games', () => {
		expect(is_game('n')).toBe(true);
		expect(is_game('q')).toBe(true);
		expect(is_game('t')).toBe(false);
		expect(is_game(undefined)).toBe(false);
	});
});
