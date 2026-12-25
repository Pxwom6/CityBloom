/**
 * Whose game is behind the city, and by how much (net-smooth, part two). A shared city used to go no faster than
 * its slowest machine: one old phone slowed it for everybody. Now it goes on, and a game that can't keep up is
 * behind on its own, with everything that has been ordered still to come to it, in order: it is never out of
 * step, only late. It makes it up as it can (whenever the city stands or goes slower, or there is less to do),
 * and one that is only falling further behind is sent the city as it stands.
 *
 * Late is told by the clock on the wall, not in the city's time: how long ago the city was let go past where that
 * game is now. Kept in memory only: a room that slept starts again with nobody late.
 */
export const LATE = {
  /** The city's way is noted this often (ms), and this many notes kept. */
  every: 1000,
  notes: 300,
  /** Later than this, a game doesn't keep the time or save the city for the others (ms); back below, it may. */
  clock: 8_000,
  again: 3_000,
  /** Later than this (ms), and not a tenth of it made up in this long, it is sent the city afresh… */
  copy: 60_000,
  stuck: 20_000,
  /** …though never sooner than this after the last time the city was saved (every game stops a moment for it). */
  apart: 120_000,
} as const;

export class Lateness {
  /** When the city was let go to where. */
  private way: { at: number; tick: number }[] = [];
  private late = new Set<number>();
  /** How far off a very late game was when it last gained on the city (ticks), and when that was. */
  private lag = new Map<number, { left: number; at: number }>();

  /** The city may go to `tick`. */
  moved(tick: number, now: number): void {
    const last = this.way[this.way.length - 1];
    if (last && now - last.at < LATE.every) return;
    this.way.push({ at: now, tick });
    if (this.way.length > LATE.notes) this.way.shift();
  }

  /** How long ago the city was let go past `tick` (ms); 0: it is where the city is. */
  by(tick: number, now: number): number {
    const past = this.way.find((w) => w.tick > tick);
    return past ? now - past.at : 0;
  }

  /** A game says it has come to `tick`, of the `allowed`. True when it has begun, or stopped, being late. */
  heard(id: number, tick: number, allowed: number, now: number): boolean {
    const by = this.by(tick, now);
    const was = this.late.has(id);
    const is = by > (was ? LATE.again : LATE.clock);
    if (is) this.late.add(id);
    else this.late.delete(id);
    const left = allowed - tick;
    const lag = this.lag.get(id);
    if (by < LATE.copy) this.lag.delete(id);
    else if (!lag || left < lag.left * 0.9) this.lag.set(id, { left, at: now });
    return is !== was;
  }

  isLate(id: number): boolean {
    return this.late.has(id);
  }

  /** Is it so late, and gaining so little, that only the city afresh will bring it level? */
  isStuck(id: number, now: number): boolean {
    const lag = this.lag.get(id);
    return !!lag && now - lag.at > LATE.stuck;
  }

  /** It was sent the city afresh: what it gains is measured from there (and it is late until it says it isn't). */
  fresh(id: number): void {
    this.lag.delete(id);
  }

  forget(id: number): void {
    this.late.delete(id);
    this.lag.delete(id);
  }
}
