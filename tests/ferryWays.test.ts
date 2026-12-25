import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lifeReady } from '../src/data/cityLife';
import { CIVIC } from '../src/data/civic';
import type { MapPreset } from '../src/data/world';
import { pointRectDistance } from '../src/sim/geom';
import { ferryTrouble, ferryWays, pierWouldJoin } from '../src/sim/systems/ferries';
import { civicRect, roadEndPose } from '../src/sim/world/civic';
import { ferryMap, waysHash } from './ferryMaps';
import { newSim, road } from './helpers';
import { banks } from './waterTown';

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

describe.skipIf(!lifeReady('water'))('a ferry', () => {
  it('goes round a river pump that stands out in the water', () => {
    for (const seed of ['b', 'k']) {
      const sim = newSim({ seed, preset: 'river', sandbox: true });
      sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
      // Streets down to both banks, a pier at the first and the last of them.
      const ends: number[] = [];
      for (let z = 500; z < 1500; z += 60) {
        const { west, east } = banks(sim, z, 700);
        for (const [from, to] of [
          [west - 60, west - 4],
          [east + 60, east + 4],
        ] as const)
          ends.push(
            road(sim, [
              { x: from, z },
              { x: to, z },
            ]).created![0]!,
          );
      }
      const at = (def: string, seg: number) => ({ def, ...roadEndPose(sim.net, seg, 1, CIVIC.get(def)!.d) });
      for (const seg of [ends.shift()!, ends.pop()!])
        expect(sim.dispatch({ type: 'placeBuilding', ...at('ferrypier', seg) }).ok).toBe(true);
      const passes = (seg: number) =>
        Math.min(
          ...ferryWays(sim)[0]!.path.map((p) => pointRectDistance(p, civicRect(at('riverpump', seg)))),
        );
      // The pump goes at the street's end the boats come nearest to.
      const seg = ends.reduce((a, b) => (passes(b) < passes(a) ? b : a));
      expect(passes(seg)).toBeLessThan(2);
      expect(sim.dispatch({ type: 'placeBuilding', ...at('riverpump', seg) }).ok).toBe(true);
      // (A boat is 6 m across.)
      expect(passes(seg), seed).toBeGreaterThan(4);
    }
  });
});

describe.skipIf(!lifeReady('water'))('a pier being placed', () => {
  it('is promised boats only where they will come, and told when the others are too far', () => {
    let near = 0;
    let far = 0;
    for (const [preset, seed] of [
      ['islands', 'w1'],
      ['islands', 'w3'],
      ['lakes', 'w1'],
      ['lakes', 'w5'],
    ] as const) {
      const sim = ferryMap(preset, seed, 3, 4);
      const piers = [...sim.state.civics.values()].filter((c) => c.def === 'ferrypier');
      const all = ferryWays(sim).flatMap((w) => w.piers.map((c) => c.id));
      for (const c of piers) {
        // As the ghost of it is asked, before it stands.
        sim.state.civics.delete(c.id);
        const said = pierWouldJoin(sim, c, null);
        sim.state.civics.set(c.id, c);
        expect(said.joins > 0, `${preset} ${seed}: pier ${c.id}`).toBe(all.includes(c.id));
        if (said.joins) near++;
        // (Its own card says the same once it does.)
        if (said.far) {
          far++;
          expect(ferryTrouble(sim, c)).toMatch(/too far away/);
        }
      }
    }
    expect(near).toBeGreaterThan(4);
    expect(far).toBeGreaterThan(0);
  });
});
