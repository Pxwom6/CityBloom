import { describe, expect, it } from 'vitest';
import { ClientWorld } from '../src/client/world';
import { CIVIC } from '../src/data/civic';
import { RailVehicleRenderer } from '../src/render/railVehicles';
import { roadsidePose } from '../src/sim/world/civic';
import { connectPoint, newSim, road } from './helpers';

describe('trains at the ends of the line', () => {
  /** How far a train's nose goes past x = 100 and x = 480, and how near it gets, with a station at each. */
  const reach = (rails: [number, number][]) => {
    const sim = newSim({ seed: 'goods' });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 5_000_000 });
    const c = connectPoint(sim);
    const z = c.z - 150;
    for (const [a, b] of rails)
      road(
        sim,
        [
          { x: c.x + a, z },
          { x: c.x + b, z },
        ],
        'rail',
      );
    // As near each end as the place tool puts one: half its own width.
    const def = CIVIC.get('station')!;
    for (const x of [100 + def.w / 2, 480 - def.w / 2]) {
      const hit = sim.net.nearestSegment({ x: c.x + x, z }, 3)!;
      const ok = ([1, -1] as const).some(
        (side) =>
          sim.dispatch({
            type: 'placeBuilding',
            def: 'station',
            ...roadsidePose(sim.net, hit.seg, hit.s, side, def.d),
          }).ok,
      );
      expect(ok).toBe(true);
    }
    expect(sim.lines().filter((l) => l.mode === 'train')).toHaveLength(1);
    const world = new ClientWorld(sim.snapshot());
    world.applyFrame(sim.collectFrame());
    const trains = new RailVehicleRenderer(world, (seg, s, x, z) => world.roadHeight(seg, s, x, z));
    let [west, east] = [Infinity, -Infinity];
    for (let t = 0; t < 1500; t++) {
      trains.update(sim.tick + t);
      for (const f of trains.fronts) {
        west = Math.min(west, f.x - c.x);
        east = Math.max(east, f.x - c.x);
      }
    }
    return { west: 100 - west, east: east - 480 };
  };

  it('stop with their noses on the rails where the track ends just past the platform', () => {
    const { west, east } = reach([[100, 480]]);
    for (const past of [west, east]) {
      expect(past).toBeLessThan(0.5);
      expect(past).toBeGreaterThan(-6);
    }
  });

  it('(and stand by the middle of the platform where it goes on)', () => {
    const { west, east } = reach([
      [100, 480],
      [480, 600],
    ]);
    expect(west).toBeLessThan(0.5);
    expect(east).toBeGreaterThan(5);
  });
});
