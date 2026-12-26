import { FRIGHT, HAUNT } from './bedway';
import { H, movesBy, RATE, Replay, type Move, type Rider, type Step } from './replay';

/**
 * What friends do to each other in the haunted house (docs/plans/theme-park.md, "The haunted house"): over every bed hangs
 * a box with a cord for each of its four, and whoever pulls theirs has a ghost drop out right in front of somebody else.
 * There is one ghost to go round: it takes a while to be wound up again, and then it is the turn of whoever has pulled
 * least. Pure, and the same on every page: see `replay.ts`.
 */

/** Four to a bed; so many beds, one behind the other. */
export const TO_A_BED = 4;
export const BEDS = 2;
export const SEATS = TO_A_BED * BEDS;
export const bedOf = (seat: number): number => (seat >> 2) % BEDS;
/** Whoever sits opposite, face to face; the one beside. */
export const opposite = (seat: number): number => seat ^ 1;

/** From when to when the cords do anything (s). */
export const PLAY = { from: 6.6, to: FRIGHT.from - 1.6 } as const;
/** Seconds from the pull until the ghost is there, for how long it hangs before them, and until the box is wound up again. */
export const BOO = { falls: 0.35, stays: 1.5, goes: 0.45, again: 3.4 } as const;
export const GONE = BOO.falls + BOO.stays + BOO.goes;
/** They all look different: a bobble hat, a moustache, one that wants a kiss, one with a party blower. */
export const KINDS = ['hat', 'moustache', 'kiss', 'party'] as const;
export type Kind = (typeof KINDS)[number];

/** A ghost that was let loose. */
export interface Boo {
  tick: number;
  by: number;
  at: number;
  kind: Kind;
}

interface State {
  n: number;
  /** From which step on the box is wound up. */
  ready: number;
  /** How often everybody pulled, and how often they were pulled at. */
  gave: number[];
  got: number[];
  /** The last time each of them had a ghost before them (step). */
  when: number[];
  /** Hands on a cord, that has had no ghost for it yet. */
  on: boolean[];
  last: Boo | null;
  count: number;
}
const none = () => Array.from({ length: SEATS }, () => 0);
const start = (): State => ({
  ...{ n: 0, ready: 0, gave: none(), got: none(), when: none(), last: null, count: 0 },
  on: Array.from({ length: SEATS }, () => false),
});
const copy = (s: State): State => ({
  ...s,
  ...{ gave: [...s.gave], got: [...s.got], when: [...s.when], on: [...s.on] },
});

/** When a guest pulls: only where there is a single player, who would otherwise never be the one it happens to. */
const PULLS = [NaN, 13.2, 21.4, 30.6];
/** They hold on for so long (s): until the box is wound up again, if somebody was quicker. */
const PATIENT = BOO.again + 0.2;
export const guestPulls = (seat: number): readonly Move[] => GUEST[seat % TO_A_BED]!;
const GUEST = PULLS.map((at) => movesBy((t) => t > at && t < at + PATIENT, HAUNT.seconds));

export class Ghosts {
  readonly sums = new Replay<State>(SEATS, { start, copy, step: (...a) => this.step(...a) });
  /** Those that have been told already, by when they were let loose. */
  private told = 0;

  again(): void {
    this.sums.again();
    this.told = 0;
  }

  /** To `t` seconds into the round. `boo`: one was let loose just now. */
  to(t: number, riders: ReadonlyMap<number, Rider>, boo: (b: Boo) => void = () => {}): void {
    this.sums.to(t, riders);
    const { last, count } = this.sums.now;
    if (last && count > this.told) boo(last);
    // (Reckoned again it may not have happened after all, and then a moment later: it isn't told twice.)
    this.told = Math.max(this.told, count);
  }

  /** The one that is out, and for how long it has been (s); null: it is in its box. */
  out(t: number): { boo: Boo; ago: number } | null {
    const { last } = this.sums.now;
    const ago = last ? t - last.tick * H : Infinity;
    return last && ago < GONE ? { boo: last, ago } : null;
  }
  /** How far the box is wound up (0 to 1). */
  wound(t: number): number {
    const { ready, count } = this.sums.now;
    return count ? Math.min(1, Math.max(0, 1 - (ready * H - t) / BOO.again)) : 1;
  }
  gave(seat: number): number {
    return this.sums.now.gave[seat]!;
  }
  got(seat: number): number {
    return this.sums.now.got[seat]!;
  }
  /** They have hold of a cord, and wait for it to do something. */
  waits(seat: number): boolean {
    return this.sums.now.on[seat]!;
  }

  private step(...[s, on, did]: Parameters<Step<State>>): void {
    const { n } = s;
    const players: number[] = [];
    const all: number[] = [];
    for (let seat = 0; seat < SEATS; seat++) {
      const stay = on(seat);
      if (stay) (stay.player ? players : all).push(seat);
      else s.on[seat] = false;
      for (const m of stay?.moves ?? []) if (m.tick === n) s.on[seat] = m.out;
    }
    const t = n * H;
    if (n < s.ready || t < PLAY.from || t > PLAY.to) return;
    // Whoever has pulled least; or the one nearest the front.
    const may = players.length > 1 ? players : [...players, ...all];
    const by = least(may.filter((q) => s.on[q]), (q) => s.gave[q]!); // prettier-ignore
    if (by === null) return;
    // It is for a player, if there is another: whoever had the fewest of them, and then the longest ago.
    const others = players.filter((q) => q !== by);
    const at = least(others.length ? others : all.filter((q) => q !== by && bedOf(q) === bedOf(by)), (q) => s.got[q]! * 1e6 + s.when[q]! + (q === opposite(by) ? 0 : 0.5)); // prettier-ignore
    if (at === null) return;
    s.on[by] = false;
    s.gave[by]!++;
    s.got[at]!++;
    s.when[at] = n;
    s.last = { tick: n, by, at, kind: KINDS[s.count % KINDS.length]! };
    s.count++;
    s.ready = n + BOO.again * RATE;
    did(by, 'boo');
  }
}

/** The first of those for whom it is least. */
function least(all: readonly number[], of: (seat: number) => number): number | null {
  let best: number | null = null;
  for (const q of all) if (best === null || of(q) < of(best)) best = q;
  return best;
}
