import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from 'three';
import type { ClientWorld } from '../client/world';
import { CIVIC } from '../data/civic';
import { ModelBuilder, type ModelData } from './assets/builder';
import { plane } from './assets/specialModels';
import { buildingYaw } from './buildings';
import { uploadInstances } from './geom';
import type { Ship } from './ferryRun';
import { PLANE_ROUND, SHIP_ROUND, planeAt, shipAt, type Placed } from './portTracks';

/**
 * Planes and ships (M23). Each airport has planes landing, standing at a gate and taking off again,
 * more of them the more visitors fly in; each seaport has container ships sailing in from the open
 * water to its berth, lying alongside a while, and sailing out again (render/portTracks.ts). They
 * follow the city's clock (paused when it is) and are drawn as instanced meshes, a draw call each.
 */

const C = (h: string) => new Color(h);
const MAX = 12;

function planeModel(): ModelData {
  const m = new ModelBuilder();
  plane(m, 0, 0, 0, 30, C('#1f6fb2'));
  return m.build();
}

function shipModel(): ModelData {
  const m = new ModelBuilder();
  const L = 120;
  const B = 9;
  // Hull (dark below, red antifouling at the waterline), a bridge aft and containers on deck.
  m.box(-L / 2 + 6, L / 2 - 8, -4, 6, -B, B, C('#2b3440'), C('#8b8f94'));
  m.box(L / 2 - 8, L / 2, -2, 6, -B * 0.6, B * 0.6, C('#2b3440'));
  m.box(-L / 2, -L / 2 + 6, -2, 6, -B * 0.8, B * 0.8, C('#2b3440'));
  m.box(-L / 2 + 6, L / 2 - 8, -4.2, -1.5, -B - 0.05, B + 0.05, C('#a8392f'));
  m.box(-L / 2 + 4, -L / 2 + 18, 6, 20, -B + 1, B - 1, C('#f2f2ee'));
  m.box(-L / 2 + 4.5, -L / 2 + 17.5, 16.5, 18.5, -B + 0.9, B - 0.9, C('#34495e'));
  m.box(-L / 2 + 8, -L / 2 + 12, 20, 26, -1.2, 1.2, C('#d9a33a'));
  const cols = [C('#c9423a'), C('#1f6fb2'), C('#2f8f5a'), C('#e0913a'), C('#8a8f96'), C('#d9c23a')];
  let k = 0;
  for (let x = -L / 2 + 22; x < L / 2 - 16; x += 13)
    for (const z of [-B + 1, -2.6, 3.8 - 1])
      for (let t = 0; t < 2 + ((k * 7) % 3); t++)
        m.box(
          x,
          x + 12,
          6 + t * 2.6,
          8.5 + t * 2.6,
          z,
          z + 5,
          cols[((k++ * 2654435761) % 97) % cols.length]!,
        );
  return m.build();
}

function mesh(d: ModelData, name: string): InstancedMesh {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(d.pos, 3));
  g.setAttribute('normal', new BufferAttribute(d.nrm, 3));
  g.setAttribute('color', new BufferAttribute(d.col, 3));
  const m = new InstancedMesh(g, new MeshLambertMaterial({ vertexColors: true }), MAX);
  m.instanceMatrix.setUsage(DynamicDrawUsage);
  m.count = 0;
  m.castShadow = true;
  m.frustumCulled = false;
  m.name = name;
  return m;
}

export class PortRenderer {
  readonly group = new Group();
  private planes = mesh(planeModel(), 'planes');
  private ships = mesh(shipModel(), 'ships');
  private m = new Matrix4();
  private q = new Quaternion();
  private p = new Vector3();
  private s = new Vector3(1, 1, 1);
  private up = new Vector3(0, 1, 0);
  private tilt = new Quaternion();
  private across = new Vector3(0, 0, 1);
  private at: Placed = { x: 0, y: 0, z: 0, h: 0, pitch: 0, size: 1 };
  /** How wide each seaport's ships swing in and out, and the water it was worked out for. */
  private bends = new Map<number, { key: string; berth: { x: number; z: number } | null; bend: number }>();
  /** Drawn last frame (tests and stats), with their positions. */
  counts = { planes: 0, ships: 0 };
  readonly shown: { kind: 'plane' | 'ship'; x: number; y: number; z: number }[] = [];
  /** The ships drawn last frame and how they were moving, for the ferries to give way to (City Life). */
  readonly sailing: (Ship & { id: string })[] = [];
  private lastTick = 0;

  constructor(private world: ClientWorld) {
    this.group.name = 'ports';
    this.group.add(this.planes, this.ships);
  }

  private put(
    mesh: InstancedMesh,
    i: number,
    x: number,
    y: number,
    z: number,
    heading: number,
    pitch: number,
    size: number,
  ): void {
    this.p.set(x, y, z);
    this.q.setFromAxisAngle(this.up, heading);
    if (pitch) this.q.multiply(this.tilt.setFromAxisAngle(this.across, pitch));
    this.s.setScalar(Math.max(0.01, size));
    mesh.setMatrixAt(i, this.m.compose(this.p, this.q, this.s));
  }

  /**
   * A seaport's berth, the first deep water out from the back of the quay (as the sim finds it), and how
   * wide a ship can swing round to it and stay in the water. Worked out when the ground changes.
   */
  private berth(
    id: number,
    yaw: number,
    depth: number,
    at: (lx: number, lz: number) => { x: number; z: number },
  ): { berth: { x: number; z: number } | null; bend: number } {
    const w = this.world;
    const key = `${w.terrainVersion}/${yaw}/${at(0, 0).x}/${at(0, 0).z}`;
    const was = this.bends.get(id);
    if (was?.key === key) return was;
    let berth: { x: number; z: number } | null = null;
    let from = 0;
    for (let d = 20; d <= 70 && !berth; d += 10) {
      const p = at(0, depth / 2 + d);
      if (w.heightAt(p.x, p.z) <= -6) berth = p;
      from = depth / 2 + d;
    }
    // The widest swing that keeps to the water both ways; in a narrow inlet, the tightest.
    let bend = 40;
    const o: Placed = { x: 0, y: 0, z: 0, h: 0, pitch: 0, size: 1 };
    for (const r of berth ? [130, 100, 70, 50] : []) {
      let wet = true;
      for (let t = 0; t < SHIP_ROUND && wet; t += 20)
        if (shipAt(t, r, o) && o.z < 450) {
          const p = at(o.x, from + o.z);
          wet = w.heightAt(p.x, p.z) <= -3;
        }
      if (wet) {
        bend = r;
        break;
      }
    }
    const now = { key, berth, bend };
    this.bends.set(id, now);
    return now;
  }

  update(tick: number): void {
    const w = this.world;
    const flows = w.stats.region?.flows;
    const flights = Math.max(1, Math.round((flows?.visitors.air ?? 0) / 90));
    const loads = w.stats.region?.shipLoads ?? 0;
    let np = 0;
    let ns = 0;
    this.shown.length = 0;
    const were = new Map(this.sailing.splice(0).map((s) => [s.id, s]));
    const dt = tick - this.lastTick;
    this.lastTick = tick;
    for (const c of w.civics.values()) {
      const def = CIVIC.get(c.def);
      if (!def || (c.stage !== undefined && c.stage >= 0 && def.project)) continue;
      const yaw = buildingYaw(c);
      const cos = Math.cos(yaw);
      const sin = Math.sin(yaw);
      // Local (x along the road, z back from it) to world.
      const at = (lx: number, lz: number) => ({ x: c.x + lx * cos + lz * sin, z: c.z - lx * sin + lz * cos });
      const o = this.at;
      if (def.airport) {
        // Each plane lands, stands at its gate and takes off again; more flights, more planes.
        const concurrent = Math.min(3, Math.ceil(flights / 8));
        for (let k = 0; k < concurrent && np < MAX; k++) {
          const t = (((tick + (k * PLANE_ROUND) / 3) % PLANE_ROUND) + PLANE_ROUND) % PLANE_ROUND;
          if (!planeAt(k, t, o)) continue;
          const pos = at(o.x, o.z);
          this.put(this.planes, np++, pos.x, (c.y ?? 0) + o.y, pos.z, yaw + o.h, o.pitch, o.size);
          this.shown.push({ kind: 'plane', x: pos.x, y: this.p.y, z: pos.z });
        }
      }
      if (def.seaport && loads > 0) {
        const { berth, bend } = this.berth(c.id, yaw, def.d, at);
        if (!berth) continue;
        const ships = Math.min(2, Math.ceil(loads / 240));
        for (let k = 0; k < ships && ns < MAX; k++) {
          const t = (((tick + (k * SHIP_ROUND) / 2) % SHIP_ROUND) + SHIP_ROUND) % SHIP_ROUND;
          if (!shipAt(t, bend, o)) continue;
          // (The water is behind the quay: its z runs on out from the berth.)
          const x = berth.x + o.x * cos + o.z * sin;
          const z = berth.z - o.x * sin + o.z * cos;
          this.put(this.ships, ns++, x, 0, z, yaw + o.h, 0, o.size);
          this.shown.push({ kind: 'ship', x, y: 0, z });
          const id = `${c.id}:${k}`;
          const was = were.get(id);
          // (Paused, it goes on as it was going.)
          const moved = was && dt > 0 && dt < 60;
          this.sailing.push({
            id,
            x,
            z,
            heading: yaw + o.h,
            vx: moved ? (x - was.x) / dt : dt === 0 && was ? was.vx : 0,
            vz: moved ? (z - was.z) / dt : dt === 0 && was ? was.vz : 0,
          });
        }
      }
    }
    this.planes.count = np;
    this.ships.count = ns;
    uploadInstances(this.planes);
    uploadInstances(this.ships);
    this.counts = { planes: np, ships: ns };
  }
}
