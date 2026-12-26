import { JOINTS } from '../look/body';
import type { Person } from '../look/person';
import type { Track } from '../sim/park/track';
import { turnedBy } from './eyes';
import { sitIn } from './sit';

/**
 * How whoever is beside a player sits, as that player sees them: a little ahead (m), or they'd be out of sight, and less
 * so in a hat wider than a straw one (`brim`: m from the middle), or it would be all there is to see. In a bend to their
 * side the player looks round at them, and over the top of a hill down into the car: then they lean back, and keep to the
 * edge of the picture (`edge`: radians from the middle of it, over the `gap` between the two, m; `down`: m for a radian).
 */
const NEXT = { ahead: 0.38, brim: 0.44, less: 1.6, edge: 0.99, gap: 0.77, back: 0.12, down: 0.8 };

/** Whoever has the other half of the seat, out of the corner of the player's eye. */
export function asSeen(p: Person, track: Track, s: number, to: Parameters<typeof sitIn>[3]): void {
  const { round, down } = turnedBy(track, s, to.row);
  const side = Math.sign(to.across);
  const off = Math.min(2.2, Math.max(0.6, NEXT.edge + round * side));
  const lean = NEXT.gap / Math.tan(off) - NEXT.back - NEXT.down * Math.max(0, down);
  // (In a bend the other way they lean into it, not to be lost altogether.)
  const most = NEXT.ahead + Math.min(0.1, Math.max(0, -round * side) * 0.5);
  const ahead = Math.min(most, lean) - NEXT.less * Math.max(0, brimOf(p) - NEXT.brim);
  sitIn(p, track, s, { ...to, ahead, near: -side });
}
/**
 * How much of a hat they have on (m from the middle): as far as it reaches to the front and side at once, as a brim does.
 * Horns only stick out to the side, and count for a bit less.
 */
export function brimOf(p: Person): number {
  let wide = BRIMS.get(p);
  if (wide !== undefined) return wide;
  const { position: at, skinIndex: joint } = p.mesh.geometry.attributes;
  const head = JOINTS.indexOf('head');
  wide = 0;
  for (let i = 0; i < at!.count; i++) {
    if (joint!.getX(i) !== head) continue;
    const side = Math.abs(at!.getZ(i));
    wide = Math.max(wide, (at!.getX(i) + side) * Math.SQRT1_2, side * 0.87);
  }
  BRIMS.set(p, wide);
  return wide;
}
const BRIMS = new WeakMap<Person, number>();
