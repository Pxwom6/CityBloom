import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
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
} from '../../../../inside/shapes';
import { around, bird, disc, facing2, flat, matt, mouse, satin, shiny, tillOn } from './_folk';

/** The antique shop: down among it, in the bottom of the chest. Everything is old. The parrot is only resting. */

/** A coin, lying flat. */
function coinAt(t: Tris, x: number, y0: number, z: number, y1: number): void {
  const ring = around8.map(([c, q]) => [x + c * 0.095, z + q * 0.095] as const);
  facing(
    t,
    ring.map(([a, b]) => v(a, y1, b)),
    [0, 1, 0],
  );
  ring.forEach(([a, b], i) => {
    const [c, d] = ring[(i + 1) % 8]!;
    facing(t, [v(a, y0, b), v(c, y0, d), v(c, y1, d), v(a, y1, b)], [a + c - 2 * x, 0, b + d - 2 * z]);
  });
}
const around8 = Array.from({ length: 8 }, (_, i) => [cos(i * 0.7854), sin(i * 0.7854)] as const);

const clampR = (k: number) => Math.sqrt(Math.max(0, 1 - k * k));

/** Gold, heaped. */
export const gold = piece({
  id: 'in_c023_2_gold',
  name: 'Heap of gold',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    r: size('How wide', 1, 0.5, 1.8, 0.05),
    h: size('How high', 0.75, 0.3, 1.6, 0.05),
    n: count('Coins', 34, 8, 60),
    seed: count('Whose', 1, 1, 20),
  },
  build(o, m) {
    const { r, h, seed } = o;
    const on = (a: number, k: number) => [cos(a) * r * k, h * clampR(k), sin(a) * r * k] as const;
    m.part('sunflower', (t) => dome(t, 0, -0.02, 0, r, h, 20, 5), { gloss: 1, crease: 30 });
    m.toy(
      {
        name: 'gold',
        kind: 'once',
        secs: 1.8,
        sound: 'till',
        says: [
          'Careful! It’s all been counted. Once.',
          'We dust it on Fridays. It takes till Thursday.',
          'Is it real? Bite one. Not that one. That’s a tart.',
        ],
      },
      () => {
        const coin = (t: Tris, i: number) => {
          const a = i * 2.4 + seed;
          const k = 0.18 + (i / o.n) * 0.84;
          const [x, y, z] = on(a, Math.min(0.99, k));
          coinAt(t, x, y - 0.02, z, y + 0.03);
        };
        m.part(
          'gold',
          (t) => {
            for (let i = 0; i < o.n; i += 2) coin(t, i);
          },
          shiny,
        );
        m.move({ k: 'open', way: [0, 0.16, 0], time: 0.18 }, () =>
          m.part(
            'butter',
            (t) => {
              for (let i = 1; i < o.n; i += 2) coin(t, i);
            },
            shiny,
          ),
        );
      },
    );
    // Strays, on the floor round about.
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const a = speck(i, seed) * 6.28;
          const q = r * (1.04 + speck(i, seed + 4) * 0.34);
          coinAt(t, cos(a) * q, 0, sin(a) * q, 0.03);
        }
      },
      shiny,
    );
    // And what is in it: a cup, a crown, a string of pearls, stones.
    m.at({ at: [...on(-1.9 + seed, 0.42)], tip: 22, lean: -16 }, () => {
      m.part(
        'gold',
        (t) => {
          lathe(
            t,
            [
              p(0.02, 0.0),
              p(0.03, 0.1),
              p(0.13, 0.18),
              p(0.15, 0.36),
              p(0.13, 0.36),
              p(0.11, 0.22),
              p(0, 0.18),
            ],
            13,
          );
          for (const s of [-1, 1])
            pipe(t, bend([s * 0.14, 0.33, 0], [s * 0.27, 0.26, 0], [s * 0.12, 0.17, 0], 4), 0.018, 5);
        },
        shiny,
      );
      m.part('red', (t) => around(5, (c, s) => ball(t, c * 0.145, 0.29, s * 0.145, 0.026, 1, 6, 3)), shiny);
    });
    m.at({ at: [...on(-0.9 + seed * 1.7, 0.6)], tip: -20, lean: -10 }, () => {
      m.part(
        'gold',
        (t) => {
          lathe(t, [p(0.15, -0.03), p(0.16, 0.09)], 14);
          lathe(t, [p(0.155, 0.09), p(0.145, -0.03)], 14);
          around(7, (c, s) => {
            pipe(t, [v(c * 0.15, 0.06, s * 0.15), v(c * 0.18, 0.2, s * 0.18)], [0.045, 0.01], 5);
            ball(t, c * 0.182, 0.21, s * 0.182, 0.025, 1, 6, 3);
          });
        },
        shiny,
      );
    });
    m.part(
      'milk',
      (t) => {
        for (let i = 0; i < 13; i++) {
          const [x, y, z] = on(-2.6 + i * 0.13 + seed, 0.62 + sin(i * 0.55) * 0.17);
          ball(t, x, y + 0.035, z, 0.05, 1, 6, 4);
        }
      },
      { gloss: 1 },
    );
    ['tomato', 'leaf', 'blue', 'plum'].forEach((c, k) =>
      m.part(
        c,
        (t) => {
          for (let i = 0; i < 2; i++) {
            const [x, y, z] = on(k * 1.7 + i * 3.3 + seed, 0.5 + speck(i + k, seed) * 0.4);
            lathe(t, [p(0, y - 0.02), p(0.085, y + 0.05), p(0.055, y + 0.1), p(0, y + 0.1)], 6, x, z);
          }
        },
        { gloss: 1, crease: 0, glow: 0.2 },
      ),
    );
  },
});

/** Straps, riveted, up the inside of the chest. */
export const straps = piece({
  id: 'in_c023_2_straps',
  name: 'Gold straps',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 8, 1, 12, 0.1),
    h: size('Height', 3.7, 2, 5, 0.1),
    n: count('Straps', 3, 1, 6),
    rail: size('Rail at', 3.4, 0, 5, 0.1),
  },
  build(o, m) {
    const at = (i: number) => (o.n === 1 ? 0 : ((i / (o.n - 1)) * 2 - 1) * (o.w / 2 - 0.16));
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < o.n; i++) box(t, at(i) - 0.15, at(i) + 0.15, 0, o.h, -0.05, 0, ['z+', 'y-']);
        if (o.rail > 0) box(t, -o.w / 2, o.w / 2, o.rail - 0.13, o.rail + 0.13, -0.06, 0, ['z+']);
      },
      { gloss: 1, crease: 0 },
    );
    m.part(
      'butter',
      (t) => {
        for (let i = 0; i < o.n; i++)
          for (let y = 0.3; y < o.h - 0.1; y += 0.62) ball(t, at(i), y, -0.05, 0.055, 0.9, 7, 4);
        if (o.rail > 0)
          for (let x = -o.w / 2 + 0.75; x < o.w / 2 - 0.5; x += 0.75)
            ball(t, x, o.rail, -0.06, 0.05, 0.9, 7, 4);
      },
      shiny,
    );
  },
});

/** The grandfather clock. It is actually a door. It is a quarter past Tuesday in there. */
export const clock = piece({
  id: 'in_c023_2_clock',
  name: 'Grandfather clock (a door)',
  shelf: 'show',
  zero: 'back',
  params: {},
  build(_o, m) {
    m.part(
      'walnut',
      (t) => {
        soft(t, -0.62, 0.62, 0, 0.22, -0.55, 0, 0.03);
        for (const s of [-1, 1]) soft(t, s * 0.53 - 0.06, s * 0.53 + 0.06, 0.2, 1.95, -0.48, 0, 0.02);
        soft(t, -0.68, 0.68, 1.92, 2.06, -0.56, 0, 0.03);
        soft(t, -0.58, 0.58, 2.04, 2.98, -0.48, 0, 0.03);
      },
      satin,
    );
    m.part(
      'walnut',
      (t) => {
        board(
          t,
          [
            p(-0.68, 2.96),
            p(0.68, 2.96),
            p(0.62, 3.1),
            p(0.3, 3.18),
            p(0, 3.4),
            p(-0.3, 3.18),
            p(-0.62, 3.1),
          ],
          -0.54,
          0.54,
          0.03,
        );
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        for (const x of [-0.6, 0, 0.6]) ball(t, x, x ? 3.18 : 3.46, -0.27, 0.075, 1.15, 9, 5);
        pipe(
          t,
          Array.from({ length: 25 }, (_, k) =>
            v(cos((k / 24) * 6.28318) * 0.41, 2.5 + sin((k / 24) * 6.28318) * 0.41, -0.5),
          ),
          0.04,
          6,
        );
      },
      shiny,
    );
    m.part('cream2', (t) => board(t, round(24, 0.39, 0, 2.5), -0.49, 0.02), satin);
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 12; i++) {
          const a = i * 0.5236;
          const [c, s] = [cos(a), sin(a)];
          pipe(t, [v(c * 0.29, 2.5 + s * 0.29, -0.505), v(c * 0.34, 2.5 + s * 0.34, -0.505)], 0.014, 4);
        }
      },
      flat,
    );
    m.move({ k: 'hand', axis: [0, 0, 1], at: [0, 2.5, 0], of: 'minute' }, () =>
      m.part(
        'ink',
        (t) => board(t, [p(-0.018, 2.5), p(0.018, 2.5), p(0.01, 2.79), p(-0.01, 2.79)], -0.52, 0.01),
        flat,
      ),
    );
    m.part(
      'ink',
      (t) => {
        board(t, [p(0, 2.48), p(0.2, 2.42), p(0.2, 2.45), p(0, 2.52)], -0.515, 0.01);
        ball(t, 0, 2.5, -0.52, 0.03, 1, 7, 4);
      },
      flat,
    );
    // Beyond it: a passage, a long way down, and a lamp left on.
    m.part(
      'tomato',
      (t) => {
        facing(
          t,
          [v(-0.47, 0.22, -0.4), v(0.47, 0.22, -0.4), v(0.16, 0.9, -0.05), v(-0.16, 0.9, -0.05)],
          [0, 1, -0.4],
        );
      },
      flat,
    );
    m.part(
      'sunflower',
      (t) => {
        for (const s of [-1, 1])
          facing(
            t,
            [
              v(s * 0.47, 0.22, -0.4),
              v(s * 0.47, 1.92, -0.4),
              v(s * 0.16, 1.45, -0.05),
              v(s * 0.16, 0.9, -0.05),
            ],
            [-s, 0, -1],
          );
      },
      { ...flat, glow: 0.25 },
    );
    m.part(
      'butter',
      (t) =>
        facing(
          t,
          [v(-0.47, 1.92, -0.4), v(0.47, 1.92, -0.4), v(0.16, 1.45, -0.05), v(-0.16, 1.45, -0.05)],
          [0, -1, -0.5],
        ),
      { ...flat, glow: 0.3 },
    );
    m.part(
      'teal',
      (t) => board(t, [p(-0.16, 0.9), p(0.16, 0.9), p(0.16, 1.45), p(-0.16, 1.45)], -0.06, 0.02),
      flat,
    );
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1])
          for (const [k, q] of [
            [0.32, 0.2],
            [0.68, 0.13],
          ] as const) {
            const x = s * (0.47 - 0.31 * k);
            const y = 0.22 + 0.68 * k;
            facing(
              t,
              [
                v(x, y + 0.45 * (1 - k) + 0.12, -0.41 + 0.35 * k),
                v(x - s * q * 0.35, y + 0.45 * (1 - k) + 0.14, -0.41 + 0.35 * k + q * 0.4),
                v(x - s * q * 0.35, y + 0.45 * (1 - k) + 0.14 + q * 1.4, -0.41 + 0.35 * k + q * 0.4),
                v(x, y + 0.45 * (1 - k) + 0.12 + q * 1.6, -0.41 + 0.35 * k),
              ],
              [-s, 0, -1],
            );
          }
      },
      flat,
    );
    m.at({ at: [0.05, 0.44, -0.33], scale: 1.6, deg: 10 }, () => {
      mouse(m, 'crema', 1);
      m.part('plum', (t) => lathe(t, [p(0.1, 0.0), p(0.095, 0.1), p(0.05, 0.15)], 10, 0, 0.01), satin);
      m.part(
        'sunflower',
        (t) => {
          drum(t, 0.13, -0.05, 0.1, 0.16, 0.025, 7, 0.004);
        },
        { glow: 1 },
      );
    });
    m.toy(
      {
        name: 'clock',
        kind: 'switch',
        sound: 'chime',
        says: [
          'It’s twenty past four out here. It’s Tuesday in there.',
          'Shut it, there’s a draught from last week.',
          'Do you mind? I live here. And then.',
          'It’s right twice a day, and open the rest.',
        ],
      },
      () =>
        m.move({ k: 'open', axis: [0, 1, 0], at: [0.47, 0, -0.46], by: -1.95, time: 1 }, () => {
          m.part(
            'oak',
            (t) => {
              for (const s of [-1, 1])
                soft(t, s * 0.41 - 0.06, s * 0.41 + 0.06, 0.22, 1.92, -0.52, -0.46, 0.012);
              soft(t, -0.47, 0.47, 0.22, 0.38, -0.52, -0.46, 0.012);
              soft(t, -0.47, 0.47, 1.78, 1.92, -0.52, -0.46, 0.012);
            },
            satin,
          );
          m.part('soot', (t) => box(t, -0.36, 0.36, 0.36, 1.8, -0.482, -0.465), flat);
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [0, 1.85, -0.5], by: 0.16, every: 1 },
            () => {
              m.part(
                'gold',
                (t) => {
                  pipe(t, [v(0, 1.78, -0.505), v(0, 0.76, -0.505)], 0.014, 5);
                  board(t, round(16, 0.16, 0, 0.68), -0.53, 0.03, 0.01);
                },
                shiny,
              );
            },
            false,
          );
          m.part('gold', (t) => ball(t, -0.42, 1.08, -0.55, 0.045, 1, 8, 5), shiny);
        }),
    );
    m.solid(-0.62, 0.62, -0.55, 0, 3.4);
    m.place([-0.75, 0, -1.2], 'look', 'stand', 160);
  },
});

/** The map. X is not very far. X is you. */
export const map = piece({
  id: 'in_c023_2_map',
  name: 'Treasure map',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2.2, 1, 3.5, 0.1), h: size('Height', 1.5, 0.7, 2.4, 0.1) },
  build(o, m) {
    const at = (x: number, y: number): P2 => p((x * o.w) / 2, (y * o.h) / 2);
    const edge: P2[] = [];
    const go = (x0: number, y0: number, x1: number, y1: number, k: number) => {
      for (let i = 0; i < 6; i++) {
        const j = (speck(i, k) - 0.5) * 0.09;
        edge.push(
          at(x0 + ((x1 - x0) * i) / 6 + (y0 === y1 ? 0 : j), y0 + ((y1 - y0) * i) / 6 + (y0 === y1 ? j : 0)),
        );
      }
    };
    go(-1, -1, 1, -1, 1);
    go(1, -1, 1, 1, 2);
    go(1, 1, -1, 1, 3);
    go(-1, 1, -1, -1, 4);
    m.part(
      'crust',
      (t) => {
        const c = p(0, 0);
        edge.forEach((a, i) => {
          const b = edge[(i + 1) % edge.length]!;
          facing(
            t,
            [v(c[0], c[1], -0.03), v(a[0] * 1.03, a[1] * 1.03, -0.03), v(b[0] * 1.03, b[1] * 1.03, -0.03)],
            [0, 0, -1],
          );
        });
      },
      flat,
    );
    m.part(
      'butter',
      (t) => {
        edge.forEach((a, i) => {
          const b = edge[(i + 1) % edge.length]!;
          facing(
            t,
            [v(0, 0, -0.036), v(a[0] * 0.97, a[1] * 0.97, -0.036), v(b[0] * 0.97, b[1] * 0.97, -0.036)],
            [0, 0, -1],
          );
        });
      },
      flat,
    );
    const isle = (c: string, x: number, y: number, r: number, k: number, z: number) =>
      m.part(
        c,
        (t) => {
          const q = Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * 6.28318;
            const e = r * (0.8 + speck(i, k) * 0.4);
            return p((x * o.w) / 2 + cos(a) * e * 1.3, (y * o.h) / 2 + sin(a) * e);
          });
          q.forEach((a, i) => {
            const b = q[(i + 1) % 14]!;
            facing(t, [v((x * o.w) / 2, (y * o.h) / 2, z), v(a[0], a[1], z), v(b[0], b[1], z)], [0, 0, -1]);
          });
        },
        flat,
      );
    isle('lagoon', 0.1, -0.05, o.h * 0.4, 9, -0.04);
    isle('meadow', -0.52, 0.42, o.h * 0.16, 11, -0.044);
    isle('meadow', 0.5, -0.15, o.h * 0.24, 13, -0.044);
    isle('meadow', -0.2, -0.55, o.h * 0.13, 17, -0.044);
    // Mountains, trees, and here, very carefully drawn, the shop: a chest with its lid up.
    m.part(
      'walnut',
      (t) => {
        for (const [x, y] of [
          [-0.6, 0.42],
          [-0.48, 0.5],
          [0.66, 0.02],
        ] as const) {
          const [a, b] = at(x, y);
          board(t, [p(a - 0.08, b - 0.05), p(a + 0.08, b - 0.05), p(a, b + 0.1)], -0.05, 0.006);
        }
        const [a, b] = at(0.46, -0.2);
        board(
          t,
          [p(a - 0.15, b - 0.09), p(a + 0.15, b - 0.09), p(a + 0.15, b + 0.06), p(a - 0.15, b + 0.06)],
          -0.05,
          0.008,
        );
        board(
          t,
          [p(a - 0.15, b + 0.08), p(a + 0.15, b + 0.08), p(a + 0.11, b + 0.2), p(a - 0.11, b + 0.2)],
          -0.05,
          0.008,
        );
      },
      flat,
    );
    m.part(
      'gold',
      (t) => {
        const [a, b] = at(0.46, -0.2);
        board(
          t,
          [p(a - 0.15, b + 0.05), p(a + 0.15, b + 0.05), p(a + 0.13, b + 0.09), p(a - 0.13, b + 0.09)],
          -0.056,
          0.006,
        );
        board(
          t,
          [p(a - 0.03, b - 0.02), p(a + 0.03, b - 0.02), p(a + 0.03, b + 0.05), p(a - 0.03, b + 0.05)],
          -0.056,
          0.006,
        );
      },
      shiny,
    );
    const trail: P2[] = [
      at(-0.8, -0.7),
      at(-0.55, -0.45),
      at(-0.2, -0.42),
      at(-0.1, 0),
      at(-0.42, 0.25),
      at(-0.1, 0.55),
      at(0.3, 0.42),
      at(0.62, 0.42),
      at(0.72, 0.1),
    ];
    m.part(
      'red',
      (t) => {
        for (let i = 0; i + 1 < trail.length; i++)
          for (const k of [0.15, 0.5, 0.85]) {
            const [a, b] = [trail[i]!, trail[i + 1]!];
            const [x, y] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
            board(t, round(6, 0.022, x, y), -0.052, 0.006);
          }
      },
      flat,
    );
    m.toy(
      {
        name: 'treasure map',
        kind: 'once',
        secs: 3,
        on: false,
        sound: 'pop',
        says: [
          'Six years I followed that. X marks the till.',
          'You are here. So is the treasure. So is the parking.',
          'It’s to scale. You’re standing on it.',
        ],
      },
      () => {
        const [a, b] = at(0.46, -0.44);
        m.move({ k: 'bob', way: [0, 0.05, -0.02], every: 0.35 }, () =>
          m.part(
            'red',
            (t) => {
              for (const s of [-1, 1])
                board(
                  t,
                  [
                    p(a - 0.13, b - s * 0.13 - 0.03),
                    p(a - 0.13, b - s * 0.13 + 0.035),
                    p(a + 0.13, b + s * 0.13 + 0.035),
                    p(a + 0.13, b + s * 0.13 - 0.03),
                  ],
                  -0.062 - (s + 1) * 0.003,
                  0.008,
                );
            },
            { ...flat, glow: 0.4 },
          ),
        );
      },
    );
    m.part(
      'gold',
      (t) => {
        for (const x of [-0.93, 0.93])
          for (const y of [-0.88, 0.88]) ball(t, ...(at(x, y) as [number, number]), -0.05, 0.03, 1, 7, 4);
      },
      shiny,
    );
  },
});

/** The parrot, stuffed. Or is it? It isn’t. */
export const parrot = piece({
  id: 'in_c023_2_parrot',
  name: 'Parrot, stuffed',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'walnut',
      (t) => {
        lathe(
          t,
          [
            p(0.3, 0),
            p(0.28, 0.06),
            p(0.1, 0.12),
            p(0.07, 0.4),
            p(0.1, 0.62),
            p(0.34, 0.68),
            p(0.36, 0.74),
            p(0, 0.74),
          ],
          18,
        );
      },
      satin,
    );
    m.part(
      'cream2',
      (t) => {
        soft(t, -0.12, 0.12, 0.52, 0.64, -0.3, -0.28, 0.004);
      },
      flat,
    );
    m.toy(
      {
        name: 'parrot',
        kind: 'once',
        secs: 2.6,
        sound: 'squeak',
        says: [
          'I’m stuffed. I had two lunches.',
          'Shh! I’m four hundred dollars if I keep still.',
          'Pieces of ate. I ate the pieces.',
          'He’s very lifelike. He owes me money.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, 0.75, 0], time: 0.3 }, () => {
          m.part(
            'ice',
            (t) => {
              lathe(t, [p(0.31, 0.76), p(0.31, 1.26), p(0.24, 1.46), p(0.1, 1.56), p(0, 1.57)], 18);
            },
            { clear: true, gloss: 1, casts: false },
          );
          m.part(
            'gold',
            (t) => {
              hoop2(t, 0.76, 0.315);
              ball(t, 0, 1.6, 0, 0.045, 1, 8, 5);
            },
            shiny,
          );
        });
        m.part(
          'oak',
          (t) => {
            pipe(t, [v(-0.02, 0.72, 0.02), v(0.02, 0.92, 0)], 0.028, 6);
            pipe(t, [v(-0.2, 0.9, 0), v(0.2, 0.94, 0)], 0.03, 7);
          },
          satin,
        );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.92, 0], by: 0.16, every: 0.4 }, () =>
          m.at({ at: [0, 0.93, 0], deg: -14, scale: 1.25 }, () =>
            bird(m, {
              c: 'red',
              wing: 'blue',
              belly: 'tomato',
              beak: 'ink',
              legs: 0.02,
              tail: 0.26,
              tailC: 'sunflower',
              crest: 'sunflower',
            } as never),
          ),
        );
      },
    );
    m.place([-0.2, 0, -0.8], 'look', 'stand', 170);
  },
});
function hoop2(t: Tris, y: number, r: number): void {
  lathe(t, [p(r - 0.02, y - 0.02), p(r + 0.02, y - 0.02), p(r + 0.02, y + 0.02), p(r - 0.02, y + 0.02)], 18);
}

/** A suit of armour. He does the dusting. He is what wants dusting. */
export const armour = piece({
  id: 'in_c023_2_armour',
  name: 'Armour with a duster',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part('walnut', (t) => soft(t, -0.4, 0.4, 0, 0.12, -0.34, 0.34, 0.03), satin);
    m.toy(
      {
        name: 'suit of armour',
        on: true,
        sound: 'squeak',
        says: [
          'Achoo. (It echoed.)',
          'There’s nobody in him. He says it’s quiet.',
          'He’s from 1450. He finishes at five.',
          'A sword? Very bad for dusting.',
        ],
      },
      () => {
        m.at({ at: [0, 0.12, 0], scale: 1.12 }, () => {
          m.part(
            'steel',
            (t) => {
              for (const s of [-1, 1]) {
                pipe(
                  t,
                  [v(s * 0.13, 0.08, 0), v(s * 0.14, 0.42, -0.01), v(s * 0.12, 0.76, 0)],
                  [0.075, 0.07, 0.1],
                  9,
                );
                soft(t, s * 0.14 - 0.075, s * 0.14 + 0.075, 0, 0.09, -0.24, 0.07, 0.03);
                ball(t, s * 0.14, 0.44, -0.05, 0.08, 1, 8, 5);
                ball(t, s * 0.29, 1.26, 0, 0.13, 0.9, 10, 6);
              }
              lathe(
                t,
                [p(0.24, 0.72), p(0.19, 0.86), p(0.27, 1.1), p(0.25, 1.28), p(0.1, 1.38), p(0, 1.38)],
                16,
              );
              pipe(
                t,
                bend([-0.32, 1.2, 0], [-0.42, 0.94, 0], [-0.26, 0.86, -0.16], 4),
                [0.07, 0.065, 0.06],
                8,
              );
            },
            shiny,
          );
          m.part(
            'chrome',
            (t) => {
              lathe(t, [p(0.245, 0.7), p(0.27, 0.74), p(0.2, 0.8)], 16);
              lathe(t, [p(0.13, 1.36), p(0.19, 1.42), p(0.2, 1.62), p(0.14, 1.76), p(0, 1.8)], 16);
              board(t, [p(-0.03, 1.02), p(0.03, 1.02), p(0.05, 1.28), p(-0.05, 1.28)], -0.285, 0.03, 0.008);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              box(t, -0.12, 0.12, 1.58, 1.625, -0.205, -0.15);
              for (let i = 0; i < 3; i++)
                box(t, -0.07 + i * 0.055, -0.045 + i * 0.055, 1.44, 1.52, -0.206, -0.15);
            },
            flat,
          );
          m.part(
            'red',
            (t) => {
              pipe(
                t,
                bend([0, 1.78, 0.02], [0.02, 2.14, 0.06], [0.05, 1.86, 0.36], 5),
                [0.05, 0.085, 0.1, 0.07, 0.03],
                8,
              );
            },
            matt,
          );
          // The arm that dusts, and what it dusts with.
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0.3, 1.26, 0], by: 0.3, every: 0.55 }, () => {
            m.part(
              'steel',
              (t) => {
                pipe(
                  t,
                  bend([0.32, 1.24, 0], [0.56, 1.12, -0.08], [0.58, 1.42, -0.18], 4),
                  [0.075, 0.07, 0.065],
                  8,
                );
                ball(t, 0.58, 1.46, -0.18, 0.075, 1, 8, 5);
              },
              shiny,
            );
            m.part('oak', (t) => pipe(t, [v(0.56, 1.34, -0.17), v(0.66, 1.78, -0.22)], 0.018, 6));
            m.part(
              'flamingo',
              (t) =>
                around(7, (c, s, i) =>
                  pipe(
                    t,
                    bend(
                      [0.66, 1.74, -0.22],
                      [0.68 + c * 0.13, 1.95, -0.23 + s * 0.13],
                      [0.7 + c * 0.22, 1.9 + (i % 2) * 0.12, -0.24 + s * 0.22],
                      4,
                    ),
                    [0.03, 0.06, 0.055, 0.02],
                    6,
                  ),
                ),
              matt,
            );
          });
          for (let i = 0; i < 4; i++)
            m.move({ k: 'ride', way: [0.18, -0.7, -0.1], every: 2.2, phase: i / 4 }, () =>
              m.part('snow', (t) => ball(t, 0.6 + (speck(i, 4) - 0.5) * 0.4, 1.72, -0.3, 0.025, 1, 5, 3), {
                casts: false,
              }),
            );
        });
      },
    );
    m.solidRound(0, 0, 0.42, 2.1);
  },
});

/** A carpet, nearly new. One careful owner. It would like to go out. */
export const carpet = piece({
  id: 'in_c023_2_carpet',
  name: 'Carpet that hovers',
  shelf: 'seats',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 1.9, 1, 3, 0.1), d: size('Depth', 1.15, 0.7, 2, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'carpet',
        on: true,
        sound: 'swish',
        says: [
          'It wants a walk.',
          'Hold on. No, really, hold on.',
          'It does nought to ceiling in two seconds.',
          'Ex-display. Ex-palace.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.13, 0], every: 1.9 }, () => {
          const n = 10;
          const y = (i: number) => 0.44 + sin(i * 0.85) * 0.055;
          const X = (i: number) => (i / n - 0.5) * o.w;
          const band = (c: string, z0: number, z1: number, up: number, i0 = 0, i1 = n) =>
            m.part(
              c,
              (t) => {
                for (let i = i0; i < i1; i++)
                  facing(
                    t,
                    [
                      v(X(i), y(i) + up, z0),
                      v(X(i + 1), y(i + 1) + up, z0),
                      v(X(i + 1), y(i + 1) + up, z1),
                      v(X(i), y(i) + up, z1),
                    ],
                    [0, 1, 0],
                  );
              },
              { gloss: 0.1, crease: 60 },
            );
          const D = o.d / 2;
          m.part(
            'wine',
            (t) => {
              for (let i = 0; i < n; i++) {
                facing(
                  t,
                  [
                    v(X(i), y(i) - 0.05, -D),
                    v(X(i + 1), y(i + 1) - 0.05, -D),
                    v(X(i + 1), y(i + 1), -D),
                    v(X(i), y(i), -D),
                  ],
                  [0, 0, -1],
                );
                facing(
                  t,
                  [
                    v(X(i), y(i) - 0.05, D),
                    v(X(i + 1), y(i + 1) - 0.05, D),
                    v(X(i + 1), y(i + 1), D),
                    v(X(i), y(i), D),
                  ],
                  [0, 0, 1],
                );
                facing(
                  t,
                  [
                    v(X(i), y(i) - 0.05, -D),
                    v(X(i + 1), y(i + 1) - 0.05, -D),
                    v(X(i + 1), y(i + 1) - 0.05, D),
                    v(X(i), y(i) - 0.05, D),
                  ],
                  [0, -1, 0],
                );
              }
            },
            matt,
          );
          band('red', -D, D, 0);
          band('sunflower', -D * 0.8, D * 0.8, 0.006, 1, n - 1);
          band('navy', -D * 0.68, D * 0.68, 0.012, 1, n - 1);
          band('tomato', -D * 0.3, D * 0.3, 0.018, 3, n - 3);
          m.part(
            'sunflower',
            (t) => {
              for (const s of [-1, 1]) {
                for (let i = 0; i < 8; i++) {
                  const z = (i / 7 - 0.5) * o.d * 0.94;
                  const e = s < 0 ? 0 : n;
                  facing2(t, [
                    v(X(e), y(e), z - 0.03),
                    v(X(e), y(e), z + 0.03),
                    v(X(e) + s * 0.14, y(e) - 0.05, z),
                  ]);
                }
              }
            },
            matt,
          );
          m.at({ at: [o.w * 0.3, y(8) + 0.02, 0.05] }, () => {
            m.part(
              'gold',
              (t) => {
                lathe(t, [p(0.07, 0), p(0.03, 0.03), p(0.12, 0.1), p(0.05, 0.17), p(0, 0.2)], 12);
                pipe(
                  t,
                  bend([-0.09, 0.09, 0], [-0.22, 0.09, 0], [-0.25, 0.19, 0], 4),
                  [0.045, 0.03, 0.025],
                  6,
                );
                pipe(t, bend([0.1, 0.13, 0], [0.24, 0.18, 0], [0.1, 0.05, 0], 4), 0.014, 5);
              },
              shiny,
            );
          });
          m.part(
            'butter',
            (t) => {
              soft(t, -o.w * 0.16, o.w * 0.12, y(4) + 0.01, y(4) + 0.13, -0.2, 0.26, 0.05);
            },
            matt,
          );
        }),
    );
    // Its shadow, and the ticket.
    m.part('ink', (t) => disc(t, 0, 0.012, 0, o.d * 0.45, 14, 0.8), { clear: true, casts: false, crease: 0 });
    m.solid(-o.w / 2, o.w / 2, -o.d / 2, o.d / 2, 0.5);
    m.place([-0.05, 0.56, 0], 'rest', 'sit', 0);
  },
});

/** Two trunks and a tea chest: the counter. */
export const counter = piece({
  id: 'in_c023_2_counter',
  name: 'Counter of trunks',
  shelf: 'shop',
  zero: 'middle',
  params: {},
  build(_o, m) {
    const trunk = (x0: number, x1: number, y0: number, y1: number, c: string) => {
      m.part(c, (t) => soft(t, x0, x1, y0, y1, -0.34, 0.34, 0.035), satin);
      m.part(
        'gold',
        (t) => {
          for (const x of [x0 + 0.02, x1 - 0.12])
            soft(t, x, x + 0.1, y0 - 0.004, y1 + 0.008, -0.352, 0.352, 0.01);
          const c0 = (x0 + x1) / 2;
          soft(t, c0 - 0.07, c0 + 0.07, y1 - 0.2, y1 - 0.06, -0.375, -0.33, 0.01);
        },
        shiny,
      );
      m.part(
        'ink',
        (t) => {
          const c0 = (x0 + x1) / 2;
          board(t, round(8, 0.018, c0, y1 - 0.12), -0.38, 0.01);
        },
        flat,
      );
    };
    trunk(-1.12, 0.1, 0, 0.5, 'tomato');
    trunk(0.14, 1.12, 0, 0.62, 'teal');
    trunk(-1.02, 0.0, 0.5, 0.94, 'teal-');
    trunk(0.04, 1.08, 0.62, 0.94, 'crust');
    // Labels, from everywhere.
    ['butter', 'flamingo', 'sky'].forEach((c, k) =>
      m.part(
        c,
        (t) => {
          const at = [
            [-0.85, 0.24],
            [0.42, 0.22],
            [-0.32, 0.72],
          ][k]!;
          if (k === 1) board(t, round(10, 0.085, at[0], at[1]), -0.352, 0.008);
          else
            board(
              t,
              [
                p(at[0]! - 0.1, at[1]! - 0.06),
                p(at[0]! + 0.08, at[1]! - 0.08),
                p(at[0]! + 0.1, at[1]! + 0.05),
                p(at[0]! - 0.08, at[1]! + 0.07),
              ],
              -0.352,
              0.008,
            );
        },
        flat,
      ),
    );
    m.at({ at: [0.72, 0.94, 0] }, () =>
      tillOn(m, 'brass', ['Ker-chunk. It only takes doubloons.', 'It’s an antique. So’s the change.']),
    );
    // A telephone nobody has answered since 1911.
    m.toy(
      {
        name: 'old telephone',
        kind: 'once',
        secs: 2.6,
        sound: 'ring',
        says: [
          'It’s for 1911.',
          'Hello? Yes. No. It sank.',
          'Don’t answer it! It’ll be my great-grandmother.',
        ],
      },
      () =>
        m.at({ at: [-0.6, 0.94, 0] }, () => {
          m.part(
            'ink',
            (t) => {
              lathe(t, [p(0.16, 0), p(0.15, 0.03), p(0.045, 0.06), p(0.035, 0.34), p(0, 0.34)], 14);
            },
            shiny,
          );
          m.part(
            'gold',
            (t) => {
              lathe(t, [p(0.05, 0.05), p(0.05, 0.08)], 12);
              pipe(t, [v(0, 0.33, 0), v(0, 0.36, -0.08)], [0.03, 0.06], 9);
              pipe(t, [v(-0.02, 0.26, 0), v(-0.12, 0.28, 0)], 0.012, 5);
            },
            shiny,
          );
          m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.12 }, () =>
            m.part(
              'ink',
              (t) => {
                pipe(t, [v(-0.14, 0.12, 0), v(-0.14, 0.31, 0)], 0.03, 8);
                lathe(t, [p(0.035, 0.31), p(0.06, 0.37), p(0, 0.37)], 10, -0.14, 0);
              },
              shiny,
            ),
          );
        }),
    );
    m.at({ at: [-0.1, 0.94, -0.05] }, () => {
      m.part(
        'teal',
        (t) => {
          lathe(t, [p(0.05, 0), p(0.1, 0.09), p(0.06, 0.2), p(0.035, 0.28), p(0.055, 0.32)], 12);
        },
        shiny,
      );
      m.part(
        'snow',
        (t) => {
          around(8, (c, s) => ball(t, c * 0.097, 0.1, s * 0.097, 0.014, 1, 5, 3));
        },
        flat,
      );
    });
    m.solid(-1.14, 1.14, -0.36, 0.36, 0.94);
    m.place([0.1, 0, 0.82], 'serve', 'serve', 0);
    m.place([0.2, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** A throne, reduced. */
export const throne = piece({
  id: 'in_c023_2_throne',
  name: 'Throne, reduced',
  shelf: 'seats',
  zero: 'middle',
  params: { skin: skin('plum') },
  build(o, m) {
    m.part(
      'gold',
      (t) => {
        for (const x of [-1, 1])
          for (const z of [-1, 1]) {
            ball(t, x * 0.36, 0.07, z * 0.28, 0.075, 0.9, 8, 5);
            pipe(t, [v(x * 0.36, 0.1, z * 0.28), v(x * 0.36, 0.42, z * 0.28)], 0.05, 7);
          }
        soft(t, -0.44, 0.44, 0.38, 0.48, -0.36, 0.36, 0.03);
        board(
          t,
          [
            p(-0.42, 0.46),
            p(0.42, 0.46),
            p(0.46, 1.42),
            p(0.3, 1.5),
            p(0.24, 1.7),
            p(0.12, 1.54),
            p(0, 1.82),
            p(-0.12, 1.54),
            p(-0.24, 1.7),
            p(-0.3, 1.5),
            p(-0.46, 1.42),
          ],
          0.24,
          0.12,
          0.02,
        );
        for (const s of [-1, 1]) {
          pipe(t, bend([s * 0.42, 0.98, 0.26], [s * 0.44, 0.94, -0.1], [s * 0.42, 0.82, -0.36], 5), 0.05, 7);
          ball(t, s * 0.42, 0.82, -0.36, 0.08, 1, 9, 5);
          pipe(t, [v(s * 0.42, 0.46, -0.3), v(s * 0.42, 0.8, -0.33)], 0.04, 6);
        }
      },
      shiny,
    );
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.38, 0.38, 0.46, 0.6, -0.34, 0.24, 0.05);
        soft(t, -0.32, 0.32, 0.66, 1.36, 0.18, 0.26, 0.04);
      },
      { gloss: 0.4 },
    );
    m.part('red', (t) => ball(t, 0, 1.6, 0.23, 0.06, 1, 8, 5), shiny);
    m.toy(
      {
        name: 'price ticket',
        kind: 'once',
        secs: 1.6,
        sound: 'tap',
        says: ['Was: a kingdom. Now: forty dollars.', 'You’re sitting in history. Mind the spring.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.42, 0.98, -0.1], by: 0.4, every: 0.4 }, () => {
          m.part(
            'tomato',
            (t) => {
              board(
                t,
                [p(0.33, 0.48), p(0.51, 0.48), p(0.51, 0.74), p(0.42, 0.82), p(0.33, 0.74)],
                -0.42,
                0.015,
              );
            },
            satin,
          );
          m.part(
            'snow',
            (t) => {
              soft(t, 0.36, 0.48, 0.62, 0.64, -0.428, -0.41, 0.001);
              soft(t, 0.36, 0.48, 0.56, 0.58, -0.428, -0.41, 0.001);
            },
            flat,
          );
        }),
    );
    m.place([0, 0.6, -0.04], 'rest', 'sit', 0);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C023-2',
  name: 'Antique shop',
  w: 8.4,
  d: 6.4,
  h: 3.8,
  floor: 'boards',
  paper: 'planks',
  dim: 0.15,
  paint: {
    floor: 'lagoon',
    floor2: 'verdigris',
    wall: 'larch',
    wall2: 'oak',
    trim: 'walnut',
    one: 'teal',
    two: 'red',
    three: 'sunflower',
    wood: 'walnut',
    metal: 'gold',
  },
  says: [
    'It’s old. It’s very old. It’s from before lunch.',
    'We’re in the chest. Somebody’s bound to come back for it.',
    'My nan’s got one of those. My nan’s got that one!',
    'If you break it, you’ve bought it. If you’ve bought it, please don’t.',
    'That parrot looked at me.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.5, h: 2.7, top: 'round', glass: true, c: 'teal' },
    { kind: 'window', wall: 'front', along: 2.5, w: 1.7, h: 2, up: 0.6, c: 'gold' },
    { kind: 'window', wall: 'front', along: -2.5, w: 1.7, h: 2, up: 0.6, c: 'gold' },
    { kind: 'window', wall: 'left', along: 0, w: 1.4, h: 1.4, up: 1.4, c: 'gold' },
  ],
  pieces: [
    { p: 'in_c023_2_straps', wall: ['back', 0], o: { w: 8.4, h: 3.8, n: 4, rail: 3.5 } },
    { p: 'in_c023_2_straps', wall: ['left', 0], o: { w: 6.4, h: 3.8, n: 2, rail: 3.5 } },
    { p: 'in_c023_2_straps', wall: ['right', 0], o: { w: 6.4, h: 3.8, n: 3, rail: 3.5 } },
    { p: 'in_c023_2_clock', wall: ['back', 2.35] },
    { p: 'in_c023_2_map', wall: ['back', -2.7, 2.3], o: { w: 2.4, h: 1.6 } },
    { p: 'in_c023_2_counter', at: [1.5, 0, 1.35], deg: -8 },
    { p: 'in_c023_2_gold', at: [3.0, 0, -0.25], o: { r: 0.95, h: 0.95, seed: 3 } },
    { p: 'in_c023_2_gold', at: [3.05, 0, -2.0], o: { r: 0.8, h: 0.55, n: 26, seed: 7 } },
    { p: 'in_c023_2_gold', at: [-3.25, 0, 0.75], o: { r: 0.8, h: 0.8, n: 28, seed: 12 } },
    { p: 'in_c023_2_gold', at: [-0.6, 0, 2.4], o: { r: 0.6, h: 0.5, n: 18, seed: 5 } },
    { p: 'in_c023_2_armour', at: [-3.35, 0, -0.75], deg: 40 },
    { p: 'in_c023_2_throne', at: [-3.05, 0, -2.15], deg: 32 },
    { p: 'in_c023_2_carpet', at: [-0.9, 0, -0.75], deg: 14, o: { w: 2, d: 1.2 } },
    { p: 'in_c023_2_parrot', at: [1.25, 0, -1.55], deg: 6 },
    { p: 'in_pendant', at: [1.6, 0, 0.5], o: { kind: 'lantern', skin: 'gold', drop: 0.8, power: 1.2 } },
    { p: 'in_pendant', at: [-1.6, 0, 0.6], o: { kind: 'lantern', skin: 'gold', drop: 0.8, power: 1.2 } },
  ],
};
export default room;
