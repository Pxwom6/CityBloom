import type { RoomMaker } from '../../../../inside/maker';
import {
  ball,
  bend,
  board,
  box,
  cos,
  dome,
  drum,
  facing,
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
 * What the small houses' rooms share: ropes and cloth, hats, creatures, bedding for beds that aren't beds. Only
 * helpers, no furniture of its own; each house's own things are in its own file.
 */

export const shiny = { gloss: 1 } as const;
export const flat = { crease: 0, casts: false } as const;

/** What is made inside is nowhere until its toy is on, and then grows out of `at`. */
export const show = (m: RoomMaker, at: V3, make: () => void): void =>
  m.move({ k: 'flicker', at, by: 0, rate: 1 }, make);

export const rope = (m: RoomMaker, way: readonly V3[], c = 'linen-', r = 0.018): void =>
  m.part(c, (t) => pipe(t, way, r, 5), { gloss: 0 });

/** A sheet of cloth through a grid of points (rows of as many each), seen from both sides. */
export function cloth(t: Tris, rows: readonly (readonly V3[])[]): void {
  for (let i = 0; i + 1 < rows.length; i++)
    for (let j = 0; j + 1 < rows[i]!.length; j++) {
      const q = [rows[i]![j]!, rows[i]![j + 1]!, rows[i + 1]![j + 1]!, rows[i + 1]![j]!] as const;
      const [a, b, c] = q;
      const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const [wx, wy, wz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n: V3 = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
      const l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1;
      const o = 0.006 / l;
      facing(t, q, n);
      facing(
        t,
        q.map((k) => [k[0] - n[0] * o, k[1] - n[1] * o, k[2] - n[2] * o] as V3),
        [-n[0], -n[1], -n[2]],
      );
    }
}

/** A round face looking up. */
export const disc = (t: Tris, x: number, y: number, z: number, r: number, n = 14): void =>
  facing(
    t,
    round(n, r).map(([a, b]) => [x + a, y, z + b] as V3),
    [0, 1, 0],
  );

/** A hammock slung between (−L/2, y) and (L/2, y) along x, sagging, in stripes of two colours. */
export function hammock(m: RoomMaker, L: number, y: number, a: string, b: string, W = 0.9): void {
  const n = 10;
  const at = (i: number, k: number): V3 => {
    const s = (i / n) * 2 - 1;
    const wide = 1 - s * s * s * s * 0.94;
    const sag = (1 - s * s) * 0.62;
    return [s * (L / 2 - 0.12), y - sag - (1 - k * k) * 0.13 * wide, (k * W * wide) / 2];
  };
  const across = [-1, -0.5, 0, 0.5, 1];
  for (const [c, odd] of [
    [a, 0],
    [b, 1],
  ] as const)
    m.part(c, (t) => {
      for (let i = odd; i < n; i += 2)
        cloth(t, [across.map((k) => at(i, k)), across.map((k) => at(i + 1, k))]);
    });
  for (const s of [-1, 1]) rope(m, [v((s * L) / 2, y + 0.02, 0), v(s * (L / 2 - 0.13), y - 0.02, 0)]);
  m.place([0.25, y - 0.62, 0], 'rest', 'lie', 90);
}

/** A mattress, pillows and a quilt on it, for anything that is slept in: heads to z = 0, feet to −l, its top at `y`. */
export function bedding(
  m: RoomMaker,
  w: number,
  l: number,
  y: number,
  c: string,
  o: { c2?: string; two?: boolean; kind?: 'stripes' | 'dots' | 'plain' } = {},
): void {
  const two = o.two ?? w > 1.2;
  const beds = two ? [-w / 4, w / 4] : [0];
  m.part('snow', (t) => {
    soft(t, -w / 2, w / 2, y, y + 0.16, -l, 0, 0.05);
    for (const x of beds)
      soft(
        t,
        x - Math.min(0.28, w * 0.36),
        x + Math.min(0.28, w * 0.36),
        y + 0.14,
        y + 0.28,
        -0.42,
        -0.08,
        0.06,
      );
  });
  const [z0, z1, top] = [-l - 0.02, -l * 0.36, y + 0.25];
  m.part(c, (t) => soft(t, -w / 2 - 0.03, w / 2 + 0.03, y + 0.02, top, z0, z1, 0.06));
  const c2 = o.c2 ?? 'trim';
  m.part(c2, (t) =>
    soft(t, -w / 2 - 0.034, w / 2 + 0.034, top - 0.05, top + 0.02, z1 - 0.13, z1 + 0.05, 0.03),
  );
  if (o.kind === 'stripes')
    m.part(
      c2,
      (t) => {
        for (let z = z0 + 0.14; z < z1 - 0.26; z += 0.24)
          facing(
            t,
            [
              v(-w / 2, top + 0.004, z),
              v(w / 2, top + 0.004, z),
              v(w / 2, top + 0.004, z + 0.11),
              v(-w / 2, top + 0.004, z + 0.11),
            ],
            [0, 1, 0],
          );
      },
      flat,
    );
  else if (o.kind === 'dots')
    m.part(
      c2,
      (t) => {
        for (let j = 0; z0 + 0.14 + j * 0.2 < z1 - 0.18; j++)
          for (let x = -w / 2 + 0.12 + (j % 2) * 0.13; x < w / 2 - 0.05; x += 0.26)
            disc(t, x, top + 0.004, z0 + 0.14 + j * 0.2, 0.05, 8);
      },
      flat,
    );
  for (const x of beds) m.place([x, y + 0.12, -l / 2], 'sleep', 'lie');
}

export type HatKind = 'straw' | 'bowler' | 'sun' | 'beanie' | 'sailor' | 'party' | 'top';
/** A hat, brim down at y 0, for a head of ours (they are large). */
export function hat(m: RoomMaker, kind: HatKind, c: string, c2 = 'tomato', s = 1): void {
  m.at({ scale: s }, () => {
    if (kind === 'straw' || kind === 'sun') {
      const R = kind === 'sun' ? 0.36 : 0.27;
      m.part(
        c,
        (t) =>
          lathe(
            t,
            [
              p(0.13, 0.012),
              p(R, -0.03),
              p(R + 0.01, -0.015),
              p(0.15, 0.035),
              p(0.13, 0.13),
              p(0.07, 0.16),
              p(0, 0.165),
            ],
            18,
          ),
        { gloss: 0.05 },
      );
      m.part(c2, (t) => lathe(t, [p(0.153, 0.028), p(0.146, 0.075), p(0.13, 0.076)], 18));
    } else if (kind === 'bowler') {
      m.part(c, (t) =>
        lathe(
          t,
          [
            p(0.12, 0.004),
            p(0.21, 0.03),
            p(0.21, 0.045),
            p(0.13, 0.025),
            p(0.13, 0.1),
            p(0.08, 0.16),
            p(0, 0.175),
          ],
          16,
        ),
      );
      m.part(c2, (t) => lathe(t, [p(0.134, 0.026), p(0.134, 0.06), p(0.12, 0.061)], 16));
    } else if (kind === 'top') {
      m.part(
        c,
        (t) =>
          lathe(
            t,
            [p(0.12, 0), p(0.21, 0.012), p(0.21, 0.028), p(0.12, 0.028), p(0.13, 0.27), p(0, 0.275)],
            16,
          ),
        { gloss: 0.5 },
      );
      m.part(c2, (t) => lathe(t, [p(0.124, 0.03), p(0.127, 0.085), p(0.11, 0.086)], 16));
    } else if (kind === 'beanie') {
      m.part(c, (t) => dome(t, 0, 0.02, 0, 0.15, 0.14, 12, 4), { gloss: 0 });
      m.part(c2, (t) => {
        lathe(t, [p(0.14, 0), p(0.165, 0.01), p(0.165, 0.055), p(0.14, 0.06)], 12);
        ball(t, 0, 0.19, 0, 0.045, 1, 8, 5);
      });
    } else if (kind === 'sailor') {
      m.part(c, (t) => lathe(t, [p(0.12, 0), p(0.13, 0.05), p(0.2, 0.09), p(0.19, 0.12), p(0, 0.13)], 16));
      m.part(c2, (t) => {
        lathe(t, [p(0.124, 0), p(0.136, 0.045), p(0.12, 0.05)], 16);
        ball(t, 0, 0.14, 0, 0.03, 1, 8, 4);
      });
    } else {
      m.part(c, (t) => lathe(t, [p(0.13, 0), p(0, 0.36)], 12));
      m.part(c2, (t) => {
        ball(t, 0, 0.37, 0, 0.045, 1, 8, 5);
        lathe(t, [p(0.112, 0.055), p(0.09, 0.12), p(0.08, 0.12)], 12);
      });
    }
  });
}

/** A bird on its feet, facing −z, about 0.42 high: a gull, a parrot, a robin, by its colours. */
export function bird(
  m: RoomMaker,
  c: string,
  o: { belly?: string; wing?: string; beak?: string; tail?: string; s?: number } = {},
): void {
  m.at({ scale: o.s ?? 1 }, () => {
    m.part(c, (t) => {
      ball(t, 0, 0.18, 0.02, 0.11, 1.15, 11, 6);
      ball(t, 0, 0.34, -0.04, 0.08, 1, 10, 6);
    });
    m.part(o.belly ?? 'snow', (t) => ball(t, 0, 0.17, -0.028, 0.09, 1.1, 9, 5));
    m.part(o.wing ?? `${c}-`, (t) => {
      for (const s of [-1, 1]) {
        pipe(
          t,
          [v(s * 0.1, 0.25, -0.02), v(s * 0.12, 0.17, 0.05), v(s * 0.06, 0.1, 0.18)],
          [0.035, 0.05, 0.012],
          6,
        );
      }
    });
    m.part(o.tail ?? o.wing ?? `${c}-`, (t) =>
      pipe(t, [v(0, 0.15, 0.1), v(0, 0.08, 0.26)], [0.055, 0.03], 5),
    );
    m.part(o.beak ?? 'marigold', (t) => {
      pipe(t, [v(0, 0.335, -0.1), v(0, 0.315, -0.19)], [0.032, 0.006], 6);
      for (const s of [-1, 1])
        pipe(t, [v(s * 0.04, 0.08, 0), v(s * 0.045, 0.01, -0.01), v(s * 0.045, 0.01, -0.07)], 0.013, 5);
    });
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.04, 0.365, -0.105, 0.013, 1, 6, 4);
      },
      shiny,
    );
  });
}

/** A mouse sitting up, facing −z, about 0.24 high. */
export function mouse(m: RoomMaker, c = 'steel', bow = 'tomato', s = 1): void {
  m.at({ scale: s }, () => {
    m.part(c, (t) => {
      lathe(t, [p(0, 0), p(0.065, 0), p(0.07, 0.05), p(0.04, 0.13), p(0, 0.14)], 10);
      ball(t, 0, 0.17, -0.015, 0.055, 0.95, 9, 5);
      pipe(t, [v(0, 0.165, -0.04), v(0, 0.155, -0.1)], [0.035, 0.012], 7);
      for (const k of [-1, 1]) {
        ball(t, k * 0.055, 0.225, 0.005, 0.036, 1, 8, 4);
        ball(t, k * 0.045, 0.09, -0.06, 0.018, 1, 6, 4);
      }
    });
    m.part('shell', (t) => {
      for (const k of [-1, 1]) ball(t, k * 0.055, 0.225, -0.018, 0.024, 1, 7, 4);
      pipe(
        t,
        bend([0, 0.03, 0.06], [0.05, 0.02, 0.2], [0.17, 0.05, 0.14], 5),
        [0.014, 0.012, 0.01, 0.006],
        5,
      );
      ball(t, 0, 0.158, -0.103, 0.013, 1, 6, 4);
    });
    m.part(
      'ink',
      (t) => {
        for (const k of [-1, 1]) ball(t, k * 0.026, 0.19, -0.058, 0.009, 1, 5, 3);
      },
      shiny,
    );
    m.part(bow, (t) => {
      for (const k of [-1, 1]) pipe(t, [v(0, 0.13, -0.055), v(k * 0.045, 0.135, -0.055)], [0.008, 0.024], 5);
    });
  });
}

/** A bale of hay, `w` by `h` by `d`, its foot at y, with its two strings. */
export function bale(m: RoomMaker, x: number, y: number, z: number, w = 0.9, h = 0.42, d = 0.55): void {
  m.part('honey', (t) => soft(t, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, 0.05), { gloss: 0 });
  m.part(
    'tomato',
    (t) => {
      for (const s of [-1, 1]) {
        const q = x + s * w * 0.24;
        box(t, q - 0.018, q + 0.018, y - 0.002, y + h + 0.008, z - d / 2 - 0.008, z + d / 2 + 0.008);
      }
    },
    { crease: 0 },
  );
  // (Straws that stick out.)
  m.part('sunflower', (t) => {
    for (let i = 0; i < 5; i++) {
      const [a, b] = [((i * 0.37) % 1) - 0.5, ((i * 0.61) % 1) - 0.5];
      pipe(
        t,
        [
          v(x + a * w * 0.9, y + h * 0.9, z + b * d * 0.8),
          v(x + a * w * 0.9 + 0.09 * (i % 2 ? 1 : -1), y + h + 0.07, z + b * d * 0.8 + 0.04),
        ],
        [0.012, 0.004],
        4,
      );
    }
  });
}

/** A wall's worth of planks between two outlines: `poly` cut out of a board standing at z0. */
export const panel = (t: Tris, poly: readonly P2[], z0: number, thick: number, r = 0.01): void =>
  board(t, poly, z0, thick, r);

/** A lantern, its foot at (x, y, z); it is on at dusk, and a tap turns it on or off. */
export function lantern(
  m: RoomMaker,
  x: number,
  y: number,
  z: number,
  c = 'tomato',
  k = 1,
  power = 0.9,
): void {
  m.at({ at: [x, y, z], scale: k }, () =>
    m.toy({ name: 'lantern', sound: 'click', dusk: true }, () => {
      m.part(
        c,
        (t) => {
          drum(t, 0, 0, 0, 0.05, 0.1, 12, 0.012);
          lathe(t, [p(0.1, 0.24), p(0.05, 0.31), p(0, 0.32)], 12);
          pipe(t, bend([-0.09, 0.26, 0], [0, 0.56, 0], [0.09, 0.26, 0], 6), 0.01, 5);
          for (let i = 0; i < 4; i++) {
            const a = i * 1.5708 + 0.78;
            pipe(
              t,
              [v(cos(a) * 0.088, 0.04, sin(a) * 0.088), v(cos(a) * 0.088, 0.25, sin(a) * 0.088)],
              0.009,
              4,
            );
          }
        },
        { gloss: 0.7 },
      );
      m.part(
        'bulb',
        (t) => lathe(t, [p(0, 0.05), p(0.062, 0.06), p(0.075, 0.14), p(0.05, 0.23), p(0, 0.24)], 10),
        { glow: 1, casts: false },
      );
      m.lamp([0, 0.2, -0.05], 'bulb', power, 4.4);
    }),
  );
}

/** A round leaf-green thing with a flower: an outline for `board`, `n` petals. */
export const flower = (n: number, R: number, x = 0, y = 0): P2[] =>
  Array.from({ length: n * 4 }, (_, i) => {
    const a = (i / (n * 4)) * Math.PI * 2;
    const r = R * (0.72 + 0.28 * cos(a * n));
    return [x + cos(a) * r, y + sin(a) * r] as P2;
  });

/**
 * A little boat's hull along z, bow to −z: its rim at height `H`, `L` long and `W` wide, planked in two shades. For a
 * bed, a bath, or a boat.
 */
export function hull(m: RoomMaker, L: number, W: number, H: number, c: string, rim: string): void {
  const N = 8;
  const half = (s: number) =>
    (W / 2) *
    (s < 0.62 ? 0.86 + 0.14 * sin((s / 0.62) * 1.57) : cos(((s - 0.62) / 0.38) * 1.5) * 0.98 + 0.02);
  const at = (i: number, k: number, side: number): V3 => {
    const s = i / N;
    const lift = s > 0.6 ? (s - 0.6) * (s - 0.6) * 0.9 : 0;
    const x = half(s) * (k === 0 ? 0.62 : k === 1 ? 0.88 : 1);
    return [side * x, (k * H) / 3 + lift * (0.35 + k * 0.25), L / 2 - s * L - (k / 3) * 0.12 * s];
  };
  for (const side of [-1, 1])
    for (let k = 0; k < 3; k++)
      m.part(
        k === 1 ? `${c}+` : c,
        (t) =>
          cloth(t, [
            Array.from({ length: N + 1 }, (_, i) => at(i, k, side)),
            Array.from({ length: N + 1 }, (_, i) => at(i, k + 1, side)),
          ]),
        { gloss: 0.5 },
      );
  m.part(
    `${c}-`,
    (t) => {
      // Its stern, flat, and its floor.
      facing(
        t,
        [
          at(0, 0, -1),
          at(0, 0, 1),
          at(0, 1, 1),
          at(0, 2, 1),
          at(0, 3, 1),
          at(0, 3, -1),
          at(0, 2, -1),
          at(0, 1, -1),
        ],
        [0, 0, 1],
      );
      facing(
        t,
        [
          at(0, 0, -1),
          at(0, 0, 1),
          at(0, 1, 1),
          at(0, 2, 1),
          at(0, 3, 1),
          at(0, 3, -1),
          at(0, 2, -1),
          at(0, 1, -1),
        ].map(([x, y, z]) => v(x, y, z - 0.03)),
        [0, 0, -1],
      );
      for (let i = 0; i < N; i++)
        facing(
          t,
          [at(i, 0, -1), at(i, 0, 1), at(i + 1, 0, 1), at(i + 1, 0, -1)].map(([x, y, z]) =>
            v(x, y + 0.02, z),
          ),
          [0, 1, 0],
        );
    },
    { gloss: 0.3 },
  );
  m.part(
    rim,
    (t) => {
      for (const side of [-1, 1])
        pipe(
          t,
          Array.from({ length: N + 1 }, (_, i) => at(i, 3, side)),
          0.035,
          6,
        );
      pipe(t, [at(0, 3, -1), at(0, 3, 1)], 0.035, 6);
    },
    { gloss: 0.5 },
  );
}

/** A cat curled up like a bun, breathing. (No toy of its own: for one that is part of something else.) */
export function curled(m: RoomMaker, c = 'ginger', s = 1): void {
  m.at({ scale: s }, () => {
    m.part(
      c,
      (t) => {
        lathe(t, [p(0, 0), p(0.18, 0), p(0.225, 0.06), p(0.19, 0.14), p(0.09, 0.17), p(0, 0.17)], 12);
        ball(t, -0.12, 0.12, -0.13, 0.085, 0.85, 10, 6);
        for (const k of [-1, 1]) lathe(t, [p(0.032, 0.17), p(0, 0.23)], 5, -0.12 + k * 0.05, -0.12);
      },
      { gloss: 0.1 },
    );
    m.part(`${c}-`, (t) =>
      pipe(
        t,
        bend([0.18, 0.06, 0.1], [0.2, 0.04, -0.24], [-0.06, 0.05, -0.2], 6),
        [0.034, 0.034, 0.03, 0.026, 0.02],
        6,
      ),
    );
    m.part('snow', (t) => ball(t, -0.12, 0.1, -0.2, 0.03, 0.7, 6, 4));
  });
}

/** Cloth bunting, plaits of onions, sheaves of wheat: something hung up to dry, its string's end at (x, y). */
export function sheaf(
  m: RoomMaker,
  x: number,
  y: number,
  z: number,
  c = 'honey',
  tie = 'tomato',
  s = 1,
): void {
  m.at({ at: [x, y, z], scale: s }, () => {
    m.part(
      c,
      (t) => {
        for (let i = 0; i < 7; i++) {
          const a = (i - 3) * 0.17;
          pipe(
            t,
            [v(-sin(a) * 0.12, 0, -0.02), v(0, -0.2, -0.03), v(sin(a) * 0.42, -0.62, -0.05 - (i % 2) * 0.03)],
            0.014,
            4,
          );
          ball(t, sin(a) * 0.47, -0.69, -0.05 - (i % 2) * 0.03, 0.036, 2, 6, 4);
        }
      },
      { gloss: 0.1 },
    );
    m.part(tie, (t) => pipe(t, [v(-0.07, -0.2, -0.03), v(0.07, -0.2, -0.03)], 0.045, 7));
  });
}
