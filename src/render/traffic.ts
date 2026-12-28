import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  type Vector3,
} from 'three';
import type { ClientWorld } from '../client/world';
import type { PersonId } from '../client/peopleWho';
import { TRAFFIC } from '../data/balance';
import { hourOfDay } from '../sim/time';
import { againstArrows, type TripSample } from '../sim/systems/traffic';
import type { Leg } from '../sim/systems/graph';
import { ModelBuilder, type ModelData } from './assets/builder';
import { uploadInstances, withColours } from './geom';
import { carPaints, lookVersion } from './looks';
import { Mover, RoadFlow } from './roadFlow';
import { INNER, LONG, OUTER, type HeightOn } from './roadShape';
import { VehicleLights } from './vehicleLights';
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

/** A car heading for a road that is closed turns off this far (m) before the end of the one before. */
const TURN_OFF = 25;

/** A visible car, van or lorry on one of the trips the sim sampled. */
export class Car extends Mover {
  /** Which resident is at the wheel, if one is (`TrafficRenderer.who`). */
  who?: PersonId | number;

  constructor(
    id: number,
    readonly trip: TripSample,
    legs: Leg[],
    readonly model: ModelName,
    public color: Color,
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

/** The most cars of a kind drawn at once. */
const MOST = 512;

/** A car's shape, for as many as there may be of it. */
function many(shape: BufferGeometry, material: InstancedMesh['material'], name: string): InstancedMesh {
  const mesh = new InstancedMesh(shape, material, MOST);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.count = 0;
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  mesh.name = name;
  return withColours(mesh);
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
  private countsAfar = new Map<ModelName, number>();
  private m = new Matrix4();
  /** How everything on the roads moves (render/roadFlow.ts). */
  readonly flow: RoadFlow;
  /** How clear of a battle's units (x, z) is: 1, falling to 0 (`BattleStreets.carShare`). */
  clearance: (x: number, z: number) => number = () => 1;

  /** Who sets out on a trip (`People.setsOut`): nobody is out twice at once. Null: nobody is left to. */
  who: ((trip: TripSample, driving: boolean) => PersonId | number | null | undefined) | null = null;

  /** Everyone's lights after dark (render/vehicleLights.ts). */
  readonly lights: VehicleLights;

  constructor(
    private world: ClientWorld,
    heightOn: HeightOn,
    flow?: RoadFlow,
    lights?: VehicleLights,
  ) {
    this.flow = flow ?? new RoadFlow(world, heightOn);
    this.lights = lights ?? new VehicleLights();
    const mat = new MeshLambertMaterial({ vertexColors: true });
    for (const [name, model] of Object.entries(MODELS) as [ModelName, ModelData][]) {
      const mesh = many(toGeometry(model), mat, `traffic-${name}`);
      this.meshes.set(name, mesh);
      this.group.add(mesh);
    }
  }

  private daily = 0;
  private dailyVersion = -1;
  /**
   * From down in the street, or a seat on a ride, nearly every car is behind a corner of the picture or behind one's
   * back: only those that can be seen are drawn, or whose shadow might be. Null: from the map, all of them.
   */
  view: { eye: Vector3; sees: (x: number, y: number, z: number, r: number) => boolean } | null = null;
  /** The plain shapes, for whichever cars are too far off for the others to show (`dress`). */
  private readonly afar = new Map<ModelName, InstancedMesh>();
  private near = Infinity;
  private plain: Map<string, { geometry: BufferGeometry; material: InstancedMesh['material'] }> | null = null;

  /**
   * Other shapes for the cars, seen from close by in the street (src/street/toys.ts), and a paint for all of them but
   * those with one of their own; null: as they were again. They have twenty times the triangles: past `near` metres a car
   * keeps its plain one.
   */
  dress(
    as: {
      shapes: Record<ModelName, BufferGeometry>;
      paint: MeshLambertMaterial;
      own?: Partial<Record<ModelName, MeshLambertMaterial>>;
      near?: number;
    } | null,
  ): void {
    this.near = as?.near ?? Infinity;
    this.plain ??= new Map(
      [...this.meshes].map(([name, m]) => [name, { geometry: m.geometry, material: m.material }]),
    );
    for (const [name, mesh] of this.meshes) {
      const was = this.plain.get(name)!;
      mesh.geometry = as?.shapes[name as ModelName] ?? was.geometry;
      mesh.material = as?.own?.[name] ?? as?.paint ?? was.material;
      let far = this.afar.get(name);
      if (this.near < Infinity && !far) {
        far = many(was.geometry, was.material, `traffic-${name}-afar`);
        this.afar.set(name, far);
        this.group.add(far);
      }
      if (far && !as) {
        this.group.remove(far);
        this.afar.delete(name);
        far.dispose();
      }
    }
  }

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

  /** Roads shut by an earthquake's damage or under water: barriers stand across both their ends. */
  private shut: ReadonlySet<number> = new Set();
  private shutVersion = -1;

  /**
   * The part of a trip's way that can be driven today, or none of it. The trips are as they were when the sim
   * last worked them out, and theirs is the way from door to door: those who live or work on a road that is shut
   * walk to the open one, and nobody drives against the arrows of a road made one-way since.
   */
  private asRoadsAre(legs: Leg[]): Leg[] {
    const { segments } = this.world.netState;
    let [from, to] = [0, legs.length];
    while (from < to && this.shut.has(legs[from]!.seg)) from++;
    while (to > from && this.shut.has(legs[to - 1]!.seg)) to--;
    const way = to - from < legs.length ? legs.slice(from, to) : legs;
    return way.every((l) => segments.has(l.seg) && !this.shut.has(l.seg)) && !againstArrows(segments, way)
      ? way
      : [];
  }

  /** Is a car on a road that was shut under it, or turned round, or about to drive into one? */
  private stranded(c: Car): boolean {
    const { segments } = this.world.netState;
    const last = c.join || c.len - c.t < TURN_OFF ? c.leg + 1 : c.leg;
    for (let i = c.leg; i <= last && i < c.legs.length; i++) {
      const l = c.legs[i]!;
      if (this.shut.has(l.seg) || (l.s1 - l.s0) * (segments.get(l.seg)?.oneway ?? 0) < 0) return true;
    }
    return false;
  }

  private spawn(hour: number): void {
    const trips = this.world.trips;
    if (!trips.length) return;
    const trip = trips[Math.floor(Math.random() * trips.length)]!;
    // (On foot to the ferry, or from it: the walkers' own.)
    if (trip.foot) return;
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
    // (Goods for the ferry go by van: City Life.)
    const model: ModelName = freight
      ? trip.ferry
        ? 'van'
        : 'truck'
      : r < 0.55
        ? 'sedan'
        : r < 0.85
          ? 'hatch'
          : 'van';
    const paint = freight ? TRUCK_PAINT : (carPaints() ?? PAINT);
    let legs = this.asRoadsAre(back ? (trip.back ?? reversed(trip.legs)) : trip.legs);
    if (!legs.length) return;
    const closed = this.flow.closedStreets;
    // (Driving to a festival or a match, they get out where its street is closed.)
    if (closed.size && trip.purpose === 'event') {
      const shut = legs.findIndex((l) => closed.has(l.seg));
      if (shut > 0) legs = legs.slice(0, shut);
    }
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
    if (t === null) return;
    if (!this.flow.free(legs[0]!, t, c.line, c.half) || this.flow.nearCrossing(legs[0]!, t, 12)) return;
    const who = this.who?.(trip, true);
    if (who === null) return;
    c.who = who;
    this.cars.push(c);
    this.flow.add(c, 0, t);
  }

  /** The looks as the cars out now were painted (the sticker book, City Life). */
  private worn = 0;

  /** A look put on or taken off: the cars already out are painted at once. */
  private repaint(): void {
    this.worn = lookVersion();
    const paint = carPaints() ?? PAINT;
    for (const c of this.cars) if (c.model !== 'truck') c.color = paint[c.id % paint.length]!;
  }

  update(displayTick: number): void {
    if (this.worn !== lookVersion()) this.repaint();
    const dt = this.lastTick < 0 ? 0 : Math.max(0, Math.min(30, displayTick - this.lastTick));
    this.lastTick = displayTick;
    if (this.shutVersion !== this.world.disastersVersion) {
      this.shutVersion = this.world.disastersVersion;
      const { damaged, flooded } = this.world.disasters;
      this.shut = new Set([...damaged, ...flooded]);
    }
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
    this.countsAfar.clear();
    const { view, near } = this;
    for (let k = 0; k < alive.length; k++) {
      const c = alive[k]!;
      if (c.gone) continue;
      // A tank is coming: whoever is in its way leaves the road. So does one whose road has been closed.
      if (this.clearance(c.x, c.z) < 1 || this.stranded(c)) c.leaving = true;
      alive[kept++] = c;
      if (c.size > 0.6) this.lights.add(c, c.half, c.half, 0.6, 0.9);
      if (view && !view.sees(c.x, c.y, c.z, c.half)) continue;
      const plain = !!view && Math.hypot(c.x - view.eye.x, c.y - view.eye.y, c.z - view.eye.z) > near;
      const counts = plain ? this.countsAfar : this.counts;
      const i = counts.get(c.model) ?? 0;
      if (i >= MOST) continue;
      const mesh = (plain ? this.afar : this.meshes).get(c.model)!;
      mesh.setMatrixAt(i, pose(this.m, c, 0.2));
      mesh.setColorAt(i, c.color);
      counts.set(c.model, i + 1);
    }
    alive.length = kept;
    for (const [meshes, counts] of [
      [this.meshes, this.counts],
      [this.afar, this.countsAfar],
    ] as const)
      for (const [name, mesh] of meshes) {
        mesh.count = counts.get(name) ?? 0;
        uploadInstances(mesh);
      }
  }
}
