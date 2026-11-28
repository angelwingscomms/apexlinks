import { describe, expect, it } from 'vitest';
import { arrange, away, coarse, km } from '$lib/near';

const lagos = { lat: 6.52, lon: 3.38 };
const at = (lat: number, lon: number, more = {}) => ({ g: { lat, lon }, sc: 0.5, d: 1, ...more });

describe('near', () => {
	it('measures and words distance', () => {
		expect(Math.round(km(lagos, { lat: 9.08, lon: 7.4 }))).toBe(526);
		expect(away(0.4)).toBe('under 1 km');
		expect(away(3.26)).toBe('3.3 km');
		expect(away(1234.4)).toBe('1,234 km');
		expect(coarse(6.60151)).toBe(6.6);
	});

	it('blends meaning with distance, and lets remote work fill a far city', () => {
		const close = at(6.53, 3.38, { sc: 0.4 });
		const far = at(9.08, 7.4, { sc: 0.6 });
		const remote = at(9.08, 7.4, { sc: 0.4, r: true as const });
		expect(arrange([far, remote, close], lagos, 'best').map((l) => l.sc)).toEqual([0.4, 0.4, 0.6]);
		expect(arrange([far, remote, close], lagos, 'best')[0].g).toEqual(close.g);
		expect(arrange([far, remote, close], lagos, 'remote')).toHaveLength(1);
		expect(arrange([far, close], lagos, 'near')[0].g).toEqual(close.g);
	});

	it('keeps the given order when the viewer is nowhere', () => {
		const ls = [at(9, 7), at(6, 3)];
		expect(arrange(ls, null, 'best').map((l) => l.g)).toEqual(ls.map((l) => l.g));
		expect(arrange(ls, null, 'near')).toEqual([]);
	});
});
