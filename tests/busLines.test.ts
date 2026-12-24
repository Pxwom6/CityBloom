import { describe, expect, it } from 'vitest';
import { challengeFor, LANDS_WEEK } from '../src/data/challenges';
import type { Sim } from '../src/sim/sim';
import type { BusLine } from '../src/sim/systems/transit';
import { TICKS_PER_MONTH } from '../src/sim/time';
import { connectPoint, newSim, placeAlong, road } from './helpers';
import { twoDistricts } from './trafficTown';

/**
 * Two blocks of streets by the highway: an avenue east, three streets north off it and one along their far
 * ends. `at` finds the road through a place, so that a test can say which it means.
 */
function blocks() {
  const sim = newSim();
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
  const c = connectPoint(sim);
  const line = (x0: number, z0: number, x1: number, z1: number, type: 'street' | 'avenue' = 'street') =>
    road(
      sim,
      [
        { x: c.x + x0, z: c.z + z0 },
        { x: c.x + x1, z: c.z + z1 },
      ],
      type,
    );
  line(0, 0, 440, 0, 'avenue');
  for (const x of [80, 240, 400]) line(x, 0, x, -150);
  line(80, -150, 400, -150);
  const at = (x: number, z: number) => sim.net.nearestSegment({ x: c.x + x, z: c.z + z }, 6)!.seg;
  const stop = (x: number, z: number): number => {
    const r = sim.dispatch({ type: 'placeStop', x: c.x + x, z: c.z + z });
    if (!r.ok) throw new Error(r.reason);
    return r.created![0]!;
  };
  /** One way along the road through (x, z), towards (tx, tz). */
  const oneWay = (x: number, z: number, tx: number, tz: number) => {
    const seg = at(x, z);
    const b = sim.state.net.nodes.get(sim.state.net.segments.get(seg)!.b)!;
    const a = sim.state.net.nodes.get(sim.state.net.segments.get(seg)!.a)!;
    const d = (n: { x: number; z: number }) => Math.hypot(n.x - c.x - tx, n.z - c.z - tz);
    const r = sim.dispatch({ type: 'setOneWay', seg, dir: d(b) < d(a) ? 1 : -1 });
    if (!r.ok) throw new Error(r.reason);
    return seg;
  };
  return { sim, c, at, stop, oneWay, line };
}

const buses = (sim: Sim): BusLine[] => sim.lines().filter((l) => l.mode === 'bus');

/** The city plays a weekly challenge from before week 56: its runs were recorded by the rules of then. */
function inOldChallenge(sim: Sim): void {
  const def = challengeFor(LANDS_WEEK - 1);
  sim.state.options.challenge = def;
  sim.state.scenario = { id: def.id, start: 0, status: 'playing', stars: 0, end: -1, reason: '', held: [] };
  sim.transitChanged();
}

describe('bus lines on one-way streets', () => {
  it('run to a timetable whichever way the street runs', () => {
    for (const dir of [1, -1] as const) {
      const { sim, at, stop } = blocks();
      placeAlong(sim, 'busdepot', at(80, -75));
      stop(160, 0);
      stop(320, -150);
      const seg = at(160, 0);
      expect(sim.dispatch({ type: 'setOneWay', seg, dir }).ok).toBe(true);
      const [line] = buses(sim);
      expect(line!.legs.some((l) => l.seg === seg)).toBe(true);
      expect(line!.loopTime, `one way ${dir}`).toBeGreaterThan(30);
      expect(line!.headway).toBeGreaterThan(5);
      expect(line!.capacityPerHour).toBeGreaterThan(0);
    }
  });

  it('keep their riders when a street on the way is made one-way', () => {
    const sim = newSim();
    const t = twoDistricts(sim, 'street');
    t.bypass();
    t.buses();
    sim.advance(3 * TICKS_PER_MONTH);
    const riders = () => [...sim.state.transit.riders.values()].reduce((a, b) => a + b, 0);
    expect(riders()).toBeGreaterThan(300);
    const way = sim.lines()[0]!.legs.find((l) => l.seg === t.link)!;
    const seg = sim.state.net.segments.get(t.link)!;
    // (Drawn from west to east: -1 is against the way it was drawn.)
    expect(seg.oneway).toBeUndefined();
    expect(way).toBeDefined();
    expect(sim.dispatch({ type: 'setOneWay', seg: t.link, dir: -1 }).ok).toBe(true);
    sim.advance(TICKS_PER_MONTH);
    expect(riders()).toBeGreaterThan(150);
  });

  it('(a challenge from before week 56 keeps the times its runs were recorded with)', () => {
    const { sim, at, stop } = blocks();
    placeAlong(sim, 'busdepot', at(80, -75));
    stop(160, 0);
    stop(320, -150);
    sim.dispatch({ type: 'setOneWay', seg: at(160, 0), dir: -1 });
    inOldChallenge(sim);
    expect(buses(sim)[0]!.loopTime).toBeNaN();
  });
});
