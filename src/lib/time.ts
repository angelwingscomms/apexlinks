/** short wall clock for a message row, e.g. "9:41 pm" */
export function clock(ts: number): string {
	return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).toLowerCase();
}

/** the separator a thread shows above the first message of each day */
export function day_label(ts: number, now = Date.now()): string {
	const d = new Date(ts);
	const days = Math.round(
		(new Date(now).setHours(0, 0, 0, 0) - new Date(ts).setHours(0, 0, 0, 0)) / 86_400_000
	);
	if (days === 0) return 'today';
	if (days === 1) return 'yesterday';
	if (days < 7 && days > 0) return d.toLocaleDateString([], { weekday: 'long' }).toLowerCase();
	return d
		.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
		.toLowerCase();
}

/** how long ago a post went up, e.g. "just now", "5m", "3h", "2d", then a short date */
export function ago(ts: number, now = Date.now()): string {
	const s = Math.floor((now - ts) / 1000);
	if (s < 60) return 'just now';
	const m = Math.floor(s / 60);
	if (m < 60) return `${m}m`;
	const h = Math.floor(m / 60);
	if (h < 24) return `${h}h`;
	const d = Math.floor(h / 24);
	if (d < 7) return `${d}d`;
	return new Date(ts).toLocaleDateString([], { day: 'numeric', month: 'short' }).toLowerCase();
}
