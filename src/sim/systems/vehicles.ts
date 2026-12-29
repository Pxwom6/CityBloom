import { snowFactor } from '../../data/climate';
import { HIGH } from '../../data/highStreet';
import { ROAD_TYPES, isRail } from '../../data/roads';
import { VEHICLE_SPEED_SCALE } from '../../data/civic';
import type { Curve, Vec2 } from '../geom';
import type { Sim } from '../sim';
import { routeBetween, type Leg, type RoadGraph } from './graph';

export type VehicleKind = 'garbage' | 'fire' | 'police' | 'ambulance' | 'bus' | 'plough';

/** A dispatched service vehicle driving along road legs. DESIGN §3.7. */
export interface Vehicle {
  id: number;
  kind: VehicleKind;
  /** Civic building it belongs to. */
  home: number;
  /** Building (or incident) it is heading for. */
  target: number;
  legs: Leg[];
  leg: number;
  /** Metres driven along the current leg. */
  t: number;
  phase: 'out' | 'work' | 'back';
  load: number;
  /** Ticks left working on site. */
  wait: number;
  /** Incident this vehicle answers (0 if none). */
  ref: number;
  /** Tick it set out, and stops made on this trip so far (garbage rounds). */
  born: number;
  stops: number;
}

export function segSpeed(sim: Sim, segId: number): number {
  const seg = sim.state.net.segments.get(segId);
  if (!seg) return 10;
  return ((ROAD_TYPES[seg.type].speed / 3.6) * sim.congestionFactor(segId)) / snowFactor(seg.snow);
}

/**
 * Snow ploughs (M22) work at four times a service vehicle's pace and aren't slowed by the snow they
 * clear: a snowfall lasts hours of the compressed calendar, and at the usual pace a plough would
 * clear a street or two before it melted.
 */
const PLOUGH_PACE = 4;

function speedOf(sim: Sim, kind: VehicleKind, segId: number): number {
  if (kind !== 'plough') return segSpeed(sim, segId);
  return segSpeed(sim, segId) * snowFactor(sim.state.net.segments.get(segId)?.snow) * PLOUGH_PACE;
}

/** Those sent out to a call. */
const ON_CALL: ReadonlySet<VehicleKind> = new Set(['fire', 'police', 'ambulance']);

export function route(
  sim: Sim,
  from: { seg: number; s: number },
  to: { seg: number; s: number },
  kind?: VehicleKind,
  /** It may only set out this way along its street (1: to the street's end), and round the block to a place behind it. */
  faces: 1 | -1 | 0 = 0,
): Leg[] | null {
  const costs = sim.congestedCosts();
  const g = sim.graph();
  // (Along the High Street go those who are called there, or whom it saves time on a call: `HIGH.round`.)
  const shut = kind && ON_CALL.has(kind) ? undefined : g.high?.shut;
  const { net } = sim;
  const roads = !faces
    ? net
    : {
        segment: (id: number) => (id === from.seg ? { ...net.segment(id), oneway: faces } : net.segment(id)),
        curve: (id: number) => net.curve(id),
      };
  const way = (backs: boolean) =>
    routeBetween(
      g,
      roads,
      from,
      to,
      (id) => segSpeed(sim, id),
      shut?.size ? (k) => (shut.has(g.seg[k]!) ? costs[k]! * HIGH.round : costs[k]!) : (k) => costs[k]!,
      Infinity,
      backs,
    );
  // To a place behind on the same one-way street engines, patrol cars and ambulances go round the block, and back
  // up it, against the arrows, only where there is no way round. (Garbage trucks do as they always have, and so
  // does everyone in a challenge from before City Life, whose runs were recorded so.)
  if (faces) return way(false);
  const round = from.seg === to.seg && !!kind && ON_CALL.has(kind) && !sim.asRecorded;
  return (round ? way(false) : null) ?? way(true);
}

/**
 * The ends of the road a place is on, as graph nodes, each with the seconds between it and the place: those to
 * leave by (`out`) or to come in by (`in`), which on a one-way road (M19) is one of the two.
 */
export function roadEnds(
  sim: Sim,
  g: RoadGraph,
  at: { seg: number; s: number },
  way: 'out' | 'in' | 'either',
  speed = segSpeed(sim, at.seg),
): { node: number; cost: number }[] {
  const seg = sim.state.net.segments.get(at.seg);
  if (!seg) return [];
  const runs = way === 'either' ? 0 : (seg.oneway ?? 0) * (way === 'out' ? 1 : -1);
  const a = g.index.get(seg.a);
  const b = g.index.get(seg.b);
  const ends: { node: number; cost: number }[] = [];
  if (a !== undefined && runs !== 1) ends.push({ node: a, cost: at.s / speed });
  if (b !== undefined && runs !== -1)
    ends.push({ node: b, cost: (sim.net.curve(seg.id).length - at.s) / speed });
  return ends;
}

/** Total length of a route in metres. */
export function routeLength(legs: Leg[]): number {
  return legs.reduce((s, l) => s + Math.abs(l.s1 - l.s0), 0);
}

/** Ticks a service vehicle takes to drive a route at today's speeds. */
export function driveTicks(sim: Sim, kind: VehicleKind, legs: Leg[]): number {
  return legs.reduce(
    (t, l) => t + Math.abs(l.s1 - l.s0) / (VEHICLE_SPEED_SCALE * speedOf(sim, kind, l.seg)),
    0,
  );
}

export interface VehicleHandlers {
  arrive(sim: Sim, v: Vehicle): void;
  workDone(sim: Sim, v: Vehicle): void;
  home(sim: Sim, v: Vehicle): void;
  /** Called as the vehicle reaches the end of each leg (snow ploughs clear the road behind them). */
  passed?(sim: Sim, v: Vehicle, seg: number): void;
}

const handlers = new Map<VehicleKind, VehicleHandlers>();
export function registerVehicleKind(kind: VehicleKind, h: VehicleHandlers): void {
  handlers.set(kind, h);
}

export function spawnVehicle(
  sim: Sim,
  kind: VehicleKind,
  home: number,
  target: number,
  legs: Leg[],
): Vehicle {
  const v: Vehicle = {
    id: sim.state.nextId++,
    kind,
    home,
    target,
    legs,
    leg: 0,
    t: 0,
    phase: 'out',
    load: 0,
    wait: 0,
    ref: 0,
    born: sim.state.tick,
    stops: 0,
  };
  sim.state.vehicles.set(v.id, v);
  const c = sim.state.civics.get(home);
  if (c) c.out++;
  sim.markVehiclesDirty();
  return v;
}

export function despawnVehicle(sim: Sim, v: Vehicle): void {
  sim.state.vehicles.delete(v.id);
  const c = sim.state.civics.get(v.home);
  if (c) c.out = Math.max(0, c.out - 1);
  sim.markVehiclesDirty();
}

/**
 * The way on from where it stands. Between the tables of the High Street nobody turns round: it drives on the way it faces,
 * to the next corner. Where that leads nowhere it turns at the end, where there is room for it (`HIGH.turn`).
 */
function onward(
  sim: Sim,
  v: Vehicle,
  at: { seg: number; s: number },
  to: { seg: number; s: number },
): Leg[] | null {
  const leg = v.legs[Math.min(v.leg, v.legs.length - 1)];
  const faces = leg?.seg === at.seg && sim.graph().high?.shut.has(at.seg) ? Math.sign(leg.s1 - leg.s0) : 0;
  if (!faces) return route(sim, at, to, v.kind);
  const on = route(sim, at, to, v.kind, faces as 1 | -1);
  if (on) return on;
  const { turn } = HIGH;
  const s = faces > 0 ? Math.max(at.s, sim.net.curve(at.seg).length - turn.at) : Math.min(at.s, turn.at);
  const back = route(sim, { seg: at.seg, s }, to, v.kind);
  return back && s !== at.s ? [{ seg: at.seg, s0: at.s, s1: s }, ...back] : back;
}

/** Send a vehicle on from where it is to a new destination (phase 'out'); false if there's no route. */
export function driveOn(sim: Sim, v: Vehicle, target: number, to: { seg: number; s: number }): boolean {
  const at = currentPoint(sim, v);
  const legs = at ? onward(sim, v, at, to) : null;
  if (!legs) return false;
  v.legs = legs;
  v.leg = 0;
  v.t = 0;
  v.phase = 'out';
  v.target = target;
  sim.markVehiclesDirty();
  return true;
}

/** Send a vehicle back to its home building from wherever it is. */
export function sendHome(sim: Sim, v: Vehicle): void {
  const home = sim.state.civics.get(v.home);
  const at = currentPoint(sim, v);
  const legs = home?.access && at ? (onward(sim, v, at, home.access) ?? backOut(sim, v, home.access)) : null;
  if (!legs) {
    despawnVehicle(sim, v);
    return;
  }
  v.legs = legs;
  v.leg = 0;
  v.t = 0;
  v.phase = 'back';
  sim.markVehiclesDirty();
}

/**
 * The way home from the end of one-way streets that lead nowhere: back out as it came, against the arrows, as far
 * as the first junction with a way home from it. (Engines and patrol cars had vanished at the door they were
 * called to.) Null where it didn't set out from home, or in a challenge from before City Life.
 */
function backOut(sim: Sim, v: Vehicle, home: { seg: number; s: number }): Leg[] | null {
  const at = currentPoint(sim, v);
  if (!at || sim.asRecorded || !v.legs.every((l) => sim.state.net.segments.has(l.seg))) return null;
  const out: Leg[] = [];
  for (let i = Math.min(v.leg, v.legs.length - 1), s = at.s; i >= 0; i--) {
    const l = v.legs[i]!;
    out.push({ seg: l.seg, s0: s, s1: l.s0 });
    const before = v.legs[i - 1];
    if (!before) return l.seg === home.seg && Math.abs(l.s0 - home.s) < 1 ? out : null;
    s = before.s1;
    const on = route(sim, { seg: before.seg, s }, home, v.kind);
    if (on) return [...out, ...on];
  }
  return null;
}

function currentPoint(sim: Sim, v: Vehicle): { seg: number; s: number } | null {
  const l = v.legs[Math.min(v.leg, v.legs.length - 1)];
  if (!l || !sim.state.net.segments.has(l.seg)) return null;
  const dir = l.s1 >= l.s0 ? 1 : -1;
  return { seg: l.seg, s: l.s0 + dir * Math.min(v.t, Math.abs(l.s1 - l.s0)) };
}

/** Where each service vehicle is, and how the roads on their ways lay: some may be gone when it is asked. */
export interface Underway {
  at: Map<number, { seg: number; s: number }>;
  roads: Map<number, Curve>;
}

/** Where every service vehicle is, before a command (or its undo) that may change the roads under it. */
export function underway(sim: Sim): Underway {
  const { segments } = sim.state.net;
  const out: Underway = { at: new Map(), roads: new Map() };
  for (const v of sim.state.vehicles.values()) {
    const at = currentPoint(sim, v);
    if (!at) continue;
    out.at.set(v.id, at);
    for (const { seg } of v.legs)
      if (!out.roads.has(seg) && segments.has(seg)) out.roads.set(seg, sim.net.curve(seg));
  }
  return out;
}

/** A vehicle whose road was split is put on the piece no farther off than this (m), or is gone. */
const NEW_ROAD = 12;

/**
 * The roads have changed. Whoever had one on its way that has other pieces now (split where a street joins it,
 * or put back whole by an undo) looks for the way again from where it is to where it was going: engines had
 * turned back from fires with the road before them open, and lorries lost their loads. (One taken up for good
 * turns them back as it always has: `stepVehicles`.)
 */
export function driveOnAsBuilt(sim: Sim, was: Underway): void {
  const { segments } = sim.state.net;
  const road = (p: Vec2, r: number) =>
    sim.net.nearestSegment(p, r, (seg) => !isRail(segments.get(seg)!.type));
  const pieces = new Map<number, boolean>();
  /** Does a road lie yet where one lay? */
  const inPieces = (seg: number): boolean => {
    let there = pieces.get(seg);
    if (there === undefined) {
      const curve = was.roads.get(seg);
      pieces.set(seg, (there = !!curve && !!road(curve.pointAt(curve.length / 2), 1)));
    }
    return there;
  };
  for (const [id, { seg, s }] of was.at) {
    const v = sim.state.vehicles.get(id);
    if (!v || v.legs.every((l) => segments.has(l.seg))) continue;
    if (!v.legs.every((l) => segments.has(l.seg) || inPieces(l.seg))) continue;
    const at = road(was.roads.get(seg)!.pointAt(s), NEW_ROAD);
    if (!at) continue; // (`stepVehicles` takes it off the road.)
    const l = v.legs[Math.min(v.leg, v.legs.length - 1)]!;
    // (A metre of road behind it, so that it faces the way it did.)
    const dir = l.s1 >= l.s0 ? 1 : -1;
    const s0 = at.s - dir;
    const on = s0 >= 0 && s0 <= sim.net.curve(at.seg).length;
    v.legs = [{ seg: at.seg, s0: on ? s0 : at.s + dir, s1: at.s }];
    v.leg = 0;
    v.t = 1;
    sim.markVehiclesDirty();
    if (v.phase === 'work') continue;
    const to = v.phase === 'out' ? goalOf(sim, v) : null;
    if (!to || !driveOn(sim, v, v.target, to)) sendHome(sim, v);
  }
}

/** Where a vehicle on its way out is going: a building's front, or half way along the road it is to plough. */
function goalOf(sim: Sim, v: Vehicle): { seg: number; s: number } | null {
  if (v.kind === 'plough')
    return sim.state.net.segments.has(v.target)
      ? { seg: v.target, s: sim.net.curve(v.target).length / 2 }
      : null;
  const b = sim.state.buildings.get(v.target);
  return b ? sim.buildingAccess(b) : null;
}

/**
 * A vehicle has come to a junction, and the next road on its way has been closed since it set out (a flood, an
 * earthquake): it looks for another way. Where there is none it goes on through, as it always has.
 */
function goRound(sim: Sim, v: Vehicle): boolean {
  const next = v.legs[v.leg];
  if (!next || v.leg >= v.legs.length - 1 || !sim.blockedSegments().has(next.seg) || sim.asRecorded)
    return false;
  const { seg, s1 } = v.legs[v.leg - 1]!;
  const to = v.phase === 'out' ? goalOf(sim, v) : sim.state.civics.get(v.home)?.access;
  const legs = to ? route(sim, { seg, s: s1 }, to, v.kind) : null;
  if (!legs) return false;
  v.legs = legs;
  v.leg = 0;
  v.t = 0;
  sim.markVehiclesDirty();
  return true;
}

/** Move every vehicle one tick along its legs. */
export function stepVehicles(sim: Sim): void {
  for (const v of [...sim.state.vehicles.values()]) {
    if (v.phase === 'work') {
      if (--v.wait <= 0) handlers.get(v.kind)?.workDone(sim, v);
      continue;
    }
    // Roads can vanish under a vehicle (bulldozed): reroute or give up.
    if (v.legs.some((l) => !sim.state.net.segments.has(l.seg))) {
      if (v.phase === 'back') despawnVehicle(sim, v);
      else sendHome(sim, v);
      continue;
    }
    let budget = 0;
    while (v.leg < v.legs.length) {
      const l = v.legs[v.leg]!;
      if (budget === 0) budget = VEHICLE_SPEED_SCALE * speedOf(sim, v.kind, l.seg);
      const len = Math.abs(l.s1 - l.s0);
      const left = len - v.t;
      if (budget < left) {
        v.t += budget;
        budget = -1;
        break;
      }
      budget -= left;
      handlers.get(v.kind)?.passed?.(sim, v, l.seg);
      v.leg++;
      v.t = 0;
      if (goRound(sim, v) || budget <= 0) {
        budget = -1;
        break;
      }
    }
    if (v.leg >= v.legs.length) {
      v.leg = v.legs.length - 1;
      v.t = Math.abs(v.legs[v.leg]!.s1 - v.legs[v.leg]!.s0);
      const h = handlers.get(v.kind);
      if (v.phase === 'out') h?.arrive(sim, v);
      else h?.home(sim, v);
      sim.markVehiclesDirty();
    }
  }
}
