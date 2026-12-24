import { figureParts, JOINTS, PIVOT, type Build, type Wear } from '../../../../inside/figure';
import { piece, size, skin } from '../../../../inside/furniture';
import type { Motion, PartOptions, RoomMaker } from '../../../../inside/maker';
import type { RoomSound } from '../../../../inside/sounds';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';

/**
 * What the third lot of works and the laboratories (I211 to I223-4) share: shapes that save a line each time, the
 * animals who work there (the small shops' own, `shops/_folk.ts`), belts, and a lamp that makes a pool of light.
 * Everybody faces the street (−z) with their feet at 0.
 */

export const shiny: PartOptions = { gloss: 1 };
export const satin: PartOptions = { gloss: 0.6 };
export const matt: PartOptions = { gloss: 0 };
/** Something painted on something else. */
export const flat: PartOptions = { crease: 0, casts: false, gloss: 0.5 };
/** Something that shines by itself. */
export const lit: PartOptions = { glow: 1, casts: false };
export const glass: PartOptions = { clear: true, gloss: 1, casts: false };

export const TAU = 6.28318;
export const SIDES = [-1, 1] as const;

/** A soft box by the middle of its foot and its size. */
export const bx = (
  t: Tris,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0.03,
): void => soft(t, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, r);
/** The same with square edges: planks, papers, whatever there are many of. */
export const slab = (t: Tris, x: number, y: number, z: number, w: number, h: number, d: number): void =>
  box(t, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2);

/** What `make` makes, its corners moved one by one. */
export function warp(t: Tris, make: (q: Tris) => void, to: (x: number, y: number, z: number) => V3): void {
  const q: Tris = [];
  make(q);
  for (let i = 0; i < q.length; i += 3) t.push(...to(q[i]!, q[i + 1]!, q[i + 2]!));
}
/** A ball longer one way than another. */
export const egg = (
  t: Tris,
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
  n = 10,
  rings = 6,
): void =>
  warp(
    t,
    (q) => ball(q, 0, 0, 0, 1, 1, n, rings),
    (a, b, c) => [x + a * rx, y + b * ry, z + c * rz],
  );
/** A straight rod. */
export const rod = (t: Tris, a: V3, b: V3, r: number, n = 6): void => pipe(t, [a, b], r, n);
/** A round plate standing up and facing you: a dial, a badge, a coin. */
export const plate = (t: Tris, x: number, y: number, z: number, r: number, thick = 0.03, n = 18): void =>
  board(t, round(n, r, x, y), z - thick, thick, Math.min(0.012, thick / 3));
/** A ring standing up and facing you, `r` thick. */
export const loop = (t: Tris, x: number, y: number, z: number, R: number, r: number, n = 20, k = 6): void =>
  warp(
    t,
    (q) => hoop(q, 0, 0, 0, R, r, n, k),
    (a, b, c) => [x + a, y + c, z - b],
  );
/** A flat ring on the floor. */
export function ring(t: Tris, x: number, y: number, z: number, r0: number, r1: number, n = 24): void {
  const [a, b] = [round(n, r0), round(n, r1)];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const at = (q: P2): V3 => v(x + q[0], y, z + q[1]);
    facing(t, [at(a[i]!), at(b[i]!), at(b[j]!), at(a[j]!)], [0, 1, 0]);
  }
}
/** A flat four-sided patch on the floor. */
export const mat = (t: Tris, x0: number, x1: number, z0: number, z1: number, y: number): void =>
  facing(t, [v(x0, y, z0), v(x1, y, z0), v(x1, y, z1), v(x0, y, z1)], [0, 1, 0]);
/** A flat patch of any outline ([x, z]), lying at `y`, fanned from its middle. */
export function patch(t: Tris, q: readonly P2[], y: number): void {
  let [cx, cz] = [0, 0];
  for (const [x, z] of q) [cx, cz] = [cx + x / q.length, cz + z / q.length];
  q.forEach((a, i) => {
    const b = q[(i + 1) % q.length]!;
    facing(t, [v(cx, y, cz), v(a[0], y, a[1]), v(b[0], y, b[1])], [0, 1, 0]);
  });
}
/** A flat chip on something's front: two triangles, for stitches, lines and lights seen from across the room. */
export const chip = (t: Tris, x: number, y: number, z: number, w: number, h: number): void =>
  facing(
    t,
    [v(x - w / 2, y, z), v(x + w / 2, y, z), v(x + w / 2, y + h, z), v(x - w / 2, y + h, z)],
    [0, 0, -1],
  );
/** A line of handwriting nobody can read, on something's front: from x0 to x1, `s` tall. */
export function squiggle(t: Tris, x0: number, x1: number, y: number, z: number, s = 0.03, seed = 0): void {
  const n = Math.max(3, Math.round(Math.abs(x1 - x0) / (s * 1.5)));
  const w = s * 0.24;
  const at = (i: number): P2 =>
    p(x0 + ((x1 - x0) * i) / n, y + (i % 2 ? s * 0.5 : -s * 0.5) * (0.5 + (((i + seed) * 5) % 7) / 9));
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i), at(i + 1)];
    facing(
      t,
      [v(a[0], a[1] - w, z), v(b[0], b[1] - w, z), v(b[0], b[1] + w, z), v(a[0], a[1] + w, z)],
      [0, 0, -1],
    );
  }
}

/** What is made inside is nowhere until its toy is on, and then grows out of `at`. */
export const appears = (m: RoomMaker, at: V3, make: () => void): void =>
  m.move({ k: 'flicker', at, by: 0, rate: 1 }, make);

/** Somebody who is always here: one of the town's own faces. `held` turns arms and head (degrees, forwards and out). */
export function someone(
  m: RoomMaker,
  build: Build,
  held: Partial<Record<(typeof JOINTS)[number], readonly [number, number]>> = {},
  legs = false,
  dye: (c: string) => string = (c) => c,
): void {
  for (const f of figureParts(build)) {
    const name = JOINTS[f.joint]!;
    if (!legs && (name === 'legL' || name === 'legR')) continue;
    const [lean, tip] = held[name] ?? [0, 0];
    const [x, y, z] = PIVOT[name];
    m.at({ at: [x, y, z], lean, tip }, () =>
      m.at({ at: [-x, -y, -z] }, () =>
        m.part(dye(f.part.c), (t) => t.push(...f.part.t), {
          gloss: f.part.gloss,
          glow: f.part.glow,
          casts: f.part.casts,
        }),
      ),
    );
  }
}

/** Eyes shut, and content: two little smiles. */
export const asleep = (m: RoomMaker, y: number, z: number, apart: number, r: number, x = 0): void =>
  m.part(
    'ink',
    (t) => {
      for (const s of SIDES)
        pipe(
          t,
          bend([x + s * apart - r, y, z], [x + s * apart, y - r * 1.2, z], [x + s * apart + r, y, z], 4),
          r * 0.2,
          4,
        );
    },
    { casts: false },
  );

/** A smile, `w` across, on something's front. */
export const smile = (m: RoomMaker, x: number, y: number, z: number, w: number, r = 0.012, c = 'ink'): void =>
  m.part(c, (t) => pipe(t, bend([x - w / 2, y, z], [x, y - w * 0.6, z], [x + w / 2, y, z], 6), r, 4), {
    casts: false,
  });
/** `n` things round a ring: `f(cos, sin, i, angle)`. */
export function around(
  n: number,
  f: (c: number, s: number, i: number, a: number) => void,
  from = 0,
  to = TAU,
): void {
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * i) / (to - from > 6.28 ? n : Math.max(1, n - 1));
    f(cos(a), sin(a), i, a);
  }
}

/** A flat round (or, with `sz`, long) shape lying at `y`, looking up. */
export function disc(t: Tris, x: number, y: number, z: number, r: number, n = 16, sz = 1): void {
  facing(
    t,
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU;
      return v(x + cos(a) * r, y, z + sin(a) * r * sz);
    }),
    [0, 1, 0],
  );
}

/** A spill: a round-cornered blob, looking up. Fanned from its middle, so it may be any star of a shape. */
export function splat(
  t: Tris,
  x: number,
  y: number,
  z: number,
  r: number,
  seed = 1,
  n = 36,
  back = 99,
): void {
  const at = (i: number): V3 => {
    const a = ((i % n) / n) * TAU;
    const q =
      r * (0.8 + 0.13 * sin(a * 3 + seed * 1.7) + 0.1 * sin(a * 5 + seed * 2.9) + 0.06 * sin(a * 7 + seed));
    return v(x + cos(a) * q, y, Math.min(back, z + sin(a) * q * 0.86));
  };
  for (let i = 0; i < n; i++) facing(t, [v(x, y, z), at(i), at(i + 1)], [0, 1, 0]);
}

/** A flat strip along a line on the floor, `w` wide; `take` says which of its stretches, for one with stripes. */
export function strip(t: Tris, way: readonly V3[], w: number, take = (_i: number): boolean => true): void {
  const side = (i: number): V3 => {
    const [a, b] = [way[Math.max(0, i - 1)]!, way[Math.min(way.length - 1, i + 1)]!];
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
    const l = Math.sqrt(dx * dx + dz * dz) || 1;
    return v((-dz / l) * (w / 2), 0, (dx / l) * (w / 2));
  };
  for (let i = 0; i + 1 < way.length; i++) {
    if (!take(i)) continue;
    const [a, b, p0, p1] = [way[i]!, way[i + 1]!, side(i), side(i + 1)];
    facing(
      t,
      [
        v(a[0] + p0[0], a[1], a[2] + p0[2]),
        v(b[0] + p1[0], b[1], b[2] + p1[2]),
        v(b[0] - p1[0], b[1], b[2] - p1[2]),
        v(a[0] - p0[0], a[1], a[2] - p0[2]),
      ],
      [0, 1, 0],
    );
  }
}

/** A ribbon through the air: a strip along points in the x–y plane at depth z, seen from both sides. */
export function ribbon(t: Tris, way: readonly P2[], z: number, w: number): void {
  for (let i = 0; i + 1 < way.length; i++) {
    const [a, b] = [way[i]!, way[i + 1]!];
    const q = [
      v(a[0], a[1], z - w / 2),
      v(b[0], b[1], z - w / 2),
      v(b[0], b[1], z + w / 2),
      v(a[0], a[1], z + w / 2),
    ];
    const n: V3 = [-(b[1] - a[1]), b[0] - a[0], 0];
    facing(t, q, n);
    facing(t, q, [-n[0], -n[1], 0]);
  }
}

/** A bow, tied: two loops, two tails and the knot, flat against z 0 and facing −z. `s` across. */
export function bow(m: RoomMaker, c: string, s: number, tails = 0.7): void {
  m.part(
    c,
    (t) => {
      for (const k of [-1, 1]) {
        const loop: P2[] = [
          p(0, 0),
          p(k * 0.2 * s, 0.17 * s),
          p(k * 0.42 * s, 0.2 * s),
          p(k * 0.5 * s, 0.05 * s),
          p(k * 0.42 * s, -0.1 * s),
          p(k * 0.2 * s, -0.08 * s),
        ];
        board(t, loop, -0.1 * s, 0.1 * s, 0.03 * s);
        if (tails > 0)
          board(
            t,
            [
              p(0, 0.02 * s),
              p(k * 0.13 * s, -0.02 * s),
              p(k * 0.34 * s, -tails * s),
              p(k * 0.22 * s, -tails * 0.88 * s),
              p(k * 0.11 * s, -tails * 1.02 * s),
            ],
            -0.05 * s,
            0.05 * s,
            0,
          );
      }
    },
    { gloss: 0.7, crease: 30 },
  );
  m.part(`${c}-`, (t) => {
    for (const k of [-1, 1])
      board(
        t,
        [
          p(k * 0.12 * s, 0.05 * s),
          p(k * 0.38 * s, 0.1 * s),
          p(k * 0.38 * s, -0.01 * s),
          p(k * 0.14 * s, -0.01 * s),
        ],
        -0.105 * s,
        0.01,
      );
  });
  m.part(`${c}+`, (t) => soft(t, -0.08 * s, 0.08 * s, -0.07 * s, 0.09 * s, -0.15 * s, 0, 0.03 * s), {
    gloss: 0.7,
  });
}

/** Two eyes, looking along −z: whites and pupils, `gap` from the middle. `lid`: a colour to half close them with. */
export function eyes(
  m: RoomMaker,
  x: number,
  y: number,
  z: number,
  gap: number,
  r: number,
  lid?: string,
): void {
  m.part(
    'snow',
    (t) => {
      for (const s of [-1, 1]) ball(t, x + s * gap, y, z, r, 1.1, 9, 5);
    },
    shiny,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, x + s * gap * 0.94, y - r * 0.08, z - r * 0.62, r * 0.5, 1.15, 7, 4);
    },
    shiny,
  );
  if (lid)
    m.part(lid, (t) => {
      for (const s of [-1, 1]) ball(t, x + s * gap, y + r * 0.42, z - r * 0.05, r * 1.06, 0.8, 9, 5);
    });
}

export interface Folk {
  /** Fur, tummy, inside of the ears, muzzle, nose. */
  c: string;
  belly?: string;
  ear?: 'cat' | 'rabbit' | 'round' | 'floppy' | 'small' | 'none';
  inner?: string;
  muzzle?: string;
  nose?: string;
  /** Where the arms are. */
  arms?: 'down' | 'front' | 'up' | 'wave' | 'none';
  sit?: boolean;
  tail?: 'puff' | 'long' | 'none';
  asleep?: boolean;
  /** Fatter (1.2) or thinner. */
  fat?: number;
  feet?: string;
  /** What goes on the head, made with its zero in the middle of the head (radius 0.21), and on the body. */
  head?: () => void;
  body?: () => void;
  /** The head nods, turns, or tilts. */
  nods?: Motion;
}

/** The middle of a folk's head, for what is worn or held near it. */
export const HEAD: V3 = [0, 0.7, -0.02];

/**
 * An animal on its hind legs, a metre tall and as round as the people of the town, facing −z. Who it is comes from
 * its ears, its muzzle and what it wears.
 */
export function folk(m: RoomMaker, f: Folk): void {
  const k = f.fat ?? 1;
  const low = f.sit ? -0.02 : 0.05;
  m.part(
    f.c,
    (t) =>
      lathe(
        t,
        [p(0, low), p(0.15 * k, low), p(0.21 * k, 0.15), p(0.195 * k, 0.33), p(0.13 * k, 0.5), p(0, 0.55)],
        12,
      ),
    { gloss: 0.12 },
  );
  if (f.belly) m.part(f.belly, (t) => ball(t, 0, 0.25, -0.075 * k, 0.15 * k, 1.2, 10, 6), { gloss: 0.1 });
  m.part(f.feet ?? f.c, (t) => {
    for (const s of [-1, 1])
      if (f.sit) {
        pipe(t, [v(s * 0.1 * k, 0.08, -0.1), v(s * 0.13 * k, 0.07, -0.34)], [0.075, 0.062], 7);
        ball(t, s * 0.13 * k, 0.1, -0.37, 0.07, 1.15, 8, 4);
      } else ball(t, s * 0.1 * k, 0.045, -0.07, 0.08, 0.6, 8, 4);
  });
  const arms = f.arms ?? 'down';
  if (arms !== 'none')
    m.part(f.c, (t) => {
      for (const s of [-1, 1]) {
        const from = v(s * 0.13 * k, 0.44, 0);
        const up = arms === 'up' || (arms === 'wave' && s > 0);
        const to = up
          ? v(s * 0.33 * k, 0.72, -0.05)
          : arms === 'front'
            ? v(s * 0.13 * k, 0.33, -0.3)
            : v(s * 0.27 * k, 0.2, -0.04);
        const by = up
          ? v(s * 0.33 * k, 0.45, 0)
          : arms === 'front'
            ? v(s * 0.3 * k, 0.3, -0.12)
            : v(s * 0.25 * k, 0.4, 0);
        pipe(t, bend(from, by, to, 3), [0.055, 0.052, 0.048, 0.055], 7);
        ball(t, to[0], to[1], to[2], 0.06, 1, 7, 4);
      }
    });
  if (f.tail === 'puff') m.part(f.belly ?? f.c, (t) => ball(t, 0, 0.16, 0.2 * k, 0.085, 1, 8, 5), matt);
  if (f.tail === 'long')
    m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0.16], by: 0.3, every: 2.8 }, () =>
      m.part(f.c, (t) =>
        pipe(
          t,
          bend([0, 0.12, 0.14], [0.05, 0.05, 0.42], [0.14, 0.42, 0.4], 5),
          [0.04, 0.036, 0.03, 0.026],
          6,
        ),
      ),
    );
  f.body?.();
  const face = () =>
    m.at({ at: HEAD }, () => {
      m.part(f.c, (t) => ball(t, 0, 0, 0, 0.21, 0.94, 14, 8), { gloss: 0.12 });
      const ear = f.ear ?? 'round';
      const inner = f.inner ?? 'icing';
      if (ear === 'cat') {
        m.part(f.c, (t) => {
          for (const s of [-1, 1]) lathe(t, [p(0.075, 0.12), p(0, 0.3)], 6, s * 0.12, 0);
        });
        m.part(inner, (t) => {
          for (const s of [-1, 1])
            facing(
              t,
              [v(s * 0.075, 0.16, -0.055), v(s * 0.165, 0.16, -0.05), v(s * 0.12, 0.26, -0.022)],
              [0, 0.3, -1],
            );
        });
      } else if (ear === 'rabbit') {
        m.part(f.c, (t) => {
          pipe(
            t,
            [v(0.07, 0.15, 0), v(0.09, 0.34, 0), v(0.1, 0.5, 0.01), v(0.1, 0.57, 0.02)],
            [0.05, 0.066, 0.058, 0.03],
            7,
          );
          pipe(
            t,
            [v(-0.07, 0.15, 0), v(-0.09, 0.34, 0), v(-0.13, 0.44, -0.02), v(-0.22, 0.45, -0.06)],
            [0.05, 0.066, 0.058, 0.03],
            7,
          );
        });
        m.part(inner, (t) => soft(t, 0.068, 0.112, 0.22, 0.47, -0.074, -0.05, 0.02), matt);
      } else if (ear === 'floppy')
        m.part(`${f.c}-`, (t) => {
          for (const s of [-1, 1])
            pipe(
              t,
              bend([s * 0.13, 0.14, 0], [s * 0.3, 0.16, 0], [s * 0.27, -0.1, -0.03], 4),
              [0.05, 0.07, 0.078, 0.075, 0.05],
              7,
            );
        });
      else if (ear === 'round') {
        m.part(f.c, (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.15, 0.16, 0, 0.075, 1, 8, 5);
        });
        m.part(inner, (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.15, 0.16, -0.035, 0.05, 1, 7, 4);
        });
      } else if (ear === 'small')
        m.part(f.c, (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.17, 0.11, 0, 0.045, 1.1, 7, 4);
        });
      if (f.muzzle) m.part(f.muzzle, (t) => ball(t, 0, -0.055, -0.155, 0.095, 0.78, 10, 6), { gloss: 0.1 });
      m.part(
        f.nose ?? 'ink',
        (t) => ball(t, 0, f.muzzle ? -0.01 : -0.03, f.muzzle ? -0.245 : -0.208, 0.028, 0.8, 7, 4),
        shiny,
      );
      if (f.asleep)
        m.part('ink', (t) => {
          for (const s of [-1, 1])
            soft(t, s * 0.08 - 0.032, s * 0.08 + 0.032, 0.035, 0.049, -0.206, -0.185, 0.005);
        });
      else {
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1]) ball(t, s * 0.08, 0.045, -0.182, 0.03, 1.3, 8, 5);
          },
          shiny,
        );
        m.part('snow', (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.08 + 0.01, 0.062, -0.209, 0.009, 1, 5, 3);
        });
      }
      m.part('coral', (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.135, -0.03, -0.148, 0.026, 0.7, 6, 3);
      });
      f.head?.();
    });
  if (f.nods) m.move(f.nods, face, false);
  else face();
}

export interface Bird {
  c: string;
  wing?: string;
  belly?: string;
  beak?: string;
  /** How long its neck is: 0 a robin, 0.3 a goose. */
  neck?: number;
  /** A tail this long. */
  tail?: number;
  tailC?: string;
  crest?: string;
  legs?: number;
  flat?: boolean;
  /** On its head, whose middle is zero (radius 0.085). */
  head?: () => void;
}

/** A bird on its feet, about 0.5 m from beak to tail, facing −z. */
export function bird(m: RoomMaker, b: Bird): void {
  const leg = b.legs ?? 0.1;
  const neck = b.neck ?? 0;
  const [hy, hz] = [leg + 0.3 + neck, -0.13 - neck * 0.12];
  m.part(
    b.c,
    (t) => {
      ball(t, 0, leg + 0.13, 0.02, 0.15, 0.92, 12, 7);
      ball(t, 0, leg + 0.17, -0.06, 0.115, 1, 10, 6);
      if (neck > 0)
        pipe(t, [v(0, leg + 0.2, -0.09), v(0, hy - 0.12, -0.14), v(0, hy, hz)], [0.09, 0.055, 0.06], 8);
    },
    { gloss: 0.25 },
  );
  if (b.belly) m.part(b.belly, (t) => ball(t, 0, leg + 0.11, -0.045, 0.125, 0.92, 10, 6), { gloss: 0.2 });
  m.part(b.wing ?? `${b.c}-`, (t) => {
    for (const s of [-1, 1])
      m.at({}, () =>
        pipe(
          t,
          [v(s * 0.13, leg + 0.2, -0.05), v(s * 0.158, leg + 0.13, 0.08), v(s * 0.1, leg + 0.1, 0.25)],
          [0.05, 0.062, 0.012],
          7,
        ),
      );
  });
  const long = b.tail ?? 0.14;
  m.part(b.tailC ?? b.wing ?? `${b.c}-`, (t) =>
    facing2(t, [
      v(-0.045, leg + 0.15, 0.13),
      v(0.045, leg + 0.15, 0.13),
      v(0.075, leg + 0.13 - long * 0.35, 0.13 + long),
      v(-0.075, leg + 0.13 - long * 0.35, 0.13 + long),
    ]),
  );
  m.part(
    b.beak ?? 'marigold',
    (t) => {
      const wide = b.flat ? 0.05 : 0.032;
      const out = b.flat ? 0.13 : 0.1;
      facing(
        t,
        [v(-wide, hy, hz - 0.07), v(wide, hy, hz - 0.07), v(0, hy - 0.015, hz - 0.07 - out)],
        [0, 1, 0],
      );
      facing(
        t,
        [v(-wide, hy, hz - 0.07), v(0, hy - 0.04, hz - 0.06), v(0, hy - 0.015, hz - 0.07 - out)],
        [-1, -0.4, 0],
      );
      facing(
        t,
        [v(wide, hy, hz - 0.07), v(0, hy - 0.04, hz - 0.06), v(0, hy - 0.015, hz - 0.07 - out)],
        [1, -0.4, 0],
      );
      for (const s of [-1, 1]) {
        pipe(t, [v(s * 0.055, leg + 0.04, 0), v(s * 0.055, 0.012, 0)], 0.012, 5);
        soft(t, s * 0.055 - 0.035, s * 0.055 + 0.035, 0, 0.018, -0.08, 0.02, 0.008);
      }
    },
    { gloss: 0.6 },
  );
  m.at({ at: [0, hy, hz] }, () => {
    m.part(b.c, (t) => ball(t, 0, 0.015, 0, 0.085, 1, 11, 7), { gloss: 0.25 });
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.045, 0.035, -0.058, 0.023, 1.1, 7, 4);
      },
      shiny,
    );
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.046, 0.034, -0.073, 0.013, 1.1, 6, 3);
      },
      shiny,
    );
    if (b.crest)
      m.part(b.crest, (t) => {
        for (const [i, a] of [-0.05, 0, 0.05].entries())
          pipe(
            t,
            bend([0, 0.08, 0], [a * 0.4, 0.17, 0.0], [a * 1.6, 0.18 + (i % 2) * 0.03, 0.06], 3),
            [0.02, 0.018, 0.008],
            5,
          );
      });
    b.head?.();
  });
}

/** A face to be seen from both sides. */
export function facing2(t: Tris, ring: readonly V3[]): void {
  const [a, b, c] = [ring[0]!, ring[1]!, ring[2]!];
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [wx, wy, wz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = v(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx);
  facing(t, ring, n);
  facing(t, ring, v(-n[0], -n[1], -n[2]));
}

/** A mouse, a hand high, sitting up. */
export function mouse(m: RoomMaker, c = 'mist', s = 1): void {
  m.at({ scale: s }, () => {
    m.part(
      c,
      (t) => {
        ball(t, 0, 0.09, 0.01, 0.085, 1.05, 9, 5);
        ball(t, 0, 0.2, -0.03, 0.068, 0.95, 9, 5);
        for (const k of [-1, 1]) {
          ball(t, k * 0.06, 0.262, -0.015, 0.045, 1, 8, 4);
          ball(t, k * 0.045, 0.1, -0.075, 0.02, 1, 6, 3);
        }
      },
      { gloss: 0.15 },
    );
    m.part('icing', (t) => {
      for (const k of [-1, 1]) ball(t, k * 0.06, 0.262, -0.036, 0.03, 1, 7, 3);
      ball(t, 0, 0.19, -0.1, 0.014, 1, 5, 3);
      pipe(t, bend([0, 0.03, 0.08], [0.16, 0.0, 0.18], [0.2, 0.12, 0.08], 4), 0.011, 4);
    });
    m.part(
      'ink',
      (t) => {
        for (const k of [-1, 1]) ball(t, k * 0.028, 0.215, -0.09, 0.011, 1.1, 5, 3);
      },
      shiny,
    );
  });
}

/** Glasses, in front of a folk's eyes (made at the middle of the head). */
export function glasses(m: RoomMaker, c = 'ink', dark = false): void {
  m.part(
    c,
    (t) => {
      for (const s of [-1, 1]) {
        const ring = Array.from({ length: 11 }, (_, i) =>
          v(s * 0.082 + cos((i / 10) * TAU) * 0.062, 0.045 + sin((i / 10) * TAU) * 0.058, -0.224),
        );
        pipe(t, ring, 0.011, 5);
        pipe(t, [v(s * 0.144, 0.05, -0.215), v(s * 0.205, 0.06, -0.03)], 0.01, 4);
      }
      pipe(t, [v(-0.022, 0.05, -0.23), v(0.022, 0.05, -0.23)], 0.01, 4);
    },
    shiny,
  );
  if (dark)
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) board(t, round(10, 0.058, s * 0.082, 0.045), -0.228, 0.008);
      },
      shiny,
    );
}

/** A bow tie, under a folk's chin (made at its feet). */
export function bowTie(m: RoomMaker, c = 'tomato', y = 0.5, z = -0.165): void {
  m.at({ at: [0, y, z] }, () => bow(m, c, 0.22, 0));
}

/** A round hat with a brim. */
export function hat(
  m: RoomMaker,
  c: string,
  band: string,
  y = 0.15,
  r = 0.24,
  tall = 0.17,
  top = 0.13,
): void {
  m.part(c, (t) => {
    drum(t, 0, 0, y, y + 0.025, r, 16, 0.01);
    drum(t, 0, 0, y + 0.02, y + tall, top, 14, 0.03, top * 1.04);
  });
  m.part(band, (t) => lathe(t, [p(top + 0.006, y + 0.022), p(top + 0.008, y + 0.07)], 14));
}

/**
 * A long thing lying along x: its outline in [z, y] (front, over the top, to the back), drawn out through stations
 * [x, how much of its depth, how much of its height], its ends closed.
 */
export function drawn(
  t: Tris,
  outline: readonly P2[],
  stations: readonly (readonly [number, number, number])[],
): void {
  const rings = stations.map(([x, kz, ky]) => outline.map(([z, y]) => v(x, y * ky, z * kz)));
  const n = outline.length;
  for (let j = 0; j + 1 < rings.length; j++) {
    const [a, b] = [rings[j]!, rings[j + 1]!];
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      tri4(t, a[i]!, a[k]!, b[k]!, b[i]!);
    }
  }
  const end = (r: readonly V3[], d: V3) => {
    const mid = r.reduce((s, q) => v(s[0] + q[0] / n, s[1] + q[1] / n, s[2] + q[2] / n), v(0, 0, 0));
    r.forEach((q, i) => facing(t, [mid, q, r[(i + 1) % n]!], d));
  };
  end(rings[0]!, [-1, 0, 0]);
  end(rings[rings.length - 1]!, [1, 0, 0]);
}
/** Two triangles, wound as they are given (stations run towards +x, outlines from the front over the top). */
function tri4(t: Tris, a: V3, b: V3, c: V3, d: V3): void {
  t.push(...a, ...b, ...c, ...a, ...c, ...d);
}

/** One of the town's own faces, by number: skin, hair, cut, hat, shirt, glasses. */
const FOLK: [number, number, number, number, number, boolean][] = [
  [1, 5, 0, 5, 0, false],
  [3, 0, 3, 0, 2, true],
  [0, 3, 4, 0, 3, false],
  [4, 0, 2, 6, 5, false],
  [2, 6, 6, 0, 1, true],
  [0, 4, 1, 7, 6, false],
];
export const townie = (i: number, wear: Wear = 'overalls', age = 40): Build => {
  const [s, hair, cut, hat, shirt, glasses] = FOLK[i % FOLK.length]!;
  return { face: { skin: s, hair, cut, hat, shirt, glasses }, age, wear };
};

// ---- belts

export interface BeltOptions {
  w: number;
  h?: number;
  d?: number;
  skin?: string;
  /** Seconds from one end to the other. */
  slow?: number;
  n: number;
  name?: string;
  sound?: RoomSound;
  says?: string[];
}
/**
 * A belt along x, `w` long, that never stops (unless it is tapped); it runs from −x to +x, right to left in the
 * picture. `make(i)` makes what rides on it, its foot at 0.
 */
export function beltOf(m: RoomMaker, o: BeltOptions, make: (i: number) => void): void {
  const { w, h = 0.66, d = 0.66, skin: c = 'one', slow = 14 } = o;
  const z = d / 2;
  m.part(
    c,
    (t) => {
      for (const s of [-1, 1])
        soft(t, -w / 2, w / 2, h - 0.15, h + 0.04, s * z - 0.035, s * z + 0.035, 0.016);
      const n = Math.max(2, Math.round(w / 1.5) + 1);
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + 0.16 + (i * (w - 0.32)) / (n - 1);
        for (const s of [-1, 1])
          soft(t, x - 0.05, x + 0.05, 0, h - 0.1, s * (z - 0.05) - 0.05, s * (z - 0.05) + 0.05, 0.015, true);
      }
    },
    { gloss: 0.7 },
  );
  m.toy(
    { name: o.name ?? 'belt', on: true, sound: o.sound ?? 'belt', says: o.says ?? ['Mind your sleeves.'] },
    () => {
      m.part(
        'rubber',
        (t) => {
          box(t, -w / 2 + 0.05, w / 2 - 0.05, h - 0.03, h, -z + 0.03, z - 0.03, ['y-']);
          for (const s of [-1, 1])
            pipe(
              t,
              [v(s * (w / 2 - 0.05), h - 0.06, -z + 0.03), v(s * (w / 2 - 0.05), h - 0.06, z - 0.03)],
              0.06,
              9,
            );
        },
        { crease: 30 },
      );
      const lines = Math.max(3, Math.round(w / 0.55));
      for (let i = 0; i < lines; i++)
        m.move({ k: 'ride', way: [w - 0.16, 0, 0], every: slow, phase: i / lines }, () =>
          m.part(
            'gunmetal',
            (t) => box(t, -w / 2 + 0.06, -w / 2 + 0.1, h, h + 0.005, -z + 0.05, z - 0.05, ['y-', 'z-', 'z+']),
            flat,
          ),
        );
      for (let i = 0; i < o.n; i++)
        m.move({ k: 'ride', way: [w - 0.5, 0, 0], every: slow, phase: i / o.n }, () =>
          m.at({ at: [-w / 2 + 0.25, h + 0.005, 0] }, () => make(i)),
        );
    },
  );
  m.solid(-w / 2, w / 2, -z - 0.03, z + 0.03, h);
}

// ---- light

/** A factory lamp: an enamel shade as wide as a tray and a pool of light under it. */
export const lamp = piece({
  id: 'in_w3_lamp',
  name: 'Factory lamp',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: {
    drop: size('How far down', 0.8, 0.2, 2.6, 0.05),
    skin: skin('two'),
    r: size('How wide', 0.36, 0.2, 0.8, 0.02),
    power: size('How bright', 1.5, 0.3, 3, 0.1),
    reach: size('How far it shines', 6, 2, 9, 0.5),
    c: skin('bulb', 'Its light'),
  },
  build(o, m) {
    const [y, r] = [-o.drop, o.r];
    m.part('ink', (t) => pipe(t, [v(0, 0, 0), v(0, y + r * 0.5, 0)], 0.012, 4), { casts: false });
    m.toy({ name: 'lamp', sound: 'click', dusk: true, says: [] }, () => {
      m.part(
        o.skin,
        (t) =>
          lathe(
            t,
            [
              p(r, y - r * 0.3),
              p(r * 1.04, y - r * 0.24),
              p(r * 0.72, y + r * 0.05),
              p(r * 0.3, y + r * 0.3),
              p(r * 0.2, y + r * 0.56),
              p(0, y + r * 0.6),
            ],
            18,
          ),
        { gloss: 0.9 },
      );
      m.part(
        'cream2',
        (t) =>
          lathe(t, [p(0, y + r * 0.2), p(r * 0.3, y + r * 0.2), p(r * 0.7, y), p(r * 0.99, y - r * 0.3)], 18),
        { glow: 0.8, casts: false },
      );
      m.part(o.c, (t) => ball(t, 0, y - r * 0.12, 0, r * 0.26, 1, 9, 6), lit);
      m.lamp([0, y - r * 0.9, 0], o.c, o.power, o.reach);
    });
  },
});
