import { describe, expect, it } from 'vitest';
import { challengeFor, LANDS_WEEK } from '../src/data/challenges';
import { CIVIC, SERVICES } from '../src/data/civic';
import type { Vec2 } from '../src/sim/geom';
import type { Sim } from '../src/sim/sim';
import { advise } from '../src/sim/systems/advisors';
import { garbageCovered } from '../src/sim/systems/garbage';
import { callAmbulance, dispatch, type Incident } from '../src/sim/systems/incidents';
import { computeCoverage, coverageOnSegment } from '../src/sim/systems/services';
import { route, sendHome, spawnVehicle, stepVehicles, type Vehicle } from '../src/sim/systems/vehicles';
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

/** Does it drive by the arrows all the way? */
const byTheArrows = (sim: Sim, v: Vehicle) =>
  v.legs.every((l) => (l.s1 - l.s0) * (sim.state.net.segments.get(l.seg)!.oneway ?? 0) >= 0);

const metres = (v: Vehicle) => v.legs.reduce((n, l) => n + Math.abs(l.s1 - l.s0), 0);

/** The town of a weekly challenge from before City Life, or of the week it came. */
const asWeek = (sim: Sim, week: number) => {
  const def = challengeFor(week);
  sim.state.options = { ...sim.state.options, challenge: def };
  sim.state.scenario = { id: def.id, start: 0, status: 'playing', stars: 0, end: -1, reason: '', held: [] };
};

describe('on one-way streets', () => {
  it('the ambulance comes from the clinic up the road, not from the one just past the home', () => {
    const { sim, build, grow } = ring();
    // (The older of the two, which went by its lower number.)
    const past = build('clinic', 330);
    const up = build('clinic', 140);
    const home = grow()[0]!;
    const call = (): Vehicle | undefined => {
      const inc: Incident = {
        id: sim.state.nextId++,
        kind: 'emergency',
        building: home.id,
        deadline: sim.tick + SERVICES.emergencyWindow,
        responder: 0,
      };
      sim.state.incidents.set(inc.id, inc);
      callAmbulance(sim, inc);
      return sim.state.vehicles.get(inc.responder);
    };
    const v = call()!;
    expect(v.home).toBe(up.id);
    expect(metres(v)).toBeLessThan(200);
    expect(byTheArrows(sim, v)).toBe(true);
    // In a challenge from before City Life they go as its runs were recorded: by the old way of choosing.
    asWeek(sim, LANDS_WEEK - 1);
    up.out = 0;
    expect(dispatch(sim, 'health', 'ambulance', home.id)!.home).toBe(past.id);
    asWeek(sim, LANDS_WEEK);
    past.out = 0;
    expect(dispatch(sim, 'health', 'ambulance', home.id)!.home).toBe(up.id);
  });

  it('an engine called to a home behind its station goes round the block, not up the street against the arrows', () => {
    const { sim, build, grow } = ring();
    const station = build('firestation', 230);
    const homes = grow();
    const street = station.access!.seg;
    const behind = homes.find((b) => {
      const a = sim.buildingAccess(b)!;
      return a.seg === street && (station.access!.s - a.s) * sim.state.net.segments.get(street)!.oneway! > 20;
    })!;
    sim.dispatch({ type: 'cheat', cheat: 'ignite', id: behind.id });
    const engine = [...sim.state.vehicles.values()].find((v) => v.target === behind.id)!;
    expect(byTheArrows(sim, engine)).toBe(true);
    expect(metres(engine)).toBeGreaterThan(1000);
    // With no way round there is nothing for it.
    const back = [...sim.state.net.segments.values()].find((s) => {
      const m = sim.net.curve(s.id).pointAt(sim.net.curve(s.id).length / 2);
      return s.oneway && Math.abs(m.x - (connectPoint(sim).x + 660)) < 2;
    })!;
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id: back.id } }).ok).toBe(true);
    sim.state.vehicles.clear();
    station.out = 0;
    const up = dispatch(sim, 'fire', 'fire', behind.id)!;
    expect(up.legs).toHaveLength(1);
    expect(metres(up)).toBeLessThan(200);
  });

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

  it('no garbage truck sets out where it has no way home, and the advisor says so', () => {
    const { sim, at, grow } = ring();
    // A street that only leads away from the landfill.
    const r = sim.dispatch({
      type: 'buildRoad',
      road: 'street',
      points: [
        { x: at.x - 30, z: at.z + 200 },
        { x: at.x - 30, z: at.z },
      ],
      oneway: true,
    });
    if (!r.ok) throw new Error(r.reason);
    const spur = r.created![0]!;
    let landfill: Civic | undefined;
    for (let s = 104; s < 150 && !landfill; s += 6)
      for (const side of [1, -1] as const) {
        const pose = roadsidePose(sim.net, spur, s, side, CIVIC.get('landfill')!.d);
        const made = sim.dispatch({ type: 'placeBuilding', def: 'landfill', ...pose });
        if (made.ok) landfill = sim.state.civics.get(made.created![0]!);
        if (made.ok) break;
      }
    expect(landfill).toBeDefined();
    const homes = grow(520);
    expect(homes.length).toBeGreaterThan(5);
    for (const b of homes) b.garbage = 60;
    const waiting = () => homes.reduce((n, b) => n + b.garbage, 0);
    const was = waiting();
    sim.advance(6 * 60);
    expect(waiting(), 'nothing vanishes').toBeGreaterThanOrEqual(was);
    expect(garbageCovered(sim).size).toBe(0);
    const says = () => advise(sim).find((a) => /garbage/i.test(a.title))?.text;
    expect(says()).toMatch(/can’t reach them/);
    expect(says()).toMatch(/one-way/);
    // The other way about they can't set out at all, and it says so too.
    expect(sim.dispatch({ type: 'setOneWay', seg: spur, dir: -1 }).ok).toBe(true);
    sim.advance(60);
    expect([...sim.state.vehicles.values()].filter((v) => v.kind === 'garbage')).toEqual([]);
    expect(garbageCovered(sim).size).toBe(0);
    expect(says()).toMatch(/can’t reach them/);
    // Both ways, they come and fetch it (a long way round).
    expect(sim.dispatch({ type: 'setOneWay', seg: spur, dir: 0 }).ok).toBe(true);
    sim.advance(36 * 60);
    expect(landfill!.stored).toBeGreaterThan(100);
  });

  it('an engine called down a one-way street that leads nowhere backs out of it and drives home', () => {
    const play = (week?: number) => {
      const { sim, at, build, grow } = ring();
      const station = build('firestation', 300);
      const [home] = grow();
      const spur = sim.dispatch({
        type: 'buildRoad',
        road: 'street',
        points: [
          { x: at.x + 600, z: at.z },
          { x: at.x + 760, z: at.z },
        ],
        oneway: true,
      });
      if (!spur.ok) throw new Error(spur.reason);
      const seg = sim.net.nearestSegment({ x: at.x + 700, z: at.z }, 5)!.seg;
      if (week) asWeek(sim, week);
      const v = spawnVehicle(
        sim,
        'fire',
        station.id,
        home!.id,
        route(sim, station.access!, { seg, s: 140 }, 'fire')!,
      );
      expect(byTheArrows(sim, v)).toBe(true);
      const end = v.legs[v.legs.length - 1]!;
      expect(end).toMatchObject({ seg, s1: 140 });
      v.leg = v.legs.length - 1;
      v.t = Math.abs(end.s1 - end.s0);
      sendHome(sim, v);
      return { sim, v, station, end };
    };
    const { sim, v, station, end } = play();
    expect(sim.state.vehicles.has(v.id), 'still on the road').toBe(true);
    expect(v.phase).toBe('back');
    expect(v.legs[0]).toEqual({ seg: end.seg, s0: end.s1, s1: end.s0 });
    // Only out of the dead end is it against the arrows; the rest is by them.
    expect(byTheArrows(sim, { ...v, legs: v.legs.slice(1) })).toBe(true);
    expect(v.legs[v.legs.length - 1]!.seg).toBe(station.access!.seg);
    expect(station.out).toBe(1);
    for (let t = 0; t < 1440 && sim.state.vehicles.has(v.id); t++) sim.advance(1);
    expect(station.out).toBe(0);
    // (A challenge from before City Life plays as it was recorded.)
    const old = play(LANDS_WEEK - 1);
    expect(old.sim.state.vehicles.has(old.v.id)).toBe(false);
  });
});

describe('a road closed while they are on their way', () => {
  /** A block with a fire station west of it and a home east of it: two ways round, the south one shorter. */
  const play = (week?: number) => {
    const sim = newSim({ disasters: false });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 1_000_000 });
    const c = connectPoint(sim);
    const p = (x: number, z: number) => ({ x: c.x + x, z: c.z + z });
    road(sim, [c, p(220, 0)], 'street');
    road(sim, [p(220, 0), p(500, 0)], 'street');
    road(sim, [p(500, 0), p(720, 0)], 'street');
    const round = [p(220, 0), p(220, -120), p(500, -120), p(500, 0)];
    for (let k = 0; k < 3; k++) road(sim, [round[k]!, round[k + 1]!], 'street');
    const on = (x: number) => sim.net.nearestSegment(p(x, 0), 5)!;
    const pose = roadsidePose(sim.net, on(40).seg, on(40).s, 1, CIVIC.get('firestation')!.d);
    const made = sim.dispatch({ type: 'placeBuilding', def: 'firestation', ...pose });
    if (!made.ok) throw new Error(made.reason);
    const station = sim.state.civics.get(made.created![0]!)!;
    for (const x of [90, 120, 150, 180]) {
      const def = x < 140 ? 'wind' : x < 170 ? 'pump' : 'septic';
      for (const side of [1, -1] as const) {
        const q = roadsidePose(sim.net, on(x).seg, on(x).s, side, CIVIC.get(def)!.d);
        if (sim.dispatch({ type: 'placeBuilding', def, ...q }).ok) break;
      }
    }
    sim.dispatch({
      type: 'zone',
      zone: 'R',
      area: { kind: 'brush', points: [p(640, 20), p(700, 20)], radius: 22 },
    });
    sim.advance(2 * 1440);
    const home = [...sim.state.buildings.values()].find((b) => b.state === BState.Active)!;
    if (week) asWeek(sim, week);
    const v = dispatch(sim, 'fire', 'fire', home.id)!;
    const shut = on(360).seg;
    expect(v.legs.some((l) => l.seg === shut)).toBe(true);
    /** Drives on until it stands at the door (or is gone), and says whether it drove along the closed street. */
    const drive = () => {
      let along = false;
      let there = false;
      for (let t = 0; t < 900 && sim.state.vehicles.has(v.id) && !there; t++) {
        stepVehicles(sim);
        along ||= v.legs[v.leg]?.seg === shut && v.t > 1;
        there = v.phase !== 'out' || v.leg >= v.legs.length;
      }
      return { along, there };
    };
    return { sim, v, shut, drive, station, home };
  };

  it('is gone round by an engine that has not come to it yet, out and back', () => {
    const { sim, shut, drive } = play();
    sim.state.roadDamage.set(shut, 500);
    sim.roadsBlockedChanged();
    expect(drive()).toEqual({ along: false, there: true });
  });

  it('is driven through, as ever, where there is no way round, and in a challenge from before City Life', () => {
    const lone = play();
    const around = [...lone.sim.state.net.segments.values()].find(
      (s) =>
        Math.abs(
          lone.sim.net.curve(s.id).pointAt(lone.sim.net.curve(s.id).length / 2).z -
            (connectPoint(lone.sim).z - 120),
        ) < 3,
    )!;
    for (const id of [lone.shut, around.id]) lone.sim.state.roadDamage.set(id, 500);
    lone.sim.roadsBlockedChanged();
    expect(lone.drive()).toEqual({ along: true, there: true });
    const old = play(LANDS_WEEK - 1);
    old.sim.state.roadDamage.set(old.shut, 500);
    old.sim.roadsBlockedChanged();
    expect(old.drive()).toEqual({ along: true, there: true });
  });
});
