import { Group, Mesh, Sphere, Vector3, type Material, type PerspectiveCamera } from 'three';
import type { ModelData } from './assets/builder';
import { Arrays, appendModel, casterVertices, drawCastersOnly } from './modelMerge';
import { releaseAfterUpload } from './release';
import type { TurnTable } from './turning';

/**
 * Buildings merged into chunk meshes, at up to three levels of detail (phase 3). A model with
 * distant versions (a hand-made one) goes into near, far and skyline meshes; the shader fades
 * each out where the next takes over, dithered, so nothing pops. A model without them goes into
 * a plain mesh, drawn at every distance as before.
 *
 * Each level has chunks of its own size: near ones small, so only the few round the camera are
 * drawn; skyline ones large, so the whole city is a handful of draw calls. A chunk's mesh is only
 * built when the camera is near enough to need it: the whole-city view builds skyline meshes
 * alone, and a change to a building far away rebuilds little. Those on the screen come first: what lies
 * beside or behind the camera is built a chunk a frame, so a city shows itself sooner.
 */

export const LEVELS = ['plain', 'near', 'far', 'sky'] as const;
const PLAIN = 0;
const NEAR = 1;
const FAR = 2;
const SKY = 3;

/** Where the levels hand over (m from the camera): near to far, and far to skyline. */
export interface LodRange {
  nearStart: number;
  nearEnd: number;
  skyStart: number;
  skyEnd: number;
}

/** One building as its chunks draw it. */
export interface ChunkItem {
  x: number;
  y: number;
  z: number;
  yaw: number;
  model: ModelData;
  /** true: abandoned; a number: charred by fire to that degree. */
  look: boolean | number;
  /** Tells one copy of a model from the next (its lit windows). */
  seed: number;
  /** How far the building reaches from (x, z): half its footprint's diagonal (m). */
  reach: number;
  /** The first of its rows in the table of what turns (`TurnTable.take`); 0 or none: nothing on it does. */
  row0?: number;
  /** How far down its lot's base goes to reach the ground all round (m, negative; `appendModel`). */
  foot?: number;
  /** What it is dressed up with (`src/render/dress`), drawn in the same mesh close up, and made when that is. */
  dress?: (() => ModelData | null) | null;
}

export interface LodMaterials {
  /** By level: plain (no fade), near, far, skyline. */
  colour: Material[];
  /** The same fades for the shadow pass (none for plain). */
  depth: (Material | undefined)[];
  /** Both again for the blocks where something turns, and the table that says how: no other block pays for it. */
  turning?: { colour: Material[]; depth: Material[]; table: TurnTable };
}

interface Chunk {
  ids: Set<number>;
  mesh: Mesh | null;
  /** The rows its mesh was built with, where something in it turns. */
  rows: number[] | null;
  dirty: boolean;
  /** When its mesh was last built (ms, the page's clock): a stale one waits its level's `GAP` (M49). */
  at: number;
  /** When it was last wanted, or nearly. */
  used: number;
  /** Bounding sphere of everything in the chunk. */
  cx: number;
  cy: number;
  cz: number;
  r: number;
  bounds: boolean;
}

/** A chunk's mesh being put together: its buildings, how many are in, and what they make so far. */
interface Job {
  k: number;
  c: Chunk;
  level: number;
  list: [ChunkItem, ModelData][];
  at: number;
  arr: Arrays;
  /** The rows of what turns in it, held while it is being put together: a building may go meanwhile. */
  rows: number[];
}

/** Build a level's mesh this far before it is needed, so it is there when the fade begins. */
const PREFETCH = 140;
/** What is this far out of the picture (m) counts as in it: its shadow may reach in. */
const BESIDE = 40;
/** Drop a near mesh this far past where it is last drawn. */
const EVICT = 700;
/**
 * Triangles in close-up and middling meshes that a phone holds on to while none of them is wanted (`spare`): some
 * 35 MB on the graphics chip. The 20,000 town keeps nearly all of its own and zooms in and out at no cost; a drive
 * across a city of 100,000 no longer leaves every block it passed.
 */
export const SPARE = 400_000;
/**
 * The least time (ms) between two builds of a chunk that is on show but stale (M49): a busy
 * city changes buildings every frame, and a skyline chunk holds a district, so it was built again
 * every frame for one changed roof far off. Changes close by show soonest; a missing chunk is
 * always built at once. Scaled by `gapScale` (the graphics quality).
 */
const GAP = [250, 250, 600, 1500];

function versionOf(model: ModelData, level: number): ModelData | null {
  const distant = model.distant ?? !!model.far;
  if (level === PLAIN) return distant ? null : model;
  if (!distant) return null;
  return level === NEAR ? model : level === FAR ? model.far! : (model.sky ?? model.far!);
}

/** What a camera sees: is a sphere in the picture, or as good as? */
export class View {
  private e = new Float64Array(12);
  private across = [1, 0];
  private up = [1, 0];

  /** Look through a camera as it stands now. */
  from(camera: PerspectiveCamera): this {
    camera.updateMatrixWorld();
    const m = camera.matrixWorld.elements;
    [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14].forEach((k, i) => (this.e[i] = m[k]!));
    const tall = Math.tan((camera.fov * Math.PI) / 360) / camera.zoom;
    const half = [Math.atan(tall * camera.aspect), Math.atan(tall)];
    [this.across, this.up] = half.map((a) => [Math.cos(a), Math.sin(a)]) as [number[], number[]];
    return this;
  }

  sees(x: number, y: number, z: number, r: number): boolean {
    const e = this.e;
    const [dx, dy, dz] = [x - e[9]!, y - e[10]!, z - e[11]!];
    const along = (i: number) => Math.abs(dx * e[i]! + dy * e[i + 1]! + dz * e[i + 2]!);
    const ahead = -(dx * e[6]! + dy * e[7]! + dz * e[8]!);
    const reach = r + BESIDE;
    return (
      ahead > -reach &&
      along(0) * this.across[0]! - ahead * this.across[1]! < reach &&
      along(3) * this.up[0]! - ahead * this.up[1]! < reach
    );
  }
}

export class LodChunks {
  readonly group = new Group();
  /** By level: its chunks, and which chunk each building is in. */
  private chunks: Map<number, Chunk>[] = [new Map(), new Map(), new Map(), new Map()];
  private chunkOf: Map<number, number>[] = [new Map(), new Map(), new Map(), new Map()];
  /** Chunk meshes rebuilt (for tests and the debug panel). */
  rebuilt = 0;
  /** Show one level everywhere (tests: compare a level with the next). Null: by distance. */
  force: number | null = null;
  /** Scale on `GAP` (the Phone preset waits longer; 0 builds a stale chunk as soon as its turn comes). */
  gapScale = 1;
  /**
   * The least time (ms) between any two builds of stale chunks (M49: the Phone preset, 200, so a
   * busy city's changes cost a slow phone a few builds a second, not one every frame). 0: no limit.
   */
  staleEvery = 0;
  /** Triangles held in near and far meshes that aren't wanted now: past this the longest unwanted goes, one a frame. */
  spare = Infinity;
  /** The town is being painted (`Paintwork`): a stale chunk a frame, whatever `GAP` and `staleEvery` say. */
  hurry = false;
  /** Stale chunks on show that are waiting for their turn alone, as of the last frame. */
  behind = 0;
  private staleAt = -Infinity;
  private turn = 0;
  /**
   * Down in the street (`src/street/`), where a pause shows: a chunk that isn't missing from the picture is put
   * together a few buildings a frame, for this long (ms), the nearest first. 0: each in one go.
   */
  slice = 0;
  private job: Job | null = null;

  constructor(
    private name: string,
    /** Chunk size (m) by level: plain, near, far, skyline. */
    private sizes: [number, number, number, number],
    private materials: LodMaterials,
    private item: (id: number) => ChunkItem | null,
    /** Stale chunks rebuilt per frame (a changed building's; more wait their turn). */
    private budget = 1,
  ) {}

  /** A building appeared, moved or changed (give where it is), or went (null). */
  set(id: number, at: { x: number; z: number } | null): void {
    for (let l = 0; l < 4; l++) {
      const size = this.sizes[l]!;
      const chunks = this.chunks[l]!;
      const of = this.chunkOf[l]!;
      const old = of.get(id);
      const k = at ? Math.floor(at.x / size) * 1000 + Math.floor(at.z / size) : undefined;
      if (old !== undefined) {
        const c = chunks.get(old);
        if (c) {
          if (old !== k) c.ids.delete(id);
          c.dirty = true;
          c.bounds = false;
        }
        if (old !== k) of.delete(id);
      }
      if (k === undefined) continue;
      let c = chunks.get(k);
      if (!c)
        chunks.set(
          k,
          (c = {
            ids: new Set(),
            mesh: null,
            rows: null,
            dirty: true,
            at: -Infinity,
            used: -Infinity,
            cx: 0,
            cy: 0,
            cz: 0,
            r: 0,
            bounds: false,
          }),
        );
      c.ids.add(id);
      c.dirty = true;
      c.bounds = false;
      of.set(id, k);
    }
  }

  private drop(c: Chunk): void {
    const m = c.mesh;
    if (!m) return;
    this.group.remove(m);
    m.geometry.dispose();
    c.mesh = null;
    if (c.rows) for (const r of c.rows) this.materials.turning!.table.drop(r);
    c.rows = null;
  }

  private measure(c: Chunk): void {
    let minX = Infinity;
    let minY = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let maxZ = -Infinity;
    for (const id of c.ids) {
      const it = this.item(id);
      if (!it) continue;
      const pad = it.reach;
      minX = Math.min(minX, it.x - pad);
      maxX = Math.max(maxX, it.x + pad);
      minZ = Math.min(minZ, it.z - pad);
      maxZ = Math.max(maxZ, it.z + pad);
      minY = Math.min(minY, it.y);
      maxY = Math.max(maxY, it.y + it.model.height);
    }
    c.cx = (minX + maxX) / 2;
    c.cy = (minY + maxY) / 2;
    c.cz = (minZ + maxZ) / 2;
    c.r = Math.hypot(maxX - minX, maxY - minY, maxZ - minZ) / 2;
    c.bounds = true;
  }

  /** Build a chunk's mesh. False: it has nothing at this level, and took no time. */
  private rebuild(k: number, c: Chunk, level: number, now: number): boolean {
    if (this.job?.c === c) this.letGo();
    const job = this.begin(k, c, level, now);
    if (!job) {
      this.drop(c);
      return false;
    }
    for (const next of job.list) this.put(job, next);
    return this.finish(job);
  }

  /** Go on with the chunk being put together a slice at a time; the old mesh stands until the new one is done. */
  private work(): void {
    const job = this.job!;
    const end = performance.now() + this.slice;
    do {
      const next = job.list[job.at++];
      if (!next) {
        // (Its buildings may have gone meanwhile, and the chunk with them.)
        if (this.chunks[job.level]!.get(job.k) !== job.c) return this.letGo();
        this.job = null;
        this.finish(job);
        return;
      }
      this.put(job, next);
    } while (performance.now() < end);
  }

  /** What a chunk's mesh is to be made of, and room for it. Null: it has nothing at this level. */
  private begin(k: number, c: Chunk, level: number, now: number): Job | null {
    c.dirty = false;
    c.at = now;
    // Sized beforehand (M49): the arrays are made once at their final size, nothing grows or is copied.
    const list: [ChunkItem, ModelData][] = [];
    let casters = 0;
    let rest = 0;
    for (const id of [...c.ids].sort((a, b) => a - b)) {
      const it = this.item(id);
      if (!it) continue;
      const m = versionOf(it.model, level);
      if (!m) continue;
      const trim = level === NEAR ? it.dress?.() : null;
      for (const made of trim ? [m, trim] : [m]) {
        list.push([it, made]);
        const cv = casterVertices(made);
        casters += cv;
        rest += made.pos.length / 3 - cv;
      }
    }
    if (!list.length) return null;
    const turning = this.materials.turning;
    const rows = turning ? list.flatMap(([it, m]) => (it.row0 && m.turning ? [it.row0] : [])) : [];
    for (const r of rows) turning!.table.hold(r);
    return { k, c, level, list, at: 0, arr: new Arrays(false, true, { casters, rest }), rows };
  }

  /** One more building into it. */
  private put({ arr }: Job, [it, m]: [ChunkItem, ModelData]): void {
    const row = this.materials.turning ? it.row0 : undefined;
    appendModel(arr, m, it.x, it.y, it.z, it.yaw, it.look, undefined, it.seed, it.foot, row);
  }

  /** The one being put together a slice at a time is let go unfinished. */
  private letGo(): void {
    if (this.job) for (const r of this.job.rows) this.materials.turning!.table.drop(r);
    this.job = null;
  }

  private finish({ k, c, level, arr, rows }: Job): boolean {
    const { turning } = this.materials;
    this.drop(c);
    if (rows.length && arr.turns) c.rows = rows;
    else for (const r of rows) turning!.table.drop(r);
    if (!arr.total) return false;
    // The chunk's own sphere (every building's lot and height) bounds its mesh: no pass over it.
    if (!c.bounds) this.measure(c);
    const geometry = arr.geometry(new Sphere(new Vector3(c.cx, c.cy, c.cz), c.r + 1));
    releaseAfterUpload(geometry);
    const wear = c.rows ? turning! : this.materials;
    const mesh = new Mesh(geometry, wear.colour[level]);
    mesh.customDepthMaterial = wear.depth[level];
    drawCastersOnly(mesh);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = `${this.name}-${LEVELS[level]}-${k}`;
    c.mesh = mesh;
    this.group.add(mesh);
    this.rebuilt++;
    return true;
  }

  /**
   * Once a frame: show each level's chunks that the camera's distance calls for, building the
   * ones that are missing: those `view` sees at once, the others in turn. `all` builds everything wanted now
   * (tests and screenshots).
   */
  update(
    eye: Vector3,
    range: LodRange,
    all = false,
    view: View | null = null,
    now = performance.now(),
  ): void {
    let budget = all ? Infinity : this.budget;
    // (A missing chunk nobody sees takes its turn even where changes don't: the city's own buildings.)
    let unseen = all ? Infinity : 1;
    const f = this.force;
    this.behind = 0;
    const every = this.hurry ? 0 : this.staleEvery;
    const rest = (l: number) => (this.hurry ? (l === SKY ? 500 : 0) : GAP[l]! * this.gapScale);
    // In slices: the nearest of those whose turn it is, once the last is done.
    const sliced = this.slice > 0 && !all;
    if (this.job) {
      if (sliced) this.work();
      else {
        this.job.c.dirty = true;
        this.letGo();
      }
    }
    let nearest = Infinity;
    let turn: [number, Chunk, number] | null = null;
    let idle = 0;
    let longest: Chunk | null = null;
    // The levels take turns at the rebuild budget, so a stream of changes can't keep the far
    // and skyline meshes waiting behind the near ones.
    const first = this.turn++ % 4;
    for (let step = 0; step < 4; step++) {
      const l = (first + step) % 4;
      for (const [k, c] of this.chunks[l]!) {
        if (!c.ids.size) {
          this.drop(c);
          this.chunks[l]!.delete(k);
          continue;
        }
        if (!c.bounds) this.measure(c);
        const d = Math.hypot(eye.x - c.cx, eye.y - c.cy, eye.z - c.cz);
        const dMin = Math.max(0, d - c.r);
        const dMax = d + c.r;
        let need: boolean;
        let soon: boolean;
        if (l === PLAIN) need = soon = true;
        else if (l === NEAR) {
          need = dMin < range.nearEnd;
          soon = dMin < range.nearEnd + PREFETCH;
        } else if (l === FAR) {
          need = dMax > range.nearStart && dMin < range.skyEnd;
          soon = dMax > range.nearStart - PREFETCH && dMin < range.skyEnd + PREFETCH;
        } else {
          need = dMax > range.skyStart;
          soon = dMax > range.skyStart - PREFETCH;
        }
        if (f !== null && l !== PLAIN) need = soon = f === l;
        if (c.dirty) {
          // Wanted and not there at all: build it now, or there would be a hole. Wanted and
          // stale (a building in it changed), wanted soon, or out of the picture: in turn, a chunk a frame.
          const seen = need && (!view || view.sees(c.cx, c.cy, c.cz, c.r));
          if (seen && !c.mesh && l !== PLAIN) this.rebuild(k, c, l, now);
          else if (sliced && (need || soon)) {
            if (!this.job && dMin < nearest && (!c.mesh || now - c.at >= rest(l))) {
              nearest = dMin;
              turn = [k, c, l];
            }
          } else if (
            (need || soon) &&
            budget > 0 &&
            (all || (c.mesh ? now - c.at >= rest(l) && now - this.staleAt >= every : seen || unseen > 0))
          ) {
            const stale = !!c.mesh;
            if (this.rebuild(k, c, l, now)) {
              budget--;
              if (!stale && !seen) unseen--;
            }
            if (stale) this.staleAt = now;
          } else if (!need && !soon) this.drop(c);
          else if (need && c.mesh && now - c.at >= rest(l)) this.behind++;
        } else if (f === null && l === NEAR && c.mesh && dMin > range.nearEnd + EVICT) {
          this.drop(c);
          c.dirty = true;
        }
        if (c.mesh) {
          if (need || soon) c.used = now;
          else if (l === NEAR || l === FAR) {
            idle += c.mesh.geometry.getAttribute('position').count / 3;
            if (!longest || c.used < longest.used) longest = c;
          }
          c.mesh.visible = need;
          // A chunk wholly inside its level's range has nothing to fade: it is drawn with the
          // plain material, whose shader never discards (a discard costs a tile-based GPU its
          // hidden-surface removal). Only chunks across a hand-over band pay for the dither.
          const whole =
            f === null &&
            (l === NEAR
              ? dMax < range.nearStart
              : l === FAR
                ? dMin > range.nearEnd && dMax < range.skyStart
                : l === SKY && dMin > range.skyEnd);
          const wear = c.rows && !this.asStill ? this.materials.turning! : this.materials;
          c.mesh.material = wear.colour[whole ? PLAIN : l]!;
          c.mesh.customDepthMaterial = wear.depth[whole ? PLAIN : l];
        }
      }
    }
    if (idle > this.spare && longest) {
      this.drop(longest);
      longest.dirty = true;
    }
    if (turn && !this.job) {
      this.job = this.begin(...turn, now);
      if (!this.job) this.drop(turn[1]);
    }
  }

  /** Drop every mesh and mark every chunk stale: all are built again as they're wanted (M49). */
  reset(): void {
    for (const level of this.chunks)
      for (const c of level.values()) {
        this.drop(c);
        c.dirty = true;
        c.at = -Infinity;
      }
  }

  /** Dev: what turns stands as it was made, to see what turning costs (test API `turnsCost`). */
  asStill = false;

  /** Meshes on show with something in them that turns, of all on show (debugging and tests). */
  turning(): [turning: number, all: number] {
    const on = this.chunks.flatMap((level) => [...level.values()].filter((c) => c.mesh?.visible));
    return [on.filter((c) => c.rows).length, on.length];
  }

  /** Triangles in the meshes on show, by level (debugging and tests). */
  stats(): Record<(typeof LEVELS)[number], number> {
    const out = { plain: 0, near: 0, far: 0, sky: 0 };
    for (let l = 0; l < 4; l++)
      for (const c of this.chunks[l]!.values())
        if (c.mesh?.visible) out[LEVELS[l]!] += c.mesh.geometry.getAttribute('position').count / 3;
    return out;
  }
}
