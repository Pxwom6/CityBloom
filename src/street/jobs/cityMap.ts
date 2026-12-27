import { roadAt } from '../../client/roadAt';
import type { ClientWorld } from '../../client/world';
import { ZONED_DEFS } from '../../data/buildings';
import { CIVIC } from '../../data/civic';
import { ROAD_TYPES, isRail, type RoadTypeId } from '../../data/roads';
import { ZONE_C, ZONE_R } from '../../data/zones';
import type { BuildingData, CivicData } from '../../sim/protocol';
import { Dijkstra, RoadGraph, type Leg } from '../../sim/systems/graph';
import { hourShare } from '../../sim/systems/traffic';
import { BState } from '../../sim/world/buildings';
import { INNER, RoadShape } from '../../render/roadShape';
import { nameInSentence } from '../../ui/warWords';
import type { Roll, Stop } from './types';

/** What a careful thumb drives along each kind of road, corners and traffic in it (m/s; `streetJobs.test.ts`). */
const PACE: Record<RoadTypeId, number> = {
  ...{ dirt: 8, street: 11, avenue: 12, boulevard: 13, ramp: 12, motorway: 20, highway: 20 },
  ...{ rail: 1, mainline: 1 },
};
/** A road as full as it can be is driven this much slower (its queues), and how full one is before it is felt at all. */
const JAM = { slow: 1.1, from: 0.35, full: 1.2 };
/** How far over the land a road and a pavement are drawn (m; `roadStyle.ts`). */
const ROAD_UP = 0.2;
const WALK_UP = 0.34;
/** Seconds a junction costs. */
const JUNCTION = 1.6;
/** To turn about in the road: with the other lane empty, and with it as full as it can be. */
const ROUND = { free: 5, full: 40 };
/** Coming at a place from the wrong side of a road too wide to cross (s). */
const FAR_SIDE = 25;
/** Points along a route are this far apart (m). */
const EVERY = 2.5;

/** A way over the roads, as the arrows are laid along it. */
export interface Route {
  /** x, y, z of points `EVERY` metres apart. */
  pts: Float32Array;
  metres: number;
  seconds: number;
}

/** How far everything is from one place, over the roads. */
export interface Reach {
  from: { seg: number; s: number };
  /** Seconds from there to a stop; Infinity when there is no way. */
  seconds(to: Stop): number;
  metres(to: Stop): number;
}

/** "the clock tower"; a name of its own goes without ("Sunfield Commons"). */
function called(name: string): string {
  const said = nameInSentence(name);
  return said === name && / /.test(name) ? name : `the ${said}`;
}

interface On {
  seg: number;
  s: number;
  d: number;
}

/**
 * The player's own roads as the jobs use them: what can be driven to from where, how long it takes, and the kerb in
 * front of any building. It reads the page's copy of the city and is worked out anew when the roads change.
 */
export class CityMap {
  private graph!: RoadGraph;
  private readonly search = new Dijkstra();
  readonly shape: RoadShape;
  private seen = '';
  /** Roads nobody can drive on now: damaged, under water, or the High Street. */
  private closed = new Set<number>();

  constructor(
    readonly world: ClientWorld,
    /** The town's traffic, if there is a street full of it to look at. */
    private readonly movers: readonly { x: number; z: number; heading: number }[] = [],
  ) {
    this.shape = new RoadShape(world, (seg, s, x, z) => world.roadHeight(seg, s, x, z) + ROAD_UP);
    this.refresh();
  }

  /** True if the roads have changed since last asked. */
  refresh(): boolean {
    const { world } = this;
    const { damaged, flooded } = world.disasters;
    const seen = `${world.roadsVersion}/${damaged.join()}/${flooded.join()}`;
    if (seen === this.seen) return false;
    this.seen = seen;
    this.closed = new Set([...damaged, ...flooded, ...world.closedToCars()]);
    this.shape.refresh();
    this.graph = new RoadGraph(world.net, this.closed);
    return true;
  }

  /** May cars drive here at all? */
  drivable = (id: number): boolean => {
    const seg = this.world.netState.segments.get(id);
    return !!seg && !isRail(seg.type) && !this.closed.has(id);
  };
  /** A road people live on: somebody can stand at its kerb. */
  private kerbed = (id: number): boolean =>
    this.drivable(id) &&
    ROAD_TYPES[this.world.netState.segments.get(id)!.type].access &&
    !this.world.deck(id);

  on(x: number, z: number, within = 60, y?: number): On | null {
    return roadAt(this.world, { x, y, z }, within, this.drivable);
  }

  /** What one stands on at a spot, as it is drawn: a road, the pavement beside it, or the land. */
  top(x: number, z: number): number {
    const { world } = this;
    const on = this.on(x, z, 24);
    const land = Math.max(0, world.ground.h(x, z));
    if (!on) return land;
    const type = ROAD_TYPES[world.netState.segments.get(on.seg)!.type];
    if (on.d <= type.width / 2) return world.roadHeight(on.seg, on.s, x, z) + ROAD_UP;
    return on.d <= type.width / 2 + type.sidewalk ? world.roadHeight(on.seg, on.s, x, z) + WALK_UP : land;
  }

  // Places --------------------------------------------------------------------------------------------

  /** A place `s` metres along a road, by the kerb on that side of it. */
  kerb(seg: number, s: number, side: 1 | -1): Omit<Stop, 'kind' | 'id' | 'name'> {
    const { net, netState } = this.world;
    const road = netState.segments.get(seg)!;
    const type = ROAD_TYPES[road.type];
    const curve = net.curve(seg);
    // (Clear of the junctions, where the road has room for it.)
    const clear = Math.min(11, curve.length / 2);
    const at = Math.max(clear, Math.min(curve.length - clear, s));
    const p = curve.pointAt(at);
    const t = curve.tangentAt(at);
    const off = (m: number) => ({ x: p.x - t.z * m * side, z: p.z + t.x * m * side });
    const stop = off(Math.max(1.5, type.width / 2 - 2));
    const stand = off(type.width / 2 + Math.max(0.7, type.sidewalk * 0.45));
    return {
      ...{ seg, s: at, side, street: road.name ?? null, x: stop.x, z: stop.z, r: type.width >= 14 ? 9 : 7.5 },
      ...{ px: stand.x, pz: stand.z, faces: Math.atan2(p.z - stand.z, p.x - stand.x) },
    };
  }

  /** The kerb in front of a building, or null where no road runs past it (or it isn't one to visit). */
  stopAt(id: number): Stop | null {
    const { buildings, civics } = this.world;
    const b = buildings.get(id);
    if (b) {
      if (b.state !== BState.Active) return null;
      const def = ZONED_DEFS.get(b.def);
      const at = this.front(b, b.d * 4, 14);
      if (!def || !at) return null;
      const kind = b.zone === ZONE_R ? 'home' : b.zone === ZONE_C ? 'shop' : 'work';
      return { ...at, kind, id, name: called(def.name) };
    }
    const c = civics.get(id);
    const def = c && CIVIC.get(c.def);
    if (!c || !def || c.stage !== undefined || c.damage || c.flooded) return null;
    const at = this.front(c, def.d / 2, 18);
    return at && { ...at, kind: 'civic', id, name: called(def.name) };
  }

  private front(o: BuildingData | CivicData, deep: number, within: number) {
    const yaw = -o.angle + (o.side === 1 ? Math.PI : 0);
    const f = { x: o.x - Math.sin(yaw) * (deep + 1), z: o.z - Math.cos(yaw) * (deep + 1) };
    const hit = this.world.net.nearestSegment(f, within, this.kerbed);
    if (!hit) return null;
    const curve = this.world.net.curve(hit.seg);
    const p = curve.pointAt(hit.s);
    const t = curve.tangentAt(hit.s);
    const side = (o.x - p.x) * -t.z + (o.z - p.z) * t.x >= 0 ? 1 : -1;
    return this.kerb(hit.seg, hit.s, side);
  }

  /** Is a place still there as it was, with a road past it? */
  stands(s: Stop): boolean {
    if (s.kind === 'street') return this.kerbed(s.id);
    const now = this.stopAt(s.id);
    return !!now && Math.hypot(now.x - s.x, now.z - s.z) < 12;
  }

  /** A place along any named street, for a town with hardly a building. */
  streetStop(seg: number, roll: Roll): Stop | null {
    const road = this.world.netState.segments.get(seg);
    if (!road?.name || !this.kerbed(seg)) return null;
    const long = this.world.net.curve(seg).length;
    const at = this.kerb(seg, long * (0.2 + 0.6 * roll()), roll() < 0.5 ? 1 : -1);
    return { ...at, kind: 'street', id: seg, name: road.name };
  }

  /** The middle of a road, as a place (whether it can be reached at all). */
  middle(seg: number): Stop {
    const road = this.world.netState.segments.get(seg)!;
    const at = this.kerb(seg, this.world.net.curve(seg).length / 2, road.oneway === -1 ? -1 : 1);
    return { ...at, kind: 'street', id: seg, name: road.name ?? '' };
  }

  // Ways ----------------------------------------------------------------------------------------------

  private readonly cost = (k: number): number => {
    const g = this.graph;
    if (g.cost[k] === Infinity) return Infinity;
    return g.length[k]! / this.pace(g.seg[k]!) + JUNCTION;
  };

  /** As fast as one gets along a road at this hour: the arrows go round a jam if that is quicker. */
  private pace(seg: number): number {
    return PACE[this.world.netState.segments.get(seg)!.type] / (1 + JAM.slow * this.jam(seg));
  }

  /** How full a road is at this hour, from 0 (nothing to notice) to 1. */
  private jam(seg: number): number {
    const vc = this.world.segVC(seg, hourShare(this.world.displayTick));
    return Math.max(0, Math.min(1, (vc - JAM.from) / (JAM.full - JAM.from)));
  }

  /** What it takes to turn about on a road: with a queue in the other lane it is quicker round the block. */
  private about(on: On, heading: number | null): number {
    const p = this.world.net.curve(on.seg).pointAt(on.s);
    let coming = 0;
    if (heading !== null)
      for (const m of this.movers)
        if (Math.hypot(m.x - p.x, m.z - p.z) < 20 && Math.cos(m.heading - heading) < -0.7) coming++;
    const full = Math.max(this.jam(on.seg), Math.min(1, coming / 4));
    return ROUND.free + (ROUND.full - ROUND.free) * full;
  }

  /** Setting out along a road from the middle of it: its two ends, and what each costs. */
  private sources(on: On, heading: number | null): { node: number; cost: number }[] {
    const seg = this.world.netState.segments.get(on.seg)!;
    const curve = this.world.net.curve(on.seg);
    const v = this.pace(on.seg);
    const t = curve.tangentAt(on.s);
    const fwd = heading === null ? 0 : Math.cos(heading) * t.x + Math.sin(heading) * t.z;
    const about = this.about(on, heading);
    const out: { node: number; cost: number }[] = [];
    if (seg.oneway !== -1)
      out.push({
        node: this.graph.index.get(seg.b)!,
        cost: (curve.length - on.s) / v + (fwd < -0.3 ? about : 0),
      });
    if (seg.oneway !== 1)
      out.push({ node: this.graph.index.get(seg.a)!, cost: on.s / v + (fwd > 0.3 ? about : 0) });
    return out;
  }

  /** The two ways of ending at a stop: from each end of its road, and what the last stretch costs. */
  private ends(to: Stop): { node: number; cost: number; metres: number; from: 'a' | 'b' }[] {
    const seg = this.world.netState.segments.get(to.seg);
    if (!seg || !this.drivable(to.seg)) return [];
    const long = this.world.net.curve(to.seg).length;
    const v = this.pace(to.seg);
    // Traffic keeps right: coming from `a` the right-hand kerb is side +1.
    const wide = ROAD_TYPES[seg.type].width >= 14 && !seg.oneway;
    const out = [];
    const index = (n: number) => this.graph.index.get(n)!;
    if (seg.oneway !== -1)
      out.push({
        ...{ node: index(seg.a), metres: to.s, from: 'a' as const },
        cost: to.s / v + (wide && to.side < 0 ? FAR_SIDE : 0),
      });
    if (seg.oneway !== 1)
      out.push({
        ...{ node: index(seg.b), metres: long - to.s, from: 'b' as const },
        cost: (long - to.s) / v + (wide && to.side > 0 ? FAR_SIDE : 0),
      });
    return out;
  }

  /** How far everything within `most` seconds is from a spot. Null: no road near it. */
  reach(x: number, z: number, most = 240): Reach | null {
    const on = this.on(x, z);
    if (!on) return null;
    const g = this.graph;
    const cost = new Map<number, number>();
    const metres = new Map<number, number>();
    const long = (seg: number) => this.world.net.curve(seg).length;
    const seg0 = this.world.netState.segments.get(on.seg)!;
    this.search.run(
      g,
      this.sources(on, null),
      most,
      (n, c) => {
        cost.set(n, c);
        const k = this.search.pred[n]!;
        metres.set(
          n,
          k >= 0 ? metres.get(g.from[k]!)! + g.length[k]! : g.ids[n] === seg0.b ? long(on.seg) - on.s : on.s,
        );
        return true;
      },
      this.cost,
      true,
    );
    const best = (to: Stop) => {
      let [c, m] = [Infinity, Infinity];
      if (to.seg === on.seg && this.along(on, to)) {
        m = Math.abs(to.s - on.s);
        c = m / this.pace(to.seg);
      }
      for (const e of this.ends(to)) {
        const d = (cost.get(e.node) ?? Infinity) + e.cost;
        if (d < c) [c, m] = [d, metres.get(e.node)! + e.metres];
      }
      return { c, m };
    };
    return { from: on, seconds: (to) => best(to).c, metres: (to) => best(to).m };
  }

  /** May one drive straight along the road from here to there? */
  private along(on: { s: number }, to: Stop): boolean {
    const way = this.world.netState.segments.get(to.seg)?.oneway;
    return !way || Math.sign(to.s - on.s) === way || Math.abs(to.s - on.s) < 4;
  }

  /** The best way from a spot to a stop, as somebody facing `heading` would drive it. Null: there is none. */
  route(from: { x: number; y?: number; z: number; heading?: number }, to: Stop): Route | null {
    const on = this.on(from.x, from.z, 60, from.y);
    if (!on || !this.drivable(to.seg)) return null;
    const heading = from.heading ?? null;
    const legs = this.legs(on, to, heading);
    if (!legs) return null;
    return this.lay(legs.legs, to, legs.seconds);
  }

  private legs(on: On, to: Stop, heading: number | null): { legs: Leg[]; seconds: number } | null {
    const g = this.graph;
    let best: { legs: Leg[]; seconds: number } | null = null;
    if (to.seg === on.seg && this.along(on, to)) {
      const t = this.world.net.curve(on.seg).tangentAt(on.s);
      const way = Math.sign(to.s - on.s) || 1;
      const back = heading !== null && (Math.cos(heading) * t.x + Math.sin(heading) * t.z) * way < -0.3;
      const seconds = Math.abs(to.s - on.s) / this.pace(on.seg) + (back ? this.about(on, heading) : 0);
      best = { legs: [{ seg: on.seg, s0: on.s, s1: to.s }], seconds };
    }
    const ends = this.ends(to);
    const done = new Map<number, number>();
    this.search.run(
      g,
      this.sources(on, heading),
      900,
      (n, c) => {
        if (ends.some((e) => e.node === n)) done.set(n, c);
        return done.size < new Set(ends.map((e) => e.node)).size;
      },
      // (Never on to the end of the road and back along it: that is turning about too.)
      (k) => (g.seg[k] === on.seg ? Infinity : this.cost(k)),
      true,
    );
    for (const e of ends) {
      const c = done.get(e.node);
      if (c === undefined || (best && c + e.cost >= best.seconds)) continue;
      const long = this.world.net.curve(to.seg).length;
      const legs: Leg[] = [{ seg: to.seg, s0: e.from === 'a' ? 0 : long, s1: to.s }];
      let n = e.node;
      for (let k = this.search.pred[n]!; k >= 0; k = this.search.pred[n]!) {
        const seg = this.world.netState.segments.get(g.seg[k]!)!;
        const len = this.world.net.curve(seg.id).length;
        const fwd = g.ids[g.from[k]!] === seg.a;
        legs.unshift({ seg: seg.id, s0: fwd ? 0 : len, s1: fwd ? len : 0 });
        n = g.from[k]!;
      }
      const first = this.world.netState.segments.get(on.seg)!;
      const len = this.world.net.curve(on.seg).length;
      legs.unshift({ seg: on.seg, s0: on.s, s1: g.ids[n] === first.b ? len : 0 });
      best = { legs, seconds: c + e.cost };
    }
    return best;
  }

  /** Points along the legs, in the lane the traffic drives in and round every corner as it goes, to the kerb. */
  private lay(legs: Leg[], to: Stop, seconds: number): Route {
    const raw: number[] = [];
    let lead = 0;
    legs.forEach((l, i) => (lead = this.pave(raw, l, lead, legs[i + 1])));
    // The last few metres go over to the kerb.
    const end = raw.length - 3;
    const y = this.world.roadHeight(to.seg, to.s, to.x, to.z) + ROAD_UP;
    if (end < 0 || Math.hypot(raw[end]! - to.x, raw[end + 2]! - to.z) > 0.5) raw.push(to.x, y, to.z);
    return { ...evenly(raw), seconds };
  }

  /**
   * One road of a way, from `lead` metres along it, and round the corner into the next: its points go on the end of
   * `raw` (x, y, z). Answers how far into the next road the corner comes out.
   */
  pave(raw: number[], l: Leg, lead: number, next?: Leg): number {
    const { shape } = this;
    const p = { x: 0, y: 0, z: 0 };
    const join = next ? shape.join(l, next, INNER) : null;
    const off = shape.offset(l.seg, INNER);
    const end = Math.abs(l.s1 - l.s0) - (join?.cut ?? 0);
    for (let t = lead; t <= end; t += 2) {
      shape.legPoint(l, t, off, p);
      raw.push(p.x, p.y, p.z);
    }
    if (join)
      for (let u = 0; u < join.length; u += 1.5) {
        shape.joinPoint(join, u, p);
        raw.push(p.x, p.y, p.z);
      }
    return join?.lead ?? 0;
  }

  /** The buildings within `r` metres of a spot, in an order the dice choose: at most `most` of them. */
  near(x: number, z: number, r: number, roll: Roll, most = 120): number[] {
    const { world } = this;
    const box = { minX: x - r, minZ: z - r, maxX: x + r, maxZ: z + r };
    const ids = [...world.bldHash.query(box)];
    for (const id of world.civHash.query(box)) ids.push(id);
    // (The hash hands them out by its squares: dealt like cards, so that no part of town is asked first.)
    ids.sort((a, b) => a - b);
    const n = Math.min(most, ids.length);
    for (let k = 0; k < n; k++) {
      const j = k + Math.floor(roll() * (ids.length - k));
      [ids[k], ids[j]] = [ids[j]!, ids[k]!];
    }
    ids.length = n;
    return ids;
  }
}

/** The same line with its points evenly spaced. */
export function evenly(raw: readonly number[]): { pts: Float32Array; metres: number } {
  const out: number[] = [];
  let left = 0;
  let metres = 0;
  for (let k = 0; k + 5 < raw.length; k += 3) {
    const [ax, ay, az, bx, by, bz] = raw.slice(k, k + 6) as [number, number, number, number, number, number];
    const d = Math.hypot(bx - ax, bz - az);
    for (; left <= d && d > 0; left += EVERY) {
      const f = left / d;
      out.push(ax + (bx - ax) * f, ay + (by - ay) * f, az + (bz - az) * f);
    }
    left -= d;
    metres += d;
  }
  out.push(...raw.slice(-3));
  return { pts: Float32Array.from(out), metres };
}

/**
 * Where along its route somebody has got to: the arrows are laid from there, and it says when they have left it.
 */
export class Follow {
  /** The point they have come to, and metres still to go. */
  at = 0;
  left: number;
  /** Metres off the line. */
  off = 0;

  constructor(readonly route: Route) {
    this.left = route.metres;
  }

  get points(): number {
    return this.route.pts.length / 3;
  }

  move(x: number, z: number): void {
    const { pts, metres } = this.route;
    const n = this.points;
    let best = Infinity;
    let at = this.at;
    // (A little back, and a good way on: a road that comes round past itself further along isn't mixed up with this.)
    const to = Math.min(n - 1, this.at + 40);
    for (let k = Math.max(0, this.at - 12); k <= to; k++) {
      const d = Math.hypot(pts[k * 3]! - x, pts[k * 3 + 2]! - z) + Math.abs(k - this.at) * 0.02;
      if (d < best) [best, at] = [d, k];
    }
    this.at = at;
    this.off = Math.hypot(pts[at * 3]! - x, pts[at * 3 + 2]! - z);
    this.left = Math.max(0, metres - at * EVERY);
  }

  /** The point `m` metres further on, and which way the line runs there. */
  ahead(m: number, out: { x: number; y: number; z: number; heading: number }): boolean {
    const { pts } = this.route;
    const n = this.points;
    const f = this.at + m / EVERY;
    const k = Math.floor(f);
    if (k >= n - 1) return false;
    const w = f - k;
    const at = (i: number, j: number) => pts[i * 3 + j]!;
    out.x = at(k, 0) + (at(k + 1, 0) - at(k, 0)) * w;
    out.y = at(k, 1) + (at(k + 1, 1) - at(k, 1)) * w;
    out.z = at(k, 2) + (at(k + 1, 2) - at(k, 2)) * w;
    out.heading = Math.atan2(at(k + 1, 2) - at(k, 2), at(k + 1, 0) - at(k, 0));
    return true;
  }
}
