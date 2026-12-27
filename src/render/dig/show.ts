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
import { closeBy, Crowd } from '../crowd';
import type { Flag } from '../digShow';
import { Bulbs, Pools } from '../festivalLights';
import { glowing } from '../fireworks';
import type { LifeFrame } from '../life';
import type { TerrainRenderer } from '../terrain';
import { Army, type ArmyCost } from './army';
import { brushed, GNOMES } from './gnomes';
import { cutLawn, Hole, toCity, toLot, type Seat } from './hole';
import { pathTo, type Path } from './path';
import { cellsOf, DEEPEST, floorAt, FLOORS, LAMPS, pitModel, RIM, SCAFFOLD } from './pit';
import { Soup } from './soup';

/** How near the finds are drawn whole (m), what the army may cost, and how many dig. */
const SMALL = {
  ...{ near: 80, diggers: 3, clods: 60, shadows: false },
  ...{ slim: true, close: { most: 2, within: 6, more: { most: 6, within: 15 }, plain: 26 } },
};
const COST: Record<Quality, ArmyCost & { near: number; diggers: number }> = {
  phone: SMALL,
  low: SMALL,
  medium: {
    near: 170,
    diggers: 5,
    clods: 110,
    shadows: true,
    slim: false,
    close: { most: 7, within: 11, plain: 60 },
  },
  high: {
    near: 260,
    diggers: 5,
    clods: 160,
    shadows: true,
    slim: false,
    close: { most: 9, within: 13, plain: 60 },
  },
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
  private path: Path | null = null;
  private readonly models = new Map<number, ModelData>();
  private readonly crowd = new Crowd(8, 0);
  private readonly flag = flagStuff();
  /** The lamps after dark, and the light they throw down there. */
  private readonly bulbs = new Bulbs();
  private readonly pools = new Pools();
  private flagged: Flag | null = null;
  private asked = true;
  private camera: PerspectiveCamera | null = null;
  private time = 0;
  private tick = 0;
  /** Seconds since the last frame; and where two diggers stand who make room for a player: round which gnome. */
  private dt = 0;
  private room: { gnome: number; at: readonly number[] } | null = null;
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
    this.group.add(this.flag.group, this.crowd.group, this.pools.mesh, this.bulbs.mesh);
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
    this.grown();
    const c = pit ?? [...this.world.civics.values()].find((o) => o.dig);
    this.path = c ? pathTo(this.world, c) : null;
    if (this.path) this.group.add(this.path.mesh);
    this.world.ground.bare = this.path?.on ?? null;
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
    this.light(pit, at);
    if (!pit || !at) return;
    const cost = COST[this.quality];
    this.army = new Army(pit.dig!.state, pit.dig!.free, cost);
    this.army.near = cost.near;
    this.army.group.position.set(at.x, at.y, at.z);
    this.army.group.rotation.y = at.yaw;
    this.army.group.updateMatrixWorld(true);
    this.group.add(this.army.group);
  }

  private light(pit: CivicData | null, at: Seat | null): void {
    const state = Math.min(pit?.dig!.state ?? 1, PIT_STATES);
    const lamps = pit && at ? LAMPS[state - 1]! : [];
    const [c0, c1] = [cellsOf(state)[state > 2 ? 2 : 1]!, FLOORS[state - 1]!];
    const [mx, mz] = [(c0.x0 + c0.x1) / 2, (c0.z0 + c0.z1) / 2];
    const glow = glowing('#fff0c8');
    const warm = glowing('#6b5330');
    this.bulbs.hang(lamps.map(([x, z]) => ({ ...toCity(at!, x, z), y: at!.y + 3.12, c: glow, r: 1.5 })));
    this.pools.lay(
      lamps.map(([x, z]) => {
        const p = toCity(at!, x + (mx - x) * 0.42, z + (mz - z) * 0.42);
        return { ...p, y: at!.y + c1 + 0.12, c: warm, r: state > 2 ? 17 : 9 };
      }),
    );
  }

  update(f: LifeFrame): void {
    this.camera = f.camera;
    if (this.asked) this.again();
    const dt = Math.min(0.1, Math.max(0, f.time - this.time));
    this.time = f.time;
    this.dt = dt;
    if (f.tick !== this.tick) this.clock += dt;
    this.tick = f.tick;
    this.army?.update(dt, f.camera);
    const dark = this.pit ? Math.max(0, Math.min(1, (f.night - 0.2) / 0.5)) : 0;
    this.army?.lit(dark);
    this.bulbs.update(f.time, dark, true, f.pxPerMetre);
    this.pools.update(dark);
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
    const [a, b] = [on(0), on(FLAG.high)];
    if (!a || !b) return false;
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    // (Its cloth hangs out on one side: a finger on that means it as well.)
    return Math.hypot(a.x + dx * t - x, a.y + dy * t - y) < reach + Math.hypot(dx, dy) * 0.3;
  }

  /** The flag: from the map it is as tall in the picture wherever one looks from, and its cloth is turned to them. */
  private wave(f: LifeFrame): void {
    const { flagged: at, flag } = this;
    flag.group.visible = !!at;
    if (!at) return;
    const y = this.world.ground.h(at.x, at.z);
    const eye = f.camera.position;
    const off = Math.hypot(eye.x - at.x, eye.y - y, eye.z - at.z);
    const size = closeBy.on ? 1 : Math.min(FLAG.most, Math.max(1, off / FLAG.off));
    // Now and then it hops: somebody down there has knocked again.
    const calm = prefersReducedMotion();
    const t = f.time % FLAG.every;
    const hop = calm || t > 0.7 ? 0 : Math.abs(Math.sin((t / 0.7) * Math.PI * 2)) * (t < 0.35 ? 0.5 : 0.2);
    flag.group.position.set(at.x, y, at.z);
    flag.group.rotation.y = closeBy.on ? buildingYaw(at) : Math.atan2(at.x - eye.x, at.z - eye.z);
    flag.group.scale.setScalar(size);
    // (What it is seen by is the cloth: a heap as big as a house would lie over the road.)
    flag.heap.scale.setScalar(Math.min(1, HEAP / size));
    flag.up.position.y = hop;
    for (const m of flag.solid) m.castShadow = size < 2.5;
    flag.cloth.rotation.y = calm ? 0.25 : Math.sin(f.time * 1.9) * 0.25 + Math.sin(f.time * 4.3) * 0.08;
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
      const put = (id: number, u: number, v: number, face: number, lean = 0, up = 0) => {
        const p = toCity(at, u, v);
        const y = at.y + (up || (floorAt(state, u, v) ?? RIM));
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
        // Two of them bent over it, one on each side; for a player with a brush they make room, and look on.
        const p = toCity(at, g.x, g.z);
        const guest = closeBy.on && Math.hypot(p.x - closeBy.x, p.z - closeBy.z) < 14;
        const eye = toLot(at, f.camera.position.x, f.camera.position.z);
        const behind = Math.atan2(eye.z - g.z, eye.x - g.x) + Math.PI;
        const known = guest && this.room?.gnome === e.gnome ? this.room : null;
        this.room = guest ? { gnome: e.gnome, at: makeRoom(known?.at ?? null, behind, this.dt) } : null;
        for (const s of [-1, 1]) {
          const id = s < 0 ? 0 : 1;
          if (this.room) {
            const a = this.room.at[id]!;
            const far = 1.9 * g.size;
            put(id, g.x + Math.cos(a) * far, g.z + Math.sin(a) * far, Math.atan2(Math.sin(a), -Math.cos(a)));
          } else put(id, g.x + s * 0.95 * g.size, g.z - 0.75, AWAY + s * 0.75, 0.32 + 0.16 * Math.sin(t * 5 + s)); // prettier-ignore
        }
        // One goes to and fro on the way down.
        const [u, v0, v1] = [cellAt(state).u, cellAt(state).v0, cellAt(state).v1];
        const w = (t * 0.16) % 2;
        const there = w < 1;
        put(2, u, v0 + (v1 - v0) * (there ? w : 2 - w), there ? AWAY : -AWAY);
      }
      // The hall goes up: two of them are to and fro on the boards.
      const roof = works && state > PIT_STATES;
      if (roof)
        for (const k of [0, 1]) {
          const w = (t * 0.045 + k * 0.7) % 2;
          put(k, -20 + 40 * (w < 1 ? w : 2 - w), k ? 18.9 : -18.9, w < 1 ? 0 : Math.PI, 0, SCAFFOLD.decks[k]! + 0.1); // prettier-ignore
        }
      // Whoever has nothing to do has a sandwich.
      const table = TABLE[Math.min(state, PIT_STATES) - 1]!;
      for (let k = g ? 3 : roof ? 2 : 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + 0.4;
        put(k, table.u + Math.cos(a) * 1.5, table.v + Math.sin(a) * 1.1, Math.PI - a);
      }
    }
    crowd.end(this.clock);
  }

  /** No path any more. */
  private grown(): void {
    const { path } = this;
    if (!path) return;
    this.group.remove(path.mesh);
    path.mesh.geometry.dispose();
    (path.mesh.material as MeshLambertMaterial).dispose();
    this.path = this.world.ground.bare = null;
  }

  dispose(): void {
    this.grown();
    this.army?.dispose();
    this.hole = null;
    this.world.ground.holes = [];
  }
}

/**
 * Where the two of them stand round a lump that a player has come to (radians, on the lot): beyond it as one looks at
 * it, one to either side, so that nobody is in the way of a brush. Whoever walks round it has them walk round too.
 */
export function makeRoom(was: readonly number[] | null, behind: number, dt: number): readonly number[] {
  return [-1, 1].map((s, k) => {
    if (!was) return behind + s * 0.62;
    const off = Math.atan2(Math.sin(was[k]! - behind), Math.cos(was[k]! - behind));
    const [lo, hi] = s < 0 ? [-0.95, -0.35] : [0.35, 0.95];
    const to = Math.max(lo, Math.min(hi, off));
    return was[k]! + Math.max(-dt, Math.min(dt, to - off));
  });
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

/** So many times its size the heap beside it grows, and no more. */
const HEAP = 4;
/** The flag: how high it is (m), so far off it begins to grow (m) and until when, and how often it hops (s). */
const FLAG = { high: 4.6, off: 55, most: 24, every: 5 };

/** The flag on its cane, a small heap beside it, and the spade that went clonk. */
function flagStuff(): { group: Group; up: Group; cloth: Mesh; heap: Mesh; solid: Mesh[] } {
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
  const cane = new Soup();
  cane.pipe([0, -0.6, 0], [0.05, 4.5, 0], 0.07, C('#f4efe2'), 6);
  cane.egg([0.05, 4.58, 0], [0.15, 0.15, 0.15], C('#f2c23e'), 7, 5);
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
    const y = (t: number, up: number) => up * 0.85 * (1 - t * 0.85);
    const long = 2.6;
    cloth.patch(
      [
        [a * long, y(a, -1), 0],
        [a * long, y(a, 1), 0],
        [b * long, y(b, 1), 0],
        [b * long, y(b, -1), 0],
      ],
      [n, n, n, n],
      [col, col, col, col],
    );
  });
  const flying = mesh(cloth);
  flying.position.set(0.05, 3.6, 0);
  const up = new Group().add(mesh(cane), flying);
  const heap = mesh(still);
  const group = new Group().add(heap, up);
  group.name = 'dig-flag';
  return { group, up, cloth: flying, heap, solid: group.children.concat(up.children).filter((o): o is Mesh => o instanceof Mesh) }; // prettier-ignore
}

/** How deep the finds stand under the lawn (m). */
export const STANDS = DEEPEST;
