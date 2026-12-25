import { describe, expect, it } from 'vitest';
import { challengeFor, LANDS_WEEK } from '../src/data/challenges';
import { CIVIC } from '../src/data/civic';
import type { Vec2 } from '../src/sim/geom';
import type { Sim } from '../src/sim/sim';
import { computeCoverage, coverageOnSegment } from '../src/sim/systems/services';
import { roadsidePose, type Civic } from '../src/sim/world/civic';
import { BState, type Building } from '../src/sim/world/buildings';
import { connectPoint, newSim, road } from './helpers';

/** What one-way streets (M19) mean to those who drive out to the homes on them, and to those who come in. */

/**
 * A ring of one-way streets round a long block, east along its south side. Homes line the first stretch of
 * that side; `build` puts a building beside it, `along` it from its start.
 */
function ring(): {
  sim: Sim;
  at: Vec2;
  build: (def: string, along: number) => Civic;
  grow: (to?: number) => Building[];
} {
  const sim = newSim({ disasters: false });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 1_000_000 });
  const c = connectPoint(sim);
  const at = { x: c.x + 60, z: c.z };
  road(sim, [c, at], 'avenue');
  const corners = [
    at,
    { x: at.x + 600, z: at.z },
    { x: at.x + 600, z: at.z - 120 },
    { x: at.x, z: at.z - 120 },
  ];
  corners.forEach((p, i) => {
    const points = [p, corners[(i + 1) % 4]!];
    const r = sim.dispatch({ type: 'buildRoad', road: 'street', points, oneway: true });
    if (!r.ok) throw new Error(r.reason);
  });
  const build = (def: string, along: number): Civic => {
    for (let k = 0; k < 40; k++) {
      const on = { x: at.x + along + 4 * (k >> 1), z: at.z };
      const { seg, s } = sim.net.nearestSegment(on, 5)!;
      const pose = roadsidePose(sim.net, seg, s, k % 2 ? 1 : -1, CIVIC.get(def)!.d);
      const r = pose.z > at.z ? sim.dispatch({ type: 'placeBuilding', def, ...pose }) : null;
      if (r?.ok) return sim.state.civics.get(r.created![0]!)!;
    }
    throw new Error(`no room for ${def}`);
  };
  /** The town two days on: its homes, along the street as far as `to`, the farthest first. */
  const grow = (to = 270) => {
    for (const [k, u] of ['wind', 'wind', 'pump', 'septic'].entries()) build(u, 20 + 32 * k);
    const homes = [
      { x: at.x + 190, z: at.z + 20 },
      { x: at.x + to, z: at.z + 20 },
    ];
    sim.dispatch({ type: 'zone', zone: 'R', area: { kind: 'brush', points: homes, radius: 22 } });
    sim.advance(2 * 1440 + 30);
    for (const v of [...sim.state.vehicles.values()]) sim.state.vehicles.delete(v.id);
    for (const s of sim.state.civics.values()) s.out = 0;
    sim.state.incidents.clear();
    return [...sim.state.buildings.values()]
      .filter((b) => b.state === BState.Active && b.pop > 0)
      .sort((a, b) => b.x - a.x);
  };
  return { sim, at, build, grow };
}

/** The town of a weekly challenge from before City Life, or of the week it came. */
const asWeek = (sim: Sim, week: number) => {
  const def = challengeFor(week);
  sim.state.options = { ...sim.state.options, challenge: def };
  sim.state.scenario = { id: def.id, start: 0, status: 'playing', stars: 0, end: -1, reason: '', held: [] };
};

describe('on one-way streets', () => {
  it('the coverage map shows how far the engine drives, and the block before a school has its places there', () => {
    const { sim, at, build, grow } = ring();
    build('firestation', 340);
    const school = build('primary', 400);
    const homes = grow();
    // The block before the station: sixty metres off, and most of the ring away for an engine.
    const near = homes[0]!;
    expect(near.covFire).toBeLessThan(0.3);
    const cover = () => {
      const { seg, s } = sim.buildingAccess(near)!;
      return coverageOnSegment(computeCoverage(sim), 'fire', seg, s, sim.net.curve(seg).length);
    };
    expect(cover()).toBeCloseTo(near.covFire, 2);
    // (In a challenge from before City Life it reads as it did.)
    asWeek(sim, LANDS_WEEK - 1);
    expect(cover()).toBeGreaterThan(0.8);
    asWeek(sim, LANDS_WEEK);
    expect(sim.schoolUse.get(school.id)).toBeGreaterThan(0);
    for (const b of homes) {
      const before = `${Math.round(school.x - b.x)} m before it`;
      expect(sim.serviceCoverageNear(b.x, at.z, 'education'), `cover ${before}`).toBeGreaterThan(0.5);
      expect(b.seat1, `places ${before}`).toBe(1);
    }
    // Made two-way again, the station covers them.
    for (const s of [...sim.state.net.segments.values()])
      if (s.oneway) sim.dispatch({ type: 'setOneWay', seg: s.id, dir: 0 });
    sim.advance(120);
    expect(near.covFire).toBeGreaterThan(0.8);
    for (const b of homes) if (b.pop > 0) expect(b.seat1).toBe(1);
  });
});
