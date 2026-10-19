import { describe, it, expect, vi } from 'vitest';

vi.mock('$app/environment', () => ({ dev: false, browser: false, building: false }));
vi.mock('$env/dynamic/private', () => ({ env: { SECRET: 'a-test-secret-at-least-32-bytes' } }));

import { handle } from '../hooks.server';

function evt(href: string, method = 'GET') {
	return {
		cookies: { get: () => undefined, set: () => {}, delete: () => {} },
		platform: { env: { X2_WS: { fetch: vi.fn() } } },
		locals: {} as Record<string, unknown>,
		request: new Request(href, { method }),
		url: new URL(href)
	} as never;
}

const resolve = vi.fn(async () => new Response('ok'));

async function run(href: string, method = 'GET') {
	try {
		return await handle({ event: evt(href, method), resolve } as never);
	} catch (e) {
		return e as { status: number; location: string };
	}
}

describe('the old hosts after the rename', () => {
	it('sends pages to red for good, path and query intact', async () => {
		for (const host of [
			'x2.apexlinks.org',
			'y2.apexlinks.org',
			'x3.apexlinks.org',
			'red.apexlinks.org'
		]) {
			expect(await run(`https://${host}/rooms?q=maps`)).toMatchObject({
				status: 301,
				location: 'https://red9.me/rooms?q=maps'
			});
		}
	});

	it('keeps serving the api, the google callback, media and the service worker', async () => {
		for (const path of [
			'/api/cron/snapshot',
			'/google?code=1',
			'/media/a.png',
			'/service-worker.js'
		]) {
			expect(await run(`https://x2.apexlinks.org${path}`)).toBeInstanceOf(Response);
		}
	});

	it('never redirects a write', async () => {
		expect(await run('https://x2.apexlinks.org/login', 'POST')).toBeInstanceOf(Response);
	});

	it('leaves red9 alone', async () => {
		expect(await run('https://red9.me/rooms')).toBeInstanceOf(Response);
	});
});
