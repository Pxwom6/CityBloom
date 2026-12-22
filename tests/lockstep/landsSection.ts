/**
 * The two new lands across browsers (City Life, feature 6): each preset's ground, woods, ground water and
 * deposits by their bits, the country beyond the map and what its ground is, for two seeds. (The four first presets are held to a golden besides:
 * `tests/terrainGolden.test.ts`.)
 */
import type { MapPreset } from '../../src/data/world';
import { Mixer } from '../../src/sim/sync';
import { Terrain } from '../../src/sim/terrain/terrain';

export function runLandsSection(): string[] {
  const out: string[] = [];
  for (const preset of ['islands', 'desert'] as MapPreset[])
    for (const seed of ['lands-xb', 'b']) {
      const t = new Terrain(seed, preset);
      const m = new Mixer();
      for (const raster of [t.heights, t.initialTrees, t.groundwater, t.ore, t.oil])
        for (let i = 0; i < raster.length; i++) m.num(raster[i]!);
      for (let k = 0; k < 900; k++) {
        const x = -2900 + (k % 30) * 270;
        const z = -2900 + Math.floor(k / 30) * 270;
        m.num(t.gen.height(x, z));
        const ground = t.gen.desertGround(x, z);
        if (ground) for (const v of [ground.green, ground.wash, ground.dunes]) m.num(v);
        else m.num(t.gen.shoreIn(x, z));
      }
      out.push(`${preset}/${seed} ${m.hex()}`);
    }
  return out;
}
