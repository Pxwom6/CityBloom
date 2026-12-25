import { figureParts, JOINTS, PIVOT, type Build } from '../../../../inside/figure';
import { count, pick, piece, size, skin, yes } from '../../../../inside/furniture';
import type { PartOptions, RoomMaker } from '../../../../inside/maker';
import {
  ball,
  bend,
  board,
  cos,
  dome,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';

/**
 * What the toy forces share: tin soldiers, wind-up tanks, animals with something to do, bobble hats, and a few shapes.
 * Everything faces the street (−z) with its feet at 0. Nothing in here hurts anybody: what goes bang is a cork.
 */

export const TAU = 6.28318;
export const shiny: PartOptions = { gloss: 1 };
export const half: PartOptions = { gloss: 0.5 };
export const matt: PartOptions = { gloss: 0.03 };
/** Painted on something. */
export const flat: PartOptions = { crease: 0, casts: false };
export const lit: PartOptions = { glow: 1, casts: false };
export const glass: PartOptions = { clear: true, gloss: 1 };

// ---- shapes

/** A soft box by its middle, its foot and its size. */
export const bx = (t: Tris, x: number, y: number, z: number, w: number, h: number, d: number, r = 0.03) =>
  soft(t, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, r);

/**
 * What `make` makes, its corners moved one by one. Where that turns it inside out, as in a mirror (y and z changed
 * places, say), each face is wound the other way round, or nobody would see it from outside.
 */
export function warp(t: Tris, make: (q: Tris) => void, to: (x: number, y: number, z: number) => V3): void {
  const q: Tris = [];
  make(q);
  const e = 1e-3;
  for (let i = 0; i < q.length; i += 9) {
    const [x, y, z] = [0, 1, 2].map((k) => (q[i + k]! + q[i + 3 + k]! + q[i + 6 + k]!) / 3) as V3;
    const [o, a, b, c] = [to(x, y, z), to(x + e, y, z), to(x, y + e, z), to(x, y, z + e)];
    const [ax, ay, az] = [a[0] - o[0], a[1] - o[1], a[2] - o[2]];
    const [bx, by, bz] = [b[0] - o[0], b[1] - o[1], b[2] - o[2]];
    const [cx, cy, cz] = [c[0] - o[0], c[1] - o[1], c[2] - o[2]];
    const mirrored = ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx) < -1e-15;
    for (const k of mirrored ? [0, 6, 3] : [0, 3, 6]) t.push(...to(q[i + k]!, q[i + k + 1]!, q[i + k + 2]!));
  }
}
/** A ball longer one way than another. */
export const egg = (t: Tris, at: V3, rx: number, ry: number, rz: number, n = 10, rings = 6): void =>
  warp(
    t,
    (q) => ball(q, 0, 0, 0, 1, 1, n, rings),
    (x, y, z) => [at[0] + x * rx, at[1] + y * ry, at[2] + z * rz],
  );
export const rod = (t: Tris, a: V3, b: V3, r: number, n = 6): void => pipe(t, [a, b], r, n);

/** `n` places round a ring: x, z, the angle, and which. */
export function around(
  n: number,
  r: number,
  make: (x: number, z: number, a: number, i: number) => void,
  from = 0,
): void {
  for (let i = 0; i < n; i++) {
    const a = from + (i / n) * TAU;
    make(cos(a) * r, sin(a) * r, a, i);
  }
}
/** A flat round lying on the floor (`k` times as deep as it is wide). */
export const disc = (t: Tris, x: number, y: number, z: number, r: number, n = 22, k = 1): void =>
  facing(
    t,
    round(n, r).map(([a, b]) => v(x + a, y, z + b * k)),
    [0, 1, 0],
  );
/** A flat ring on the floor, or a stretch of one from angle `a0` to `a1`. */
export function ring(
  t: Tris,
  x: number,
  y: number,
  z: number,
  r0: number,
  r1: number,
  n = 28,
  a0 = 0,
  a1 = TAU,
): void {
  const at = (i: number, r: number) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return v(x + cos(a) * r, y, z + sin(a) * r);
  };
  for (let i = 0; i < n; i++) facing(t, [at(i, r0), at(i, r1), at(i + 1, r1), at(i + 1, r0)], [0, 1, 0]);
}
/** A flat four-sided patch on the floor. */
export const mat = (t: Tris, x0: number, x1: number, z0: number, z1: number, y: number): void =>
  facing(t, [v(x0, y, z0), v(x1, y, z0), v(x1, y, z1), v(x0, y, z1)], [0, 1, 0]);
/** A flat strip along a line on the floor, `w` wide. */
export function strip(t: Tris, way: readonly V3[], w: number): void {
  const side = (i: number): V3 => {
    const [a, b] = [way[Math.max(0, i - 1)]!, way[Math.min(way.length - 1, i + 1)]!];
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
    const l = Math.sqrt(dx * dx + dz * dz) || 1;
    return [(-dz / l) * (w / 2), 0, (dx / l) * (w / 2)];
  };
  for (let i = 0; i + 1 < way.length; i++) {
    const [a, b, s, q] = [way[i]!, way[i + 1]!, side(i), side(i + 1)];
    facing(
      t,
      [
        v(a[0] - s[0], a[1], a[2] - s[2]),
        v(b[0] - q[0], b[1], b[2] - q[2]),
        v(b[0] + q[0], b[1], b[2] + q[2]),
        v(a[0] + s[0], a[1], a[2] + s[2]),
      ],
      [0, 1, 0],
    );
  }
}
/** A round plate standing up and facing you: a dial, a badge, a wheel's hub. */
export const plate = (t: Tris, x: number, y: number, z: number, r: number, thick = 0.03, n = 18): void =>
  board(t, round(n, r, x, y), z - thick, thick, Math.min(0.012, thick / 3));
/** A flat chip on something's front: stitches, stripes, lights seen from across the room. */
export const chip = (t: Tris, x: number, y: number, z: number, w: number, h: number): void =>
  facing(
    t,
    [v(x - w / 2, y, z), v(x + w / 2, y, z), v(x + w / 2, y + h, z), v(x - w / 2, y + h, z)],
    [0, 0, -1],
  );
/** Every other gore of a round thing (a parasol, a dome, a top), from its outline [r, y]: `odd` 0 or 1 of `n`. */
export function gores(t: Tris, line: readonly P2[], n: number, odd: number, by = 2): void {
  for (let i = odd; i < n; i += by) {
    const [a, b, c] = [(i / n) * TAU, ((i + 1) / n) * TAU, ((i + 0.5) / n) * TAU];
    for (let k = 0; k + 1 < line.length; k++) {
      const [[r0, y0], [r1, y1]] = [line[k]!, line[k + 1]!];
      const [dr, dy] = [r1 - r0, y1 - y0];
      const s = dy > 0 || (dy === 0 && dr < 0) ? 1 : -1;
      facing(
        t,
        [
          v(cos(a) * r0, y0, sin(a) * r0),
          v(cos(b) * r0, y0, sin(b) * r0),
          v(cos(b) * r1, y1, sin(b) * r1),
          v(cos(a) * r1, y1, sin(a) * r1),
        ],
        [cos(c) * dy * s, -dr * s, sin(c) * dy * s],
      );
    }
  }
}
/** A blot: round, but not very, lying at `y`; fanned from its middle. */
export function blot(t: Tris, x: number, y: number, z: number, r: number, seed = 0, n = 18, k = 1): void {
  const at = (i: number) => {
    const a = (i / n) * TAU;
    const q = r * (0.86 + 0.1 * sin(a * 3 + seed) + 0.07 * cos(a * 5 + seed * 2));
    return v(x + cos(a) * q, y, z + sin(a) * q * k);
  };
  for (let i = 0; i < n; i++) facing(t, [v(x, y, z), at(i), at((i + 1) % n)], [0, 1, 0]);
}
/** A five-pointed star of the forces' own, `s` across, standing up and facing you. */
export const badge = (t: Tris, x: number, y: number, z: number, s: number, thick = 0.03): void =>
  board(t, star(5, s / 2, s / 4.6, x, y), z - thick, thick, 0);

// ---- comings and goings

/** What is made inside grows out of `at` when its toy goes on, and is gone when it goes off. */
export const appears = (m: RoomMaker, at: V3, make: () => void): void =>
  m.move({ k: 'flicker', at, by: 0, rate: 1 }, make);
/** What is made inside is whisked out of the picture while its toy is on. */
export const vanishes = (m: RoomMaker, make: () => void): void =>
  m.move({ k: 'open', way: [0, -60, 0] }, make);

// ---- faces

/** Two eyes with a glint in them. */
export function eyes(m: RoomMaker, y: number, z: number, apart: number, r: number, x = 0): void {
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, x + s * apart, y, z, r, 1.2, 7, 4);
    },
    shiny,
  );
  m.part(
    'snow',
    (t) => {
      for (const s of [-1, 1]) ball(t, x + s * apart + r * 0.3, y + r * 0.45, z - r * 0.8, r * 0.36, 1, 5, 3);
    },
    { casts: false },
  );
}
/** Eyes shut, and content. */
export const dozing = (m: RoomMaker, y: number, z: number, apart: number, r: number, x = 0): void =>
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1])
        pipe(
          t,
          bend([x + s * apart - r, y, z], [x + s * apart, y - r * 1.3, z], [x + s * apart + r, y, z], 4),
          r * 0.24,
          4,
        );
    },
    { casts: false },
  );
/** Three Zs, going up one after another. */
export function snores(m: RoomMaker, x: number, y: number, z: number, k = 1, c = 'periwinkle'): void {
  for (let i = 0; i < 3; i++)
    m.move(
      { k: 'flicker', at: [x + i * 0.12 * k, y + i * 0.16 * k, z], by: 0, rate: 0.3, rise: 0.5 * k },
      () =>
        m.part(
          c,
          (t) => {
            const [a, b, s] = [x + i * 0.12 * k, y + i * 0.16 * k, 0.075 * k];
            const line = [v(a + s, b + s, z), v(a - s, b + s, z), v(a + s, b - s, z), v(a - s, b - s, z)];
            pipe(t, line, 0.02 * k, 4);
          },
          { glow: 0.5, casts: false },
        ),
      false,
    );
}

// ---- animals

export interface Critter {
  /** Fur, tummy, inside of the ears, muzzle. */
  c: string;
  belly?: string;
  inner?: string;
  muzzle?: string;
  ear?: 'cat' | 'rabbit' | 'round' | 'floppy' | 'none';
  arms?: 'down' | 'front' | 'up' | 'wave' | 'none';
  sit?: boolean;
  tail?: 'puff' | 'long';
  asleep?: boolean;
  /** Fatter (1.2) or thinner. */
  fat?: number;
  /** Made with zero in the middle of its head (0.21 across half of it), and at its feet. */
  head?: () => void;
  body?: () => void;
}
/** An animal on its hind legs, a metre tall, facing −z. */
export function critter(m: RoomMaker, f: Critter): void {
  const k = f.fat ?? 1;
  const low = f.sit ? 0 : 0.05;
  m.part(
    f.c,
    (t) => {
      lathe(
        t,
        [p(0, low), p(0.15 * k, low), p(0.215 * k, 0.16), p(0.19 * k, 0.35), p(0.12 * k, 0.52), p(0, 0.55)],
        12,
      );
      for (const s of [-1, 1])
        if (f.sit) {
          pipe(t, [v(s * 0.1 * k, 0.08, -0.08), v(s * 0.14 * k, 0.07, -0.33)], [0.078, 0.064], 7);
          ball(t, s * 0.14 * k, 0.1, -0.36, 0.072, 1.15, 8, 4);
        } else ball(t, s * 0.1 * k, 0.05, -0.07, 0.085, 0.62, 8, 4);
      const arms = f.arms ?? 'down';
      if (arms !== 'none')
        for (const s of [-1, 1]) {
          const up = arms === 'up' || (arms === 'wave' && s > 0);
          const to: V3 = up
            ? [s * 0.34 * k, 0.74, -0.06]
            : arms === 'front'
              ? [s * 0.12 * k, 0.33, -0.3]
              : [s * 0.27 * k, 0.2, -0.05];
          const by: V3 = up
            ? [s * 0.34 * k, 0.45, 0]
            : arms === 'front'
              ? [s * 0.3 * k, 0.3, -0.12]
              : [s * 0.25 * k, 0.4, 0];
          pipe(t, bend([s * 0.13 * k, 0.45, 0], by, to, 3), 0.052, 7);
          ball(t, to[0], to[1], to[2], 0.062, 1, 7, 4);
        }
    },
    { gloss: 0.1 },
  );
  if (f.belly) m.part(f.belly, (t) => ball(t, 0, 0.25, -0.08 * k, 0.15 * k, 1.2, 10, 6), matt);
  if (f.tail === 'puff') m.part(f.belly ?? f.c, (t) => ball(t, 0, 0.17, 0.21 * k, 0.085, 1, 8, 5), matt);
  if (f.tail === 'long')
    m.part(f.c, (t) => pipe(t, bend([0, 0.12, 0.14], [0.06, 0.04, 0.46], [0.16, 0.42, 0.4], 5), 0.036, 6));
  f.body?.();
  m.at({ at: [0, 0.71, -0.02] }, () => {
    const ear = f.ear ?? 'round';
    m.part(
      f.c,
      (t) => {
        ball(t, 0, 0, 0, 0.21, 0.94, 14, 8);
        for (const s of [-1, 1]) {
          if (ear === 'cat') lathe(t, [p(0.08, 0.11), p(0, 0.31)], 6, s * 0.12, 0);
          if (ear === 'round') ball(t, s * 0.155, 0.16, 0, 0.078, 1, 8, 5);
          if (ear === 'rabbit')
            pipe(
              t,
              s > 0
                ? [v(0.07, 0.14, 0), v(0.09, 0.34, 0), v(0.1, 0.52, 0.01), v(0.1, 0.59, 0.02)]
                : [v(-0.07, 0.14, 0), v(-0.09, 0.34, 0), v(-0.14, 0.45, -0.02), v(-0.24, 0.44, -0.07)],
              [0.05, 0.068, 0.06, 0.03],
              7,
            );
        }
      },
      { gloss: 0.1 },
    );
    if (ear === 'floppy')
      m.part(`${f.c}-`, (t) => {
        for (const s of [-1, 1])
          pipe(
            t,
            bend([s * 0.13, 0.14, 0], [s * 0.31, 0.16, 0], [s * 0.27, -0.11, -0.03], 4),
            [0.05, 0.07, 0.08, 0.077, 0.05],
            7,
          );
      });
    const inner = f.inner ?? 'icing';
    if (ear === 'round')
      m.part(inner, (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.155, 0.16, -0.036, 0.05, 1, 7, 4);
      });
    if (ear === 'rabbit') m.part(inner, (t) => bx(t, 0.09, 0.22, -0.06, 0.05, 0.26, 0.03, 0.012), matt);
    if (ear === 'cat')
      m.part(inner, (t) => {
        for (const s of [-1, 1])
          facing(
            t,
            [v(s * 0.075, 0.16, -0.058), v(s * 0.165, 0.16, -0.05), v(s * 0.12, 0.26, -0.024)],
            [0, 0.3, -1],
          );
      });
    if (f.muzzle) m.part(f.muzzle, (t) => ball(t, 0, -0.055, -0.155, 0.095, 0.78, 10, 6), matt);
    m.part(
      'ink',
      (t) => ball(t, 0, f.muzzle ? -0.01 : -0.03, f.muzzle ? -0.245 : -0.208, 0.03, 0.8, 7, 4),
      shiny,
    );
    if (f.asleep) dozing(m, 0.05, -0.2, 0.085, 0.036);
    else eyes(m, 0.045, -0.184, 0.082, 0.031);
    m.part('coral', (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.14, -0.03, -0.146, 0.027, 0.7, 6, 3);
    });
    f.head?.();
  });
}

export interface Fowl {
  c: string;
  wing?: string;
  belly?: string;
  beak?: string;
  /** How long its neck is: 0 a robin, 0.3 a goose. */
  neck?: number;
  legs?: number;
  /** On its head, whose middle is zero (0.09 across half of it). */
  head?: () => void;
}
/** A bird on its feet, half a metre tall, facing −z. */
export function fowl(m: RoomMaker, b: Fowl): void {
  const [leg, neck] = [b.legs ?? 0.1, b.neck ?? 0];
  const [hy, hz] = [leg + 0.32 + neck, -0.13 - neck * 0.12];
  m.part(
    b.c,
    (t) => {
      egg(t, [0, leg + 0.14, 0.03], 0.145, 0.14, 0.19);
      ball(t, 0, leg + 0.18, -0.06, 0.115, 1, 9, 5);
      if (neck > 0) pipe(t, [v(0, leg + 0.2, -0.09), v(0, hy - 0.1, -0.14), v(0, hy, hz)], 0.056, 8);
      ball(t, 0, hy, hz, 0.09, 1, 11, 7);
      facing(t, [v(-0.05, leg + 0.18, 0.18), v(0.05, leg + 0.18, 0.18), v(0, leg + 0.24, 0.36)], [0, 1, 0]);
      facing(t, [v(-0.05, leg + 0.18, 0.18), v(0.05, leg + 0.18, 0.18), v(0, leg + 0.24, 0.36)], [0, -1, 0]);
    },
    { gloss: 0.25 },
  );
  if (b.belly) m.part(b.belly, (t) => ball(t, 0, leg + 0.12, -0.05, 0.12, 0.95, 9, 5), { gloss: 0.2 });
  m.part(b.wing ?? `${b.c}-`, (t) => {
    for (const s of [-1, 1]) egg(t, [s * 0.14, leg + 0.17, 0.06], 0.035, 0.08, 0.15, 8, 5);
  });
  m.part(
    b.beak ?? 'marigold',
    (t) => {
      pipe(t, [v(0, hy - 0.005, hz - 0.07), v(0, hy - 0.025, hz - 0.2)], [0.036, 0.008], 6);
      for (const s of [-1, 1]) {
        rod(t, v(s * 0.055, leg + 0.05, 0), v(s * 0.055, 0.012, 0), 0.013, 5);
        bx(t, s * 0.055, 0, -0.03, 0.07, 0.018, 0.1, 0.008);
      }
    },
    { gloss: 0.6 },
  );
  eyes(m, hy + 0.025, hz - 0.074, 0.04, 0.017);
  if (b.head) m.at({ at: [0, hy, hz] }, b.head);
}

/** A mouse sitting up, a quarter of a metre. */
export function mouse(m: RoomMaker, c = 'mist', asleep = false): void {
  m.part(
    c,
    (t) => {
      ball(t, 0, 0.09, 0.01, 0.088, 1.05, 9, 5);
      ball(t, 0, 0.21, -0.03, 0.07, 0.95, 9, 5);
      for (const s of [-1, 1]) {
        ball(t, s * 0.062, 0.275, -0.012, 0.047, 1, 8, 4);
        ball(t, s * 0.045, 0.1, -0.076, 0.021, 1, 6, 3);
      }
    },
    { gloss: 0.1 },
  );
  m.part('icing', (t) => {
    for (const s of [-1, 1]) ball(t, s * 0.062, 0.275, -0.034, 0.031, 1, 7, 4);
    ball(t, 0, 0.195, -0.102, 0.014, 1, 6, 3);
    pipe(t, bend([0, 0.04, 0.08], [0.03, 0.01, 0.24], [0.15, 0.08, 0.24], 4), 0.011, 4);
  });
  if (asleep) dozing(m, 0.222, -0.094, 0.028, 0.014);
  else eyes(m, 0.225, -0.09, 0.028, 0.012);
}

/** A snail on its foot, 0.4 m long, going towards −z. */
export function snail(m: RoomMaker, shell = 'marigold', c = 'butter'): void {
  m.part(
    c,
    (t) => {
      pipe(
        t,
        [v(0, 0.03, 0.24), v(0, 0.045, 0.05), v(0, 0.06, -0.1), v(0, 0.17, -0.2), v(0, 0.22, -0.24)],
        [0.02, 0.055, 0.055, 0.05, 0.056],
        8,
      );
      for (const s of [-1, 1]) rod(t, v(s * 0.025, 0.24, -0.24), v(s * 0.06, 0.36, -0.28), 0.011, 5);
    },
    { gloss: 0.5 },
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.06, 0.37, -0.28, 0.022, 1, 7, 4);
    },
    shiny,
  );
  m.part(
    shell,
    (t) =>
      warp(
        t,
        (q) => drum(q, 0, 0, -0.07, 0.07, 0.15, 16, 0.04),
        (x, y, z) => [y, x + 0.2, z + 0.06],
      ),
    shiny,
  );
  m.part(
    `${shell}-`,
    (t) => {
      for (const s of [-1, 1]) {
        const way = Array.from({ length: 16 }, (_, i) => {
          const [a, r] = [i * 0.75, 0.125 - i * 0.0075];
          return v(s * 0.074, 0.2 + sin(a) * r, 0.06 + cos(a) * r);
        });
        pipe(t, way, 0.013, 4);
      }
    },
    { gloss: 0.6 },
  );
}

// ---- hats

/** A knitted hat with a bobble, to go over something `r` round; its rim at 0. */
export function bobbleHat(m: RoomMaker, r: number, c: string, c2: string, h = r * 1.15): void {
  m.part(c, (t) => dome(t, 0, r * 0.3, 0, r * 1.02, h, 14, 5), matt);
  m.part(
    c2,
    (t) => {
      hoop(t, 0, r * 0.18, 0, r * 0.98, r * 0.17, 14, 6);
      ball(t, 0, r * 0.3 + h + r * 0.2, 0, r * 0.32, 1, 9, 6);
    },
    matt,
  );
}
/** A peaked cap with a badge on it, for a head `r` round, its rim at 0. */
export function peakedCap(m: RoomMaker, r: number, c = 'navy', band = 'tomato'): void {
  m.part(
    c,
    (t) =>
      lathe(t, [p(r, 0), p(r, r * 0.3), p(r * 1.22, r * 0.5), p(r * 1.18, r * 0.62), p(0, r * 0.55)], 16),
    { gloss: 0.3, crease: 40 },
  );
  m.part(band, (t) => drum(t, 0, 0, 0, r * 0.3, r * 1.03, 16, 0.004), { gloss: 0.3 });
  m.part(
    'ink',
    (t) =>
      warp(
        t,
        (q) => drum(q, 0, 0, 0, r * 0.07, r, 14, 0.004),
        (x, y, z) => [x * 0.95, y - z * -0.12, z * 0.62 - r * 0.72],
      ),
    shiny,
  );
  m.part('gold', (t) => badge(t, 0, r * 0.36, -r * 1.06, r * 0.46, 0.02), shiny);
}

// ---- the toys themselves

export interface Tin {
  coat?: string;
  trousers?: string;
  legs?: 1 | 2;
  arms?: 'down' | 'salute' | 'front';
  hat?: 'bearskin' | 'none';
  moustache?: boolean;
  asleep?: boolean;
  /** The round tin foot he stands on. */
  foot?: boolean;
}
/** A tin soldier, 1.35 m to the top of his bearskin, facing −z. */
export function tinSoldier(m: RoomMaker, o: Tin = {}): void {
  const coat = o.coat ?? 'poppy';
  if (o.foot !== false) m.part('leaf', (t) => drum(t, 0, 0, 0, 0.045, 0.25, 18, 0.012), shiny);
  const legs = o.legs === 1 ? [0.06] : [-0.085, 0.085];
  m.part(
    o.trousers ?? 'navy',
    (t) => {
      for (const x of legs) rod(t, v(x, 0.1, 0), v(x, 0.46, 0), 0.072, 8);
    },
    shiny,
  );
  m.part(
    'ink',
    (t) => {
      for (const x of legs) bx(t, x, 0.045, -0.03, 0.15, 0.11, 0.24, 0.03);
    },
    shiny,
  );
  m.part(
    coat,
    (t) => {
      lathe(t, [p(0, 0.4), p(0.19, 0.4), p(0.175, 0.58), p(0.195, 0.78), p(0.1, 0.87), p(0, 0.88)], 12);
      for (const s of [-1, 1]) {
        const up = o.arms === 'salute' && s < 0;
        const way: V3[] = up
          ? [v(s * 0.17, 0.79, 0), v(s * 0.37, 0.8, -0.06), v(s * 0.15, 1.03, -0.13)]
          : o.arms === 'front'
            ? [v(s * 0.17, 0.79, 0), v(s * 0.24, 0.62, -0.06), v(s * 0.1, 0.62, -0.26)]
            : [v(s * 0.17, 0.79, 0), v(s * 0.235, 0.62, 0), v(s * 0.235, 0.48, -0.03)];
        pipe(t, way, [0.062, 0.054, 0.05], 7);
      }
    },
    shiny,
  );
  m.part(
    'snow',
    (t) => {
      for (const s of [-1, 1]) {
        const up = o.arms === 'salute' && s < 0;
        const at: V3 = up
          ? [s * 0.13, 1.05, -0.14]
          : o.arms === 'front'
            ? [s * 0.08, 0.62, -0.29]
            : [s * 0.235, 0.44, -0.03];
        ball(t, ...at, 0.052, 1, 7, 4);
        pipe(t, [v(s * 0.13, 0.82, -0.12), v(0, 0.66, -0.19), v(-s * 0.13, 0.5, -0.165)], 0.02, 4);
      }
      bx(t, 0, 0.44, 0, 0.37, 0.05, 0.37, 0.02);
    },
    { gloss: 0.7 },
  );
  m.part(
    'gold',
    (t) => {
      for (const s of [-1, 1]) dome(t, s * 0.18, 0.8, 0, 0.068, 0.045, 9, 3);
      bx(t, 0, 0.44, -0.19, 0.09, 0.055, 0.03, 0.01);
      if (o.hat !== 'none')
        pipe(t, bend([-0.13, 1.06, -0.05], [0, 0.82, -0.18], [0.13, 1.06, -0.05], 4), 0.011, 4);
    },
    shiny,
  );
  m.part('#f4c7a1', (t) => ball(t, 0, 0.99, 0, 0.135, 1, 12, 7), { gloss: 0.8 });
  if (o.asleep) dozing(m, 1.01, -0.128, 0.05, 0.022);
  else eyes(m, 1.01, -0.122, 0.05, 0.018);
  m.part('coral', (t) => {
    for (const s of [-1, 1]) ball(t, s * 0.085, 0.965, -0.098, 0.022, 0.8, 6, 3);
  });
  if (o.moustache)
    m.part('umber', (t) => {
      for (const s of [-1, 1])
        pipe(
          t,
          bend([0, 0.965, -0.136], [s * 0.05, 0.94, -0.14], [s * 0.095, 0.985, -0.12], 3),
          [0.018, 0.018, 0.013, 0.004],
          5,
        );
    });
  if (o.hat !== 'none')
    m.part(
      'soot',
      (t) =>
        lathe(t, [p(0, 1.05), p(0.14, 1.05), p(0.165, 1.16), p(0.16, 1.3), p(0.11, 1.4), p(0, 1.43)], 12),
      { gloss: 0.35 },
    );
}

/** A wind-up key, its shaft along +z from 0, `s` across its ring. */
export function key(m: RoomMaker, s: number, c = 'brass'): void {
  m.part(
    c,
    (t) => {
      rod(t, v(0, 0, 0), v(0, 0, s * 0.62), s * 0.075, 8);
      for (const q of [-1, 1])
        warp(
          t,
          (u) => hoop(u, 0, 0, 0, s * 0.24, s * 0.075, 12, 5),
          (x, y, z) => [x + q * s * 0.27, z * 1, s * 0.62 - y],
        );
    },
    shiny,
  );
}

export interface TankLook {
  c: string;
  c2?: string;
  /** Daisies painted on it. */
  daisies?: boolean;
  /** A bobble hat on the end of its gun, or a cork in it, or a flower. */
  end?: 'hat' | 'cork' | 'flower';
  hat?: string;
  hat2?: string;
  asleep?: boolean;
  key?: boolean;
}
/** A daisy, flat and facing you, `r` round. */
export function daisy(m: RoomMaker, x: number, y: number, z: number, r: number, c = 'snow', n = 8): void {
  const petal = (t: Tris, a: number, b: number, q: number, at: number, k: number) =>
    facing(
      t,
      round(k, q, a, b).map(([u, w]) => v(u, w, at)),
      [0, 0, -1],
    );
  m.part(c, (t) => around(n, r * 0.62, (a, b) => petal(t, x + a, y + b, r * 0.36, z - 0.006, 6)), flat);
  m.part('sunflower', (t) => petal(t, x, y, r * 0.36, z - 0.013, 8), flat);
}
/** A toy tank with a kind face, 1.5 m long, 1 wide and 0.95 high, facing −z. Its gun is short, fat and has a cork in it. */
export function toyTank(m: RoomMaker, o: TankLook): void {
  const c2 = o.c2 ?? `${o.c}-`;
  // Tracks: a rounded belt either side, five wheels in each.
  for (const s of [-1, 1]) {
    const side = (r: number, z0: number, wide: number, c: string, q: PartOptions) =>
      m.part(
        c,
        (t) =>
          warp(
            t,
            (u) => {
              const line: P2[] = [];
              for (let i = 0; i <= 8; i++)
                line.push(p(0.5 + sin((i / 8) * 3.1416) * r, 0.2 - cos((i / 8) * 3.1416) * r));
              for (let i = 0; i <= 8; i++)
                line.push(p(-0.5 - sin((i / 8) * 3.1416) * r, 0.2 + cos((i / 8) * 3.1416) * r));
              board(u, line, z0, wide, 0.02);
            },
            (x, y, z) => [z * s, y, x * s],
          ),
        q,
      );
    side(0.2, 0.26, 0.24, 'coal', { gloss: 0.5 });
    m.part(
      c2,
      (t) => {
        for (let i = 0; i < 5; i++)
          warp(
            t,
            (q) => drum(q, 0, 0, 0, 0.03, i % 4 ? 0.1 : 0.13, 9, 0),
            (x, y, z) => [s * (0.5 + y), 0.2 + x * s, z - 0.5 + i * 0.25],
          );
      },
      shiny,
    );
  }
  m.part(
    o.c,
    (t) => {
      board(
        t,
        [p(-0.42, 0.2), p(0.42, 0.2), p(0.42, 0.52), p(0.34, 0.6), p(-0.34, 0.6), p(-0.42, 0.52)],
        -0.66,
        1.32,
        0.04,
      );
      lathe(t, [p(0.33, 0.58), p(0.34, 0.72), p(0.27, 0.86), p(0.12, 0.92), p(0, 0.92)], 16, 0, 0.1);
    },
    shiny,
  );
  m.part(c2, (t) => drum(t, 0, 0.16, 0.91, 0.97, 0.13, 14, 0.02), shiny);
  // Its face.
  if (o.asleep) {
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) plate(t, s * 0.24, 0.45, -0.66, 0.085, 0.04, 14);
      },
      shiny,
    );
    dozing(m, 0.46, -0.715, 0.24, 0.05);
  } else {
    m.part(
      'bulb',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.24, 0.45, -0.67, 0.085, 1, 8, 5);
      },
      { gloss: 1, glow: 0.35 },
    );
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.23, 0.45, -0.735, 0.036, 1.15, 7, 4);
      },
      shiny,
    );
  }
  m.part(
    'ink',
    (t) => pipe(t, bend([-0.1, 0.34, -0.665], [0, 0.27, -0.68], [0.1, 0.34, -0.665], 4), 0.014, 4),
    flat,
  );
  // Its gun, which has never been anything but a nose.
  m.part(
    c2,
    (t) => pipe(t, [v(0, 0.75, -0.1), v(0, 0.79, -0.7), v(0, 0.795, -0.74)], [0.075, 0.08, 0.1], 10),
    shiny,
  );
  if (o.end === 'cork')
    m.part('waffle', (t) => pipe(t, [v(0, 0.795, -0.72), v(0, 0.8, -0.86)], [0.07, 0.085], 9), matt);
  if (o.end === 'flower')
    m.at({ at: [0, 0.8, -0.8] }, () => {
      m.part('leaf', (t) => rod(t, v(0, 0, 0.06), v(0, 0.02, -0.08), 0.016, 5));
      daisy(m, 0, 0.02, -0.08, 0.15);
    });
  if (o.end === 'hat')
    m.at({ at: [0, 0.795, -0.62], lean: -90 }, () =>
      bobbleHat(m, 0.115, o.hat ?? 'tomato', o.hat2 ?? 'snow', 0.2),
    );
  if (o.daisies) {
    m.at({ at: [0, 0.7, 0.1] }, () => {
      for (const a of [-50, 50, 130]) m.at({ deg: a }, () => daisy(m, 0, 0.02, -0.335, 0.085));
    });
    m.at({ at: [0, 0, 0] }, () => daisy(m, 0, 0.5, -0.665, 0.07));
  }
  if (o.key)
    m.at({ at: [0, 0.45, 0.64] }, () =>
      m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: 0.5 }, () => key(m, 0.42)),
    );
}

/** One of the town's own faces, always here. `held` turns arms, head and body (degrees, forwards and out). */
export function someone(
  m: RoomMaker,
  build: Build,
  held: Partial<Record<(typeof JOINTS)[number], readonly [number, number]>> = {},
  legs = false,
): void {
  for (const f of figureParts(build)) {
    const name = JOINTS[f.joint]!;
    if (!legs && (name === 'legL' || name === 'legR')) continue;
    const [lean, tip] = held[name] ?? [0, 0];
    const [x, y, z] = PIVOT[name];
    m.at({ at: [x, y, z], lean, tip }, () =>
      m.at({ at: [-x, -y, -z] }, () =>
        m.part(f.part.c, (t) => t.push(...f.part.t), {
          gloss: f.part.gloss,
          glow: f.part.glow,
          casts: f.part.casts,
        }),
      ),
    );
  }
}

// ---- furniture everybody uses

/** A lantern on a hook: low and warm, and it makes a pool of light. Hangs from the ceiling, or stands. */
export const lantern = piece({
  id: 'in_toys_lantern',
  name: 'Lantern',
  shelf: 'lights',
  zero: 'ceiling',
  params: {
    drop: size('How far down', 0.8, 0, 3, 0.05),
    skin: skin('olive'),
    c: skin('bulb', 'Light'),
    power: size('How bright', 1.2, 0.3, 2.5, 0.1),
    s: size('How big', 1.2, 0.6, 3, 0.1),
  },
  build(o, m) {
    m.part('ink', (t) => rod(t, v(0, 0, 0), v(0, -o.drop, 0), 0.012, 4), { casts: false });
    m.at({ at: [0, -o.drop, 0], scale: o.s }, () =>
      m.toy(
        {
          name: 'lantern',
          on: true,
          dusk: true,
          sound: 'click',
          says: ['It’s only shy.', 'That’s better. Or was it?'],
        },
        () => {
          m.part(
            o.skin,
            (t) => {
              hoop(t, 0, -0.02, 0, 0.04, 0.01, 8, 4);
              lathe(t, [p(0.13, -0.13), p(0.12, -0.1), p(0.04, -0.05), p(0, -0.05)], 10);
              drum(t, 0, 0, -0.4, -0.34, 0.13, 10, 0.015);
              around(4, 0.105, (x, z) => rod(t, v(x, -0.36, z), v(x, -0.12, z), 0.01, 4), 0.78);
            },
            { gloss: 0.7 },
          );
          m.part(o.c, (t) => ball(t, 0, -0.235, 0, 0.08, 1.2, 9, 6), { glow: 1.1, casts: false });
          m.lamp([0, -0.3, 0], o.c, o.power, 4.8);
        },
      ),
    );
  },
});

/** A floor a little higher than the floor (up to 0.3 is one step for a walker), round or square. */
export const dais = piece({
  id: 'in_toys_dais',
  name: 'Raised floor',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Width', 3, 0.8, 9, 0.1),
    d: size('Depth', 2, 0.6, 7, 0.1),
    h: size('Height', 0.25, 0.05, 0.3, 0.01),
    skin: skin('wood'),
    rim: skin('trim', 'Edge'),
    round: yes('Round', false),
  },
  build(o, m) {
    if (o.round) {
      m.part(o.skin, (t) => drum(t, 0, 0, 0, o.h, o.w / 2, 36, 0.02), { gloss: 0.4 });
      m.part(o.rim, (t) => hoop(t, 0, o.h - 0.02, 0, o.w / 2, 0.03, 36, 5), shiny);
      const k = o.w * 0.36;
      m.step(-k, k, -k, k, o.h);
      m.step(-o.w / 2.05, o.w / 2.05, -k * 0.5, k * 0.5, o.h);
      m.step(-k * 0.5, k * 0.5, -o.w / 2.05, o.w / 2.05, o.h);
      return;
    }
    const [x, z] = [o.w / 2, o.d / 2];
    m.part(o.skin, (t) => soft(t, -x, x, 0, o.h, -z, z, 0.02, true), { gloss: 0.4 });
    m.part(o.rim, (t) => bx(t, 0, o.h - 0.05, -z, o.w, 0.06, 0.04, 0.015), { gloss: 0.6 });
    m.step(-x, x, -z, z, o.h);
  },
});

const HATS = ['tomato', 'sunflower', 'teal', 'blue', 'flamingo', 'leaf', 'plum'];
/** Bobble hats on hooks, in the order they were knitted. */
export const hatRow = piece({
  id: 'in_toys_hats',
  name: 'Bobble hats on pegs',
  shelf: 'storage',
  zero: 'wall',
  params: { n: count('How many', 5, 2, 9), s: size('How big', 0.17, 0.1, 0.4, 0.01), skin: skin('wood') },
  build(o, m) {
    const step = o.s * 2.6;
    const w = o.n * step;
    m.part(o.skin, (t) => bx(t, 0, -0.06, -0.03, w, 0.12, 0.05, 0.015), half);
    for (let i = 0; i < o.n; i++)
      m.at({ at: [(i - (o.n - 1) / 2) * step, -o.s * 1.6, -o.s * 1.15] }, () =>
        bobbleHat(m, o.s, HATS[i % HATS.length]!, HATS[(i + 3) % HATS.length]!),
      );
  },
});

/** The forces’ star, on a wall, as big as you like. */
export const wallStar = piece({
  id: 'in_toys_star',
  name: 'Star on the wall',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 1, 0.3, 3, 0.1), skin: skin('sunflower'), back: skin('poppy', 'Behind') },
  build(o, m) {
    m.part(o.back, (t) => plate(t, 0, 0, 0, o.s * 0.62, 0.05, 26), half);
    m.part(o.skin, (t) => badge(t, 0, 0, -0.05, o.s, 0.05), shiny);
  },
});

/** What is laid on the floor in one go: a round or a long rug in rings, with a star in it if you like. */
export const starRug = piece({
  id: 'in_toys_rug',
  name: 'Rug with a star',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    r: size('How big', 1.4, 0.5, 4, 0.1),
    a: skin('navy'),
    b: skin('sunflower', 'And'),
    kind: pick('Pattern', ['star', 'rings', 'spiral'], 'star'),
  },
  build(o, m) {
    m.part(o.b, (t) => disc(t, 0, 0.012, 0, o.r, 34), { ...flat, gloss: 0 });
    m.part(o.a, (t) => disc(t, 0, 0.02, 0, o.r * 0.92, 34), { ...flat, gloss: 0 });
    m.part(
      o.b,
      (t) => {
        if (o.kind === 'star') {
          const q = star(5, o.r * 0.7, o.r * 0.29).map(([x, z]) => v(x, 0.028, z));
          for (let i = 0; i < q.length; i++)
            facing(t, [v(0, 0.028, 0), q[i]!, q[(i + 1) % q.length]!], [0, 1, 0]);
        } else if (o.kind === 'rings') {
          ring(t, 0, 0.028, 0, o.r * 0.62, o.r * 0.76, 34);
          ring(t, 0, 0.028, 0, o.r * 0.24, o.r * 0.42, 30);
        } else {
          const way = Array.from({ length: 64 }, (_, i) => {
            const [a, r] = [i * 0.32, (i / 63) * o.r * 0.84];
            return v(cos(a) * r, 0.028, sin(a) * r);
          });
          strip(t, way, o.r * 0.09);
        }
      },
      { ...flat, gloss: 0 },
    );
  },
});
