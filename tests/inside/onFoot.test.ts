import { describe, expect, it } from 'vitest';
import { neverInHand } from '../../scripts/lib/onFoot';
import type { RoomGround, Spots } from '../../src/inside/ground';
import type { Built } from '../../src/inside/recipe';

/**
 * The judge that walks to every toy of every room (`rooms.test.ts` sends it round all of them, own and dressed): that
 * it says so when somebody on foot would never get one.
 */

type Toys = Built['toys'];
const box = (x: number, z: number, w: number, y0 = 0.6, y1 = 1): Toys[number]['box'] => ({
  min: [x - w / 2, y0, z - w / 2],
  max: [x + w / 2, y1, z + w / 2],
});
const toy = (name: string, b: Toys[number]['box'], tread = false) =>
  ({ name, tread, box: b, boxes: [b] }) as unknown as Toys[number];
/** A floor 2 m square about the middle, a step of 0.12 m. */
const floor: Spots = Array.from({ length: 17 * 17 }, (_, k) => [
  ((k % 17) - 8) * 0.12,
  (Math.floor(k / 17) - 8) * 0.12,
  0,
]);
const missed = (...toys: Toys): string[] =>
  neverInHand({ toys }, {
    toys: toys.map((_, i) => ({ i, x: 0, y: 0, z: 0, from: [0, 0] as [number, number] })),
    spots: floor,
  } as Pick<RoomGround, 'toys' | 'spots'>);

describe('the walk to every toy', () => {
  it('finds nothing wrong with what stands at the edge of the floor, or hangs over it', () =>
    expect(missed(toy('tap', box(1.4, 0, 0.3)), toy('lamp', box(0, 0, 0.3, 2.3, 2.6)))).toEqual([]));
  it('names what is too far from any floor', () =>
    expect(missed(toy('tap', box(1.4, 0, 0.3)), toy('teddy', box(3, 0, 0.4)))).toEqual(['teddy']));
  it('names what hangs behind something that is always nearer', () =>
    expect(missed(toy('pan', box(1.3, 0, 0.3)), toy('hat', box(1.9, 0, 0.3, 2.3, 2.6)))).toEqual(['hat']));
  it('names what has to be stepped on and can’t be', () =>
    expect(
      missed(toy('spot', box(0, 0, 0.6, 0, 0.02), true), toy('stool', box(1.5, 0, 0.6, 0, 0.5), true)),
    ).toEqual(['stool']));
  it('is content with one of a row that share a name', () =>
    expect(missed(toy('hat', box(1.4, 0, 0.3)), toy('hat', box(3, 0, 0.3)))).toEqual([]));
});
