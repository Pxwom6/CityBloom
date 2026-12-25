/**
 * What time it is where the friends meet (docs/plans/mates-inside.md, "In time"): the clock of the room they are all in
 * touch with, as near as a page can tell. Every phone keeps its own time and most are right to a few hundredths of a
 * second, so that is what a page goes by until it has heard better; one whose clock was set by hand is put right by the
 * room, which says the time with what it passes on.
 *
 * A word takes a while to come, and some a good while longer: the quickest of them is nearest the truth, and half the way
 * there and back is what it took.
 */

/** The quickest word of this half minute and of the one before is gone by (ms): clocks drift. */
const WINDOW = 30_000;
/** Further out than this (ms), it is put right at once; otherwise it goes a little quicker or slower: so much a second. */
const JUMP = 120;
const SLEW = 40;

export class RoomClock {
  /** The room's time less this page's, as the quickest word had it: in this half minute, and in the one before. */
  private best: [now: number, before: number] = [-Infinity, -Infinity];
  private since = -Infinity;
  private trips: number[] = [];
  /** What is added to this page's time now, and when that was last looked at. */
  private on = 0;
  private looked = -Infinity;

  /** How often the room has said what time it is. */
  heard = 0;

  /** `wall`: this device's own time (ms), at `performance.now()` = `at`. */
  constructor(private readonly wall = (at: number) => Date.now() - performance.now() + at) {}

  /** The room said it was `room` (its own ms), and that was heard at `at` (page clock). */
  hear(room: unknown, at: number): void {
    if (typeof room !== 'number' || !Number.isFinite(room)) return;
    this.heard++;
    if (at - this.since > WINDOW) {
      this.best = [-Infinity, this.best[0]];
      this.since = at;
    }
    this.best[0] = Math.max(this.best[0], room - this.wall(at));
  }

  /** There and back took so long (ms). */
  trip(ms: number): void {
    this.trips = [...this.trips.slice(-5), ms];
  }

  /** How far this page's time is out (ms). */
  private get out(): number {
    const best = Math.max(...this.best);
    return best === -Infinity ? 0 : best + (this.trips.length ? Math.min(...this.trips) / 2 : 0);
  }

  /** The room's time at `at` (page clock, ms). It never jumps by a little: it goes there. */
  now(at = performance.now()): number {
    const off = this.out - this.on;
    const most = (Math.max(0, at - this.looked) / 1000) * SLEW;
    this.on += Math.abs(off) > JUMP ? off : Math.max(-most, Math.min(most, off));
    this.looked = Math.max(this.looked, at);
    return this.wall(at) + this.on;
  }
}
