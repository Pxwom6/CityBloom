import { PIECES } from '../models/kit/pieces';
import { Maker, type KitPart, type Piece } from '../models/kit/piece';
import { makeUse, readSettings, SNAP, type Setting, type Use } from '../models/kit/recipe';

/**
 * What the builder knows of a building's pieces besides their list: the triangles of each, the walls and tops
 * others can sit on, and what a finger points at. Pure: no screen, no Three.js. Everything is worked out from the
 * piece's own triangles, so a piece the kit gains tomorrow can be built on without a line here.
 *
 * A `Use` is never changed, only replaced, so what is worked out from one is kept beside it (`WeakMap`s), and an
 * edit costs only the pieces it touched.
 */

export type P3 = readonly [number, number, number];

export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

/** A piece made, in its own space (its copies included), before it is mirrored, turned and set down. */
export interface Shape {
  key: string;
  parts: KitPart[];
  box: Box;
  /** How many triangles it draws close up. */
  tris: number;
}

/** A flat upright face something can hang on, in the building's space. */
export interface Wall {
  /** Which way it looks, in eighths, as a piece on it is turned. */
  turn: number;
  /** How far its plane lies from the middle of the plot, the way it looks (at the ground, if it leans). */
  c: number;
  /** How much further in it is for each metre up: a windmill's tower narrows. */
  lean: number;
  /** Its reach along itself (`along`) and up. */
  u0: number;
  u1: number;
  y0: number;
  y1: number;
  area: number;
  /** Its triangles in (u, y): what is wall and what is the air beside a gable. */
  tris: number[];
}

/** Where a wall's plane is at a height. */
export const planeAt = (w: Pick<Wall, 'c'> & { lean?: number }, y: number): number =>
  w.c - (w.lean ?? 0) * Math.max(0, y);

/** A level face something can stand on. */
export interface Top {
  y: number;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  area: number;
  /** Its triangles in (x, z). */
  tris: number[];
}

/** A roof's slope: which way it falls, in eighths, and its triangles. */
export interface Slope {
  turn: number;
  area: number;
  tris: number[];
}

export interface Faces {
  walls: Wall[];
  tops: Top[];
  slopes: Slope[];
}

const EIGHTH = Math.PI / 4;
/** The way a piece turned `t` eighths looks. */
export const facing = (t: number): [number, number] => [-Math.sin(t * EIGHTH), -Math.cos(t * EIGHTH)];
/** Along a wall that looks `t`: the way the x of a piece on it runs. */
export const along = (t: number): [number, number] => [Math.cos(t * EIGHTH), -Math.sin(t * EIGHTH)];
export const wrap8 = (t: number) => ((Math.round(t) % 8) + 8) % 8;
export const snap = (v: number, step = SNAP) => Math.round(Math.round(v / step) * step * 1e4) / 1e4;

const NO_BOX: Box = { x0: 0, x1: 0, y0: 0, y1: 0, z0: 0, z1: 0 };

function grow(b: Box | null, x: number, y: number, z: number): Box {
  if (!b) return { x0: x, x1: x, y0: y, y1: y, z0: z, z1: z };
  if (x < b.x0) b.x0 = x;
  if (x > b.x1) b.x1 = x;
  if (y < b.y0) b.y0 = y;
  if (y > b.y1) b.y1 = y;
  if (z < b.z0) b.z0 = z;
  if (z > b.z1) b.z1 = z;
  return b;
}

// ---- a piece made

const shapes = new Map<string, Shape>();
/** Shapes kept at hand: those of a building or two and of a shelf's pictures. */
const KEPT = 600;

export const pieceOf = (u: { p: string }): Piece => PIECES.get(u.p)!;
export const settingsOf = (u: Use): Record<string, Setting> => readSettings(pieceOf(u), u.o);

const shapeKey = (u: Use) => JSON.stringify([u.p, u.o ?? {}, u.row ?? 0, u.up ?? 0]);

const ofUse = new WeakMap<Use, Shape>();

/** A piece's triangles in its own space. Two uses that differ only in where they stand, or in colour, share one. */
export function shapeOf(u: Use): Shape {
  const had = ofUse.get(u);
  if (had) return had;
  const key = shapeKey(u);
  let s = shapes.get(key);
  if (s) shapes.delete(key);
  else {
    const piece = pieceOf(u);
    const m = new Maker();
    const o = settingsOf(u);
    makeUse(m, { ...u, at: [0, 0, 0], turn: 0, flip: false, paint: undefined }, () => piece.build(o, m));
    let box: Box | null = null;
    let tris = 0;
    for (const p of m.parts) {
      for (let i = 0; i < p.tris.length; i += 3) box = grow(box, p.tris[i]!, p.tris[i + 1]!, p.tris[i + 2]!);
      if (p.name !== 'tree_spot') tris += p.tris.length / 9;
    }
    // (A tree's place is a small box in the file: what the player sees there is a tree.)
    if (u.p === 'tree_spot') {
      const half = 1.5 + (((u.row?.[0] ?? 1) - 1) * Math.abs(u.row?.[1] ?? 0)) / 2;
      box = { x0: -half, x1: half, y0: 0, y1: 5.5, z0: -1.5, z1: 1.5 };
    }
    s = { key, parts: m.parts, box: box ?? NO_BOX, tris };
  }
  shapes.set(key, s);
  if (shapes.size > KEPT) shapes.delete(shapes.keys().next().value!);
  ofUse.set(u, s);
  return s;
}

/** Forget what was made (the builder closes). */
export const forgetShapes = () => shapes.clear();

// ---- where it stands

interface Turned {
  f: number;
  c: number;
  s: number;
}
const turned = (u: Use): Turned => {
  const a = (u.turn ?? 0) * EIGHTH;
  return { f: u.flip ? -1 : 1, c: Math.cos(a), s: Math.sin(a) };
};

/** From a piece's own space to the building's. */
export function toWorld(u: Use, x: number, y: number, z: number): [number, number, number] {
  const { f, c, s } = turned(u);
  const fx = x * f;
  return [fx * c + z * s + u.at[0], y + u.at[1], -fx * s + z * c + u.at[2]];
}

const boxes = new WeakMap<Use, Box>();

/** The box a piece fills where it stands. */
export function boxOf(u: Use): Box {
  let b = boxes.get(u);
  if (b) return b;
  const s = shapeOf(u);
  let out: Box | null = null;
  if ((u.turn ?? 0) % 2 === 0) {
    const l = s.box;
    for (const x of [l.x0, l.x1])
      for (const z of [l.z0, l.z1]) for (const y of [l.y0, l.y1]) out = grow(out, ...toWorld(u, x, y, z));
  } else if (u.p === 'tree_spot') {
    // (Its places in the row, and room for a tree round each.)
    for (const x of [s.box.x0 + 1.5, s.box.x1 - 1.5]) {
      const [cx, y, cz] = toWorld(u, x, 0, 0);
      out = grow(out, cx - 1.5, y, cz - 1.5);
      out = grow(out, cx + 1.5, y + s.box.y1, cz + 1.5);
    }
  }
  // (Turned an eighth, a box round its box would be half as big again.)
  else
    for (const p of s.parts)
      for (let i = 0; i < p.tris.length; i += 3)
        out = grow(out, ...toWorld(u, p.tris[i]!, p.tris[i + 1]!, p.tris[i + 2]!));
  b = out ?? NO_BOX;
  boxes.set(u, b);
  return b;
}

/** What a piece covers of a wall it hangs on: along it, and up. */
export function onWall(u: Use): { u0: number; u1: number; y0: number; y1: number } {
  const { box } = shapeOf(u);
  const [ax, az] = along(u.turn ?? 0);
  const mid = u.at[0] * ax + u.at[2] * az;
  const [a, b] = u.flip ? [-box.x1, -box.x0] : [box.x0, box.x1];
  return { u0: mid + a, u1: mid + b, y0: u.at[1] + box.y0, y1: u.at[1] + box.y1 };
}

export const boxesMeet = (a: Box, b: Box, gap = 0): boolean =>
  a.x0 < b.x1 + gap &&
  a.x1 > b.x0 - gap &&
  a.y0 < b.y1 + gap &&
  a.y1 > b.y0 - gap &&
  a.z0 < b.z1 + gap &&
  a.z1 > b.z0 - gap;

// ---- what others can sit on

/** Pieces that hang on a wall and are wall enough themselves to hang something on. */
const WALLS_ON_WALLS = new Set([
  'hs_bow_front',
  'eared_front',
  'flat_drawer',
  'tow_books',
  'flat_folds',
  'bay',
]);
/** Things in a yard: nothing is built on them. */
const canHost = (p: Piece) =>
  p.sits === 'wall' ? WALLS_ON_WALLS.has(p.id) : p.shelf !== 'garden' && p.shelf !== 'shopfronts';

const SMALLEST = { wall: 1.2, top: 0.45, slope: 1.2 };

const faces = new WeakMap<Use, Faces>();
const NONE: Faces = { walls: [], tops: [], slopes: [] };

export function facesOf(u: Use): Faces {
  let f = faces.get(u);
  if (f) return f;
  f = canHost(pieceOf(u)) ? findFaces(u) : NONE;
  faces.set(u, f);
  return f;
}

function findFaces(u: Use): Faces {
  const walls = new Map<string, Wall>();
  const tops = new Map<number, Top>();
  const slopes = new Map<string, Slope>();
  const { f, c, s } = turned(u);
  const [px, py, pz] = u.at;
  const q = new Array<number>(9);
  for (const part of shapeOf(u).parts) {
    const t = part.tris;
    for (let i = 0; i < t.length; i += 9) {
      for (let k = 0; k < 9; k += 3) {
        const fx = t[i + k]! * f;
        q[k] = fx * c + t[i + k + 2]! * s + px;
        q[k + 1] = t[i + k + 1]! + py;
        q[k + 2] = -fx * s + t[i + k + 2]! * c + pz;
      }
      const ux = q[3]! - q[0]!;
      const uy = q[4]! - q[1]!;
      const uz = q[5]! - q[2]!;
      const vx = q[6]! - q[0]!;
      const vy = q[7]! - q[1]!;
      const vz = q[8]! - q[2]!;
      // (Mirrored, a triangle runs the other way round.)
      const nx = (uy * vz - uz * vy) * f;
      const ny = (uz * vx - ux * vz) * f;
      const nz = (ux * vy - uy * vx) * f;
      const l = Math.hypot(nx, ny, nz);
      if (l < 1e-6) continue;
      const area = l / 2;
      const up = ny / l;
      if (up > 0.97) {
        const y = snap(q[1]!, 0.05);
        let g = tops.get(y);
        if (!g)
          tops.set(
            y,
            (g = { y, x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, area: 0, tris: [] }),
          );
        g.area += area;
        for (let k = 0; k < 9; k += 3) {
          g.x0 = Math.min(g.x0, q[k]!);
          g.x1 = Math.max(g.x1, q[k]!);
          g.z0 = Math.min(g.z0, q[k + 2]!);
          g.z1 = Math.max(g.z1, q[k + 2]!);
          g.tris.push(q[k]!, q[k + 2]!);
        }
      } else if (up > -0.05 && up < 0.16) {
        const a = Math.atan2(-nx, -nz) / EIGHTH;
        const turn = wrap8(a);
        if (Math.abs(a - Math.round(a)) > 0.09) continue;
        const [fx, fz] = facing(turn);
        const [ax, az] = along(turn);
        const lean = up < 0.02 ? 0 : up / Math.sqrt(1 - up * up);
        const off = fx * q[0]! + fz * q[2]! + lean * q[1]!;
        const key = `${turn}:${Math.round(off * 20)}:${Math.round(lean * 20)}`;
        let g = walls.get(key);
        if (!g)
          walls.set(
            key,
            (g = {
              turn,
              c: off,
              lean,
              u0: Infinity,
              u1: -Infinity,
              y0: Infinity,
              y1: -Infinity,
              area: 0,
              tris: [],
            }),
          );
        g.area += area;
        for (let k = 0; k < 9; k += 3) {
          const along_ = q[k]! * ax + q[k + 2]! * az;
          g.u0 = Math.min(g.u0, along_);
          g.u1 = Math.max(g.u1, along_);
          g.y0 = Math.min(g.y0, q[k + 1]!);
          g.y1 = Math.max(g.y1, q[k + 1]!);
          g.tris.push(along_, q[k + 1]!);
        }
      } else if (up > 0.2) {
        const turn = wrap8(Math.atan2(-nx, -nz) / EIGHTH);
        const key = String(turn);
        let g = slopes.get(key);
        if (!g) slopes.set(key, (g = { turn, area: 0, tris: [] }));
        g.area += area;
        g.tris.push(...q);
      }
    }
  }
  return {
    walls: [...walls.values()].filter(
      (w) => w.area >= SMALLEST.wall && w.u1 - w.u0 >= 0.8 && w.y1 - w.y0 >= 0.8,
    ),
    tops: [...tops.values()].filter((w) => w.area >= SMALLEST.top),
    slopes: [...slopes.values()].filter((w) => w.area >= SMALLEST.slope),
  };
}

/** Is a point in one of these triangles (pairs of numbers, six a triangle)? A hair outside counts. */
export function inTris(t: readonly number[], x: number, y: number): boolean {
  const e = -1e-3;
  for (let i = 0; i < t.length; i += 6) {
    const a = (t[i + 2]! - t[i]!) * (y - t[i + 1]!) - (t[i + 3]! - t[i + 1]!) * (x - t[i]!);
    const b = (t[i + 4]! - t[i + 2]!) * (y - t[i + 3]!) - (t[i + 5]! - t[i + 3]!) * (x - t[i + 2]!);
    const c = (t[i]! - t[i + 4]!) * (y - t[i + 5]!) - (t[i + 1]! - t[i + 5]!) * (x - t[i + 4]!);
    if ((a >= e && b >= e && c >= e) || (a <= -e && b <= -e && c <= -e)) return true;
  }
  return false;
}

// ---- pointing

export interface Ray {
  from: P3;
  /** Which way it goes (any length). */
  dir: P3;
}

export interface Hit {
  /** Which piece; −1 is the plot's own ground. */
  i: number;
  /** How far along the ray. */
  t: number;
  at: [number, number, number];
  n: [number, number, number];
}

/** Where a ray meets one piece first, if it does. */
export function hitUse(u: Use, ray: Ray): Omit<Hit, 'i'> | null {
  const s = shapeOf(u);
  const { f, c, s: sn } = turned(u);
  // The ray in the piece's own space.
  const back = (x: number, z: number): [number, number] => [(x * c - z * sn) * f, x * sn + z * c];
  const [ox, oz] = back(ray.from[0] - u.at[0], ray.from[2] - u.at[2]);
  const oy = ray.from[1] - u.at[1];
  const [dx, dz] = back(ray.dir[0], ray.dir[2]);
  const dy = ray.dir[1];
  // Past its box?
  const b = s.box;
  let [t0, t1] = [1e-4, Infinity];
  for (const [o, d, lo, hi] of [
    [ox, dx, b.x0, b.x1],
    [oy, dy, b.y0, b.y1],
    [oz, dz, b.z0, b.z1],
  ] as const) {
    if (Math.abs(d) < 1e-9) {
      if (o < lo - 1e-6 || o > hi + 1e-6) return null;
      continue;
    }
    const [a, z] = [(lo - 1e-6 - o) / d, (hi + 1e-6 - o) / d];
    t0 = Math.max(t0, Math.min(a, z));
    t1 = Math.min(t1, Math.max(a, z));
  }
  if (t0 > t1) return null;
  const at = (t: number): [number, number, number] => [
    ray.from[0] + ray.dir[0] * t,
    ray.from[1] + ray.dir[1] * t,
    ray.from[2] + ray.dir[2] * t,
  ];
  // A tree is its box: a stem with a crown on it is hard to hit.
  if (u.p === 'tree_spot') return { t: t0, at: at(t0), n: [0, 1, 0] };
  let best = Infinity;
  let bn: [number, number, number] = [0, 1, 0];
  for (const part of s.parts) {
    const t = part.tris;
    for (let i = 0; i < t.length; i += 9) {
      const ex = t[i + 3]! - t[i]!;
      const ey = t[i + 4]! - t[i + 1]!;
      const ez = t[i + 5]! - t[i + 2]!;
      const gx = t[i + 6]! - t[i]!;
      const gy = t[i + 7]! - t[i + 1]!;
      const gz = t[i + 8]! - t[i + 2]!;
      const nx = ey * gz - ez * gy;
      const ny = ez * gx - ex * gz;
      const nz = ex * gy - ey * gx;
      const facingIt = nx * dx + ny * dy + nz * dz;
      // Only what is seen from there: faces turned this way.
      if (facingIt > -1e-12) continue;
      const wx = t[i]! - ox;
      const wy = t[i + 1]! - oy;
      const wz = t[i + 2]! - oz;
      const k = (nx * wx + ny * wy + nz * wz) / facingIt;
      if (k < 1e-4 || k >= best) continue;
      const [x, y, z] = [dx * k - wx, dy * k - wy, dz * k - wz];
      const m = 1 / (nx * nx + ny * ny + nz * nz);
      const v = (nx * (y * gz - z * gy) + ny * (z * gx - x * gz) + nz * (x * gy - y * gx)) * m;
      const w = (nx * (ey * z - ez * y) + ny * (ez * x - ex * z) + nz * (ex * y - ey * x)) * m;
      if (v < -1e-4 || w < -1e-4 || v + w > 1 + 1e-4) continue;
      best = k;
      const l = Math.sqrt(m);
      bn = [nx * l, ny * l, nz * l];
    }
  }
  if (best === Infinity) return null;
  const nx = bn[0] * f;
  return { t: best, at: at(best), n: [nx * c + bn[2] * sn, bn[1], -nx * sn + bn[2] * c] };
}

/** The first piece a ray meets; pieces `skip` says aren't there are looked through. */
export function cast(uses: readonly Use[], ray: Ray, skip?: (i: number) => boolean): Hit | null {
  let best: Hit | null = null;
  uses.forEach((u, i) => {
    if (skip?.(i)) return;
    const h = hitUse(u, ray);
    if (h && (!best || h.t < best.t)) best = { i, ...h };
  });
  return best;
}

/** Straight down on to the building at (x, z): the highest thing there, or null for the bare plot. */
export const drop = (uses: readonly Use[], x: number, z: number, skip?: (i: number) => boolean, from = 400) =>
  cast(uses, { from: [x, from, z], dir: [0, -1, 0] }, skip);
