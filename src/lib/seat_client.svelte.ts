import type { TodColor } from './tod';
import {
	seat_grace_ms,
	seat_min,
	seat_open_ms,
	seat_pick_ms,
	type SeatAction,
	type SeatKind,
	type SeatView
} from './seat';
import { ws_on } from './ws';

type SeatMove = SeatAction extends infer A ? (A extends SeatAction ? Omit<A, 'v'> : never) : never;
type SeatReply = { v?: SeatView };

export class SeatClient {
	view = $state<SeatView | null>(null);
	busy = $state(false);
	fault = $state('');
	draft = $state('');
	now = $state(Date.now());
	private epoch = 0;
	private alive = true;
	private offset = 0;
	private clock: ReturnType<typeof setInterval> | undefined;
	private wake: ReturnType<typeof setTimeout> | undefined;

	constructor(
		readonly room: string,
		readonly me: string
	) {}

	get in_circle(): boolean {
		return this.view?.c.some(([uid]) => uid === this.me) ?? false;
	}
	get adult(): boolean {
		return this.view?.c.some(([uid, adult]) => uid === this.me && adult === 1) ?? false;
	}
	get holder(): boolean {
		return this.view?.s?.t === this.me;
	}
	get pick_left_ms(): number {
		const seat = this.view?.s;
		return seat?.a === 0 ? Math.max(0, seat.o + seat_pick_ms - this.now) : 0;
	}
	get answer_left_ms(): number {
		const seat = this.view?.s;
		return seat && seat.a > 0 ? Math.max(0, seat.a + seat_open_ms - this.now) : 0;
	}
	get can_deal(): boolean {
		const view = this.view;
		return !!view && !view.s && view.c.length >= seat_min;
	}

	start(): () => void {
		this.alive = true;
		const unsubscribe = ws_on((event) => {
			if (
				event.type === 'ws_up' ||
				(event.type === 'seat' && event.group === this.room) ||
				(event.type === 'msg' && event.group === this.room && !!event.sg)
			)
				void this.refresh();
		});
		const resume = () => {
			if (document.visibilityState === 'visible') void this.refresh();
		};
		document.addEventListener('visibilitychange', resume);
		this.clock = setInterval(() => {
			this.now = Date.now() + this.offset;
		}, 250);
		void this.refresh();
		return () => {
			this.alive = false;
			this.epoch++;
			unsubscribe();
			document.removeEventListener('visibilitychange', resume);
			clearInterval(this.clock);
			clearTimeout(this.wake);
		};
	}

	async refresh(): Promise<void> {
		const epoch = ++this.epoch;
		try {
			const response = await fetch(`/api/seat/${this.room}`, {
				cache: 'no-store',
				signal: AbortSignal.timeout(12_000)
			});
			const reply = (await response.json().catch(() => ({}))) as SeatReply;
			if (!response.ok || !reply.v)
				throw new Error('game status unavailable; retry when connected');
			if (!this.alive || this.epoch !== epoch) return;
			this.apply(reply.v);
			this.fault = '';
		} catch (cause) {
			if (this.alive && this.epoch === epoch)
				this.fault = cause instanceof Error ? cause.message : 'game status unavailable';
		}
	}

	private apply(view: SeatView): void {
		if (this.view && view.v < this.view.v) return;
		this.offset = view.e - Date.now();
		this.now = Date.now() + this.offset;
		this.view = view;
		this.epoch++;
		this.schedule();
	}

	// wakes at the moment the open clock runs out so the server's lazy tick settles the seat
	private schedule(): void {
		clearTimeout(this.wake);
		const seat = this.view?.s;
		if (!seat) return;
		const due = seat.a === 0 ? seat.o + seat_pick_ms : seat.a + seat_open_ms + seat_grace_ms;
		this.wake = setTimeout(
			() => void this.refresh(),
			Math.max(0, due - Date.now() - this.offset) + 50
		);
	}

	private async send(move: SeatMove): Promise<boolean> {
		const view = this.view;
		if (this.busy || !view) return false;
		this.busy = true;
		this.fault = '';
		try {
			const response = await fetch(`/api/seat/${this.room}`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ ...move, v: view.v }),
				signal: AbortSignal.timeout(12_000)
			});
			const reply = (await response.json().catch(() => ({}))) as SeatReply;
			if (reply.v) this.apply(reply.v);
			if (response.status === 409) {
				this.fault = 'the game moved on';
				return false;
			}
			if (!response.ok) {
				this.fault = 'that move didn’t go through';
				return false;
			}
			return true;
		} catch (cause) {
			if (this.alive)
				this.fault = cause instanceof Error ? cause.message : 'connection unavailable';
			return false;
		} finally {
			this.busy = false;
		}
	}

	async join(adult: boolean): Promise<void> {
		await this.send({ k: 'j', a: adult });
	}
	async leave(): Promise<void> {
		await this.send({ k: 'l' });
	}
	async deal(c: TodColor): Promise<void> {
		await this.send({ k: 'd', c });
	}
	async take(o: SeatKind): Promise<void> {
		await this.send({ k: 'k', o });
	}
	async answer(): Promise<void> {
		const x = this.draft.trim();
		if (x && (await this.send({ k: 'a', x }))) this.draft = '';
	}
	async name(m: string): Promise<void> {
		await this.send({ k: 'n', m });
	}
	async pass(): Promise<void> {
		await this.send({ k: 's' });
	}
}
