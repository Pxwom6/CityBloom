/**
 * The zoo's animals (docs/plans/zoo.md), modelled in code: rounded toys of a few hundred triangles, each one mesh with
 * its joints written on its corners, so that the graphics card walks, drinks, flaps and shuts eyes (`zooHerd.ts`) and
 * the page only says where each stands and what it is up to. They look along +x, with their feet at y = 0.
 *
 * Sizes are a toy's, not nature's: the small ones are larger than life, or nobody would see an echidna from above.
 */
import { BufferAttribute, BufferGeometry, Color } from 'three';
import type { AnimalId } from '../data/zoo';

type V = readonly [number, number, number];
/** A colour, or one for each face, by where its middle is and its number. */
type Paint = string | ((at: V, face: number) => string);

/** What a part does (the first number of `aJoint`; the rest is what it goes round). */
export const JOINT = {
  still: 0,
  /** Legs that swing together, and the other two. */
  legA: 1,
  legB: 2,
  /** An elephant's trunk: it curls up and down with `special`. */
  trunk: 3,
  /** From side to side by itself, about the upright. */
  tail: 4,
  /** Ears that flap (left and right of the head). */
  earL: 5,
  earR: 6,
  /** Wings and arms: up and down with `special`, a little as it walks. */
  armL: 7,
  armR: 8,
  /** Flippers: forward and back as it goes. */
  oarL: 9,
  oarR: 10,
  /** There only on those with something extra: a mane, a joey, an orange. */
  extra: 11,
  /** A leg that is tucked up with `special`: a flamingo's. */
  tuck: 12,
  /** Wings that stay folded but for a shuffle as it goes. */
  wingL: 13,
  wingR: 14,
} as const;

interface BallOptions {
  /** Turned about z (its nose up), y and x, in radians. */
  pitch?: number;
  yaw?: number;
  roll?: number;
  /** Sides round and rings up. */
  n?: number;
  rings?: number;
  /** Left out of the version drawn from further off. */
  small?: boolean;
}

/** Where shapes are put together. `fine`: 1 close up, less from further off. */
class Clay {
  readonly pos: number[] = [];
  readonly nrm: number[] = [];
  readonly col: number[] = [];
  readonly joint: number[] = [];
  /** What the head turns about (x, y; 0, 0 for what isn't on the head), an eye's height over its middle, how far it sinks as the animal lies down. */
  readonly hold: number[] = [];
  private kind: readonly [number, number, number, number] = [0, 0, 0, 0];
  private neck: readonly [number, number] = [0, 0];
  private eyeY: number | null = null;
  private face = 0;
  /** How high the belly is: the legs fold and all else sinks by this. */
  leg = 0;

  constructor(readonly fine: number) {}

  part(kind: number, at: V, make: () => void): void {
    const was = this.kind;
    this.kind = [kind, ...at];
    make();
    this.kind = was;
  }

  /** What is made inside nods with the head, about this point of the neck. */
  head(x: number, y: number, make: () => void): void {
    this.neck = [x, y];
    make();
    this.neck = [0, 0];
  }

  private put(p: V, n: V, c: Color): void {
    this.pos.push(...p);
    this.nrm.push(...n);
    this.col.push(c.r, c.g, c.b);
    this.joint.push(...this.kind);
    this.hold.push(...this.neck, this.eyeY === null ? 0 : p[1] - this.eyeY, this.leg);
  }

  private tri(a: V, b: V, c: V, na: V, nb: V, nc: V, paint: Paint): void {
    const at: V = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    const col = colour(typeof paint === 'string' ? paint : paint(at, this.face >> 1));
    this.face++;
    this.put(a, na, col);
    this.put(b, nb, col);
    this.put(c, nc, col);
  }

  ball(at: V, r: number | V, paint: Paint, o: BallOptions = {}): void {
    const [rx, ry, rz] = typeof r === 'number' ? [r, r, r] : r;
    if (o.small && this.fine < 1) return;
    const n = Math.max(4, Math.round((o.n ?? 8) * (0.4 + 0.6 * this.fine)));
    const rings = Math.max(2, Math.round((o.rings ?? 5) * this.fine));
    const turn = turner(o.pitch ?? 0, o.yaw ?? 0, o.roll ?? 0);
    const point = (i: number, j: number): [V, V] => {
      const a = -Math.PI / 2 + (j / rings) * Math.PI;
      const b = (i / n) * Math.PI * 2;
      const u: V = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      const p = turn([u[0] * rx, u[1] * ry, u[2] * rz]);
      return [[p[0] + at[0], p[1] + at[1], p[2] + at[2]], unit(turn([u[0] / rx, u[1] / ry, u[2] / rz]))];
    };
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < n; i++) {
        const [a, na] = point(i, j);
        const [b, nb] = point(i + 1, j);
        const [c, nc] = point(i + 1, j + 1);
        const [d, nd] = point(i, j + 1);
        // (Upright rings run the other way round to x → z, so the outside is a, d, c.)
        if (j < rings - 1) this.tri(a, d, c, na, nd, nc, paint);
        else this.face++;
        if (j > 0) this.tri(a, c, b, na, nc, nb, paint);
        else this.face++;
      }
  }

  /** A tube along a line of points, as wide as said at each, round at both ends. `flat`: narrower from side to side. */
  limb(path: readonly V[], radii: readonly number[], paint: Paint, sides = 6, flat = 1): void {
    const n = Math.max(3, Math.round(sides * (0.4 + 0.6 * this.fine)));
    const rings: { p: V; n: V }[][] = path.map((at, k) => {
      const a = path[Math.max(0, k - 1)]!;
      const b = path[Math.min(path.length - 1, k + 1)]!;
      const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      // Across the line: level from side to side, and square to both.
      const side = unit(Math.abs(d[2]) > 0.95 ? [1, 0, 0] : cross(d, [0, 0, 1]));
      const out = unit(cross(d, side));
      return Array.from({ length: n }, (_, i) => {
        const t = (i / n) * Math.PI * 2;
        const [c, s] = [Math.cos(t), Math.sin(t) * flat];
        const v: V = [side[0] * c + out[0] * s, side[1] * c + out[1] * s, side[2] * c + out[2] * s];
        const r = radii[k]!;
        return { p: [at[0] + v[0] * r, at[1] + v[1] * r, at[2] + v[2] * r] as V, n: unit(v) };
      });
    });
    for (let k = 0; k + 1 < rings.length; k++)
      for (let i = 0; i < n; i++) {
        const [a, b] = [rings[k]![i]!, rings[k]![(i + 1) % n]!];
        const [d, c] = [rings[k + 1]![i]!, rings[k + 1]![(i + 1) % n]!];
        this.tri(a.p, b.p, c.p, a.n, b.n, c.n, paint);
        this.tri(a.p, c.p, d.p, a.n, c.n, d.n, paint);
      }
    for (const [end, dir] of [
      [0, -1],
      [path.length - 1, 1],
    ] as const) {
      if (radii[end]! < 0.03) continue;
      const at = path[end]!;
      const to = path[end - dir]!;
      const d = unit([at[0] - to[0], at[1] - to[1], at[2] - to[2]]);
      const r = radii[end]! * 0.45;
      const tip: V = [at[0] + d[0] * r, at[1] + d[1] * r, at[2] + d[2] * r];
      for (let i = 0; i < n; i++) {
        const [a, b] = [rings[end]![i]!, rings[end]![(i + 1) % n]!];
        if (dir > 0) this.tri(a.p, b.p, tip, a.n, b.n, d, paint);
        else this.tri(b.p, a.p, tip, b.n, a.n, d, paint);
      }
    }
  }

  /** A pair of eyes, bright and round: `z` either side. They shut when it sleeps, and blink. */
  eyes(x: number, y: number, z: number, r: number, out = 0.35): void {
    if (this.fine < 1) {
      for (const s of [-1, 1]) this.ball([x, y, s * z], r * 1.1, '#22242c', { n: 4, rings: 2 });
      return;
    }
    this.eyeY = y;
    for (const s of [-1, 1]) {
      this.ball([x, y, s * z], [r, r * 1.12, r * 0.9], '#22242c', { n: 7, rings: 4 });
      this.ball([x + r * 0.72, y + r * 0.45, s * (z + r * out)], r * 0.36, '#ffffff', { n: 4, rings: 2 });
    }
    this.eyeY = null;
  }

  /** Legs, the front pair first: each from the body straight down, `r` wide at the top and the foot. */
  legs(
    spots: readonly (readonly [number, number])[],
    top: number,
    r: readonly [number, number],
    paint: Paint,
    foot?: { h: number; paint: string },
  ): void {
    this.leg = top * 0.92;
    spots.forEach(([x, z], k) => {
      for (const s of [-1, 1]) {
        const kind = (k + (s > 0 ? 1 : 0)) % 2 ? JOINT.legA : JOINT.legB;
        this.part(kind, [x, top, s * z], () => {
          const knee: V = [x, top * 0.5, s * z];
          const low = foot ? foot.h : r[1] * 0.45;
          this.limb(
            [[x, top + r[0] * 0.3, s * z], knee, [x, low, s * z]],
            [r[0], (r[0] + r[1]) / 2, r[1]],
            paint,
          );
          if (foot)
            this.limb(
              [
                [x, foot.h, s * z],
                [x + r[1] * 0.2, r[1] * 0.4, s * z],
              ],
              [r[1] * 1.12, r[1] * 1.22],
              foot.paint,
            );
        });
      }
    });
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.nrm), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3));
    g.setAttribute('aJoint', new BufferAttribute(new Float32Array(this.joint), 4));
    g.setAttribute('aHold', new BufferAttribute(new Float32Array(this.hold), 4));
    return g;
  }
}

const colours = new Map<string, Color>();
function colour(hex: string): Color {
  let c = colours.get(hex);
  if (!c) colours.set(hex, (c = new Color(hex)));
  return c;
}
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
function unit(a: V): V {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}
function turner(pitch: number, yaw: number, roll: number): (p: V) => V {
  const [cp, sp, cy, sy, cr, sr] = [pitch, yaw, roll].flatMap((a) => [Math.cos(a), Math.sin(a)]) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  return ([x, y, z]) => {
    const [y1, z1] = [y * cr - z * sr, y * sr + z * cr];
    const [x2, y2] = [x * cp - y1 * sp, x * sp + y1 * cp];
    return [x2 * cy + z1 * sy, y2, -x2 * sy + z1 * cy];
  };
}
/** A throw from a face's number, the same every time. */
const roll = (k: number): number => {
  const v = Math.sin(k * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Two sides alike: `make` once for each, with the side's sign. */
const both = (make: (s: 1 | -1) => void): void => {
  make(1);
  make(-1);
};

const J = JOINT;

function elephant(m: Clay): void {
  const skin = '#93a7b8';
  const pale = '#a9bbc9';
  m.legs(
    [
      [0.95, 0.62],
      [-1.0, 0.62],
    ],
    1.5,
    [0.46, 0.45],
    skin,
    { h: 0.2, paint: '#e9e3d6' },
  );
  m.ball([-0.1, 2.1, 0], [1.75, 1.22, 1.2], skin, { n: 11, rings: 7 });
  m.part(J.tail, [-1.75, 2.4, 0], () => {
    m.limb(
      [
        [-1.7, 2.45, 0],
        [-2.05, 1.9, 0],
        [-2.1, 1.35, 0],
      ],
      [0.09, 0.07, 0.05],
      skin,
      4,
    );
    m.ball([-2.1, 1.2, 0], [0.12, 0.2, 0.12], '#5d6d7c', { n: 5, rings: 3, small: true });
  });
  m.head(1.35, 2.6, () => {
    m.ball([1.85, 2.95, 0], [0.92, 0.95, 0.85], skin, { n: 10, rings: 7 });
    both((s) =>
      m.part(s > 0 ? J.earL : J.earR, [1.55, 3.0, s * 0.6], () => {
        m.ball([1.38, 2.95, s * 1.35], [0.14, 1.0, 0.86], skin, { n: 8, rings: 6, yaw: s * 0.3 });
        m.ball([1.48, 2.93, s * 1.36], [0.09, 0.76, 0.62], '#f2b3ad', { n: 8, rings: 5, yaw: s * 0.3 });
      }),
    );
    both((s) =>
      m.limb(
        [
          [2.35, 2.5, s * 0.42],
          [2.85, 2.2, s * 0.5],
          [3.15, 2.28, s * 0.5],
        ],
        [0.13, 0.11, 0.05],
        '#fff6e2',
        5,
      ),
    );
    m.part(J.trunk, [2.55, 2.85, 0], () => {
      m.limb(
        [
          [2.45, 2.95, 0],
          [2.95, 2.6, 0],
          [3.2, 2.05, 0],
          [3.22, 1.45, 0],
          [3.32, 0.95, 0],
          [3.6, 0.72, 0],
        ],
        [0.44, 0.38, 0.31, 0.26, 0.22, 0.2],
        (_, f) => (Math.floor(f / 6) % 2 ? skin : pale),
        7,
      );
    });
    m.eyes(2.52, 3.2, 0.55, 0.14);
    // A tuft of hair.
    m.ball([1.75, 3.9, 0], [0.16, 0.2, 0.1], '#5d6d7c', { n: 5, rings: 3, small: true });
  });
}

function giraffe(m: Clay): void {
  const base = '#f4c868';
  const patch = '#b9722f';
  const spots =
    (many: number): Paint =>
    (at, f) =>
      roll(f + Math.round(at[1] * 3)) < many ? patch : base;
  m.legs(
    [
      [0.72, 0.34],
      [-0.72, 0.34],
    ],
    2.35,
    [0.25, 0.16],
    spots(0.2),
    { h: 0.24, paint: '#7a4a24' },
  );
  m.ball([0, 2.85, 0], [1.25, 0.76, 0.64], spots(0.45), { n: 11, rings: 7, pitch: 0.16 });
  m.part(J.tail, [-1.2, 2.9, 0], () => {
    m.limb(
      [
        [-1.15, 2.9, 0],
        [-1.45, 2.3, 0],
        [-1.45, 1.8, 0],
      ],
      [0.07, 0.05, 0.04],
      base,
      4,
    );
    m.ball([-1.45, 1.65, 0], [0.09, 0.22, 0.09], '#6b3f1e', { n: 5, rings: 3 });
  });
  m.head(0.8, 3.1, () => {
    m.limb(
      [
        [0.72, 2.95, 0],
        [1.15, 3.7, 0],
        [1.42, 4.5, 0],
        [1.62, 5.35, 0],
      ],
      [0.52, 0.38, 0.3, 0.28],
      spots(0.42),
      8,
    );
    // The mane down the back of its neck.
    m.limb(
      [
        [0.42, 3.55, 0],
        [0.85, 4.35, 0],
        [1.2, 5.3, 0],
      ],
      [0.12, 0.13, 0.12],
      '#9c5a24',
      4,
      0.5,
    );
    m.ball([1.95, 5.6, 0], [0.52, 0.36, 0.34], base, { n: 8, rings: 5, pitch: -0.2 });
    m.ball([2.42, 5.45, 0], [0.32, 0.25, 0.26], '#fbe7bd', { n: 7, rings: 5, pitch: -0.2 });
    both((s) => {
      m.limb(
        [
          [1.75, 5.85, s * 0.16],
          [1.68, 6.2, s * 0.2],
        ],
        [0.06, 0.05],
        base,
        5,
      );
      m.ball([1.67, 6.28, s * 0.2], 0.11, '#6b3f1e', { n: 5, rings: 3 });
      m.ball([1.55, 5.78, s * 0.46], [0.08, 0.12, 0.26], base, { n: 5, rings: 3, roll: s * 0.4 });
      m.ball([2.68, 5.5, s * 0.1], 0.035, '#8a5a34', { n: 4, rings: 2, small: true });
    });
    m.eyes(2.08, 5.72, 0.29, 0.11);
  });
}

function penguin(m: Clay): void {
  const coat = '#33415a';
  m.leg = 0.05;
  both((s) =>
    m.part(s > 0 ? J.legA : J.legB, [0, 0.4, s * 0.2], () =>
      m.ball([0.16, 0.07, s * 0.22], [0.3, 0.08, 0.18], '#ff9a2e', { n: 6, rings: 3 }),
    ),
  );
  m.ball([0, 0.86, 0], [0.5, 0.8, 0.54], coat, { n: 10, rings: 7 });
  m.ball([0.12, 0.8, 0], [0.45, 0.7, 0.45], '#ffffff', { n: 10, rings: 7 });
  m.ball([-0.5, 0.22, 0], [0.22, 0.1, 0.14], coat, { n: 5, rings: 3, pitch: -0.5 });
  both((s) =>
    m.part(s > 0 ? J.armL : J.armR, [0, 1.32, s * 0.46], () =>
      m.ball([-0.02, 0.88, s * 0.58], [0.2, 0.52, 0.08], coat, { n: 6, rings: 5, roll: -s * 0.18 }),
    ),
  );
  m.head(0, 1.45, () => {
    m.ball([0.02, 1.78, 0], [0.42, 0.42, 0.43], coat, { n: 9, rings: 6 });
    both((s) => m.ball([0.16, 1.76, s * 0.16], [0.28, 0.27, 0.2], '#ffffff', { n: 7, rings: 5 }));
    m.limb(
      [
        [0.36, 1.7, 0],
        [0.62, 1.68, 0],
      ],
      [0.12, 0.03],
      '#ff9a2e',
      6,
    );
    both((s) => m.ball([0.2, 1.58, s * 0.3], [0.09, 0.07, 0.05], '#ffb3a8', { n: 5, rings: 3, small: true }));
    m.eyes(0.4, 1.86, 0.19, 0.075);
  });
}

/** A ring of petals facing forward: a lion's mane. */
function mane(m: Clay, at: V, r: number, thick: number, paint: string, inner: string): void {
  const n = m.fine < 1 ? 8 : 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    m.ball(
      [at[0], at[1] + Math.cos(a) * r, at[2] + Math.sin(a) * r],
      [thick, r * 0.36, r * 0.36],
      i % 2 ? paint : inner,
      { n: 6, rings: 4 },
    );
  }
  m.ball(at, [thick * 0.9, r * 0.95, r * 0.95], paint, { n: 9, rings: 4 });
}

function lion(m: Clay): void {
  const fur = '#f0b24a';
  const cream = '#fde3b0';
  m.legs(
    [
      [0.75, 0.36],
      [-0.85, 0.36],
    ],
    0.95,
    [0.25, 0.2],
    fur,
    { h: 0.16, paint: cream },
  );
  m.ball([-0.1, 1.3, 0], [1.25, 0.58, 0.56], fur, { n: 10, rings: 6 });
  m.ball([-0.15, 1.05, 0], [0.95, 0.4, 0.42], cream, { n: 8, rings: 5 });
  m.part(J.tail, [-1.25, 1.45, 0], () => {
    m.limb(
      [
        [-1.2, 1.45, 0],
        [-1.75, 1.3, 0],
        [-2.05, 1.65, 0],
        [-2.0, 2.1, 0],
      ],
      [0.1, 0.08, 0.07, 0.06],
      fur,
      5,
    );
    m.ball([-2.0, 2.25, 0], [0.16, 0.24, 0.16], '#a4551f', { n: 6, rings: 4 });
  });
  m.head(0.85, 1.55, () => {
    m.part(J.extra, [1.05, 1.95, 0], () => mane(m, [1.02, 1.95, 0], 0.66, 0.3, '#b3601f', '#cf7a2a'));
    m.ball([1.3, 1.98, 0], [0.5, 0.52, 0.54], fur, { n: 9, rings: 6 });
    both((s) => {
      m.ball([1.12, 2.5, s * 0.36], [0.1, 0.18, 0.18], fur, { n: 6, rings: 4 });
      m.ball([1.18, 2.5, s * 0.36], [0.07, 0.11, 0.11], '#f7c9a2', { n: 5, rings: 3, small: true });
      m.ball([1.72, 1.8, s * 0.13], [0.2, 0.17, 0.19], cream, { n: 6, rings: 4 });
    });
    m.ball([1.84, 1.95, 0], [0.09, 0.08, 0.13], '#7a3b2c', { n: 6, rings: 3 });
    m.eyes(1.68, 2.12, 0.23, 0.1);
  });
}

function monkey(m: Clay): void {
  const fur = '#8d5836';
  const face = '#f6cfa4';
  m.leg = 0.25;
  both((s) => {
    m.part(s > 0 ? J.legA : J.legB, [0, 0.6, s * 0.24], () => {
      m.limb(
        [
          [0, 0.6, s * 0.24],
          [0.14, 0.32, s * 0.32],
          [0.02, 0.08, s * 0.3],
        ],
        [0.16, 0.12, 0.1],
        fur,
        5,
      );
      m.ball([0.12, 0.08, s * 0.3], [0.2, 0.08, 0.12], face, { n: 5, rings: 3 });
    });
    m.part(s > 0 ? J.armL : J.armR, [0.02, 1.2, s * 0.3], () => {
      m.limb(
        [
          [0.02, 1.2, s * 0.3],
          [0.1, 0.88, s * 0.52],
          [0.3, 0.62, s * 0.5],
        ],
        [0.13, 0.1, 0.09],
        fur,
        5,
      );
      m.ball([0.34, 0.56, s * 0.5], 0.12, face, { n: 5, rings: 3 });
    });
  });
  m.ball([0, 0.88, 0], [0.38, 0.5, 0.38], fur, { n: 9, rings: 6 });
  m.ball([0.14, 0.82, 0], [0.29, 0.38, 0.28], face, { n: 7, rings: 5 });
  m.part(J.tail, [-0.32, 0.7, 0], () =>
    m.limb(
      [
        [-0.3, 0.62, 0],
        [-0.72, 0.5, 0],
        [-0.98, 0.9, 0],
        [-0.8, 1.35, 0],
        [-0.5, 1.35, 0],
        [-0.5, 1.12, 0],
      ],
      [0.08, 0.075, 0.07, 0.07, 0.06, 0.05],
      fur,
      5,
    ),
  );
  m.head(0.02, 1.35, () => {
    m.ball([0.08, 1.72, 0], [0.42, 0.42, 0.44], fur, { n: 9, rings: 6 });
    both((s) => {
      m.ball([0.02, 1.76, s * 0.48], [0.1, 0.19, 0.17], fur, { n: 6, rings: 4 });
      m.ball([0.08, 1.76, s * 0.49], [0.07, 0.12, 0.11], face, { n: 5, rings: 3 });
      m.ball([0.32, 1.8, s * 0.13], [0.16, 0.19, 0.17], face, { n: 6, rings: 4 });
    });
    m.ball([0.36, 1.58, 0], [0.2, 0.17, 0.25], face, { n: 7, rings: 4 });
    m.ball([0.56, 1.64, 0], [0.04, 0.04, 0.07], '#7a4a34', { n: 4, rings: 2, small: true });
    m.ball([0.53, 1.52, 0], [0.04, 0.03, 0.12], '#a34b3a', { n: 5, rings: 2, small: true });
    m.eyes(0.47, 1.84, 0.13, 0.075);
    m.ball([-0.02, 2.14, 0], [0.12, 0.1, 0.08], fur, { n: 5, rings: 3, small: true });
  });
}

function flamingo(m: Clay): void {
  const pink = '#ff8cab';
  const deep = '#f2608a';
  m.leg = 1.1;
  both((s) =>
    m.part(s > 0 ? J.legA : J.tuck, [0, 1.45, s * 0.13], () => {
      m.limb(
        [
          [0, 1.5, s * 0.13],
          [-0.06, 0.78, s * 0.13],
          [0, 0.06, s * 0.13],
        ],
        [0.055, 0.05, 0.045],
        deep,
        4,
      );
      m.ball([-0.06, 0.78, s * 0.13], 0.08, deep, { n: 4, rings: 3, small: true });
      m.ball([0.1, 0.04, s * 0.13], [0.17, 0.035, 0.12], deep, { n: 5, rings: 2 });
    }),
  );
  m.ball([-0.1, 1.72, 0], [0.62, 0.4, 0.36], pink, { n: 9, rings: 6, pitch: -0.12 });
  m.ball([-0.72, 1.72, 0], [0.26, 0.13, 0.18], deep, { n: 6, rings: 4, pitch: -0.3 });
  both((s) =>
    m.part(s > 0 ? J.wingL : J.wingR, [0.05, 1.95, s * 0.28], () =>
      m.ball([-0.18, 1.78, s * 0.34], [0.48, 0.26, 0.08], '#ffa9bf', { n: 7, rings: 4, pitch: -0.15 }),
    ),
  );
  m.head(0.42, 1.85, () => {
    m.limb(
      [
        [0.36, 1.78, 0],
        [0.68, 1.95, 0],
        [0.7, 2.3, 0],
        [0.52, 2.62, 0],
        [0.54, 2.95, 0],
        [0.76, 3.08, 0],
      ],
      [0.18, 0.13, 0.1, 0.095, 0.1, 0.12],
      pink,
      6,
    );
    m.ball([0.84, 3.08, 0], [0.22, 0.18, 0.17], pink, { n: 7, rings: 5 });
    m.limb(
      [
        [0.98, 3.06, 0],
        [1.2, 2.98, 0],
      ],
      [0.12, 0.09],
      '#fff2e0',
      6,
    );
    m.limb(
      [
        [1.2, 2.98, 0],
        [1.3, 2.84, 0],
        [1.26, 2.72, 0],
      ],
      [0.09, 0.07, 0.03],
      '#2d3038',
      6,
    );
    m.eyes(0.94, 3.14, 0.14, 0.05);
  });
}

function turtle(m: Clay): void {
  const skin = '#a5d46a';
  const shell = ['#3f8f5b', '#55a86b', '#6fbf72'];
  m.leg = 0.18;
  m.ball(
    [0, 0.46, 0],
    [1.0, 0.62, 0.86],
    (at, f) => (at[1] < 0.42 ? '#e6d08a' : shell[Math.floor(roll(f) * 3)]!),
    {
      n: 11,
      rings: 7,
    },
  );
  both((s) => {
    m.part(s > 0 ? J.oarL : J.oarR, [0.55, 0.32, s * 0.55], () =>
      m.ball([0.72, 0.2, s * 0.95], [0.26, 0.1, 0.44], skin, { n: 6, rings: 3, yaw: -s * 0.35 }),
    );
    m.part(s > 0 ? J.oarR : J.oarL, [-0.6, 0.28, s * 0.5], () =>
      m.ball([-0.74, 0.17, s * 0.78], [0.24, 0.09, 0.27], skin, { n: 6, rings: 3, yaw: s * 0.4 }),
    );
  });
  m.ball([-1.05, 0.3, 0], [0.16, 0.06, 0.07], skin, { n: 4, rings: 2, small: true });
  m.head(0.85, 0.5, () => {
    m.limb(
      [
        [0.8, 0.42, 0],
        [1.12, 0.62, 0],
      ],
      [0.24, 0.2],
      skin,
      6,
    );
    m.ball([1.28, 0.74, 0], [0.34, 0.29, 0.3], skin, { n: 8, rings: 5 });
    m.eyes(1.44, 0.84, 0.2, 0.09);
  });
}

function panda(m: Clay): void {
  const white = '#fbf8f1';
  const black = '#32343d';
  m.legs(
    [
      [0.72, 0.42],
      [-0.68, 0.42],
    ],
    0.85,
    [0.36, 0.33],
    black,
  );
  m.ball([-0.05, 1.2, 0], [1.1, 0.82, 0.82], white, { n: 11, rings: 7 });
  m.ball([0.6, 1.28, 0], [0.42, 0.78, 0.8], black, { n: 9, rings: 6 });
  m.ball([-1.12, 1.3, 0], 0.18, white, { n: 6, rings: 4 });
  m.head(0.85, 1.5, () => {
    m.ball([1.3, 1.85, 0], [0.6, 0.6, 0.68], white, { n: 10, rings: 7 });
    both((s) => {
      m.ball([1.1, 2.4, s * 0.48], [0.14, 0.24, 0.24], black, { n: 7, rings: 5 });
      m.ball([1.72, 1.92, s * 0.28], [0.15, 0.22, 0.16], black, { n: 7, rings: 5, roll: s * 0.5 });
    });
    m.ball([1.85, 1.66, 0], [0.2, 0.18, 0.26], white, { n: 7, rings: 5 });
    m.ball([2.03, 1.74, 0], [0.07, 0.07, 0.1], black, { n: 5, rings: 3 });
    m.eyes(1.83, 1.95, 0.27, 0.085);
    // Its bamboo, for the one that has some.
    m.part(J.extra, [2.0, 1.5, 0], () => {
      m.limb(
        [
          [2.05, 1.5, -0.95],
          [2.05, 1.52, 0],
          [2.05, 1.5, 0.95],
        ],
        [0.06, 0.06, 0.06],
        '#7fbf4d',
        5,
      );
      both((s) =>
        m.ball([2.12, 1.62, s * 0.85], [0.08, 0.05, 0.28], '#5aa63e', { n: 4, rings: 3, roll: -s * 0.5 }),
      );
    });
  });
}

function kangaroo(m: Clay): void {
  const fur = '#b04f2a';
  const cream = '#f7d9b4';
  m.leg = 0.35;
  both((s) => {
    m.part(J.legA, [-0.1, 0.85, s * 0.36], () => {
      m.ball([-0.05, 0.82, s * 0.4], [0.46, 0.52, 0.22], fur, { n: 8, rings: 5, pitch: 0.3 });
      m.limb(
        [
          [-0.32, 0.5, s * 0.42],
          [-0.22, 0.14, s * 0.42],
        ],
        [0.14, 0.11],
        fur,
        5,
      );
      m.ball([0.22, 0.1, s * 0.42], [0.56, 0.1, 0.15], '#7a3719', { n: 6, rings: 3 });
    });
    m.part(s > 0 ? J.armL : J.armR, [0.38, 1.75, s * 0.26], () => {
      m.limb(
        [
          [0.36, 1.75, s * 0.27],
          [0.62, 1.45, s * 0.33],
          [0.84, 1.52, s * 0.26],
        ],
        [0.12, 0.09, 0.08],
        fur,
        5,
      );
      m.ball([0.9, 1.54, s * 0.25], 0.1, '#7a3719', { n: 5, rings: 3 });
    });
  });
  m.limb(
    [
      [-0.4, 0.72, 0],
      [-0.12, 1.1, 0],
      [0.16, 1.6, 0],
      [0.36, 2.05, 0],
    ],
    [0.42, 0.56, 0.42, 0.24],
    fur,
    9,
    0.86,
  );
  m.limb(
    [
      [0.02, 0.8, 0],
      [0.22, 1.12, 0],
      [0.4, 1.55, 0],
    ],
    [0.36, 0.42, 0.28],
    cream,
    8,
    0.8,
  );
  m.part(J.tail, [-0.7, 0.7, 0], () =>
    m.limb(
      [
        [-0.55, 0.72, 0],
        [-1.05, 0.4, 0],
        [-1.6, 0.2, 0],
        [-2.2, 0.16, 0],
      ],
      [0.32, 0.24, 0.16, 0.07],
      fur,
      7,
    ),
  );
  // A joey looks out of the pouch.
  m.part(J.extra, [0.5, 0.95, 0], () => {
    m.ball([0.6, 1.12, 0], [0.22, 0.2, 0.2], '#c9683a', { n: 7, rings: 5 });
    m.ball([0.76, 1.06, 0], [0.12, 0.09, 0.1], cream, { n: 5, rings: 3 });
    both((s) => m.ball([0.55, 1.38, s * 0.12], [0.05, 0.17, 0.07], '#c9683a', { n: 5, rings: 3 }));
    m.eyes(0.74, 1.18, 0.1, 0.045);
  });
  m.head(0.36, 2.05, () => {
    m.ball([0.56, 2.35, 0], [0.36, 0.28, 0.26], fur, { n: 8, rings: 5, pitch: -0.2 });
    m.ball([0.88, 2.24, 0], [0.22, 0.17, 0.17], cream, { n: 7, rings: 4, pitch: -0.2 });
    m.ball([1.07, 2.25, 0], [0.06, 0.06, 0.08], '#3a2a26', { n: 5, rings: 3 });
    both((s) => {
      m.ball([0.38, 2.82, s * 0.18], [0.1, 0.34, 0.13], fur, { n: 6, rings: 5, pitch: 0.2, roll: s * 0.2 });
      m.ball([0.44, 2.82, s * 0.19], [0.06, 0.25, 0.08], '#f2b79a', {
        n: 5,
        rings: 4,
        pitch: 0.2,
        roll: s * 0.2,
        small: true,
      });
    });
    m.eyes(0.74, 2.45, 0.2, 0.08);
  });
}

function echidna(m: Clay): void {
  const skin = '#6a4d3b';
  const dark = '#4d382c';
  m.leg = 0.14;
  for (const [x, a] of [
    [0.42, 0],
    [-0.42, 1],
  ] as const)
    both((s) =>
      m.part((a + (s > 0 ? 1 : 0)) % 2 ? J.legA : J.legB, [x, 0.3, s * 0.34], () =>
        m.ball([x + 0.08, 0.11, s * 0.42], [0.22, 0.12, 0.15], dark, { n: 6, rings: 3 }),
      ),
    );
  m.ball([0, 0.52, 0], [0.82, 0.5, 0.6], skin, { n: 10, rings: 6 });
  // Spines, thick as a toothbrush, cream at the tip: rows of them, leaning back.
  const rows = m.fine < 1 ? 4 : 7;
  for (let i = 0; i < rows; i++) {
    const u = i / (rows - 1);
    const x = 0.48 - u * 1.15;
    const wide = Math.sqrt(Math.max(0.08, 1 - (x / 0.95) ** 2));
    const n = Math.max(3, Math.round((m.fine < 1 ? 5 : 8) * wide));
    for (let k = 0; k < n; k++) {
      const a = ((k + (i % 2 ? 0.5 : 0.25)) / n - 0.5) * 2.7;
      const at: V = [x, 0.52 + Math.cos(a) * 0.46 * wide, Math.sin(a) * 0.55 * wide];
      const d = unit([-0.55 - u * 0.5, Math.cos(a), Math.sin(a) * 0.9]);
      const l = 0.44;
      m.limb(
        [at, [at[0] + d[0] * l, at[1] + d[1] * l, at[2] + d[2] * l]],
        [0.085, 0.012],
        (p) => (Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]) > l * 0.42 ? '#ffeec2' : '#c99a5a'),
        3,
      );
    }
  }
  m.head(0.55, 0.45, () => {
    m.ball([0.78, 0.42, 0], [0.32, 0.27, 0.27], '#8d6a50', { n: 8, rings: 5 });
    m.limb(
      [
        [0.98, 0.4, 0],
        [1.25, 0.34, 0],
        [1.52, 0.27, 0],
      ],
      [0.13, 0.08, 0.055],
      dark,
      6,
    );
    m.eyes(0.98, 0.54, 0.16, 0.06);
  });
}

function koala(m: Clay): void {
  const fur = '#a7b1bd';
  const pale = '#eef0ee';
  m.leg = 0.1;
  both((s) => {
    m.part(s > 0 ? J.legA : J.legB, [0.1, 0.4, s * 0.3], () => {
      m.limb(
        [
          [0, 0.38, s * 0.3],
          [0.4, 0.3, s * 0.38],
          [0.62, 0.24, s * 0.3],
        ],
        [0.2, 0.17, 0.13],
        fur,
        6,
      );
    });
    m.part(s > 0 ? J.armL : J.armR, [0.1, 1.02, s * 0.34], () => {
      m.limb(
        [
          [0.08, 1.0, s * 0.34],
          [0.42, 0.86, s * 0.42],
          [0.68, 0.96, s * 0.26],
        ],
        [0.17, 0.14, 0.12],
        fur,
        6,
      );
    });
  });
  m.ball([0, 0.68, 0], [0.48, 0.62, 0.48], fur, { n: 9, rings: 6 });
  m.ball([0.16, 0.66, 0], [0.38, 0.5, 0.36], pale, { n: 8, rings: 5 });
  m.head(0.05, 1.2, () => {
    m.ball([0.12, 1.55, 0], [0.5, 0.46, 0.54], fur, { n: 10, rings: 6 });
    both((s) => {
      m.ball([0, 1.82, s * 0.56], [0.17, 0.3, 0.29], fur, { n: 8, rings: 5 });
      m.ball([0.1, 1.8, s * 0.57], [0.12, 0.2, 0.19], '#f6c9c6', { n: 6, rings: 4 });
      m.ball([0.02, 1.6, s * 0.7], [0.08, 0.11, 0.12], pale, { n: 5, rings: 3, small: true });
    });
    m.ball([0.6, 1.5, 0], [0.12, 0.2, 0.14], '#2c2e36', { n: 7, rings: 5 });
    m.ball([0.48, 1.35, 0], [0.16, 0.12, 0.22], pale, { n: 6, rings: 4 });
    m.eyes(0.52, 1.64, 0.24, 0.075);
  });
}

function capybara(m: Clay): void {
  const fur = '#b37a47';
  const dark = '#8a5a34';
  m.legs(
    [
      [0.7, 0.32],
      [-0.75, 0.32],
    ],
    0.62,
    [0.22, 0.16],
    dark,
  );
  m.ball([-0.1, 1.05, 0], [1.22, 0.68, 0.62], fur, { n: 11, rings: 7 });
  m.ball([-1.18, 1.0, 0], [0.18, 0.24, 0.28], fur, { n: 6, rings: 4 });
  m.head(0.8, 1.3, () => {
    m.ball([1.12, 1.55, 0], [0.52, 0.42, 0.42], fur, { n: 9, rings: 6, pitch: -0.08 });
    m.ball([1.55, 1.42, 0], [0.36, 0.34, 0.36], fur, { n: 8, rings: 5 });
    m.ball([1.84, 1.48, 0], [0.1, 0.16, 0.24], dark, { n: 6, rings: 4 });
    both((s) => {
      m.ball([0.88, 1.96, s * 0.28], [0.1, 0.13, 0.09], dark, { n: 5, rings: 4 });
      m.ball([1.92, 1.56, s * 0.1], 0.035, '#3a2720', { n: 4, rings: 2, small: true });
    });
    m.eyes(1.36, 1.74, 0.33, 0.085);
    // An orange on its head, because why not.
    m.part(J.extra, [1.12, 1.95, 0], () => {
      m.ball([1.12, 2.13, 0], 0.22, '#ff952b', { n: 8, rings: 5 });
      m.ball([1.18, 2.35, 0.05], [0.13, 0.03, 0.07], '#4f9a45', { n: 4, rings: 2, yaw: 0.5 });
    });
  });
}

const MAKE: Record<AnimalId, (m: Clay) => void> = {
  elephant,
  giraffe,
  penguin,
  lion,
  monkey,
  flamingo,
  turtle,
  panda,
  kangaroo,
  echidna,
  koala,
  capybara,
};

/** How large each is drawn (its own metres to the city's). */
export const SIZE: Record<AnimalId, number> = {
  elephant: 1.1,
  giraffe: 1.1,
  penguin: 1.05,
  lion: 1.1,
  monkey: 1.1,
  flamingo: 1,
  turtle: 1,
  panda: 1.1,
  kangaroo: 1.1,
  echidna: 1.1,
  koala: 1.15,
  capybara: 1,
};

/** One animal's mesh: close up, or the plainer one from further off. */
export function animalGeometry(kind: AnimalId, far = false): BufferGeometry {
  const m = new Clay(far ? 0.45 : 1);
  MAKE[kind](m);
  // (The legs were told of as they were made, which may be after the first of the body.)
  const g = m.build();
  const hold = g.getAttribute('aHold');
  for (let i = 0; i < hold.count; i++) hold.setW(i, m.leg);
  return g;
}
