import { describe, it, expect } from 'vitest';
import { derive_key, hex, ct_eq } from '../crypto';

describe('derive_key', () => {
	it('gives two purposes different keys', async () => {
		const a = await derive_key('secret', 'session');
		const b = await derive_key('secret', 'ws');
		const msg = new TextEncoder().encode('x');
		const sa = hex(await crypto.subtle.sign('HMAC', a, msg));
		const sb = hex(await crypto.subtle.sign('HMAC', b, msg));
		expect(sa).not.toBe(sb);
	});
});

describe('ct_eq', () => {
	it('matches equal strings and rejects the rest', () => {
		expect(ct_eq('abcd', 'abcd')).toBe(true);
		expect(ct_eq('abcd', 'abce')).toBe(false);
		expect(ct_eq('ab', 'abcd')).toBe(false);
	});
});
