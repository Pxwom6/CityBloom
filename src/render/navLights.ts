/**
 * The lamps of whatever flies and sails: where each is on its model, its colour, and what it is for. Red to the left
 * and green to the right, as at sea and in the air, so one sees which way a thing goes in the dark. Drawn with every
 * other vehicle's in one go (`VehicleLights.shine`).
 *
 * Places are the model's own metres: x ahead, y up, z to its right (the forces' units, whose front is −z, have
 * theirs worked out from their shape: `unitLamps`).
 */
import type { BakedUnit } from '../models/baked';

export type Rgb = readonly [number, number, number];

/** What a lamp is for: it shows the way and the sides, it winks, it lights what is ahead, or the deck. */
export type LampFor = 'nav' | 'wink' | 'ahead' | 'deck';

export interface Lamp {
  at: readonly [number, number, number];
  c: Rgb;
  /** Times as big as a car's. */
  size: number;
  for: LampFor;
  /** Over water: how wide the streak under it is to either side (m), if it has one. */
  wet?: number;
}

/** How bright each sort of lamp is just now, 0 to 1; one that isn't named is out. */
export type Lit = Partial<Record<LampFor, number>>;

const RED: Rgb = [1, 0.1, 0.07];
const GREEN: Rgb = [0.08, 1, 0.32];
const WHITE: Rgb = [1, 0.97, 0.9];
const BEAM: Rgb = [1, 0.95, 0.8];
export const WARM: Rgb = [1, 0.74, 0.38];

const lamp = (
  use: LampFor,
  c: Rgb,
  size: number,
  at: readonly [number, number, number],
  wet?: number,
): Lamp => ({ at, c, size, for: use, wet });

/** A pair, red to the left and green to the right. */
const sides = (x: number, y: number, z: number, size: number, wet?: number): Lamp[] => [
  lamp('nav', RED, size, [x, y, -z], wet),
  lamp('nav', GREEN, size, [x, y, z], wet),
];

/** The airliner (`plane` in assets/specialModels.ts, 30 m long). */
export const PLANE_LAMPS: readonly Lamp[] = [
  ...sides(0.6, 1.5, 13.8, 2.2),
  lamp('nav', WHITE, 1.4, [-15.5, 3.4, 0]),
  lamp('wink', WHITE, 3.4, [-13.6, 9.6, 0]),
  lamp('wink', WHITE, 2.6, [0.4, 1.9, -13.9]),
  lamp('wink', WHITE, 2.6, [0.4, 1.9, 13.9]),
  lamp('ahead', BEAM, 3.6, [4.4, 1, -4]),
  lamp('ahead', BEAM, 3.6, [4.4, 1, 4]),
  lamp('ahead', BEAM, 2.4, [16.6, 0.8, 0]),
];

/** The container ship (`shipModel` in ports.ts, 120 m long). */
export const SHIP_LAMPS: readonly Lamp[] = [
  ...sides(-43.5, 20.6, 9.2, 3, 1.8),
  lamp('nav', WHITE, 3, [54, 17.4, 0], 1.6),
  lamp('nav', WHITE, 3, [-49, 31, 0]),
  lamp('nav', WHITE, 1.8, [-60.6, 7.4, 0], 1.2),
  // Work lamps on the bridge, over the containers, and a few along the rail.
  lamp('deck', WARM, 3.4, [-40.6, 18.8, -5]),
  lamp('deck', WARM, 3.4, [-40.6, 18.8, 5]),
  ...[-22, 6, 34].flatMap((x) => [
    lamp('deck', WARM, 1.3, [x, 7, -9.5], 1.5),
    lamp('deck', WARM, 1.3, [x, 7, 9.5], 1.5),
  ]),
];

/** The ferry, going ahead (it has two bows: going the other way its lamps are turned round with it). */
export const FERRY_LAMPS: readonly Lamp[] = [
  ...sides(0, 3.7, 2.85, 1.5, 0.7),
  lamp('nav', WHITE, 1.5, [0, 5.7, 0]),
  lamp('deck', WARM, 1.2, [9.6, 1.8, 0], 0.7),
  lamp('deck', WARM, 1.2, [-9.6, 1.8, 0], 0.7),
];

/** Small boats that are out as it gets dark. */
export const SAIL_LAMPS: readonly Lamp[] = [
  ...sides(3.3, 1.25, 0.42, 0.9, 0.4),
  lamp('nav', WHITE, 0.9, [0.9, 9.6, 0]),
];
export const MOTOR_LAMPS: readonly Lamp[] = [
  ...sides(2.2, 1.15, 0.62, 0.9, 0.4),
  lamp('nav', WHITE, 0.9, [-2.7, 1.9, 0], 0.4),
];
export const ROW_LAMPS: readonly Lamp[] = [lamp('deck', WARM, 0.8, [1.36, 0.86, 0], 0.5)];
/** The motor boat somebody drives themselves (`motorboat` in street/garageTransport.ts): small, as one is right behind them. */
export const DRIVEN_LAMPS: readonly Lamp[] = [
  ...sides(2.2, 1.05, 0.3, 0.55, 0.5),
  lamp('nav', WHITE, 0.55, [-2.8, 1.42, 0.7], 0.4),
];
/** Somebody is still up in a boat at its moorings: the light in its cabin, and its anchor light. */
export const MOORED_LAMPS: readonly Lamp[] = [
  lamp('deck', WARM, 0.9, [0.2, 1.02, -0.72], 0.6),
  lamp('deck', WARM, 0.9, [0.2, 1.02, 0.72], 0.6),
  lamp('nav', WHITE, 0.7, [0.9, 9.6, 0]),
];
/** The floating stage's outer piles: red to one side, green to the other. */
export const STAGE_LAMPS: readonly Lamp[] = [
  lamp('nav', RED, 0.9, [2.2, 4, 7.4], 0.4),
  lamp('nav', GREEN, 0.9, [2.2, 4, -7.4], 0.4),
];

// The forces' units --------------------------------------------------------------------------------------

/** Parts that turn or roll: a lamp on one would hang in the air as it goes round. */
const TURNS = /rotor|propeller|wheel|dish|muzzle|track|barrel|turret|crane/;

/** The lamps of a unit that flies or sails, at the ends of its own shape (its front is −z, its right +x). */
export function unitLamps(u: BakedUnit, sea: boolean): readonly Lamp[] {
  type P = [number, number, number];
  const P = u.positions;
  const ends: Record<'left' | 'right' | 'top' | 'tail' | 'nose', P> = {
    left: [Infinity, 0, 0],
    right: [-Infinity, 0, 0],
    top: [0, -Infinity, 0],
    tail: [0, 0, -Infinity],
    nose: [0, 0, Infinity],
  };
  const still = u.parts.map((p) => !TURNS.test(p.name));
  for (let t = 0; t < u.triPart.length; t++) {
    const part = u.triPart[t]!;
    if (part && !still[part - 1]) continue;
    for (let j = 0; j < 3; j++) {
      const v = u.index[t * 3 + j]! * 3;
      const p: P = [P[v]!, P[v + 1]!, P[v + 2]!];
      if (p[0] < ends.left[0] - 0.01) ends.left = p;
      if (p[0] > ends.right[0] + 0.01) ends.right = p;
      if (p[1] > ends.top[1] + 0.01) ends.top = p;
      if (p[2] > ends.tail[2] + 0.01) ends.tail = p;
      if (p[2] < ends.nose[2] - 0.01) ends.nose = p;
    }
  }
  const wide = ends.right[0] - ends.left[0];
  if (!Number.isFinite(wide)) return [];
  // As big as the thing is: a drone's are pinpricks, a flying fortress's are lanterns.
  const size = Math.max(0.6, Math.min(3, 0.7 + wide * 0.06));
  // (Both at the same height and as far back: a model needn't be the same on both sides to the inch.)
  const y = Math.max(sea ? 0.8 : -Infinity, (ends.left[1] + ends.right[1]) / 2 + 0.15);
  const z = (ends.left[2] + ends.right[2]) / 2;
  const wet = sea ? size * 0.6 : undefined;
  return [
    lamp('nav', RED, size, [ends.left[0] - 0.15, y, z], wet),
    lamp('nav', GREEN, size, [ends.right[0] + 0.15, y, z], wet),
    lamp('nav', WHITE, size * 0.8, [0, ends.tail[1], ends.tail[2] + 0.2], wet),
    lamp(sea ? 'nav' : 'wink', WHITE, size * 1.3, [ends.top[0], ends.top[1] + 0.3, ends.top[2]]),
    ...(sea ? [] : [lamp('ahead', BEAM, size * 1.2, [0, ends.nose[1], ends.nose[2] - 0.2])]),
  ];
}
