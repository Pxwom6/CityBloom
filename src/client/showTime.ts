/**
 * The city's time as a page shows it in a shared city (net-smooth): cars, light and clocks move by this.
 * The city itself comes on in uneven steps (it hurries to what a player did, waits for a word that is late,
 * goes slower for a slow phone), and the time on show follows it evenly: a little quicker while it is
 * behind, a little slower while it is ahead, and it comes to rest gently when the city stands.
 */
const SHOW = {
  /** Behind or ahead by this much (s), it goes twice as fast, or not at all. */
  reach: 0.75,
  /** Never quicker than this many times the city's speed. */
  most: 2.5,
} as const;

/** The time on show `dt` seconds on, with the city at `tick` and its speed `tps` ticks a second. */
export function showTime(shown: number, tick: number, dt: number, tps: number): number {
  const off = (tick - shown) / (tps * SHOW.reach);
  return shown + dt * tps * Math.min(SHOW.most, Math.max(0, 1 + off));
}
