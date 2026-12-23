import { describe, expect, it } from 'vitest';
import { connectPoint, newSim, placeAlong, road } from './helpers';

/** A road taken up while something of the city's is on its way or half worked out. */
describe('a road taken up in the middle of things', () => {
  it('a depot cut off with its ploughs out: they have no more roads to clear, and time goes on', () => {
    const sim = newSim({ seed: 'plough' });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 1_000_000 });
    const c = connectPoint(sim);
    road(sim, [c, { x: c.x + 600, z: c.z }]);
    road(sim, [
      { x: c.x + 100, z: c.z },
      { x: c.x + 100, z: c.z + 200 },
    ]);
    const side = sim.net.nearestSegment({ x: c.x + 100, z: c.z + 120 }, 4)!.seg;
    placeAlong(sim, 'works', side);
    placeAlong(sim, 'wind', sim.net.nearestSegment({ x: c.x + 400, z: c.z }, 4)!.seg);
    sim.dispatch({ type: 'cheat', cheat: 'weather', kind: 'snow', strength: 1, hours: 24 });
    // Out on the avenue, on their way from one road of it to the next.
    const out = () =>
      [...sim.state.vehicles.values()].filter(
        (v) => v.kind === 'plough' && v.phase === 'out' && v.legs.every((l) => l.seg !== side),
      );
    for (let i = 0; i < 6 * 1440 && !out().length; i++) sim.step();
    expect(out().length).toBeGreaterThan(0);
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id: side } }).ok).toBe(true);
    expect([...sim.state.civics.values()].find((x) => x.def === 'works')!.access).toBeNull();
    expect(() => sim.advance(600)).not.toThrow();
    expect(out()).toHaveLength(0);
  });
});
