import { figureParts, JOINTS, PIVOT, type Build } from '../../../../inside/figure';
import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import type { Motion, RoomMaker } from '../../../../inside/maker';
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
 * What the first lot of office towers share: things that happen one after another when they are tapped (`during`,
 * `except`), the animals who work there, their typewriters, and a few shapes.
 */

export const shiny = { gloss: 1 } as const;
export const satin = { gloss: 0.6 } as const;
export const matt = { gloss: 0 } as const;
/** Something painted on something else. */
export const flat = { crease: 0, casts: false, gloss: 0.4 } as const;
export const lit = { glow: 1, casts: false } as const;
export const TAU = 6.28318;

// ---- one thing after another

/** How far what isn't to be seen just now is put out of the way: over everybody's heads and out of the picture. */
const AWAY = 60;

/**
 * Seen only from `t0` to `t1` seconds after its toy was tapped (to the end, and until the next tap, if `t1` is later
 * than the toy goes on for). A `ride` jumps back once every `T`: two of them, the one against the other, are a step up
 * and a step down again; the third, too slow to be seen moving, holds what they leave over.
 */
export const during = (m: RoomMaker, t0: number, t1: number, make: () => void, T = 60): void =>
  window(m, 1 - t0 / T, 1 - t1 / T, 1 - (t1 - t0) / T, make, T);
/** Always seen, but not from `t0` to `t1`. */
export const except = (m: RoomMaker, t0: number, t1: number, make: () => void, T = 60): void =>
  window(m, 1 - t1 / T, 1 - t0 / T, (t1 - t0) / T, make, T);
function window(m: RoomMaker, up: number, down: number, held: number, make: () => void, T: number): void {
  m.move({ k: 'ride', way: [0, AWAY, 0], every: 1e9, phase: held }, () =>
    m.move({ k: 'ride', way: [0, AWAY, 0], every: T, phase: up }, () =>
      m.move({ k: 'ride', way: [0, -AWAY, 0], every: T, phase: down }, make),
    ),
  );
}
/** From `t0` to `t1`, and all that time on its way along `way`. */
export const passing = (m: RoomMaker, t0: number, t1: number, way: V3, make: () => void): void =>
  during(m, t0, t1 - 0.02, () =>
    m.move({ k: 'ride', way, every: t1 - t0, phase: 1 - ((t0 / (t1 - t0)) % 1) }, make),
  );
/** What is made inside is seen `by` from where it is made: for what comes from beyond the walls, which nothing may be made in. */
export const beside = (m: RoomMaker, by: V3, make: () => void): void =>
  m.move({ k: 'ride', way: [by[0] * 2, by[1] * 2, by[2] * 2], every: 1e9, phase: 0.5 }, make);
/** What is made inside grows out of `at` when its toy goes on, and is gone when it goes off. */
export const appears = (m: RoomMaker, at: V3, make: () => void): void =>
  m.move({ k: 'flicker', at, by: 0, rate: 1 }, make);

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

/** A flat strip along a line on the floor, `w` wide. */
export function strip(t: Tris, way: readonly V3[], w: number): void {
  const side = (i: number): V3 => {
    const [a, b] = [way[Math.max(0, i - 1)]!, way[Math.min(way.length - 1, i + 1)]!];
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
    const l = Math.sqrt(dx * dx + dz * dz) || 1;
    return v((-dz / l) * (w / 2), 0, (dx / l) * (w / 2));
  };
  for (let i = 0; i + 1 < way.length; i++) {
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

/** A line of handwriting nobody can read, on a wall: from x0 to x1, `s` tall. */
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

/** The same, lying on a table or the floor. */
export function scribble(t: Tris, x0: number, x1: number, z: number, y: number, s = 0.03, seed = 0): void {
  const n = Math.max(3, Math.round(Math.abs(x1 - x0) / (s * 1.5)));
  const w = s * 0.24;
  const at = (i: number): P2 =>
    p(x0 + ((x1 - x0) * i) / n, z + (i % 2 ? s * 0.5 : -s * 0.5) * (0.5 + (((i + seed) * 5) % 7) / 9));
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i), at(i + 1)];
    facing(
      t,
      [v(a[0], y, a[1] - w), v(b[0], y, b[1] - w), v(b[0], y, b[1] + w), v(a[0], y, a[1] + w)],
      [0, 1, 0],
    );
  }
}

/** A striped rope between two gold posts, for what is only to be looked at. */
export const rope = piece({
  id: 'in_tower_rope',
  name: 'Rope and posts',
  shelf: 'walls',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 1.4, 0.6, 5, 0.1), n: count('Posts', 2, 2, 6), skin: skin('tomato') },
  build(o, m) {
    const x = (i: number) => -o.w / 2 + (i * o.w) / (o.n - 1);
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          drum(t, x(i), 0, 0, 0.05, 0.14, 12, 0.015);
          pipe(t, [v(x(i), 0.04, 0), v(x(i), 0.78, 0)], 0.026, 7);
          ball(t, x(i), 0.83, 0, 0.055, 1, 8, 5);
        }
      },
      shiny,
    );
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i + 1 < o.n; i++)
          pipe(t, bend([x(i), 0.72, 0], [(x(i) + x(i + 1)) / 2, 0.32, 0], [x(i + 1), 0.72, 0], 6), 0.032, 6);
      },
      { gloss: 0.2 },
    );
    m.solid(-o.w / 2 - 0.1, o.w / 2 + 0.1, -0.07, 0.07, 0.8);
  },
});

/** Somebody who is always here: one of the town's own faces. `held` turns arms and head (degrees, forwards and out). */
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
    const make = () =>
      m.at({ at: [-x, -y, -z] }, () =>
        m.part(f.part.c, (t) => t.push(...f.part.t), {
          gloss: f.part.gloss,
          glow: f.part.glow,
          casts: f.part.casts,
        }),
      );
    m.at({ at: [x, y, z], lean, tip }, make);
  }
}

// ---- shapes

/** Made with the toy, but not a part of what a finger has to hit: a picture on the wall that a key in the floor lights. */
export function offside(m: RoomMaker, make: () => void): void {
  const box = m.toys.at(-1)?.box;
  const [min, max] = [[...(box?.min ?? [])], [...(box?.max ?? [])]];
  make();
  if (box) [box.min, box.max] = [min as V3, max as V3];
}

const BARS: readonly (readonly [number, number, boolean])[] = [
  // a to g of a pocket calculator's figure: across and up, −1 to 1, and whether it lies down.
  [0, 1, true],
  [1, 0.5, false],
  [1, -0.5, false],
  [0, -1, true],
  [-1, -0.5, false],
  [-1, 0.5, false],
  [0, 0, true],
];
const FIGURES = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
/** A figure as calculators write them, `s` high and `w` wide: `at` puts a point (right, up) where it belongs. */
export function figure(
  t: Tris,
  n: number,
  s: number,
  at: (right: number, up: number) => V3,
  look: V3,
  w = s * 0.52,
): void {
  const q = s * 0.075;
  for (const k of FIGURES[n]!) {
    const [x, y, lies] = BARS[k.charCodeAt(0) - 97]!;
    const [cx, cy] = [x * (w / 2 - q), y * (s / 2 - q)];
    const l = (lies ? w / 2 - q : s / 4 - q / 2) - s * 0.02;
    const ring: P2[] = [p(-l, 0), p(-l + q, q), p(l - q, q), p(l, 0), p(l - q, -q), p(-l + q, -q)];
    facing(
      t,
      ring.map(([a, b]) => (lies ? at(cx + a, cy + b) : at(cx + b, cy + a))),
      look,
    );
  }
}

/** A rubber duck, 1 m from the floor to the top of its head, looking along −z. */
export function duck(m: RoomMaker, s = 1, c = 'sunflower', head?: () => void): void {
  m.at({ scale: s }, () => {
    m.part(
      c,
      (t) => {
        lathe(
          t,
          [p(0, 0), p(0.26, 0), p(0.37, 0.13), p(0.38, 0.27), p(0.29, 0.42), p(0.14, 0.5), p(0, 0.51)],
          16,
          0,
          0.04,
        );
        pipe(t, [v(0, 0.3, 0.3), v(0, 0.42, 0.44), v(0, 0.58, 0.52)], [0.2, 0.13, 0.03], 9);
        ball(t, 0, 0.73, -0.1, 0.25, 1, 15, 9);
      },
      shiny,
    );
    m.part(
      `${c}-`,
      (t) => {
        for (const k of [-1, 1])
          pipe(
            t,
            [v(k * 0.33, 0.33, -0.08), v(k * 0.4, 0.29, 0.1), v(k * 0.34, 0.42, 0.34)],
            [0.07, 0.1, 0.02],
            8,
          );
      },
      shiny,
    );
    m.part(
      'marigold',
      (t) => {
        ball(t, 0, 0.7, -0.37, 0.115, 0.42, 12, 5);
        ball(t, 0, 0.665, -0.355, 0.09, 0.36, 10, 4);
      },
      shiny,
    );
    m.at({ at: [0, 0.73, -0.1] }, () => {
      m.part(
        'ink',
        (t) => {
          for (const k of [-1, 1]) ball(t, k * 0.115, 0.07, -0.21, 0.036, 1.2, 8, 5);
        },
        shiny,
      );
      m.part('snow', (t) => {
        for (const k of [-1, 1]) ball(t, k * 0.115 + 0.012, 0.088, -0.241, 0.012, 1, 5, 3);
      });
      head?.();
    });
  });
}

/** A smile: a bent line `w` across, its ends at `y`, facing −z at depth `z`. */
export const smile = (t: Tris, x: number, y: number, z: number, w: number, r = w * 0.09, deep = 0.45): void =>
  pipe(t, bend([x - w / 2, y, z], [x, y - w * deep * 1.7, z], [x + w / 2, y, z], 6), r, 5);

/** A cloud: puffs in a heap, `w` across, its flat foot at 0. */
export function cloud(t: Tris, w: number, z = 0): void {
  for (const [x, y, r] of [
    [-0.32, 0.1, 0.15],
    [-0.13, 0.2, 0.2],
    [0.12, 0.23, 0.22],
    [0.32, 0.12, 0.16],
    [0, 0.09, 0.17],
  ] as const)
    ball(t, x * w, y * w, z, r * w, 0.9, 11, 7);
}

/** A lamp big enough for an office: its light falls in a pool that reaches the walls. */
export const bigLamp = piece({
  id: 'in_tower_lamp',
  name: 'Office lamp',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: {
    drop: size('How far down', 0.9, 0.2, 2.6, 0.05),
    r: size('How wide', 0.42, 0.2, 0.9, 0.02),
    skin: skin('two'),
    kind: pick('Kind', ['dome', 'plate', 'ball', 'drum'], 'dome'),
    light: skin('bulb', 'Its light'),
    power: size('How bright', 1.9, 0.3, 3, 0.1),
  },
  build(o, m) {
    const [y, r] = [-o.drop, o.r];
    m.toy(
      {
        name: 'lamp',
        sound: 'click',
        dusk: true,
        says: ['Click.', 'Much better.', 'Leave it on, somebody’s reading.'],
      },
      () => {
        m.part('ink', (t) => pipe(t, [v(0, 0, 0), v(0, y, 0)], 0.009, 4), { casts: false });
        const line: P2[] =
          o.kind === 'plate'
            ? [
                p(r, y - r * 0.2),
                p(r * 0.96, y - r * 0.12),
                p(r * 0.24, y + r * 0.06),
                p(r * 0.16, y + r * 0.34),
                p(0, y + r * 0.36),
              ]
            : o.kind === 'drum'
              ? [p(r * 0.9, y - r * 0.4), p(r * 0.8, y + r * 0.35), p(0, y + r * 0.35)]
              : [
                  p(r, y - r * 0.4),
                  p(r * 0.94, y - r * 0.08),
                  p(r * 0.7, y + r * 0.25),
                  p(r * 0.3, y + r * 0.42),
                  p(r * 0.12, y + r * 0.5),
                  p(0, y + r * 0.5),
                ];
        if (o.kind === 'ball')
          m.part(o.skin, (t) => ball(t, 0, y, 0, r * 0.62, 1, 15, 9), { glow: 0.95, casts: false });
        else {
          m.part(o.skin, (t) => lathe(t, line, 18), { gloss: 0.85 });
          const low = line[0]!;
          m.part(
            'butter',
            (t) =>
              lathe(
                t,
                [
                  p(0, low[1] + r * 0.3),
                  p(low[0] * 0.5, low[1] + r * 0.24),
                  p(low[0] * 0.97, low[1] + 0.004),
                ],
                18,
              ),
            { glow: 0.8, casts: false },
          );
          m.part(o.light, (t) => ball(t, 0, low[1] + r * 0.12, 0, r * 0.2, 1, 9, 5), {
            glow: 1,
            casts: false,
          });
        }
        m.lamp([0, y - r * 0.6, 0], o.light, o.power, 7);
      },
    );
  },
});

/** A horse standing on two legs in a coat, 1.75 m to its ears, looking along −z: `arms` is what it does with them. */
export function horse(m: RoomMaker, c: string, mane: string, coat: string, arms?: () => void): void {
  m.part(
    coat,
    (t) => lathe(t, [p(0, 0.34), p(0.26, 0.34), p(0.3, 0.5), p(0.27, 0.85), p(0.17, 1.12), p(0, 1.16)], 14),
    { gloss: 0.1 },
  );
  m.part(`${c}-`, (t) => {
    for (const s of [-1, 1]) pipe(t, [v(s * 0.13, 0.36, 0), v(s * 0.13, 0.06, -0.02)], [0.095, 0.085], 8);
  });
  m.part(
    'slate',
    (t) => {
      for (const s of [-1, 1]) drum(t, s * 0.13, -0.04, 0, 0.09, 0.105, 9, 0.02, 0.09);
    },
    satin,
  );
  m.part(
    c,
    (t) => {
      pipe(t, [v(0, 1.02, 0.02), v(0, 1.25, -0.02), v(0, 1.46, -0.06)], [0.16, 0.135, 0.15], 10);
      pipe(
        t,
        [v(0, 1.5, 0.02), v(0, 1.46, -0.16), v(0, 1.38, -0.34), v(0, 1.35, -0.42)],
        [0.16, 0.16, 0.115, 0.075],
        10,
      );
      for (const s of [-1, 1])
        pipe(
          t,
          [v(s * 0.08, 1.6, 0.02), v(s * 0.11, 1.72, 0), v(s * 0.1, 1.79, -0.01)],
          [0.045, 0.04, 0.008],
          6,
        );
    },
    { gloss: 0.15 },
  );
  m.part('biscuit', (t) => ball(t, 0, 1.36, -0.4, 0.105, 0.85, 10, 6), { gloss: 0.15 });
  m.part(
    mane,
    (t) => {
      for (let i = 0; i < 6; i++)
        ball(t, 0, 1.68 - i * 0.115, 0.1 + (i < 2 ? -0.05 + i * 0.03 : 0.035), 0.075, 1.1, 8, 4);
      ball(t, 0.02, 1.66, -0.1, 0.075, 0.9, 8, 4);
    },
    { gloss: 0.1 },
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) {
        ball(t, s * 0.145, 1.51, -0.2, 0.034, 1.3, 8, 5);
        ball(t, s * 0.045, 1.39, -0.495, 0.016, 1, 6, 3);
      }
      smile(t, 0, 1.325, -0.485, 0.1, 0.008);
    },
    shiny,
  );
  arms?.();
}
