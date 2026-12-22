/**
 * The two new lands across browsers (City Life, feature 6): each preset's ground, woods, ground water and
 * deposits by their bits, for two seeds. (The four first presets are held to a golden besides:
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
      out.push(`${preset}/${seed} ${m.hex()}`);
    }
  return out;
}
