import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lifeReady } from '../src/data/cityLife';
import type { MapPreset } from '../src/data/world';
import { ferryWays } from '../src/sim/systems/ferries';
import { ferryMap, waysHash } from './ferryMaps';

/**
 * The ways boats go, point for point, on 48 busy seas with bridges and marinas in them: as they were found
 * when the search looked at every step from every sample (`fixtures/life/ferry-ways.json`, written on that
 * code). The search is a quarter of the work now; a ferry's course is part of every saved town with one, so
 * whatever makes it quicker may not move a boat.
 */
describe.skipIf(!lifeReady('water'))('the ways boats go', () => {
  const golden = JSON.parse(
    readFileSync(new URL('./fixtures/life/ferry-ways.json', import.meta.url), 'utf8'),
  ) as Record<string, string>;
  const presets = [...new Set(Object.keys(golden).map((k) => k.split(' ')[0]!))];
  it.each(presets)('are the ones they always were: %s', (preset) => {
    for (const [name, hash] of Object.entries(golden)) {
      const [p, seed, piers] = name.split(' ');
      if (p !== preset) continue;
      expect(waysHash(ferryWays(ferryMap(p as MapPreset, seed!, Number(piers)))), name).toBe(hash);
    }
  });
});
