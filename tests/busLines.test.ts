import { describe, expect, it } from 'vitest';
import { challengeFor, LANDS_WEEK } from '../src/data/challenges';
import type { Sim } from '../src/sim/sim';
import { routeBetween, type Leg } from '../src/sim/systems/graph';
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

/** The junction a leg starts (0) or ends (1) at. */
function endOf(sim: Sim, l: Leg, end: 0 | 1): number {
  const s = sim.state.net.segments.get(l.seg)!;
  return (end ? l.s1 : l.s0) < 1 ? s.a : s.b;
}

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

  it('go round the block to a stop they have passed, never back up the street', () => {
    const { sim, at, stop, oneWay } = blocks();
    placeAlong(sim, 'busdepot', at(80, -75));
    stop(240, -30);
    stop(240, -110);
    const seg = oneWay(240, -75, 240, -150);
    const way = sim.state.net.segments.get(seg)!.oneway!;
    const against = () => buses(sim)[0]!.legs.filter((l) => l.seg === seg && (l.s1 - l.s0) * way < 0);
    expect(buses(sim)[0]!.stops).toHaveLength(2);
    expect(against()).toEqual([]);
    // Turned round, the nearest is the first on the way still, or the bus goes round for it.
    oneWay(240, -75, 240, 0);
    expect(buses(sim)[0]!.stops).toHaveLength(2);
    expect(buses(sim)[0]!.legs.filter((l) => l.seg === seg && (l.s1 - l.s0) * -way < 0)).toEqual([]);
    // The way there is the street along the arrow, or the streets round the block, each on from the last.
    const drive = (s0: number, s1: number) =>
      routeBetween(
        sim.graph(),
        sim.net,
        { seg, s: s0 },
        { seg, s: s1 },
        () => 10,
        undefined,
        Infinity,
        false,
      )!;
    const [up, down] = way > 0 ? [100, 40] : [40, 100];
    expect(drive(up, down)).toEqual([{ seg, s0: up, s1: down }]);
    const round = drive(down, up);
    expect(round.length).toBeGreaterThan(3);
    expect([round[0]!.s0, round.at(-1)!.s1]).toEqual([down, up]);
    expect(round.filter((l) => l.seg === seg && (l.s1 - l.s0) * -way < 0)).toEqual([]);
    round.reduce((a, b) => (expect(endOf(sim, a, 1)).toBe(endOf(sim, b, 0)), b));
  });

  it('leave out a stop with no way back from it, and serve the rest', () => {
    const { sim, at, stop, line, oneWay } = blocks();
    line(240, -150, 240, -260);
    const depot = placeAlong(sim, 'busdepot', at(80, -75));
    const near = [stop(160, 0), stop(320, -150)];
    const far = stop(240, -220);
    expect(buses(sim)[0]!.stops).toHaveLength(3);
    // Up the dead end is allowed; back down it is not.
    oneWay(240, -220, 240, -260);
    const [left] = buses(sim);
    expect(left!.stops.slice().sort((a, b) => a - b)).toEqual(near);
    expect(left!.stops).not.toContain(far);
    expect(sim.civicDetails(depot)!.transit!.why).toBeNull();
    // With only that one and another left there is no line, and the depot's card says what is wrong.
    sim.dispatch({ type: 'bulldoze', target: { kind: 'stop', id: near[1]! } });
    expect(buses(sim)).toEqual([]);
    expect(sim.civicDetails(depot)!.transit!.why).toMatch(/come back from/);
    sim.dispatch({ type: 'undo' });
    inOldChallenge(sim);
    expect(buses(sim), 'as a run from before week 56 was played').toEqual([]);
  });

  it('(and so do trams along their track)', () => {
    const { sim, at, line, oneWay } = blocks();
    line(240, -150, 240, -260);
    for (const [x, z] of [
      [160, 0],
      [230, 0],
      [240, -75],
      [240, -220],
    ] as const)
      expect(sim.dispatch({ type: 'setTram', seg: at(x, z), on: true }).ok).toBe(true);
    placeAlong(sim, 'tramdepot', at(160, 0));
    const c = connectPoint(sim);
    const stops = [
      [120, 0],
      [240, -90],
      [240, -230],
    ].map(([x, z]) => {
      const r = sim.dispatch({ type: 'placeStop', x: c.x + x!, z: c.z + z!, tram: true });
      if (!r.ok) throw new Error(r.reason);
      return r.created![0]!;
    });
    const trams = () => sim.lines().filter((l) => l.mode === 'tram');
    expect(trams()[0]!.stops).toHaveLength(3);
    oneWay(240, -220, 240, -260);
    expect(trams()[0]!.stops).toEqual(stops.slice(0, 2));
  });
});

describe('streets a disaster has closed', () => {
  /** Break the street under a place for some hours, as a quake does. */
  const close = (sim: Sim, seg: number, hours: number) => {
    if (hours) sim.state.roadDamage.set(seg, hours);
    else sim.state.roadDamage.delete(seg);
    sim.roadsBlockedChanged();
  };

  it('have no buses on them: the line runs without their stops until they are mended', () => {
    const { sim, at, stop } = blocks();
    const depot = placeAlong(sim, 'busdepot', at(80, -75));
    const stops = [stop(160, 0), stop(320, -150), stop(400, -75)];
    const before = buses(sim)[0]!.stops;
    close(sim, at(400, -75), 12);
    const [line] = buses(sim);
    expect(line!.stops.slice().sort((a, b) => a - b)).toEqual(stops.slice(0, 2));
    expect(line!.legs.some((l) => l.seg === at(400, -75))).toBe(false);
    close(sim, at(400, -75), 0);
    expect(buses(sim)[0]!.stops).toEqual(before);
    // The street in front of the depot: no bus gets out, and its card says so.
    close(sim, at(80, -75), 12);
    expect(buses(sim)).toEqual([]);
    expect(sim.civicDetails(depot)!.transit!.why).toMatch(/closed/);
    inOldChallenge(sim);
    expect(buses(sim), 'as a run from before week 56 was played').toHaveLength(1);
  });

  it('(nor trams, with the track in them)', () => {
    const { sim, at } = blocks();
    const c = connectPoint(sim);
    for (const x of [40, 160]) sim.dispatch({ type: 'setTram', seg: at(x, 0), on: true });
    placeAlong(sim, 'tramdepot', at(160, 0));
    for (const x of [30, 120, 190])
      expect(sim.dispatch({ type: 'placeStop', x: c.x + x, z: c.z, tram: true }).ok).toBe(true);
    const trams = () => sim.lines().filter((l) => l.mode === 'tram');
    expect(trams()[0]!.stops).toHaveLength(3);
    close(sim, at(40, 0), 12);
    expect(trams()[0]!.stops).toHaveLength(2);
  });
});

describe('two bus depots', () => {
  /** One depot by the highway and its stops, then a second at the far end of town. */
  const town = (at: [number, number][]) => {
    const b = blocks();
    const first = placeAlong(b.sim, 'busdepot', b.at(80, -75));
    const stops = at.map(([x, z]) => b.stop(x, z));
    const before = buses(b.sim);
    expect(before.map((l) => l.depot)).toEqual([first]);
    const second = placeAlong(b.sim, 'busdepot', b.at(400, -75));
    return { ...b, first, second, stops, before };
  };
  const served = (sim: Sim) =>
    buses(sim)
      .flatMap((l) => l.stops)
      .sort((a, b) => a - b);

  it('a second one beside the only far stop leaves the line as it was', () => {
    for (const at of [
      [
        [30, 0],
        [400, -30],
      ],
      [
        [30, 0],
        [130, 0],
        [400, -30],
      ],
    ] as [number, number][][]) {
      const { sim, first, second, stops, before } = town(at);
      expect(served(sim)).toEqual(stops);
      expect(sim.civicDetails(second)!.transit!.why).toMatch(/two of its own/);
      expect(buses(sim)[0]).toMatchObject({ depot: first, stops: before[0]!.stops });
      inOldChallenge(sim);
      expect(served(sim)).toHaveLength(at.length - 1 > 1 ? at.length - 1 : 0);
    }
  });

  it('(in a challenge from before week 56 a depot with no timetable doesn’t confuse which is soonest)', () => {
    const { sim, at, stop } = blocks();
    const [, , last] = [80, 240, 400].map((x) => placeAlong(sim, 'busdepot', at(x, -75)));
    stop(400, -30);
    stop(340, -150);
    // (Every time from the one in the middle was NaN then: its street runs against the way it was drawn.)
    expect(sim.dispatch({ type: 'setOneWay', seg: at(240, -75), dir: -1 }).ok).toBe(true);
    inOldChallenge(sim);
    expect(buses(sim).map((l) => l.depot)).toEqual([last]);
  });

  it('(and runs its own line once it has two stops of its own)', () => {
    const { sim, first, second, stops } = town([
      [30, 0],
      [130, 0],
      [400, -30],
      [340, -150],
    ]);
    const lines = buses(sim);
    expect(lines.map((l) => l.depot)).toEqual([first, second]);
    expect(lines[0]!.stops).toEqual(expect.arrayContaining(stops.slice(0, 2)));
    expect(lines[1]!.stops).toEqual(expect.arrayContaining(stops.slice(2)));
  });

  it('a stop nearest one whose buses couldn’t come back goes to the one whose can', () => {
    const { sim, at, stop, line, oneWay } = blocks();
    line(400, -150, 400, -260);
    const first = placeAlong(sim, 'busdepot', at(80, -75));
    // The second one stands up a side street that runs only away from it.
    placeAlong(sim, 'busdepot', at(400, -205));
    const near = [stop(400, -120), stop(340, -150)];
    expect(buses(sim).map((l) => l.depot)).not.toContain(first);
    oneWay(400, -205, 400, -150);
    expect(buses(sim).map((l) => [l.depot, l.stops.slice().sort((a, b) => a - b)])).toEqual([[first, near]]);
  });
});
