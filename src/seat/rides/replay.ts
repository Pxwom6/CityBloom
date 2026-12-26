import type { Aboard } from '../ridden';
import { BEAT, beatOf, type Turn } from '../turns';

/**
 * A ride on which what everybody does with their hands decides something (docs/plans/theme-park.md, "The same on every
 * page"). It is reckoned in steps of a sixtieth of a second by the ride's own time, whatever a page's frames are, from when
 * everybody's hands went out and back (`turns.ts`): so it comes to the same on all of them. Whatever is heard later than it
 * happened is put where it belongs, and all since then is reckoned again.
 */

/** Steps in a second of the ride, how long one is (s), and how many there are to a beat. */
export const RATE = 60;
export const H = 1 / RATE;
export const PER_BEAT = (BEAT / 1000) * RATE;

/** Hands out, or back: from which step on that counts, and when it was said (s into the round). */
export interface Move {
  tick: number;
  said: number;
  out: boolean;
}
/** Nobody else has to hear of it: it counts from now on. */
export const move = (t: number, out: boolean): Move => ({ tick: Math.floor(t * RATE) + 1, said: Infinity, out }); // prettier-ignore
/** As it is told to friends. */
export function moveOf(turn: Turn, left: number): Move {
  return { tick: beatOf(turn.at, left) * PER_BEAT, said: (turn.at - left) / 1000, out: turn.out };
}
/** What a guest does, who goes by the time alone, for a round of so many seconds. */
export function movesBy(is: (t: number) => boolean, seconds: number): readonly Move[] {
  const out: Move[] = [];
  let was = false;
  for (let n = 1; n <= seconds * RATE; n++) {
    const now = is(n * H);
    if (now !== was) out.push({ tick: n, said: Infinity, out: now });
    was = now;
  }
  return out;
}

/** Somebody in a seat: a player, or a guest. */
export interface Rider {
  player: boolean;
  /** Since which step; undefined: from the start, or from now on. */
  since?: number | undefined;
  moves: readonly Move[];
  /** What the guest did who sat there until then, if there was one. */
  before?: readonly Move[] | undefined;
}
export interface Stay extends Rider {
  from: number;
  till: number;
}
/** Something that happened: at which step, in whose seat. */
export interface Did {
  tick: number;
  seat: number;
  what: string;
}

/** A step on (`s.n` is its number already). `on`: who has a seat then; `did`: something happened. */
export type Step<S> = (
  s: S,
  on: (seat: number) => Stay | null,
  did: (seat: number, what: string) => void,
) => void;

export class Replay<S extends { n: number }> {
  /** How it stands after the last step. */
  now: S;
  /** Everything that happened (it is the same on every page), and how many steps were reckoned again. */
  readonly done: Did[] = [];
  redone = 0;
  private stays: Stay[][] = [];
  /** How it stood at every beat, to go back to. */
  private marks: S[] = [];

  constructor(
    private readonly seats: number,
    private readonly by: {
      start: () => S;
      copy: (s: S) => S;
      step: Step<S>;
      /** What happened may turn on when somebody said that their hands are back: so much sooner (s). */
      decides?: number;
    },
  ) {
    this.now = by.start();
    this.again();
  }

  /** Another round. */
  again(): void {
    this.stays = Array.from({ length: this.seats }, () => []);
    this.now = this.by.start();
    this.done.length = 0;
    this.marks = [this.by.copy(this.now)];
  }

  /** To `t` seconds into the round, with these on it by their seats. */
  to(t: number, riders: ReadonlyMap<number, Rider>): void {
    const from = this.changed(riders);
    if (from <= this.now.n) this.back(from);
    const till = Math.floor(Math.max(0, t) * RATE + 1e-6);
    const { step, copy } = this.by;
    while (this.now.n < till) {
      const n = ++this.now.n;
      const on = (seat: number) => this.stays[seat]!.findLast((o) => o.from <= n && n < o.till) ?? null;
      step(this.now, on, (seat, what) => this.done.push({ tick: n, seat, what }));
      if (n % PER_BEAT === 0) this.marks.push(copy(this.now));
    }
  }

  /** From which step on it is something else than was thought. */
  private changed(riders: ReadonlyMap<number, Rider>): number {
    let from = Infinity;
    const next = this.now.n + 1;
    this.stays.forEach((stays, seat) => {
      const r = riders.get(seat);
      const last = stays.at(-1);
      if (last && last.till === Infinity && last.player === r?.player) {
        const { tick, said } = differ(last.moves, r.moves);
        from = Math.min(from, tick);
        for (const o of this.done)
          if (o.seat === seat && o.tick * H > said - (this.by.decides ?? -Infinity)) from = Math.min(from, o.tick); // prettier-ignore
        last.moves = r.moves;
        return;
      }
      const since = Math.max(last ? last.from + 1 : 0, r?.since ?? (this.now.n && last ? next : 0));
      if (last && last.till > since) {
        last.till = r ? since : next;
        from = Math.min(from, last.till);
      }
      if (!r) return;
      if (!last && r.before && since > 0)
        stays.push({ player: false, moves: r.before, from: 0, till: since });
      stays.push({ ...r, from: since, till: Infinity });
      from = Math.min(from, since);
    });
    return from;
  }

  /** Back to before that step. */
  private back(step: number): void {
    const { marks, done } = this;
    while (marks.length > 1 && marks.at(-1)!.n >= step) marks.pop();
    this.redone += this.now.n - marks.at(-1)!.n;
    this.now = this.by.copy(marks.at(-1)!);
    while (done.length && done.at(-1)!.tick > this.now.n) done.pop();
  }
}

/** The first step at which one list of moves is another than the other, and when the first of those was said (s). */
function differ(a: readonly Move[], b: readonly Move[]): { tick: number; said: number } {
  const n = a === b ? 0 : Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const [p, q] = [a[i], b[i]];
    const back = p && q && !p.out && !q.out && p.tick === q.tick;
    if (p && q && p.out === q.out && p.tick === q.tick && !(back && Math.abs(p.said - q.said) > 1e-3)) continue; // prettier-ignore
    const both = [p, q].flatMap((m) => m ?? []);
    return {
      tick: back ? Infinity : Math.min(...both.map((m) => m.tick)),
      said: Math.min(...both.map((m) => (m.out ? Infinity : m.said))),
    };
  }
  return { tick: Infinity, said: Infinity };
}

/** Who has their hands out, for a page that only knows whether, and not when: as it sees it. */
export class Watched {
  private readonly past = new Map<number, Move[]>();
  private readonly told = new Map<number, readonly Move[]>();

  /** `turns`: when, if a friend's page said so (`turns.ts`), by the friends' clock like `left`, when the ride set out. */
  moves(
    seat: number,
    out: boolean,
    t: number,
    turns: readonly Turn[] | undefined,
    left: number,
  ): readonly Move[] {
    // prettier-ignore
    let past = this.past.get(seat);
    if (!past) this.past.set(seat, (past = []));
    if (turns) {
      const told = turns.filter((o) => o.at >= left).map((o) => moveOf(o, left));
      this.told.set(seat, told);
      return past.length ? [...past, ...told] : told;
    }
    // (Nobody is there to tell any more.)
    past.push(...(this.told.get(seat) ?? []));
    this.told.delete(seat);
    if ((past.at(-1)?.out ?? false) !== out) past.push(move(t, out));
    return [...past];
  }
  again(): void {
    this.past.clear();
    this.told.clear();
  }

  /** The players on a ride with so many seats; `out`: this page's own player has their hands out. */
  riders({ all, t, mine = -1, left = 0, told }: Aboard, seats: number, out: boolean): Map<number, Rider> {
    const on = new Map<number, Rider>();
    for (const o of mine < 0 ? all : [...all, { seat: mine, hands: out, ...told }]) {
      const seat = o.seat % seats;
      const moves = this.moves(seat, o.hands, t, o.turns, left);
      const since =
        o.since === undefined ? undefined : Math.max(0, moveOf({ at: o.since, out: false }, left).tick);
      on.set(seat, { player: true, since, moves });
    }
    return on;
  }
}
