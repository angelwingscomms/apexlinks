import { describe, expect, it } from 'vitest';
import { add_names, choices, clean, price_from, price_of, sold_out } from '../options';
import { price_label } from '../money';

const shirt = { sz: ['S', 'M'], cl: ['black', 'red'] };

describe('options', () => {
	it('names every choice, with a half left empty when it is not offered', () => {
		expect(choices(shirt)).toEqual(['S|black', 'S|red', 'M|black', 'M|red']);
		expect(choices({ sz: ['S'] })).toEqual(['S|']);
		expect(choices({ cl: ['red'] })).toEqual(['|red']);
		expect(choices({})).toEqual(['|']);
	});

	it('knows what is gone from what has been picked so far', () => {
		const l = { ...shirt, so: ['S|black', 'S|red', 'M|red'] };
		expect(sold_out(l)).toBe(false);
		expect(sold_out(l, 'S')).toBe(true);
		expect(sold_out(l, 'M')).toBe(false);
		expect(sold_out(l, '', 'red')).toBe(true);
		expect(sold_out(l, '', 'black')).toBe(false);
		expect(sold_out(l, 'M', 'red')).toBe(true);
		expect(sold_out({ ...l, so: choices(l) })).toBe(true);
		expect(sold_out({ so: ['|'] })).toBe(true);
		expect(sold_out({})).toBe(false);
	});

	it('prices a size on its own, or like the product', () => {
		const l = { pa: 5000, cu: 'NGN', sz: ['30ml', '50ml'], sp: { '50ml': 8000 } };
		expect(price_of(l, '30ml')).toBe(5000);
		expect(price_of(l, '50ml')).toBe(8000);
		expect(price_of(l, 'constructor')).toBe(5000);
		expect(price_from(l)).toEqual({ pa: 5000, from: true });
		expect(price_label(l)).toBe('from ₦5,000');
		expect(price_label({ pa: 5000, cu: 'NGN', sz: ['S'] })).toBe('₦5,000');
		expect(price_label({})).toBe('');
	});

	it('takes several names typed at once and never the same one twice', () => {
		expect(add_names(['S'], 's, M ,, tall | slim', 24)).toEqual(['S', 'M', 'tall slim']);
		expect(add_names(['a', 'b'], 'c', 2)).toEqual(['a', 'b']);
	});

	it('drops what no longer fits when a size is taken away', () => {
		expect(
			clean({
				sz: ['M'],
				cl: ['black'],
				sp: { M: '9000', S: 5, L: 'x' },
				so: ['S|black', 'M|black', 'M|red']
			})
		).toEqual({ sz: ['M'], cl: ['black'], sp: { M: 9000 }, so: ['M|black'] });
		for (const bad of [null, 'x', 3, [], { sz: 'S', cl: {}, so: 'M|', sp: [] }])
			expect(clean(bad)).toEqual({});
	});
});
