import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const cloudflare = adapter({ platformProxy: { remoteBindings: false } });

// adapter-cloudflare starts a second emulator for any request that arrives while the first is
// still starting. Both open .wrangler/state and workerd dies with SQLITE_BUSY_RECOVERY, so
// later requests wait for the first start instead.
const emulate = cloudflare.emulate;
cloudflare.emulate = () => {
	const emulator = emulate();
	let started;
	return {
		...emulator,
		platform: async (details) => {
			started ??= Promise.resolve(emulator.platform(details)).catch((err) => {
				started = undefined;
				throw err;
			});
			await started;
			return emulator.platform(details);
		}
	};
};

const config = {
	preprocess: vitePreprocess(),
	kit: {
		adapter: cloudflare
	}
};

export default config;
