import { RoomMaker, type PartOptions } from '../inside/maker';
import { facing, p, type P2, type Tris, type V3 } from '../inside/shapes';

/**
 * The two bodies a look is put on: the street's person, with long legs, and the rooms' round one. Both face −z with y
 * up and +x at their right hand. Everything in the wardrobe is made on the surface of one of these, so the same jumper
 * fits either. Metres.
 */

/** Going up: height, half the width, half the depth. */
export type Ring = readonly [y: number, w: number, d: number];

export interface Body {
  /** Under the shirt, and the shirt. */
  hips: readonly Ring[];
  chest: readonly Ring[];
  /** 2: round; more: squarer. */
  square: number;
  head: { y: number; r: number };
  /** Where an arm hangs from, how thick it is there and at the wrist, how far down its hand is, and how big. */
  arm: { x: number; y: number; r: readonly [number, number]; long: number; hand: number };
  leg: { x: number; y: number; r: readonly [number, number] };
  foot: { w: number; h: number; toe: number; heel: number };
}

export const STREET_BODY: Body = {
  hips: [
    [0.64, 0.13, 0.085],
    [0.665, 0.19, 0.118],
    [0.78, 0.205, 0.134],
    [0.86, 0.206, 0.134],
  ],
  chest: [
    [0.77, 0.216, 0.142],
    [0.8, 0.232, 0.152],
    [0.95, 0.233, 0.152],
    [1.15, 0.216, 0.138],
    [1.24, 0.19, 0.12],
    [1.295, 0.115, 0.088],
  ],
  square: 3,
  head: { y: 1.51, r: 0.232 },
  arm: { x: 0.262, y: 1.185, r: [0.084, 0.062], long: 0.45, hand: 0.075 },
  leg: { x: 0.112, y: 0.74, r: [0.096, 0.086] },
  foot: { w: 0.086, h: 0.125, toe: 0.19, heel: 0.1 },
};

export const ROOM_BODY: Body = {
  hips: [
    [0.355, 0.12, 0.103],
    [0.38, 0.2, 0.172],
    [0.46, 0.212, 0.182],
    [0.52, 0.212, 0.182],
  ],
  chest: [
    [0.4, 0.203, 0.175],
    [0.43, 0.22, 0.189],
    [0.5, 0.226, 0.194],
    [0.75, 0.216, 0.186],
    [0.95, 0.18, 0.155],
    [1.035, 0.1, 0.086],
  ],
  square: 2,
  head: { y: 1.27, r: 0.245 },
  arm: { x: 0.215, y: 0.94, r: [0.07, 0.056], long: 0.31, hand: 0.06 },
  leg: { x: 0.1, y: 0.44, r: [0.088, 0.076] },
  foot: { w: 0.075, h: 0.1, toe: 0.16, heel: 0.08 },
};

/** What a part hangs on. The last four turn by themselves: two wings, a tail or a cape, and what spins on a hat. */
export const JOINTS = [
  'body',
  'head',
  'armL',
  'armR',
  'legL',
  'legR',
  'wingL',
  'wingR',
  'tail',
  'spin',
] as const;
export type Joint = (typeof JOINTS)[number];

const TAU = Math.PI * 2;
/** Sides of a trunk. */
const N = 16;

/** Surfaces round a stack of rings: a chest, hips, a costume. */
export class Trunk {
  constructor(
    readonly rings: readonly Ring[],
    readonly square: number,
    /** How far out over the rings (m). */
    readonly out = 0,
  ) {}

  get low(): number {
    return this.rings[0]![0];
  }
  get high(): number {
    return this.rings[this.rings.length - 1]![0];
  }
  /** The height `f` of the way up it. */
  up(f: number): number {
    return this.low + (this.high - this.low) * f;
  }

  size(y: number): readonly [w: number, d: number] {
    const { rings, out } = this;
    let k = 0;
    while (k < rings.length - 2 && y > rings[k + 1]![0]) k++;
    const [a, b] = [rings[k]!, rings[k + 1]!];
    const t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0] || 1)));
    return [a[1] + (b[1] - a[1]) * t + out, a[2] + (b[2] - a[2]) * t + out];
  }

  /** On its surface at height `y`, `a` radians round from the front towards the right hand. */
  at(y: number, a: number, out = 0): V3 {
    const [w, d] = this.size(y);
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const e = 2 / this.square;
    return [Math.sign(s) * Math.abs(s) ** e * (w + out), y, -Math.sign(c) * Math.abs(c) ** e * (d + out)];
  }

  /** On its front (or, `back`, behind), `x` to the side. */
  face(x: number, y: number, out = 0, back = false): V3 {
    const [w, d] = this.size(y);
    const k = Math.min(0.985, Math.abs(x) / (w + out));
    const z = (d + out) * (1 - k ** this.square) ** (1 / this.square);
    return [x, y, back ? z : -z];
  }

  /** The surface between two heights and two angles, `lids` closing it above and below. */
  shell(
    t: Tris,
    y0: number,
    y1: number,
    o: { out?: number; from?: number; to?: number; lids?: boolean; n?: number } = {},
  ): void {
    const { out = 0, from = 0, to = TAU, lids = true, n = N } = o;
    const ys = [y0, ...this.rings.map((r) => r[0]).filter((y) => y > y0 + 0.004 && y < y1 - 0.004), y1];
    const first = Math.round((from / TAU) * n);
    const last = Math.round((to / TAU) * n);
    const a = (i: number) => (i / n) * TAU;
    for (let k = 0; k + 1 < ys.length; k++) {
      const [lo, hi] = [ys[k]!, ys[k + 1]!];
      const slope = (this.size(lo)[0] - this.size(hi)[0]) / Math.max(0.01, hi - lo);
      for (let i = first; i < last; i++) {
        const mid = a(i + 0.5);
        facing(
          t,
          [
            this.at(lo, a(i), out),
            this.at(lo, a(i + 1), out),
            this.at(hi, a(i + 1), out),
            this.at(hi, a(i), out),
          ],
          [Math.sin(mid), slope, -Math.cos(mid)],
        );
      }
    }
    // (A part of the way round has edges.)
    if (last - first < n)
      for (let k = 0; k + 1 < ys.length; k++)
        for (const [i, s] of [
          [first, -1],
          [last, 1],
        ] as const) {
          const [lo, hi, w] = [ys[k]!, ys[k + 1]!, a(i)];
          facing(
            t,
            [this.at(lo, w, out), this.at(hi, w, out), this.at(hi, w, -0.004), this.at(lo, w, -0.004)],
            [Math.cos(w) * s, 0, Math.sin(w) * s],
          );
        }
    if (!lids) return;
    for (const [y, up] of [
      [y0, -1],
      [y1, 1],
    ] as const) {
      const ring = Array.from({ length: last - first + 1 }, (_, i) => this.at(y, a(first + i), out));
      if (last - first === n) ring.pop();
      facing(t, ring, [0, up, 0]);
    }
  }

  /** A thing cut out along `line` (metres from its middle) and stuck on the front or the back at height `y`. */
  sticker(
    t: Tris,
    line: readonly P2[],
    x: number,
    y: number,
    o: { out?: number; back?: boolean } = {},
  ): void {
    const { out = 0.008, back = false } = o;
    const n: V3 = [0, 0, back ? 1 : -1];
    const at = (q: P2, by: number) => this.face(x + q[0], y + q[1], by, back);
    const mid = at([0, 0], out + 0.004);
    line.forEach((q, i) => {
      const next = line[(i + 1) % line.length]!;
      facing(t, [mid, at(q, out), at(next, out)], n);
      // (Its edge goes into the cloth: nothing floats.)
      const [a, b] = [at(q, out), at(next, out)];
      const [c, d] = [at(next, -0.004), at(q, -0.004)];
      const side: V3 = [q[0] + next[0], q[1] + next[1], n[2] * 0.01];
      facing(t, [a, b, c, d], side);
    });
  }

  /** The same as a disc, anywhere round it. */
  spot(t: Tris, y: number, a: number, r: number, out = 0.006, sides = 8): void {
    const [w, d] = this.size(y);
    const round = (w + d) / 2;
    const at = (i: number, by: number, k = 1): V3 => {
      const q = (i / sides) * TAU;
      return this.at(y + Math.sin(q) * r * k, a + (Math.cos(q) * r * k) / round, by);
    };
    const mid = this.at(y, a, out + 0.002);
    const n: V3 = [Math.sin(a), 0, -Math.cos(a)];
    for (let i = 0; i < sides; i++) {
      facing(t, [mid, at(i, out), at(i + 1, out)], n);
      const q = ((i + 0.5) / sides) * TAU;
      const rim: V3 = [Math.cos(a) * Math.cos(q), Math.sin(q), Math.sin(a) * Math.cos(q)];
      facing(t, [at(i, out), at(i + 1, out), at(i + 1, -0.004, 1.02), at(i, -0.004, 1.02)], rim);
    }
  }
}

/** A star, a heart and a flash, as outlines with their middle at 0, `r` metres from it to the edge. */
export const starLine = (r: number, points = 5, inner = 0.45): P2[] =>
  Array.from({ length: points * 2 }, (_, i) => {
    const a = Math.PI / 2 + (i / points) * Math.PI;
    const k = i % 2 ? r * inner : r;
    return p(Math.cos(a) * k, Math.sin(a) * k);
  });
export const heartLine = (r: number): P2[] =>
  [
    [0, -1],
    [0.55, -0.42],
    [0.93, 0.06],
    [0.98, 0.45],
    [0.78, 0.76],
    [0.42, 0.82],
    [0, 0.48],
    [-0.42, 0.82],
    [-0.78, 0.76],
    [-0.98, 0.45],
    [-0.93, 0.06],
    [-0.55, -0.42],
  ].map(([x, y]) => p(x! * r, y! * r));
export const boltLine = (r: number): P2[] =>
  [
    [0.32, 1],
    [-0.52, -0.12],
    [-0.08, -0.12],
    [-0.3, -1],
    [0.55, 0.2],
    [0.1, 0.2],
  ].map(([x, y]) => p(x! * r, y! * r));

/** What a thing of the wardrobe is made with. */
export interface Kit {
  m: RoomMaker;
  /** Its colour, and the second one of whoever has one. `+` and `-` make it lighter and darker. */
  c: string;
  trim: string;
}

/** A part a cloth covers: matt. */
export const CLOTH: PartOptions = { gloss: 0.2 };
export const SHINY: PartOptions = { gloss: 0.7 };
