import { cos, hypot, sin } from '../maths';

/**
 * The shapes the building kit is made of: plain triangles, nine numbers each (three corners, metres,
 * y up), wound anticlockwise seen from outside, as the game draws them. Pure: no DOM, no Three.js, so a
 * script, a worker and the game make the very same model.
 *
 * Plans are lists of [x, z] points; every helper turns them the way round it needs, so a plan can be
 * written either way.
 */

export type V3 = [number, number, number];
export type P2 = [number, number];
/** A triangle soup: 9 numbers a triangle. */
export type Tris = number[];

const EPS = 1e-6;
const same = (a: V3, b: V3) =>
  Math.abs(a[0] - b[0]) < EPS && Math.abs(a[1] - b[1]) < EPS && Math.abs(a[2] - b[2]) < EPS;

/** A triangle; nothing when two of its corners meet (the tip of a cone, the ridge of a hip roof). */
export function tri(out: Tris, a: V3, b: V3, c: V3): void {
  if (same(a, b) || same(b, c) || same(c, a)) return;
  out.push(...a, ...b, ...c);
}

/** A four-cornered face, its corners anticlockwise from outside. */
export function quad(out: Tris, a: V3, b: V3, c: V3, d: V3): void {
  tri(out, a, b, c);
  tri(out, a, c, d);
}

/** Twice a polygon's area in (u, v), positive when it runs anticlockwise with u right and v up. */
export function area2(p: readonly P2[]): number {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const q = p[(i + 1) % p.length]!;
    a += p[i]![0] * q[1] - q[0] * p[i]![1];
  }
  return a;
}

/** A polygon turned to run anticlockwise (`ccw`) or clockwise in (u, v). */
export function wound(p: readonly P2[], ccw: boolean): P2[] {
  return area2(p) > 0 === ccw ? [...p] : [...p].reverse();
}

/** A plan ([x, z] points) turned to run anticlockwise seen from above (z runs down the page there). */
export const plan = (p: readonly P2[]): P2[] => wound(p, false);

/** Cut a simple polygon (anticlockwise) into triangles, as corner numbers. */
export function triangulate(p: readonly P2[]): number[] {
  const idx = p.map((_, i) => i);
  const out: number[] = [];
  const cross = (a: P2, b: P2, c: P2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let guard = p.length * p.length + 8;
  while (idx.length > 3 && guard-- > 0) {
    let cut = -1;
    let widest = -Infinity;
    // The ear with the most room, so a long gable isn't sliced into needles.
    for (let i = 0; i < idx.length; i++) {
      const a = p[idx[(i + idx.length - 1) % idx.length]!]!;
      const b = p[idx[i]!]!;
      const c = p[idx[(i + 1) % idx.length]!]!;
      const turn = cross(a, b, c);
      if (turn <= EPS) continue;
      const inside = idx.some((k) => {
        const q = p[k]!;
        if (q === a || q === b || q === c) return false;
        return cross(a, b, q) >= -EPS && cross(b, c, q) >= -EPS && cross(c, a, q) >= -EPS;
      });
      if (inside) continue;
      const side = Math.max(
        hypot(a[0] - b[0], a[1] - b[1]),
        hypot(b[0] - c[0], b[1] - c[1]),
        hypot(c[0] - a[0], c[1] - a[1]),
      );
      const score = turn / (side * side);
      if (score > widest) [widest, cut] = [score, i];
    }
    if (cut < 0) {
      // Corners in a line: drop one that turns nothing.
      cut = idx.findIndex((_, i) => {
        const a = p[idx[(i + idx.length - 1) % idx.length]!]!;
        const c = p[idx[(i + 1) % idx.length]!]!;
        return Math.abs(cross(a, p[idx[i]!]!, c)) <= EPS;
      });
      if (cut < 0) break;
    }
    out.push(idx[(cut + idx.length - 1) % idx.length]!, idx[cut]!, idx[(cut + 1) % idx.length]!);
    idx.splice(cut, 1);
  }
  if (idx.length === 3) out.push(idx[0]!, idx[1]!, idx[2]!);
  return out;
}

/** A flat face over a ring of points, looking along `n` (the ring may run either way). */
export function cap(out: Tris, ring: readonly V3[], n: V3): void {
  // Drop the axis the face looks along most, keeping the other two right-handed about it.
  const ax = [0, 1, 2].reduce((m, k) => (Math.abs(n[k]!) > Math.abs(n[m]!) ? k : m), 0);
  const u = (ax + 1) % 3;
  const v = (ax + 2) % 3;
  const s = n[ax]! > 0 ? 1 : -1;
  let pts = [...ring];
  let flat = pts.map((q) => [q[u]! * s, q[v]!] as P2);
  if (area2(flat) < 0) {
    pts = pts.reverse();
    flat = flat.reverse();
  }
  const t = triangulate(flat);
  for (let i = 0; i < t.length; i += 3) tri(out, pts[t[i]!]!, pts[t[i + 1]!]!, pts[t[i + 2]!]!);
}

/**
 * Skin between rings of the same number of points (or a ring of one point: a tip). Each ring runs
 * anticlockwise seen from the end the rings move toward.
 */
export function loft(out: Tris, rings: readonly V3[][]): void {
  for (let j = 0; j + 1 < rings.length; j++) {
    const a = rings[j]!;
    const b = rings[j + 1]!;
    const n = Math.max(a.length, b.length);
    const at = (r: readonly V3[], i: number) => (r.length === 1 ? r[0]! : r[i % r.length]!);
    for (let i = 0; i < n; i++) quad(out, at(a, i), at(a, i + 1), at(b, i + 1), at(b, i));
  }
}

export interface PrismOptions {
  /** Leave the first or the last end open (it sits on something). */
  open?: 'start' | 'end' | 'both';
  /** Leave out the side over an edge of the outline (it lies against something). */
  skip?: (a: P2, b: P2) => boolean;
}

function prism(out: Tris, ring: P2[], p0: (p: P2) => V3, p1: (p: P2) => V3, n: V3, o: PrismOptions): void {
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    if (o.skip?.(a, b)) continue;
    quad(out, p0(a), p0(b), p1(b), p1(a));
  }
  if (o.open !== 'start' && o.open !== 'both') cap(out, ring.map(p0), [-n[0], -n[1], -n[2]]);
  if (o.open !== 'end' && o.open !== 'both') cap(out, ring.map(p1), n);
}

/** A plan raised from y0 to y1. */
export function prismY(out: Tris, p: readonly P2[], y0: number, y1: number, o: PrismOptions = {}): void {
  prism(
    out,
    plan(p),
    ([x, z]) => [x, y0, z],
    ([x, z]) => [x, y1, z],
    [0, 1, 0],
    o,
  );
}

/** An outline in [z, y] drawn along x (an awning, a sill, a flight of steps). */
export function prismX(out: Tris, p: readonly P2[], x0: number, x1: number, o: PrismOptions = {}): void {
  prism(
    out,
    wound(p, false),
    ([z, y]) => [x0, y, z],
    ([z, y]) => [x1, y, z],
    [1, 0, 0],
    o,
  );
}

/** An outline in [x, y] drawn along z (a gable, a pitched roof). */
export function prismZ(out: Tris, p: readonly P2[], z0: number, z1: number, o: PrismOptions = {}): void {
  prism(
    out,
    wound(p, true),
    ([x, y]) => [x, y, z0],
    ([x, y]) => [x, y, z1],
    [0, 0, 1],
    o,
  );
}

export type Side = 'x-' | 'x+' | 'y-' | 'y+' | 'z-' | 'z+';

/** A box; `without` leaves out the sides that lie against something. */
export function box(
  out: Tris,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  without: readonly Side[] = [],
): void {
  const no = new Set(without);
  if (!no.has('z+')) quad(out, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
  if (!no.has('z-')) quad(out, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
  if (!no.has('x+')) quad(out, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
  if (!no.has('x-')) quad(out, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
  if (!no.has('y+')) quad(out, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
  if (!no.has('y-')) quad(out, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
}

/** Every point of a closed plan moved `by` metres out (in, if negative) from its two sides. */
export function offset(p: readonly P2[], by: number, closed = true): P2[] {
  const n = p.length;
  const out: P2[] = [];
  // Outward from an edge of a plan that runs anticlockwise seen from above.
  const normal = (a: P2, b: P2): P2 => {
    const l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  };
  for (let i = 0; i < n; i++) {
    const here = p[i]!;
    const before = closed || i > 0 ? normal(p[(i + n - 1) % n]!, here) : null;
    const after = closed || i < n - 1 ? normal(here, p[(i + 1) % n]!) : null;
    const a = before ?? after!;
    const b = after ?? before!;
    const k = 1 + a[0] * b[0] + a[1] * b[1];
    out.push([here[0] + ((a[0] + b[0]) / k) * by, here[1] + ((a[1] + b[1]) / k) * by]);
  }
  return out;
}

export interface SweepOptions {
  /** The way round is closed (a cornice round a block); open ends are capped. */
  closed?: boolean;
  /** The outline swept is closed (a coping); open, it sits against what it goes round. */
  ring?: boolean;
}

/**
 * An outline of [out, y] points carried round a plan, square to it, mitred at the corners: plinths,
 * cornices, parapets, balcony fronts. The points run up the outside.
 */
export function sweep(out: Tris, way: readonly P2[], outline: readonly P2[], o: SweepOptions = {}): void {
  const closed = o.closed ?? true;
  const path = closed ? plan(way) : [...way];
  const prof = o.ring ? wound(outline, true) : [...outline];
  const rings = prof.map(([by, y]) => offset(path, by, closed).map(([x, z]) => [x, y, z] as V3));
  const last = o.ring ? prof.length : prof.length - 1;
  for (let j = 0; j < last; j++) {
    const a = rings[j]!;
    const b = rings[(j + 1) % rings.length]!;
    const m = closed ? path.length : path.length - 1;
    for (let i = 0; i < m; i++) {
      const k = (i + 1) % path.length;
      quad(out, a[i]!, a[k]!, b[k]!, b[i]!);
    }
  }
  if (!closed && o.ring) {
    const dir = (a: P2, b: P2): V3 => [b[0] - a[0], 0, b[1] - a[1]];
    cap(
      out,
      rings.map((r) => r[0]!),
      dir(path[1]!, path[0]!),
    );
    cap(
      out,
      rings.map((r) => r[path.length - 1]!),
      dir(path[path.length - 2]!, path[path.length - 1]!),
    );
  }
}

/** How far a round shape may be from what it is meant to be (m): 0, but for what is seen from far off. */
let rough = 0;
/** Round shapes made so far: whether a piece has any to make plainer. */
let rounds = 0;
export const roundsMade = (): number => rounds;

/** Makes something with its round shapes no finer than `by` metres shows: as few sides and rings as that takes. */
export function roughly<T>(by: number, make: () => T): T {
  const before = rough;
  rough = by;
  try {
    return make();
  } finally {
    rough = before;
  }
}

/** A line of points without those that lie within `by` of the way between their neighbours. */
function plainer(line: readonly P2[], by: number): P2[] {
  const [a, b] = [line[0]!, line[line.length - 1]!];
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const l = hypot(dx, dy);
  let [most, at] = [by, 0];
  for (let i = 1; i < line.length - 1; i++) {
    const [x, y] = [line[i]![0] - a[0], line[i]![1] - a[1]];
    const off = l < EPS ? hypot(x, y) : Math.abs(x * dy - y * dx) / l;
    if (off > most) [most, at] = [off, i];
  }
  if (!at) return line.length > 2 ? [a, b] : [...line];
  return [...plainer(line.slice(0, at + 1), by).slice(0, -1), ...plainer(line.slice(at), by)];
}

/** A round shape turned about an upright axis: [radius, y] points going up, `n` sides, flats to the axes. */
export function lathe(out: Tris, outline: readonly P2[], n: number, cx = 0, cz = 0, twist = 0.5): void {
  rounds++;
  if (rough) {
    outline = plainer(outline, rough);
    const r = Math.max(...outline.map((p) => p[0]));
    for (const few of [4, 6, 8, 10, 12, 16])
      if (few < n && r / cos(Math.PI / few) - r <= rough) {
        n = few;
        break;
      }
  }
  const rings = outline.map(([r, y]) =>
    r < EPS ? [[cx, y, cz] as V3] : ngon(n, r, twist).map(([x, z]) => [x + cx, y, z + cz] as V3),
  );
  loft(out, rings);
}

// ---------------------------------------------------------------- plans

/** A rectangle, middle at 0. */
export const rect = (w: number, d: number): P2[] =>
  plan([
    [-w / 2, -d / 2],
    [w / 2, -d / 2],
    [w / 2, d / 2],
    [-w / 2, d / 2],
  ]);

export type Corners = 'all' | 'front' | 'back' | 'left' | 'right' | 'front-left' | 'front-right';
/** Left and right as you stand in the road looking at the front: +x is on the left. */
const PICKED: Record<Corners, readonly string[]> = {
  all: ['fl', 'fr', 'br', 'bl'],
  front: ['fl', 'fr'],
  back: ['br', 'bl'],
  left: ['fl', 'bl'],
  right: ['fr', 'br'],
  'front-left': ['fl'],
  'front-right': ['fr'],
};

/** A rectangle with some corners cut (`steps` 1) or rounded in `steps` flats. The front is −z. */
export function softRect(w: number, d: number, r: number, steps: number, corners: Corners = 'all'): P2[] {
  const k = Math.min(r, w / 2, d / 2);
  if (k <= 0 || steps < 1) return rect(w, d);
  const picked = PICKED[corners];
  const out: P2[] = [];
  const corner = (id: string, x: number, z: number, from: number) => {
    if (!picked.includes(id)) {
      out.push([x, z]);
      return;
    }
    const cx = x - Math.sign(x) * k;
    const cz = z - Math.sign(z) * k;
    for (let i = 0; i <= steps; i++) {
      const [c, s] = cosSin(from + i / steps);
      const p: P2 = [cx + c * k, cz + s * k];
      const q = out[out.length - 1];
      if (!q || hypot(q[0] - p[0], q[1] - p[1]) > 1e-4) out.push(p);
    }
  };
  // Quarter turns: 0 = +x, 1 = +z, 2 = −x, 3 = −z.
  corner('bl', w / 2, d / 2, 0);
  corner('br', -w / 2, d / 2, 1);
  corner('fr', -w / 2, -d / 2, 2);
  corner('fl', w / 2, -d / 2, 3);
  const first = out[0]!;
  const last = out[out.length - 1]!;
  if (hypot(first[0] - last[0], first[1] - last[1]) < 1e-4) out.pop();
  return plan(out);
}

/** The cosine and sine of an angle in quarter turns, exact at whole quarters. */
export function cosSin(quarters: number): [number, number] {
  const q = ((quarters % 4) + 4) % 4;
  if (q === 0) return [1, 0];
  if (q === 1) return [0, 1];
  if (q === 2) return [-1, 0];
  if (q === 3) return [0, -1];
  return [cos((q * Math.PI) / 2), sin((q * Math.PI) / 2)];
}

/** An `n`-sided shape `r` metres from its middle to its flats; `twist` 0.5 sets a flat to the front. */
export function ngon(n: number, r: number, twist = 0.5): P2[] {
  const R = r / cos(Math.PI / n);
  const out: P2[] = [];
  for (let i = 0; i < n; i++) {
    const [c, s] = cosSin(((i + twist) * 4) / n);
    out.push([c * R, s * R]);
  }
  return plan(out);
}

// ---------------------------------------------------------------- moving

export interface Place {
  at: V3;
  /** Eighths of a turn about the upright axis: 0 looks at the road (−z), 2 to −x, 4 back, 6 to +x. */
  turn: number;
  /** Mirrored left to right. */
  flip: boolean;
}

/** Triangles moved to a place: mirrored, then turned, then set down. */
export function moved(tris: Tris, p: Place): Tris {
  const [c, s] = cosSin(p.turn / 2);
  const out: Tris = new Array<number>(tris.length);
  const f = p.flip ? -1 : 1;
  for (let i = 0; i < tris.length; i += 9) {
    for (let k = 0; k < 3; k++) {
      // Mirroring turns a triangle round: its last two corners change places.
      const from = i + (p.flip && k ? 3 - k : k) * 3;
      const x = tris[from]! * f;
      const z = tris[from + 2]!;
      out[i + k * 3] = x * c + z * s + p.at[0];
      out[i + k * 3 + 1] = tris[from + 1]! + p.at[1];
      out[i + k * 3 + 2] = -x * s + z * c + p.at[2];
    }
  }
  return out;
}

/** Every triangle's normal, one per corner: the flat shading the game gives a building. */
export function normals(tris: Tris | Float32Array): Float32Array {
  const out = new Float32Array(tris.length);
  for (let i = 0; i < tris.length; i += 9) {
    const n = normalOf(tris, i);
    for (let k = 0; k < 9; k++) out[i + k] = n[k % 3]!;
  }
  return out;
}

export function normalOf(t: Tris | Float32Array, i: number): V3 {
  const ux = t[i + 3]! - t[i]!;
  const uy = t[i + 4]! - t[i + 1]!;
  const uz = t[i + 5]! - t[i + 2]!;
  const vx = t[i + 6]! - t[i]!;
  const vy = t[i + 7]! - t[i + 1]!;
  const vz = t[i + 8]! - t[i + 2]!;
  const n: V3 = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  const l = hypot(n[0], n[1], n[2]) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
}

export interface OpenEdge {
  a: V3;
  b: V3;
  /** The triangle it belongs to. */
  face: number;
  why: 'one face' | 'faces disagree' | 'many faces';
}

/**
 * The edges where a surface isn't closed and rightly wound: an edge of one face alone, of two faces that
 * run it the same way (one of them is inside out), or of more than two. A closed solid has none.
 */
export function openEdges(tris: Tris): OpenEdge[] {
  const key = (i: number) =>
    `${Math.round(tris[i]! * 1e4)},${Math.round(tris[i + 1]! * 1e4)},${Math.round(tris[i + 2]! * 1e4)}`;
  const edges = new Map<string, { i: number; j: number; fwd: boolean; face: number }[]>();
  for (let t = 0; t < tris.length; t += 9)
    for (let k = 0; k < 3; k++) {
      const i = t + k * 3;
      const j = t + ((k + 1) % 3) * 3;
      const [a, b] = [key(i), key(j)];
      const e = a < b ? `${a}|${b}` : `${b}|${a}`;
      const list = edges.get(e) ?? [];
      list.push({ i, j, fwd: a < b, face: t / 9 });
      edges.set(e, list);
    }
  const out: OpenEdge[] = [];
  const at = (i: number): V3 => [tris[i]!, tris[i + 1]!, tris[i + 2]!];
  for (const list of edges.values()) {
    const fwd = list.filter((e) => e.fwd).length;
    if (fwd * 2 === list.length) continue;
    const e = list[0]!;
    out.push({
      a: at(e.i),
      b: at(e.j),
      face: e.face,
      why: list.length === 1 ? 'one face' : list.length === 2 ? 'faces disagree' : 'many faces',
    });
  }
  return out;
}

/** Six times the volume a closed surface holds as it is wound: negative when it is inside out. */
export function volume6(tris: Tris): number {
  let v = 0;
  for (let i = 0; i < tris.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = tris.slice(i, i + 9) as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    v += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
  }
  return v;
}
