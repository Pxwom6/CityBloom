import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from 'three';
import type { ClientWorld } from '../client/world';
import { ROAD_TYPES } from '../data/roads';
import { VEHICLE_SPEED_SCALE } from '../data/civic';
import { ModelBuilder, type ModelData } from './assets/builder';
import { uploadInstances } from './geom';
import { busPaint, lookVersion } from './looks';
import { LoopLines } from './loopLines';
import { RoadFlow, type Mover } from './roadFlow';
import { LONG, type HeightOn } from './roadShape';
import { VehicleLights, vehicleGeometry } from './vehicleLights';
import { pose } from './vehiclePose';

const SHELTER = new Color('#e9e6de');
const ROOF = new Color('#2f5d9e');
const POLE = new Color('#6b7178');
const SIGN = new Color('#f2b31b');

function shelterModel(): ModelData {
  const m = new ModelBuilder();
  // Local: x along the road, z away from it (the shelter stands on the verge).
  m.box(-1.6, 1.6, 0, 0.12, -0.2, 1.6, new Color('#bdb8ae'));
  m.box(-1.5, 1.5, 0.12, 2.3, 1.35, 1.45, SHELTER);
  m.box(-1.5, -1.4, 0.12, 2.3, 0.1, 1.45, SHELTER);
  m.box(1.4, 1.5, 0.12, 2.3, 0.1, 1.45, SHELTER);
  m.box(-1.7, 1.7, 2.3, 2.45, -0.1, 1.6, ROOF);
  m.box(-0.9, 0.9, 0.45, 0.6, 0.9, 1.25, new Color('#8a6a4a'));
  // Stop sign on a pole at the kerb.
  m.box(-2.3, -2.2, 0, 2.8, -0.15, -0.05, POLE);
  m.box(-2.55, -1.95, 2.3, 2.9, -0.16, -0.04, SIGN);
  return m.build();
}

/** A tram stop (M20): a long raised platform at the kerb, a green glass shelter and a "T" sign. */
function tramStopModel(): ModelData {
  const m = new ModelBuilder();
  const green = new Color('#2f6b52');
  m.box(-7, 7, 0, 0.3, -0.3, 1.8, new Color('#c9c3b6'));
  m.box(-7, 7, 0.3, 0.32, -0.3, -0.05, new Color('#f1cf63'));
  m.box(-2, 2, 0.3, 2.5, 1.45, 1.55, new Color('#9fc3b4'));
  for (const x of [-2, 2]) m.box(x - 0.08, x + 0.08, 0.3, 2.5, 0.2, 1.55, green);
  m.box(-2.2, 2.2, 2.5, 2.65, 0.1, 1.75, green);
  m.box(-1, 1, 0.75, 0.9, 1.05, 1.35, new Color('#8a6a4a'));
  m.box(5.2, 5.3, 0.3, 3.2, 0.3, 0.4, POLE);
  m.box(4.95, 5.55, 2.6, 3.2, 0.26, 0.44, green);
  m.box(5.2, 5.3, 2.7, 3.1, 0.24, 0.46, SHELTER);
  m.box(5.0, 5.5, 3.0, 3.1, 0.24, 0.46, SHELTER);
  return m.build();
}

/** A bus, 11 m long and facing +x: its body, and the windows that light up after dark. */
function busModel(): { body: ModelData; panes: ModelData } {
  const m = new ModelBuilder();
  const paint = busPaint();
  const dark = new Color('#2f3b48');
  m.box(
    -5.5,
    5.5,
    0.55,
    3.05,
    -1.15,
    1.15,
    paint?.body ?? new Color('#f2b31b'),
    paint?.roof ?? new Color('#f6cf6a'),
  );
  if (paint?.hoops)
    for (const x of [-4.4, -1.9, 0.6, 3.1]) m.box(x, x + 1.1, 0.6, 3.07, -1.16, 1.16, paint.hoops);
  m.box(-5.5, 5.5, 0.4, 0.62, -1.17, 1.17, dark);
  m.box(-3.6, -1.2, 3.05, 3.25, -0.8, 0.8, new Color('#d9dcde'));
  // Doors at the kerb side, and lamps at both ends.
  for (const x of [3.6, -0.4]) m.box(x - 0.6, x + 0.6, 0.6, 2.55, 1.1, 1.18, dark);
  m.box(5.45, 5.54, 0.75, 1.0, -0.95, 0.95, new Color('#f4e7a1'));
  m.box(-5.54, -5.45, 0.8, 1.05, -0.95, 0.95, new Color('#b03a2e'));
  for (const x of [-3.7, 3.4])
    for (const z of [-1.2, 0.95]) m.box(x - 0.48, x + 0.48, 0, 0.96, z, z + 0.25, new Color('#222222'));
  const w = new ModelBuilder();
  const glass = new Color('#3d4c5a');
  for (let x = -5.1; x < 4.4; x += 1.6)
    for (const z of [-1.17, 1.09]) w.box(x, x + 1.4, 1.5, 2.45, z, z + 0.08, glass);
  w.box(5.48, 5.56, 1.35, 2.75, -1.0, 1.0, glass);
  w.box(-5.56, -5.48, 1.6, 2.5, -0.9, 0.9, glass);
  return { body: m.build(), panes: w.build() };
}

function toGeometry(m: ModelData): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(m.pos, 3));
  g.setAttribute('normal', new BufferAttribute(m.nrm, 3));
  g.setAttribute('color', new BufferAttribute(m.col, 3));
  return g;
}

/**
 * Bus stops (shelters beside the road) and the buses running each depot's loop (render/loopLines.ts):
 * they drive among the traffic by its rules and stand a moment at every stop.
 */
export class TransitRenderer {
  readonly group = new Group();
  private stops: InstancedMesh;
  private tramStops: InstancedMesh;
  private buses: InstancedMesh;
  private version = -1;
  private m = new Matrix4();
  private q = new Quaternion();
  private p = new Vector3();
  private s = new Vector3(1, 1, 1);
  private up = new Vector3(0, 1, 0);
  /** Latest bus positions (tests and stats), and each bus's place this frame (the follow camera). */
  busCount = 0;
  readonly busPoses: Mover[] = [];
  /** Where each stop's shelter stands (for picking, M20). */
  shelters: { id: number; x: number; z: number }[] = [];

  readonly flow: RoadFlow;
  readonly lights: VehicleLights;
  readonly lines: LoopLines;

  constructor(
    private world: ClientWorld,
    heightOn: HeightOn,
    flow?: RoadFlow,
    lights?: VehicleLights,
  ) {
    this.flow = flow ?? new RoadFlow(world, heightOn);
    this.lights = lights ?? new VehicleLights();
    this.lines = new LoopLines(world, this.flow, {
      mode: 'bus',
      line: LONG,
      half: 5.5,
      axle: 3.9,
      // A street's pace, a little under the cars'.
      top: (40 / 3.6) * VEHICLE_SPEED_SCALE * 0.85,
      dwell: 12,
    });
    const mat = new MeshLambertMaterial({ vertexColors: true });
    this.stops = new InstancedMesh(toGeometry(shelterModel()), mat, 1024);
    this.stops.count = 0;
    this.stops.castShadow = true;
    this.stops.name = 'bus-stops';
    this.tramStops = new InstancedMesh(toGeometry(tramStopModel()), mat, 512);
    this.tramStops.count = 0;
    this.tramStops.castShadow = true;
    this.tramStops.name = 'tram-stops';
    const bus = busModel();
    this.buses = new InstancedMesh(vehicleGeometry(bus.body, bus.panes), this.lights.glowing, 256);
    this.buses.instanceMatrix.setUsage(DynamicDrawUsage);
    this.buses.count = 0;
    this.buses.castShadow = true;
    this.buses.frustumCulled = false;
    this.buses.name = 'buses';
    this.group.add(this.stops, this.tramStops, this.buses);
  }

  private rebuild(): void {
    const w = this.world;
    let i = 0;
    let j = 0;
    this.shelters = [];
    for (const st of [...w.stops.values()].sort((a, b) => a.id - b.id)) {
      const seg = w.netState.segments.get(st.seg);
      if (!seg || i >= 1024 || j >= 512) continue;
      const curve = w.net.curve(st.seg);
      const t = curve.tangentAt(st.s);
      // Stand on the right-hand verge (driving on the right).
      const off = ROAD_TYPES[seg.type].width / 2 + 0.4;
      const x = st.x - t.z * off;
      const z = st.z + t.x * off;
      // The shelter's middle, a metre or so back from the kerb (tram platforms are longer).
      this.shelters.push({ id: st.id, x: x - t.z * 0.8, z: z + t.x * 0.8 });
      this.p.set(x, w.roadHeight(st.seg, st.s, st.x, st.z) + 0.15, z);
      this.q.setFromAxisAngle(this.up, -Math.atan2(t.z, t.x));
      this.m.compose(this.p, this.q, this.s);
      if (st.tram) this.tramStops.setMatrixAt(j++, this.m);
      else this.stops.setMatrixAt(i++, this.m);
    }
    this.stops.count = i;
    this.stops.instanceMatrix.needsUpdate = true;
    this.tramStops.count = j;
    this.tramStops.instanceMatrix.needsUpdate = true;
    // Where they stand now: three.js works that out once, and a city with no stops yet had none in view ever after.
    this.stops.computeBoundingSphere();
    this.tramStops.computeBoundingSphere();
  }

  /** The looks as the buses were painted (the sticker book, City Life). */
  private worn = lookVersion();

  update(displayTick: number): void {
    if (this.worn !== lookVersion()) {
      this.worn = lookVersion();
      const bus = busModel();
      this.buses.geometry.dispose();
      this.buses.geometry = vehicleGeometry(bus.body, bus.panes);
    }
    if (this.version !== this.world.transitVersion) {
      this.version = this.world.transitVersion;
      this.rebuild();
    }
    this.lines.sync(displayTick);
    this.flow.advance(displayTick);
    let n = 0;
    let drawn = 0;
    for (const loop of this.lines.loops)
      for (const m of loop.movers) {
        if (n >= 256 || m.gone) continue;
        this.busPoses[n++] = m;
        if (!this.flow.near?.(m, 'bus')) this.buses.setMatrixAt(drawn++, pose(this.m, m, 0.25));
        this.lights.add(m, 5.5, 5.5, 0.8, 1.1);
      }
    this.buses.count = drawn;
    uploadInstances(this.buses);
    this.busCount = n;
    this.busPoses.length = n;
  }

  /** The stop whose shelter or platform is at (x, z), if any. */
  stopAt(x: number, z: number): number | null {
    let best: number | null = null;
    let bd = 4.5;
    for (const s of this.shelters) {
      const d = Math.hypot(s.x - x, s.z - z);
      if (d < bd) {
        bd = d;
        best = s.id;
      }
    }
    return best;
  }

  /** Meshes for picking tests. */
  get meshes(): Mesh[] {
    return [this.stops, this.tramStops, this.buses];
  }
}
