import type { Colour } from '../../kit/colours';
import { quad, type P2, type Tris, type V3 } from '../../kit/geometry';
import { rod, solid } from '../../kit/parkToys';
import { Crayon } from '../crayon';

/**
 * The haunted house's walls, floors and doorways (docs/plans/theme-park.md, "The haunted house"), in its own metres: x and z
 * along the floor, y up. They are only ever seen from inside.
 */

/** A flat piece of something that is seen from where `n` points. */
export function face(t: Tris, a: V3, b: V3, c: V3, d: V3, n: V3): void {
  const [u, v] = [
    [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
  ] as [V3, V3];
  const to =
    (u[1] * v[2] - u[2] * v[1]) * n[0] +
    (u[2] * v[0] - u[0] * v[2]) * n[1] +
    (u[0] * v[1] - u[1] * v[0]) * n[2];
  if (to > 0) quad(t, a, b, c, d);
  else quad(t, d, c, b, a);
}

/** How a wall is papered: up to the rail, and stripes above it. */
export interface Paper {
  low: Colour;
  stripes: readonly [Colour, Colour];
  trim: Colour;
  /** How wide a stripe is (m), how high the rail, and tiles instead of stripes above it up to so high. */
  wide?: number;
  rail?: number;
  tiles?: number;
}
/** A way through it: from there to there along it, so high. */
export type Hole = readonly [from: number, to: number, high: number];

/**
 * From one place on the floor to another; it is seen from the side that is on the left of whoever walks from the one to the
 * other (`side` −1: on their right).
 */
export function wall(
  c: Crayon,
  a: P2,
  b: P2,
  high: number,
  p: Paper,
  o: { side?: 1 | -1; hole?: Hole } = {},
): void {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [dx, dz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  const { side = 1, hole } = o;
  const n: V3 = [dz * side, 0, -dx * side];
  const at = (u: number, y: number, out: number): V3 => [
    a[0] + dx * u + n[0] * out,
    y,
    a[1] + dz * u + n[2] * out,
  ];
  /** From there to there and so high, with the hole left out. */
  const sheet = (t: Tris, u0: number, u1: number, y0: number, y1: number, out = 0) => {
    const piece = (p0: number, p1: number, q0: number, q1: number) => {
      if (p1 - p0 > 1e-3 && q1 - q0 > 1e-3)
        face(t, at(p0, q0, out), at(p1, q0, out), at(p1, q1, out), at(p0, q1, out), n);
    };
    if (!hole || u1 <= hole[0] || u0 >= hole[1] || y0 >= hole[2]) return piece(u0, u1, y0, y1);
    piece(u0, Math.max(u0, hole[0]), y0, y1);
    piece(Math.min(u1, hole[1]), u1, y0, y1);
    piece(Math.max(u0, hole[0]), Math.min(u1, hole[1]), Math.max(y0, hole[2]), y1);
  };
  const { wide = 0.55, rail = 0.95, tiles = 0 } = p;
  c.part(p.low, (t) => sheet(t, 0, long, 0.16, rail));
  const count = Math.max(1, Math.round(long / wide));
  const step = long / count;
  if (tiles) {
    const rows = Math.round((tiles - rail) / step);
    for (const k of [0, 1])
      c.part(p.stripes[k as 0 | 1], (t) => {
        for (let j = 0; j < rows; j++)
          for (let i = (j + k) % 2; i < count; i += 2)
            sheet(t, i * step, (i + 1) * step, rail + j * step, rail + (j + 1) * step);
      });
    c.part(p.low, (t) => sheet(t, 0, long, rail + rows * step, high));
  } else
    for (const k of [0, 1])
      c.part(p.stripes[k as 0 | 1], (t) => {
        for (let i = k; i < count; i += 2) sheet(t, i * step, (i + 1) * step, rail, high);
      });
  c.part(p.trim, (t) => {
    // Skirting, a rail to hold on to, and a moulding under the ceiling.
    for (const [y0, y1, out] of [
      [0, 0.16, 0.04],
      [rail - 0.05, rail + 0.06, 0.05],
      [high - 0.2, high, 0.09],
    ] as const) {
      sheet(t, 0, long, y0, y1, out);
      const lip = (u0: number, u1: number) => {
        face(t, at(u0, y1, 0), at(u1, y1, 0), at(u1, y1, out), at(u0, y1, out), [0, 1, 0]);
        face(t, at(u0, y0, 0), at(u1, y0, 0), at(u1, y0, out), at(u0, y0, out), [0, -1, 0]);
      };
      if (!hole || y0 >= hole[2]) lip(0, long);
      else {
        lip(0, hole[0]);
        lip(hole[1], long);
      }
    }
  });
}

/** A doorway's frame, a little askew, round a hole through a wall that is so thick; seen from both sides. */
export function doorway(
  c: Crayon,
  mid: P2,
  /** Along the wall: 'x' or 'z'. */
  along: 'x' | 'z',
  wide: number,
  high: number,
  thick: number,
  colour: Colour,
  inner: Colour,
): void {
  const at = (u: number, y: number, d: number): V3 =>
    along === 'x' ? [mid[0] + u, y, mid[1] + d] : [mid[0] + d, y, mid[1] + u];
  const way: V3 = along === 'x' ? [0, 0, 1] : [1, 0, 0];
  const h = wide / 2;
  const ring = (out: number, lean: number): P2[] => [
    [-h - out - lean, 0],
    [-h - out + lean, high * 0.6],
    [-h * 0.72 - out * 0.7, high * 0.92 + out],
    [0, high + out * 1.3],
    [h * 0.72 + out * 0.7, high * 0.95 + out],
    [h + out + lean, high * 0.62],
    [h + out - lean, 0],
  ];
  const [a, b] = [ring(0.24, 0.05), ring(-0.03, 0.03)];
  c.part(colour, (t) => {
    for (let i = 0; i + 1 < a.length; i++) {
      const q = [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!];
      const ends = [-1, 1].map((s) => q.map(([u, y]) => at(u, y, s * (thick / 2 + 0.07))));
      solid(t, ends as [V3[], V3[]], [-way[0], 0, -way[2]], way);
    }
  });
  // What is over the arch and under the square of the hole.
  c.part(inner, (t) => {
    for (const s of [-1, 1])
      for (let i = 1; i + 2 < b.length; i++) {
        const [p, q] = [b[i]!, b[i + 1]!];
        const d = s * (thick / 2 + 0.01);
        const top = high + 0.35;
        face(t, at(p[0], p[1], d), at(q[0], q[1], d), at(q[0], top, d), at(p[0], top, d), [
          way[0] * s,
          0,
          way[2] * s,
        ]);
      }
  });
}

/** A floor in squares, or boards along it (`long`). */
export function floor(
  c: Crayon,
  [x0, x1, z0, z1]: readonly [number, number, number, number],
  colours: readonly [Colour, Colour],
  size: number,
  long: number = size,
): void {
  for (const k of [0, 1])
    c.part(colours[k as 0 | 1], (t) => {
      const [nx, nz] = [Math.round((x1 - x0) / size), Math.round((z1 - z0) / long)];
      const [sx, sz] = [(x1 - x0) / nx, (z1 - z0) / nz];
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++) {
          if ((i + j) % 2 !== k) continue;
          const [x, z] = [x0 + i * sx, z0 + j * sz];
          face(t, [x, 0, z], [x + sx, 0, z], [x + sx, 0, z + sz], [x, 0, z + sz], [0, 1, 0]);
        }
    });
}
export function ceiling(
  c: Crayon,
  [x0, x1, z0, z1]: readonly [number, number, number, number],
  y: number,
  colour: Colour,
): void {
  c.part(colour, (t) => {
    face(t, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, -1, 0]);
  });
}

/** A strip of carpet along a line, with a border. */
export function carpet(c: Crayon, way: readonly P2[], wide: number, colour: Colour, edge: Colour): void {
  const strip = (t: Tris, a: number, b: number, y: number) => {
    const at = (i: number, off: number): V3 => {
      const [p, q] = [way[Math.max(0, i - 1)]!, way[Math.min(way.length - 1, i + 1)]!];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [way[i]![0] - ((q[1] - p[1]) / l) * off, y, way[i]![1] + ((q[0] - p[0]) / l) * off];
    };
    for (let i = 0; i + 1 < way.length; i++)
      face(t, at(i, a), at(i, b), at(i + 1, b), at(i + 1, a), [0, 1, 0]);
  };
  c.part(edge, (t) => strip(t, -wide / 2, wide / 2, 0.012));
  c.part(colour, (t) => strip(t, -wide / 2 + 0.14, wide / 2 - 0.14, 0.024));
}

/** A line of rods from one place to the next. */
export function line(t: Tris, at: readonly V3[], r: number, n = 6): void {
  for (let i = 0; i + 1 < at.length; i++) rod(t, at[i]!, at[i + 1]!, r, n);
}
