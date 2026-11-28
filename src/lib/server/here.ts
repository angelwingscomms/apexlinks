import type { Cookies } from '@sveltejs/kit';
import type { Here } from '$lib/near';

/** where the viewer is: the spot they shared (a cookie), else roughly where their network is */
export function here_of(cookies: Cookies, platform?: App.Platform): Here | null {
	const [lat, lon, ...pl] = (cookies.get('here') ?? '').split(',');
	if (lat && lon && Number.isFinite(+lat) && Number.isFinite(+lon))
		return { lat: +lat, lon: +lon, pl: pl.join(',') };
	const cf = platform?.cf;
	const la = Number(cf?.latitude);
	const lo = Number(cf?.longitude);
	if (!cf?.latitude || !Number.isFinite(la) || !Number.isFinite(lo)) return null;
	return { lat: la, lon: lo, pl: cf.city || cf.region || cf.country || '', ip: true };
}
