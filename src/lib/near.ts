export type Spot = { lat: number; lon: number };
// ip: guessed from the network, not shared by the viewer, so worth offering to refine
export type Here = Spot & { pl: string; ip?: true };
// best: relevance blended with distance; near: closest first; remote: only what works from afar
export type View = 'best' | 'near' | 'remote';

// seller spots are kept to two decimals, about a kilometre, so an exact address never exists
// anywhere — not in the database, not in a response
export const coarse = (n: number) => Math.round(n * 100) / 100;

export function km(a: Spot, b: Spot): number {
	const rad = Math.PI / 180;
	const s =
		Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
		Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
	return 12742 * Math.asin(Math.sqrt(s));
}

export const away = (d: number) =>
	d < 1
		? 'under 1 km'
		: `${d < 10 ? Math.round(d * 10) / 10 : Math.round(d).toLocaleString('en')} km`;

type Placed = { g?: Spot; r?: true; sc: number | null; d: number };

// relevance fades with distance (a third left at 30 km); a listing that works remotely keeps
// 0.7 everywhere, so a close match still wins but remote work fills every city that has none
const pull = (l: Placed, d?: number) => {
	const near = d === undefined ? 0.5 : Math.exp(-d / 30);
	return l.r ? Math.max(0.7, near) : near;
};

export function arrange<T extends Placed>(
	ls: T[],
	here: Spot | null,
	view: View
): (T & { km?: number })[] {
	const out = ls.map((l) => ({ ...l, km: here && l.g ? km(here, l.g) : undefined }));
	if (view === 'remote') return out.filter((l) => l.r);
	if (view === 'near') return out.filter((l) => l.km !== undefined).sort((a, b) => a.km! - b.km!);
	if (!here) return out;
	const key = (l: (typeof out)[number]) => (l.sc ?? 1) * pull(l, l.km);
	return out.sort((a, b) => key(b) - key(a) || b.d - a.d);
}
