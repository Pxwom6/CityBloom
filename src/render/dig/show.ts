import { Color, DoubleSide, Group, Mesh, MeshLambertMaterial, Vector3, type Object3D, type PerspectiveCamera } from 'three'; // prettier-ignore
import type { Quality } from '../../client/settings';
import { prefersReducedMotion } from '../../client/settings';
import type { ClientWorld } from '../../client/world';
import { PIT_STATES, type FindId } from '../../data/dig';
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
import { solidGeometry } from './bunch';
import type { FindShow } from './find';
import { KINDS } from './finds';
import { cutLawn, Hole, toCity, toLot, type Seat } from './hole';
import { Lamplight } from './lamplight';
import { pathTo, type Path } from './path';
import { cellsOf, floorAt, FLOORS, lampsOf, longPit, pitModel, queuer, RIM, SCAFFOLD, tentAt } from './pit';
import { Soup } from './soup';
import { lastPiece } from './where';

/** How many dig. */
const DIGGERS: Record<Quality, number> = { phone: 3, low: 3, medium: 5, high: 5 };

/** Shirts one sees from the edge of a pit. */
const SHIRTS = ['#f08a2c', '#f3c62f', '#f08a2c', '#7ec04f', '#f3c62f'].map((c) => new Color(c));
/** And what those have on who have only come to look. */
const CLOTHES = ['#3f7fae', '#c9476b', '#f4efe2'].map((c) => new Color(c));

interface Line {
  eye: { x: number; z: number };
  at: { x: number; z: number };
}

export class DigEffects {
  readonly group = new Group();
  /** The pit there is, and what stands in it. */
  pit: CivicData | null = null;
  find: FindShow | null = null;
  at: Seat | null = null;
  private hole: Hole | null = null;
  private path: Path | null = null;
  private readonly models = new Map<string, ModelData>();
  private readonly crowd = new Crowd(14, 0);
  private readonly flag = flagStuff();
  /** The lamps after dark, and the light they throw down there. */
  private readonly bulbs = new Bulbs();
  private readonly pools = new Pools();
  private readonly shone = new Lamplight();
  /** How much the lamps are on, 0 to 1: for whoever is down there. */
  lamps = 0;
  /** Somebody is bent over a piece, and looks from here to there (in the lot's own metres): nobody stands in between. */
  line: Line | null = null;
  private flagged: Flag | null = null;
  private asked = true;
  private camera: PerspectiveCamera | null = null;
  private time = 0;
  private tick = 0;
  /** Seconds since the last frame; and where two diggers stand who make room for a player: round which piece. */
  private dt = 0;
  private room: { piece: number; at: readonly number[] } | null = null;
  /** Seconds the diggers have been at it: it stands still in a paused city. */
  private clock = 0;

  constructor(
    private readonly world: ClientWorld,
    private readonly parts: { terrain: TerrainRenderer; civics: CivicRenderer },
    public quality: Quality,
  ) {
    parts.civics.pit = (d) => this.model(d);
    parts.civics.redraw((def) => def === 'dig');
    parts.terrain.cut = (geo) => (this.hole ? cutLawn(geo, [this.hole]) : geo);
    this.flag.group.visible = false;
    this.group.add(this.flag.group, this.crowd.group, this.pools.mesh, this.bulbs.mesh);
  }

  private model({ find, state }: { find: FindId; state: number }): ModelData {
    // (The hole is the same whatever is in it, until its hall goes up; but for the tram's.)
    const own = state > PIT_STATES || longPit(state, find);
    const key = own ? `${find}${state}` : `${state}`;
    let m = this.models.get(key);
    if (!m) this.models.set(key, (m = pitModel(state, KINDS[find].bones, find)));
    return m;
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
    const [now, then] = [pit?.dig, this.pit?.dig];
    if (!same || now?.state !== then?.state || now?.find !== then?.find) this.dug(pit, at);
    else this.find?.set(now!.free);
    this.pit = pit;
    this.at = at;
  }

  /** Another hole, or none. */
  private dug(pit: CivicData | null, at: Seat | null): void {
    const { world, parts } = this;
    const before = this.hole;
    this.hole = pit && at ? new Hole(at, pit.dig!.state, pit.dig!.find) : null;
    world.ground.holes = this.hole ? [this.hole] : [];
    for (const h of [before, this.hole]) if (h) parts.terrain.refresh(h.box);
    this.shone.mesh.removeFromParent();
    this.find?.dispose();
    this.find = null;
    this.light(pit, at);
    if (!pit || !at) return;
    const { find, state, free } = pit.dig!;
    const { group } = (this.find = KINDS[find].show(state, free, this.quality));
    this.find.look?.(world, at);
    group.position.set(at.x, at.y, at.z);
    group.rotation.y = at.yaw;
    group.updateMatrixWorld(true);
    this.group.add(group);
    this.shone.shine(this.model(pit.dig!), lampsOf(state, find));
    group.add(this.shone.mesh);
  }

  private light(pit: CivicData | null, at: Seat | null): void {
    const state = Math.min(pit?.dig!.state ?? 1, PIT_STATES);
    const find = pit?.dig!.find;
    const lamps = pit && at ? lampsOf(state, find) : [];
    const [c0, c1] = [cellsOf(state, find)[state > 2 ? 2 : 1]!, FLOORS[state - 1]!];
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
    this.find?.update(dt, f.camera);
    const dark = this.pit ? Math.max(0, Math.min(1, (f.night - 0.2) / 0.5)) : 0;
    // (Seen from the map a night is darker than it is on foot.)
    this.find?.lit(dark * (closeBy.on ? 1 : 2.2));
    this.lamps = dark;
    this.shone.update(dark);
    this.bulbs.update(f.time, dark, true, f.pxPerMetre);
    this.pools.update(dark);
    this.people(f);
    this.wave(f);
  }

  /**
   * How far a place in a picture of w × h is from the flag: from its pole, from the foot to the point, or from its cloth,
   * whichever is nearer (px; 0 is right on the cloth). And how far the flag is from the eye (m). Null: it isn't in it.
   */
  flagOff(x: number, y: number, w: number, h: number): { px: number; far: number } | null {
    const { flag, camera } = this;
    if (!flag.group.visible || !camera) return null;
    flag.group.updateWorldMatrix(true, true);
    const on = (of: Object3D, [u, v]: readonly [number, number]) => {
      const p = of.localToWorld(new Vector3(u, v, 0)).project(camera);
      return p.z < 1 ? ([((p.x + 1) / 2) * w - x, ((1 - p.y) / 2) * h - y] as const) : null;
    };
    const pole = [on(flag.group, [0, 0]), on(flag.up, [0, FLAG.high])];
    const cloth = PENNANT.map((p) => on(flag.cloth, p));
    if ([...pole, ...cloth].includes(null)) return null;
    const px = Math.min(offLine(pole[0]!, pole[1]!), offShape(cloth as (readonly [number, number])[]));
    return {
      px,
      far: Math.hypot(camera.position.x - flag.group.position.x, camera.position.z - flag.group.position.z),
    };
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
      f.camera.position.distanceTo(this.group.localToWorld(this.find!.group.position.clone())) < 700
    ) {
      const { find, state, next } = pit.dig!;
      const n = DIGGERS[this.quality];
      const t = this.clock;
      const put = (id: number, u: number, v: number, face: number, lean = 0, up = 0) => {
        if (!up && this.line) {
          const to = aside(this.line, u, v, state, find);
          if (!to) return;
          [u, v] = to;
        }
        const p = toCity(at, u, v);
        const y = at.y + (up || (floorAt(state, u, v, find) ?? RIM));
        const shirt = id < 20 ? SHIRTS[id % SHIRTS.length]! : CLOTHES[id % CLOTHES.length]!;
        if (lean) crowd.add(p.x, y, p.z, at.yaw + face, shirt, 0, 1, lean);
        else crowd.stroll(id, p.x, y, p.z, at.yaw + face, shirt, 0, 1);
      };
      const works = next !== undefined;
      const AWAY = -Math.PI / 2;
      const piece = works ? lastPiece(pit.dig!) : null;
      const g = piece === null ? null : KINDS[find].dugAt(state, piece);
      if (g && piece !== null) {
        // Two of them bent over it, one on each side; for a player with a brush they make room, and look on.
        const p = toCity(at, g.x, g.z);
        const guest = closeBy.on && Math.hypot(p.x - closeBy.x, p.z - closeBy.z) < 14;
        const eye = toLot(at, f.camera.position.x, f.camera.position.z);
        const behind = Math.atan2(eye.z - g.z, eye.x - g.x) + Math.PI;
        const known = guest && this.room?.piece === piece ? this.room : null;
        this.room = guest ? { piece, at: makeRoom(known?.at ?? null, behind, this.dt, g.wall) } : null;
        for (const s of [-1, 1]) {
          const id = s < 0 ? 0 : 1;
          if (this.room) {
            const a = this.room.at[id]!;
            const far = 1.9 * g.size;
            put(id, g.x + Math.cos(a) * far, g.z + Math.sin(a) * far, Math.atan2(Math.sin(a), -Math.cos(a)));
          } else {
            const from = g.side ?? -1;
            put(id, g.x + s * 0.95 * g.size, g.z + from * 0.75, -from * (AWAY + s * 0.75), 0.32 + 0.16 * Math.sin(t * 5 + s)); // prettier-ignore
          }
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
      // And some have only come to look: one of them with a sandwich, right at the edge.
      lookersAt(state, find, n).forEach(([u, v, face], k) => {
        const leans = k ? 0 : 0.3 + 0.05 * Math.sin(t * 0.7);
        put(20 + k, u, v, face, leans, RIM);
      });
      // Whoever has nothing to do has a sandwich.
      const [tu, tv] = state > 2 ? tentAt(state, find) : TABLE[state - 1]!;
      for (let k = g ? 3 : roof ? 2 : 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + 0.4;
        put(k, tu + Math.cos(a) * 1.5, tv + Math.sin(a) * 1.1, Math.PI - a);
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
    this.shone.dispose();
    this.find?.dispose();
    this.hole = null;
    this.world.ground.holes = [];
  }
}

/**
 * Where the two of them stand round a lump that a player has come to (radians, on the lot): beyond it as one looks at
 * it, one to either side, so that nobody is in the way of a brush. Whoever walks round it has them walk round too. Where
 * nobody can stand behind it (`wall`) they are right beside it.
 */
export function makeRoom(
  was: readonly number[] | null,
  behind: number,
  dt: number,
  wall = false,
): readonly number[] {
  const [near, far] = wall ? [1.6, 1.95] : [0.35, 0.95];
  return [-1, 1].map((s, k) => {
    if (!was) return behind + s * (wall ? 1.75 : 0.62);
    const off = Math.atan2(Math.sin(was[k]! - behind), Math.cos(was[k]! - behind));
    const [lo, hi] = s < 0 ? [-far, -near] : [near, far];
    const to = Math.max(lo, Math.min(hi, off));
    return was[k]! + Math.max(-dt, Math.min(dt, to - off));
  });
}

/** Out of the way of somebody who looks along a line: to the nearer side of it, or the other; null: there is no room. */
export function aside(
  l: Line,
  u: number,
  v: number,
  state: number,
  find?: FindId,
): readonly [number, number] | null {
  const [dx, dz] = [l.at.x - l.eye.x, l.at.z - l.eye.z];
  const long = Math.hypot(dx, dz) || 1;
  const along = ((u - l.eye.x) * dx + (v - l.eye.z) * dz) / long;
  if (along < -0.6 || along > long + 0.2) return [u, v];
  const off = ((u - l.eye.x) * -dz + (v - l.eye.z) * dx) / long;
  const wide = 1.1 + Math.max(0, along) * 0.35;
  if (Math.abs(off) >= wide) return [u, v];
  for (const s of off < 0 ? [-1, 1] : [1, -1]) {
    const by = (s * wide - off) / long;
    const to = [u - dz * by, v + dx * by] as const;
    if (floorAt(state, ...to, find) === floorAt(state, u, v, find)) return to;
  }
  return null;
}

/** The way down, along its middle. */
const cellAt = (state: number) => WAYS[Math.min(state, PIT_STATES) - 1]!;
const WAYS = [
  { u: -1.6, v0: -4, v1: 8 },
  { u: -9.3, v0: -14, v1: 1.2 },
  { u: -15.4, v0: -19.6, v1: 1 },
  { u: -19.2, v0: -19.6, v1: 3 },
] as const;
/** Where they have their sandwiches before there is a tent: by the heap. */
const TABLE = [
  [9.5, 2.6],
  [4, -7],
] as const;

/** Who has come to look into the first two holes: where they stand (m), and which way they are turned (0: they look along x). */
const LOOKERS = [
  [[8.05, 12.3, Math.PI], [-4.1, 13.2, 0.1], [-4.2, 14.7, 0.25]],
  [[-12.05, 8.4, 0], [-12.2, 10, 0.2], [4.6, 18.1, Math.PI / 2]],
] as const; // prettier-ignore
/** With their tomatoes, at the edge of what the paper says is a greenhouse. */
const GARDENERS = [[-6.1, -2.3, -1.4], [-4.7, -2.2, -1.75], [-9.3, -2.1, -1.2]] as const; // prettier-ignore

/** Whoever has come to look in a state, and once it is a tram, to wait for it: there is a queue at once. */
function lookersAt(state: number, find: FindId, n: number): readonly (readonly [number, number, number])[] {
  if (!longPit(state, find)) return LOOKERS[state - 1] ?? [];
  if (state < PIT_STATES) return GARDENERS;
  // (All of them look at the neck of the next one; but for one, who looks at his watch, and one who looks at the tram.)
  return Array.from({ length: n > 3 ? 8 : 6 }, (_, k) => [...queuer(state, k), k === 2 ? -1.6 : k === 5 ? 2.2 : Math.PI + 0.12 * Math.sin(k * 3)] as const); // prettier-ignore
}

/** The corners of its cloth (m from the pole, and up): what one means who taps on it. */
const PENNANT = [[0, -0.85], [0, 0.85], [2.6, 0.13], [2.6, -0.13]] as const; // prettier-ignore

/** From 0, 0 to a line from a to b. */
function offLine(a: readonly [number, number], b: readonly [number, number]): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, -(a[0] * dx + a[1] * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(a[0] + dx * t, a[1] + dy * t);
}
/** And to a flat piece with these corners, all round it: 0 within it. */
function offShape(p: readonly (readonly [number, number])[]): number {
  const sides = p.map((a, k) => {
    const b = p[(k + 1) % p.length]!;
    return { off: offLine(a, b), left: a[0] * (b[1] - a[1]) - a[1] * (b[0] - a[0]) > 0 };
  });
  const within = sides.every((s) => s.left === sides[0]!.left);
  return within ? 0 : Math.min(...sides.map((s) => s.off));
}

/** So many times its size the heap beside it grows, and no more. */
const HEAP = 4;
/** The flag: how high it is (m), so far off it begins to grow (m) and until when, and how often it hops (s). */
const FLAG = { high: 4.6, off: 55, most: 24, every: 5 };

/** The flag on its cane, a small heap beside it, and the spade that went clonk. */
function flagStuff(): { group: Group; up: Group; cloth: Mesh; heap: Mesh; solid: Mesh[] } {
  const C = (hex: string) => new Color(hex);
  const mat = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  const mesh = (s: Soup) => {
    const m = new Mesh(solidGeometry(s), mat);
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
