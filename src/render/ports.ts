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
import { pointRectDistance, type ORect } from '../sim/geom';
import type { CivicData } from '../sim/protocol';
import { awayDir, berthOn } from '../sim/world/civic';
import { ModelBuilder, type ModelData } from './assets/builder';
import { plane } from './assets/specialModels';
import { buildingYaw } from './buildings';
import { uploadInstances } from './geom';
import type { Ship } from './ferryRun';
import {
  PLANE_ROUND,
  SHIP_ROUND,
  planeAt,
  planeLift,
  shipAt,
  shipCourse,
  type Lift,
  type Placed,
} from './portTracks';

/**
 * Planes and ships (M23). Each airport has planes landing, standing at a gate and taking off again,
 * more of them the more visitors fly in; each seaport has container ships sailing in from the open
 * water to its berth, lying alongside a while, and sailing out again (render/portTracks.ts). They
 * follow the city's clock (paused when it is) and are drawn as instanced meshes, a draw call each.
 */

const C = (h: string) => new Color(h);
const MAX = 12;
/** What a ship keeps off a pier, a marina's berths and a bridge, from its middle line (m): it is 18 m across. */
const OFF = 14;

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
  /** The city's buildings that stand in the water, and as far out as their jetties and boats lie. */
  private standing: { id: number; lot: ORect }[] = [];
  private standingKey = '';
  private civicsDirty = true;
  /** How high each airport's planes keep over the hills round it, and the ground it was worked out for. */
  private lifts = new Map<number, Lift & { key: string }>();
  /** Which plane's or ship's round each is on, by port and number, and whether one is on it. */
  private rounds = new Map<string, { round: number; on: boolean }>();
  /** Drawn last frame (tests and stats), with their positions. */
  counts = { planes: 0, ships: 0 };
  readonly shown: { kind: 'plane' | 'ship'; x: number; y: number; z: number }[] = [];
  /** The ships drawn last frame and how they were moving, for the ferries to give way to (City Life). */
  readonly sailing: (Ship & { id: string })[] = [];
  private lastTick = -Infinity;

  constructor(private world: ClientWorld) {
    this.group.name = 'ports';
    this.group.add(this.planes, this.ships);
    world.onCivics(() => (this.civicsDirty = true));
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

  /** What stands in the water, when a building has changed. */
  private refreshStanding(): void {
    if (!this.civicsDirty) return;
    this.civicsDirty = false;
    this.standing = [];
    for (const c of this.world.civics.values()) {
      const def = CIVIC.get(c.def);
      if (!def || !(def.waterfront || def.bank)) continue;
      const kind = def.leisure?.kind;
      const more = kind === 'marina' ? 34 : kind === 'fishingpier' ? 12 : def.ferry ? 16 : 0;
      const away = awayDir(c.angle, c.side);
      this.standing.push({
        id: c.id,
        lot: {
          x: c.x + (away.x * more) / 2,
          z: c.z + (away.z * more) / 2,
          hw: def.w / 2,
          hd: (def.d + more) / 2,
          angle: c.angle,
        },
      });
    }
    this.standingKey = this.standing.map((o) => `${o.id}@${o.lot.x},${o.lot.z}`).join();
  }

  /** Is there a bridge a ship would have to go under at a point? Its masts are far higher than any. */
  private bridged(x: number, z: number): boolean {
    const w = this.world;
    const hit = w.net.nearestSegment({ x, z }, 40, (id) => !!w.deck(id));
    return !!hit && hit.d < w.net.halfWidth(hit.seg) + OFF;
  }

  /**
   * A seaport's berth, where the sim says it is, and a ship's way to it, clear of what stands in the water. Worked out
   * when that or the ground changes.
   */
  private course(c: CivicData, yaw: number): Course {
    const w = this.world;
    const key = `${w.terrainVersion}/${w.roadsVersion}/${this.standingKey}/${yaw}/${c.x}/${c.z}`;
    const was = this.courses.get(c.id);
    if (was?.key === key) return was;
    const berth = berthOn((x, z) => w.heightAt(x, z), c);
    const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
    const within = (v: number) => v >= 0 && v <= MAP_SIZE;
    const at = (lx: number, lz: number) => ({
      x: (berth?.x ?? c.x) + lx * cos + lz * sin,
      z: (berth?.z ?? c.z) - lx * sin + lz * cos,
    });
    const now: Course = {
      key,
      berth,
      ...shipCourse(
        (lx, lz) => {
          if (!berth) return 0;
          const { x, z } = at(lx, lz);
          if (!within(x) || !within(z)) return null;
          return this.bridged(x, z) ? 1 : w.heightAt(x, z);
        },
        (lx, lz) => {
          const p = at(lx, lz);
          return this.standing.some((o) => pointRectDistance(p, o.lot) < OFF);
        },
      ),
    };
    this.courses.set(c.id, now);
    return now;
  }

  private lift(c: CivicData, yaw: number): Lift {
    const w = this.world;
    const key = `${w.terrainVersion}/${yaw}/${c.x}/${c.z}`;
    const was = this.lifts.get(c.id);
    if (was?.key === key) return was;
    const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
    const now = {
      key,
      ...planeLift((x, z) => w.heightAt(c.x + x * cos + z * sin, c.z - x * sin + z * cos) - (c.y ?? 0)),
    };
    this.lifts.set(c.id, now);
    return now;
  }

  /**
   * Is number `k` of a port's planes or ships out? They come while they are `wanted`: one on its way as its port
   * closes, or with fewer to come, finishes its round, and the next begins its own from the start of one. (A port
   * seen first, or after a leap of the clock, has them out at once.)
   */
  private out(id: string, round: number, wanted: boolean, fresh: boolean): boolean {
    const was = this.rounds.get(id);
    if (!was || fresh) this.rounds.set(id, { round, on: wanted });
    else if (was.round !== round) Object.assign(was, { round, on: wanted });
    return this.rounds.get(id)!.on;
  }

  update(tick: number): void {
    const w = this.world;
    this.refreshStanding();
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
    this.lastTick = tick;
    const fresh = Math.abs(dt) >= 60;
    if (fresh) this.rounds.clear();
    for (const c of w.civics.values()) {
      const def = CIVIC.get(c.def);
      if (!def || (c.stage !== undefined && c.stage >= 0 && def.project)) continue;
      const yaw = buildingYaw(c);
      const cos = Math.cos(yaw);
      const sin = Math.sin(yaw);
      // Local (x along the road, z back from it) to world.
      const at = (lx: number, lz: number) => ({ x: c.x + lx * cos + lz * sin, z: c.z - lx * sin + lz * cos });
      const o = this.at;
      // (Damaged, under water or without a road, as the sim has it: `portNodes`.)
      const works = !(c.damage > 0) && !c.flooded && c.access !== false;
      if (def.airport) {
        // Each plane lands, stands at its gate and takes off again; more flights, more planes.
        const concurrent = works ? Math.min(3, Math.ceil(flights / 8)) : 0;
        for (let k = 0; k < 3 && np < MAX; k++) {
          const at0 = tick + (k * PLANE_ROUND) / 3;
          const round = Math.floor(at0 / PLANE_ROUND);
          if (!this.out(`${c.id}:${k}`, round, k < concurrent, fresh)) continue;
          if (!planeAt(k, at0 - round * PLANE_ROUND, o, this.lift(c, yaw))) continue;
          const pos = at(o.x, o.z);
          this.put(this.planes, np++, pos.x, (c.y ?? 0) + o.y, pos.z, yaw + o.h, o.pitch, o.size);
          this.shown.push({ kind: 'plane', x: pos.x, y: this.p.y, z: pos.z });
        }
      }
      if (def.seaport) {
        const ships = works ? Math.min(2, Math.ceil(loads / 240)) : 0;
        for (let k = 0; k < 2 && ns < MAX; k++) {
          const at0 = tick + (k * SHIP_ROUND) / 2;
          const round = Math.floor(at0 / SHIP_ROUND);
          // (Its very first is there with its first loads.)
          if (!ships && !this.rounds.has(`${c.id}:${k}`)) continue;
          if (!this.out(`${c.id}:${k}`, round, k < ships, fresh)) continue;
          const { berth, bend, reach } = this.course(c, yaw);
          if (!berth || !shipAt(at0 - round * SHIP_ROUND, bend, o, reach)) continue;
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
