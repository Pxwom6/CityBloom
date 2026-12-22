import { describe, expect, it } from 'vitest';
import { neighbourhoodNames } from '../src/client/names';
import { namesSeed } from '../src/sim/world/streetNames';

describe('neighbourhood names', () => {
  it('every square of the map has a name of its own, whatever the seed', () => {
    for (const seed of ['big', 'x1', 'citybloom', 'balance', 'Ashton', 'a', 'b', 'c']) {
      const names = neighbourhoodNames(namesSeed(seed));
      expect(names).toHaveLength(36);
      expect(
        names.every((n) => typeof n === 'string' && n.length > 2),
        seed,
      ).toBe(true);
      expect(new Set(names).size, `${seed}: ${names.join(', ')}`).toBe(36);
    }
  });

  it('is the same every time for a city, and differs between cities', () => {
    const of = (seed: string) => neighbourhoodNames(namesSeed(seed));
    expect(of('big')).toEqual(of('big'));
    expect(of('big')).not.toEqual(of('x1'));
  });
});
