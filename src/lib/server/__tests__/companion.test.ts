import { describe, expect, it, vi, afterEach } from 'vitest';
import { COMPANION_PROMPT, GROK_MODEL, LIVE_MODEL, grok_token, live_token } from '../companion';

const env = { GEMINI: 'k' } as never;
const xenv = { XAI: 'xk' } as never;

afterEach(() => vi.unstubAllGlobals());

describe('live_token', () => {
	it('is the live model, not the plain flash id', () => {
		expect(LIVE_MODEL).toBe('gemini-3.8-live');
	});

	it('mints with the prompt locked into the token so the client cannot swap it', async () => {
		const seen: string[] = [];
		vi.stubGlobal('fetch', (_u: string, o: { body: string }) => {
			seen.push(o.body);
			return Promise.resolve(Response.json({ name: 'tok' }));
		});
		await expect(live_token(env)).resolves.toEqual({ token: 'tok', model: LIVE_MODEL });
		const b = JSON.parse(seen[0]);
		expect(b.liveConnectConstraints.config.systemInstruction.parts[0].text).toContain(
			COMPANION_PROMPT
		);
		expect(b.liveConnectConstraints.config.generationConfig.responseModalities).toEqual(['AUDIO']);
		expect(b.uses).toBe(1);
	});

	it('falls back to the reference body shape when the guide shape is rejected', async () => {
		let n = 0;
		vi.stubGlobal('fetch', () => {
			n++;
			return Promise.resolve(
				n === 1 ? new Response('bad', { status: 400 }) : Response.json({ name: 'tok2' })
			);
		});
		await expect(live_token(env)).resolves.toEqual({ token: 'tok2', model: LIVE_MODEL });
		expect(n).toBe(2);
	});

	it('throws when both shapes are rejected', async () => {
		vi.stubGlobal('fetch', () => Promise.resolve(new Response('nope', { status: 400 })));
		await expect(live_token(env)).rejects.toThrow(/rejected/);
	});

	it('throws without a key rather than calling out', async () => {
		const f = vi.fn();
		vi.stubGlobal('fetch', f);
		await expect(live_token({} as never)).rejects.toThrow('no key');
		expect(f).not.toHaveBeenCalled();
	});
});

describe('grok_token', () => {
	it('mints a client secret with the key server side and hands back the prompt', async () => {
		const seen: { url: string; headers: Record<string, string>; body: string }[] = [];
		vi.stubGlobal('fetch', (url: string, o: { headers: Record<string, string>; body: string }) => {
			seen.push({ url, ...o });
			return Promise.resolve(Response.json({ value: 'ek_1', expires_at: 1 }));
		});
		await expect(grok_token(xenv)).resolves.toEqual({
			provider: 'grok',
			token: 'ek_1',
			model: GROK_MODEL,
			prompt: expect.stringContaining(COMPANION_PROMPT),
			tools: expect.any(Array)
		});
		expect(seen[0].url).toBe('https://api.x.ai/v1/realtime/client_secrets');
		expect(seen[0].headers.authorization).toBe('Bearer xk');
		// `session` is unsupported on this endpoint, so the body must not try to pin one
		expect(JSON.parse(seen[0].body)).toEqual({ expires_after: { seconds: 300 } });
	});

	it('accepts the nested client_secret shape too', async () => {
		vi.stubGlobal('fetch', () =>
			Promise.resolve(Response.json({ client_secret: { value: 'ek_2' } }))
		);
		await expect(grok_token(xenv)).resolves.toMatchObject({ token: 'ek_2' });
	});

	it('throws on a token-less body rather than opening a useless socket', async () => {
		vi.stubGlobal('fetch', () => Promise.resolve(Response.json({ expires_at: 1 })));
		await expect(grok_token(xenv)).rejects.toThrow('token shape');
	});

	it('throws without a key rather than calling out', async () => {
		const f = vi.fn();
		vi.stubGlobal('fetch', f);
		await expect(grok_token({} as never)).rejects.toThrow('no key');
		expect(f).not.toHaveBeenCalled();
	});
});

describe('the learn tool and the person', () => {
	it('gemini locks the tool and the description into the token', async () => {
		const seen: string[] = [];
		vi.stubGlobal('fetch', (_u: string, o: { body: string }) => {
			seen.push(o.body);
			return Promise.resolve(Response.json({ name: 'tok' }));
		});
		await live_token(env, 'i like boats');
		const c = JSON.parse(seen[0]).liveConnectConstraints.config;
		expect(c.tools[0].functionDeclarations[0]).toMatchObject({
			name: 'learn',
			parameters: { type: 'OBJECT', required: ['fact'] }
		});
		expect(c.systemInstruction.parts[0].text).toContain(
			'their description right now: i like boats'
		);
		expect(c.systemInstruction.parts[0].text).toContain('go deeper');
	});

	it('grok gets the tool and the description to send on session.update', async () => {
		vi.stubGlobal('fetch', () => Promise.resolve(Response.json({ value: 's' })));
		const g = await grok_token(xenv, '');
		expect(g.tools).toEqual([expect.objectContaining({ type: 'function', name: 'learn' })]);
		expect(g.prompt).toContain('their description right now: nothing yet');
	});
});
