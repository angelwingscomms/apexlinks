import { preloadCode, preloadData } from '$app/navigation';
import { PLACES } from '$lib/nav';

// Once a page is settled, fetch what the next tap needs. The wire to the server is the slow
// part of every tap, so the trip is made before the tap instead of after it. Answers sit in
// the browser's own HTTP cache for as long as their cache-control allows.
const LISTING = 'a[href^="/services/"], a[href^="/products/"]';
const MAX_LISTINGS = 12;

type Net = { saveData?: boolean; effectiveType?: string };

// someone paying by the megabyte, or on a very slow line, gets nothing they did not ask for
function may_spend(): boolean {
	const c = (navigator as unknown as { connection?: Net }).connection;
	return !c?.saveData && !/2g/.test(c?.effectiveType ?? '');
}

const seen = new Set<string>();
const queue: string[] = [];
let busy = false;

async function drain() {
	if (busy) return;
	busy = true;
	// one at a time, so warming never competes with what the visitor is actually doing
	while (queue.length) await preloadData(queue.shift()!).catch(() => {});
	busy = false;
}

function want(href: string) {
	if (seen.has(href)) return;
	seen.add(href);
	queue.push(href);
	drain();
}

/** warms the page just arrived on; returns the cleanup */
export function warm(path: string, guest: boolean): () => void {
	if (!may_spend()) return () => {};
	let io: IntersectionObserver | undefined;
	const timer = setTimeout(() => {
		for (const [href] of PLACES) if (href !== '/rooms' && href !== path) want(href);
		// only a guest's /rooms may be kept, so for anyone else this would be a wasted trip
		if (guest && path !== '/rooms') want('/rooms');
		for (const p of ['/login', '/about', '/new']) preloadCode(p).catch(() => {});
		io = new IntersectionObserver((es) => {
			for (const e of es) {
				if (!e.isIntersecting) continue;
				io?.unobserve(e.target);
				if (seen.size < MAX_LISTINGS + 5) want((e.target as HTMLAnchorElement).pathname);
			}
		});
		for (const a of document.querySelectorAll(LISTING)) io.observe(a);
	}, 200);
	return () => {
		clearTimeout(timer);
		io?.disconnect();
	};
}
