/**
 * Can everybody's machine keep up with a shared city? (net-smooth) The player keeping time watches how far
 * each game has come and slows the city, gently, to what the slowest of them manages. The city used to run
 * on until that game was seconds behind and then stop and start with it, and whatever its player did was
 * ordered seconds into their future.
 *
 * A machine that is merely behind (a phone put away, a line that stopped for a moment) makes up for it
 * faster than the city runs, and nobody is held up for it.
 */
export const KEEP_UP = {
  /** Further behind than this (s), a game is running flat out: how fast it goes is how fast it can. */
  lag: 1.5,
  /** The same for a game already known to be slow, so it is kept close behind the others. */
  known: 0.8,
  /** The city goes at this share of what it can, so the game comes level again. */
  ease: 0.85,
  /** Never slower than this share of the speed chosen. */
  least: 0.2,
  /** Once it is level the speed comes back, this much a second: up to what it managed, and past that. */
  back: 0.15,
  past: 0.02,
  /** Reports this far apart are measured (s): closer or wider, the line held them up. */
  apart: [0.5, 2.5],
} as const;

interface Seen {
  tick: number;
  at: number;
  tps: number;
  lag: number;
  /** Reports in a row that said it can't keep up. */
  slow: number;
  /** The share of the speed chosen it was last seen to manage, running flat out (1: any). */
  can: number;
  pace: number;
}

export class KeepUp {
  private seen = new Map<number, Seen>();

  /** A game has come to `tick`; the city may go to `allowed`, at `tps` ticks a second. */
  note(id: number, tick: number, allowed: number, tps: number, now: number): void {
    // (Paused: nothing to measure, and what was learned still stands.)
    const was = this.seen.get(id);
    if (tps <= 0) {
      if (was) was.at = -Infinity;
      return;
    }
    const lag = (allowed - tick) / tps;
    // Another speed asks another share of the same machine.
    const same = was?.tps === tps;
    const scale = was && !same ? was.tps / tps : 1;
    const can = was && was.can < 1 ? Math.min(1, was.can * scale) : 1;
    const is: Seen = { tick, at: now, tps, lag, slow: 0, can, pace: same ? was.pace : can };
    this.seen.set(id, is);
    if (!was || !same) return;
    const dt = (now - was.at) / 1000;
    if (dt < KEEP_UP.apart[0] || dt > KEEP_UP.apart[1]) return;
    const rate = (tick - was.tick) / dt / tps;
    const far = is.can < 1 ? KEEP_UP.known : KEEP_UP.lag;
    if (lag <= far) {
      is.pace = Math.min(1, is.pace + dt * (is.pace < is.can * 0.97 ? KEEP_UP.back : KEEP_UP.past));
      if (is.pace === 1) is.can = 1;
    } else if (rate >= 1) is.pace = is.can = 1;
    else if (was.lag > far) {
      is.slow = was.slow + 1;
      // (Once may be the line; twice is the machine.)
      if (is.slow > 1) {
        is.can = Math.max(KEEP_UP.least, rate);
        is.pace = Math.max(KEEP_UP.least, rate * KEEP_UP.ease);
      }
    }
  }

  /** The share of the speed chosen the city goes at for these games. */
  pace(ids: Iterable<number>): number {
    let p = 1;
    for (const id of ids) p = Math.min(p, this.seen.get(id)?.pace ?? 1);
    return p;
  }
}
