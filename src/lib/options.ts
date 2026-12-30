// What a buyer can choose on a product, and what is left of it. One key names one choice:
// "M|black". A half that is not offered stays empty ("M|", "|black"), and "|" is a product
// with no choices at all, so "sold out" is the same list for everything.
export type Options = {
	sz?: string[]; // sizes, in the order shown
	cl?: string[]; // colours
	sp?: Record<string, number>; // price of a size, where it is not the product's own price
	so?: string[]; // the choices that are sold out
};
type Priced = Options & { pa?: number };

export const MAX_SIZES = 24;
export const MAX_COLOURS = 16;
const MAX_NAME = 24;

/** the ways sizes are usually written, for one-tap picking */
export const SCALES: [name: string, sizes: string[]][] = [
	['XS–4XL', ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', 'one size']],
	['4–24', ['4', '6', '8', '10', '12', '14', '16', '18', '20', '22', '24']],
	['shoes', ['35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46']],
	['kids', ['0-3m', '3-6m', '6-12m', '1-2y', '3-4y', '5-6y', '7-8y', '9-10y', '11-12y']],
	['ml', ['10ml', '30ml', '50ml', '75ml', '100ml', '200ml']]
];

/** the everyday colours, with what to paint their dot */
export const COLOURS: Record<string, string> = {
	black: '#141414',
	white: '#ffffff',
	cream: '#f3e7cf',
	brown: '#6f4328',
	red: '#c8242c',
	wine: '#5f1426',
	pink: '#f19cb7',
	orange: '#ee7d22',
	yellow: '#f5cb2e',
	green: '#2f7d46',
	blue: '#2f62c9',
	navy: '#1c2747',
	purple: '#6d3f9e',
	grey: '#8d8f94',
	gold: '#c79a3b',
	silver: '#c3c7cc'
};

export const key = (size = '', colour = '') => `${size}|${colour}`;

/** every choice the product offers, sold out or not */
export const choices = (o: Options): string[] =>
	(o.sz?.length ? o.sz : ['']).flatMap((s) => (o.cl?.length ? o.cl : ['']).map((c) => key(s, c)));

/** whether nothing is left of the choices that fit; a half nobody picked yet fits all */
export function sold_out(o: Options, size = '', colour = ''): boolean {
	if (!o.so?.length) return false;
	const fit = choices(o).filter((k) => {
		const [s, c] = k.split('|');
		return (!size || s === size) && (!colour || c === colour);
	});
	return fit.every((k) => o.so!.includes(k));
}

export const price_of = (l: Priced, size = ''): number | undefined =>
	l.sp && Object.hasOwn(l.sp, size) ? l.sp[size] : l.pa;

/** the lowest price, and whether some size costs more */
export function price_from(l: Priced): { pa: number; from: boolean } | null {
	const all = (l.sz?.length ? l.sz : [''])
		.map((s) => price_of(l, s))
		.filter((p) => p !== undefined);
	if (!all.length) return null;
	const pa = Math.min(...all);
	return { pa, from: all.some((p) => p !== pa) };
}

const name = (v: unknown) =>
	typeof v === 'string'
		? v
				.replace(/[|,\s]+/g, ' ')
				.trim()
				.slice(0, MAX_NAME)
		: '';

/** what someone typed as one size or colour, without repeating one already there */
export function add_names(have: string[], typed: string, max: number): string[] {
	const out = [...have];
	for (const n of typed.split(/[,\n]/).map(name))
		if (n && out.length < max && !out.some((x) => x.toLowerCase() === n.toLowerCase())) out.push(n);
	return out;
}

/** options from outside, with everything that no longer fits dropped */
export function clean(raw: unknown): Options {
	const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
	const list = (v: unknown, max: number) =>
		(Array.isArray(v) ? v : []).reduce<string[]>(
			(l, x) => (typeof x === 'string' ? add_names(l, x, max) : l),
			[]
		);
	const sz = list(o.sz, MAX_SIZES);
	const cl = list(o.cl, MAX_COLOURS);
	const sp = Object.fromEntries(
		Object.entries((o.sp ?? {}) as Record<string, unknown>)
			.map(([s, p]) => [s, Number(p)] as const)
			.filter(([s, p]) => sz.includes(s) && p >= 0 && p <= 1e12)
	);
	const all = choices({ sz, cl });
	const so = Array.isArray(o.so) ? all.filter((k) => (o.so as unknown[]).includes(k)) : [];
	return {
		...(sz.length && { sz }),
		...(cl.length && { cl }),
		...(Object.keys(sp).length && { sp }),
		...(so.length && { so })
	};
}
