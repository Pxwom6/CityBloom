import { describe, expect, it } from 'vitest';
import { SHORE_HEIGHT } from '../src/data/world';
import { CIVIC } from '../src/data/civic';
import { roadEndPose } from '../src/sim/world/civic';
import type { Sim } from '../src/sim/sim';
import { drawnWater } from './drawnWater';
import { newSim, road } from './helpers';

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
