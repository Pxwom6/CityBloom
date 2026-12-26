/** The haunted house's bed (`bed.ts`), and its way on the map: sizes only. */

/** Where somebody's hips are (so far from its middle, and to either side), and how high. */
export const BED = { seat: 1.06, aside: 0.4, hips: 0.86, long: 1.36, wide: 0.8, top: 0.75 } as const;
/** What hangs over its middle: the box's foot, and where a cord ends before each seat (m from the middle; high). */
export const BOX = { y: 2.08, half: 0.19, high: 0.3 } as const;
export const CORD = { out: 0.5, aside: 0.64, y: 1.6 } as const;
/** Where its legs hang from, and how long they are with their slippers. */
export const LEG = { x: 1.18, z: 0.62, y: 0.46 } as const;

/**
 * The way round of the haunted house's bed on the map (docs/plans/theme-park.md, "The haunted house"), whether anybody
 * rides or not: a ring that goes in at the mouth and comes out at the cat flap, about the corner of the house between the
 * two. It leans a little, for the floor is higher at the doors than out on the paving. In the ride's own metres (the house's
 * front at -z), and pure: the model has it from here, and so has whoever draws the bed with friends in it.
 */
export const BED_RING = { x: -3.45, z: -3.35, r: 3.4, up: 0.17, lean: 0.05 } as const;
/** Turns a minute: a walk, a bed's length at a time. */
export const BED_PACE = 4;
/** The cat flap in the side of the house: as wide and as high as the one inside (m). */
export const BED_FLAP = { x: -3.97, z: 0, y: 0.31, wide: 2.3, high: 2.75 } as const;
