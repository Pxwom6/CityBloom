import { Color } from 'three';
import { OWN_GLOW, type ModelData } from '../assets/builder';

/**
 * What buildings are dressed up with, made in code from a handful of flat faces each: hundreds of them hang in one
 * street, so a bulb is three faces and a pennant is one. They are gathered per building (`Trim`) into a model like any
 * other, which is drawn in the same mesh as the building it hangs on.
 */

const C = (hex: string) => new Color(hex);
export const INK = {
  wire: C('#2f4a3a'),
  cord: C('#f1e8d6'),
  fir: C('#2f7a48'),
  firLight: C('#43965a'),
  leaf: C('#4fa04a'),
  red: C('#e0483e'),
  berry: C('#d3322f'),
  gold: C('#f7c53b'),
  snow: C('#ffffff'),
  coal: C('#2d2a33'),
  carrot: C('#f08a2c'),
  bark: C('#8a5f3c'),
  box: C('#a9683c'),
  pumpkin: C('#f08326'),
  pumpkinDark: C('#db6c17'),
  stalk: C('#5f7d34'),
  paper: C('#fdfbf4'),
  cheek: C('#ff9db0'),
  bat: C('#5b4486'),
  web: C('#f4f2fb'),
  hay: C('#eac765'),
  hayDark: C('#d3aa48'),
  water: C('#5cc7ea'),
  pole: C('#f6f1e4'),
  duck: C('#ffd93b'),
} as const;

/** The faces of whatever one building, or one version of it, is dressed up with. */
export class Trim {
  private pos: number[] = [];
  private nrm: number[] = [];
  private col: number[] = [];
  private emi: number[] = [];
  private shade: number[] = [];
  /** The next faces cast a shadow: only what stands on the ground does. */
  casting = false;
  /** Each thing put up, and its faces: what the tests ask whether it floats (tests/dress.test.ts). */
  readonly things: { what: string; from: number; to: number }[] = [];
  private inside = 0;

  /** One thing: whatever is made within belongs to it. */
  thing(what: string, make: () => void): void {
    const from = this.triangles;
    this.inside++;
    make();
    this.inside--;
    if (!this.inside) this.things.push({ what, from, to: this.triangles });
  }

  get triangles(): number {
    return this.shade.length;
  }

  /** A face, its corners counter-clockwise from the side it is seen from. */
  tri(
    a: readonly number[],
    b: readonly number[],
    c: readonly number[],
    col: Color,
    glow = 0,
    /** Lit as if it looked this way (a unit vector), where that isn't the way it lies. */
    looks?: readonly number[],
  ): void {
    const [ux, uy, uz] = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
    const [vx, vy, vz] = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (l < 1e-9) return;
    this.pos.push(a[0]!, a[1]!, a[2]!, b[0]!, b[1]!, b[2]!, c[0]!, c[1]!, c[2]!);
    const n = looks
      ? looks.map((v) => Math.round(v * 127))
      : [nx, ny, nz].map((v) => Math.round((v / l) * 127));
    const k = [col.r, col.g, col.b].map((v) => Math.round(Math.min(1, Math.max(0, v)) * 65535));
    for (let i = 0; i < 3; i++) {
      this.nrm.push(n[0]!, n[1]!, n[2]!);
      this.col.push(k[0]!, k[1]!, k[2]!);
      this.emi.push(glow > 0 ? OWN_GLOW + glow : 0);
    }
    this.shade.push(this.casting ? 1 : 0);
  }

  quad(
    a: readonly number[],
    b: readonly number[],
    c: readonly number[],
    d: readonly number[],
    col: Color,
    glow?: number,
  ): void {
    this.tri(a, b, c, col, glow);
    this.tri(a, c, d, col, glow);
  }

  build(): ModelData {
    const packed = { nrm: Int8Array.from(this.nrm), col: Uint16Array.from(this.col) };
    let top = 0;
    for (let i = 1; i < this.pos.length; i += 3) top = Math.max(top, this.pos[i]!);
    return {
      pos: Float32Array.from(this.pos),
      packed,
      get nrm() {
        return Float32Array.from(packed.nrm, (v) => v / 127);
      },
      get col() {
        return Float32Array.from(packed.col, (v) => v / 65535);
      },
      emi: Float32Array.from(this.emi),
      height: top,
      shade: Uint8Array.from(this.shade),
    };
  }
}

/**
 * Where a thing hangs or stands: a point, and the level way out from the wall it hangs on (or the way it looks).
 * Its own space is across (to the right of whoever looks at it), up and out.
 */
export interface Place {
  x: number;
  y: number;
  z: number;
  nx: number;
  nz: number;
  /** Everything is this much larger. */
  k?: number;
}
type P3 = readonly [across: number, up: number, out: number];
export const put = (f: Place, [u, v, o]: P3): [number, number, number] => {
  const k = f.k ?? 1;
  return [f.x + k * (u * f.nz + o * f.nx), f.y + k * v, f.z + k * (-u * f.nx + o * f.nz)];
};
/** Turned about the upright by an angle given as its cosine and sine. */
export const turned = (f: Place, c: number, s: number): Place => ({
  ...f,
  nx: f.nx * c + f.nz * s,
  nz: -f.nx * s + f.nz * c,
});

const face = (t: Trim, f: Place, a: P3, b: P3, c: P3, col: Color, glow?: number) =>
  t.tri(put(f, a), put(f, b), put(f, c), col, glow);
const card = (t: Trim, f: Place, a: P3, b: P3, c: P3, d: P3, col: Color, glow?: number) => {
  face(t, f, a, b, c, col, glow);
  face(t, f, a, c, d, col, glow);
};

/** Points round a circle, `n` of them from the right, counter-clockwise from the front (or from above). */
const ROUND = new Map<number, (readonly [number, number])[]>();
function round(n: number): (readonly [number, number])[] {
  let list = ROUND.get(n);
  if (!list) {
    list = Array.from({ length: n }, (_, i) => {
      const a = (2 * Math.PI * (i + 0.5)) / n;
      return [Math.cos(a), Math.sin(a)] as const;
    });
    ROUND.set(n, list);
  }
  return list;
}

/** How far down a bulb of size 1 hangs from what it is given, and how far it comes out. */
export const GEM_LONG = 2.05;
/**
 * A bulb, a flower or a berry, hung by its head: two faces that make a diamond, its foot further out than its head, so that it shows
 * from the street and from above. They are lit as if they looked left and right, which gives it a round look, and
 * never as if they looked up: snow would lie on every bulb.
 */
export function gem(t: Trim, f: Place, s: number, col: Color, glow?: number): void {
  t.thing('bulb', () => {
    const [top, left, right, foot] = [
      put(f, [0, 0, 0]),
      put(f, [-0.8 * s, -0.95 * s, 0.55 * s]),
      put(f, [0.8 * s, -0.95 * s, 0.55 * s]),
      put(f, [0, -GEM_LONG * s, 1.05 * s]),
    ];
    const way = (m: number) => [0.55 * m * f.nz + 0.65 * f.nx, 0.52, -0.55 * m * f.nx + 0.65 * f.nz];
    t.tri(top, left, foot, col, glow, way(-1));
    t.tri(top, foot, right, col, glow, way(1));
  });
}

/** The same with its middle at the place given. */
export const bloom = (t: Trim, f: Place, s: number, col: Color, glow?: number): void =>
  gem(t, { ...f, y: f.y + 0.95 * s * (f.k ?? 1) }, s, col, glow);

/** A bulb that stands up on a ridge, to be seen from both sides of it. */
export function peak(t: Trim, x: number, y: number, z: number, s: number, col: Color, glow?: number): void {
  t.thing('bulb', () => {
    const foot = [0, 1, 2].map((i) => [x + s * TRIANGLE[i]![0], y, z + s * TRIANGLE[i]![1]] as const);
    for (let i = 0; i < 3; i++) {
      const [c, d] = [TRIANGLE[i]!, TRIANGLE[(i + 1) % 3]!];
      const l = Math.hypot(c[0] + d[0], c[1] + d[1]);
      const way = [(0.85 * (c[0] + d[0])) / l, 0.52, (0.85 * (c[1] + d[1])) / l];
      t.tri(foot[(i + 1) % 3]!, foot[i]!, [x, y + 2 * s, z], col, glow, way);
    }
  });
}
const TRIANGLE = [
  [0, -0.95],
  [0.82, 0.48],
  [-0.82, 0.48],
] as const;

/** A thing on the ground, turned out of rings: (radius, height) from its foot up; a ring of no radius is a tip. */
function turnery(
  t: Trim,
  f: Place,
  n: number,
  rings: readonly (readonly [r: number, y: number])[],
  col: (ring: number, i: number) => Color,
  glow?: number,
): void {
  const ring = round(n);
  for (let k = 0; k + 1 < rings.length; k++) {
    const [[r0, y0], [r1, y1]] = [rings[k]!, rings[k + 1]!];
    for (let i = 0; i < n; i++) {
      const [c, s] = ring[i]!;
      const [d, e] = ring[(i + 1) % n]!;
      // (Counter-clockwise from above, across to the right and out towards us, is the other way round.)
      const a: P3 = [r0 * d, y0, -r0 * e];
      const b: P3 = [r0 * c, y0, -r0 * s];
      const g: P3 = [r1 * c, y1, -r1 * s];
      const h: P3 = [r1 * d, y1, -r1 * e];
      const paint = col(k, i);
      if (r0 > 0) face(t, f, b, a, r1 > 0 ? h : [0, y1, 0], paint, glow);
      if (r1 > 0) face(t, f, b, h, g, paint, glow);
    }
  }
}

/** A cord along the wall from one point to the next, as a flat strip. */
export function cord(
  t: Trim,
  a: readonly number[],
  b: readonly number[],
  nx: number,
  nz: number,
  col: Color,
  w = 0.05,
): void {
  t.thing('cord', () => {
    // (Seen from the front its right end may be either.)
    const right = (b[0]! - a[0]!) * nz - (b[2]! - a[2]!) * nx >= 0;
    const [l, r] = right ? [a, b] : [b, a];
    const low = (p: readonly number[]) => [p[0]!, p[1]! - w, p[2]!];
    t.quad(low(l), low(r), r, l, col);
  });
}

/** A cord along a ridge, seen from above. */
export function ridgeCord(t: Trim, a: readonly number[], b: readonly number[], col: Color, w = 0.04): void {
  t.thing('ridge cord', () => {
    const [dx, dz] = [b[0]! - a[0]!, b[2]! - a[2]!];
    const l = Math.sqrt(dx * dx + dz * dz) || 1;
    const [px, pz] = [(-dz / l) * w, (dx / l) * w];
    t.quad(
      [a[0]! - px, a[1]!, a[2]! - pz],
      [a[0]! + px, a[1]!, a[2]! + pz],
      [b[0]! + px, b[1]!, b[2]! + pz],
      [b[0]! - px, b[1]!, b[2]! - pz],
      col,
    );
  });
}

export function wreath(t: Trim, f: Place, r: number): void {
  t.thing('wreath', () => {
    const n = 6;
    const ring = round(n);
    for (let i = 0; i < n; i++) {
      const [[c, s], [d, e]] = [ring[i]!, ring[(i + 1) % n]!];
      const col = i % 2 ? INK.fir : INK.firLight;
      const inner = 0.5 * r;
      // Two faces out to a rounded middle would be twice as many: a slope from its outer edge in reads as well.
      card(
        t,
        f,
        [inner * c, inner * s, 0.1],
        [r * c, r * s, 0.02],
        [r * d, r * e, 0.02],
        [inner * d, inner * e, 0.1],
        col,
      );
    }
    for (const [u, v] of [
      [-0.55, 0.5],
      [0.62, 0.36],
      [-0.7, -0.3],
    ] as const)
      bloom(t, { ...f, ...at(f, [u * r, v * r, 0.06]) }, 0.17 * r, INK.gold, 0.5);
    bow(t, { ...f, ...at(f, [0, -0.78 * r, 0.1]) }, 0.42 * r, INK.berry);
  });
}
const at = (f: Place, p: P3) => {
  const [x, y, z] = put(f, p);
  return { x, y, z };
};
function bow(t: Trim, f: Place, s: number, col: Color): void {
  for (const m of [-1, 1] as const) {
    const [a, b, c]: P3[] = [
      [0, 0, 0.03],
      [m * s, 0.55 * s, 0.05],
      [m * s, -0.45 * s, 0.05],
    ];
    if (m > 0) face(t, f, a!, c!, b!, col);
    else face(t, f, a!, b!, c!, col);
  }
}

export function snowman(t: Trim, f: Place): void {
  t.thing('snowman', () => {
    t.casting = true;
    const snow = () => INK.snow;
    turnery(
      t,
      f,
      6,
      [
        [0.42, 0],
        [0.62, 0.36],
        [0.36, 0.86],
      ],
      snow,
    );
    turnery(
      t,
      f,
      6,
      [
        [0.24, 0.8],
        [0.4, 1.08],
        [0.24, 1.42],
      ],
      snow,
    );
    t.casting = false;
    // A scarf, a hat, two eyes and a carrot.
    turnery(
      t,
      f,
      6,
      [
        [0.42, 0.8],
        [0.36, 0.98],
      ],
      () => INK.berry,
    );
    turnery(
      t,
      f,
      6,
      [
        [0.44, 1.38],
        [0.27, 1.42],
        [0.25, 1.74],
        [0, 1.76],
      ],
      () => INK.coal,
    );
    const out = 0.37;
    for (const u of [-0.13, 0.13])
      card(
        t,
        f,
        [u - 0.045, 1.18, out],
        [u + 0.045, 1.18, out],
        [u + 0.04, 1.28, out - 0.03],
        [u - 0.04, 1.28, out - 0.03],
        INK.coal,
      );
    face(t, f, [-0.07, 1.14, out - 0.02], [0, 1.09, out + 0.36], [0, 1.2, out - 0.02], INK.carrot);
    face(t, f, [0.07, 1.14, out - 0.02], [0, 1.2, out - 0.02], [0, 1.09, out + 0.36], INK.carrot);
  });
}

/** A small fir with lights on it, in a tub or out of the lawn. */
export function firTree(t: Trim, f: Place, h: number, lights: readonly Color[], glow: number): void {
  t.thing('fir tree', () => {
    const n = 6;
    t.casting = true;
    turnery(
      t,
      f,
      4,
      [
        [0.16 * h, 0],
        [0.18 * h, 0.13 * h],
      ],
      () => INK.berry,
    );
    turnery(
      t,
      f,
      n,
      [
        [0.33 * h, 0.13 * h],
        [0, 0.62 * h],
      ],
      (_, i) => (i % 2 ? INK.fir : INK.firLight),
    );
    turnery(
      t,
      f,
      n,
      [
        [0.25 * h, 0.44 * h],
        [0, 0.98 * h],
      ],
      (_, i) => (i % 2 ? INK.firLight : INK.fir),
    );
    t.casting = false;
    const ring = round(8);
    // Up round it, as one winds a string.
    for (let i = 0; i < 6; i++) {
      const [c, s] = ring[(i * 3) % 8]!;
      const low = i < 4;
      const y = low ? 0.17 + i * 0.065 : 0.52 + (i - 4) * 0.18;
      const r = (low ? 0.33 * (1 - (y - 0.13) / 0.49) : 0.25 * (1 - (y - 0.44) / 0.54)) * h * 0.92;
      // (Facing away from the trunk.)
      const [nx, nz] = [c * f.nz - s * f.nx, -c * f.nx - s * f.nz];
      bloom(
        t,
        { ...f, ...at(f, [r * c, y * h, -r * s]), nx, nz },
        0.05 * h + 0.05,
        lights[i % lights.length]!,
        glow,
      );
    }
    star(t, { ...f, ...at(f, [0, 1.0 * h, 0]) }, 0.09 * h + 0.03, INK.gold, glow);
  });
}

/** A star, to be seen from the street. */
export function star(t: Trim, f: Place, s: number, col: Color, glow?: number): void {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const a = Math.PI / 2 + (2 * Math.PI * i) / n;
    const p = (r: number, b: number): P3 => [r * s * Math.cos(b), r * s * Math.sin(b), 0.02];
    face(t, f, p(0.42, a - Math.PI / n), p(1, a), p(0.42, a + Math.PI / n), col, glow);
    // … and its middle.
    if (i > 1)
      face(
        t,
        f,
        p(0.42, Math.PI / 2 + Math.PI / n),
        p(0.42, a - Math.PI / n),
        p(0.42, a + Math.PI / n),
        col,
        glow,
      );
  }
}

/** A pumpkin, with a smile that shines after dark if it has one. */
export function pumpkin(t: Trim, f: Place, r: number, smile: boolean): void {
  t.thing('pumpkin', () => {
    t.casting = true;
    // (Turned so that one of its six sides looks at the street, for the smile to lie on.)
    turnery(
      t,
      turned(f, Math.sqrt(0.75), 0.5),
      6,
      [
        [0.7 * r, 0],
        [r, 0.62 * r],
        [0.45 * r, 1.32 * r],
        [0, 1.22 * r],
      ],
      (_, i) => (i % 2 ? INK.pumpkin : INK.pumpkinDark),
    );
    t.casting = false;
    face(
      t,
      f,
      [-0.13 * r, 1.2 * r, 0.12 * r],
      [0.13 * r, 1.2 * r, 0.12 * r],
      [0.05 * r, 1.65 * r, 0],
      INK.stalk,
    );
    if (!smile) return;
    const out = (y: number) =>
      (y < 0.62 ? 0.7 + (0.3 * y) / 0.62 : 1 - (0.55 * (y - 0.62)) / 0.7) * 0.866 + 0.05;
    const q = (u: number, y: number): P3 => [u * r, y * r, out(y) * r];
    for (const u of [-0.3, 0.3]) face(t, f, q(u - 0.15, 0.78), q(u + 0.15, 0.78), q(u, 1.06), INK.gold, 1.4);
    // A round, silly grin.
    face(t, f, q(-0.46, 0.6), q(-0.22, 0.34), q(0, 0.5), INK.gold, 1.4);
    face(t, f, q(0.46, 0.6), q(0, 0.5), q(0.22, 0.34), INK.gold, 1.4);
    face(t, f, q(-0.22, 0.34), q(0.22, 0.34), q(0, 0.5), INK.gold, 1.4);
  });
}

/** A ghost cut out of paper, hung by its head: round eyes and a smile. */
export function ghost(t: Trim, f: Place, h: number, wave = 1): void {
  t.thing('ghost', () => {
    const w = 0.36 * h;
    const line: P3[] = [
      [0, 0, 0.01],
      [-0.62 * w, -0.1 * h, 0.05],
      [-w, -0.36 * h, 0.05],
      [-w * 1.08, -0.94 * h, 0.03],
      [-w * 0.52, -0.82 * h, 0.09],
      [0, -h, 0.04],
      [w * 0.52, -0.82 * h, 0.09],
      [w * 1.08, -0.94 * h, 0.03],
      [w, -0.36 * h, 0.05],
      [0.62 * w, -0.1 * h, 0.05],
    ].map(([u, v, o]) => [u! * wave, v!, o!] as const);
    const mid: P3 = [0, -0.45 * h, 0.14];
    for (let i = 0; i < line.length; i++) {
      const [a, b] = [line[i]!, line[(i + 1) % line.length]!];
      if (wave > 0) face(t, f, mid, a, b, INK.paper, 0.45);
      else face(t, f, mid, b, a, INK.paper, 0.45);
    }
    // Round eyes, pink cheeks and a smile: nobody is to be frightened of it.
    const o = 0.17;
    const q = (u: number, v: number): P3 => [u * h, v * h, o];
    for (const u of [-0.12, 0.12]) {
      card(t, f, q(u - 0.05, -0.36), q(u, -0.44), q(u + 0.05, -0.36), q(u, -0.28), INK.coal);
      const m = u * 1.75;
      face(t, f, q(m - 0.055, -0.46), q(m, -0.52), q(m + 0.055, -0.46), INK.cheek);
    }
    face(t, f, q(-0.09, -0.49), q(0, -0.575), q(0, -0.525), INK.coal);
    face(t, f, q(0.09, -0.49), q(0, -0.525), q(0, -0.575), INK.coal);
  });
}

/** A bat cut out of paper, with a smile too. */
export function bat(t: Trim, f: Place, w: number): void {
  t.thing('bat', () => {
    const p = (u: number, v: number, o = 0.02): P3 => [u * w, v * w, o];
    // A body with ears, and a wing to each side with two points below.
    card(
      t,
      f,
      p(-0.1, -0.2, 0.035),
      p(0.1, -0.2, 0.035),
      p(0.12, 0.08, 0.035),
      p(-0.12, 0.08, 0.035),
      INK.bat,
    );
    face(t, f, p(-0.12, 0.08, 0.035), p(-0.01, 0.08, 0.035), p(-0.1, 0.2, 0.035), INK.bat);
    face(t, f, p(0.01, 0.08, 0.035), p(0.12, 0.08, 0.035), p(0.1, 0.2, 0.035), INK.bat);
    face(t, f, p(0.1, -0.12, 0.035), p(0.28, -0.2), p(0.3, 0.14), INK.bat);
    face(t, f, p(0.28, -0.08), p(0.5, -0.16), p(0.3, 0.14), INK.bat);
    face(t, f, p(0.1, -0.12, 0.035), p(0.3, 0.14), p(0.12, 0.04, 0.035), INK.bat);
    face(t, f, p(-0.1, -0.12, 0.035), p(-0.3, 0.14), p(-0.28, -0.2), INK.bat);
    face(t, f, p(-0.28, -0.08), p(-0.3, 0.14), p(-0.5, -0.16), INK.bat);
    face(t, f, p(-0.1, -0.12, 0.035), p(-0.12, 0.04, 0.035), p(-0.3, 0.14), INK.bat);
    for (const u of [-0.05, 0.05])
      face(t, f, p(u - 0.035, -0.03, 0.05), p(u + 0.035, -0.03, 0.05), p(u, 0.04, 0.05), INK.gold, 1.2);
  });
}

/** A quarter of a spider's web in an upper corner; `m` is 1 for the right-hand one, −1 for the left. */
export function web(t: Trim, f: Place, s: number, m: 1 | -1): void {
  t.thing('web', () => {
    const flat = (a: P3, b: P3, c: P3) =>
      m > 0 ? face(t, f, a, b, c, INK.web) : face(t, f, a, c, b, INK.web);
    const dirs = [0, 1, 2, 3].map((i) => {
      const a = (Math.PI / 2) * (i / 3);
      return [-Math.cos(a) * m, -Math.sin(a)] as const;
    });
    const w = 0.03 * s + 0.012;
    const p = (d: readonly [number, number], r: number, side = 0): P3 => [
      (d[0] * r - d[1] * side) * s,
      (d[1] * r + d[0] * side) * s,
      0.02,
    ];
    for (const d of dirs) face(t, f, p(d, 0, w / s), p(d, 0, -w / s), p(d, 1), INK.web);
    for (const r of [0.45, 0.85])
      for (let i = 0; i < 3; i++) {
        const [a, b] = [dirs[i]!, dirs[i + 1]!];
        const k = r - 0.11;
        flat(p(a, r), p(b, r), p(b, k));
        flat(p(a, r), p(b, k), p(a, k));
      }
  });
}

/** A pennant hung from its cord by two corners; the third is `foot`. */
export function pennant(
  t: Trim,
  a: readonly number[],
  b: readonly number[],
  foot: readonly number[],
  nx: number,
  nz: number,
  col: Color,
  glow?: number,
): void {
  t.thing('pennant', () => {
    const right = (b[0]! - a[0]!) * nz - (b[2]! - a[2]!) * nx >= 0;
    const [l, r] = right ? [a, b] : [b, a];
    t.tri(l, foot, r, col, glow);
  });
}

/** A box of flowers under a window, hung on its wall: `w` wide, its rim at the place given. */
export function flowerBox(t: Trim, f: Place, w: number, blooms: readonly Color[]): void {
  t.thing('flower box', () => {
    const h = 0.3;
    const [d, e] = [0.34, 0.24];
    const u = w / 2;
    card(t, f, [-u, -h, e], [u, -h, e], [u, 0, d], [-u, 0, d], INK.box);
    card(t, f, [-u, 0, d], [u, 0, d], [u, 0, -0.04], [-u, 0, -0.04], INK.leaf);
    card(t, f, [u, -h, e], [u, -h, -0.04], [u, 0, -0.04], [u, 0, d], INK.box);
    card(t, f, [-u, -h, -0.04], [-u, -h, e], [-u, 0, d], [-u, 0, -0.04], INK.box);
    const n = Math.max(3, Math.round(w / 0.36));
    for (let i = 0; i < n; i++) {
      const x = -u + (w * (i + 0.5)) / n;
      bloom(t, { ...f, ...at(f, [x, 0.1 + 0.05 * (i % 2), 0.2]) }, 0.17, blooms[i % blooms.length]!);
    }
  });
}

/** How far down a lantern of radius 1 hangs. */
export const LANTERN_LONG = 2.15;
/** A paper lantern on its cord: its front half, which is all that shows. */
export function lantern(t: Trim, f: Place, r: number, col: Color, glow: number): void {
  t.thing('lantern', () => {
    const line: P3[] = [
      [-0.45 * r, -0.2 * r, 0.02],
      [-r, -1.15 * r, 0.02],
      [-0.45 * r, -2.1 * r, 0.02],
      [0.45 * r, -2.1 * r, 0.02],
      [r, -1.15 * r, 0.02],
      [0.45 * r, -0.2 * r, 0.02],
    ];
    line.forEach((a, i) => face(t, f, [0, -1.15 * r, 0.85 * r], a, line[(i + 1) % 6]!, col, glow));
    // What it hangs by.
    face(t, f, [-0.16 * r, -0.24 * r, 0.03], [0.16 * r, -0.24 * r, 0.03], [0, 0, 0], INK.pumpkinDark);
  });
}

/** A bale of hay with a pumpkin or two on it. */
export function bale(t: Trim, f: Place, w: number): void {
  t.thing('bale', () => {
    const [u, h, d] = [w / 2, 0.52 * w, 0.32 * w];
    t.casting = true;
    card(t, f, [-u, 0, d], [u, 0, d], [u, h, d], [-u, h, d], INK.hay);
    card(t, f, [-u, h, d], [u, h, d], [u, h, -d], [-u, h, -d], INK.hayDark);
    card(t, f, [u, 0, d], [u, 0, -d], [u, h, -d], [u, h, d], INK.hayDark);
    card(t, f, [-u, 0, -d], [-u, 0, d], [-u, h, d], [-u, h, -d], INK.hayDark);
    card(t, f, [u, 0, -d], [-u, 0, -d], [-u, h, -d], [u, h, -d], INK.hay);
    t.casting = false;
    pumpkin(t, { ...f, ...at(f, [-0.16 * w, h, 0]) }, 0.21 * w, false);
  });
}

/** A parasol over a round table: `h` high, `r` round. */
export function parasol(t: Trim, f: Place, h: number, r: number, a: Color, b: Color): void {
  t.thing('parasol', () => {
    t.casting = true;
    turnery(
      t,
      f,
      8,
      [
        [r, 0.78 * h],
        [0, h],
      ],
      (_, i) => (i % 2 ? a : b),
    );
    turnery(
      t,
      f,
      3,
      [
        [0.035 * h, 0],
        [0.035 * h, 0.8 * h],
      ],
      () => INK.pole,
    );
    turnery(
      t,
      f,
      6,
      [
        [0.44 * r, 0.33 * h],
        [0.44 * r, 0.36 * h],
        [0, 0.36 * h],
      ],
      () => INK.pole,
    );
    t.casting = false;
  });
}

/** A paddling pool with a duck in it. */
export function pool(t: Trim, f: Place, r: number, a: Color, b: Color): void {
  t.thing('pool', () => {
    t.casting = true;
    turnery(
      t,
      f,
      8,
      [
        [r, 0],
        [r, 0.3],
        [0.82 * r, 0.3],
        [0.82 * r, 0.2],
      ],
      (_, i) => (i % 2 ? a : b),
    );
    t.casting = false;
    turnery(
      t,
      f,
      8,
      [
        [0.84 * r, 0.2],
        [0, 0.2],
      ],
      () => INK.water,
    );
    const d = { ...f, ...at(f, [0.2 * r, 0.2, 0.1 * r]) };
    turnery(
      t,
      d,
      4,
      [
        [0.16, 0],
        [0.18, 0.1],
        [0, 0.16],
      ],
      () => INK.duck,
    );
    turnery(
      t,
      { ...d, ...at(d, [0.06, 0.12, 0]) },
      4,
      [
        [0.09, 0],
        [0.09, 0.1],
        [0, 0.17],
      ],
      () => INK.duck,
    );
    bloom(t, { ...d, ...at(d, [0.15, 0.17, 0]) }, 0.045, INK.carrot);
  });
}
