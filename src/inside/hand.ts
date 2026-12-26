import { HIGH, type RoomGround } from './ground';
import type { Built } from './recipe';

/**
 * What somebody on foot has within reach of their hands: the same in the game, where it is the word on the button, and
 * in the test that walks to every toy in every room.
 */

type Box = Built['toys'][number]['box'];
/** Where they stand, and the way they look (`Walker`: 0 along +x, a quarter turn along +z). */
export type Feet = Readonly<{ x: number; y: number; z: number; heading: number }>;

/** How near a toy or a person is within reach (m). */
export const REACH = 1.2;
/** What hangs overhead is a stretch: it counts as so much further off (m), so that a lamp comes after what is under it. */
const UP = 0.6;
/** What is right behind them counts as so much further off, and what they stand in as so far (m). */
const BACK = 2;
const IN = 0.3;
/** Of two things in one place the smaller, for the larger is in reach from elsewhere: a square metre is so much (m). */
const BULK = 0.15;
/** How far off its middle is tells more (0 to 1) than how far its edge is: a cup stands behind the edge of its table. */
const MIDDLE = 0.9;
/**
 * What is in hand stays there until something else is nearer by this much (m): somebody who has stopped at an angle
 * between two things keeps the one they had.
 */
export const HOLD = 0.3;

/** How far from a box somebody is, over the floor (m); 0 on it. */
export const beside = ({ min, max }: Box, at: Readonly<{ x: number; z: number }>): number =>
  Math.hypot(Math.max(min[0] - at.x, 0, at.x - max[0]), Math.max(min[2] - at.z, 0, at.z - max[2]));

/** How much further off a spot counts for not being straight ahead (m): nothing before them, `BACK` behind. */
export function aside(at: Feet, x: number, z: number): number {
  const [dx, dz] = [x - at.x, z - at.z];
  const d = Math.hypot(dx, dz);
  if (d < 0.02) return IN;
  return (BACK * (1 - (dx * Math.cos(at.heading) + dz * Math.sin(at.heading)) / d)) / 2;
}

/**
 * The thing that answers and is nearest to hand, going by the way they look; and how near it counts as. Null: nothing
 * is. `had`: the one that was in hand a moment ago.
 */
export function inHand(
  toys: readonly Pick<Built['toys'][number], 'tread' | 'pads' | 'boxes'>[],
  ground: Pick<RoomGround, 'toys'>,
  at: Feet,
  had = -1,
): { toy: number; far: number } | null {
  let toy = -1;
  let far = Infinity;
  toys.forEach((t, i) => {
    // (What is only a spot in the floor goes by itself; the rod behind its mat can be taken as well.)
    if ((t.tread && !t.pads) || !ground.toys[i]?.from) return;
    for (const b of t.boxes) {
      const d = beside(b, at);
      // (Downstairs is out of reach from up there.)
      if (d > REACH || b.max[1] < at.y - 0.4) continue;
      const [x, z] = [(b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2];
      const bulk = Math.min(6, (b.max[0] - b.min[0]) * (b.max[2] - b.min[2])) * BULK;
      const up = b.min[1] > at.y + HIGH ? UP : 0;
      const off = d + (Math.hypot(x - at.x, z - at.z) - d) * MIDDLE;
      const cost = off + aside(at, x, z) + bulk + up - (i === had ? HOLD : 0);
      if (cost < far) [toy, far] = [i, cost];
    }
  });
  return toy < 0 ? null : { toy, far };
}

/** Where a thing that goes when it is stepped on has to be stepped on. */
export const soles = (t: Pick<Built['toys'][number], 'pads' | 'boxes'>): readonly Box[] => t.pads ?? t.boxes;

/** Whether somebody's feet are on (or in) a thing in the floor. */
export const underfoot = (b: Box, at: Readonly<{ x: number; y: number; z: number }>): boolean =>
  beside(b, at) < 0.02 && at.y > b.min[1] - 0.15 && at.y < b.max[1] + 0.4;

/** The things in the floor somebody has just stepped on: `on` is what they stood on before, and does now. */
export function steppedOn(
  toys: readonly Pick<Built['toys'][number], 'tread' | 'pads' | 'boxes'>[],
  on: Set<number>,
  at: Readonly<{ x: number; y: number; z: number }>,
): number[] {
  const out: number[] = [];
  toys.forEach((t, i) => {
    if (!t.tread) return;
    const here = soles(t).some((b) => underfoot(b, at));
    if (here && !on.has(i)) out.push(i);
    if (here) on.add(i);
    else on.delete(i);
  });
  return out;
}

/** So far may they shift (m) and turn (radians), and still have in hand what they have just used. */
const SHIFT = 0.3;
const TURN = 0.6;

/** What was used last, from where: it stays in hand until they step away or turn to something else. */
export class Used {
  private last: (Feet & { toy: number }) | null = null;

  use(toy: number, { x, y, z, heading }: Feet): void {
    this.last = { toy, x, y, z, heading };
  }
  forget(): void {
    this.last = null;
  }
  /** Which it is, as long as they are still at it; −1 from then on. */
  at(now: Feet): number {
    const was = this.last;
    if (!was) return -1;
    const turn = Math.abs(((((now.heading - was.heading) % TAU) + TAU + Math.PI) % TAU) - Math.PI);
    if (Math.hypot(now.x - was.x, now.z - was.z) <= SHIFT && Math.abs(now.y - was.y) < 1 && turn <= TURN)
      return was.toy;
    this.last = null;
    return -1;
  }
}
const TAU = Math.PI * 2;
