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
import { MAP_SIZE } from '../data/world';
import type { CivicData } from '../sim/protocol';
import { berthOn } from '../sim/world/civic';
import { ModelBuilder, type ModelData } from './assets/builder';
import { plane } from './assets/specialModels';
import { buildingYaw } from './buildings';
import { uploadInstances } from './geom';
import type { Ship } from './ferryRun';
import { PLANE_ROUND, SHIP_ROUND, overHills, planeAt, shipAt, shipCourse, type Placed } from './portTracks';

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

interface Course {
  key: string;
  berth: { x: number; z: number } | null;
  bend: number;
  reach: number;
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
  /** How each seaport's ships come and go, and the water it was worked out for. */
  private courses = new Map<number, Course>();
  /** The same for each airport's planes: how much higher they fly for the hills in their way. */
  private lifts = new Map<number, { key: string; over: (x: number) => number }>();
  /** Drawn last frame (tests and stats), with their positions. */
  counts = { planes: 0, ships: 0 };
  readonly shown: { kind: 'plane' | 'ship'; x: number; y: number; z: number }[] = [];
  /** The ships drawn last frame and how they were moving, for the ferries to give way to (City Life). */
  readonly sailing: (Ship & { id: string })[] = [];
  private lastTick = -Infinity;
  /** Which round each plane and ship is on (by port and place in it), and whether it was sent for as that began. */
  private rounds = new Map<string, { n: number; on: boolean }>();

  constructor(private world: ClientWorld) {
    this.group.name = 'ports';
    this.group.add(this.planes, this.ships);
  }

  /**
   * How far into its round a plane or ship is, or -1 for one that isn't coming. `wanted`: is there work for it now?
   * That is asked as a round begins, and a round once begun is played out: they had vanished from the sky and off
   * the water as a port closed or a quieter day came. (After a load or a jump of the clock, as things stand then.)
   */
  private round(id: string, tick: number, long: number, wanted: boolean, jumped: boolean): number {
    const n = Math.floor(tick / long);
    const r = this.rounds.get(id);
    if (!r) this.rounds.set(id, { n, on: wanted });
    else if (r.n !== n || jumped) Object.assign(r, { n, on: wanted });
    return this.rounds.get(id)!.on ? tick - n * long : -1;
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

  /** A seaport's berth, where the sim says it is, and a ship's way to it. Worked out when the ground changes. */
  private course(c: CivicData, yaw: number): Course {
    const w = this.world;
    const key = `${w.terrainVersion}/${yaw}/${c.x}/${c.z}`;
    const was = this.courses.get(c.id);
    if (was?.key === key) return was;
    const berth = berthOn((x, z) => w.heightAt(x, z), c);
    const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
    const within = (v: number) => v >= 0 && v <= MAP_SIZE;
    const now: Course = {
      key,
      berth,
      ...shipCourse((lx, lz) => {
        if (!berth) return 0;
        const x = berth.x + lx * cos + lz * sin;
        const z = berth.z - lx * sin + lz * cos;
        return within(x) && within(z) ? w.heightAt(x, z) : null;
      }),
    };
    this.courses.set(c.id, now);
    return now;
  }

  /** How much higher the planes of an airport fly for the hills round it. Worked out when the ground changes. */
  private lift(c: CivicData, yaw: number): (x: number) => number {
    const w = this.world;
    const key = `${w.terrainVersion}/${yaw}/${c.x}/${c.z}`;
    const was = this.lifts.get(c.id);
    if (was?.key === key) return was.over;
    const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
    const within = (v: number) => v >= 0 && v <= MAP_SIZE;
    const over = overHills((lx, lz) => {
      const x = c.x + lx * cos + lz * sin;
      const z = c.z - lx * sin + lz * cos;
      return within(x) && within(z) ? w.heightAt(x, z) - (c.y ?? 0) : null;
    });
    this.lifts.set(c.id, { key, over });
    return over;
  }

  update(tick: number): void {
    const w = this.world;
    const flows = w.stats.region?.flows;
    // (One before anybody has been counted, and none where nobody flies in, as its card has it.)
    const air = flows ? flows.visitors.air : 1;
    const flights = air > 0 ? Math.max(1, Math.round(air / 90)) : 0;
    const loads = w.stats.region?.shipLoads ?? 0;
    let np = 0;
    let ns = 0;
    this.shown.length = 0;
    const were = new Map(this.sailing.splice(0).map((s) => [s.id, s]));
    const dt = tick - this.lastTick;
    const jumped = !(dt >= 0 && dt < 60);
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
      // (Out of action, under water or without a road: nobody new sets out for it.)
      const open = c.access && !c.damage && !c.flooded;
      if (def.airport) {
        // Each plane lands, stands at its gate and takes off again; more flights, more planes.
        const concurrent = open ? Math.min(3, Math.ceil(flights / 8)) : 0;
        for (let k = 0; k < 3 && np < MAX; k++) {
          const on = tick + (k * PLANE_ROUND) / 3;
          const t = this.round(`${c.id}:${k}`, on, PLANE_ROUND, k < concurrent, jumped);
          if (t < 0 || !planeAt(k, t, o)) continue;
          const pos = at(o.x, o.z);
          const y = (c.y ?? 0) + o.y + this.lift(c, yaw)(o.x);
          this.put(this.planes, np++, pos.x, y, pos.z, yaw + o.h, o.pitch, o.size);
          this.shown.push({ kind: 'plane', x: pos.x, y: this.p.y, z: pos.z });
        }
      }
      if (def.seaport) {
        const ships = open ? Math.min(2, Math.ceil(loads / 240)) : 0;
        for (let k = 0; k < 2 && ns < MAX; k++) {
          const on = tick + (k * SHIP_ROUND) / 2;
          const t = this.round(`${c.id}:${k}`, on, SHIP_ROUND, k < ships, jumped);
          if (t < 0) continue;
          const { berth, bend, reach } = this.course(c, yaw);
          if (!berth || !shipAt(t, bend, o, reach)) continue;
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
    if (this.rounds.size > 60)
      for (const id of this.rounds.keys()) if (!w.civics.has(Number.parseInt(id))) this.rounds.delete(id);
    this.planes.count = np;
    this.ships.count = ns;
    uploadInstances(this.planes);
    uploadInstances(this.ships);
    this.counts = { planes: np, ships: ns };
  }
}
