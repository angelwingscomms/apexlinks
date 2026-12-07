export type TodDeck = Readonly<{
	v: number; // deck version
	o: readonly string[]; // shuffled card ids of one level, colour and kind
	c: number; // next card index
}>;

function is_obj(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === 'object' && !Array.isArray(value);
}

function is_int(value: unknown, min = 0): value is number {
	return Number.isSafeInteger(value) && (value as number) >= min;
}

export function read_deck(value: unknown, ids: readonly string[], version: number): TodDeck | null {
	if (!is_obj(value)) return null;
	if (
		value.v !== version ||
		!Array.isArray(value.o) ||
		value.o.length !== ids.length ||
		new Set(value.o).size !== ids.length ||
		!value.o.every((id) => typeof id === 'string' && ids.includes(id)) ||
		!is_int(value.c) ||
		value.c > value.o.length
	)
		return null;
	return value as unknown as TodDeck;
}

function random_index(limit: number): number {
	const range = 0x1_0000_0000;
	const ceiling = Math.floor(range / limit) * limit;
	const bytes = new Uint32Array(1);
	let value = ceiling;
	while (value >= ceiling) {
		crypto.getRandomValues(bytes);
		value = bytes[0];
	}
	return value % limit;
}

function shuffled_deck(ids: readonly string[], last: string | null, version: number): TodDeck {
	const order = [...ids];
	for (let index = order.length - 1; index > 0; index--) {
		const next = random_index(index + 1);
		[order[index], order[next]] = [order[next], order[index]];
	}
	if (last && order[0] === last) [order[0], order[1]] = [order[1], order[0]];
	return { v: version, o: order, c: 0 };
}

export function next_deck(
	stored: TodDeck | null,
	ids: readonly string[],
	version: number
): TodDeck {
	if (stored && stored.c < stored.o.length) return stored;
	return shuffled_deck(ids, stored ? stored.o[stored.o.length - 1] : null, version);
}
