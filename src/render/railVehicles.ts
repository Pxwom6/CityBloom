import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
} from 'three';
import type { ClientWorld } from '../client/world';
import { VEHICLE_SPEED_SCALE } from '../data/civic';
import type { Leg } from '../sim/systems/graph';
import { ModelBuilder, type ModelData } from './assets/builder';
import { REGIONAL_RAIL_CURVE, REGIONAL_RAIL_DX } from './roads';
import { LoopLines } from './loopLines';
import { CLOSE_AHEAD_TICKS, RoadFlow, type Mover } from './roadFlow';
import { TRACK, type HeightOn } from './roadShape';
import { RAIL_TRACK_OFFSET } from './roadStyle';
import { uploadInstances } from './geom';
import { pose } from './vehiclePose';

const C = (h: string) => new Color(h);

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
}): ModelData {
  const m = new ModelBuilder();
  const { len, width, height } = opts;
  const hl = len / 2;
  const hw = width / 2;
  const glass = C('#2e3c4a');
  m.box(-hl, hl, 0.35, 0.95, -hw, hw, opts.skirt);
  m.box(-hl, hl, 0.95, height, -hw, hw, opts.body, opts.roof ?? opts.body);
  // Window band down both sides.
  m.box(-hl + 0.6, hl - 0.6, 1.55, height - 0.55, -hw - 0.02, hw + 0.02, glass);
  if (opts.stripe) m.box(-hl, hl, 1.2, 1.4, -hw - 0.03, hw + 0.03, opts.stripe);
  // Windscreens and a darker cab end where the car leads.
  const ends = opts.nose === 'both' ? [1, -1] : opts.nose === 'front' ? [1] : [];
  for (const e of ends) {
    const x = e * hl;
    m.box(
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
  return m.build();
}

function locoModel(): ModelData {
  const m = new ModelBuilder();
  const hl = 9;
  const hw = 1.5;
  m.box(-hl, hl, 0.35, 1.1, -hw, hw, C('#2b2f33'));
  m.box(-hl + 0.4, hl - 3.2, 1.1, 3.9, -hw + 0.25, hw - 0.25, C('#2f5d9e'), C('#39414a'));
  m.box(hl - 3.2, hl, 1.1, 4.1, -hw, hw, C('#2f5d9e'), C('#39414a'));
  m.box(hl - 0.02, hl + 0.03, 2.8, 3.7, -hw + 0.2, hw - 0.2, C('#2e3c4a'));
  m.box(hl - 3.2, hl + 0.04, 1.1, 1.8, -hw - 0.02, hw + 0.02, C('#f2b31b'));
  m.box(-hl, -hl + 0.6, 1.1, 1.8, -hw - 0.02, hw + 0.02, C('#f2b31b'));
  for (const x of [-hl + 2.5, hl - 2.5])
    m.box(x - 1.4, x + 1.4, 0.05, 0.45, -hw + 0.2, hw - 0.2, C('#1f2326'));
  return m.build();
}

function wagonModel(a: Color, b: Color): ModelData {
  const m = new ModelBuilder();
  const hl = 7;
  const hw = 1.4;
  m.box(-hl, hl, 0.35, 1.05, -hw, hw, C('#4a4d52'));
  m.box(-hl + 0.3, -0.15, 1.05, 3.6, -hw + 0.05, hw - 0.05, a);
  m.box(0.15, hl - 0.3, 1.05, 3.6, -hw + 0.05, hw - 0.05, b);
  for (const x of [-hl + 1.8, hl - 1.8]) m.box(x - 1, x + 1, 0.05, 0.4, -hw + 0.2, hw - 0.2, C('#1f2326'));
  return m.build();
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
    { model: 'loco', len: 18 },
    ...Array.from({ length: 8 }, (_, i) => ({ model: (i % 2 ? 'wagonB' : 'wagonA') as ModelId, len: 14 })),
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
  /** Level crossings the path passes, and how far along it (Phase 2 review). */
  cross?: { node: number; d: number }[];
}

/**
 * Cars stop setting off across a crossing a little sooner, 8 s ahead, so one that has just gone has
 * cleared it before the barriers come down (at a low frame rate cars hear of a closing a frame late).
 */
const HOLD_AHEAD_TICKS = 64;
/** And keeps it closed until its tail is this far past (m). */
const CLOSE_BEHIND = 6;

/** A vehicle's round: one or more directions in turn at `v` metres a tick. */
interface Run {
  kind: 'train' | 'freight';
  loop: boolean;
  dirs: Direction[];
  consist: Consist;
  vehicles: number;
  v: number;
  /** Ticks for one round. */
  period: number;
  /** Trains (Phase 2 review): when in the round its front reaches each level crossing, in ticks. */
  passes?: { node: number; t: number }[];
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

function periodOf(dirs: Direction[], v: number): number {
  let t = 0;
  for (const d of dirs) {
    t += d.dwell.reduce((a, b) => a + b, 0);
    t += (d.stops[d.stops.length - 1]! - d.stops[0]!) / v;
  }
  return t;
}

/** Where a vehicle is `phase` ticks into its round: the path and the distance of its front. */
function locate(run: Run, phase: number): { path: Path; d: number } {
  let t = phase;
  for (const dir of run.dirs) {
    const st = dir.stops;
    for (let i = 0; i < st.length; i++) {
      if (t < dir.dwell[i]!) return { path: dir.path, d: st[i]! };
      t -= dir.dwell[i]!;
      if (i + 1 < st.length) {
        const move = (st[i + 1]! - st[i]!) / run.v;
        if (t < move) return { path: dir.path, d: st[i]! + t * run.v };
        t -= move;
      }
    }
  }
  const last = run.dirs[run.dirs.length - 1]!;
  return { path: last.path, d: last.stops[last.stops.length - 1]! };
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
  private netVersion = -1;
  private key = '';
  private m = new Matrix4();
  private a: Spot = { x: 0, y: 0, z: 0 };
  private b: Spot = { x: 0, y: 0, z: 0 };
  private car = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  private drawn = new Map<ModelId, number>();
  /** Vehicles drawn last frame, by kind (tests and stats). */
  counts = { tram: 0, train: 0, freight: 0 };
  /** Front of each drawn vehicle (tests, the follow camera). */
  readonly fronts: { kind: 'tram' | 'train' | 'freight'; x: number; y: number; z: number }[] = [];
  /** Level crossings a train is nearing or passing over (Phase 2 review): barriers down. */
  readonly closed = new Set<number>();
  /** Crossings cars mustn't set off across (a train a little further off, or closed). */
  readonly holding = new Set<number>();
  /** Ticks until the next train reaches each crossing (0 while one is on it), for cars deciding to cross. */
  readonly eta = new Map<number, number>();
  /** How the trams move among the traffic (render/roadFlow.ts), and the depots' loops they run. */
  readonly flow: RoadFlow;
  private trams: LoopLines;

  constructor(
    private world: ClientWorld,
    private heightOn: HeightOn,
    flow?: RoadFlow,
  ) {
    this.flow = flow ?? new RoadFlow(world, heightOn);
    this.trams = new LoopLines(world, this.flow, {
      mode: 'tram',
      line: TRACK,
      half: TRAM_LENGTH / 2,
      axle: 4,
      top: TRAM_SPEED,
      dwell: 12,
    });
    const mat = new MeshLambertMaterial({ vertexColors: true });
    for (const id of Object.keys(MODELS) as ModelId[]) {
      const d = MODELS[id];
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(d.pos, 3));
      g.setAttribute('normal', new BufferAttribute(d.nrm, 3));
      g.setAttribute('color', new BufferAttribute(d.col, 3));
      const mesh = new InstancedMesh(g, mat, MAX_CARS);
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

  private rebuild(): void {
    const w = this.world;
    const lines = w.lines.filter((l) => l.mode === 'train');
    const key = JSON.stringify([
      lines.map((l) => [l.mode, l.buses, l.legs, l.stopDist]),
      w.freight.map((f) => [f.id, f.legs]),
    ]);
    if (key === this.key) return;
    this.key = key;
    this.runs = [];
    const legLength = (legs: Leg[]) => legs.reduce((a, l) => a + Math.abs(l.s1 - l.s0), 0);
    for (const l of lines) {
      // Trains shuttle: out on the right-hand track and back on the other, standing alongside each
      // platform (the front a train's length past the start of the line, which runs on past its ends).
      const centre = this.pathOf(l.legs, () => 0, 0.3);
      if (!centre) continue;
      const len = consistLength(TRAIN);
      const k = centre.length / Math.max(1, legLength(l.legs));
      const at = l.stopDist.map((d) => Math.min(centre.length, d * k));
      const fwd = extended(offsetPath(centre, RAIL_TRACK_OFFSET), len / 2);
      const bwd = extended(offsetPath(reversed(centre), RAIL_TRACK_OFFSET), len / 2);
      const L = centre.length;
      const out = at.map((d) => d + len);
      const back = at.map((d) => L - d + len).sort((a, b) => a - b);
      const dirs = [
        { path: fwd, stops: out, dwell: out.map(() => 2) },
        { path: bwd, stops: back, dwell: back.map(() => 2) },
      ];
      this.runs.push({
        kind: 'train',
        loop: false,
        dirs,
        consist: TRAIN,
        vehicles: l.buses,
        v: TRAIN_SPEED,
        period: periodOf(dirs, TRAIN_SPEED),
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
      const h = (x: number, z: number) => Math.max(0, w.heightAt(x, z)) + 0.5;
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
      const dirs = [
        { path: inn, stops: [0, inn.length], dwell: [20, 30] },
        { path: outp, stops: [len, outp.length], dwell: [0, 0] },
      ];
      this.runs.push({
        kind: 'freight',
        loop: false,
        dirs,
        consist: FREIGHT,
        vehicles: 1,
        v: FREIGHT_SPEED,
        period: periodOf(dirs, FREIGHT_SPEED),
      });
    }
  }

  /** Where each run's paths pass the level crossings (a path sample within a few metres of the node). */
  private findCrossings(): void {
    const w = this.world;
    const nodes = [...w.netState.nodes.values()].filter((n) => w.junctionKind(n.id) === 'crossing');
    for (const run of this.runs)
      for (const dir of run.dirs) {
        dir.cross = [];
        const p = dir.path;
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
          if (best >= 0) dir.cross.push({ node: n.id, d: p.cum[best]! });
        }
      }
    // When in its round each train's front reaches each crossing (its timetable is fixed), so a
    // train turning back at a terminus a little way off is seen coming too.
    for (const run of this.runs) {
      run.passes = [];
      let t = 0;
      for (const dir of run.dirs) {
        const st = dir.stops;
        const at: number[] = [];
        let u = t;
        for (let i = 0; i < st.length; i++) {
          u += dir.dwell[i]!;
          at.push(u);
          if (i + 1 < st.length) u += (st[i + 1]! - st[i]!) / run.v;
        }
        for (const c of dir.cross ?? []) {
          if (c.d < st[0]! || c.d > st[st.length - 1]!) continue;
          let i = 0;
          while (i + 1 < st.length && st[i + 1]! < c.d) i++;
          run.passes.push({ node: c.node, t: at[i]! + (c.d - st[i]!) / run.v });
        }
        t = u;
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
  private drawCars(consist: Consist, front: number, at: (d: number, out: Spot) => void, lift: number): void {
    let behind = 0;
    for (const car of consist.cars) {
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
      this.meshes.get(car.model)!.setMatrixAt(i, pose(this.m, v, lift, car.flip));
      this.drawn.set(car.model, i + 1);
    }
  }

  private drawTram(m: Mover): void {
    this.flow.point(m, TRAM_LENGTH / 2, this.a);
    this.fronts.push({ kind: 'tram', x: this.a.x, y: this.a.y, z: this.a.z });
    this.counts.tram++;
    this.drawCars(TRAM, TRAM_LENGTH / 2, (d, out) => this.flow.point(m, d, out), 0.25);
  }

  update(displayTick: number): void {
    if (this.version !== this.world.transitVersion || this.netVersion !== this.world.netVersion) {
      const rebuilt = this.version !== this.world.transitVersion;
      this.version = this.world.transitVersion;
      this.netVersion = this.world.netVersion;
      if (rebuilt) this.rebuild();
      this.findCrossings();
    }
    this.trams.sync(displayTick);
    this.closed.clear();
    this.holding.clear();
    this.eta.clear();
    for (const id of this.meshes.keys()) this.drawn.set(id, 0);
    this.counts = { tram: 0, train: 0, freight: 0 };
    this.fronts.length = 0;
    for (const run of this.runs) {
      if (run.period <= 0) continue;
      for (let k = 0; k < run.vehicles; k++) {
        const phase =
          (((displayTick + (k * run.period) / run.vehicles) % run.period) + run.period) % run.period;
        const { path, d } = locate(run, phase);
        if (run.passes) {
          const over = (consistLength(run.consist) + CLOSE_BEHIND) / run.v;
          for (const c of run.passes) {
            // Ticks until its front gets there, or since it did.
            const until = (((c.t - phase) % run.period) + run.period) % run.period;
            const since = run.period - until;
            const t = since < over ? 0 : until;
            if (t < (this.eta.get(c.node) ?? Infinity)) this.eta.set(c.node, t);
            if (t < CLOSE_AHEAD_TICKS) this.closed.add(c.node);
            if (t < HOLD_AHEAD_TICKS) this.holding.add(c.node);
          }
        }
        path.at(d, run.loop, this.a);
        this.fronts.push({ kind: run.kind, x: this.a.x, y: this.a.y, z: this.a.z });
        this.counts[run.kind]++;
        this.drawCars(run.consist, d, (x, out) => path.at(x, run.loop, out), 0);
      }
    }
    this.flow.advance(displayTick);
    for (const loop of this.trams.loops) for (const m of loop.movers) if (!m.gone) this.drawTram(m);
    for (const [id, mesh] of this.meshes) {
      mesh.count = this.drawn.get(id)!;
      uploadInstances(mesh);
    }
  }
}
