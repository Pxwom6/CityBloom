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
/** The last time there is (a date's own bound, ms): a room may be a friend's page, and say anything. */
const LAST = 8.64e15;

export class RoomClock {
  /** The room's time less this page's, as the quickest word had it: in this half minute, and in the one before. */
  private best: [now: number, before: number] = [-Infinity, -Infinity];
  private since = -Infinity;
  /** The line has dropped since: the next word may be from a room that has begun again, its clock with it. */
  private anew = false;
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
    if (typeof room !== 'number' || !(room >= 0 && room <= LAST)) return;
    if (this.anew) this.best = [-Infinity, -Infinity];
    this.anew = false;
    this.heard++;
    if (at - this.since > WINDOW) {
      this.best = [-Infinity, this.best[0]];
      this.since = at;
    }
    this.best[0] = Math.max(this.best[0], room - this.wall(at));
  }

  /** The line dropped. What was known holds until the room is heard again, and counts for nothing after that. */
  dropped(): void {
    this.anew = true;
  }

  /** There and back took so long (ms). */
  trip(ms: number): void {
    this.trips = [...this.trips.slice(-5), ms];
  }

  /** How long a word from here is on its way, as far as anybody has measured (ms). */
  get way(): number {
    return this.trips.length ? Math.min(...this.trips) / 2 : 0;
  }

  /** How far this page's time is out (ms). */
  private get out(): number {
    const best = Math.max(...this.best);
    return best === -Infinity ? 0 : best + this.way;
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
