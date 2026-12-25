/**
 * How fast a shared city runs on one machine between the room's words (net-smooth). The room says how
 * far the city may go; this says how many of those ticks to run now. Time moves evenly, a machine that
 * fell behind comes level again within a second or two, and what a player did is never kept waiting: the
 * city goes straight to the tick it was ordered at. Pure: whoever runs the city (the worker, a test
 * player) brings the time that has gone by.
 */
export const PACE = {
  /** Behind by no more than this is the room's own rhythm (it says how far twice a second) and a late word (s). */
  slack: 0.75,
  /** Anything over that is made up for at this share of it a second. */
  gain: 3,
  /** Further behind than this (s): straight there. */
  far: 2,
} as const;

export class SharedPace {
  /** Ticks owed by the time gone by and not yet run. */
  private due = 0;

  /**
   * How many ticks to run this turn, of the `behind` the room allows. `ordered`: how many of them it takes
   * to reach the last thing a player did (0: nothing is waiting).
   */
  turn(elapsedMs: number, tps: number, behind: number, ordered = 0): number {
    const s = elapsedMs / 1000;
    // Paused (the room stopped where it is) or far behind: straight there.
    if (tps === 0 || behind > tps * PACE.far) {
      this.due = 0;
      return behind;
    }
    const over = Math.max(0, behind - tps * PACE.slack);
    this.due += s * (tps + over * PACE.gain);
    return Math.min(behind, Math.max(Math.floor(this.due), ordered));
  }

  /** `ran` ticks were run (fewer than asked when the time for them was up), and `behind` are left. */
  ran(ran: number, behind: number): void {
    this.due = Math.max(0, this.due - ran);
    // Time not run because the room hasn't allowed it yet isn't banked (or the city would race after).
    if (behind === 0) this.due = Math.min(this.due, 1);
  }
}
