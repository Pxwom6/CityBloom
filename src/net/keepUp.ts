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
  /** The city goes at this share of that, so the game comes level again. */
  ease: 0.9,
  /** Never slower than this share of the speed chosen. */
  least: 0.2,
  /** Once it is level, this much of the speed comes back each second. */
  back: 0.06,
  /** Reports this far apart are measured (s): closer or wider, the line held them up. */
  apart: [0.5, 2.5],
} as const;

interface Seen {
  tick: number;
  at: number;
  lag: number;
  /** Reports in a row that said it can't keep up. */
  slow: number;
  pace: number;
}

export class KeepUp {
  private seen = new Map<number, Seen>();

  /** A game has come to `tick`; the city may go to `allowed`, at `tps` ticks a second. */
  note(id: number, tick: number, allowed: number, tps: number, now: number): void {
    if (tps <= 0) return void this.seen.delete(id);
    const was = this.seen.get(id);
    const lag = (allowed - tick) / tps;
    const is: Seen = { tick, at: now, lag, slow: 0, pace: was?.pace ?? 1 };
    this.seen.set(id, is);
    if (!was) return;
    const dt = (now - was.at) / 1000;
    if (dt < KEEP_UP.apart[0] || dt > KEEP_UP.apart[1]) return;
    const rate = (tick - was.tick) / dt / tps;
    if (lag <= KEEP_UP.lag) is.pace = Math.min(1, is.pace + KEEP_UP.back * dt);
    else if (rate >= 1) is.pace = 1;
    else if (was.lag > KEEP_UP.lag) {
      is.slow = was.slow + 1;
      // (Once may be the line; twice is the machine.)
      if (is.slow > 1) is.pace = Math.max(KEEP_UP.least, Math.min(1, rate * KEEP_UP.ease));
    }
  }

  /** The share of the speed chosen the city goes at for these games. */
  pace(ids: Iterable<number>): number {
    let p = 1;
    for (const id of ids) p = Math.min(p, this.seen.get(id)?.pace ?? 1);
    return p;
  }

  clear(): void {
    this.seen.clear();
  }
}
