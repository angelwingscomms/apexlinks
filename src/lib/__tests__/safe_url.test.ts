import { describe, it, expect } from 'vitest';
import { safe_next } from '../safe_url';

const O = 'https://red.apexlinks.org';

describe('safe_next', () => {
	it('keeps a same-origin path', () => {
		expect(safe_next('/find', O)).toBe('/find');
		expect(safe_next('/chat/a?x=1', O)).toBe('/chat/a?x=1');
	});

	it('rejects protocol-relative and control-char obfuscation', () => {
		expect(safe_next('//evil.example', O)).toBeNull();
		expect(safe_next('/\tevil.example', O)).toBeNull();
		expect(safe_next('/\nevil.example', O)).toBeNull();
	});

	it('rejects an absolute off-origin url', () => {
		expect(safe_next('https://evil.example/x', O)).toBeNull();
	});
});
