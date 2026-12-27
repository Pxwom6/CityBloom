import { hash2 } from '../../sim/rng';
import { HAND } from './play';

/**
 * Who comes to a stall and what they want (docs/plans/high-street.md): sums alone, for a page to have the same
 * customers as the friend's beside it, who hears of nothing but which thing was given to whom.
 */
export interface Order {
  /** Which of the four things, and which way of asking for it. */
  want: number;
  ask: number;
}

export function orderOf(seed: number, n: number, asks: number): Order {
  const raw = (k: number) => Math.floor(hash2(seed, k, 71) * 4);
  // (Hardly ever the same twice running.)
  const want = n > 0 && raw(n) === raw(n - 1) ? (raw(n) + 1) % 4 : raw(n);
  return { want, ask: Math.floor(hash2(seed, n, 72) * asks) };
}

/** Two players and a stall, this hour: the same number on both pages. */
export const pairSeed = (a: number, b: number, stall: number, hour: number): number =>
  Math.floor(hash2(Math.min(a, b) * 64 + Math.max(a, b), stall * 1024 + (hour % 1024), 73) * 2 ** 30);

/** Two behind one counter: does this one hear customer `n`, or have the things? They change about after every other one. */
export const hears = (me: number, mate: number, n: number): boolean => ((n >> 1) & 1) === (me < mate ? 0 : 1);

export type Handed = { how: 'give' | 'point'; item: number; four: number };

export const toHand = (how: 'give' | 'point', item: number, n: number): number =>
  HAND[how] + item + 4 * (n & 3);

export function fromHand(part: number): Handed | null {
  const how = part >= HAND.point && part < HAND.point + 16 ? 'point' : part >= HAND.give && part < HAND.give + 16 ? 'give' : null; // prettier-ignore
  if (!how) return null;
  const k = part - HAND[how];
  return { how, item: k & 3, four: k >> 2 };
}

/** The customer they mean, by the last two bits of their number: this one, one or two on, or one who has gone (null). */
export function whichOne(n: number, four: number): number | null {
  const on = (four - (n & 3) + 4) & 3;
  return on === 3 ? null : n + on;
}
