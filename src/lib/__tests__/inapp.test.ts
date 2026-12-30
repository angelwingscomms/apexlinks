import { describe, it, expect } from 'vitest';
import { in_app } from '../inapp';

const chrome =
	'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Mobile Safari/537.36';
const safari =
	'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';

describe('in_app', () => {
	it('leaves real browsers alone', () => {
		expect(in_app(chrome)).toBeNull();
		expect(in_app(safari)).toBeNull();
		expect(in_app(null)).toBeNull();
	});
	it('names the app a page is opened inside', () => {
		expect(in_app(`${safari} Instagram 390.0`)).toBe('instagram');
		expect(in_app(`${chrome} musical_ly_2024 BytedanceWebview`)).toBe('tiktok');
		expect(in_app(`${safari} [FBAN/FBIOS;FBAV/500.0]`)).toBe('facebook');
		expect(in_app('Mozilla/5.0 (Linux; Android 14; Pixel; wv) Chrome/141.0')).toBe('this app');
	});
});
