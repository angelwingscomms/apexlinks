import {
	apply_ttt,
	is_ttt_game,
	parse_ttt_action,
	TttError,
	ttt_http,
	type TttGame
} from '../../src/lib/ttt';

type TttStore = Pick<DurableObjectStorage, 'get' | 'put' | 'transaction'>;

export async function fetch_ttt(
	storage: TttStore,
	request: Request,
	players: readonly [string, string],
	actor: string
): Promise<Response> {
	const key = `ttt:${players.join('|')}`;
	try {
		if (request.method === 'GET') {
			const game = read_game(await storage.get<unknown>(key));
			return ttt_http(200, { g: game, e: null });
		}
		if (request.method !== 'POST') return ttt_http(405, { g: null, e: 'input' });
		const action = parse_ttt_action(await request.json().catch(() => null));
		return await storage.transaction(async (store) => {
			const game = read_game(await store.get<unknown>(key));
			const next = apply_ttt(game, players, actor, action, Date.now());
			await store.put(key, next);
			return ttt_http(200, { g: next, e: null });
		});
	} catch (cause) {
		if (cause instanceof TttError) {
			const status = cause.k === 'input' ? 400 : cause.k === 'denied' ? 403 : 409;
			const game = await storage.get<TttGame>(key).catch(() => null);
			return ttt_http(status, { g: game, e: cause.k });
		}
		console.error('[TTT] request unavailable', cause instanceof Error ? cause.name : 'unknown');
		return ttt_http(503, { g: null, e: 'unavailable' });
	}
}

function read_game(value: unknown): TttGame | null {
	if (value === undefined) return null;
	if (!is_ttt_game(value)) throw new Error('ttt_bad_storage');
	return value;
}
