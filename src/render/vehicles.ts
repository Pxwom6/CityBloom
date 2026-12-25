import {
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  BufferAttribute,
  BufferGeometry,
} from 'three';
import type { ClientWorld } from '../client/world';
import type { VehicleData } from '../sim/protocol';
import { snowFactor } from '../data/climate';
import type { Leg } from '../sim/systems/graph';
import { ModelBuilder, type ModelData } from './assets/builder';
import { uploadInstances } from './geom';
import { Mover, RoadFlow } from './roadFlow';
import { LONG, OUTER } from './roadShape';
import { VehicleLights } from './vehicleLights';
import { pose } from './vehiclePose';

const C = (h: string) => new Color(h);
const MAX = 512;

function truckModel(body: Color, cab: Color, stripe?: Color, long = 7.2): ModelData {
  const m = new ModelBuilder();
  // Local: x forward, z to the right, y up.
  m.box(-long / 2, long / 2 - 2.2, 0.6, 3.1, -1.15, 1.15, body);
  m.box(long / 2 - 2.2, long / 2, 0.6, 2.7, -1.1, 1.1, cab);
  m.box(long / 2 - 0.05, long / 2 + 0.02, 1.6, 2.4, -0.9, 0.9, C('#2d3b48'));
  if (stripe) m.box(-long / 2, long / 2 - 2.2, 1.6, 1.9, -1.17, 1.17, stripe);
  for (const x of [-long / 2 + 1.2, long / 2 - 1.2]) {
    m.box(x - 0.45, x + 0.45, 0, 0.9, -1.2, -0.95, C('#222'));
    m.box(x - 0.45, x + 0.45, 0, 0.9, 0.95, 1.2, C('#222'));
  }
  return m.build();
}

function carModel(body: Color, lightbar?: Color): ModelData {
  const m = new ModelBuilder();
  m.box(-2.2, 2.2, 0.35, 1.1, -0.9, 0.9, body);
  m.box(-1.1, 1.0, 1.1, 1.7, -0.8, 0.8, body);
  m.box(-1.05, 0.95, 1.15, 1.6, -0.82, 0.82, C('#34495e'));
  if (lightbar) m.box(-0.3, 0.3, 1.7, 1.9, -0.6, 0.6, lightbar);
  return m.build();
}

/** Snow plough (M22): an orange truck with a salt spreader, a wide angled blade and a beacon. */
function ploughModel(): ModelData {
  const m = new ModelBuilder();
  const orange = C('#e8792a');
  m.box(-3.4, 0.9, 0.6, 2.6, -1.15, 1.15, orange);
  m.box(-3.5, 0.95, 2.6, 2.8, -1.2, 1.2, C('#4a4f55'));
  m.box(0.9, 3.0, 0.6, 2.8, -1.1, 1.1, orange);
  m.box(2.95, 3.02, 1.7, 2.5, -0.9, 0.9, C('#2d3b48'));
  m.box(1.5, 2.1, 2.8, 3.05, -0.35, 0.35, C('#ffb21e'));
  // The blade, wider than the truck and set forward.
  m.box(3.3, 3.8, 0.1, 1.2, -1.75, 1.75, C('#f2c230'));
  m.box(3.0, 3.3, 0.5, 0.8, -0.4, 0.4, C('#555b61'));
  for (const x of [-2.3, 2.0]) {
    m.box(x - 0.45, x + 0.45, 0, 0.9, -1.2, -0.95, C('#222'));
    m.box(x - 0.45, x + 0.45, 0, 0.9, 0.95, 1.2, C('#222'));
  }
  return m.build();
}

export const VEHICLE_MODELS: Record<string, ModelData> = {
  plough: ploughModel(),
  garbage: truckModel(C('#3f8f4f'), C('#e8e8e2'), C('#f0c040')),
  fire: truckModel(C('#d0342c'), C('#d0342c'), C('#f4f4f4'), 8),
  ambulance: truckModel(C('#f4f4f2'), C('#f4f4f2'), C('#d0342c'), 6),
  police: carModel(C('#f2f4f7'), C('#2a6fdb')),
};

function toGeometry(m: ModelData): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(m.pos, 3));
  g.setAttribute('normal', new BufferAttribute(m.nrm, 3));
  g.setAttribute('color', new BufferAttribute(m.col, 3));
  return g;
}

/** Half of each kind's length and of the distance between its axles, metres. */
const SIZE: Record<string, { half: number; axle: number }> = {
  garbage: { half: 3.6, axle: 2.4 },
  fire: { half: 4, axle: 2.8 },
  ambulance: { half: 3, axle: 1.8 },
  police: { half: 2.2, axle: 1.4 },
  plough: { half: 3.6, axle: 2.2 },
};
const EMERGENCY = new Set(['fire', 'police', 'ambulance']);
/** Ploughs work at four times a service vehicle's pace and aren't slowed by snow (sim/systems/vehicles.ts). */
const PLOUGH_PACE = 4;
/** Farther behind the sim than this (m), one is put where it should be: it was held up beyond catching up. */
const LOST = 220;
/** One the sim is done with drives on home, but not for longer than this (ticks). */
const HOME_TICKS = 240;

/** Ticks it stands where it was called to when the sim had already sent it on. */
const CALL_TICKS = 8;

type Place = { x: number; y: number; z: number; kind: string; phase: VehicleData['phase']; heading: number };

interface Service {
  id: number;
  kind: string;
  m: Mover;
  /** The route as the sim last had it, and which of the mover's legs it starts at. */
  legs: Leg[];
  first: number;
  phase: VehicleData['phase'];
  /** Ticks since the sim stopped listing it. */
  over: number;
  seen: boolean;
  at: Place;
}

/**
 * Dispatched service vehicles: the sim says where each one is, and it drives there by the rules of the
 * road (render/roadFlow.ts), a little behind when it is held up and faster until it has caught up. On
 * a call with blue lights the cars pull aside; at work it stands at the kerb and they go round it.
 */
export class VehicleRenderer {
  readonly group = new Group();
  private meshes = new Map<string, InstancedMesh>();
  private counts = new Map<string, number>();
  private m = new Matrix4();
  private out = new Map<number, Service>();
  private lastTick = -1;
  private data: VehicleData[] | null = null;
  readonly flow: RoadFlow;
  readonly lights: VehicleLights;
  /** Latest positions (for picking and tests). */
  readonly positions = new Map<number, Place>();

  constructor(
    private world: ClientWorld,
    flow?: RoadFlow,
    lights?: VehicleLights,
  ) {
    this.lights = lights ?? new VehicleLights();
    this.flow = flow ?? new RoadFlow(world, (seg, s, x, z) => world.roadHeight(seg, s, x, z));
    const mat = new MeshLambertMaterial({ vertexColors: true });
    for (const [kind, model] of Object.entries(VEHICLE_MODELS)) {
      const mesh = new InstancedMesh(toGeometry(model), mat, MAX);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.count = 0;
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      mesh.name = `vehicles-${kind}`;
      this.meshes.set(kind, mesh);
      this.group.add(mesh);
    }
  }

  /** How much faster than its legs' own speeds one drives (a plough isn't slowed by the snow it clears). */
  private pace(kind: string, seg: number): number {
    if (kind !== 'plough') return 1;
    return PLOUGH_PACE * snowFactor(this.world.netState.segments.get(seg)?.snow);
  }

  /** Where the sim has a vehicle after `extra` more ticks: which leg of its route, and how far along. */
  private aim(v: VehicleData, extra: number, m: Mover, first: number): void {
    let leg = v.leg;
    let t = v.t;
    if (v.phase !== 'work') {
      let ticks = extra;
      while (ticks > 0 && leg < v.legs.length) {
        const l = v.legs[leg]!;
        const speed = Math.max(0.01, l.v * this.pace(v.kind, l.seg));
        const left = Math.abs(l.s1 - l.s0) - t;
        if (ticks * speed < left || leg === v.legs.length - 1) {
          t = Math.min(t + ticks * speed, t + left);
          break;
        }
        ticks -= left / speed;
        leg++;
        t = 0;
      }
    }
    // Called to somewhere by a junction it stands short of it, not out among those crossing.
    if (leg === v.legs.length - 1) t = Math.min(t, this.flow.beforeLine(v.legs[leg]!, m.half));
    m.goalLeg = first + leg;
    m.goalT = t;
  }

  private sameRoute(a: Leg[], b: Leg[]): boolean {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++)
      if (a[i]!.seg !== b[i]!.seg || a[i]!.s0 !== b[i]!.s0 || a[i]!.s1 !== b[i]!.s1) return false;
    return true;
  }

  /** A vehicle new to the road, or one put back where the sim has it. */
  private launch(v: VehicleData): Service | null {
    const size = SIZE[v.kind] ?? SIZE.garbage!;
    const line = v.kind === 'police' ? OUTER : LONG;
    const leg = Math.min(v.leg, v.legs.length - 1);
    this.out.delete(v.id);
    // Not on top of what is there (a little later, a little farther on), nor out in a junction.
    if (!this.world.netState.segments.has(v.legs[leg]!.seg)) return null;
    const ahead = this.flow.beforeLine(v.legs[leg]!, size.half);
    const past = v.phase === 'work' ? 0 : this.flow.pastJunction(v.legs[leg]!, size.half);
    const t = Math.min(Math.max(v.t, past), ahead);
    if (!this.flow.free(v.legs[leg]!, t, line, size.half)) return null;
    const m = new Mover(v.id, 'service', v.legs, line, size.half, size.axle);
    const at: Place = { x: 0, y: 0, z: 0, kind: v.kind, phase: v.phase, heading: 0 };
    const { id, kind, legs, phase } = v;
    const s: Service = { id, kind, m, legs, first: 0, phase, over: 0, seen: true, at };
    this.flow.add(m, leg, t);
    this.out.set(v.id, s);
    return s;
  }

  /** The sim has given it somewhere else to go: it drives on from the end of what it was doing. */
  private reroute(s: Service, v: VehicleData): Service | null {
    const m = s.m;
    const a = v.legs[0]!;
    // What it had left of the old route, as far as where the new one starts.
    const keep = m.legs.slice(m.leg);
    let end = keep.length - 1;
    for (; end >= 0; end--) {
      const l = keep[end]!;
      if (l.seg === a.seg && a.s0 >= Math.min(l.s0, l.s1) - 0.5 && a.s0 <= Math.max(l.s0, l.s1) + 0.5) break;
    }
    const last = keep[end];
    const dir = last && last.s1 < last.s0 ? -1 : 1;
    if (!last || (end === 0 && (m.join || (a.s0 - last.s0) * dir < m.t - 0.5))) {
      this.flow.remove(m);
      return this.launch(v);
    }
    keep.length = end + 1;
    // (Never quite no length: it would lose which way it was going.)
    keep[end] = { seg: last.seg, s0: last.s0, s1: last.s0 + dir * Math.max(0.3, (a.s0 - last.s0) * dir) };
    s.first = keep.length;
    m.legs = [...keep, ...v.legs];
    // Where it was going, it stops a moment all the same when it got there late.
    m.dwells = m.legs.map((_, i) => (i === end && !m.parked ? CALL_TICKS : 0));
    m.short = m.legs.map(() => 0);
    m.leg = 0;
    const join = m.join;
    this.flow.settle(m);
    if (join && m.out?.kind === join.kind) m.join = m.out;
    else if (join) {
      m.join = null;
      m.t = m.end;
    }
    return s;
  }

  update(displayTick: number): void {
    const dt = this.lastTick < 0 ? 0 : Math.max(0, displayTick - this.lastTick);
    this.lastTick = displayTick;
    const w = this.world;
    const extra = Math.max(0, Math.min(40, displayTick - w.vehiclesTick));
    const fresh = this.data !== w.vehicles;
    this.data = w.vehicles;
    this.flow.follow();
    for (const s of this.out.values()) s.seen = false;
    for (const v of w.vehicles) {
      if (!this.meshes.has(v.kind) || !v.legs.length) continue;
      let s: Service | null = this.out.get(v.id) ?? null;
      if (!s || s.m.gone) s = this.launch(v);
      else if (fresh && v.legs !== s.legs) {
        if (!this.sameRoute(v.legs, s.legs)) s = this.reroute(s, v);
        if (s) s.legs = v.legs;
      }
      if (!s) continue;
      s.seen = true;
      s.phase = v.phase;
      const m = s.m;
      this.aim(v, extra, m, s.first);
      let behind = this.flow.toGoal(m);
      if (behind > LOST || behind < -LOST) {
        this.flow.remove(m);
        s = this.launch(v);
        if (!s) continue;
        this.aim(v, extra, s.m, 0);
        behind = this.flow.toGoal(s.m);
      }
      s.m.parked = s.m.dwell > 0 || (v.phase === 'work' && behind < 1);
      s.m.blue = v.phase === 'out' && EMERGENCY.has(v.kind);
      s.m.pace = this.pace(v.kind, s.m.legs[s.m.leg]!.seg) * (1 + Math.max(0, Math.min(1, behind / 30)));
    }
    for (const s of this.out.values()) {
      if (s.seen) continue;
      if (s.m.gone) {
        this.out.delete(s.id);
        continue;
      }
      // Its work is done: it drives the rest of the way home, then is gone.
      const m = s.m;
      s.over += dt;
      m.goalLeg = m.legs.length - 1;
      const l = m.legs[m.goalLeg]!;
      m.goalT = Math.min(Math.abs(l.s1 - l.s0), this.flow.beforeLine(l, m.half));
      m.blue = m.parked = false;
      const left = this.flow.toGoal(m);
      if (left < 1 || left > LOST || s.over > HOME_TICKS) m.leaving = true;
    }
    this.flow.advance(displayTick);
    this.counts.clear();
    this.positions.clear();
    for (const s of this.out.values()) {
      const m = s.m;
      const i = this.counts.get(s.kind) ?? 0;
      if (m.gone || i >= MAX) continue;
      if (!this.flow.near?.(m, s.kind)) {
        this.meshes.get(s.kind)!.setMatrixAt(i, pose(this.m, m, 0.25));
        this.counts.set(s.kind, i + 1);
      }
      this.lights.add(m, m.half, m.half, 0.75, s.kind === 'police' ? 0.9 : 1.05);
      if (!s.seen) continue;
      const at = s.at;
      at.x = m.x;
      at.y = m.y + 0.25;
      at.z = m.z;
      at.heading = m.heading;
      // Not at work until it is seen to have got there.
      at.phase = s.phase === 'work' && !m.parked ? 'out' : s.phase;
      this.positions.set(s.id, at);
    }
    for (const [kind, mesh] of this.meshes) {
      mesh.count = this.counts.get(kind) ?? 0;
      uploadInstances(mesh);
    }
  }
}
