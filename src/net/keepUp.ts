/**
 * How fast can the machines of a shared city go? (net-smooth) Each page says how far it has come and how much it
 * has been allowed and not run yet. The player keeping time lets the city go as fast as the best of them manages:
 * where none can keep up it slows, gently (it used to run on until they were all seconds behind, and then stop
 * and start with them); while one can, the others are late on their own, and nobody is slowed for them (the room
 * brings them level again: `relay/late.ts`).
 *
 * A game that is merely behind (a phone put away, a line that stopped for a moment) makes up for it faster
 * than the city runs, and nobody is held up for it; nor for a long line, on which a game has little left to
 * run however late it hears.
 */
export const KEEP_UP = {
  /** With more than this left to run (s), a game runs flat out: how fast it goes is how fast it can. */
  full: 1,
  /** Once slowed for, it is kept to this. */
  level: 0.5,
  /** What it is behind by is made up for in about this long (s). */
  within: 4,
  /** Never slower than this share of the speed chosen. */
  least: 0.2,
  /** Once it is level the speed comes back from what it managed, this much a second. */
  back: 0.015,
  /** Reports this far apart are measured (s): closer or wider, the line held them up. */
  apart: [0.5, 2.5],
  /** A page that doesn't say what it has left to run (an older one): its line takes about this much (s). */
  line: 1,
} as const;

interface Seen {
  tick: number;
  at: number;
  tps: number;
  /** What it has left to run (s). */
  left: number;
  /** Reports in a row that said it can't keep up. */
  slow: number;
  /** Being let come level after it was found slow. */
  easing: boolean;
  pace: number;
}

export class KeepUp {
  private seen = new Map<number, Seen>();

  /** A game has come to `tick` with `back` ticks left to run; the city may go to `allowed`, at `tps` a second. */
  note(id: number, tick: number, back: number | null, allowed: number, tps: number, now: number): void {
    const was = this.seen.get(id);
    // Paused: nothing to measure, and what was learned still stands.
    if (tps <= 0) {
      if (was) was.at = -Infinity;
      return;
    }
    const left = back === null ? Math.max(0, (allowed - tick) / tps - KEEP_UP.line) : back / tps;
    // Another speed asks another share of the same machine.
    const pace = !was || was.pace === 1 ? 1 : Math.min(1, (was.pace * was.tps) / tps);
    const is: Seen = { tick, at: now, tps, left, slow: 0, easing: was?.easing ?? false, pace };
    this.seen.set(id, is);
    if (!was || was.tps !== tps) return;
    const dt = (now - was.at) / 1000;
    if (dt < KEEP_UP.apart[0] || dt > KEEP_UP.apart[1]) return;
    const rate = (tick - was.tick) / dt / tps;
    if (left > KEEP_UP.full && was.left > KEEP_UP.full) {
      if (rate >= 1) {
        // Hurrying after a stop: it can, and will be level in a moment.
        is.pace = 1;
        is.easing = false;
        return;
      }
      is.slow = was.slow + 1;
      // (Once may be the line; twice is the machine.)
      if (is.slow > 1) is.easing = true;
    }
    if (is.easing && left > KEEP_UP.level) {
      const can = Math.max(rate, is.pace < 1 ? is.pace * 0.9 : 0);
      is.pace = Math.min(1, Math.max(KEEP_UP.least, can - (left - KEEP_UP.level) / KEEP_UP.within));
      return;
    }
    if (is.easing) {
      // Level: at what it was last seen to manage, near enough.
      is.easing = false;
      is.pace = Math.min(1, Math.max(is.pace, rate));
    } else is.pace = Math.min(1, is.pace + dt * KEEP_UP.back);
  }

  /** The share of the speed chosen the city goes at with these games in it: what the best of them manages. */
  pace(ids: Iterable<number>): number {
    let p = 0;
    for (const id of ids) p = Math.max(p, this.seen.get(id)?.pace ?? 1);
    return p || 1;
  }

  /** How much a game had left to run when last heard of (s). */
  left(id: number): number {
    return this.seen.get(id)?.left ?? 0;
  }
}
