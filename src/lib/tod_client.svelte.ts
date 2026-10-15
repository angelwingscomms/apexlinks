import {
	color_dot,
	is_tod_reply,
	other,
	tod_actor,
	tod_custom_after,
	tod_open_ms,
	tod_result_line,
	tod_step,
	type TodAction,
	type TodBook,
	type TodColor,
	type TodEmoji,
	type TodGame,
	type TodKind,
	type TodNerve,
	type TodPlay,
	type TodPlayer,
	type TodReaction,
	type TodReply,
	type TodStep,
	type TodStreak
} from './tod';
import { ws_on, ws_send } from './ws';
import { upload } from './attach';

function turn_key(game: TodGame | null): string | undefined {
	return game && 'n' in game ? `${game.i}:${game.n}:${tod_step(game)}` : game?.i;
}

export class TodClient {
	game = $state<TodGame | null>(null);
	book = $state<TodBook | null>(null);
	streak = $state<TodStreak | null>(null);
	nerve = $state<readonly [TodNerve | null, TodNerve | null]>([null, null]);
	takes_custom = $state<readonly [boolean, boolean]>([true, true]);
	custom = $state('');
	loaded = $state(false);
	busy = $state(false);
	fault = $state('');
	reason = $state('');
	draft = $state('');
	image = $state<string | null>(null);
	uploading = $state(false);
	rewrites = $state(0);
	peer_typing = $state<'t' | 'd' | 'i'>('i');
	now = $state(Date.now());
	pending = $state<TodAction | null>(null);
	private epoch = 0;
	private alive = true;
	private cleanup: (() => void) | null = null;
	private clock: ReturnType<typeof setInterval> | undefined;
	private offset = 0;
	private peer_timer: ReturnType<typeof setTimeout> | undefined;
	private idle_timer: ReturnType<typeof setTimeout> | undefined;
	private sent: 't' | 'd' | 'i' | null = null;
	private auto_submit: string | null = null;
	private last_length = 0;
	private burst = 0;
	private counted = false;

	constructor(
		readonly peer: string,
		readonly me: string,
		readonly me_name: string,
		private history: () => Promise<void>
	) {}

	get player(): TodPlayer | -1 {
		return (this.game?.p.indexOf(this.me) ?? -1) as TodPlayer | -1;
	}
	get play(): TodPlay | null {
		const game = this.game;
		return game && (game.s === 'p' || game.s === 'o' || game.s === 'f') ? game : null;
	}
	get step(): TodStep | null {
		return this.game ? tod_step(this.game) : null;
	}
	get actor(): TodPlayer | null {
		return this.game ? tod_actor(this.game) : null;
	}
	get my_move(): boolean {
		return this.actor !== null && this.actor === this.player;
	}
	get can_type(): boolean {
		return this.my_move && (this.step === 'a' || this.step === 'h') && !this.busy;
	}
	get left_ms(): number {
		const play = this.play;
		if (!play || play.o === 0) return 0;
		return Math.min(tod_open_ms, Math.max(0, play.o + tod_open_ms - this.now));
	}
	get step_left_ms(): number {
		const play = this.play;
		return play ? Math.max(0, play.e - this.now) : 0;
	}
	get notice(): string {
		const game = this.game;
		if (!game) return '';
		if (game.s === 'i') return game.a === this.player ? '' : 'they dared you';
		if (!this.my_move) return '';
		const play = this.play;
		return play?.c ? `${color_dot[play.c]} card waiting for you` : 'your move in truth or dare';
	}
	get my_nerve(): TodNerve | null {
		const player = this.player;
		return player === -1 ? null : this.nerve[player];
	}
	get their_nerve(): TodNerve | null {
		const player = this.player;
		return player === -1 ? null : this.nerve[other(player)];
	}
	get custom_unlocked(): boolean {
		const player = this.player;
		return (
			(this.book?.n ?? 0) >= tod_custom_after &&
			this.play?.s === 'p' &&
			player !== -1 &&
			this.takes_custom[other(player)]
		);
	}
	get dare_link(): string {
		return `${globalThis.location?.origin ?? ''}/d/${this.me_name}`;
	}
	get result_line(): string {
		const play = this.play;
		const player = this.player;
		if (!play || player === -1 || play.s === 'p' || play.r === 'e') return '';
		return tod_result_line(
			play,
			player,
			`${globalThis.location?.host ?? ''}/d/${this.me_name}`,
			this.my_nerve
		);
	}

	start(): () => void {
		const unsubscribe = ws_on((event) => {
			if (
				event.type === 'ws_up' ||
				(event.type === 't' &&
					Array.isArray(event.p) &&
					event.p.includes(this.me) &&
					event.p.includes(this.peer))
			)
				void this.refresh();
			else if (event.type === 'signal' && event.ctx === 'tod' && event.from === this.peer)
				this.hear(event.tt);
		});
		const resume = () => {
			if (document.visibilityState === 'visible') void this.refresh();
		};
		document.addEventListener('visibilitychange', resume);
		window.addEventListener('online', resume);
		this.clock = setInterval(() => {
			this.now = Date.now() + this.offset;
			const key = turn_key(this.game);
			if (
				this.can_type &&
				this.left_ms === 0 &&
				this.draft.trim() &&
				!this.uploading &&
				!this.pending &&
				key !== this.auto_submit
			) {
				this.auto_submit = key ?? null;
				void this.submit();
			}
		}, 250);
		void this.refresh();
		this.cleanup = () => {
			if (typeof unsubscribe === 'function') unsubscribe();
			document.removeEventListener('visibilitychange', resume);
			window.removeEventListener('online', resume);
		};
		return () => this.stop();
	}

	stop(): void {
		this.alive = false;
		this.epoch++;
		this.cleanup?.();
		clearInterval(this.clock);
		clearTimeout(this.peer_timer);
		clearTimeout(this.idle_timer);
	}

	private hear(tt: unknown): void {
		if (tt !== 't' && tt !== 'd' && tt !== 'i') return;
		this.peer_typing = tt;
		clearTimeout(this.peer_timer);
		this.peer_timer = setTimeout(() => {
			this.peer_typing = 'i';
		}, 4000);
	}

	private apply_reply(reply: TodReply): void {
		if (reply.g && (!reply.g.p.includes(this.me) || !reply.g.p.includes(this.peer)))
			throw new Error('game status unavailable');
		if (reply.s !== undefined) {
			this.offset = reply.s - Date.now();
			this.now = Date.now() + this.offset;
		}
		if (this.game && (!reply.g || (this.game.i === reply.g.i && this.game.v > reply.g.v))) return;
		const previous = this.game;
		if (turn_key(previous) !== turn_key(reply.g)) {
			this.clear_draft();
			this.reason = '';
			this.custom = '';
		}
		if (previous?.v !== reply.g?.v) {
			clearTimeout(this.peer_timer);
			this.peer_typing = 'i';
		}
		this.game = reply.g;
		if (reply.b !== undefined) this.book = reply.b;
		if (reply.k !== undefined) this.streak = reply.k;
		if (reply.n !== undefined) this.nerve = reply.n;
		if (reply.x !== undefined) this.takes_custom = reply.x;
		this.loaded = true;
		this.epoch++;
	}

	async refresh(): Promise<void> {
		const epoch = ++this.epoch;
		try {
			const response = await fetch(`/api/tod/${this.peer}`, {
				cache: 'no-store',
				signal: AbortSignal.timeout(12_000)
			});
			const reply: unknown = await response.json();
			if (!response.ok || !is_tod_reply(reply) || reply.e)
				throw new Error('game status unavailable; retry when connected');
			if (!this.alive || this.epoch !== epoch) return;
			this.apply_reply(reply);
			this.fault = '';
			await this.history();
		} catch (cause) {
			if (this.alive && this.epoch === epoch)
				this.fault = cause instanceof Error ? cause.message : 'game status unavailable';
		}
	}

	private async send(action: TodAction): Promise<boolean> {
		if (this.busy) return false;
		this.busy = true;
		this.fault = '';
		this.pending = action;
		try {
			const response = await fetch(`/api/tod/${this.peer}`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(action),
				signal: AbortSignal.timeout(12_000)
			});
			const reply: unknown = await response.json();
			if (!is_tod_reply(reply)) throw new Error('connection unavailable; retry the same action');
			if (!this.alive) return false;
			if (response.status >= 500) throw new Error('connection unavailable; retry the same action');
			this.pending = null;
			if (reply.g || response.ok) this.apply_reply(reply);
			if (!response.ok)
				throw new Error(
					reply.e === 'e'
						? 'this account can’t play adult games'
						: reply.e === 's' || reply.e === 'p'
							? 'the game moved on; showing the latest'
							: reply.e === 'l'
								? 'too many moves; wait a moment'
								: 'that move didn’t go through'
				);
			this.reason = '';
			await this.history();
			return true;
		} catch (cause) {
			if (this.alive)
				this.fault = cause instanceof Error ? cause.message : 'connection unavailable';
			return false;
		} finally {
			this.busy = false;
		}
	}

	private mutate(k: TodAction['k'], fields: Record<string, unknown> = {}): Promise<boolean> {
		if (!this.loaded || this.busy || this.pending) return Promise.resolve(false);
		return this.send({
			k,
			i: this.game?.i ?? null,
			v: this.game?.v ?? 0,
			j: crypto.randomUUID(),
			...fields
		} as TodAction);
	}

	async retry(): Promise<void> {
		if (this.pending) await this.send(this.pending);
		else await this.refresh();
	}
	async invite(): Promise<void> {
		await this.mutate('i');
	}
	async accept(c: TodColor): Promise<void> {
		await this.mutate('j', { c });
	}
	async decline(): Promise<void> {
		await this.mutate('d');
	}
	async withdraw(): Promise<void> {
		await this.mutate('w');
	}
	async end(): Promise<void> {
		await this.mutate('e');
	}
	async color(c: TodColor, x?: string): Promise<void> {
		const text = x?.trim();
		if (await this.mutate('c', { c, ...(text ? { x: text } : {}) })) this.custom = '';
	}
	async set_custom(o: boolean): Promise<void> {
		await this.mutate('o', { o });
	}
	async open(d: TodKind): Promise<void> {
		await this.mutate('k', { d: this.game?.s === 'o' ? 'd' : d });
	}
	async skip(): Promise<void> {
		await this.mutate('s');
	}
	async react(r: TodReaction, e?: TodEmoji): Promise<void> {
		await this.mutate('r', { r, ...(e ? { e } : {}) });
	}
	async pass_why(): Promise<void> {
		await this.mutate('h', { x: '' });
	}

	async submit(): Promise<void> {
		if (!this.can_type) return;
		const x = this.draft.trim();
		const m = this.step === 'a' ? this.image : null;
		if (!x && !m) {
			this.reason = 'write something first';
			return;
		}
		if (this.uploading) return;
		const sent =
			this.step === 'a' ? this.mutate('a', { x, z: this.rewrites, m }) : this.mutate('h', { x });
		if (await sent) this.clear_draft();
	}

	async attach(file: File): Promise<void> {
		if (!this.can_type || this.step !== 'a' || this.play?.x != null || this.uploading) return;
		if (!file.type.startsWith('image/')) {
			this.reason = 'images only';
			return;
		}
		this.uploading = true;
		const saved = await upload(file).promise;
		this.uploading = false;
		if (saved.key) this.image = saved.key;
		else this.reason = saved.error === 'cancelled' ? '' : 'image didn’t upload';
	}

	private clear_draft(): void {
		this.image = null;
		this.draft = '';
		this.rewrites = 0;
		this.last_length = 0;
		this.burst = 0;
		this.counted = false;
	}

	typed(): void {
		const length = this.draft.length;
		const shrinking = length < this.last_length;
		if (shrinking) {
			this.burst += this.last_length - length;
			if (this.burst >= 5 && !this.counted) {
				this.counted = true;
				this.rewrites = Math.min(99, this.rewrites + 1);
			}
		} else {
			this.burst = 0;
			this.counted = false;
		}
		this.last_length = length;
		if (!this.can_type) return;
		this.send_typing(shrinking ? 'd' : 't');
		clearTimeout(this.idle_timer);
		this.idle_timer = setTimeout(() => this.send_typing('i'), 2500);
	}

	private send_typing(tt: 't' | 'd' | 'i'): void {
		if (tt === this.sent) return;
		this.sent = tt;
		ws_send({ type: 'signal', to: this.peer, ctx: 'tod', tt });
	}

	async share(): Promise<void> {
		try {
			if (navigator.share) await navigator.share({ text: this.result_line });
			else await navigator.clipboard.writeText(this.result_line);
			this.reason = 'copied';
		} catch (cause) {
			if (!(cause instanceof DOMException && cause.name === 'AbortError'))
				this.reason = 'could not copy';
		}
	}

	async copy_link(): Promise<void> {
		try {
			await navigator.clipboard.writeText(this.dare_link);
			this.reason = 'link copied';
		} catch {
			this.reason = 'could not copy';
		}
	}
}
