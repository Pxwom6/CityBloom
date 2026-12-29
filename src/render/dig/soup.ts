import { Color } from 'three';

/** Round and square things in one heap of triangles, nine numbers a corner's worth: place, way it looks, colour. */

export type P = readonly [number, number, number];
/** A colour, or one by height. */
export type Paint = Color | ((y: number) => Color);

export class Soup {
  /** `most`: so many sides at most to anything round, and nothing on it that shows only from close by. */
  constructor(private readonly most = 99) {}
  get coarse(): boolean {
    return this.most < 99;
  }

  readonly pos: number[] = [];
  readonly nrm: number[] = [];
  readonly col: number[] = [];

  get triangles(): number {
    return this.pos.length / 9;
  }

  private corner(p: P, n: P, c: Color): void {
    this.pos.push(p[0], p[1], p[2]);
    this.nrm.push(n[0], n[1], n[2]);
    this.col.push(c.r, c.g, c.b);
  }

  /** Four corners in a round, each with the way it looks; what has no width is left out. */
  patch(p: readonly [P, P, P, P], n: readonly [P, P, P, P], c: readonly [Color, Color, Color, Color]): this {
    for (const [i, j, k] of [
      [0, 1, 2],
      [0, 2, 3],
    ] as const) {
      const [a, b, d] = [p[i]!, p[j]!, p[k]!];
      if (area(a, b, d) < 1e-7) continue;
      this.corner(a, n[i]!, c[i]!);
      this.corner(b, n[j]!, c[j]!);
      this.corner(d, n[k]!, c[k]!);
    }
    return this;
  }

  /**
   * A profile (radius, height) turned round the y axis at (x, z), from its foot up; `lean` moves it sideways by height.
   * A profile's own slope says which way it looks. `from` and `to`: only that much of the round (radians).
   */
  lathe(
    at: P,
    profile: readonly (readonly [number, number, Color?])[],
    sides: number,
    paint: Paint,
    o: { lean?: (y: number) => readonly [number, number]; squash?: number; from?: number; to?: number } = {},
  ): this {
    const lean = o.lean ?? (() => [0, 0] as const);
    sides = Math.min(sides, this.most);
    const [from, to] = [o.from ?? 0, o.to ?? Math.PI * 2];
    const deep = o.squash ?? 1;
    const point = (r: number, y: number, a: number): P => {
      const [lx, lz] = lean(y);
      return [at[0] + lx + Math.cos(a) * r, at[1] + y, at[2] + lz + Math.sin(a) * r * deep];
    };
    const col = (y: number) => (paint instanceof Color ? paint : paint(y));
    for (let j = 0; j + 1 < profile.length; j++) {
      const [r0, y0, c0] = profile[j]!;
      const [r1, y1] = profile[j + 1]!;
      const l = Math.hypot(r1 - r0, y1 - y0) || 1;
      const [out, up] = [(y1 - y0) / l, (r0 - r1) / l];
      const [ca, cb] = c0 ? [c0, c0] : [col(y0), col(y1)];
      for (let i = 0; i < sides; i++) {
        const [a, b] = [from + ((to - from) * i) / sides, from + ((to - from) * (i + 1)) / sides];
        const [na, nb]: [P, P] = [
          [Math.cos(a) * out, up, Math.sin(a) * out],
          [Math.cos(b) * out, up, Math.sin(b) * out],
        ];
        this.patch(
          [point(r0, y0, a), point(r1, y1, a), point(r1, y1, b), point(r0, y0, b)],
          [na, na, nb, nb],
          [ca, cb, cb, ca],
        );
      }
    }
    return this;
  }

  /** An egg: its middle, its three half-widths, and how much slimmer it is at its foot (`taper`, 0 to 1). */
  egg(at: P, r: P, paint: Paint, across = 8, down = 5, taper = 0): this {
    if (across > this.most) [across, down] = [this.most, Math.min(down, 3)];
    const p = (i: number, j: number): [P, P] => {
      const a = (i / across) * Math.PI * 2;
      const b = (j / down) * Math.PI;
      const [x, y, z] = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
      const f = 1 - taper * Math.max(0, -y);
      const n = [x / r[0], y / r[1], z / r[2]] as const;
      const l = Math.hypot(...n) || 1;
      return [
        [at[0] + x * r[0] * f, at[1] + y * r[1], at[2] + z * r[2] * f],
        [n[0] / l, n[1] / l, n[2] / l],
      ];
    };
    const col = (q: P) => (paint instanceof Color ? paint : paint(q[1]));
    for (let j = 0; j < down; j++)
      for (let i = 0; i < across; i++) {
        const [a, b, c, d] = [p(i, j + 1), p(i, j), p(i + 1, j), p(i + 1, j + 1)];
        this.patch(
          [a[0], b[0], c[0], d[0]],
          [a[1], b[1], c[1], d[1]],
          [col(a[0]), col(b[0]), col(c[0]), col(d[0])],
        );
      }
    return this;
  }

  /** A pipe from p to q, thicker or thinner at its end if asked. */
  pipe(p: P, q: P, r: number, paint: Color, sides = 5, end = r): this {
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as const;
    const l = Math.hypot(...d) || 1;
    // (Of a coarse one a stick has three sides, and only what is thick has ends.)
    const thick = Math.max(r, end) > 0.09;
    const shut = sides <= this.most || thick;
    if (sides > this.most) sides = thick ? this.most : 3;
    const w: P = [d[0] / l, d[1] / l, d[2] / l];
    const other: P = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const u = unit(cross(w, other));
    const v = cross(w, u);
    const ring = (c: P, k: number, rad: number): [P, P] => {
      const a = -(k / sides) * Math.PI * 2;
      const n: P = [0, 1, 2].map((i) => u[i]! * Math.cos(a) + v[i]! * Math.sin(a)) as unknown as P;
      return [[c[0] + n[0] * rad, c[1] + n[1] * rad, c[2] + n[2] * rad], n];
    };
    for (let k = 0; k < sides; k++) {
      const [a, b, c, e] = [ring(p, k, r), ring(q, k, end), ring(q, k + 1, end), ring(p, k + 1, r)];
      this.patch([a[0], b[0], c[0], e[0]], [a[1], b[1], c[1], e[1]], [paint, paint, paint, paint]);
      if (!shut) continue;
      // (Its ends, shut.)
      const back: P = [-w[0], -w[1], -w[2]];
      this.patch([p, a[0], e[0], p], [back, back, back, back], [paint, paint, paint, paint]);
      this.patch([q, c[0], b[0], q], [w, w, w, w], [paint, paint, paint, paint]);
    }
    return this;
  }

  /** A flat mark that looks at −z: an eye, from further off than its corners show. */
  dot(at: P, w: number, h: number, paint: Color): this {
    const [x, y, z] = at;
    const n: P = [0, 0, -1];
    return this.patch(
      [
        [x - w / 2, y - h / 2, z],
        [x - w / 2, y + h / 2, z],
        [x + w / 2, y + h / 2, z],
        [x + w / 2, y - h / 2, z],
      ],
      [n, n, n, n],
      [paint, paint, paint, paint],
    );
  }

  /** A box round a middle, turned about the y axis. */
  box(at: P, size: P, paint: Color, turn = 0, top = paint): this {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const p = (x: number, y: number, z: number): P => {
      const [u, v] = [(x * size[0]) / 2, (z * size[2]) / 2];
      return [at[0] + u * c + v * s, at[1] + (y * size[1]) / 2, at[2] - u * s + v * c];
    };
    const n = (x: number, y: number, z: number): P => [x * c + z * s, y, -x * s + z * c];
    const side = (a: P, b: P, d: P, e: P, m: P, col: Color) =>
      this.patch([a, b, d, e], [m, m, m, m], [col, col, col, col]);
    side(p(-1, 1, -1), p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), n(0, 1, 0), top);
    side(p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1), n(0, -1, 0), paint);
    side(p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), p(1, -1, -1), n(0, 0, -1), paint);
    side(p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), p(-1, -1, 1), n(0, 0, 1), paint);
    side(p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), p(-1, -1, -1), n(-1, 0, 0), paint);
    side(p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), p(1, -1, 1), n(1, 0, 0), paint);
    return this;
  }

  /** Everything of another heap, bigger or smaller. */
  add(other: Soup, scale = 1): this {
    for (const v of other.pos) this.pos.push(v * scale);
    this.nrm.push(...other.nrm);
    this.col.push(...other.col);
    return this;
  }
}

const cross = (a: P, b: P): P => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: P): P => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const area = (a: P, b: P, c: P): number => {
  const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
  return n[0] * n[0] + n[1] * n[1] + n[2] * n[2];
};
