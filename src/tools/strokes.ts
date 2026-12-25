import type { Vec2 } from '../sim/geom';

/**
 * Where this visit's strokes start: anywhere at all. Counted from 0 on every visit, the first stroke after a weekly
 * challenge was opened again bore the number of the very first, and whoever replayed the run (one city from
 * beginning to end) had one Undo take back both.
 */
let last = Math.floor(Math.random() * 2 ** 30);

/**
 * A number for a brush stroke, new for every stroke of every tool: the sim makes one undo step of the edits that
 * share one, so two brushes counting for themselves had one Undo take back a beach and the zoning before it.
 * (Kept here, not told apart in the sim: a weekly challenge's recorded undos must go on meaning what they did.)
 */
export const nextStroke = (): number => ++last;

/** The most points a stroke may have as a command (`commandCheck.ts`): a room refuses a longer one. */
export const STROKE_MOST = 64;

/** A stroke short enough to send: every other point goes when it is full, and the brush covers what is between. */
export function thinned(path: Vec2[]): Vec2[] {
  if (path.length <= STROKE_MOST) return path;
  return path.filter((_, i) => i % 2 === 0 || i === path.length - 1);
}
