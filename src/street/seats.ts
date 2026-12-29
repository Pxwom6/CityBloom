import { LEANS } from './limbs';
import type { CarModel, P3 } from './toys';

/**
 * Where whoever rides along sits in each of the street's cars (docs/plans/two-in-a-car.md), as the driver's own seat is
 * given: beside them first, then behind them, or in a big one's middle place. None in what has one seat, nor in the
 * boats and the trams.
 */

/** How far behind the driver a car's back seat is (m), where it has room for one under its roof. */
const BEHIND: Partial<Record<CarModel, number>> = {
  ...{ sedan: 0.8, hatch: 0.85, estate: 0.95, taxi: 0.85, police: 0.8 },
};
/** So far to the side a driver sits who leaves room for another beside them, and for one between (m). */
const ROOM = { beside: 0.25, between: 0.42 };
/** The middle place is a little further back: there is no room for three pairs of shoulders in a row (m). */
const BACK = 0.42;

/**
 * What has a box or a load behind its cab, so that nobody could see who sits in it. With somebody beside them the two in
 * front lean out of their windows, as dogs do: `sill`, how high those are, and `side`, how far out (m). Where even that
 * can't be seen past the box from behind, they stand up with their heads out of the roof; and so a third always does,
 * a little to the side where something stands on it (`third`). `roof`: how high it is, or what is behind it if that is more.
 */
interface Cab {
  roof: number;
  sill?: number;
  side?: number;
  third?: number;
}
const CABS: Partial<Record<CarModel, Cab>> = {
  van: { roof: 2.2, sill: 1.2, side: 0.96, third: 0.6 },
  delivery: { roof: 2.3, sill: 1.24, side: 1, third: 0.6 },
  // (A little higher than its sill, to be seen over the awning.)
  icecream: { roof: 2.36, sill: 1.4, side: 1, third: 0.62 },
  fire: { roof: 2.72, sill: 1.62, side: 1.15 },
  plough: { roof: 2.66, sill: 1.58, side: 1.12 },
  truck: { roof: 3.32 },
  ambulance: { roof: 2.72 },
  garbage: { roof: 3.06 },
  bus: { roof: 3.1 },
};
/** How far over they lean (radians), and what of them lies on the sill: so high over their feet, so far over it (m). */
const LYING = { by: LEANS, chest: 0.98, over: 0.22 };
/** Their neck, over their feet (m). */
const NECK = 1.2;

/**
 * Where whoever sits there puts their head out, for others to see that there are two (or three): where their feet are
 * then, and how far over they lean (radians; 0: they stand up through the roof). Null: they are seen as they sit.
 */
export function outOf(model: CarModel, [x, , z]: P3): { at: P3; aside: number } | null {
  const cab = CABS[model];
  if (!cab) return null;
  const middle = Math.abs(z) < ROOM.beside;
  if (middle || !cab.sill || !cab.side)
    return { at: [x, cab.roof - NECK, middle ? (cab.third ?? z) : z], aside: 0 };
  const { by, chest, over } = LYING;
  const s = Math.sign(z);
  return {
    at: [x, cab.sill + over - chest * Math.cos(by), s * (cab.side - chest * Math.sin(by))],
    aside: s * by,
  };
}

export function placesIn(model: CarModel, [x, y, z]: P3): readonly P3[] {
  const side = Math.abs(z);
  if (side < ROOM.beside) return [];
  const back = BEHIND[model];
  if (back !== undefined)
    return [
      [x, y, -z],
      [x - back, y, -z],
      [x - back, y, z],
    ];
  return side < ROOM.between
    ? [[x, y, -z]]
    : [
        [x, y, -z],
        [x - BACK, y, 0],
      ];
}
