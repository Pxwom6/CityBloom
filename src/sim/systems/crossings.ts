import { TRAFFIC, TRANSIT } from '../../data/balance';
import { ZONE_I, ZONE_R } from '../../data/zones';
import { FERRY } from '../../data/waterLife';
import { DMath } from '../dmath';
import type { Sim } from '../sim';
import { civicDef, civicOnline, type Civic } from '../world/civic';
import type { Building } from '../world/buildings';
import { roundTheCorner, walkFrom } from './kerbs';
import { ferryLines, ferryWays, type FerryWay } from './ferries';
import { RoadGraph, type Dijkstra } from './graph';
import { busTime, busShare, type BusLine } from './transit';

/**
 * A ferry joins (City Life, feature 4): a stretch of roads with a pier on a line to a place that reaches the
 * highway reaches it too, though no car can drive there.
 *
 * - `ferryJoins` says which stretches those are, from the piers as they were built. A pier that is flooded or
 *   being mended, and a storm that keeps the boats in, close the crossing for a while, as they would a road:
 *   nobody new comes and nobody is cut off for good. A pier bulldozed, or its way shut by a quay or by dry
 *   land, is a bridge taken away.
 * - `Crossings` is a matching round's boats. The round's roads have the crossings in them as edges of their
 *   own, so workers, shoppers, visitors and vans find their way over them; each line has the room it has, and
 *   when that is gone nobody else crosses until the next round.
 * - Only people and vans cross. Power, water, pipes, lorries, fire engines, police cars, ambulances and bin
 *   lorries stay on the roads, so each side of the water needs its own.
 */

/** A stretch of roads that boats join to the highway. */
export interface FerryJoin {
  /** Its piers on the lines that bring it there, and the ones across the water from them. */
  piers: number[];
  across: number[];
  /** The stretch they come from, when that one is reached by boat too. */
  via: number | null;
  /** A seaport on it, whose ships take what lorries can't bring over. */
  port: boolean;
}

const NONE: ReadonlyMap<number, FerryJoin> = new Map();

/** The part of the road network a civic building faces, or -1. */
function partOf(sim: Sim, g: RoadGraph, c: Civic): number {
  const seg = c.access && sim.state.net.segments.get(c.access.seg);
  return seg ? g.componentOfNode(seg.a) : -1;
}

/** Every stretch of road (a component of `g`) that boats join to the highway's, `home`: by the stretch. */
export function ferryJoins(sim: Sim, g: RoadGraph, home: number): ReadonlyMap<number, FerryJoin> {
  if (home < 0) return NONE;
  const ways = ferryWays(sim, true);
  if (!ways.length) return NONE;
  const calls = (w: FerryWay) => w.piers.map((c) => ({ id: c.id, part: partOf(sim, g, c) }));
  const lines = ways.map(calls);
  const out = new Map<number, FerryJoin>();
  // Outwards from the highway, a crossing at a time.
  let edge = [home];
  while (edge.length) {
    const next: number[] = [];
    for (const l of lines) {
      const from = edge.find((p) => l.some((x) => x.part === p));
      if (from === undefined) continue;
      const across = l.filter((x) => x.part === from).map((x) => x.id);
      for (const { id, part } of l) {
        if (part < 0 || part === home) continue;
        const had = out.get(part);
        if (!had) {
          out.set(part, { piers: [id], across: [...across], via: from === home ? null : from, port: false });
          next.push(part);
        } else if (next.includes(part)) {
          if (!had.piers.includes(id)) had.piers.push(id);
          for (const x of across) if (!had.across.includes(x)) had.across.push(x);
        }
      }
    }
    edge = next;
  }
  for (const c of sim.state.civics.values())
    if (civicDef(c).seaport && civicOnline(c)) {
      const join = out.get(partOf(sim, g, c));
      if (join) join.port = true;
    }
  return out;
}

/** Can this building live off the boats? Heavy industry can't: its lorries need a bridge, or a seaport's ships. */
export const boatsWillDo = (b: Pick<Building, 'zone' | 'wealth'>, join: FerryJoin): boolean =>
  b.zone !== ZONE_I || b.wealth > 0 || join.port;

/** Do the boats stay in? A storm keeps them there until it has blown over. */
export const boatsStayIn = (sim: Sim): boolean => sim.state.weather.kind === 'storm';

// ---------------------------------------------------------------- the room there is

/** What a line carries in a day, there and back together: people, and vans with the shops' goods. */
export function ferryRoom(line: Pick<BusLine, 'capacityPerHour'>): { people: number; vans: number } {
  // (Everyone goes in the rush hours, as on the roads.)
  const seats = (line.capacityPerHour * 2) / TRAFFIC.peakShare;
  return {
    people: Math.floor(seats * (1 - FERRY.vanShare)),
    vans: Math.floor((seats * FERRY.vanShare) / FERRY.vanSeats),
  };
}

/**
 * How it stands with the boats to a stretch of roads: `people` and `vans` false where the last round left no
 * more room for them, `sails` false where nothing crosses now.
 */
export interface BoatState {
  sails: boolean;
  people: boolean;
  vans: boolean;
}

export function boatState(sim: Sim, joins: ReadonlyMap<number, FerryJoin>, part: number): BoatState {
  const out: BoatState = { sails: false, people: false, vans: false };
  if (boatsStayIn(sim)) return out;
  const join = joins.get(part);
  if (!join) return out;
  const carried = sim.state.transit.crossing;
  // (Worked out here and not taken from `sim.lines()`: those are as old as the last page that drew them.)
  for (const l of ferryLines(sim)) {
    // (With a pier out of action a line may only go round its own island.)
    if (!l.stops.some((id) => join.piers.includes(id))) continue;
    if (!l.stops.some((id) => join.across.includes(id))) continue;
    out.sails = true;
    const room = ferryRoom(l);
    const [people, vans] = carried?.get(l.depot) ?? [0, 0];
    if (people < room.people * FERRY.full) out.people = true;
    if (vans < room.vans * FERRY.full) out.vans = true;
  }
  if (join.via === null || !out.sails) return out;
  const before = boatState(sim, joins, join.via);
  return {
    sails: before.sails,
    people: out.people && before.people,
    vans: out.vans && before.vans,
  };
}

/** Whether the boats' room lets more of this zone in: homes by the seats, shops and works by the vans' deck. */
export const roomFor = (zone: number, s: BoatState): boolean =>
  s.sails && (zone === ZONE_R ? s.people : s.vans);

// ---------------------------------------------------------------- a round's boats

/** A crossing between two piers of a line, as an edge of the round's roads. */
interface Link {
  /** The line, among the round's, and the two piers' places on it. */
  line: number;
  a: number;
  b: number;
  /** The road nodes they are reached from. */
  na: number;
  nb: number;
  seconds: number;
}

/** The crossings on the way to a node, the last first. */
export interface Via {
  link: number;
  /** The road nodes it leaves from and arrives at. */
  from: number;
  to: number;
  before: Via | null;
}

/** A stretch by road on a way that has crossings in it: how people do it, and the share of them who drive. */
interface Leg {
  from: number;
  to: number;
  drive: number;
  /** The share who take a bus or tram, and which and where. */
  ride: number;
  bus: { line: number; a: number; b: number } | null;
}

/** A way with crossings in it, door to door but for the first and last few steps. */
export interface Trip {
  seconds: number;
  legs: Leg[];
}

/** The road node nearest a pier, and the seconds' walk between them. */
function pierNode(sim: Sim, g: RoadGraph, id: number): { node: number; walk: number } | null {
  const acc = sim.state.civics.get(id)?.access;
  const seg = acc && sim.state.net.segments.get(acc.seg);
  if (!seg) return null;
  const kerb = roundTheCorner(sim, g, acc);
  if (kerb) return { node: kerb.node, walk: walkFrom(kerb) };
  const len = sim.net.curve(seg.id).length;
  const node = g.index.get(acc.s <= len / 2 ? seg.a : seg.b);
  return node === undefined ? null : { node, walk: Math.min(acc.s, len - acc.s) / TRANSIT.walkSpeed };
}

export class Crossings {
  /** The round's roads with the crossings in, and what each edge costs: `costs` closes as lines fill up. */
  readonly g: RoadGraph;
  readonly costs: Float64Array;
  /** The same with every line open (vans have a deck of their own), and with none. */
  readonly open: Float64Array;
  readonly dry: Float64Array;
  /** Room left on each line this round: people's trips, and vans'. */
  private readonly people: Float64Array;
  private readonly vans: Float64Array;
  /** Who has crossed by each line, and the vans that did or would have. */
  readonly crossed: Float64Array;
  readonly loaded: Float64Array;
  private readonly via: (Via | null)[];
  private readonly at: Float64Array;
  private readonly edges: number[][];

  private constructor(
    private readonly sim: Sim,
    private readonly lines: BusLine[],
    private readonly links: Link[],
    roads: RoadGraph,
    costs: Float64Array,
  ) {
    const { g, moved } = RoadGraph.withFerries(
      roads,
      links.map((l) => ({ a: l.na, b: l.nb })),
    );
    this.g = g;
    this.dry = new Float64Array(g.seg.length).fill(Infinity);
    for (let k = 0; k < costs.length; k++) this.dry[moved[k]!] = costs[k]!;
    this.costs = this.dry.slice();
    this.edges = links.map(() => []);
    for (let k = 0; k < g.seg.length; k++) {
      const link = -1 - g.seg[k]!;
      if (link < 0) continue;
      this.costs[k] = links[link]!.seconds;
      this.edges[link]!.push(k);
    }
    this.open = this.costs.slice();
    this.people = new Float64Array(lines.length);
    this.vans = new Float64Array(lines.length);
    this.crossed = new Float64Array(lines.length);
    this.loaded = new Float64Array(lines.length);
    lines.forEach((l, i) => {
      if (l.mode !== 'ferry') return;
      const room = ferryRoom(l);
      this.people[i] = room.people;
      this.vans[i] = room.vans;
    });
    this.via = new Array<Via | null>(g.size).fill(null);
    this.at = new Float64Array(g.size);
  }

  /** The crossings between stretches of road no car can drive between, or null where there are none. */
  static of(sim: Sim, roads: RoadGraph, costs: Float64Array, lines: BusLine[]): Crossings | null {
    const links: Link[] = [];
    lines.forEach((l, line) => {
      if (l.mode !== 'ferry') return;
      const at = l.stops.map((id) => pierNode(sim, roads, id));
      for (let a = 0; a < at.length; a++)
        for (let b = a + 1; b < at.length; b++) {
          const [p, q] = [at[a], at[b]];
          if (!p || !q || roads.component[p.node] === roads.component[q.node]) continue;
          const seconds = p.walk + l.headway / 2 + (l.stopTime[b]! - l.stopTime[a]!) + q.walk;
          links.push({ line, a, b, na: p.node, nb: q.node, seconds });
        }
    });
    return links.length ? new Crossings(sim, lines, links, roads, costs) : null;
  }

  /** A search has settled `u` at `cost`: the crossings on the way there, or null for none. */
  visit(d: Dijkstra, u: number, cost: number, back = false): Via | null {
    this.at[u] = cost;
    const k = d.pred[u]!;
    if (k < 0) return (this.via[u] = null);
    const p = back ? this.g.to[k]! : this.g.from[k]!;
    const before = this.via[p]!;
    const link = -1 - this.g.seg[k]!;
    return (this.via[u] = link < 0 ? before : { link, from: p, to: u, before });
  }

  /** The crossings on the way to a node the last search settled. */
  on(u: number): Via | null {
    return this.via[u]!;
  }

  /** Trips there is room for on every boat of a way. */
  seats(via: Via): number {
    let n = Infinity;
    for (let v: Via | null = via; v; v = v.before) n = Math.min(n, this.people[this.links[v.link]!.line]!);
    return Math.max(0, n);
  }

  /** So many trips by people over a way, counted at each pier they use. */
  carry(via: Via, trips: number, use: Float64Array[]): void {
    for (let v: Via | null = via; v; v = v.before) {
      const l = this.links[v.link]!;
      this.people[l.line]! -= trips;
      this.crossed[l.line]! += trips;
      use[l.line]![l.a]! += trips;
      use[l.line]![l.b]! += trips;
      // Nobody else looks for a way over on a line with no seat left.
      if (this.people[l.line]! < 1)
        this.links.forEach((x, i) => {
          if (x.line === l.line) for (const k of this.edges[i]!) this.costs[k] = Infinity;
        });
    }
  }

  /** Room for vans on every boat of a way. */
  deck(via: Via): number {
    let n = Infinity;
    for (let v: Via | null = via; v; v = v.before) n = Math.min(n, this.vans[this.links[v.link]!.line]!);
    return Math.max(0, n);
  }

  /** `sent` vans over a way, of `wanted`: those left on the quay count as wanting room too. */
  ship(via: Via, sent: number, wanted = sent): void {
    for (let v: Via | null = via; v; v = v.before) {
      const { line } = this.links[v.link]!;
      this.vans[line]! -= sent;
      this.loaded[line]! += wanted;
    }
  }

  /** The road stretches of the way to `u` from where its search began: each one's two ends, in order. */
  stretches(start: number, via: Via, u: number): { from: number; to: number }[] {
    const out: { from: number; to: number }[] = [];
    let end = u;
    for (let v: Via | null = via; v; v = v.before) {
      out.push({ from: v.to, to: end });
      end = v.from;
    }
    out.push({ from: start, to: end });
    return out.reverse();
  }

  /** Near enough to a pier to walk to it, or from it? */
  walkable(a: number, b: number): number | null {
    const { nodes } = this.sim.state.net;
    const p = nodes.get(this.g.ids[a]!);
    const q = nodes.get(this.g.ids[b]!);
    // (A junction gone since the round began, with the last street at it.)
    if (!p || !q) return null;
    const d = DMath.hypot(p.x - q.x, p.z - q.z);
    return d <= TRANSIT.walkRadius * FERRY.walkFactor ? (d * 1.3) / TRANSIT.walkSpeed : null;
  }

  /**
   * How people get to `u` over a way: on foot to a pier and from one where that is near, else by bus or tram if
   * one goes there, else by car (the first stretch always, for `drivers` from out of town).
   */
  trip(
    start: number,
    via: Via,
    u: number,
    rides?: { near: Parameters<typeof busTime>[1]; loads: number[]; bonus: number },
    drivers = false,
  ): Trip {
    let seconds = this.at[start]!;
    for (let v: Via | null = via; v; v = v.before) seconds += this.links[v.link]!.seconds;
    const legs = this.stretches(start, via, u).map(({ from, to }, i): Leg => {
      const walk = drivers && !i ? null : this.walkable(from, to);
      if (walk !== null) {
        seconds += walk;
        return { from, to, drive: 0, ride: 0, bus: null };
      }
      const drive = Math.max(0, this.at[to]! - this.at[from]!);
      const bus = rides ? busTime(this.lines, rides.near, from, to) : null;
      const ride =
        bus && bus.line >= 0 && this.lines[bus.line]!.mode !== 'ferry'
          ? busShare(drive, bus.t - rides!.bonus, rides!.loads[bus.line]!)
          : 0;
      seconds += ride > 0 ? ride * bus!.t + (1 - ride) * drive : drive;
      return { from, to, drive: 1 - ride, ride, bus: ride > 0 ? bus : null };
    });
    return { seconds, legs };
  }

  /** The pier a way's crossing leaves from (`end` 0) or comes to (1), and where on its road it stands. */
  pierAt(via: Via, end: 0 | 1): { seg: number; s: number } | null {
    const l = this.links[via.link]!;
    const leaves = l.na === via.from ? l.a : l.b;
    const stop = this.lines[l.line]!.stops[end ? (leaves === l.a ? l.b : l.a) : leaves]!;
    const at = this.sim.state.civics.get(stop)?.access ?? null;
    return at && (roundTheCorner(this.sim, this.g, at) ?? at);
  }
}
