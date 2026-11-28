import { coarse, type Here } from './near';

export interface GeoResult {
	country: string;
	region: string;
	city: string;
}

export async function detect_location(): Promise<GeoResult | null> {
	if (typeof navigator === 'undefined') return null;

	if (navigator.permissions) {
		try {
			const perm = await navigator.permissions.query({ name: 'geolocation' });
			if (perm.state === 'denied') return null;
		} catch {}
	}

	return new Promise((resolve) => {
		navigator.geolocation.getCurrentPosition(
			async (pos) => {
				const { latitude, longitude } = pos.coords;
				try {
					const res = await fetch(
						`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
					);
					if (!res.ok) {
						resolve(null);
						return;
					}
					const data = await res.json();
					if (!data.countryCode) {
						resolve(null);
						return;
					}
					resolve({
						country: data.countryCode as string,
						region: ((data.principalSubdivisionCode as string) ?? '').split('-')[1] ?? '',
						city: (data.city as string) ?? ''
					});
				} catch {
					resolve(null);
				}
			},
			() => resolve(null),
			{ timeout: 10_000, enableHighAccuracy: false }
		);
	});
}

/** the viewer's own spot and its place name, asked for only when they tap to share it */
export function locate(): Promise<Here | null> {
	if (typeof navigator === 'undefined' || !navigator.geolocation) return Promise.resolve(null);
	return new Promise((resolve) => {
		navigator.geolocation.getCurrentPosition(
			async ({ coords: { latitude: lat, longitude: lon } }) => {
				let pl = '';
				try {
					const r = await fetch(
						`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`
					);
					const d = (await r.json()) as {
						locality?: string;
						city?: string;
						principalSubdivision?: string;
					};
					pl = d.locality || d.city || d.principalSubdivision || '';
				} catch {}
				resolve({ lat, lon, pl });
			},
			() => resolve(null),
			{ timeout: 10_000, maximumAge: 600_000 }
		);
	});
}

/** keeps a shared spot, rounded, so the next page load already sorts by it */
export function remember(h: Here) {
	const v = encodeURIComponent(`${coarse(h.lat)},${coarse(h.lon)},${h.pl}`);
	document.cookie = `here=${v}; path=/; max-age=31536000; samesite=lax; secure`;
}
