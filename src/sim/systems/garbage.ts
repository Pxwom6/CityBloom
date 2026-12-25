import { POLICY_EFFECTS } from '../../data/policies';
import { GARBAGE } from '../../data/civic';
import { ZONE_R } from '../../data/zones';
import type { Sim } from '../sim';
import { BState, type Building } from '../world/buildings';
import { civicDef, civicOnline, civicTrucks, type Civic, type CollectionDay } from '../world/civic';
import { accrue } from './economy';
import { attachmentOf } from './commute';
import { Dijkstra, type RoadGraph } from './graph';
import { lifeForbids } from './scenario';
import {
  registerVehicleKind,
  roadEnds,
  route,
  sendHome,
  spawnVehicle,
  despawnVehicle,
  driveOn,
  type Vehicle,
} from './vehicles';
import { DMath } from '../dmath';

const dijkstra = new Dijkstra();

/** Garbage made per hour by a building. */
export function garbageRate(sim: Sim, b: Building): number {
  if (b.state !== BState.Active || b.pop <= 0) return 0;
  const k = sim.policyAt('recycling', b.x, b.z) ? POLICY_EFFECTS.recycling : 1;
  return (k * (b.zone === ZONE_R ? b.pop * GARBAGE.perResident : b.pop * GARBAGE.perJob[b.zone]!)) / 24;
}

/** Garbage the whole city makes a day (what the facility inspector and the Region panel both report). */
export function garbageMadePerDay(sim: Sim): number {
  let made = 0;
  for (const b of sim.state.buildings.values()) made += garbageRate(sim, b) * 24;
  return made;
}

export function garbageHour(sim: Sim): void {
  for (const b of sim.state.buildings.values()) {
    const r = garbageRate(sim, b);
    if (!r) continue;
    const before = b.garbage;
    if (before >= GARBAGE.maxPile) continue;
    b.garbage = Math.min(GARBAGE.maxPile, Math.round((b.garbage + r) * 1000) / 1000);
    if (before < GARBAGE.visible !== b.garbage < GARBAGE.visible) sim.markBuildingDirty(b.id);
  }
}

/** Trucks a facility can run at current funding (its own plus any extra it bought). */
export function trucksFor(sim: Sim, c: Civic): number {
  if (!civicDef(c).garbage) return 0;
  return Math.max(0, Math.round(civicTrucks(c) * sim.fundingEff('garbage')));
}

const emptyDay = (): CollectionDay => ({ units: 0, rounds: 0, ticks: 0, stops: 0 });

/** Start a new day's collection figures (at midnight, with the processed-today counters). */
export function rollCollectionDay(c: Civic): void {
  if (!civicDef(c).garbage) return;
  c.collection = { today: emptyDay(), last: c.collection?.today ?? emptyDay() };
}

/** The room a site has left: a landfill's for good, a plant's until midnight. */
function roomLeft(c: Civic): number {
  const g = civicDef(c).garbage!;
  if (g.storage !== undefined) return g.storage - c.stored;
  if (g.process !== undefined) return g.process - c.processedToday;
  return Infinity;
}

/** A site that takes no more: a landfill with no room worth a trip, a plant that has done its day’s work. */
export function garbageFull(c: Civic): boolean {
  return roomLeft(c) < GARBAGE.pickupMin;
}

/**
 * The room at a site for more than its trucks have on board already. They pick up no more than that: what a
 * neighbour's deal clears in a day had sent every truck out for a full load, and the rest was gone at the gate
 * of a full landfill. (No limit in the challenges from before City Life, whose runs were recorded so.)
 */
function roomForMore(sim: Sim, c: Civic): number {
  if (lifeForbids(sim)) return Infinity;
  let room = roomLeft(c);
  for (const v of sim.state.vehicles.values()) if (v.home === c.id && v.kind === 'garbage') room -= v.load;
  return room;
}

/**
 * Can a truck drive to a place and home again? Where there are one-way roads (M19) it may not: with no way home it
 * was gone from the road with its load as it set off back, and with no way there none set out and nobody said why.
 */
function thereAndBack(sim: Sim, g: RoadGraph, c: Civic): (at: { seg: number; s: number }) => boolean {
  if (!g.hasOneWay || lifeForbids(sim)) return () => true;
  const there = new Set<number>();
  const back = new Set<number>();
  dijkstra.run(g, roadEnds(sim, g, c.access!, 'out'), Infinity, (u) => !!there.add(u));
  dijkstra.runReverse(g, roadEnds(sim, g, c.access!, 'in'), Infinity, (u) => !!back.add(u), g.cost);
  return (at) =>
    at.seg === c.access!.seg ||
    (roadEnds(sim, g, at, 'in').some(({ node }) => there.has(node)) &&
      roadEnds(sim, g, at, 'out').some(({ node }) => back.has(node)));
}

/** Hourly: each facility sends free trucks to the fullest reachable buildings. */
export function dispatchGarbage(sim: Sim): void {
  const s = sim.state;
  const g = sim.graph();
  const targeted = new Set<number>();
  for (const v of s.vehicles.values()) if (v.kind === 'garbage') targeted.add(v.target);
  const facilities = [...s.civics.values()]
    .filter((c) => civicDef(c).garbage && c.access && civicOnline(c))
    .sort((a, b) => a.id - b.id);
  // Buildings worth a trip, and where they join the roads (worked out once, not per facility).
  const dirty: { b: Building; node: number }[] = [];
  for (const b of s.buildings.values()) {
    if (b.garbage < GARBAGE.pickupMin) continue;
    const att = attachmentOf(sim, g, b);
    if (att) dirty.push({ b, node: att.node });
  }
  for (const c of facilities) {
    let free = trucksFor(sim, c) - c.out;
    if (free <= 0 || roomLeft(c) <= 0) continue;
    // Less what the trucks on their way to a first pile are there to fetch.
    let room = roomForMore(sim, c);
    for (const v of s.vehicles.values())
      if (v.home === c.id && v.kind === 'garbage' && v.phase === 'out' && !v.load)
        room -= s.buildings.get(v.target)?.garbage ?? 0;
    const seg = s.net.segments.get(c.access!.seg);
    if (!seg) continue;
    const node = g.index.get(c.access!.s < sim.net.curve(seg.id).length / 2 ? seg.a : seg.b);
    if (node === undefined) continue;
    const reach = new Map<number, number>();
    dijkstra.run(g, [{ node, cost: 0 }], GARBAGE.range * 4, (u, cost) => {
      reach.set(u, cost);
      return true;
    });
    const cands: { b: Building; cost: number }[] = [];
    for (const { b, node } of dirty) {
      if (targeted.has(b.id)) continue;
      const cost = reach.get(node);
      if (cost === undefined) continue;
      cands.push({ b, cost });
    }
    if (!cands.length) continue;
    cands.sort((a, b) => b.b.garbage - a.b.garbage || a.cost - b.cost || a.b.id - b.b.id);
    const serves = thereAndBack(sim, g, c);
    for (const cand of cands) {
      if (free <= 0 || room < GARBAGE.pickupMin) break;
      if (targeted.has(cand.b.id)) continue;
      const acc = sim.buildingAccess(cand.b);
      if (!acc || !serves(acc)) continue;
      const legs = route(sim, c.access!, acc, 'garbage');
      if (!legs) continue;
      spawnVehicle(sim, 'garbage', c.id, cand.b.id, legs);
      room -= cand.b.garbage;
      targeted.add(cand.b.id);
      // Neighbours the truck will also serve aren't targeted separately this round.
      for (const id of sim.bldHash.queryPoint(cand.b.x, cand.b.z, GARBAGE.pickupRadius)) targeted.add(id);
      free--;
    }
  }
}

/**
 * A collection round: with room left in the truck, drive on to the nearest building nearby with
 * garbage that no other truck is heading for. One long drive from the landfill then serves many
 * stops instead of one (trucks had come back with a fifth of a load after hours on the road).
 */
function nextStop(sim: Sim, v: Vehicle): boolean {
  const s = sim.state;
  const home = s.civics.get(v.home);
  const here = s.buildings.get(v.target);
  if (!home || !here) return false;
  const cap = civicDef(home).garbage!.truckCapacity;
  if (v.load >= cap * GARBAGE.round.full || v.stops + 1 >= GARBAGE.round.stops) return false;
  if (roomForMore(sim, home) < GARBAGE.pickupMin) return false;
  const taken = new Set<number>();
  for (const o of s.vehicles.values()) if (o.kind === 'garbage' && o.id !== v.id) taken.add(o.target);
  const near = sim.bldHash
    .queryPoint(here.x, here.z, GARBAGE.round.radius)
    .map((id) => s.buildings.get(id)!)
    .filter((b) => b && b.garbage >= GARBAGE.pickupMin && !taken.has(b.id))
    .map((b) => ({ b, d: DMath.hypot(b.x - here.x, b.z - here.z) }))
    .sort((a, b) => a.d - b.d || a.b.id - b.b.id);
  const oneWay = sim.graph().hasOneWay && !lifeForbids(sim);
  for (const { b } of near.slice(0, 4)) {
    const acc = sim.buildingAccess(b);
    if (oneWay && acc && home.access && !route(sim, acc, home.access, 'garbage')) continue; // (no way home from there)
    if (acc && driveOn(sim, v, b.id, acc)) {
      v.stops++;
      return true;
    }
  }
  return false;
}

/** Is a building within reach of a garbage facility that still has room? (for maps and mood) */
export function garbageCovered(sim: Sim): Set<number> {
  const s = sim.state;
  const g = sim.graph();
  const covered = new Set<number>();
  for (const c of s.civics.values()) {
    if (!civicDef(c).garbage || !c.access || garbageFull(c) || !civicOnline(c)) continue;
    const seg = s.net.segments.get(c.access.seg);
    if (!seg) continue;
    const node = g.index.get(c.access.s < sim.net.curve(seg.id).length / 2 ? seg.a : seg.b);
    if (node === undefined) continue;
    const reach = new Set<number>();
    dijkstra.run(g, [{ node, cost: 0 }], GARBAGE.range * 4, (u) => {
      reach.add(u);
      return true;
    });
    const serves = thereAndBack(sim, g, c);
    for (const b of s.buildings.values()) {
      const att = attachmentOf(sim, g, b);
      if (att && reach.has(att.node) && serves(sim.buildingAccess(b)!)) covered.add(b.id);
    }
  }
  return covered;
}

registerVehicleKind('garbage', {
  arrive(sim, v) {
    const s = sim.state;
    const home = s.civics.get(v.home);
    const cap = home
      ? Math.min(civicDef(home).garbage!.truckCapacity, v.load + Math.max(0, roomForMore(sim, home)))
      : 0;
    const target = s.buildings.get(v.target);
    const near = target ? sim.bldHash.queryPoint(target.x, target.z, GARBAGE.pickupRadius) : [];
    const list = near
      .map((id) => s.buildings.get(id)!)
      .filter((b) => b && b.garbage > 0)
      .sort((a, b) =>
        a.id === v.target ? -1 : b.id === v.target ? 1 : b.garbage - a.garbage || a.id - b.id,
      );
    for (const b of list) {
      const take = Math.min(b.garbage, cap - v.load);
      if (take <= 0) break;
      const before = b.garbage;
      b.garbage = Math.round((b.garbage - take) * 1000) / 1000;
      v.load = Math.round((v.load + take) * 1000) / 1000;
      if (before >= GARBAGE.visible && b.garbage < GARBAGE.visible) sim.markBuildingDirty(b.id);
    }
    v.phase = 'work';
    v.wait = 12;
  },
  workDone(sim, v) {
    if (!nextStop(sim, v)) sendHome(sim, v);
  },
  home(sim, v) {
    const c = sim.state.civics.get(v.home);
    if (c) {
      const g = civicDef(c).garbage!;
      c.collection ??= { today: emptyDay(), last: emptyDay() };
      const day = c.collection.today;
      day.units = Math.round((day.units + v.load) * 1000) / 1000;
      day.rounds++;
      day.ticks += sim.state.tick - v.born;
      day.stops += v.stops + 1;
      if (g.storage !== undefined) c.stored = Math.min(g.storage, c.stored + v.load);
      else {
        c.processedToday += v.load;
        if (g.revenuePerUnit) accrue(sim, 'trade', v.load * g.revenuePerUnit);
      }
    }
    despawnVehicle(sim, v);
  },
});
