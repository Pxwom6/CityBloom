import type { ClientWorld } from '../client/world';
import { JUNCTION } from '../data/balance';
import { VEHICLE_SPEED_SCALE } from '../data/civic';
import { ROAD_TYPES, isRail } from '../data/roads';
import { ZONE_C } from '../data/zones';
import { angleOf, type Curve, type Vec2 } from '../sim/geom';
import type { Leg } from '../sim/systems/graph';
import { runsOn, standsBack, ZEBRA } from './roadMesh';
import { ROAD_STYLES, tramOffset, type RoadStyle } from './roadStyle';

/**
 * Where the visible traffic drives (the polish round): the line a vehicle keeps to along a road, and
 * the way it takes from one road into the next, round a corner, a roundabout or back the way it came.
 * Cars, buses, trams and service vehicles all follow the same lines, so none cuts a corner or drives
 * over an island. Display only: nothing here feeds back into the sim.
 */

/** The line a vehicle keeps to: next to the middle, next to the kerb, on the tram's track, or a long one's. */
export type Line = 0 | 1 | 2 | 3;
export const INNER: Line = 0;
export const OUTER: Line = 1;
export const TRACK: Line = 2;
/** By the kerb as OUTER, but turning later and tighter, so a bus's tail keeps off the corner. */
export const LONG: Line = 3;

export interface Point {
  x: number;
  y: number;
  z: number;
}

/** How far from the middle of a roundabout, `outer` to its kerb, a road's own kerbs meet that. */
export const ringBack = (outer: number, style: RoadStyle): number =>
  Math.sqrt(Math.max(1, outer ** 2 - style.asphaltHalf ** 2));

/** How far from the middle of a junction each of its roads would stop, given the room: none where one runs on. */
export function standBack(world: ClientWorld, node: number): Map<number, number> {
  const { net } = world;
  const segs = net.segmentsAt(node).filter((s) => world.netState.segments.has(s));
  const ring = world.netState.nodes.get(node)?.roundabout;
  if (ring) {
    const outer = ring + JUNCTION.ringWidth / 2;
    return new Map(segs.map((s) => [s, ringBack(outer, ROAD_STYLES[net.segment(s).type])]));
  }
  const arms = segs
    .map((s) => {
      const { type } = net.segment(s);
      return { s, type, ang: angleOf(net.directionAt(s, node)), half: ROAD_STYLES[type].totalHalf };
    })
    .sort((a, b) => a.ang - b.ang);
  const types = arms.map((a) => a.type);
  if (arms.length < 2 || types.every(isRail) || runsOn(types, arms[1]!.ang - arms[0]!.ang)) return new Map();
  const far = standsBack(arms);
  return new Map(arms.map((a, i) => [a.s, far[i]!]));
}

/**
 * How far from the middle of `node` its road `seg` does stop, `back` being how far each there would. One too
 * short for that has whatever the junction at its other end leaves it.
 */
export function stopsAt(world: ClientWorld, seg: number, node: number, back: Map<number, number>): number {
  const { length } = world.net.curve(seg);
  const want = back.get(seg)!;
  if (want <= length * 0.45) return want;
  const s = world.net.segment(seg);
  const other = standBack(world, s.a === node ? s.b : s.a).get(seg) ?? 0;
  return Math.max(length * 0.45, Math.min(want, length * 0.9 - other));
}

export type HeightOn = (seg: number, s: number, x: number, z: number) => number;

/** The way from the end of one leg into the next. */
export interface Join {
  id: number;
  /** The junction it crosses, or -1 along a road (a bus turning back at a stop). */
  node: number;
  kind: 'through' | 'turn' | 'ring' | 'back';
  /** It starts this many metres before the end of the leg, and ends this far into the next. */
  cut: number;
  lead: number;
  length: number;
  /** As fast as it can be taken, metres a tick. */
  speed: number;
  /** The lanes it joins (`laneKey`), and the arm of the junction each belongs to (`armKey`). */
  from: number;
  to: number;
  armA: number;
  armB: number;
  long: boolean;
  /** Points along it, evenly spaced (x, z pairs). */
  pts: Float32Array;
  a: Leg;
  b: Leg;
  /** Metres right of the centre line on the one leg and the next. */
  offA: number;
  offB: number;
  /** Round a roundabout: its radius, the angle it comes on at, and how far along it does and leaves. */
  r: number;
  a0: number;
  enter: number;
  leave: number;
  /** Turning back in the road: every lane it sweeps, and where along them. */
  sweeps: number[] | null;
  /**
   * A tram changing ends (it is the same at both): its driver walks through, and what was its tail leads back over
   * a crossover. Half its length, which is how far along this its middle is then; 0 for anything that turns round.
   */
  flip: number;
  /**
   * All of the way over the junction, from the line it waits at till it is clear (x, z and metres from
   * the start of the join); and for each other way over, how far along that one it still meets this.
   */
  over: Float32Array | null;
  meets: Map<number, number>;
}

/** What vehicles need to know about a junction (M19). */
export interface NodeInfo {
  id: number;
  /** `merge`: lanes running together (ramps, a road narrowing) without a stop; `crossing`: a railway. */
  kind: 'none' | 'merge' | 'plain' | 'ring' | 'crossing';
  x: number;
  z: number;
  /** A roundabout's ring, centre line. */
  r: number;
  /** By road: how far short of the middle a vehicle's nose waits, and how far past it its tail is clear. */
  stop: Map<number, number>;
  clear: Map<number, number>;
  /** The line's distance from the middle before it was brought in on a road too short for it. */
  reach: Map<number, number>;
  /** How far from the middle people cross it on foot: its zebra, or the junction's edge. */
  foot: Map<number, number>;
  /** How far from the middle each road's kerbs end and the corners' begin, as the junction is drawn. */
  edge: Map<number, number>;
  /** Roads too short for a crossing clear of the junction: people go round another way if they can. */
  tight: Set<number>;
}

/** Speed round a roundabout's ring, metres per tick (about 25 km/h at VEHICLE_SPEED_SCALE). */
const RING_SPEED = (25 / 3.6) * VEHICLE_SPEED_SCALE;
const TWO_PI = Math.PI * 2;

export const laneKey = (seg: number, fwd: boolean, lane: number): number => seg * 4 + (fwd ? 2 : 0) + lane;
export const armKey = (seg: number, atB: boolean): number => seg * 2 + (atB ? 1 : 0);

export class RoadShape {
  private version = -1;
  private blocks = -1;
  private nodes = new Map<number, NodeInfo>();
  private joins = new Map<number, Map<number, Join>>();
  private nextId = 1;
  private p: Point = { x: 0, y: 0, z: 0 };

  constructor(
    private world: ClientWorld,
    readonly heightOn: HeightOn,
  ) {}

  /** Forget what was worked out for roads that have changed; true if they have. */
  refresh(): boolean {
    // Zoning changes no road, only whether a junction is painted with zebra crossings.
    if (this.blocks !== this.world.netVersion) this.nodes.clear();
    this.blocks = this.world.netVersion;
    if (this.version === this.world.roadsVersion) return false;
    this.version = this.world.roadsVersion;
    this.joins.clear();
    return true;
  }

  has(seg: number): boolean {
    return this.world.netState.segments.has(seg);
  }

  /** The lane a vehicle keeps to on a road: by the kerb only where the road has two each way. */
  laneOn(seg: number, line: Line): number {
    if (line === INNER || line === TRACK) return 0;
    const sd = this.world.netState.segments.get(seg);
    if (!sd) return 0;
    const lanes = ROAD_TYPES[sd.type].lanes;
    return (sd.oneway ? lanes : lanes / 2) >= 2 ? 1 : 0;
  }

  /**
   * Metres right of the centre line: a vehicle's own side of a two-way road, or spread across the
   * whole width of a one-way road or ramp (M19).
   */
  offset(seg: number, line: Line): number {
    const sd = this.world.netState.segments.get(seg);
    if (!sd) return 2.2;
    if (line === TRACK) return tramOffset(sd.type);
    const lane = this.laneOn(seg, line);
    const rt = ROAD_TYPES[sd.type];
    if (!sd.oneway) {
      if (!lane) return rt.lanes >= 4 ? 2.2 : rt.width / 4;
      // Long vehicles keep to the kerb lane where there are three.
      return line === LONG && rt.lanes >= 6 ? 8.7 : 5.4;
    }
    if (rt.lanes <= 1) return 0;
    const w = rt.width / rt.lanes;
    // Two-lane one-way streets use both lanes; wider ones the middle pair.
    return (lane ? 0.5 : -0.5) * w * (rt.lanes >= 4 ? 2 : 1);
  }

  /** Every lane of a road with its key and offset right of the way it runs. */
  /** Where one with blue lights goes when others have pulled aside: so far right of the middle (m). */
  between(seg: number): number {
    return this.lanes(seg).length > 2 ? 4.1 : 0.1;
  }

  lanes(seg: number): number[] {
    const sd = this.world.netState.segments.get(seg);
    if (!sd) return [];
    const keys: number[] = [];
    for (const fwd of sd.oneway ? [sd.oneway > 0] : [true, false]) {
      keys.push(laneKey(seg, fwd, 0));
      if (this.laneOn(seg, OUTER)) keys.push(laneKey(seg, fwd, 1));
    }
    return keys;
  }

  key(l: Leg, line: Line): number {
    return laneKey(l.seg, l.s1 >= l.s0, this.laneOn(l.seg, line));
  }

  /** The node a leg ends at, or -1 when it ends along the road. */
  endNode(l: Leg): number {
    const sd = this.world.netState.segments.get(l.seg);
    if (!sd) return -1;
    if (l.s1 >= this.world.net.curve(l.seg).length - 0.05) return sd.b;
    if (l.s1 <= 0.05) return sd.a;
    return -1;
  }

  startNode(l: Leg): number {
    const sd = this.world.netState.segments.get(l.seg);
    if (!sd) return -1;
    if (l.s0 >= this.world.net.curve(l.seg).length - 0.05) return sd.b;
    if (l.s0 <= 0.05) return sd.a;
    return -1;
  }

  /** The point `t` metres along a leg on a line `off` metres right of the centre, with the road's height. */
  legPoint(l: Leg, t: number, off: number, out: Point): void {
    this.curvePoint(this.world.net.curve(l.seg), l, l.s1 >= l.s0 ? 1 : -1, t, off, out);
  }

  curvePoint(c: Curve, l: Leg, dir: number, t: number, off: number, out: Point): void {
    const s = l.s0 + dir * t;
    const { a, b } = c;
    const m = c.c;
    // Most roads are straight: no need to look up how far along the curve that is.
    const straight = Math.abs(2 * m.x - a.x - b.x) + Math.abs(2 * m.z - a.z - b.z) < 1e-6;
    const q = straight ? Math.max(0, Math.min(1, s / c.length)) : c.tAt(s);
    const u = 1 - q;
    let x = u * u * a.x + 2 * u * q * m.x + q * q * b.x;
    let z = u * u * a.z + 2 * u * q * m.z + q * q * b.z;
    let dx = u * (m.x - a.x) + q * (b.x - m.x);
    let dz = u * (m.z - a.z) + q * (b.z - m.z);
    const len = Math.sqrt(dx * dx + dz * dz) || 1;
    dx /= len;
    dz /= len;
    // Past either end of the road: straight on.
    const over = s < 0 ? s : s > c.length ? s - c.length : 0;
    if (over) {
      x += dx * over;
      z += dz * over;
    }
    x -= dz * dir * off;
    z += dx * dir * off;
    out.x = x;
    out.z = z;
    out.y = this.heightOn(l.seg, s < 0 ? 0 : s > c.length ? c.length : s, x, z);
  }

  /** The point `u` metres along a join. */
  joinPoint(j: Join, u: number, out: Point): void {
    const n = j.pts.length / 2;
    if (n < 2 || j.length <= 0) {
      this.legPoint(j.b, j.lead, j.offB, out);
      return;
    }
    const f = Math.max(0, Math.min(1, u / j.length)) * (n - 1);
    const i = Math.min(n - 2, Math.floor(f));
    const k = f - i;
    const x = j.pts[i * 2]! + (j.pts[i * 2 + 2]! - j.pts[i * 2]!) * k;
    const z = j.pts[i * 2 + 1]! + (j.pts[i * 2 + 3]! - j.pts[i * 2 + 1]!) * k;
    out.x = x;
    out.z = z;
    if (j.flip) {
      out.y = this.heightOn(j.b.seg, j.b.s0 + Math.sign(j.b.s1 - j.b.s0) * Math.min(u, j.lead), x, z);
      return;
    }
    // The first half lies by the road it came from, the rest by the one it goes to (their bridges).
    const w = u / j.length;
    if (w < 0.5) {
      const s = j.a.s1 - Math.sign(j.a.s1 - j.a.s0) * j.cut * (1 - 2 * w);
      out.y = this.heightOn(j.a.seg, s, x, z);
    } else {
      const s = j.b.s0 + Math.sign(j.b.s1 - j.b.s0) * j.lead * (2 * w - 1);
      out.y = this.heightOn(j.b.seg, s, x, z);
    }
  }

  // Junctions ---------------------------------------------------------------------------------------

  node(id: number): NodeInfo {
    let info = this.nodes.get(id);
    if (!info) this.nodes.set(id, (info = this.look(id)));
    return info;
  }

  private look(id: number): NodeInfo {
    const st = this.world.netState;
    const net = this.world.net;
    const n = st.nodes.get(id);
    const segs = n ? net.segmentsAt(id).filter((s) => st.segments.has(s)) : [];
    const info: NodeInfo = {
      id,
      kind: 'none',
      x: n?.x ?? 0,
      z: n?.z ?? 0,
      r: n?.roundabout ?? 0,
      stop: new Map(),
      clear: new Map(),
      reach: new Map(),
      foot: new Map(),
      edge: new Map(),
      tight: new Set(),
    };
    if (!n || segs.length < 2) return info;
    const roads = segs.filter((s) => !isRail(net.segment(s).type));
    const set = (seg: number, stop: number, clear: number, foot = 0) => {
      const most = net.curve(seg).length * 0.42;
      info.reach.set(seg, stop);
      info.stop.set(seg, Math.min(stop, most));
      info.clear.set(seg, Math.min(clear, most));
      // (At the end of its kerbs at least, where a short road's are past that.)
      info.foot.set(seg, Math.min(foot, Math.max(most, (info.edge.get(seg) ?? 0) - 0.2)));
      if (foot > most) info.tight.add(seg);
    };
    const kind = this.world.junctionKind(id);
    if (kind === 'roundabout') {
      info.kind = 'ring';
      const outer = info.r + JUNCTION.ringWidth / 2;
      for (const s of roads) set(s, outer + 3, outer + 0.5, outer + 1.4);
      return info;
    }
    if (kind === 'crossing') {
      // Behind the barrier (1.5 m back from the track's edge), and wholly over the far side.
      info.kind = 'crossing';
      const rail = Math.max(...segs.filter((s) => !roads.includes(s)).map((s) => net.halfWidth(s)));
      for (const s of roads) set(s, rail + 2.4, rail + 1);
      return info;
    }
    // How far each road stands back from the middle, as the junction is drawn (render/roads.ts).
    const back = standBack(this.world, id);
    for (const s of back.keys()) info.edge.set(s, stopsAt(this.world, s, id, back));
    if (roads.length === 2 && this.laneOn(roads[0]!, OUTER) === this.laneOn(roads[1]!, OUTER)) return info;
    if (roads.length < 3 || kind === 'none') {
      info.kind = 'merge';
      for (const s of roads) set(s, 12, 6);
      return info;
    }
    info.kind = 'plain';
    const zebra = this.zebra(roads);
    for (const [s, trim] of back) {
      const over = trim + ZEBRA.from;
      if (zebra && ROAD_STYLES[net.segment(s).type].town && net.segment(s).high !== 2)
        set(s, trim + ZEBRA.stop + 0.7, over + ZEBRA.depth, over + ZEBRA.depth / 2);
      else set(s, trim + 1.6, trim, trim - 0.2);
    }
    return info;
  }

  /** Is this junction painted with zebra crossings? (As render/roads.ts paints them, M27.) */
  private zebra(roads: number[]): boolean {
    const st = this.world.netState;
    const town = roads
      .map((s) => st.segments.get(s)!)
      .filter((s) => ROAD_STYLES[s.type].town && s.high !== 2);
    if (town.length < 3) return false;
    if (town.some((s) => ROAD_STYLES[s.type].medianHalf > 0)) return true;
    return (
      town.length >= 4 &&
      town.some((s) => [s.left, s.right].some((b) => !!b && !!st.blocks.get(b)?.zone.includes(ZONE_C)))
    );
  }

  // From one road into the next ---------------------------------------------------------------------

  /**
   * The way from leg `a` into leg `b`. Kept for whole roads; one starting or ending part of the way
   * along a road by the junction gets its own, so it never turns before the place it set out from.
   */
  join(a: Leg, b: Leg, la: Line, lb: Line = la): Join {
    const ka = this.key(a, la) * 4 + la;
    const kb = this.key(b, lb) * 4 + lb;
    const roomA = Math.abs(a.s1 - a.s0) * 0.5;
    const roomB = Math.abs(b.s1 - b.s0) * 0.5;
    const node = this.endNode(a);
    if (node < 0 || node !== this.startNode(b) || a.seg === b.seg)
      return this.build(a, b, la, lb, roomA, roomB);
    let of = this.joins.get(ka);
    if (!of) this.joins.set(ka, (of = new Map()));
    let j = of.get(kb);
    if (!j) {
      const la0 = this.world.net.curve(a.seg).length * 0.45;
      const lb0 = this.world.net.curve(b.seg).length * 0.45;
      of.set(kb, (j = this.build(a, b, la, lb, la0, lb0)));
    }
    return j.cut <= roomA + 0.01 && j.lead <= roomB + 0.01 ? j : this.build(a, b, la, lb, roomA, roomB);
  }

  private build(a: Leg, b: Leg, la: Line, lb: Line, limA: number, limB: number): Join {
    const node = this.endNode(a);
    const shared = node >= 0 && node === this.startNode(b);
    const fa = a.s1 >= a.s0;
    const fb = b.s1 >= b.s0;
    const n = shared ? this.world.netState.nodes.get(node) : undefined;
    const j: Join = {
      id: this.nextId++,
      // (Back along the same road is a turn in the road, but round a roundabout it is a way like any other.)
      node: shared && (a.seg !== b.seg || n?.roundabout) ? node : -1,
      kind: 'through',
      cut: 0,
      lead: 0,
      length: 0,
      speed: Infinity,
      from: this.key(a, la),
      to: this.key(b, lb),
      armA: armKey(a.seg, fa),
      armB: armKey(b.seg, !fb),
      long: la === LONG || la === TRACK,
      pts: new Float32Array(0),
      a,
      b,
      offA: this.offset(a.seg, la),
      offB: this.offset(b.seg, lb),
      r: 0,
      a0: 0,
      enter: 0,
      leave: 0,
      sweeps: null,
      flip: 0,
      over: null,
      meets: new Map(),
    };
    const { offA, offB } = j;
    if (a.seg === b.seg && Math.abs(a.s1 - b.s0) < 0.5 && j.node < 0) {
      if (fa === fb) return j;
      if (la !== TRACK || !this.changeEnds(j, a, b, offA, offB))
        this.back(j, a, b, offA, offB, shared ? Math.min(limA, limB) : 0);
      return j;
    }
    if (!shared) return j;
    if (n?.roundabout) this.round(j, a, b, offA, offB, limA, limB, n.x, n.z, n.roundabout);
    else this.turn(j, a, b, offA, offB, limA, limB, la);
    return j;
  }

  /** A point on a leg's line `t` metres from its start, and the way it heads there. */
  private at(l: Leg, t: number, off: number): { x: number; z: number; hx: number; hz: number } {
    const c = this.world.net.curve(l.seg);
    const dir = l.s1 >= l.s0 ? 1 : -1;
    const s = l.s0 + dir * t;
    const tan = c.tangentAt(s);
    this.curvePoint(c, l, dir, t, off, this.p);
    return { x: this.p.x, z: this.p.z, hx: tan.x * dir, hz: tan.z * dir };
  }

  /** Half a tram's length (set by whoever draws them), and what its crossover takes of the road. */
  tramHalf = 0;
  static readonly CROSSOVER = 15;

  /** A tram's way back from the end of a leg with room for it: over to the other track behind it. */
  private changeEnds(j: Join, a: Leg, b: Leg, offA: number, offB: number): boolean {
    const H = this.tramHalf;
    const lenA = Math.abs(a.s1 - a.s0);
    const lead = 2 * H + RoadShape.CROSSOVER;
    if (!H || lenA < 2 * H || Math.abs(b.s1 - b.s0) < lead + 1) return false;
    j.kind = 'back';
    j.flip = j.cut = H;
    j.lead = lead;
    const xs: number[] = [];
    for (let k = 0; k < 6; k++) {
      const p = this.at(a, lenA - (2 * H * k) / 6, offA);
      xs.push(p.x, p.z);
    }
    const p = this.at(a, lenA - 2 * H, offA);
    curveBetween(xs, { x: p.x, z: p.z, hx: -p.hx, hz: -p.hz }, this.at(b, lead, offB), 14);
    j.speed = 1;
    j.sweeps = this.lanes(a.seg);
    this.lay(j, xs);
    return true;
  }

  /** Back the way it came: a half circle from one side of the road to the other. */
  private back(j: Join, a: Leg, b: Leg, offA: number, offB: number, lim: number): void {
    const R = Math.max(1, (offA + offB) / 2);
    j.kind = 'back';
    j.cut = j.lead = Math.min(lim, R + 0.4);
    const p = this.at(a, Math.abs(a.s1 - a.s0) - j.cut, offA);
    const q = this.at(b, j.lead, offB);
    const k = (4 / 3) * R;
    const xs: number[] = [];
    bezier(xs, p.x, p.z, p.x + p.hx * k, p.z + p.hz * k, q.x - q.hx * k, q.z - q.hz * k, q.x, q.z, 14);
    j.speed = 0.75;
    j.sweeps = this.lanes(a.seg).filter((key) => key !== j.from);
    this.lay(j, xs);
  }

  /** Round a corner, or straight over with a drift from one lane's line into the next's. */
  private turn(
    j: Join,
    a: Leg,
    b: Leg,
    offA: number,
    offB: number,
    limA: number,
    limB: number,
    line: Line,
  ): void {
    j.kind = 'turn';
    const lenA = Math.abs(a.s1 - a.s0);
    const p0 = this.at(a, lenA, offA);
    const q0 = this.at(b, 0, offB);
    const cross = p0.hx * q0.hz - p0.hz * q0.hx;
    const dot = p0.hx * q0.hx + p0.hz * q0.hz;
    const dx = q0.x - p0.x;
    const dz = q0.z - p0.z;
    if (Math.abs(cross) < 0.12 && dot > 0) {
      // Near enough straight: long enough for the drift between the lanes to be gentle.
      const drift = Math.abs(dx * p0.hz - dz * p0.hx);
      j.cut = Math.min(limA, 3 + drift * 3);
      j.lead = Math.min(limB, 3 + drift * 3);
    } else {
      const half = Math.atan2(Math.abs(cross), dot) / 2;
      // How far back from where the lanes' lines meet the wheel is turned: a wider arc on the way
      // across the road coming the other way, a tighter one round the near corner.
      const long = line === LONG;
      const R = cross > 0 ? (long ? 3.2 : 5.2) : long ? 7 : 8;
      const arm = Math.max(long ? 2.8 : 3.5, Math.min(14, R * Math.tan(Math.min(half, 1.3))));
      const along = Math.abs(cross) > 0.12 ? (dx * q0.hz - dz * q0.hx) / cross : 0;
      const after = Math.abs(cross) > 0.12 ? (p0.hx * dz - p0.hz * dx) / cross : 0;
      j.cut = Math.min(limA, Math.max(0.5, arm - along));
      j.lead = Math.min(limB, Math.max(0.5, arm - after));
    }
    const way = (): number[] => {
      const xs: number[] = [];
      curveBetween(xs, this.at(a, lenA - j.cut, offA), this.at(b, j.lead, offB), 14);
      return xs;
    };
    let xs = way();
    // Round the outside of a sharp bend the lanes' lines meet far out on the grass: there the wheel is turned
    // sooner, by as much as keeps the whole width of a car or a bus inside the kerb.
    const n = this.world.netState.nodes.get(j.node);
    if (n && cross < 0 && this.world.net.segmentsAt(n.id).length === 2) {
      const width = (l: Leg) => ROAD_TYPES[this.world.netState.segments.get(l.seg)!.type].width;
      const kerb = Math.min(width(a), width(b)) / 2 - 1.2;
      const past = () =>
        xs.some(
          (x, i) => i % 2 === 0 && Math.hypot(x - n.x, xs[i + 1]! - n.z) > kerb && beyond(x, xs[i + 1]!),
        );
      const beyond = (x: number, z: number) => (x - n.x) * (p0.hx - q0.hx) + (z - n.z) * (p0.hz - q0.hz) > 0;
      for (let k = 0; k < 30 && past(); k++) {
        j.cut = Math.min(limA, j.cut + 1);
        j.lead = Math.min(limB, j.lead + 1);
        xs = way();
      }
    }
    this.lay(j, xs);
  }

  /** Round a roundabout (M19), anticlockwise, since traffic keeps right. */
  private round(
    j: Join,
    a: Leg,
    b: Leg,
    offA: number,
    offB: number,
    limA: number,
    limB: number,
    cx: number,
    cz: number,
    r: number,
  ): void {
    j.kind = 'ring';
    j.r = r;
    const lenA = Math.abs(a.s1 - a.s0);
    const reach = r + JUNCTION.ringWidth / 2 + 1.5;
    j.cut = Math.min(limA, reach);
    j.lead = Math.min(limB, reach);
    const ca = this.at(a, lenA - j.cut, 0);
    const cb = this.at(b, j.lead, 0);
    const angA = Math.atan2(ca.z - cz, ca.x - cx);
    const angB = Math.atan2(cb.z - cz, cb.x - cx);
    // Travel goes to smaller angles. A road so near the one it came by is the whole way round.
    let gap = (((angA - angB) % TWO_PI) + TWO_PI) % TWO_PI;
    if (gap < 0.3) gap += TWO_PI;
    const ease = Math.min(gap * 0.4, ringEase(r));
    const a0 = angA - ease;
    const span = gap - 2 * ease;
    const p = this.at(a, lenA - j.cut, offA);
    const q = this.at(b, j.lead, offB);
    const on = (ang: number) => onRing(cx, cz, r, ang);
    const inn: number[] = [];
    curveBetween(inn, p, on(a0), 9);
    const mid: number[] = [];
    const n = Math.max(1, Math.ceil((span * r) / 1.2));
    for (let i = 1; i <= n; i++) {
      const e = on(a0 - (span * i) / n);
      mid.push(e.x, e.z);
    }
    const out: number[] = [];
    curveBetween(out, on(a0 - span), q, 9);
    j.a0 = a0;
    j.enter = lengthOf(inn);
    const tail = lengthOf(out);
    this.lay(j, [...inn, ...mid, ...out.slice(2)]);
    j.leave = j.length - tail;
    j.speed = Math.min(j.speed, RING_SPEED);
  }

  /** Keep a join's points evenly spaced, with its length and the speed its tightest bend allows. */
  private lay(j: Join, xs: number[]): void {
    const L = lengthOf(xs);
    j.length = L;
    const n = Math.max(3, Math.min(120, Math.ceil(L / 0.7) + 1));
    const pts = new Float32Array(n * 2);
    let i = 0;
    let done = 0;
    for (let k = 0; k < n; k++) {
      const want = (L * k) / (n - 1);
      let len = Math.hypot(xs[i * 2 + 2]! - xs[i * 2]!, xs[i * 2 + 3]! - xs[i * 2 + 1]!);
      while (done + len < want - 1e-6 && i * 2 + 5 < xs.length) {
        done += len;
        i++;
        len = Math.hypot(xs[i * 2 + 2]! - xs[i * 2]!, xs[i * 2 + 3]! - xs[i * 2 + 1]!);
      }
      const f = len > 0 ? Math.min(1, (want - done) / len) : 0;
      pts[k * 2] = xs[i * 2]! + (xs[i * 2 + 2]! - xs[i * 2]!) * f;
      pts[k * 2 + 1] = xs[i * 2 + 1]! + (xs[i * 2 + 3]! - xs[i * 2 + 1]!) * f;
    }
    j.pts = pts;
    // The tightest bend over a couple of metres.
    const step = L / (n - 1) || 1;
    const w = Math.max(1, Math.round(1.6 / step));
    let sharp = 0;
    for (let k = w; k + w < n; k++) {
      const ux = pts[k * 2]! - pts[(k - w) * 2]!;
      const uz = pts[k * 2 + 1]! - pts[(k - w) * 2 + 1]!;
      const vx = pts[(k + w) * 2]! - pts[k * 2]!;
      const vz = pts[(k + w) * 2 + 1]! - pts[k * 2 + 1]!;
      sharp = Math.max(sharp, Math.abs(Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz)) / (w * step));
    }
    j.speed = Math.min(j.speed, sharp > 1e-3 ? Math.max(0.75, 0.62 / Math.sqrt(sharp)) : Infinity);
  }

  /** Points along the whole way over a junction, the bits of road either side of the bend included. */
  private over(j: Join): Float32Array {
    if (j.over) return j.over;
    const out: number[] = [];
    const n = this.node(j.node);
    const lenA = Math.abs(j.a.s1 - j.a.s0);
    for (let d = n.stop.get(j.a.seg) ?? 0; d > j.cut + 0.4; d -= 1.5) {
      const p = this.at(j.a, lenA - d, j.offA);
      out.push(p.x, p.z, j.cut - d);
    }
    const steps = j.pts.length / 2 - 1;
    for (let i = 0; i <= steps; i++) out.push(j.pts[i * 2]!, j.pts[i * 2 + 1]!, (j.length * i) / steps);
    for (let d = j.lead + 1.5; d < (n.clear.get(j.b.seg) ?? 0) + 1.4; d += 1.5) {
      const p = this.at(j.b, d, j.offB);
      out.push(p.x, p.z, j.length + d - j.lead);
    }
    return (j.over = new Float32Array(out));
  }

  /**
   * How far along way `b` over a junction (metres from the start of its join) it still meets way `a`:
   * their lines come within a vehicle's width, or they leave by the same lane. -Infinity if never.
   */
  meets(a: Join, b: Join): number {
    let end = a.meets.get(b.id);
    if (end !== undefined) return end;
    end = a.to === b.to ? b.length : -Infinity;
    const near = a.long || b.long ? 3 : 2.5;
    const p = this.over(a);
    const q = this.over(b);
    for (let k = q.length - 3; k >= 0 && q[k + 2]! > end; k -= 3)
      for (let i = 0; i < p.length; i += 3)
        if ((p[i]! - q[k]!) ** 2 + (p[i + 1]! - q[k + 1]!) ** 2 < near * near) {
          end = q[k + 2]!;
          break;
        }
    a.meets.set(b.id, end);
    return end;
  }
}

function lengthOf(xs: number[]): number {
  let L = 0;
  for (let i = 2; i < xs.length; i += 2) L += Math.hypot(xs[i]! - xs[i - 2]!, xs[i + 1]! - xs[i - 1]!);
  return L;
}

function bezier(
  out: number[],
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  dx: number,
  dz: number,
  n: number,
): void {
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    const w0 = u * u * u;
    const w1 = 3 * u * u * t;
    const w2 = 3 * u * t * t;
    const w3 = t * t * t;
    out.push(w0 * ax + w1 * bx + w2 * cx + w3 * dx, w0 * az + w1 * bz + w2 * cz + w3 * dz);
  }
}

/** A place on a roundabout's ring, and the way traffic goes there. */
const onRing = (cx: number, cz: number, r: number, ang: number) => ({
  x: cx + Math.cos(ang) * r,
  z: cz + Math.sin(ang) * r,
  hx: Math.sin(ang),
  hz: -Math.cos(ang),
});

/** How far round the ring (radians) a vehicle is on it, or leaves it, from the middle of the road it takes. */
const ringEase = (r: number) => (r >= 10 ? 5.5 / r : 0.6);

/**
 * The lines a tram takes over a roundabout (`RoadShape.round`), to lay its track along: round the ring, and on
 * to it and off it at each road with track. `offset` is how far that road's track is from its middle.
 */
export function ringTracks(
  centre: Vec2,
  r: number,
  arms: { p: Vec2; dir: Vec2; offset: number }[],
): Vec2[][] {
  const n = Math.ceil((TWO_PI * r) / 2);
  const ring = Array.from({ length: n + 1 }, (_, k) => onRing(centre.x, centre.z, r, (TWO_PI * k) / n));
  const ways = arms.flatMap(({ p, dir, offset }) => {
    const ang = Math.atan2(p.z - centre.z, p.x - centre.x);
    const [onto, off]: number[][] = [[], []];
    const end = (side: number) => ({
      x: p.x - dir.z * offset * side,
      z: p.z + dir.x * offset * side,
      hx: dir.x * side,
      hz: dir.z * side,
    });
    curveBetween(onto!, end(-1), onRing(centre.x, centre.z, r, ang - ringEase(r)), 9);
    curveBetween(off!, onRing(centre.x, centre.z, r, ang + ringEase(r)), end(1), 9);
    return [onto!, off!];
  });
  return [
    ring,
    ...ways.map((xs) =>
      Array.from({ length: xs.length / 2 }, (_, k) => ({ x: xs[k * 2]!, z: xs[k * 2 + 1]! })),
    ),
  ];
}

/** A smooth curve from `p` on its way to `q` on its way: through where the two lines meet, if they do. */
function curveBetween(
  out: number[],
  p: { x: number; z: number; hx: number; hz: number },
  q: { x: number; z: number; hx: number; hz: number },
  n: number,
): void {
  const dx = q.x - p.x;
  const dz = q.z - p.z;
  const far = Math.hypot(dx, dz);
  const cross = p.hx * q.hz - p.hz * q.hx;
  let ka = far * 0.4;
  let kb = far * 0.4;
  if (Math.abs(cross) > 0.1) {
    const u = (dx * q.hz - dz * q.hx) / cross;
    const v = (p.hx * dz - p.hz * dx) / cross;
    if (u > 0.2 && v > 0.2 && u < far * 1.5 && v < far * 1.5) {
      ka = (u * 2) / 3;
      kb = (v * 2) / 3;
    }
  }
  bezier(out, p.x, p.z, p.x + p.hx * ka, p.z + p.hz * ka, q.x - q.hx * kb, q.z - q.hz * kb, q.x, q.z, n);
}
