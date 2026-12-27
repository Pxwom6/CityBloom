import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Matrix4,
  Mesh,
  type MeshLambertMaterial,
} from 'three';
import { Soup, type P } from './soup';

/**
 * What the ship is made with (docs/plans/the-dig.md): many small things in one mesh, each of which can be put
 * anywhere, turned any way or left out, and a few shapes that a gnome has no use for.
 */

/** From how near a bit is drawn: from all over the map, from near it, and only for somebody down there on foot. */
export const FAR = 1;
export const MID = 2;
export const FOOT = 4;
export const NEAR = MID | FOOT;
export const ALL = FAR | NEAR;

export interface Bit {
  soup: Soup;
  /** From where it is drawn: `FAR`, `MID` and `FOOT` in any mixture. */
  on: number;
}

/** Many things in one mesh: what is left out costs nothing, and what stands still is sent to the graphics chip once. */
export class Bits {
  readonly mesh: Mesh;
  private readonly from: { soup: Soup; start: number; on: number; at: Matrix4 | null }[] = [];
  private readonly index: BufferAttribute;
  private readonly pos: BufferAttribute;
  private readonly nrm: BufferAttribute;
  /** Something has come or gone since the list of corners was made. */
  private stale = true;
  private from1 = MID;

  constructor(bits: readonly Bit[], material: MeshLambertMaterial, name: string) {
    let n = 0;
    for (const { soup, on } of bits) {
      this.from.push({ soup, start: n, on, at: null });
      n += soup.pos.length;
    }
    const geo = new BufferGeometry();
    this.pos = new BufferAttribute(new Float32Array(n), 3).setUsage(DynamicDrawUsage);
    this.nrm = new BufferAttribute(new Float32Array(n), 3).setUsage(DynamicDrawUsage);
    const col = new Float32Array(n);
    for (const { soup, start } of this.from) col.set(soup.col, start);
    geo.setAttribute('position', this.pos);
    geo.setAttribute('normal', this.nrm);
    geo.setAttribute('color', new BufferAttribute(col, 3));
    this.index = new BufferAttribute(new Uint32Array(n / 3), 1).setUsage(DynamicDrawUsage);
    geo.setIndex(this.index);
    geo.setDrawRange(0, 0);
    this.mesh = new Mesh(geo, material);
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
  }

  /** What is of the first of these colours is so far on the way to the second (0 to 1): a lamp, a window, at night. */
  glow(on: number, pairs: readonly (readonly [Color, Color])[]): void {
    const col = this.mesh.geometry.getAttribute('color') as BufferAttribute;
    const c = new Color();
    pairs.forEach(([was, to], k) => {
      let list = this.glows[k];
      if (!list) {
        const [r, g, b] = [was.r, was.g, was.b].map(Math.fround) as [number, number, number];
        list = [];
        for (let i = 0; i < col.count; i++)
          if (col.getX(i) === r && col.getY(i) === g && col.getZ(i) === b) list.push(i);
        this.glows[k] = list;
      }
      c.lerpColors(was, to, on);
      for (const i of list) col.setXYZ(i, c.r, c.g, c.b);
    });
    col.needsUpdate = true;
  }
  private readonly glows: number[][] = [];

  /** From how near it is looked at: one of `FAR`, `MID` and `FOOT`. */
  get level(): number {
    return this.from1;
  }
  set level(to: number) {
    if (to === this.from1) return;
    this.from1 = to;
    this.stale = true;
  }

  /** As many as are drawn. */
  get triangles(): number {
    this.send();
    return this.mesh.geometry.drawRange.count / 3;
  }

  /** Put one of them somewhere, or (null) nowhere. */
  put(k: number, at: Matrix4 | null): void {
    const o = this.from[k]!;
    if (!at || !o.at) this.stale ||= !!at !== !!o.at;
    if (!at) {
      o.at = null;
      return;
    }
    if (o.at?.equals(at)) return;
    o.at = o.at ? o.at.copy(at) : at.clone();
    const { soup, start } = o;
    const m = at.elements;
    const [p, n] = [this.pos.array as Float32Array, this.nrm.array as Float32Array];
    const len = soup.pos.length;
    for (let i = 0; i < len; i += 3) {
      const [x, y, z] = [soup.pos[i]!, soup.pos[i + 1]!, soup.pos[i + 2]!];
      p[start + i] = m[0]! * x + m[4]! * y + m[8]! * z + m[12]!;
      p[start + i + 1] = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!;
      p[start + i + 2] = m[2]! * x + m[6]! * y + m[10]! * z + m[14]!;
      const [u, v, w] = [soup.nrm[i]!, soup.nrm[i + 1]!, soup.nrm[i + 2]!];
      const [a, b, c] = [
        m[0]! * u + m[4]! * v + m[8]! * w,
        m[1]! * u + m[5]! * v + m[9]! * w,
        m[2]! * u + m[6]! * v + m[10]! * w,
      ];
      const l = Math.sqrt(a * a + b * b + c * c) || 1;
      n[start + i] = a / l;
      n[start + i + 1] = b / l;
      n[start + i + 2] = c / l;
    }
    for (const a of [this.pos, this.nrm]) {
      a.addUpdateRange(start, len);
      a.needsUpdate = true;
    }
  }

  /** Before it is drawn: the list of the corners of whatever is there, as near as one is. */
  send(): void {
    if (!this.stale) return;
    this.stale = false;
    const list = this.index.array as Uint32Array;
    let n = 0;
    for (const { soup, start, on, at } of this.from)
      if (at && on & this.from1)
        for (let i = start / 3; i < (start + soup.pos.length) / 3; i++) list[n++] = i;
    this.index.clearUpdateRanges();
    this.index.addUpdateRange(0, n);
    this.index.needsUpdate = true;
    this.mesh.geometry.setDrawRange(0, n);
    this.mesh.visible = n > 0;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
  }
}

// ---------------------------------------------------------------- shapes

const across = (a: P, b: P, c: P): P => {
  const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const]; // prettier-ignore
  const n: P = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
};
const less = (n: P): P => [-n[0], -n[1], -n[2]];

/** A flat face of four corners, in a round to the left as one looks at it; `both`: seen from behind as well. */
export function quad(s: Soup, p: readonly [P, P, P, P], c: Color, both = false): Soup {
  // (Two corners in one place: the way it looks is that of the other three.)
  let n = across(p[0], p[1], p[2]);
  if (Math.hypot(...n) < 0.5) n = across(p[0], p[2], p[3]);
  s.patch(p, [n, n, n, n], [c, c, c, c]);
  if (both) {
    const m = less(n);
    s.patch([p[3], p[2], p[1], p[0]], [m, m, m, m], [c, c, c, c]);
  }
  return s;
}

/** A flat shape of any number of corners, in a round to the left as one looks at it. */
export function plate(s: Soup, p: readonly P[], c: Color, both = false): Soup {
  const n = across(p[0]!, p[1]!, p[2]!);
  for (let k = 1; k + 1 < p.length; k++) {
    s.patch([p[0]!, p[k]!, p[k + 1]!, p[0]!], [n, n, n, n], [c, c, c, c]);
    if (both) {
      const m = less(n);
      s.patch([p[0]!, p[k + 1]!, p[k]!, p[0]!], [m, m, m, m], [c, c, c, c]);
    }
  }
  return s;
}

/** Two ways across, square to a way out. */
function ways(out: P): [P, P] {
  const up: P = Math.abs(out[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u = unit([up[1] * out[2] - up[2] * out[1], up[2] * out[0] - up[0] * out[2], up[0] * out[1] - up[1] * out[0]]); // prettier-ignore
  const v: P = [out[1] * u[2] - out[2] * u[1], out[2] * u[0] - out[0] * u[2], out[0] * u[1] - out[1] * u[0]];
  return [u, v];
}
const unit = (a: P): P => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const along = (at: P, u: P, a: number, v: P, b: number, w: P = [0, 0, 0], c = 0): P => [
  at[0] + u[0] * a + v[0] * b + w[0] * c,
  at[1] + u[1] * a + v[1] * b + w[1] * c,
  at[2] + u[2] * a + v[2] * b + w[2] * c,
];

/** A round flat face that looks the way `out` says; with a rim of its own colour, which stands out a little. */
export function disc(
  s: Soup,
  at: P,
  out: P,
  r: number,
  c: Color,
  n = 8,
  rim?: { r: number; c: Color },
): Soup {
  n = s.coarse ? Math.min(n, 6) : n;
  const [u, v] = ways(out);
  const ring = (q: number, up: number) =>
    Array.from({ length: n }, (_, k) => {
      const a = ((k + 0.5) / n) * Math.PI * 2;
      return along(at, u, Math.cos(a) * q, v, Math.sin(a) * q, out, up);
    });
  plate(s, ring(r, 0), c);
  if (!rim) return s;
  const [inner, outer] = [ring(r, 0.04), ring(rim.r, 0.04)];
  for (let k = 0; k < n; k++) {
    const m = (k + 1) % n;
    quad(s, [inner[k]!, outer[k]!, outer[m]!, inner[m]!], rim.c);
  }
  return s;
}

/** A ring as thick as `thick`: a tyre, a wheel's rim, a swimming ring. `sides` round, `n` along. */
export function ring(
  s: Soup,
  at: P,
  out: P,
  r: number,
  thick: number,
  paint: Color | ((k: number) => Color),
  n = 12,
  sides = 6,
): Soup {
  if (s.coarse) [n, sides] = [Math.min(n, 9), Math.min(sides, 4)];
  const [u, v] = ways(out);
  const spot = (i: number, j: number): [P, P] => {
    const a = (i / n) * Math.PI * 2;
    const b = (j / sides) * Math.PI * 2;
    const way = along([0, 0, 0], u, Math.cos(a), v, Math.sin(a));
    const nrm = along([0, 0, 0], way, Math.cos(b), out, Math.sin(b));
    return [along(at, way, r, nrm, thick), nrm];
  };
  for (let i = 0; i < n; i++) {
    const c = paint instanceof Color ? paint : paint(i);
    for (let j = 0; j < sides; j++) {
      const [a, b, d, e] = [spot(i, j), spot(i + 1, j), spot(i + 1, j + 1), spot(i, j + 1)];
      s.patch([a[0], b[0], d[0], e[0]], [a[1], b[1], d[1], e[1]], [c, c, c, c]);
    }
  }
  return s;
}

/** A bent pipe through these spots, as thick at each as `r` says, whole at every bend; its ends are open. */
export function hose(
  s: Soup,
  at: readonly P[],
  r: number | readonly number[],
  c: Color | ((k: number) => Color),
  sides = 6,
): Soup {
  if (s.coarse) sides = Math.min(sides, 5);
  const way = (k: number): P => {
    const [a, b] = [at[Math.max(0, k - 1)]!, at[Math.min(at.length - 1, k + 1)]!];
    return unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  };
  // (What is across at one end is carried along to the other, so that nothing is wrung.)
  let u = ways(way(0))[0];
  const rings = at.map((p, k) => {
    const w = way(k);
    const d = u[0] * w[0] + u[1] * w[1] + u[2] * w[2];
    u = unit([u[0] - w[0] * d, u[1] - w[1] * d, u[2] - w[2] * d]);
    const v: P = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
    const q = typeof r === 'number' ? r : r[k]!;
    return Array.from({ length: sides }, (_, i): [P, P] => {
      const a = (i / sides) * Math.PI * 2;
      const n = along([0, 0, 0], u, Math.cos(a), v, Math.sin(a));
      return [along(p, n, q, w, 0), n];
    });
  });
  for (let k = 0; k + 1 < at.length; k++) {
    const col = c instanceof Color ? c : c(k);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const q = [rings[k]![i]!, rings[k]![j]!, rings[k + 1]![j]!, rings[k + 1]![i]!] as const;
      s.patch(
        [q[0][0], q[1][0], q[2][0], q[3][0]],
        [q[0][1], q[1][1], q[2][1], q[3][1]],
        [col, col, col, col],
      );
    }
  }
  return s;
}
