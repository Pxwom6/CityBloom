import { describe, expect, it } from 'vitest';
import { SHORE_HEIGHT } from '../src/data/world';
import { CIVIC } from '../src/data/civic';
import { pointRectDistance } from '../src/sim/geom';
import { civicRect, roadEndPose } from '../src/sim/world/civic';
import type { BuildingData } from '../src/sim/protocol';
import type { Sim } from '../src/sim/sim';
import { drawnWater } from './drawnWater';
import { newSim, road } from './helpers';
import { riverTown } from './waterTown';

/** The boats and the beach as a frame draws them. */

describe('sails and rowing boats', () => {
  it('keep to the river, off its banks, all the way round', () => {
    let boats = 0;
    for (const seed of ['d', 'f', 'g', 'a']) {
      const s = drawnWater(newSim({ seed, preset: 'river' }));
      const noon = Math.floor(s.sim.tick / 1440) * 1440 + 300;
      // (Every boat's own way round, at the same hour of a day: they are drawn by the clock alone.)
      for (let k = 0; k < 90; k++) {
        s.draw(noon + 1440 * k, { kind: 'clear', strength: 0 });
        for (const b of s.where('sail', 'sail2', 'motor', 'row')) {
          boats++;
          expect(s.world.ground.h(b.x, b.z), `river:${seed} at ${b.x},${b.z}`).toBeLessThan(-0.5);
        }
      }
    }
    expect(boats).toBeGreaterThan(300);
  });
});

describe('a marina on a river', () => {
  /** A building at the end of a street down to a bank of the river, and what is drawn of it on the water. */
  function on(sim: Sim, def: string, bank: 'west' | 'east', z: number): number {
    const dry = (x: number) => sim.terrain.heightAt(x, z) >= SHORE_HEIGHT;
    let x = 900;
    while (dry(x)) x++;
    if (bank === 'east') while (!dry(x)) x++;
    const inland = bank === 'west' ? -1 : 1;
    const seg = road(sim, [
      { x: x + inland * 76, z },
      { x: x + inland * 6, z },
    ]).created![0]!;
    const at = roadEndPose(sim.net, seg, 1, CIVIC.get(def)!.d);
    const r = sim.dispatch({ type: 'placeBuilding', def, ...at });
    if (!r.ok) throw new Error(r.reason);
    return r.created![0]!;
  }
  type Berths = Map<number, { fingers: { x: number; long: number }[]; moorings: { x: number; z: number }[] }>;
  const berths = (sim: Sim) => {
    const s = drawnWater(sim);
    s.draw(300);
    return (s.life as unknown as { sites: Berths }).sites;
  };
  const river = () => {
    const sim = newSim({ seed: 's1', preset: 'river', sandbox: true });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    return sim;
  };

  it('keeps its jetties and boats off the pier on the other bank', () => {
    const sim = river();
    const marina = on(sim, 'marina', 'west', 1680);
    // Alone it has the river to itself: jetties as long as they come, with a boat a berth.
    const alone = berths(sim).get(marina)!;
    expect(alone.fingers).toHaveLength(2);
    expect(Math.min(...alone.fingers.map((f) => f.long))).toBeGreaterThan(24);
    const pier = sim.state.civics.get(on(sim, 'fishingpier', 'east', 1680))!;
    const { fingers, moorings } = berths(sim).get(marina)!;
    expect(fingers).toHaveLength(2);
    // (Its deck ends 28 m out from its middle, with a shelter there.)
    const end = pier.x - 28;
    for (const f of fingers) expect(f.x + f.long).toBeLessThan(end);
    for (const b of moorings) expect(b.x).toBeLessThan(end - 4);
    expect(moorings.length).toBeGreaterThan(4);
  });

  it('leaves the water between it and the one opposite open', () => {
    const sim = river();
    const [west, east] = [on(sim, 'marina', 'west', 1360), on(sim, 'marina', 'east', 1360)];
    const at = berths(sim);
    const [a, b] = [at.get(west)!, at.get(east)!];
    expect(a.fingers.length + b.fingers.length).toBe(4);
    const far = Math.max(...a.fingers.map((f) => f.x + f.long));
    const near = Math.min(...b.fingers.map((f) => f.x - f.long));
    expect(near - far).toBeGreaterThan(4);
  });
});

describe('what is built on a beach', () => {
  const noon = 300;
  const hot = { kind: 'heat', strength: 1 } as const;
  /** A street down to an island's shore with the sand painted either side of it, on a hot day at noon. */
  function beach(z: number) {
    const sim = newSim({ seed: 's1', preset: 'islands', sandbox: true });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const wet = (x: number, z: number) => sim.terrain.heightAt(x, z) < SHORE_HEIGHT;
    let x = 800;
    while (!wet(x, z)) x++;
    const seg = road(sim, [
      { x: x - 110, z },
      { x: x - 6, z },
    ]).created![0]!;
    const points = [];
    for (let at = z - 50; at <= z + 50; at += 10) {
      let edge = x - 60;
      while (!wet(edge, at)) edge++;
      points.push({ x: edge - 6, z: at });
    }
    expect(
      sim.dispatch({ type: 'paintBeach', on: true, area: { kind: 'brush', points, radius: 24 } }).ok,
    ).toBe(true);
    sim.advance(60);
    const s = drawnWater(sim, { x, z }, 300);
    s.draw(noon, hot);
    const things = () => s.where('hut', 'parasol', 'lifeguard', 'sunbather', 'sitter', 'castle');
    return { sim, s, seg, things };
  }

  it('has none of its huts and parasols inside, from the moment it stands', () => {
    // (On the first spot the beach's own count of its stretches changes within the hour, on the second it never does.)
    for (const z of [400, 620]) {
      const { sim, s, seg, things } = beach(z);
      const before = things().length;
      expect(before).toBeGreaterThan(10);
      const r = sim.dispatch({
        type: 'placeBuilding',
        def: 'marina',
        ...roadEndPose(sim.net, seg, 1, CIVIC.get('marina')!.d),
      });
      if (!r.ok) throw new Error(r.reason);
      const lot = civicRect(sim.state.civics.get(r.created![0]!)!);
      const inside = () => things().filter((t) => pointRectDistance(t, lot) === 0).length;
      expect(inside()).toBeGreaterThan(0);
      s.world.applyFrame(sim.collectFrame());
      s.draw(noon, hot);
      expect(inside()).toBe(0);
      expect(things().length).toBeGreaterThan(before / 3);
      // Taken back, the sand is as it was.
      expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
      s.world.applyFrame(sim.collectFrame());
      s.draw(noon, hot);
      expect(things()).toHaveLength(before);
    }
  });

  it('nor has a house that grew by the sand', () => {
    const { sim, s, things } = beach(400);
    const [hut] = s.where('hut');
    // (A house as growth reports one: 16 by 16 m, on a lot the hut stood on.)
    const house = {
      id: 9_999,
      def: 'R001',
      x: hut!.x,
      z: hut!.z,
      y: 1,
      angle: 0,
      w: 2,
      d: 2,
    } as BuildingData;
    s.world.applyFrame({ ...sim.collectFrame(), buildings: { upserts: [house], removed: [] } });
    s.draw(noon, hot);
    const lot = { x: house.x, z: house.z, hw: 8, hd: 8, angle: 0 };
    expect(things().filter((t) => pointRectDistance(t, lot) === 0)).toEqual([]);
    // Its lights and its people change by the hour, and the beach is not put down again for them.
    const cells = (s.life as unknown as { cells: unknown }).cells;
    s.world.applyFrame({
      ...sim.collectFrame(),
      buildings: { upserts: [{ ...house, level: 2 }], removed: [] },
    });
    s.draw(noon, hot);
    expect((s.life as unknown as { cells: unknown }).cells).toBe(cells);
  });
});

describe('rowing boats and sails', () => {
  it('go round a pier that was moved into their way', () => {
    const sim = newSim({ seed: 's1', preset: 'river', sandbox: true });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const end = (z: number) => {
      let x = 900;
      while (sim.terrain.heightAt(x, z) >= SHORE_HEIGHT) x++;
      const seg = road(sim, [
        { x: x - 76, z },
        { x: x - 6, z },
      ]).created![0]!;
      return roadEndPose(sim.net, seg, 1, CIVIC.get('fishingpier')!.d);
    };
    const [first, then] = [end(1200), end(700)];
    const built = sim.dispatch({ type: 'placeBuilding', def: 'fishingpier', ...first });
    if (!built.ok) throw new Error(built.reason);
    const id = built.created![0]!;
    const s = drawnWater(sim);
    /** How near a boat comes to a spot in two months, each day at the same hour. */
    const nearest = () => {
      let near = Infinity;
      for (let k = 0; k < 60; k++) {
        s.draw(300 + 1440 * k, { kind: 'clear', strength: 0 });
        for (const b of s.where('sail', 'sail2', 'motor', 'row'))
          near = Math.min(near, Math.hypot(b.x - then.x, b.z - then.z));
      }
      return near;
    };
    expect(nearest()).toBeLessThan(20);
    expect(sim.dispatch({ type: 'moveBuilding', id, ...then }).ok).toBe(true);
    // (A few seconds on: new ways round aren't looked for at every stroke of a tool.)
    s.step(24);
    expect(nearest()).toBeGreaterThan(30);
  });
});

describe('a ferry in port for a storm', () => {
  it('stays there when ground is moved somewhere else on the map', () => {
    const sim = newSim({ seed: 'd', preset: 'river', sandbox: true });
    const town = riverTown(sim);
    town.piers();
    const s = drawnWater(sim);
    for (let k = 0; k < 400; k++) s.step(0.5);
    sim.dispatch({ type: 'cheat', cheat: 'weather', kind: 'storm', strength: 0.9, hours: 30 });
    for (let k = 0; k < 2400; k++) s.step(0.5);
    const lying = s.life.ferries.map((f) => ({ x: f.x, z: f.z }));
    expect(lying.length).toBeGreaterThan(0);
    expect(s.world.stats.weather.kind).toBe('storm');
    const ground = s.world.terrainVersion;
    expect(
      sim.dispatch({ type: 'terraform', mode: 'raise', points: [{ x: 1900, z: 1900 }], radius: 40 }).ok,
    ).toBe(true);
    for (let k = 0; k < 8; k++) s.step(0.5);
    expect(s.world.terrainVersion).toBeGreaterThan(ground);
    s.life.ferries.forEach((f, i) =>
      expect(Math.hypot(f.x - lying[i]!.x, f.z - lying[i]!.z), 'metres it moved').toBeLessThan(0.5),
    );
  }, 60_000);
});
