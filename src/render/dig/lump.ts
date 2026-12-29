import { Color } from 'three';
import { Soup, type P } from './soup';

/** A lump of earth on something that is bigger than a person: a loaf somebody has sat on. */
export interface Lump {
  piece: number;
  /** Its middle, and half its size each way (m). */
  at: P;
  half: P;
  /** Turned about the y axis (radians). */
  yaw?: number;
}

const EARTHS = ['#7d5336', '#8d6040', '#9c6d49', '#a9764c'].map((c) => new Color(c));

/** A flat face of four corners that looks the way `n` does, whichever way round they are given. */
export function face(s: Soup, p: readonly [P, P, P, P], n: P, col: Color): void {
  const [a, b, c] = p;
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const;
  const x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const;
  const right = x[0] * n[0] + x[1] * n[1] + x[2] * n[2] >= 0;
  s.patch(right ? p : [p[0], p[3], p[2], p[1]], [n, n, n, n], [col, col, col, col]);
}

/** A bit of its crust: its corners, its middle and the way it looks, in the lump's own metres. */
export interface Plate {
  p: readonly [P, P, P, P];
  at: P;
  n: P;
  col: Color;
}

/** Its whole crust, so many plates round it and so many along it. */
export function platesOf(l: Lump, across: number, along: number): Plate[] {
  const [hx, hy, hz] = l.half;
  const long = hx > 1;
  const point = (i: number, j: number): P => {
    const a = ((i % across) / across) * Math.PI * 2;
    const u = (j / along) * 2 - 1;
    const end = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), long ? 5 : 2.2)));
    const boxy = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.62);
    const x = l.at[0] + u * hx;
    const bump = 1 + 0.07 * Math.sin(a * 3 + x * 2.3) + 0.06 * Math.sin(a * 5 - x * 1.7 + l.piece);
    return [u * hx, boxy(Math.sin(a)) * hy * end * bump, boxy(Math.cos(a)) * hz * end * bump];
  };
  const out: Plate[] = [];
  for (let j = 0; j < along; j++)
    for (let i = 0; i < across; i++) {
      const p = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)] as const;
      const at = [0, 1, 2].map((k) => (p[0][k]! + p[1][k]! + p[2][k]! + p[3][k]!) / 4) as unknown as P;
      const n = unit([at[0] / (hx * hx), at[1] / (hy * hy), at[2] / (hz * hz)]);
      out.push({ p, at, n, col: EARTHS[(i * 7 + j * 5 + l.piece * 3) % EARTHS.length]! });
    }
  return out;
}

/** The lump as it lies there, its middle at 0 and not turned yet. */
export function lumpSoup(l: Lump, coarse: boolean, paint?: Color): Soup {
  const s = new Soup();
  const long = l.half[0] > 1;
  const [across, along] = coarse ? [6, long ? 4 : 3] : [9, long ? 8 : 5];
  for (const o of platesOf(l, across, along)) face(s, o.p, o.n, paint ?? o.col);
  return s;
}
const unit = (a: P): P => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
