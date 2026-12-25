import type { ToyBoat } from './boat';
import type { Place } from './place';

/** Water: is it too deep to stand in at a spot? */
export interface Water extends Place {
  deep(x: number, z: number): boolean;
  /** What stands near a spot is asked for before anything there counts (`CityPlace.look`). */
  look?(x: number, z: number): void;
}

/** Rings round the boat so far apart (m), out to the far side of the biggest lake, and so many ways round at the most. */
const RINGS = { every: 4, most: 1400, round: 72 };
/** So many spots along the shore are tried before it is given up: each has its walls and piers looked up. */
const TRIES = 40;

/**
 * The nearest place by a bank where a boat like `probe` lies afloat and one can step ashore from it: whoever has had
 * enough in the middle of a river or a lake is put there. Null: there is none.
 */
export function nearestBank(
  place: Water,
  probe: ToyBoat,
  from: { x: number; z: number },
): { x: number; z: number; heading: number } | null {
  let tries = 0;
  for (let r = RINGS.every; r <= RINGS.most; r += RINGS.every) {
    const n = Math.min(RINGS.round, Math.ceil(r));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      if (place.deep(from.x + c * r, from.z + s * r)) continue;
      // Land, or near it: back out from there until there is water enough under it, beside the bank or nose to it.
      if (++tries > TRIES) return null;
      place.look?.(from.x + c * r, from.z + s * r);
      for (let out = 0; out <= RINGS.every + 6 && out < r; out += 0.5) {
        const [x, z] = [from.x + c * (r - out), from.z + s * (r - out)];
        for (const heading of [a + Math.PI / 2, a]) {
          if (!probe.floats(place, x, z, heading)) continue;
          Object.assign(probe, { x, z, heading });
          if (probe.ashore(place)) return { x, z, heading };
        }
      }
    }
  }
  return null;
}
