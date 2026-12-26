import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshLambertMaterial,
  Vector3,
  type PerspectiveCamera,
} from 'three';
import type { Quality } from '../../client/settings';
import { prefersReducedMotion } from '../../client/settings';
import type { ClientWorld } from '../../client/world';
import { FINDS, PIT_STATES } from '../../data/dig';
import type { CivicData } from '../../sim/protocol';
import type { ModelData } from '../assets/builder';
import { buildingYaw } from '../buildings';
import type { CivicRenderer } from '../civics';
import { Crowd } from '../crowd';
import type { Flag } from '../digShow';
import type { LifeFrame } from '../life';
import type { TerrainRenderer } from '../terrain';
import { Army } from './army';
import { brushed, GNOMES } from './gnomes';
import { cutLawn, Hole, toCity, type Seat } from './hole';
import { DEEPEST, floorAt, pitModel, RIM } from './pit';
import { Soup } from './soup';

/** How near the finds are drawn whole (m), clods in the air at most, whether they throw shadows, and how many dig. */
const COST: Record<Quality, { near: number; clods: number; shadows: boolean; diggers: number }> = {
  phone: { near: 110, clods: 60, shadows: false, diggers: 3 },
  low: { near: 110, clods: 60, shadows: false, diggers: 3 },
  medium: { near: 170, clods: 110, shadows: true, diggers: 5 },
  high: { near: 260, clods: 160, shadows: true, diggers: 5 },
};

/** Shirts one sees from the edge of a pit. */
const SHIRTS = ['#f08a2c', '#f3c62f', '#f08a2c', '#7ec04f', '#f3c62f'].map((c) => new Color(c));

export class DigEffects {
  readonly group = new Group();
  /** The pit there is, and what stands in it. */
  pit: CivicData | null = null;
  army: Army | null = null;
  at: Seat | null = null;
  private hole: Hole | null = null;
  private readonly models = new Map<number, ModelData>();
  private readonly crowd = new Crowd(8, 0);
  private readonly flag = flagStuff();
  private flagged: Flag | null = null;
  private asked = true;
  private camera: PerspectiveCamera | null = null;
  private time = 0;
  private tick = 0;
  /** Seconds the diggers have been at it: it stands still in a paused city. */
  private clock = 0;

  constructor(
    private readonly world: ClientWorld,
    private readonly parts: { terrain: TerrainRenderer; civics: CivicRenderer },
    public quality: Quality,
  ) {
    parts.civics.pit = (state) => {
      let m = this.models.get(state);
      if (!m) this.models.set(state, (m = pitModel(state)));
      return m;
    };
    parts.civics.redraw((def) => def === 'dig');
    parts.terrain.cut = (geo) => (this.hole ? cutLawn(geo, [this.hole]) : geo);
    this.flag.group.visible = false;
    this.group.add(this.flag.group, this.crowd.group);
  }

  /** The city's buildings have changed, or the flag stands somewhere else. */
  look(flag: Flag | null): void {
    this.flagged = flag;
    this.asked = true;
  }

  private again(): void {
    this.asked = false;
    const pit = [...this.world.civics.values()].find((c) => c.dig && c.def === 'dig') ?? null;
    const at = pit && { x: pit.x, y: pit.y, z: pit.z, yaw: buildingYaw(pit) };
    const was = this.at;
    const same = at && was && at.x === was.x && at.y === was.y && at.z === was.z && at.yaw === was.yaw;
    if (!same || pit?.dig!.state !== this.pit?.dig!.state) this.dug(pit, at);
    else this.army?.set(pit!.dig!.free);
    this.pit = pit;
    this.at = at;
  }

  /** Another hole, or none. */
  private dug(pit: CivicData | null, at: Seat | null): void {
    const { world, parts } = this;
    const before = this.hole;
    this.hole = pit && at ? new Hole(at, pit.dig!.state) : null;
    world.ground.holes = this.hole ? [this.hole] : [];
    for (const h of [before, this.hole]) if (h) parts.terrain.refresh(h.box);
    this.army?.dispose();
    this.army = null;
    if (!pit || !at) return;
    const cost = COST[this.quality];
    this.army = new Army(pit.dig!.state, pit.dig!.free, cost);
    this.army.near = cost.near;
    this.army.group.position.set(at.x, at.y, at.z);
    this.army.group.rotation.y = at.yaw;
    this.army.group.updateMatrixWorld(true);
    this.group.add(this.army.group);
  }

  update(f: LifeFrame): void {
    this.camera = f.camera;
    if (this.asked) this.again();
    const dt = Math.min(0.1, Math.max(0, f.time - this.time));
    this.time = f.time;
    if (f.tick !== this.tick) this.clock += dt;
    this.tick = f.tick;
    this.army?.update(dt, f.camera);
    this.people(f);
    this.wave(f);
  }

  /** Is the flag, from its foot to its point, within `reach` pixels of a place in a picture of w × h? */
  flagAt(x: number, y: number, w: number, h: number, reach: number): boolean {
    const { flag, camera } = this;
    if (!flag.group.visible || !camera) return false;
    const on = (up: number) => {
      const p = flag.group.localToWorld(new Vector3(0, up, 0)).project(camera);
      return p.z < 1 ? { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h } : null;
    };
    const [a, b] = [on(0), on(3.4)];
    if (!a || !b) return false;
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    // (Its cloth hangs out on one side: a finger on that means it as well.)
    return Math.hypot(a.x + dx * t - x, a.y + dy * t - y) < reach + Math.hypot(dx, dy) * 0.3;
  }

  /** The flag: big enough to be seen from wherever one looks. */
  private wave(f: LifeFrame): void {
    const { flagged: at, flag } = this;
    flag.group.visible = !!at;
    if (!at) return;
    const y = this.world.ground.h(at.x, at.z);
    flag.group.position.set(at.x, y, at.z);
    flag.group.rotation.y = buildingYaw(at);
    const off = f.camera.position.distanceTo(flag.group.position);
    flag.group.scale.setScalar(Math.min(7, Math.max(1, off / 130)));
    const calm = prefersReducedMotion();
    flag.cloth.rotation.y = calm
      ? 0.35
      : 0.35 + Math.sin(f.time * 1.9) * 0.22 + Math.sin(f.time * 4.3) * 0.08;
  }

  /** The diggers: at the next piece while there is money in it, and at their sandwiches when there isn't. */
  private people(f: LifeFrame): void {
    const { crowd, pit, at } = this;
    crowd.begin();
    if (
      pit &&
      at &&
      f.camera.position.distanceTo(this.group.localToWorld(this.army!.group.position.clone())) < 700
    ) {
      const { state, free, next } = pit.dig!;
      const n = COST[this.quality].diggers;
      const t = this.clock;
      const put = (id: number, u: number, v: number, face: number, lean = 0) => {
        const p = toCity(at, u, v);
        const y = at.y + (floorAt(state, u, v) ?? RIM);
        const shirt = SHIRTS[id % SHIRTS.length]!;
        if (lean) crowd.add(p.x, y, p.z, at.yaw + face, shirt, 0, 1, lean);
        else crowd.stroll(id, p.x, y, p.z, at.yaw + face, shirt, 0, 1);
      };
      const works = next !== undefined;
      const AWAY = -Math.PI / 2;
      const piece = works && state <= PIT_STATES ? nextFor(state, free) : undefined;
      const e = piece === undefined ? null : brushed(state, piece);
      const g = e && GNOMES[e.gnome];
      if (g) {
        // Two of them bent over it, one on each side.
        for (const s of [-1, 1])
          put(
            s < 0 ? 0 : 1,
            g.x + s * 0.95 * g.size,
            g.z - 0.75,
            AWAY + s * 0.75,
            0.32 + 0.16 * Math.sin(t * 5 + s),
          );
        // One goes to and fro on the way down.
        const [u, v0, v1] = [cellAt(state).u, cellAt(state).v0, cellAt(state).v1];
        const w = (t * 0.16) % 2;
        const there = w < 1;
        put(2, u, v0 + (v1 - v0) * (there ? w : 2 - w), there ? AWAY : -AWAY);
      }
      // Whoever has nothing to do has a sandwich.
      const table = TABLE[Math.min(state, PIT_STATES) - 1]!;
      for (let k = g ? 3 : 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + 0.4;
        put(k, table.u + Math.cos(a) * 1.5, table.v + Math.sin(a) * 1.1, Math.PI - a);
      }
    }
    crowd.end(this.clock);
  }

  dispose(): void {
    this.army?.dispose();
    this.hole = null;
    this.world.ground.holes = [];
  }
}

/** Which piece the diggers are at: the last there is (`digHour`). */
function nextFor(state: number, free: number): number | undefined {
  for (let k = FINDS.gnomes.pieces[state - 1]! - 1; k >= 0; k--) if (!(free & (1 << k))) return k;
  return undefined;
}

/** The way down, along its middle. */
const cellAt = (state: number) => WAYS[Math.min(state, PIT_STATES) - 1]!;
const WAYS = [
  { u: -1.6, v0: -4, v1: 8 },
  { u: -9.3, v0: -14, v1: 1.2 },
  { u: -15.4, v0: -19.6, v1: 1 },
  { u: -19.2, v0: -19.6, v1: 3 },
] as const;
/** Where they have their sandwiches: by the heap, or in the tent. */
const TABLE = [
  { u: 9.5, v: 2.6 },
  { u: 4, v: -7 },
  { u: -4.6, v: -13.6 },
  { u: 2.5, v: -16.8 },
] as const;

/** The flag on its cane, a small heap beside it, and the spade that went clonk. */
function flagStuff(): { group: Group; cloth: Mesh } {
  const C = (hex: string) => new Color(hex);
  const mat = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  const mesh = (s: Soup) => {
    const g = new BufferGeometry();
    for (const [name, list] of [
      ['position', s.pos],
      ['normal', s.nrm],
      ['color', s.col],
    ] as const)
      // prettier-ignore
      g.setAttribute(name, new BufferAttribute(Float32Array.from(list), 3));
    const m = new Mesh(g, mat);
    m.castShadow = true;
    return m;
  };
  const still = new Soup();
  still.pipe([0, 0, 0], [0.05, 3.5, 0], 0.05, C('#f4efe2'), 6);
  still.egg([0.05, 3.56, 0], [0.1, 0.1, 0.1], C('#f2c23e'), 7, 5);
  still.lathe([0.75, 0, -0.35], [[0.85, 0], [0.55, 0.26], [0.16, 0.44], [0, 0.46]], 9, C('#8d6040')); // prettier-ignore
  still.pipe([0.95, 0.3, -0.4], [1.15, 1.35, -0.5], 0.035, C('#a9794c'), 5);
  still.box([0.93, 0.32, -0.4], [0.26, 0.3, 0.04], C('#7d8b96'), 0.2);
  still.box([1.16, 1.38, -0.5], [0.24, 0.06, 0.06], C('#d9442f'), 0.2);
  const cloth = new Soup();
  const [red, white] = [C('#e2452c'), C('#fff6e4')];
  const n = [0, 0, -1] as const;
  // A pennant in three bands.
  const bands = [red, white, red];
  bands.forEach((col, k) => {
    const [a, b] = [k / 3, (k + 1) / 3];
    const y = (t: number, up: number) => up * 0.55 * (1 - t * 0.85);
    cloth.patch(
      [
        [a * 1.7, y(a, -1), 0],
        [a * 1.7, y(a, 1), 0],
        [b * 1.7, y(b, 1), 0],
        [b * 1.7, y(b, -1), 0],
      ],
      [n, n, n, n],
      [col, col, col, col],
    );
  });
  const flying = mesh(cloth);
  flying.position.set(0.05, 2.9, 0);
  const group = new Group();
  group.name = 'dig-flag';
  group.add(mesh(still), flying);
  return { group, cloth: flying };
}

/** How deep the finds stand under the lawn (m). */
export const STANDS = DEEPEST;
