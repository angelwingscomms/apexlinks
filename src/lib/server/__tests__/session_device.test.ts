import { describe, it, expect } from 'vitest';
import { sign_device_id, decode_device_id } from '../session';

const S = 'a-server-secret-long-enough-to-key';
const ID = '11111111-1111-4111-8111-111111111111';

describe('signed device_id', () => {
	it('round-trips a uuid', async () => {
		const tok = await sign_device_id(S, ID);
		expect(await decode_device_id(S, tok)).toBe(ID);
	});

	it('rejects a client-chosen unsigned value', async () => {
		expect(await decode_device_id(S, ID)).toBeNull();
	});

	it('rejects a token signed with another secret', async () => {
		const tok = await sign_device_id(S, ID);
		expect(await decode_device_id('other-secret-entirely-here', tok)).toBeNull();
	});
});
