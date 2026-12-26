import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lifeReady } from '../src/data/cityLife';
import { CIVIC } from '../src/data/civic';
import type { MapPreset } from '../src/data/world';
import { DMath } from '../src/sim/dmath';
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

  /** A street down to every shore along rows 34 m apart, and what can be built out past the ends of them. */
  function shores(preset: MapPreset, seed: string) {
    const sim = newSim({ seed, preset, sandbox: true });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const ends: { x: number; z: number; seg: number }[] = [];
    for (let z = 300; z < 1750; z += 34) {
      const wet = (x: number) => sim.terrain.heightAt(x, z) < 0;
      for (let x = 42; x < 2000; x += 2) {
        if (wet(x) === wet(x - 2)) continue;
        const inland = wet(x) ? -1 : 1;
        const points = [
          { x: x + inland * 60, z },
          { x: x + inland * 5, z },
        ];
        const r = sim.dispatch({ type: 'buildRoad', road: 'street', points });
        if (r.ok && r.created!.length === 1) ends.push({ x, z, seg: r.created![0]! });
      }
    }
    const build = (def: string, end: { seg: number }) =>
      sim.dispatch({
        type: 'placeBuilding',
        def,
        ...roadEndPose(sim.net, end.seg, 1, CIVIC.get(def)!.d),
      }).ok;
    /** The end nearest a spot, or the `n` nearest. */
    const near = (x: number, z: number, n = 1) =>
      [...ends].sort((a, b) => DMath.hypot(a.x - x, a.z - z) - DMath.hypot(b.x - x, b.z - z)).slice(0, n);
    return { sim, build, near };
  }

  it('keeps off the pump across the river from its pier', () => {
    const { sim, build, near } = shores('river', 'k');
    for (const [x, z] of [
      [1378, 1694],
      [1386, 334],
    ] as const)
      expect(build('ferrypier', near(x, z)[0]!)).toBe(true);
    // (The river is 80 m wide here: a boat sailed out into the pump, round behind it and back.)
    expect(build('riverpump', near(1298, 1694)[0]!)).toBe(true);
    const pump = civicRect([...sim.state.civics.values()].at(-1)!);
    expect(Math.min(...ferryWays(sim)[0]!.path.map((p) => pointRectDistance(p, pump)))).toBeGreaterThan(4);
  });

  it('isn’t lost to pumps by its piers, however long the crossing', () => {
    const { sim, build, near } = shores('islands', 'e');
    const piers = [near(1908, 300)[0]!, near(1254, 1592)[0]!];
    for (const at of piers) expect(build('ferrypier', at)).toBe(true);
    expect(ferryWays(sim)).toHaveLength(1);
    let pumps = 0;
    for (const p of piers)
      for (const at of near(p.x, p.z, 6)) if (!piers.includes(at) && build('riverpump', at)) pumps++;
    expect(pumps).toBeGreaterThan(5);
    expect(ferryWays(sim)).toHaveLength(1);
    // Nor is a pier refused boats for them while it is being placed.
    const [pier] = [...sim.state.civics.values()].filter((c) => c.def === 'ferrypier');
    expect(pierWouldJoin(sim, pier!, null, pier!.id).joins).toBe(1);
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
