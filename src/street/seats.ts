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
