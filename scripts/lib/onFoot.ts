import { beside, inHand, REACH, soles, underfoot } from '../../src/inside/hand';
import type { RoomGround } from '../../src/inside/ground';
import type { Built } from '../../src/inside/recipe';

/**
 * Somebody without a finger to point with walks to every thing in a room, looks at it, and takes the button for it: the
 * names of those they never get, because it is out of reach of the floor or something else is always nearer. (Of a
 * row of one name, one will do. What is in the floor has to be stepped on.)
 */
export function neverInHand(
  built: Pick<Built, 'toys'>,
  ground: Pick<RoomGround, 'toys' | 'spots'>,
): string[] {
  const { toys } = built;
  const left = new Set(toys.map((t) => t.name));
  for (const [x, z, y] of ground.spots ?? []) {
    if (!left.size) break;
    for (const t of toys) {
      if (!left.has(t.name)) continue;
      if (t.tread) {
        if (soles(t).some((b) => underfoot(b, { x, y, z }))) left.delete(t.name);
        continue;
      }
      for (const b of t.boxes) {
        if (beside(b, { x, z }) > REACH) continue;
        // (At its middle, and at the nearest of it.)
        const near = [Math.min(Math.max(x, b.min[0]), b.max[0]), Math.min(Math.max(z, b.min[2]), b.max[2])];
        for (const [a, c] of [[(b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2], near] as const) {
          const hand = inHand(toys, ground, { x, y, z, heading: Math.atan2(c! - z, a! - x) });
          if (hand) left.delete(toys[hand.toy]!.name);
        }
      }
    }
  }
  return [...left];
}
