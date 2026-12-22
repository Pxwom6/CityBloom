import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Points,
  ShaderMaterial,
  AdditiveBlending,
} from 'three';
import type { ClientWorld } from '../client/world';
import { TRAFFIC } from '../data/balance';
import { hourOfDay } from '../sim/time';
import type { TripSample } from '../sim/systems/traffic';
import type { Leg } from '../sim/systems/graph';
import { ModelBuilder, type ModelData } from './assets/builder';
import { uploadInstances } from './geom';
import { Mover, RoadFlow } from './roadFlow';
import { INNER, LONG, OUTER, type HeightOn } from './roadShape';
import { pose } from './vehiclePose';

const W = new Color(1, 1, 1);
const GLASS = new Color(0.22, 0.27, 0.32);
const TYRE = new Color(0.08, 0.08, 0.08);
const LIGHT = new Color(0.95, 0.9, 0.7);

/** Car bodies are white so the per-instance paint colour shows through. Local x = forward. */
function sedan(): ModelData {
  const m = new ModelBuilder();
  m.box(-2.2, 2.2, 0.35, 1.05, -0.88, 0.88, W);
  m.box(-1.2, 0.9, 1.05, 1.6, -0.8, 0.8, W);
  m.box(-1.15, 0.85, 1.1, 1.55, -0.82, 0.82, GLASS);
  m.box(2.18, 2.22, 0.6, 0.85, -0.7, 0.7, LIGHT);
  for (const x of [-1.4, 1.4])
    for (const z of [-0.9, 0.78]) m.box(x - 0.35, x + 0.35, 0, 0.7, z, z + 0.12, TYRE);
  return m.build();
}
function hatch(): ModelData {
  const m = new ModelBuilder();
  m.box(-1.8, 1.8, 0.35, 1.05, -0.85, 0.85, W);
  m.box(-1.75, 0.8, 1.05, 1.65, -0.78, 0.78, W);
  m.box(-1.7, 0.75, 1.1, 1.6, -0.8, 0.8, GLASS);
  for (const x of [-1.1, 1.15])
    for (const z of [-0.88, 0.76]) m.box(x - 0.33, x + 0.33, 0, 0.66, z, z + 0.12, TYRE);
  return m.build();
}
function van(): ModelData {
  const m = new ModelBuilder();
  m.box(-2.4, 2.4, 0.4, 2.2, -0.95, 0.95, W);
  m.box(1.7, 2.42, 1.3, 2.0, -0.9, 0.9, GLASS);
  for (const x of [-1.5, 1.5])
    for (const z of [-1, 0.86]) m.box(x - 0.38, x + 0.38, 0, 0.76, z, z + 0.14, TYRE);
  return m.build();
}
function truck(): ModelData {
  const m = new ModelBuilder();
  // Cab in paint colour, box body in off-white.
  m.box(2.2, 4, 0.5, 2.6, -1.1, 1.1, W);
  m.box(3.95, 4.02, 1.6, 2.4, -0.95, 0.95, GLASS);
  m.box(-4, 2.1, 0.7, 3.4, -1.2, 1.2, new Color(0.93, 0.93, 0.9));
  for (const x of [-3, -1.8, 3.1])
    for (const z of [-1.22, 1.05]) m.box(x - 0.45, x + 0.45, 0, 0.9, z, z + 0.17, TYRE);
  return m.build();
}

const MODELS = { sedan: sedan(), hatch: hatch(), van: van(), truck: truck() } as const;
type ModelName = keyof typeof MODELS;
const MAX_LIGHTS = 360 * 4;
const PAINT = [
  '#d9d9d6',
  '#565b63',
  '#8a9099',
  '#b7312c',
  '#2f5d9e',
  '#e6e1d3',
  '#3f6b4a',
  '#c79a3b',
  '#5a3e6b',
  '#f2f2ef',
].map((h) => new Color(h));
const TRUCK_PAINT = ['#d0342c', '#2f5d9e', '#e8b43a', '#3f6b4a', '#e6e1d3'].map((h) => new Color(h));

/** Half of each model's length and of the distance between its axles, metres. */
const SIZE: Record<ModelName, { half: number; axle: number }> = {
  sedan: { half: 2.2, axle: 1.4 },
  hatch: { half: 1.8, axle: 1.1 },
  van: { half: 2.4, axle: 1.5 },
  truck: { half: 4, axle: 2.7 },
};

/** A visible car, van or lorry on one of the trips the sim sampled. */
export class Car extends Mover {
  constructor(
    id: number,
    readonly trip: TripSample,
    legs: Leg[],
    readonly model: ModelName,
    readonly color: Color,
    readonly lane: number,
  ) {
    const s = SIZE[model];
    super(id, 'car', legs, model === 'truck' ? LONG : lane ? OUTER : INNER, s.half, s.axle);
  }
}

export function toGeometry(m: ModelData): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(m.pos, 3));
  g.setAttribute('normal', new BufferAttribute(m.nrm, 3));
  g.setAttribute('color', new BufferAttribute(m.col, 3));
  return g;
}

function reversed(legs: Leg[]): Leg[] {
  return [...legs].reverse().map((l) => ({ seg: l.seg, s0: l.s1, s1: l.s0 }));
}

/**
 * Visible traffic: a representative number of cars and trucks driving the sampled trips (real
 * routes from the sim's assignment). How many are out follows the hour's share of the rush hour;
 * how they drive is render/roadFlow.ts. Purely visual: nothing here feeds back into the sim.
 */
export class TrafficRenderer {
  readonly group = new Group();
  /** Most cars on screen at once (quality setting). */
  maxCars = 360;
  private meshes = new Map<ModelName, InstancedMesh>();
  cars: Car[] = [];
  private nextId = 1;
  private lastTick = -1;
  private spawnDebt = 0;
  private counts = new Map<ModelName, number>();
  private m = new Matrix4();
  /** How everything on the roads moves (render/roadFlow.ts). */
  readonly flow: RoadFlow;

  /** Head and tail lights at night: one additive point system (4 points per car). */
  private lights: Points;
  private lightPos = new Float32Array(MAX_LIGHTS * 3);
  private lightCol = new Float32Array(MAX_LIGHTS * 3);
  night = 0;

  constructor(
    private world: ClientWorld,
    heightOn: HeightOn,
    flow?: RoadFlow,
  ) {
    this.flow = flow ?? new RoadFlow(world, heightOn);
    const lg = new BufferGeometry();
    lg.setAttribute('position', new BufferAttribute(this.lightPos, 3));
    lg.setAttribute('color', new BufferAttribute(this.lightCol, 3));
    lg.setDrawRange(0, 0);
    this.lights = new Points(
      lg,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexColors: true,
        uniforms: { uScale: { value: 1 } },
        vertexShader: /* glsl */ `
          varying vec3 vCol;
          uniform float uScale;
          void main() {
            vCol = color;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = max(2.0, 0.9 * uScale / max(1.0, -mv.z));
          }`,
        fragmentShader: /* glsl */ `
          varying vec3 vCol;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            if (d > 0.5) discard;
            float a = smoothstep(0.5, 0.0, d);
            gl_FragColor = vec4(vCol * a * 1.5, a);
          }`,
      }),
    );
    this.lights.frustumCulled = false;
    this.lights.renderOrder = 9;
    this.group.add(this.lights);
    const mat = new MeshLambertMaterial({ vertexColors: true });
    for (const [name, model] of Object.entries(MODELS) as [ModelName, ModelData][]) {
      const mesh = new InstancedMesh(toGeometry(model), mat, 512);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.count = 0;
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      mesh.name = `traffic-${name}`;
      this.meshes.set(name, mesh);
      this.group.add(mesh);
    }
  }

  private daily = 0;
  private dailyVersion = -1;

  /**
   * Are the streets as full as they should look? Cars stop setting out once a good few are standing in
   * queues: one in four where the sim has a junction over its capacity, far fewer where it says the
   * traffic flows (every car shown stands for many, and a small town's streets filled bumper to bumper).
   */
  private full(): boolean {
    let n = 0;
    for (const c of this.cars) if (c.waited > 25) n++;
    return n > 4 && n > this.cars.length * (this.world.worstJunctionVC() > 1 ? 0.25 : 0.08);
  }

  get count(): number {
    return this.cars.length;
  }

  /** Dev: each model's drawn instances and how many have a black colour. */
  colourStats(): Record<string, { count: number; black: number; hasColour: boolean; sample: number[] }> {
    const out: Record<string, { count: number; black: number; hasColour: boolean; sample: number[] }> = {};
    for (const [name, mesh] of this.meshes) {
      const c = mesh.instanceColor?.array as Float32Array | undefined;
      let black = 0;
      for (let i = 0; c && i < mesh.count; i++) if (c[i * 3]! + c[i * 3 + 1]! + c[i * 3 + 2]! < 0.05) black++;
      out[name] = { count: mesh.count, black, hasColour: !!c, sample: c ? [...c.slice(0, 9)] : [] };
    }
    return out;
  }

  /** Car nearest a ground point (within `r` metres), for clicking. */
  carAt(x: number, z: number, r = 5): Car | null {
    let best: Car | null = null;
    let bd = r;
    for (const c of this.cars) {
      const d = Math.hypot(c.x - x, c.z - z);
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
    return best;
  }

  car(id: number): Car | undefined {
    return this.cars.find((c) => c.id === id);
  }

  /** Metres a car still has to drive on its trip (photo mode's follow camera picks long ones). */
  remaining(c: Car): number {
    let m = c.join ? c.join.cut - c.len : -c.t;
    for (let i = c.leg; i < c.legs.length; i++) m += Math.abs(c.legs[i]!.s1 - c.legs[i]!.s0);
    return Math.max(0, m);
  }

  private spawn(hour: number): void {
    const trips = this.world.trips;
    if (!trips.length) return;
    const trip = trips[Math.floor(Math.random() * trips.length)]!;
    if (!trip.legs.every((l) => this.world.netState.segments.has(l.seg))) return;
    // Commuters head to work in the morning and home in the evening.
    let back = false;
    const commuting =
      trip.purpose === 'work' || trip.purpose === 'incommute' || trip.purpose === 'outcommute';
    if (commuting) back = hour >= 13 || hour < 4 ? Math.random() < 0.85 : Math.random() < 0.15;
    else if (trip.purpose === 'shop' || trip.purpose === 'regionshop' || trip.purpose === 'visit')
      back = Math.random() < 0.5;
    const freight = trip.purpose === 'freight' || trip.purpose === 'export' || trip.purpose === 'import';
    const r = Math.random();
    const model: ModelName = freight ? 'truck' : r < 0.55 ? 'sedan' : r < 0.85 ? 'hatch' : 'van';
    const paint = freight ? TRUCK_PAINT : PAINT;
    const legs = back ? (trip.back ?? reversed(trip.legs)) : trip.legs;
    if (!this.world.netState.segments.has(legs[0]!.seg)) return;
    const closed = this.flow.closedStreets;
    if (closed.size && legs.some((l) => closed.has(l.seg))) return;
    const lane = Math.random() < 0.5 ? 1 : 0;
    const c = new Car(
      this.nextId++,
      trip,
      legs,
      model,
      paint[Math.floor(Math.random() * paint.length)]!,
      lane,
    );
    // Not on top of what is already there (M19), and not on a level crossing or its rails (Phase 2
    // review: a trip can start at a crossing's own node).
    const t = this.flow.setOut(legs[0]!, c.half);
    if (!this.flow.free(legs[0]!, t, c.line, c.half) || this.flow.nearCrossing(legs[0]!, t, 12)) return;
    this.cars.push(c);
    this.flow.add(c, 0, t);
  }

  /** Pixels per metre at distance 1, for sizing the light sprites. */
  setScale(pxPerMetre: number): void {
    (this.lights.material as ShaderMaterial).uniforms.uScale!.value = pxPerMetre;
  }

  update(displayTick: number): void {
    const dt = this.lastTick < 0 ? 0 : Math.max(0, Math.min(30, displayTick - this.lastTick));
    this.lastTick = displayTick;
    const hour = hourOfDay(displayTick);
    const share = TRAFFIC.profile[Math.floor(hour)] ?? 0.5;
    // How many should be out: proportional to the day's trips at this hour, capped.
    if (this.dailyVersion !== this.world.trafficVersion) {
      this.dailyVersion = this.world.trafficVersion;
      this.daily = 0;
      for (const v of this.world.traffic.values()) this.daily += v;
    }
    const target = Math.min(this.maxCars, Math.round(Math.sqrt(this.daily) * 1.6 * share));
    if (dt > 0 && this.cars.length < target && !this.full()) {
      this.spawnDebt += Math.min(target - this.cars.length, 2 + dt * 0.8);
      while (this.spawnDebt >= 1 && this.cars.length < target) {
        this.spawn(hour);
        this.spawnDebt -= 1;
      }
    }
    this.flow.advance(displayTick);
    const alive = this.cars;
    let kept = 0;
    this.counts.clear();
    for (let k = 0; k < alive.length; k++) {
      const c = alive[k]!;
      if (c.gone) continue;
      alive[kept++] = c;
      const i = this.counts.get(c.model) ?? 0;
      if (i >= 512) continue;
      const mesh = this.meshes.get(c.model)!;
      mesh.setMatrixAt(i, pose(this.m, c, 0.2));
      mesh.setColorAt(i, c.color);
      this.counts.set(c.model, i + 1);
    }
    alive.length = kept;
    // Lights after dark.
    let nl = 0;
    if (this.night > 0.25) {
      const k = Math.min(1, (this.night - 0.25) / 0.4);
      for (const c of alive) {
        if (nl + 4 > MAX_LIGHTS) break;
        const len = c.model === 'truck' ? 4 : c.model === 'van' ? 2.4 : c.model === 'hatch' ? 1.8 : 2.2;
        const hx = Math.cos(c.heading);
        const hz = Math.sin(c.heading);
        for (const [f, side, r, g, b] of [
          [len, 0.6, 1, 0.92, 0.7],
          [len, -0.6, 1, 0.92, 0.7],
          [-len, 0.6, 0.9, 0.08, 0.05],
          [-len, -0.6, 0.9, 0.08, 0.05],
        ] as const) {
          const i = nl * 3;
          this.lightPos[i] = c.x + hx * f - hz * side;
          this.lightPos[i + 1] = c.y + 0.7;
          this.lightPos[i + 2] = c.z + hz * f + hx * side;
          this.lightCol[i] = r * k;
          this.lightCol[i + 1] = g * k;
          this.lightCol[i + 2] = b * k;
          nl++;
        }
      }
    }
    const lg = this.lights.geometry;
    // Only the lights and cars in use are sent to the GPU (see `uploadInstances`).
    if (nl > 0) {
      for (const name of ['position', 'color']) {
        const a = lg.getAttribute(name) as BufferAttribute;
        a.clearUpdateRanges();
        a.addUpdateRange(0, nl * 3);
        a.needsUpdate = true;
      }
    }
    lg.setDrawRange(0, nl);
    for (const [name, mesh] of this.meshes) {
      mesh.count = this.counts.get(name) ?? 0;
      uploadInstances(mesh);
    }
  }
}
