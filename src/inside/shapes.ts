import { cap, cosSin, lathe, quad, tri, type P2, type Tris, type V3 } from '../models/kit/geometry';
import { cos, hypot, sin } from '../models/maths';

/**
 * The shapes furniture is made of, on top of the building kit's own (`src/models/kit/geometry.ts`): seen from two
 * metres and not from two streets, so edges are rounded, balls are round and pipes bend. Triangle soup as there,
 * nine numbers a triangle, wound anticlockwise from outside; `smoothed` gives each corner the normal that makes
 * a bevelled edge look rounded. Pure: a room is made the same in a test, a script and every browser.
 */

export { box, prismX, prismY, prismZ, rect, softRect, ngon, sweep, loft, plan } from '../models/kit/geometry';
export { cap, cosSin, lathe, quad, tri, type P2, type Tris, type V3 };

const hypot3 = (v: V3): number => hypot(v[0], v[1], v[2]);

/** A flat face looking along `n`, its corners given either way round. */
export function facing(out: Tris, ring: readonly V3[], n: V3): void {
  let [x, y, z] = [0, 0, 0];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    x += (a[1] - b[1]) * (a[2] + b[2]);
    y += (a[2] - b[2]) * (a[0] + b[0]);
    z += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const pts = x * n[0] + y * n[1] + z * n[2] < 0 ? [...ring].reverse() : ring;
  for (let i = 1; i + 1 < pts.length; i++) tri(out, pts[0]!, pts[i]!, pts[i + 1]!);
}

/**
 * A box with its edges taken off by `r`: 44 triangles that shade as a rounded one. `foot`: it stands on something,
 * so its lower edges stay square and its underside is left out (24 triangles).
 */
export function soft(
  out: Tris,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  r = 0.03,
  foot = false,
): void {
  const c: V3 = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
  const h: V3 = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2];
  const k = Math.min(r, h[0], h[1], h[2]);
  /** The corner (sx, sy, sz), on the face across `axis`. */
  const p = (sx: number, sy: number, sz: number, axis: 0 | 1 | 2): V3 => {
    const low = foot && sy < 0;
    const e = (a: 0 | 1 | 2, s: number) =>
      c[a] + s * (axis === a || (low && a === 1) ? h[a] : h[a] - (low && axis === 1 ? 0 : k));
    return [e(0, sx), e(1, sy), e(2, sz)];
  };
  const S = [-1, 1] as const;
  for (const s of S) {
    facing(out, [p(s, -1, -1, 0), p(s, 1, -1, 0), p(s, 1, 1, 0), p(s, -1, 1, 0)], [s, 0, 0]);
    facing(out, [p(-1, -1, s, 2), p(1, -1, s, 2), p(1, 1, s, 2), p(-1, 1, s, 2)], [0, 0, s]);
    if (!foot || s > 0)
      facing(out, [p(-1, s, -1, 1), p(1, s, -1, 1), p(1, s, 1, 1), p(-1, s, 1, 1)], [0, s, 0]);
  }
  for (const a of S)
    for (const b of S) {
      facing(out, [p(a, -1, b, 0), p(a, 1, b, 0), p(a, 1, b, 2), p(a, -1, b, 2)], [a, 0, b]);
      if (foot && a < 0) continue;
      facing(out, [p(-1, a, b, 1), p(1, a, b, 1), p(1, a, b, 2), p(-1, a, b, 2)], [0, a, b]);
      facing(out, [p(b, a, -1, 0), p(b, a, 1, 0), p(b, a, 1, 1), p(b, a, -1, 1)], [b, a, 0]);
      for (const d of S) facing(out, [p(b, a, d, 0), p(b, a, d, 1), p(b, a, d, 2)], [b, a, d]);
    }
}

/** A round thing standing up: a tin, a stool, a table top; its rims taken off by `r`. */
export function drum(
  out: Tris,
  x: number,
  z: number,
  y0: number,
  y1: number,
  radius: number,
  n = 12,
  r = 0.02,
  top = radius,
): void {
  const k = Math.min(r, (y1 - y0) / 2, radius / 2, top / 2);
  lathe(
    out,
    k > 0
      ? [
          [0, y0],
          [radius - k, y0],
          [radius, y0 + k],
          [top, y1 - k],
          [top - k, y1],
          [0, y1],
        ]
      : [
          [0, y0],
          [radius, y0],
          [top, y1],
          [0, y1],
        ],
    n,
    x,
    z,
  );
}

/** A ball, `sy` times as tall as it is wide. */
export function ball(out: Tris, x: number, y: number, z: number, r: number, sy = 1, n = 10, rings = 5): void {
  const line: P2[] = [];
  for (let i = 0; i <= rings; i++) {
    const [c, s] = cosSin((i / rings) * 2 - 1);
    line.push([i === 0 || i === rings ? 0 : r * c, y + r * sy * s]);
  }
  lathe(out, line, n, x, z);
}

/** Half a ball, flat side down, at `y`. */
export function dome(out: Tris, x: number, y: number, z: number, r: number, h = r, n = 12, rings = 4): void {
  const line: P2[] = [];
  for (let i = 0; i <= rings; i++) {
    const [c, s] = cosSin(i / rings);
    line.push([i === rings ? 0 : r * c, y + h * s]);
  }
  lathe(out, line, n, x, z);
}

/** A pipe along a line of points, its ends closed. `r` may change along the way. */
export function pipe(out: Tris, way: readonly V3[], r: number | readonly number[], n = 6): void {
  const rad = (i: number) => (typeof r === 'number' ? r : r[Math.min(i, r.length - 1)]!);
  const dir = (i: number): V3 => {
    const a = way[Math.max(0, i - 1)]!;
    const b = way[Math.min(way.length - 1, i + 1)]!;
    const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l = hypot3(d) || 1;
    return [d[0] / l, d[1] / l, d[2] / l];
  };
  const cross = (a: V3, b: V3): V3 => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const d0 = dir(0);
  // (Any way square to the first stretch will do to begin with; after that it is carried along.)
  let u = cross(d0, Math.abs(d0[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0]);
  const rings: V3[][] = [];
  for (let i = 0; i < way.length; i++) {
    const d = dir(i);
    const k = u[0] * d[0] + u[1] * d[1] + u[2] * d[2];
    u = [u[0] - k * d[0], u[1] - k * d[1], u[2] - k * d[2]];
    const l = hypot3(u) || 1;
    u = [u[0] / l, u[1] / l, u[2] / l];
    const v = cross(d, u);
    const ring: V3[] = [];
    for (let j = 0; j < n; j++) {
      const [c, s] = cosSin((j * 4) / n);
      const q = rad(i);
      ring.push([
        way[i]![0] + (u[0] * c + v[0] * s) * q,
        way[i]![1] + (u[1] * c + v[1] * s) * q,
        way[i]![2] + (u[2] * c + v[2] * s) * q,
      ]);
    }
    rings.push(ring);
  }
  for (let i = 0; i + 1 < rings.length; i++)
    for (let j = 0; j < n; j++) {
      const [a, b] = [rings[i]!, rings[i + 1]!];
      const k = (j + 1) % n;
      quad(out, a[j]!, a[k]!, b[k]!, b[j]!);
    }
  const back = dir(0);
  cap(out, rings[0]!, [-back[0], -back[1], -back[2]]);
  cap(out, rings[rings.length - 1]!, dir(way.length - 1));
}

/** Points along a bend from `a` to `b`, pulled towards `by`. */
export function bend(a: V3, by: V3, b: V3, n = 5): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const [p, q, r] = [(1 - t) * (1 - t), 2 * t * (1 - t), t * t];
    out.push([
      a[0] * p + by[0] * q + b[0] * r,
      a[1] * p + by[1] * q + b[1] * r,
      a[2] * p + by[2] * q + b[2] * r,
    ]);
  }
  return out;
}

/** A hoop lying flat: `R` to the middle of its rim, which is `r` thick. */
export function hoop(out: Tris, x: number, y: number, z: number, R: number, r: number, n = 14, m = 6): void {
  const at = (i: number, j: number): V3 => {
    const [c, s] = cosSin((i * 4) / n);
    const [cj, sj] = cosSin((j * 4) / m);
    return [x + c * (R + r * cj), y + r * sj, z + s * (R + r * cj)];
  };
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) quad(out, at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j));
}

/** An outline in [x, y] cut out of a board `thick` deep, its face at z0 towards −z, its rims taken off by `r`. */
export function board(out: Tris, p: readonly P2[], z0: number, thick: number, r = 0): void {
  let area = 0;
  for (let i = 0; i < p.length; i++) {
    const q = p[(i + 1) % p.length]!;
    area += p[i]![0] * q[1] - q[0] * p[i]![1];
  }
  const ring = area > 0 ? [...p] : [...p].reverse();
  const n = ring.length;
  const inset = (by: number): P2[] =>
    ring.map((q, i) => {
      const a = ring[(i + n - 1) % n]!;
      const b = ring[(i + 1) % n]!;
      const na = unit([-(q[1] - a[1]), q[0] - a[0]]);
      const nb = unit([-(b[1] - q[1]), b[0] - q[0]]);
      const k = Math.max(0.35, 1 + na[0] * nb[0] + na[1] * nb[1]);
      return [q[0] + ((na[0] + nb[0]) / k) * by, q[1] + ((na[1] + nb[1]) / k) * by];
    });
  const at = (l: readonly P2[], z: number) => l.map(([x, y]) => [x, y, z] as V3);
  const small = r > 0 ? inset(r) : ring;
  const rows =
    r > 0 ? [at(small, z0), at(ring, z0 + r), at(ring, z0 + thick)] : [at(ring, z0), at(ring, z0 + thick)];
  cap(out, rows[0]!, [0, 0, -1]);
  cap(out, rows[rows.length - 1]!, [0, 0, 1]);
  for (let k = 0; k + 1 < rows.length; k++)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(out, rows[k]![i]!, rows[k]![j]!, rows[k + 1]![j]!, rows[k + 1]![i]!);
    }
}

const unit = ([x, y]: P2): P2 => {
  const l = Math.sqrt(x * x + y * y) || 1;
  return [x / l, y / l];
};

/** A star (or, with 2 turns of the same radius, any even wheel of points) as an outline. */
export function star(points: number, R: number, r: number, x = 0, y = 0, turn = 0): P2[] {
  return Array.from({ length: points * 2 }, (_, i) => {
    const [c, s] = cosSin(1 + turn + (i * 2) / points);
    const k = i % 2 ? r : R;
    return [x + c * k, y + s * k] as P2;
  });
}

/** A round outline of `n` sides. */
export const round = (n: number, r: number, x = 0, y = 0, sy = 1): P2[] =>
  Array.from({ length: n }, (_, i) => {
    const [c, s] = cosSin((i * 4) / n);
    return [x + c * r, y + s * r * sy] as P2;
  });

/** A heart as an outline, `s` across, its point at the bottom. */
export function heart(s: number, x = 0, y = 0): P2[] {
  const k = s / 2;
  const pts: P2[] = [
    [0, -0.95],
    [0.55, -0.42],
    [0.92, 0.05],
    [1, 0.42],
    [0.84, 0.72],
    [0.55, 0.84],
    [0.22, 0.74],
    [0, 0.46],
  ];
  const left = pts.slice(1, -1).map(([a, b]) => [-a, b] as P2);
  return [...pts, ...left.reverse()].map(([a, b]) => [x + a * k, y + b * k] as P2);
}

/**
 * A normal for every corner. Faces that meet at less than `crease` (its cosine) share theirs, the larger face
 * counting for more: a flat side stays flat to its edge and the bevel rounds between two of them.
 */
export function smoothed(t: Tris, crease = 0.62): Float32Array {
  const n = t.length / 9;
  const face = new Float32Array(n * 3);
  const area = new Float32Array(n);
  const out = new Float32Array(t.length);
  const at = new Map<string, number[]>();
  const keys: string[] = new Array<string>(n * 3);
  for (let i = 0; i < n; i++) {
    const k = i * 9;
    const [ux, uy, uz] = [t[k + 3]! - t[k]!, t[k + 4]! - t[k + 1]!, t[k + 5]! - t[k + 2]!];
    const [vx, vy, vz] = [t[k + 6]! - t[k]!, t[k + 7]! - t[k + 1]!, t[k + 8]! - t[k + 2]!];
    const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const l = Math.sqrt(x * x + y * y + z * z) || 1;
    face.set([x / l, y / l, z / l], i * 3);
    area[i] = l;
    if (crease >= 1) continue;
    for (let c = 0; c < 3; c++) {
      const q = k + c * 3;
      const key = `${Math.round(t[q]! * 2000)},${Math.round(t[q + 1]! * 2000)},${Math.round(t[q + 2]! * 2000)}`;
      keys[i * 3 + c] = key;
      const list = at.get(key);
      if (list) list.push(i);
      else at.set(key, [i]);
    }
  }
  for (let i = 0; i < n; i++) {
    const [fx, fy, fz] = [face[i * 3]!, face[i * 3 + 1]!, face[i * 3 + 2]!];
    for (let c = 0; c < 3; c++) {
      let [x, y, z] = [fx, fy, fz];
      if (crease < 1) {
        [x, y, z] = [0, 0, 0];
        for (const j of at.get(keys[i * 3 + c]!)!) {
          const [gx, gy, gz] = [face[j * 3]!, face[j * 3 + 1]!, face[j * 3 + 2]!];
          if (gx * fx + gy * fy + gz * fz < crease) continue;
          const w = area[j]!;
          x += gx * w;
          y += gy * w;
          z += gz * w;
        }
        const l = Math.sqrt(x * x + y * y + z * z) || 1;
        [x, y, z] = [x / l, y / l, z / l];
      }
      out.set([x, y, z], i * 9 + c * 3);
    }
  }
  return out;
}

/** A point, written so that a row of them stays on one line. */
export const v = (x: number, y: number, z: number): V3 => [x, y, z];
export const p = (x: number, y: number): P2 => [x, y];

export const rad = (deg: number): number => (deg * Math.PI) / 180;
export { cos, sin };
