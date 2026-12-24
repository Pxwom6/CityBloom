import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { MapPreset } from '../src/data/world';
import { Mixer } from '../src/sim/sync';
import { Terrain } from '../src/sim/terrain/terrain';

/**
 * The four presets there have always been, to the bit: three seeds of each at both terrain versions, as the
 * generator made them at the end of the polish update, before City Life's two new lands. A saved city's
 * ground is made again from its seed each time it is opened, so a hash that moves here is every such city's
 * roads left hanging in the air: a bug to find, never a golden to rewrite.
 */
const GOLDEN = JSON.parse(readFileSync('tests/fixtures/life/terrain-presets.json', 'utf8')) as Record<
  string,
  Record<string, string>
>;

const hash = (a: ArrayLike<number>): string => {
  const m = new Mixer();
  for (let i = 0; i < a.length; i++) m.num(a[i]!);
  return m.hex();
};

describe('the four first presets’ terrain', () => {
  it('covers each preset at each version', () => {
    expect(Object.keys(GOLDEN)).toHaveLength(24);
  });

  for (const [key, want] of Object.entries(GOLDEN))
    it(`${key} is unchanged`, () => {
      const [preset, seed, version] = key.split('/') as [MapPreset, string, string];
      const t = new Terrain(seed, preset, Number(version.slice(1)));
      const { river, coast, lakes, hillAmp, highway, wind } = t.gen.params;
      const params = new Mixer();
      params.str(JSON.stringify({ river, coast, lakes, hillAmp, highway, wind }));
      // The scenery beyond the map too: a grid of heights round and outside it.
      const beyond = Array.from({ length: 400 }, (_, k) =>
        t.gen.height(-1500 + (k % 20) * 260, -1500 + Math.floor(k / 20) * 260),
      );
      expect({
        heights: hash(t.heights),
        trees: hash(t.initialTrees),
        groundwater: hash(t.groundwater),
        ore: hash(t.ore),
        oil: hash(t.oil),
        params: params.hex(),
        beyond: hash(beyond),
      }).toEqual(want);
    });
});
