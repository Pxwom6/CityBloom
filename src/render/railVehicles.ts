import { Color, DynamicDrawUsage, Group, InstancedMesh, Matrix4 } from 'three';
import type { ClientWorld } from '../client/world';
import { VEHICLE_SPEED_SCALE } from '../data/civic';
import { isRail } from '../data/roads';
import type { Leg } from '../sim/systems/graph';
import { ModelBuilder, type ModelData } from './assets/builder';
import { REGIONAL_RAIL_CURVE, REGIONAL_RAIL_DX } from './roads';
import { LoopLines } from './loopLines';
import { CLOSE_AHEAD_TICKS, RoadFlow, type Mover } from './roadFlow';
import { TRACK, type HeightOn } from './roadShape';
import { RAIL_TRACK_OFFSET } from './roadStyle';
import { uploadInstances } from './geom';
import { VehicleLights, vehicleGeometry } from './vehicleLights';
import { pose } from './vehiclePose';

const C = (h: string) => new Color(h);

/** A car's body, and the windows in it that light up after dark. */
interface Model {
  body: ModelData;
  panes?: ModelData;
}

/** One car of a tram or train: local x forward, z to the right, y up, centred on the origin. */
function railCar(opts: {
  len: number;
  width: number;
  height: number;
  body: Color;
  skirt: Color;
  stripe?: Color;
  nose?: 'front' | 'both';
  roof?: Color;
  pantograph?: boolean;
}): Model {
  const m = new ModelBuilder();
  const panes = new ModelBuilder();
  const { len, width, height } = opts;
  const hl = len / 2;
  const hw = width / 2;
  const glass = C('#2e3c4a');
  m.box(-hl, hl, 0.35, 0.95, -hw, hw, opts.skirt);
  m.box(-hl, hl, 0.95, height, -hw, hw, opts.body, opts.roof ?? opts.body);
  // Window band down both sides.
  panes.box(-hl + 0.6, hl - 0.6, 1.55, height - 0.55, -hw - 0.02, hw + 0.02, glass);
  if (opts.stripe) m.box(-hl, hl, 1.2, 1.4, -hw - 0.03, hw + 0.03, opts.stripe);
  // Windscreens and a darker cab end where the car leads.
  const ends = opts.nose === 'both' ? [1, -1] : opts.nose === 'front' ? [1] : [];
  for (const e of ends) {
    const x = e * hl;
    panes.box(
      Math.min(x, x + e * 0.04),
      Math.max(x, x + e * 0.04),
      1.45,
      height - 0.4,
      -hw + 0.25,
      hw - 0.25,
      glass,
    );
    m.box(Math.min(x, x + e * 0.05), Math.max(x, x + e * 0.05), 0.6, 0.9, -hw + 0.3, hw - 0.3, C('#f4e7a1'));
  }
  if (opts.pantograph) {
    m.box(-0.8, 0.8, height, height + 0.25, -0.7, 0.7, C('#5d636a'));
    m.box(-0.05, 0.05, height + 0.25, height + 1.1, -0.6, 0.6, C('#3a3f45'));
    m.box(-0.6, 0.6, height + 1.1, height + 1.16, -0.7, 0.7, C('#3a3f45'));
  }
  // Bogies.
  for (const x of [-hl + 2, hl - 2]) m.box(x - 1.1, x + 1.1, 0.05, 0.4, -hw + 0.2, hw - 0.2, C('#2b2f33'));
  return { body: m.build(), panes: panes.build() };
}

function locoModel(): Model {
  const m = new ModelBuilder();
  const panes = new ModelBuilder();
  const hl = 9;
  const hw = 1.5;
  m.box(-hl, hl, 0.35, 1.1, -hw, hw, C('#2b2f33'));
  m.box(-hl + 0.4, hl - 3.2, 1.1, 3.9, -hw + 0.25, hw - 0.25, C('#2f5d9e'), C('#39414a'));
  m.box(hl - 3.2, hl, 1.1, 4.1, -hw, hw, C('#2f5d9e'), C('#39414a'));
  // Its cab, in front and to both sides.
  panes.box(hl - 0.02, hl + 0.03, 2.8, 3.7, -hw + 0.2, hw - 0.2, C('#2e3c4a'));
  panes.box(hl - 2.2, hl - 0.7, 2.8, 3.7, -hw - 0.02, hw + 0.02, C('#2e3c4a'));
  m.box(hl - 3.2, hl + 0.04, 1.1, 1.8, -hw - 0.02, hw + 0.02, C('#f2b31b'));
  m.box(-hl, -hl + 0.6, 1.1, 1.8, -hw - 0.02, hw + 0.02, C('#f2b31b'));
  for (const x of [-hl + 2.5, hl - 2.5])
    m.box(x - 1.4, x + 1.4, 0.05, 0.45, -hw + 0.2, hw - 0.2, C('#1f2326'));
  return { body: m.build(), panes: panes.build() };
}

function wagonModel(a: Color, b: Color): Model {
  const m = new ModelBuilder();
  const hl = 7;
  const hw = 1.4;
  m.box(-hl, hl, 0.35, 1.05, -hw, hw, C('#4a4d52'));
  m.box(-hl + 0.3, -0.15, 1.05, 3.6, -hw + 0.05, hw - 0.05, a);
  m.box(0.15, hl - 0.3, 1.05, 3.6, -hw + 0.05, hw - 0.05, b);
  for (const x of [-hl + 1.8, hl - 1.8]) m.box(x - 1, x + 1, 0.05, 0.4, -hw + 0.2, hw - 0.2, C('#1f2326'));
  return { body: m.build() };
}

const MODELS = {
  tramEnd: railCar({
    len: 9,
    width: 2.5,
    height: 3.3,
    body: C('#efe6cf'),
    skirt: C('#2f6b52'),
    stripe: C('#2f6b52'),
    nose: 'front',
    roof: C('#d9d3c2'),
  }),
  tramMid: railCar({
    len: 8,
    width: 2.5,
    height: 3.3,
    body: C('#efe6cf'),
    skirt: C('#2f6b52'),
    stripe: C('#2f6b52'),
    roof: C('#d9d3c2'),
    pantograph: true,
  }),
  trainEnd: railCar({
    len: 20,
    width: 2.9,
    height: 3.9,
    body: C('#f2f2ee'),
    skirt: C('#3a3f45'),
    stripe: C('#c8342c'),
    nose: 'front',
    roof: C('#b9bcc2'),
  }),
  trainMid: railCar({
    len: 20,
    width: 2.9,
    height: 3.9,
    body: C('#f2f2ee'),
    skirt: C('#3a3f45'),
    stripe: C('#c8342c'),
    roof: C('#b9bcc2'),
  }),
  loco: locoModel(),
  wagonA: wagonModel(C('#b8432f'), C('#2f5d9e')),
  wagonB: wagonModel(C('#3f6b4a'), C('#d08a2c')),
};
type ModelId = keyof typeof MODELS;

/** A consist: its cars from the front, each car's model, length and whether it faces backwards. */
interface Consist {
  cars: { model: ModelId; len: number; flip?: boolean }[];
  gap: number;
}

const TRAM: Consist = {
  cars: [
    { model: 'tramEnd', len: 9 },
    { model: 'tramMid', len: 8 },
    { model: 'tramEnd', len: 9, flip: true },
  ],
  gap: 0.4,
};
const TRAIN: Consist = {
  cars: [
    { model: 'trainEnd', len: 20 },
    { model: 'trainMid', len: 20 },
    { model: 'trainMid', len: 20 },
    { model: 'trainEnd', len: 20, flip: true },
  ],
  gap: 0.8,
};
const FREIGHT: Consist = {
  cars: [
    // An engine at each end: it goes out the way it came in.
    { model: 'loco', len: 18 },
    ...Array.from({ length: 6 }, (_, i) => ({ model: (i % 2 ? 'wagonB' : 'wagonA') as ModelId, len: 14 })),
    { model: 'loco', len: 18, flip: true },
  ],
  gap: 0.8,
};

function consistLength(c: Consist): number {
  return c.cars.reduce((s, x) => s + x.len, 0) + c.gap * (c.cars.length - 1);
}

/** A polyline with heights and cumulative distances; extrapolated straight past both ends. */
class Path {
  readonly x: number[] = [];
  readonly y: number[] = [];
  readonly z: number[] = [];
  readonly cum: number[] = [];
  get length(): number {
    return this.cum[this.cum.length - 1] ?? 0;
  }
  push(x: number, y: number, z: number): void {
    const n = this.x.length;
    if (n) {
      const d = Math.hypot(x - this.x[n - 1]!, z - this.z[n - 1]!);
      if (d < 0.05) return;
      this.cum.push(this.cum[n - 1]! + d);
    } else this.cum.push(0);
    this.x.push(x);
    this.y.push(y);
    this.z.push(z);
  }
  /** Point at distance d (wraps round when `loop`). */
  at(d: number, loop: boolean, out: { x: number; y: number; z: number }): void {
    const L = this.length;
    const n = this.x.length;
    if (n < 2 || L <= 0) {
      out.x = this.x[0] ?? 0;
      out.y = this.y[0] ?? 0;
      out.z = this.z[0] ?? 0;
      return;
    }
    if (loop) d = ((d % L) + L) % L;
    let i: number;
    if (d <= 0) i = 0;
    else if (d >= L) i = n - 2;
    else {
      let lo = 0;
      let hi = n - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (this.cum[mid]! <= d) lo = mid;
        else hi = mid;
      }
      i = lo;
    }
    const seg = this.cum[i + 1]! - this.cum[i]! || 1;
    const t = (d - this.cum[i]!) / seg;
    out.x = this.x[i]! + (this.x[i + 1]! - this.x[i]!) * t;
    out.y = this.y[i]! + (this.y[i + 1]! - this.y[i]!) * Math.max(0, Math.min(1, t));
    out.z = this.z[i]! + (this.z[i + 1]! - this.z[i]!) * t;
  }
}

/** One way along a path: stop positions (front of the train, ascending) and the wait at each, ticks. */
interface Direction {
  path: Path;
  stops: number[];
  dwell: number[];
  /**
   * How far right of this track the train stood on the last way, in metres (negative: to the left). It
   * sets off from the platform it came in at and eases across on to its own track as it goes.
   */
  over: number;
}

/** A crossing stays closed until the train's tail is this far past (m). */
const CLOSE_BEHIND = 6;
/** Metres a train takes to pull away to full speed, and to stop. */
const RAMP = 70;
/** Metres it eases across to its own track in as it leaves the end of the line, and the least it needs. */
const SLIP = 60;
const SLIP_LEAST = 12;
/** What a train keeps clear ahead of it: stopped behind another, and slowing down. */
const TRAIN_GAP = 18;
const TRAIN_LOOK = 60;
/** Ticks a train takes to come to a stand when it is held, and to get going again. */
const HOLD_TICKS = 10;

/** One train on its round. */
interface Train {
  /** Ticks into the round: the clock moves it on, slower or not at all while it is held. */
  phase: number;
  /** 1 running to time, 0 held behind another train. */
  go: number;
  /** Metres it has to ease across in, this time. */
  slip: number;
  /** Where it is, worked out from its phase: which way, how far its front is, and how far it has come that way. */
  dir: number;
  d: number;
  /**
   * Points along it from its front, x and z, and how many. Easing across it takes up both tracks: the
   * same points again, on the track it is making for.
   */
  body: Float32Array;
  points: number;
  /** Standing at the end of the line, drawing up to it or only just leaving: it comes back this way. */
  turning: boolean;
}

/** A train's round: one or more ways in turn at up to `v` metres a tick. */
interface Run {
  kind: 'train' | 'freight';
  key: string;
  length: number;
  trains: Train[];
  dirs: Direction[];
  consist: Consist;
  vehicles: number;
  v: number;
  /** Ticks for one round. */
  period: number;
  /** When in the round it is on each level crossing (Phase 2 review), front to tail, in ticks. */
  passes: { node: number; on: number; off: number }[];
}

/**
 * A tram on the streets (tests, dev tools): its front, rear and the heading between them, and points
 * along its track from front to rear every `TRAM_BODY_STEP` metres (x, z pairs), since round a curve
 * the straight line from front to rear isn't where it is.
 */
export interface TramBody {
  fx: number;
  fz: number;
  rx: number;
  rz: number;
  hx: number;
  hz: number;
  pts: number[];
}
export const TRAM_BODY_STEP = 2;

interface Spot {
  x: number;
  y: number;
  z: number;
}

/** Ticks from a standstill to a standstill `m` metres on, pulling away and slowing down over `RAMP`. */
function hopTicks(m: number, v: number): number {
  return m > 0 ? (m + 2 * Math.min(RAMP, m / 2)) / v : 0;
}

/** How far into such a hop a train is after `t` ticks, and how many ticks it takes to get `d` metres in. */
function hopMetres(m: number, v: number, t: number): number {
  const ramp = Math.min(RAMP, m / 2);
  const up = (2 * ramp) / v;
  const all = hopTicks(m, v);
  if (t <= 0) return 0;
  if (t >= all) return m;
  if (t < up) return (v * t * t) / (2 * up);
  if (t > all - up) return m - (v * (all - t) ** 2) / (2 * up);
  return ramp + (t - up) * v;
}
function hopAt(m: number, v: number, d: number): number {
  const ramp = Math.min(RAMP, m / 2);
  const up = (2 * ramp) / v;
  if (d <= 0) return 0;
  if (d >= m) return hopTicks(m, v);
  if (d < ramp) return Math.sqrt((2 * up * d) / v);
  if (d > m - ramp) return hopTicks(m, v) - Math.sqrt((2 * up * (m - d)) / v);
  return up + (d - ramp) / v;
}

function periodOf(dirs: Direction[], v: number): number {
  let t = 0;
  for (const d of dirs) {
    for (const w of d.dwell) t += w;
    for (let i = 0; i + 1 < d.stops.length; i++) t += hopTicks(d.stops[i + 1]! - d.stops[i]!, v);
  }
  return t;
}

/** Ticks into one way at which a train's front gets `d` metres along it (0 before its first stop). */
function reaches(dir: Direction, v: number, d: number): number {
  const st = dir.stops;
  let t = 0;
  for (let i = 0; i < st.length; i++) {
    if (d <= st[i]!) return t;
    t += dir.dwell[i]!;
    if (i + 1 >= st.length) return t;
    const m = st[i + 1]! - st[i]!;
    if (d < st[i + 1]!) return t + hopAt(m, v, d - st[i]!);
    t += hopTicks(m, v);
  }
  return t;
}

/** Work out where a train is from how far into its round it is. */
function locate(run: Run, train: Train): void {
  let t = train.phase;
  for (let k = 0; k < run.dirs.length; k++) {
    const dir = run.dirs[k]!;
    const st = dir.stops;
    train.dir = k;
    for (let i = 0; i < st.length; i++) {
      train.d = st[i]!;
      const last = i === st.length - 1;
      train.turning = last || i === 0;
      if (t < dir.dwell[i]!) return;
      t -= dir.dwell[i]!;
      if (last) break;
      const m = st[i + 1]! - st[i]!;
      const all = hopTicks(m, run.v);
      if (t < all) {
        train.d = st[i]! + hopMetres(m, run.v, t);
        // On its way to the end of the line it will be coming back; just out of it, it still is.
        train.turning = i + 1 === st.length - 1 || (i === 0 && train.d - st[0]! < SLIP);
        return;
      }
      t -= all;
    }
  }
}

/** `p` moved `off` metres to the right of its direction (driving on the right). */
function offsetPath(p: Path, off: number): Path {
  const out = new Path();
  const n = p.x.length;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 1);
    const dx = p.x[b]! - p.x[a]!;
    const dz = p.z[b]! - p.z[a]!;
    const l = Math.hypot(dx, dz) || 1;
    out.push(p.x[i]! - (dz / l) * off, p.y[i]!, p.z[i]! + (dx / l) * off);
  }
  return out;
}

function reversed(p: Path): Path {
  const out = new Path();
  for (let i = p.x.length - 1; i >= 0; i--) out.push(p.x[i]!, p.y[i]!, p.z[i]!);
  return out;
}

/** A copy of `p` with `e` metres more track straight on past each end. */
function extended(p: Path, e: number): Path {
  const n = p.x.length;
  const out = new Path();
  const dx0 = p.x[0]! - p.x[1]!;
  const dz0 = p.z[0]! - p.z[1]!;
  const l0 = Math.hypot(dx0, dz0) || 1;
  out.push(p.x[0]! + (dx0 / l0) * e, p.y[0]!, p.z[0]! + (dz0 / l0) * e);
  for (let i = 0; i < n; i++) out.push(p.x[i]!, p.y[i]!, p.z[i]!);
  const dx1 = p.x[n - 1]! - p.x[n - 2]!;
  const dz1 = p.z[n - 1]! - p.z[n - 2]!;
  const l1 = Math.hypot(dx1, dz1) || 1;
  out.push(p.x[n - 1]! + (dx1 / l1) * e, p.y[n - 1]!, p.z[n - 1]! + (dz1 / l1) * e);
  return out;
}

const TRAM_LENGTH = consistLength(TRAM);
const MAX_CARS = 1024;
const TRAM_SPEED = (30 / 3.6) * VEHICLE_SPEED_SCALE;
const TRAIN_SPEED = (70 / 3.6) * VEHICLE_SPEED_SCALE;
const FREIGHT_SPEED = (50 / 3.6) * VEHICLE_SPEED_SCALE;
/** Ticks a train stands at a station. */
const TRAIN_DWELL = 24;
/** Metres between the points a train is felt for along its length, and either side of its track's middle. */
const BODY_STEP = 5;
const TRACK_HALF = 3.4;

/** Are two trains on top of each other? */
function touch(a: Train, b: Train): boolean {
  for (let i = 0; i < a.points; i++)
    for (let k = 0; k < b.points; k++)
      if (
        (a.body[i * 2]! - b.body[k * 2]!) ** 2 + (a.body[i * 2 + 1]! - b.body[k * 2 + 1]!) ** 2 <
        TRACK_HALF ** 2
      )
        return true;
  return false;
}

/**
 * Trams and trains (M20): each line's vehicles run along the track, stopping at every stop or station,
 * cars following each other round bends. Trams keep to their lane among the traffic (render/roadFlow.ts),
 * trains to the right-hand track (the other one on the way back); freight trains come in off the
 * regional railway to each loading terminal and go out again.
 */
export class RailVehicleRenderer {
  readonly group = new Group();
  private meshes = new Map<ModelId, InstancedMesh>();
  private runs: Run[] = [];
  private version = -1;
  private roads = -1;
  private key = '';
  private m = new Matrix4();
  private a: Spot = { x: 0, y: 0, z: 0 };
  private b: Spot = { x: 0, y: 0, z: 0 };
  private e: Spot = { x: 0, y: 0, z: 0 };
  private car = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  private drawn = new Map<ModelId, number>();
  /** Vehicles drawn last frame, by kind (tests and stats). */
  counts = { tram: 0, train: 0, freight: 0 };
  /** Front of each drawn vehicle (tests, the follow camera). */
  readonly fronts: { kind: 'tram' | 'train' | 'freight'; x: number; y: number; z: number }[] = [];
  /** Level crossings a train is nearing or passing over (Phase 2 review): barriers down. */
  readonly closed = new Set<number>();
  /** Ticks until the next train reaches each crossing (0 while one is on it), for cars deciding to cross. */
  readonly eta = new Map<number, number>();
  /** How the trams move among the traffic (render/roadFlow.ts), and the depots' loops they run. */
  readonly flow: RoadFlow;
  readonly lights: VehicleLights;
  readonly trams: LoopLines;
  private lastTick = -1;

  constructor(
    private world: ClientWorld,
    private heightOn: HeightOn,
    flow?: RoadFlow,
    lights?: VehicleLights,
  ) {
    this.flow = flow ?? new RoadFlow(world, heightOn);
    this.lights = lights ?? new VehicleLights();
    this.flow.shape.tramHalf = TRAM_LENGTH / 2;
    this.trams = new LoopLines(world, this.flow, {
      mode: 'tram',
      line: TRACK,
      half: TRAM_LENGTH / 2,
      axle: 4,
      top: TRAM_SPEED,
      dwell: 12,
    });
    for (const id of Object.keys(MODELS) as ModelId[]) {
      const d: Model = MODELS[id];
      const mesh = new InstancedMesh(vehicleGeometry(d.body, d.panes), this.lights.glowing, MAX_CARS);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.count = 0;
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      mesh.name = `rail-${id}`;
      this.meshes.set(id, mesh);
      this.group.add(mesh);
    }
  }

  /** Sample legs into a path, `side(seg)` metres right of the way they run (0: the centre line). */
  private pathOf(legs: Leg[], side: (seg: number) => number, lift: number, into = new Path()): Path | null {
    const w = this.world;
    for (const l of legs) {
      if (!w.netState.segments.has(l.seg)) return null;
      const curve = w.net.curve(l.seg);
      const dir = l.s1 >= l.s0 ? 1 : -1;
      const len = Math.abs(l.s1 - l.s0);
      const n = Math.max(1, Math.ceil(len / 3));
      const off = side(l.seg);
      for (let i = 0; i <= n; i++) {
        const s = l.s0 + (dir * len * i) / n;
        const p = curve.pointAt(s);
        const t = curve.tangentAt(s);
        const x = p.x - t.z * dir * off;
        const z = p.z + t.x * dir * off;
        into.push(x, this.heightOn(l.seg, s, x, z) + lift, z);
      }
    }
    return into.x.length >= 2 ? into : null;
  }

  /** Metres of rail past the start (0) or the end (1) of a leg, where nothing carries on from there; else Infinity. */
  private railPast(l: Leg, end: 0 | 1): number {
    const w = this.world;
    const seg = w.netState.segments.get(l.seg)!;
    const on = l.s1 >= l.s0 === !!end;
    const more = w.net
      .segmentsAt(on ? seg.b : seg.a)
      .some((id) => id !== l.seg && isRail(w.netState.segments.get(id)!.type));
    if (more) return Infinity;
    const s = end ? l.s1 : l.s0;
    return on ? w.net.curve(l.seg).length - s : s;
  }

  private rebuild(tick: number): void {
    const w = this.world;
    const lines = w.lines.filter((l) => l.mode === 'train');
    const key = JSON.stringify([
      lines.map((l) => [l.mode, l.buses, l.legs, l.stopDist]),
      w.freight.map((f) => [f.id, f.legs]),
    ]);
    if (key === this.key) return;
    this.key = key;
    // Trains whose route hasn't changed stay where they are.
    const kept = new Map(this.runs.map((r) => [r.key, r.trains]));
    this.runs = [];
    const legLength = (legs: Leg[]) => legs.reduce((a, l) => a + Math.abs(l.s1 - l.s0), 0);
    for (const l of lines) {
      // Trains shuttle: out on the right-hand track and back on the other, standing alongside each
      // platform (the front a train's length past the start of the line, which runs on past its ends).
      const centre = this.pathOf(l.legs, () => 0, 0.3);
      if (!centre) continue;
      const len = consistLength(TRAIN);
      const k = centre.length / Math.max(1, legLength(l.legs));
      // Where the rails end just past the last platform, a train stands far enough back to be on them.
      const first = Math.max(0, len / 2 - this.railPast(l.legs[0]!, 0));
      const last = Math.max(0, len / 2 - this.railPast(l.legs[l.legs.length - 1]!, 1));
      const at = l.stopDist.map((d) => Math.max(first, Math.min(centre.length - last, d * k)));
      const fwd = extended(offsetPath(centre, RAIL_TRACK_OFFSET), len / 2);
      const bwd = extended(offsetPath(reversed(centre), RAIL_TRACK_OFFSET), len / 2);
      const L = centre.length;
      const out = at.map((d) => d + len);
      const back = at.map((d) => L - d + len).sort((a, b) => a - b);
      // (At the ends of the line it stands once for arriving and once for leaving.)
      const waits = (st: number[]) =>
        st.map((_, i) => (i === 0 || i === st.length - 1 ? TRAIN_DWELL / 2 : TRAIN_DWELL));
      this.addRun(tick, kept, {
        kind: 'train',
        key: JSON.stringify([l.legs, l.stopDist]),
        dirs: [
          { path: fwd, stops: out, dwell: waits(out), over: -2 * RAIL_TRACK_OFFSET },
          { path: bwd, stops: back, dwell: waits(back), over: -2 * RAIL_TRACK_OFFSET },
        ],
        consist: TRAIN,
        vehicles: l.buses,
        v: TRAIN_SPEED,
      });
    }
    // Freight trains: in off the regional railway to each terminal's siding, a wait while loading,
    // then out the way they came on the other track.
    const hw = w.gen.params.highway;
    const link = w.railway ? w.netState.nodes.get(w.railway.outside) : undefined;
    for (const f of link ? w.freight : []) {
      const x0 = hw.lineX + REGIONAL_RAIL_DX;
      const away = Math.sign(link!.z - hw.connectZ) || 1;
      const rad = REGIONAL_RAIL_CURVE;
      const h = (x: number, z: number) => Math.max(0, w.ground.h(x, z)) + 0.3;
      const centre = new Path();
      for (let d = 900; d > rad; d -= 20) centre.push(x0, h(x0, link!.z + away * d), link!.z + away * d);
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        const bx = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * x0 + t * t * (x0 + rad);
        const bz = (1 - t) * (1 - t) * (link!.z + away * rad) + 2 * t * (1 - t) * link!.z + t * t * link!.z;
        centre.push(bx, h(bx, bz), bz);
      }
      // The link itself from where it leaves the curve, then on to the siding.
      const main = this.pathOf(f.legs, () => 0, 0.3);
      if (!main) continue;
      for (let i = 0; i < main.x.length; i++)
        if (main.x[i]! > x0 + rad + 1) centre.push(main.x[i]!, main.y[i]!, main.z[i]!);
      const len = consistLength(FREIGHT);
      const inn = offsetPath(centre, RAIL_TRACK_OFFSET);
      const outp = offsetPath(reversed(centre), RAIL_TRACK_OFFSET);
      this.addRun(tick, kept, {
        kind: 'freight',
        key: JSON.stringify([f.id, f.legs]),
        dirs: [
          { path: inn, stops: [0, inn.length], dwell: [20, 20], over: 0 },
          { path: outp, stops: [len, outp.length], dwell: [20, 0], over: -2 * RAIL_TRACK_OFFSET },
        ],
        consist: FREIGHT,
        vehicles: 1,
        v: FREIGHT_SPEED,
      });
    }
  }

  private addRun(
    tick: number,
    kept: Map<string, Train[]>,
    r: Omit<Run, 'length' | 'trains' | 'period' | 'passes'>,
  ): void {
    const period = periodOf(r.dirs, r.v);
    if (!(period > 0)) return;
    const length = consistLength(r.consist);
    const run: Run = {
      ...r,
      length,
      period,
      trains: kept.get(r.key)?.slice(0, r.vehicles) ?? [],
      passes: [],
    };
    for (let k = run.trains.length; k < run.vehicles; k++) {
      const points = Math.ceil(length / BODY_STEP) + 1;
      const t: Train = {
        phase: (tick + (k * period) / run.vehicles) % period,
        go: 1,
        slip: SLIP,
        dir: 0,
        d: 0,
        body: new Float32Array(points * 4),
        points,
        turning: false,
      };
      // Evenly spread round the timetable, but never set down on top of another.
      for (let tries = 0; tries < 24; tries++) {
        this.lay(run, t);
        if (!this.runs.some((o) => o.trains.some((x) => touch(t, x))) && !run.trains.some((x) => touch(t, x)))
          break;
        t.phase = (t.phase + period / 24) % period;
      }
      run.trains.push(t);
    }
    this.runs.push(run);
  }

  /** A point `d` metres along the way a train is going, `front` being where its front is or will be. */
  private spot(run: Run, t: Train, d: number, front: number, out: Spot): void {
    const dir = run.dirs[t.dir]!;
    dir.path.at(d, false, out);
    const gone = front - dir.stops[0]!;
    if (!dir.over || gone >= t.slip) return;
    // Still easing across from the platform it stood at.
    const u = Math.max(0, gone) / t.slip;
    const off = dir.over * (1 - u * u * (3 - 2 * u));
    dir.path.at(d + 1, false, this.e);
    const l = Math.hypot(this.e.x - out.x, this.e.z - out.z) || 1;
    const hx = (this.e.x - out.x) / l;
    const hz = (this.e.z - out.z) / l;
    out.x -= hz * off;
    out.z += hx * off;
  }

  /** Work out where a train is, and the points along it. */
  private lay(run: Run, t: Train): void {
    locate(run, t);
    const dir = run.dirs[t.dir]!;
    const gone = t.d - dir.stops[0]!;
    const n = t.body.length / 4;
    t.points = dir.over && gone > 0.5 && gone < t.slip ? 2 * n : n;
    for (let i = 0; i < t.points; i++) {
      const d = t.d - Math.min(run.length, (i % n) * BODY_STEP);
      if (i < n) this.spot(run, t, d, t.d, this.a);
      else dir.path.at(d, false, this.a);
      t.body[i * 2] = this.a.x;
      t.body[i * 2 + 1] = this.a.z;
    }
  }

  /**
   * Metres a train's front may go before it closes up on another on its track (Infinity when the way is
   * clear). One at the end of the line comes back out this way before it is on its own track, so it is
   * given the room to.
   */
  private clear(run: Run, t: Train): number {
    let best = Infinity;
    for (const r of this.runs)
      for (const o of r.trains) {
        if (o === t) continue;
        const reach = TRAIN_GAP + TRAIN_LOOK + SLIP;
        const dx = o.body[0]! - t.body[0]!;
        const dz = o.body[1]! - t.body[1]!;
        if (dx * dx + dz * dz > (reach + r.length + 10) ** 2) continue;
        const spare = o.turning ? SLIP : 0;
        for (let s = 4; s < Math.min(best, reach); s += 4) {
          this.spot(run, t, t.d + s, t.d + s, this.b);
          let hit = false;
          for (let i = 0; i < o.points && !hit; i++)
            hit = (o.body[i * 2]! - this.b.x) ** 2 + (o.body[i * 2 + 1]! - this.b.z) ** 2 < TRACK_HALF ** 2;
          if (hit) {
            best = Math.min(best, s - spare);
            break;
          }
        }
      }
    return best;
  }

  /** Move every train on by the clock, each keeping clear of the others on its track. */
  private runTrains(dt: number): void {
    for (const run of this.runs)
      for (const t of run.trains) {
        // Leaving the end of the line it waits for its own track to be clear alongside it too.
        const leaves = !!run.dirs[t.dir]!.over && t.d <= run.dirs[t.dir]!.stops[0]! + 0.5;
        const room = leaves && this.beside(run, t) ? 0 : this.clear(run, t);
        const want = Math.max(0, Math.min(1, (room - TRAIN_GAP) / TRAIN_LOOK));
        const ease = dt / HOLD_TICKS;
        t.go += Math.max(-ease, Math.min(ease, want - t.go));
        if (room < TRAIN_GAP * 0.6) t.go = Math.min(t.go, want);
        const dir = t.dir;
        t.phase = (t.phase + dt * t.go) % run.period;
        this.lay(run, t);
        if (t.dir !== dir) t.slip = SLIP;
        // How far it can ease across in before the first train standing on the track it is leaving.
        if (t.turning && t.dir > 0 && t.d <= run.dirs[t.dir]!.stops[0]!) t.slip = this.slipRoom(run, t);
      }
  }

  /** Is another train on the track this one is about to ease across to? */
  private beside(run: Run, t: Train): boolean {
    const { path, stops } = run.dirs[t.dir]!;
    for (let s = -run.length; s < SLIP; s += 4) {
      path.at(stops[0]! + s, false, this.b);
      for (const r of this.runs)
        for (const o of r.trains)
          for (let i = 0; o !== t && i < o.points; i++)
            if ((o.body[i * 2]! - this.b.x) ** 2 + (o.body[i * 2 + 1]! - this.b.z) ** 2 < TRACK_HALF ** 2)
              return true;
    }
    return false;
  }

  private slipRoom(run: Run, t: Train): number {
    const dir = run.dirs[t.dir]!;
    if (!dir.over) return SLIP;
    for (let s = 4; s < SLIP + TRAIN_GAP; s += 4) {
      this.spot(run, t, t.d + s, t.d, this.b);
      for (const r of this.runs)
        for (const o of r.trains) {
          if (o === t) continue;
          for (let i = 0; i < o.points; i++)
            if ((o.body[i * 2]! - this.b.x) ** 2 + (o.body[i * 2 + 1]! - this.b.z) ** 2 < TRACK_HALF ** 2)
              return Math.max(SLIP_LEAST, Math.min(SLIP, s - TRAIN_GAP / 2));
        }
    }
    return SLIP;
  }

  /**
   * When in its round each train is on each level crossing its way passes, from its front reaching it to
   * its tail leaving it, so one turning back at a station a little way off is seen coming too.
   */
  private findCrossings(): void {
    const w = this.world;
    const nodes = [...w.netState.nodes.values()].filter((n) => w.junctionKind(n.id) === 'crossing');
    for (const run of this.runs) {
      run.passes = [];
      let start = 0;
      for (const dir of run.dirs) {
        const p = dir.path;
        const first = dir.stops[0]!;
        const last = dir.stops[dir.stops.length - 1]!;
        const whole = periodOf([dir], run.v);
        for (const n of nodes) {
          let best = -1;
          let bd = 6 * 6;
          for (let i = 0; i < p.x.length; i++) {
            const d = (p.x[i]! - n.x) ** 2 + (p.z[i]! - n.z) ** 2;
            if (d < bd) {
              bd = d;
              best = i;
            }
          }
          if (best < 0) continue;
          const c = p.cum[best]!;
          const tail = c + run.length + CLOSE_BEHIND;
          if (c > last || tail < first) continue;
          run.passes.push({
            node: n.id,
            on: start + reaches(dir, run.v, c),
            off: start + (tail > last ? whole : reaches(dir, run.v, tail)),
          });
        }
        start += whole;
      }
    }
  }

  /** The trams on the streets, from front to rear along their track (tests, dev tools). */
  get tramBodies(): TramBody[] {
    const out: TramBody[] = [];
    for (const loop of this.trams.loops)
      for (const m of loop.movers) {
        const pts: number[] = [];
        for (let d = 0; d < TRAM_LENGTH + TRAM_BODY_STEP; d += TRAM_BODY_STEP) {
          this.flow.point(m, TRAM_LENGTH / 2 - Math.min(d, TRAM_LENGTH), this.a);
          pts.push(this.a.x, this.a.z);
        }
        const n = pts.length;
        const [fx, fz, rx, rz] = [pts[0]!, pts[1]!, pts[n - 2]!, pts[n - 1]!];
        const l = Math.hypot(fx - rx, fz - rz) || 1;
        out.push({ fx, fz, rx, rz, hx: (fx - rx) / l, hz: (fz - rz) / l, pts });
      }
    return out;
  }

  /** Draw a train or tram's cars, each between two points of the way it runs. */
  private drawCars(
    consist: Consist,
    front: number,
    at: (d: number, out: Spot) => void,
    lift: number,
    /** Going back the way it came, what was its tail leads. */
    turned = false,
    /** Somebody else draws it: only its lights are wanted. */
    seen = false,
  ): void {
    let behind = 0;
    const n = consist.cars.length;
    for (let k = 0; k < n; k++) {
      const car = consist.cars[turned ? n - 1 - k : k]!;
      at(front - behind, this.a);
      at(front - behind - car.len, this.b);
      behind += car.len + consist.gap;
      const i = this.drawn.get(car.model)!;
      if (i >= MAX_CARS) continue;
      const v = this.car;
      const dx = this.a.x - this.b.x;
      const dz = this.a.z - this.b.z;
      v.x = (this.a.x + this.b.x) / 2;
      v.y = (this.a.y + this.b.y) / 2;
      v.z = (this.a.z + this.b.z) / 2;
      v.heading = Math.atan2(dz, dx);
      v.pitch = Math.atan2(this.a.y - this.b.y, Math.max(car.len / 2, Math.hypot(dx, dz)));
      if (!seen) {
        this.meshes.get(car.model)!.setMatrixAt(i, pose(this.m, v, lift, !!car.flip !== turned));
        this.drawn.set(car.model, i + 1);
      }
      // White at the front of the train, red at the back.
      if (k === 0 || k === n - 1)
        this.lights.add(v, k === 0 ? car.len / 2 : 0, k ? car.len / 2 : 0, 0.8, lift + 0.8);
    }
  }

  private drawTram(m: Mover): void {
    this.flow.point(m, TRAM_LENGTH / 2, this.a);
    this.fronts.push({ kind: 'tram', x: this.a.x, y: this.a.y, z: this.a.z });
    this.counts.tram++;
    const seen = this.flow.near?.(m, 'tram');
    this.drawCars(TRAM, TRAM_LENGTH / 2, (d, out) => this.flow.point(m, d, out), 0.25, false, seen);
  }

  update(displayTick: number): void {
    if (this.version !== this.world.transitVersion || this.roads !== this.world.roadsVersion) {
      const rebuilt = this.version !== this.world.transitVersion;
      this.version = this.world.transitVersion;
      this.roads = this.world.roadsVersion;
      if (rebuilt) this.rebuild(displayTick);
      this.findCrossings();
    }
    const dt = this.lastTick < 0 ? 0 : Math.max(0, Math.min(30, displayTick - this.lastTick));
    this.lastTick = displayTick;
    const steps = Math.max(1, Math.ceil(dt / 2));
    if (dt > 0) for (let i = 0; i < steps; i++) this.runTrains(dt / steps);
    this.trams.sync(displayTick);
    this.closed.clear();
    this.eta.clear();
    for (const id of this.meshes.keys()) this.drawn.set(id, 0);
    this.counts = { tram: 0, train: 0, freight: 0 };
    this.fronts.length = 0;
    for (const run of this.runs)
      for (const t of run.trains) {
        for (const c of run.passes) {
          // Ticks until its front gets there if nothing holds it up, 0 while it is on it.
          const until = (((c.on - t.phase) % run.period) + run.period) % run.period;
          const left = (((c.off - t.phase) % run.period) + run.period) % run.period;
          const eta = left < until ? 0 : until;
          if (eta < (this.eta.get(c.node) ?? Infinity)) this.eta.set(c.node, eta);
          if (eta < CLOSE_AHEAD_TICKS) this.closed.add(c.node);
        }
        this.spot(run, t, t.d, t.d, this.a);
        this.fronts.push({ kind: run.kind, x: this.a.x, y: this.a.y, z: this.a.z });
        this.counts[run.kind]++;
        this.drawCars(run.consist, t.d, (x, out) => this.spot(run, t, x, t.d, out), 0, t.dir > 0);
      }
    this.flow.advance(displayTick);
    for (const loop of this.trams.loops) for (const m of loop.movers) if (!m.gone) this.drawTram(m);
    for (const [id, mesh] of this.meshes) {
      mesh.count = this.drawn.get(id)!;
      uploadInstances(mesh);
    }
  }
}
