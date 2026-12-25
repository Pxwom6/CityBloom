import { describe, expect, it } from 'vitest';
import { challengeFor, LANDS_WEEK } from '../src/data/challenges';
import { SERVICES } from '../src/data/civic';
import type { Vec2 } from '../src/sim/geom';
import type { Sim } from '../src/sim/sim';
import { dispatch, type Incident } from '../src/sim/systems/incidents';
import { driveTicks, spawnVehicle, route, type Vehicle, type VehicleKind } from '../src/sim/systems/vehicles';
import { BState, type Building } from '../src/sim/world/buildings';
import { connectPoint, newSim, placeAlong, road } from './helpers';

/** Service vehicles on their way: roads that change under them, which one goes, and how it drives there. */

/** A long street, a service building near its start and homes by its end. */
function farHomes(def: string, long = 1000): { sim: Sim; at: Vec2; home: Building; station: number } {
  const sim = newSim({ disasters: false });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 1_000_000 });
  const at = connectPoint(sim);
  const [street] = road(sim, [at, { x: at.x + long, z: at.z }]).created!;
  const station = placeAlong(sim, def, street!);
  const homes = [
    { x: at.x + long - 140, z: at.z + 20 },
    { x: at.x + long - 40, z: at.z + 20 },
  ];
  sim.dispatch({ type: 'zone', zone: 'R', area: { kind: 'brush', points: homes, radius: 30 } });
  for (const u of ['wind', 'pump', 'septic']) placeAlong(sim, u, street!);
  sim.advance(2 * 1440);
  for (const v of sim.state.vehicles.values()) sim.state.civics.get(v.home)!.out--;
  sim.state.vehicles.clear();
  sim.state.incidents.clear();
  const home = [...sim.state.buildings.values()]
    .filter((b) => b.state === BState.Active && b.pop > 0)
    .sort((a, b) => b.x - a.x)[0]!;
  return { sim, at, home, station };
}

const vehicle = (sim: Sim, kind: VehicleKind, home: Building): Vehicle | undefined =>
  [...sim.state.vehicles.values()].find((v) => v.kind === kind && v.target === home.id);

const x = (sim: Sim, v: Vehicle): number => {
  const l = v.legs[v.leg]!;
  return sim.net.curve(l.seg).pointAt(l.s0 + Math.sign(l.s1 - l.s0) * v.t).x;
};

/** A street joined to the long one, `along` it, and whether it was built. */
const join = (sim: Sim, at: Vec2, along: number) =>
  road(sim, [
    { x: at.x + along, z: at.z },
    { x: at.x + along, z: at.z - 90 },
  ]);

describe('which station answers', () => {
  it('is the nearest by road, however far along the street it stands and whichever was built first', () => {
    const { sim, home } = farHomes('firestation');
    const acc = sim.buildingAccess(home)!;
    const seg = sim.state.net.segments.get(acc.seg)!;
    const len = sim.net.curve(seg.id).length;
    // Two more on the stretch before the home's, which end at the same junction: far from it, then near it.
    const joint = acc.s < len / 2 ? seg.a : seg.b;
    const before = [...sim.state.net.segments.values()].find(
      (s) => s.id !== seg.id && (s.a === joint || s.b === joint),
    );
    expect(before ?? seg).toBeDefined();
    const street = (before ?? seg).id;
    const first = placeAlong(sim, 'firestation', street);
    const second = placeAlong(sim, 'firestation', street);
    const third = placeAlong(sim, 'firestation', street);
    sim.advance(120);
    for (const v of sim.state.vehicles.values()) sim.state.civics.get(v.home)!.out--;
    sim.state.vehicles.clear();
    const ticks = (id: number) =>
      driveTicks(sim, 'fire', route(sim, sim.state.civics.get(id)!.access!, acc)!);
    const near = [first, second, third].sort((a, b) => ticks(a) - ticks(b));
    expect(ticks(near[2]!) - ticks(near[0]!)).toBeGreaterThan(10);
    // Its engines go first, then the next one's.
    const sent: number[] = [];
    for (let v; (v = dispatch(sim, 'fire', 'fire', home.id));) sent.push(v.home);
    const farthest = sent.map(ticks);
    expect(farthest).toEqual([...farthest].sort((a, b) => a - b));
    expect(sent[0]).toBe(near[0]);
  });
});

describe('a road that changes under a service vehicle', () => {
  it('an engine drives on to the fire when a street joins the road before it, and the home is saved', () => {
    const { sim, at, home } = farHomes('firestation');
    sim.dispatch({ type: 'cheat', cheat: 'ignite', id: home.id });
    const engine = vehicle(sim, 'fire', home)!;
    sim.advance(200);
    const was = x(sim, engine);
    join(sim, at, 700);
    sim.step();
    expect(engine.phase).toBe('out');
    expect(x(sim, engine) - was, 'no farther than a tick’s drive').toBeLessThan(5);
    expect(x(sim, engine)).toBeGreaterThan(was);
    // The very road it is on, this time, and then that street taken back again.
    join(sim, at, was - at.x + 40);
    sim.advance(5);
    expect(engine.phase).toBe('out');
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    sim.advance(5);
    expect(sim.state.vehicles.get(engine.id)).toBe(engine);
    expect(engine.phase).toBe('out');
    for (let i = 0; i < 600 && home.fire > 0; i++) sim.step();
    expect(home.state).not.toBe(BState.Rubble);
    expect(home.fire).toBe(0);
  });

  it('a patrol car gets to the crime, one at work stays there, and one with nowhere left to go drives home', () => {
    const { sim, at, home } = farHomes('police', 700);
    const crime = (): Incident => {
      const inc: Incident = {
        id: sim.state.nextId++,
        kind: 'crime',
        building: home.id,
        deadline: sim.tick + SERVICES.crimeWindow,
        responder: 0,
      };
      sim.state.incidents.set(inc.id, inc);
      inc.responder = dispatch(sim, 'police', 'police', home.id, inc.id)!.id;
      return inc;
    };
    const inc = crime();
    const car = vehicle(sim, 'police', home)!;
    sim.advance(100);
    join(sim, at, 400);
    sim.events = [];
    for (let i = 0; i < 500 && car.phase === 'out'; i++) sim.step();
    expect(sim.events).toContainEqual({ kind: 'crimeStopped', id: inc.building });
    // While it stands there the road beside it is split.
    expect(car.phase).toBe('work');
    const was = x(sim, car);
    join(sim, at, was - at.x - 30);
    expect(x(sim, car)).toBeCloseTo(was, 0);
    for (let i = 0; i < 40 && car.phase === 'work'; i++) sim.step();
    expect(sim.state.vehicles.get(car.id)?.phase).toBe('back');
    // The home it is called to goes while it is on its way.
    crime();
    const next = [...sim.state.vehicles.values()].find((v) => v.kind === 'police' && v.id !== car.id)!;
    sim.advance(100);
    sim.dispatch({ type: 'bulldoze', target: { kind: 'building', id: home.id } });
    join(sim, at, 500);
    expect(sim.state.vehicles.get(next.id)?.phase).toBe('back');
  });

  it('a garbage truck drives home with its load', () => {
    const { sim, at, home, station } = farHomes('landfill');
    const site = sim.state.civics.get(station)!;
    const truck = spawnVehicle(
      sim,
      'garbage',
      station,
      home.id,
      route(sim, site.access!, sim.buildingAccess(home)!)!,
    );
    truck.load = 300;
    truck.stops = 20;
    for (let i = 0; i < 900 && truck.phase !== 'back'; i++) sim.step();
    expect(truck.phase).toBe('back');
    const load = truck.load;
    join(sim, at, 600);
    const buried = site.stored;
    for (let i = 0; i < 900 && sim.state.vehicles.has(truck.id); i++) sim.step();
    expect(site.stored - buried).toBeGreaterThanOrEqual(load);
  });

  it('a fire is answered while the last engine is still on its way home', () => {
    const { sim, home } = farHomes('firestation');
    sim.dispatch({ type: 'cheat', cheat: 'ignite', id: home.id });
    const engine = vehicle(sim, 'fire', home)!;
    engine.phase = 'back';
    sim.advance(61);
    expect(
      [...sim.state.vehicles.values()].filter((v) => v.kind === 'fire' && v.phase === 'out'),
    ).toHaveLength(1);
  });

  it('in a challenge from before City Life they turn back, as its runs were recorded', () => {
    const { sim, at, home } = farHomes('firestation');
    const challenge = { ...challengeFor(LANDS_WEEK - 1), limits: [] };
    sim.state.options.challenge = challenge;
    sim.state.scenario = {
      id: challenge.id,
      start: sim.tick,
      status: 'playing',
      stars: 0,
      end: -1,
      reason: '',
      held: [],
    };
    sim.dispatch({ type: 'cheat', cheat: 'ignite', id: home.id });
    const engine = vehicle(sim, 'fire', home)!;
    sim.advance(200);
    join(sim, at, 700);
    sim.step();
    expect(engine.phase).toBe('back');
  });
});
