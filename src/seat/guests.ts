import { PLAIN, type Look } from '../look/look';
import { DYES, HAIRS, HATS, type HatId } from '../look/wardrobe';
import type { Sitter } from './crew';

/**
 * The park's own guests, where a ride has them so near that a player looks them in the face: as real as a friend is, in
 * holiday clothes and never in a costume. The same ones on everybody's page, by the ride and the seat.
 */

const HOLIDAY: readonly HatId[] = [
  'none',
  'cap',
  'back',
  'bucket',
  'straw',
  'party',
  'whirl',
  'flowers',
  'duck',
];
const HATS_ON = HOLIDAY.map((h) => HATS.findIndex(([id]) => id === h));

/** Numbers from 0 to 1, always the same ones for the same seat (a small dice of their own). */
function dice(seed: number): () => number {
  let n = (seed * 2654435761) >>> 0;
  return () => {
    n = (Math.imul(n ^ (n >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return ((n ^ (n >>> 13)) >>> 0) / 2 ** 32;
  };
}

/** (A number of their own that no player ever has.) */
export const guestId = (seat: number): number => -1 - seat;
export const isGuest = (id: number): boolean => id < 0;

export function guest(ride: number, seat: number, hands: boolean): Sitter {
  const roll = dice(ride * 31 + seat + 1);
  const of = (n: number, first = 0) => first + Math.floor(roll() * (n - first));
  const skin = of(12);
  const look: Look = {
    ...PLAIN,
    skin,
    hair: of(HAIRS.length, 1),
    // (As hair grows; black or brown on darker skin.)
    hairDye: of(skin > 5 ? 3 : 8),
    hat: HATS_ON[of(HATS_ON.length)]!,
    hatDye: 0,
    legsDye: of(DYES.length, 1),
    back: 0,
  };
  return { id: guestId(seat), seat, hands, look, shirt: DYES[of(15, 1)]! };
}
