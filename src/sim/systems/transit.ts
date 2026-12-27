import { JUNCTION, RAIL, TRAFFIC, TRAM, TRANSIT } from '../../data/balance';
import { HIGH } from '../../data/highStreet';
import { ROAD_TYPES } from '../../data/roads';
import { fail, ok, type CommandResult } from '../commands';
import type { Sim } from '../sim';
import { civicBuses, civicDef, civicOnline, type Civic } from '../world/civic';
import { RoadGraph, routeBetween, type Leg } from './graph';
import { DMath, formatInt } from '../dmath';
import { FERRY } from '../../data/waterLife';
import type { Vec2 } from '../geom';
import { ferryLines, ferryTrouble } from './ferries';
import { lifeForbids } from './scenario';

/**
 * Buses (DESIGN §3.8): the player places a depot and stops; each stop is served by the depot it
 * can reach soonest, and each depot runs its buses round one loop through its stops. Commuters
 * compare door-to-door times by car and by bus; riders leave their cars at home.
 */

export interface BusStop {
  id: number;
  x: number;
  z: number;
  seg: number;
  s: number;
  /** A tram stop (M20), on a road with tram track; bus stops otherwise. */
  tram?: true;
}

export interface TransitState {
  stops: Map<number, BusStop>;
  /** Riders per day on each depot's line at the last assignment round. */
  riders: Map<number, number>;
  /** Share of would-be riders who fit on each line (1 unless the buses are full). */
  load: Map<number, number>;
  /**
   * Trips a day on each ferry line by those with no road to take instead (City Life): people, and vans that
   * crossed or wanted to. Absent in a city where no ferry joins roads that are apart.
   */
  crossing?: Map<number, [number, number]>;
}

export function emptyTransit(): TransitState {
  return { stops: new Map(), riders: new Map(), load: new Map() };
}

/** Buses and trams run from a depot, trains between stations (M20), ferries between piers (City Life). */
export type TransitMode = 'bus' | 'tram' | 'train' | 'ferry';

export interface BusLine {
  mode: TransitMode;
  /** The depot (buses, trams), or the station or pier at one end of the line (trains, ferries). */
  depot: number;
  /** Stop ids in the order the buses visit them (station ids for trains). */
  stops: number[];
  /** Where each stop is, for walking to it. */
  stopPos: { x: number; z: number }[];
  /**
   * Trains shuttle along their line and back (a ride between two stations is the time between them,
   * either way); buses go round a loop.
   */
  shuttle: boolean;
  /** The whole loop from the depot through every stop and back (none for a ferry: it has `path`). */
  legs: Leg[];
  /** A ferry's way over the water from its first pier to its last (City Life), which never crosses land. */
  path?: Vec2[];
  /** Seconds from leaving the depot to reaching each stop. */
  stopTime: number[];
  /** Metres along `legs` to each stop (M20: where visible trams and trains call). */
  stopDist: number[];
  loopTime: number;
  buses: number;
  headway: number;
  /** Passengers per hour the line can carry past any point. */
  capacityPerHour: number;
}

const SNAP = 14;

/** The nearest road a stop can go on: any local road for buses, one with tram track for trams. */
function snapToRoad(
  sim: Sim,
  x: number,
  z: number,
  tram: boolean,
): { seg: number; s: number; x: number; z: number } | null {
  const hit = sim.net.nearestSegment({ x, z }, SNAP, (id) => {
    const seg = sim.net.segment(id);
    return tram ? !!seg.tram : ROAD_TYPES[seg.type].access && !seg.high;
  });
  return hit ? { seg: hit.seg, s: hit.s, x: hit.x, z: hit.z } : null;
}

type StopAt = Pick<BusStop, 'seg' | 's' | 'x' | 'z'>;

/**
 * A stop's place slid along its road, clear of the mouths of the streets, the railway or the roundabout at either
 * end of it: its shelter stood across a side street, between a level crossing's barriers or on the island's grass.
 */
function clearOfJunctions(sim: Sim, at: StopAt, tram: boolean): StopAt {
  if (lifeForbids(sim)) return at;
  const seg = sim.net.segment(at.seg);
  const curve = sim.net.curve(at.seg);
  // (Half a tram's platform, or a shelter and its sign, and a step more.)
  const own = tram ? 9 : 4;
  const taken = (id: number) => {
    const ring = sim.net.node(id).roundabout;
    if (ring) return ring + JUNCTION.ringWidth / 2 + ROAD_TYPES.street.sidewalk + own;
    const others = sim.net.segmentsAt(id).filter((x) => x !== at.seg);
    return others.length < 2 ? 0 : Math.max(...others.map((x) => sim.net.halfWidth(x))) + own;
  };
  // (Off a roundabout a short street may be all taken, and more: its end is as far as a stop can go.)
  const from = Math.min(curve.length, taken(seg.a));
  const to = Math.max(0, curve.length - taken(seg.b));
  // (Between two so near each other that there's no room, as far from both as it can be.)
  const s = from > to ? (from + to) / 2 : Math.max(from, Math.min(to, at.s));
  if (Math.abs(s - at.s) < 0.5) return at;
  const p = curve.pointAt(s);
  return { seg: at.seg, s, x: p.x, z: p.z };
}

export function placeStop(sim: Sim, x: number, z: number, dryRun: boolean, tram = false): CommandResult {
  const s = sim.state;
  const hit = snapToRoad(sim, x, z, tram);
  const near = sim.net.nearestSegment({ x, z }, SNAP);
  if (!tram && near && sim.net.segment(near.seg).high)
    return fail('Buses go round the High Street: put the stop at its end', { at: { x, z } });
  if (!hit)
    return fail(tram ? 'Tram stops go on a road with tram track' : 'Bus stops go beside a road', {
      at: { x, z },
    });
  const at = clearOfJunctions(sim, hit, tram);
  if (tram && !sim.isUnlocked(TRAM.unlockPopulation))
    return fail(`Trams unlock at ${formatInt(TRAM.unlockPopulation)} residents`, { at });
  // A tram stop can stand beside a bus stop (people change there), not beside another tram stop.
  for (const st of s.transit.stops.values())
    if (!!st.tram === tram && DMath.hypot(st.x - at.x, st.z - at.z) < 40)
      return fail('Too close to another stop', { at });
  if (TRANSIT.stopCost > s.treasury && !s.options.sandbox) return fail('Not enough money', { at });
  if (dryRun) return ok(TRANSIT.stopCost, { info: { x: at.x, z: at.z, seg: at.seg } });
  const stop: BusStop = {
    id: s.nextId++,
    x: at.x,
    z: at.z,
    seg: at.seg,
    s: at.s,
    ...(tram ? { tram: true } : {}),
  };
  s.transit.stops.set(stop.id, stop);
  sim.spend(TRANSIT.stopCost, 'transit');
  sim.transitChanged();
  return ok(TRANSIT.stopCost, { created: [stop.id] });
}

export function removeStop(sim: Sim, id: number, dryRun: boolean, refundShare = 0.25): CommandResult {
  const stop = sim.state.transit.stops.get(id);
  if (!stop) return fail('Nothing to bulldoze');
  const refund = Math.round(TRANSIT.stopCost * refundShare);
  if (dryRun) return ok(-refund, { info: { refund } });
  sim.state.transit.stops.delete(id);
  sim.earn(refund, 'refunds');
  sim.transitChanged();
  return ok(-refund, { info: { refund } });
}

/**
 * After the road network changes, stops follow their road (tram stops, its track) or go if it's gone. `putBack`: an
 * undo or a redo has just put them where they were, and there they stay, or it couldn't be taken back in its turn.
 */
export function relocateStops(sim: Sim, putBack = false): boolean {
  let changed = false;
  for (const st of [...sim.state.transit.stops.values()].sort((a, b) => a.id - b.id)) {
    const seg = sim.state.net.segments.get(st.seg);
    const stays = seg && (!st.tram || seg.tram) && sim.net.curve(st.seg).project({ x: st.x, z: st.z }).d < 1;
    const hit = stays ? st : snapToRoad(sim, st.x, st.z, !!st.tram);
    const at = hit && (putBack ? hit : clearOfJunctions(sim, hit, !!st.tram));
    if (at === st) continue;
    if (!at) sim.state.transit.stops.delete(st.id);
    else Object.assign(st, at);
    changed = true;
  }
  return changed;
}

/**
 * Seconds to drive a leg at rush-hour speeds; trams (M20) feel `share` of the road's congestion delay.
 */
function legSeconds(sim: Sim, l: Leg, peak: Float64Array, share = 1): number {
  const g = sim.graph();
  const seg = sim.state.net.segments.get(l.seg);
  if (!seg) return 0;
  const len = sim.net.curve(l.seg).length;
  const free = g.segSeconds.get(l.seg) ?? len / (ROAD_TYPES[seg.type].speed / 3.6);
  // The congested/free ratio of this segment, from the edge leaving `a`. (On a street one-way from b to a that
  // one can't be driven: it costs Infinity, busy or not, and the whole line's times came to NaN. A challenge
  // from before City Life keeps them.)
  const ia = g.index.get(seg.oneway === -1 && !lifeForbids(sim) ? seg.b : seg.a)!;
  let ratio = 1;
  for (let k = g.start[ia]!; k < g.start[ia + 1]!; k++)
    if (g.seg[k] === l.seg) {
      ratio = peak[k]! / Math.max(1e-6, g.cost[k]!);
      break;
    }
  return (Math.abs(l.s1 - l.s0) / Math.max(1e-6, len)) * free * (1 + (ratio - 1) * share);
}

/**
 * Roads and track a disaster has closed: nothing calls there until they are mended (a route leaves them out in
 * its middle, but starts and ends where it is told to). A challenge from before City Life was run without this.
 */
export function closedTo(sim: Sim): ReadonlySet<number> {
  return lifeForbids(sim) ? new Set() : sim.blockedSegments();
}

/** Every bus, tram (M20), train (M20) and ferry (City Life) line. A pure function of the network, depots, stops, funding and traffic. */
export function computeLines(sim: Sim): BusLine[] {
  return [...loopLines(sim, 'bus'), ...loopLines(sim, 'tram'), ...trainLines(sim), ...ferryLines(sim)];
}

/**
 * Every bus or tram depot's loop. Stops go to the depot that reaches them soonest; each loop visits
 * its stops nearest-first from the depot. Buses drive any road; trams keep to their track.
 */
function loopLines(sim: Sim, mode: 'bus' | 'tram'): BusLine[] {
  const s = sim.state;
  const tram = mode === 'tram';
  const closed = closedTo(sim);
  const depots = [...s.civics.values()]
    .filter((c) => (tram ? civicDef(c).tram : civicDef(c).transit) && c.access && civicOnline(c))
    // Trams leave the depot along the tracked road it faces.
    .filter((c) => !tram || !!s.net.segments.get(c.access!.seg)?.tram)
    .filter((c) => !closed.has(c.access!.seg))
    .sort((a, b) => a.id - b.id);
  const stops = [...s.transit.stops.values()]
    .filter((st) => !!st.tram === tram && !closed.has(st.seg))
    .sort((a, b) => a.id - b.id);
  if (!depots.length || stops.length < 2) return [];
  const g = tram ? sim.tramGraph() : sim.graph();
  const peak = sim.peakCosts();
  const share = tram ? TRAM.trafficShare : 1;
  const secs = (l: Leg) => legSeconds(sim, l, peak, share);
  const speed = (id: number) => (ROAD_TYPES[sim.net.segment(id).type].speed / 3.6) * 0.999;
  // (A challenge from before City Life keeps the lines its runs were recorded with.)
  const asRecorded = !!lifeForbids(sim);
  // Buses pick their way round the rush-hour traffic; trams follow the track.
  // (And round the High Street.)
  const shut = g.high?.shut;
  const cost = tram ? undefined : (k: number) => (shut?.has(g.seg[k]!) ? peak[k]! * HIGH.bus : peak[k]!);
  const route = (a: { seg: number; s: number }, b: { seg: number; s: number }) =>
    routeBetween(g, sim.net, a, b, speed, cost, Infinity, asRecorded);
  // A stop with no way back from it (one-way streets) is left out, as one with no way to it is: the loop couldn't be
  // closed, and one such stop ended the whole line. (Asked only of a depot about to have it: each is a search of its
  // own, and in a big city asking every depot of every stop took as long again as all the rest.)
  const comesBack = (st: BusStop, depot: number) =>
    !g.hasOneWay || asRecorded || !!route({ seg: st.seg, s: st.s }, s.civics.get(depot)!.access!);
  // Assign stops to depots by drive time.
  const byDepot = new Map<number, { stop: BusStop; depots: { id: number; t: number }[] }[]>();
  for (const st of stops) {
    const reach: { id: number; t: number }[] = [];
    for (const d of depots) {
      const legs = route(d.access!, { seg: st.seg, s: st.s });
      if (legs) reach.push({ id: d.id, t: legs.reduce((sum, l) => sum + secs(l), 0) });
    }
    if (!reach.length) continue;
    // (In an old challenge they are compared one by one, not taken from a sorted list: a time can be NaN there, which
    // has no place in one, and each browser would put it somewhere else.)
    const first = asRecorded
      ? reach.reduce((a, b) => (b.t < a.t ? b : a))
      : reach.sort((a, b) => a.t - b.t || a.id - b.id).find((x) => comesBack(st, x.id));
    if (!first) continue;
    const list = byDepot.get(first.id) ?? [];
    list.push({ stop: st, depots: reach });
    byDepot.set(first.id, list);
  }
  // A depot with one stop runs nothing, so it leaves that to the next soonest that has any: a second depot
  // built beside a stop took it off the line that called there. (The newest first: the old line stays as it was.)
  if (!asRecorded)
    for (const d of [...depots].reverse()) {
      const own = byDepot.get(d.id);
      if (own?.length !== 1) continue;
      const { stop, depots: reach } = own[0]!;
      const next = reach.find((x) => x.id !== d.id && byDepot.has(x.id) && comesBack(stop, x.id));
      if (!next) continue;
      byDepot.delete(d.id);
      const list = byDepot.get(next.id)!;
      list.push(own[0]!);
      list.sort((a, b) => a.stop.id - b.stop.id);
    }
  const dwell = tram ? TRAM.dwell : TRANSIT.dwell;
  const lines: BusLine[] = [];
  for (const d of depots) {
    const list = byDepot.get(d.id);
    if (!list || list.length < 2) continue;
    // Nearest-neighbour tour (straight-line) from the depot.
    const left = list.map((x) => x.stop);
    const order: BusStop[] = [];
    let cur = { x: d.x, z: d.z };
    while (left.length) {
      let bi = 0;
      let bd = Infinity;
      left.forEach((st, i) => {
        const dd = DMath.hypot(st.x - cur.x, st.z - cur.z);
        if (dd < bd - 1e-9) {
          bd = dd;
          bi = i;
        }
      });
      const next = left.splice(bi, 1)[0]!;
      order.push(next);
      cur = next;
    }
    const points = [d.access!, ...order.map((st) => ({ seg: st.seg, s: st.s })), d.access!];
    const legs: Leg[] = [];
    const stopTime: number[] = [];
    const stopDist: number[] = [];
    let t = 0;
    let dist = 0;
    let okLine = true;
    for (let i = 0; i + 1 < points.length; i++) {
      const part = route(points[i]!, points[i + 1]!);
      if (!part) {
        okLine = false;
        break;
      }
      for (const l of part) {
        legs.push(l);
        t += secs(l);
        dist += Math.abs(l.s1 - l.s0);
      }
      if (i < order.length) {
        stopTime.push(t);
        stopDist.push(dist);
        t += dwell;
      }
    }
    if (!okLine || t <= 0) continue;
    const def = civicDef(d);
    const fleet = tram ? def.tram!.trams : civicBuses(d);
    const funded = Math.max(1, Math.round(fleet * Math.min(1.25, sim.fundingEff('transit'))));
    const buses = tram ? Math.max(1, Math.min(funded, Math.floor(t / TRAM.minHeadway))) : funded;
    const seats = tram ? def.tram!.capacity : def.transit!.capacity;
    lines.push({
      mode,
      shuttle: false,
      depot: d.id,
      stops: order.map((st) => st.id),
      stopPos: order.map((st) => ({ x: st.x, z: st.z })),
      legs,
      stopTime,
      stopDist,
      loopTime: t,
      buses,
      headway: t / buses,
      capacityPerHour: (buses * seats * 3600) / t,
    });
  }
  return lines;
}

/**
 * Train lines (M20): the stations on each connected stretch of track run one line, shuttling from
 * the station at one end to the far end and back, calling at the others in order along the way.
 */
export function trainLines(sim: Sim): BusLine[] {
  const s = sim.state;
  const rg = sim.railGraph();
  const closed = closedTo(sim);
  const stations = [...s.civics.values()]
    .filter((c) => civicDef(c).rail && c.access && civicOnline(c) && s.net.segments.has(c.access.seg))
    .filter((c) => !closed.has(c.access!.seg))
    .sort((a, b) => a.id - b.id);
  if (stations.length < 2) return [];
  const groups = new Map<number, typeof stations>();
  for (const st of stations) {
    const comp = rg.componentOfNode(sim.net.segment(st.access!.seg).a);
    const list = groups.get(comp) ?? [];
    list.push(st);
    groups.set(comp, list);
  }
  const speed = (id: number) => (ROAD_TYPES[sim.net.segment(id).type].speed / 3.6) * RAIL.speedShare;
  const route = (a: { seg: number; s: number }, b: { seg: number; s: number }) =>
    routeBetween(rg, sim.net, a, b, speed);
  const seconds = (legs: Leg[]) =>
    legs.reduce((t, l) => t + Math.abs(l.s1 - l.s0) / Math.max(0.1, speed(l.seg)), 0);
  const out: BusLine[] = [];
  for (const group of [...groups.values()].sort((a, b) => a[0]!.id - b[0]!.id)) {
    if (group.length < 2) continue;
    // One end: the station farthest from the first; then every station in order of time from it.
    const from = (x: (typeof group)[number]) =>
      new Map(
        group.map((y) => {
          const r = x === y ? [] : route(x.access!, y.access!);
          return [y.id, r ? seconds(r) : Infinity] as const;
        }),
      );
    const t0 = from(group[0]!);
    const end = group.reduce((a, b) => (t0.get(b.id)! > t0.get(a.id)! ? b : a));
    const tEnd = from(end);
    const order = group
      .filter((x) => Number.isFinite(tEnd.get(x.id)!))
      .sort((a, b) => tEnd.get(a.id)! - tEnd.get(b.id)! || a.id - b.id);
    if (order.length < 2) continue;
    const legs: Leg[] = [];
    const stopTime: number[] = [0];
    const stopDist: number[] = [0];
    let t = RAIL.dwell;
    let dist = 0;
    for (let i = 0; i + 1 < order.length; i++) {
      const part = route(order[i]!.access!, order[i + 1]!.access!);
      if (!part) break;
      legs.push(...part);
      t += seconds(part);
      dist += part.reduce((d, l) => d + Math.abs(l.s1 - l.s0), 0);
      stopTime.push(t);
      stopDist.push(dist);
      t += RAIL.dwell;
    }
    if (stopTime.length < order.length) continue;
    const loopTime = 2 * t;
    const funded = Math.max(
      1,
      Math.round(
        order.reduce((n, x) => n + civicDef(x).rail!.trains, 0) * Math.min(1.25, sim.fundingEff('transit')),
      ),
    );
    const trains = Math.max(1, Math.min(funded, Math.floor(loopTime / RAIL.minHeadway)));
    const seats = civicDef(order[0]!).rail!.capacity;
    out.push({
      mode: 'train',
      shuttle: true,
      depot: order[0]!.id,
      stops: order.map((x) => x.id),
      stopPos: order.map((x) => ({ x: x.x, z: x.z })),
      legs,
      stopTime,
      stopDist,
      loopTime,
      buses: trains,
      headway: loopTime / trains,
      capacityPerHour: (trains * seats * 3600) / loopTime,
    });
  }
  return out;
}

/** Does a station share its track with another, were nothing on it damaged or under water? */
function stationOnTrack(sim: Sim, c: Civic): boolean {
  const g = sim.blockedSegments().size ? new RoadGraph(sim.net, undefined, 'rail') : sim.railGraph();
  const track = (x: Civic) => {
    const seg = x.access && sim.state.net.segments.get(x.access.seg);
    return seg ? g.componentOfNode(seg.a) : -1;
  };
  const own = track(c);
  return (
    own >= 0 && [...sim.state.civics.values()].some((x) => x !== c && civicDef(x).rail && track(x) === own)
  );
}

/** Why a depot, a station or a pier has no line, for its inspector and the transport advisor. */
export function noLineWhy(sim: Sim, c: Civic, mode: TransitMode): string | null {
  if (mode === 'ferry') return ferryTrouble(sim, c);
  const vehicles = { bus: 'buses', tram: 'trams', train: 'trains' }[mode];
  if (c.access && closedTo(sim).has(c.access.seg))
    return `The ${mode === 'train' ? 'track beside it' : 'road in front'} is closed: no ${vehicles} run until it is mended and dry.`;
  if (!civicOnline(c)) return `No ${vehicles} run until it is repaired and the water has gone down.`;
  if (mode === 'train')
    return stationOnTrack(sim, c)
      ? 'The next station or the track to it is being repaired or under water: trains run again once it is mended and dry.'
      : 'Build another station on track connected to this one to start a train line.';
  const tram = mode === 'tram';
  if (tram && !(c.access && sim.state.net.segments.get(c.access.seg)?.tram))
    return 'The road in front has no tram track: lay track on it (Roads → Tram track).';
  if ([...sim.state.transit.stops.values()].filter((s) => !!s.tram === tram).length < 2)
    return `Place at least two ${mode} stops on ${tram ? 'tram track' : 'roads'} this depot can reach to start a line.`;
  return `No ${mode} stops this depot can reach${tram ? ' along the track' : ''}${sim.graph().hasOneWay ? ' and come back from' : ''} (another depot may be nearer). It needs two of its own to run a line.`;
}

/** How much further than to a bus stop people walk, and the seconds a ride's comfort is worth to them. */
const WALK_FACTOR: Record<TransitMode, number> = {
  bus: 1,
  tram: TRAM.walkFactor,
  train: RAIL.walkFactor,
  ferry: FERRY.walkFactor,
};
const COMFORT: Record<TransitMode, number> = {
  bus: 0,
  tram: TRAM.bonus,
  train: RAIL.trainBonus,
  ferry: FERRY.bonus,
};

/** Stops within walking distance of each graph node: line index, stop index and walking seconds. */
export function stopsNearNodes(
  sim: Sim,
  lines: BusLine[],
): Map<number, { line: number; stop: number; walk: number }[]> {
  const g = sim.graph();
  // (The roads as built: a street closed for repairs can still be walked. Its nodes are the same.)
  const parts = lifeForbids(sim) ? null : sim.fullGraph();
  const out = new Map<number, { line: number; stop: number; walk: number }[]>();
  lines.forEach((line, li) => {
    // People walk further to a train or a tram (M20), or a ferry.
    const reach = TRANSIT.walkRadius * WALK_FACTOR[line.mode];
    line.stopPos.forEach((st, si) => {
      // Nobody walks over the sea: only along the roads the stop's own street is joined to. (A station stands
      // on its railway, which says nothing about the streets round it.)
      const id = line.stops[si]!;
      const seg =
        line.mode === 'train'
          ? undefined
          : (sim.state.transit.stops.get(id)?.seg ?? sim.state.civics.get(id)?.access?.seg);
      const on = seg === undefined || !parts ? -1 : parts.componentOfNode(sim.net.segment(seg).a);
      for (let n = 0; n < g.size; n++) {
        if (on >= 0 && parts!.component[n] !== on) continue;
        const node = sim.state.net.nodes.get(g.ids[n]!)!;
        const d = DMath.hypot(node.x - st.x, node.z - st.z);
        if (d > reach) continue;
        const list = out.get(n) ?? [];
        list.push({ line: li, stop: si, walk: (d * 1.3) / TRANSIT.walkSpeed });
        out.set(n, list);
      }
    });
  });
  return out;
}

/** Door-to-door seconds by bus (tram, train) between two nodes, the line and the stops used, or Infinity. */
export function busTime(
  lines: BusLine[],
  near: Map<number, { line: number; stop: number; walk: number }[]>,
  from: number,
  to: number,
): { t: number; line: number; a: number; b: number } {
  const a = near.get(from);
  const b = near.get(to);
  let best = { t: Infinity, line: -1, a: -1, b: -1 };
  if (!a || !b) return best;
  for (const x of a) {
    for (const y of b) {
      if (x.line !== y.line || x.stop === y.stop) continue;
      const line = lines[x.line]!;
      const ride = line.shuttle
        ? Math.abs(line.stopTime[y.stop]! - line.stopTime[x.stop]!)
        : (line.stopTime[y.stop]! - line.stopTime[x.stop]! + line.loopTime) % line.loopTime;
      const t = x.walk + line.headway / 2 + ride + y.walk - COMFORT[line.mode];
      if (t < best.t) best = { t, line: x.line, a: x.stop, b: y.stop };
    }
  }
  return best;
}

/** Share of commuters who take the bus given both door-to-door times. */
export function busShare(carSeconds: number, busSeconds: number, load: number): number {
  if (!Number.isFinite(busSeconds)) return 0;
  const x = (carSeconds + TRANSIT.carPenalty - busSeconds) / TRANSIT.shareScale;
  return (TRANSIT.maxShare * load) / (1 + DMath.exp(-x));
}

/**
 * Bus and tram passes a day add a little traffic along each line (they run all day, not at the peak);
 * trains run on their own track, and ferries on the water.
 */
export function busTraffic(lines: BusLine[], add: (seg: number, pcu: number) => void): void {
  for (const line of lines) {
    if (line.mode === 'train' || line.mode === 'ferry') continue;
    const passes = (18 * 3600) / line.headway;
    const pcu = (passes * (line.mode === 'tram' ? TRAM.pcu : TRANSIT.busPcu) * (1 / 18)) / TRAFFIC.peakShare;
    const segs = new Set(line.legs.map((l) => l.seg));
    for (const seg of [...segs].sort((a, b) => a - b)) add(seg, pcu);
  }
}
