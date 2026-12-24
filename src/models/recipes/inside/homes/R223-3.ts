import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { around, cloth, disc, eyes, flat, lit, matt, satin, shiny } from './_tower';

/** The sunburst off the top of the tower, on the wall: silver arches, one in the other, with rays and small lights. */
export const burst = piece({
  id: 'in_r223_3_burst',
  name: 'Sunburst on the wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 3.6, 1, 6, 0.1),
    h: size('Height', 3.3, 1, 5, 0.1),
    n: count('Arches', 3, 1, 5),
    skin: skin('silver'),
  },
  build(o, m) {
    const arch = (k: number): V3[] => {
      const [w, h] = [(o.w / 2) * k, o.h * (0.42 + 0.58 * k)];
      const up = Math.max(0.02, h - w);
      return [
        v(w, 0, 0),
        v(w, up * 0.5, 0),
        ...Array.from({ length: 13 }, (_, i): V3 => {
          const a = (i / 12) * 3.14159;
          return v(cos(a) * w, up + sin(a) * Math.min(w, h - 0.02), 0);
        }),
        v(-w, up * 0.5, 0),
        v(-w, 0, 0),
      ];
    };
    for (let i = 0; i < o.n; i++) {
      const k = 1 - i * (0.66 / o.n);
      const q = arch(k);
      m.part(
        i % 2 ? 'navy' : 'slate',
        (t) =>
          facing(
            t,
            q.map(([x, y]) => v(x, y, -0.012 - i * 0.012)),
            [0, 0, -1],
          ),
        { gloss: 0.9, casts: false, crease: 0 },
      );
      m.part(
        o.skin,
        (t) =>
          pipe(
            t,
            q.map(([x, y]) => v(x, y, -0.03 - i * 0.012)),
            0.045,
            6,
          ),
        shiny,
      );
    }
    // The rays between, long triangles of silver, and in each a window's worth of light.
    m.toy(
      {
        name: 'sunburst',
        sound: 'chime',
        dusk: true,
        says: [
          'Darling, it’s only the wall.',
          'Every evening, on the dot of fabulous.',
          'It’s the top of the building. We brought some in.',
        ],
      },
      () => {
        for (let i = 0; i < 9; i++) {
          const a = 0.3 + (i / 8) * 2.54;
          const [w, h] = [o.w / 2, o.h];
          const r0 = 0.42 * w;
          const r1 = (i % 2 ? 0.74 : 0.93) * w;
          const y0 = h - w;
          const tri = (k: number, e: number): P2[] => [
            p(cos(a - e) * r0, y0 + sin(a - e) * r0),
            p(cos(a) * (r0 + (r1 - r0) * k), y0 + sin(a) * (r0 + (r1 - r0) * k)),
            p(cos(a + e) * r0, y0 + sin(a + e) * r0),
          ];
          m.part(o.skin, (t) => board(t, tri(1, 0.13), -0.085, 0.03), shiny);
          m.part('bulb', (t) => board(t, tri(0.72, 0.07), -0.098, 0.012), lit);
        }
        m.lamp([0, o.h - o.w / 2 + 0.3, -0.7], 'bulb', 1.3, 5.2);
      },
    );
  },
});

/** Forty bulbs round a mirror. One needs to be sure. */
export const dressing = piece({
  id: 'in_r223_3_dressing',
  name: 'Dressing table of forty bulbs',
  shelf: 'lights',
  zero: 'back',
  params: { skin: skin('slate') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) soft(t, s * 0.52 - 0.2, s * 0.52 + 0.2, 0, 0.68, -0.48, -0.03, 0.03);
        soft(t, -0.78, 0.78, 0.68, 0.76, -0.54, 0, 0.025);
      },
      shiny,
    );
    m.part(
      'silver',
      (t) => {
        for (const s of [-1, 1])
          for (let k = 0; k < 3; k++) {
            soft(t, s * 0.52 - 0.17, s * 0.52 + 0.17, 0.08 + k * 0.2, 0.25 + k * 0.2, -0.5, -0.47, 0.01);
            ball(t, s * 0.52, 0.165 + k * 0.2, -0.52, 0.022, 1, 6, 4);
          }
        pipe(t, [v(-0.78, 0.72, -0.545), v(0.78, 0.72, -0.545)], 0.014, 4);
      },
      shiny,
    );
    const [W, y0, H] = [0.68, 0.84, 1.15];
    m.part('silver', (t) => soft(t, -W - 0.09, W + 0.09, y0 - 0.08, y0 + H + 0.09, -0.07, 0, 0.03), shiny);
    m.part(
      'ice',
      (t) =>
        facing(
          t,
          [
            v(-W + 0.05, y0 + 0.05, -0.075),
            v(W - 0.05, y0 + 0.05, -0.075),
            v(W - 0.05, y0 + H - 0.05, -0.075),
            v(-W + 0.05, y0 + H - 0.05, -0.075),
          ],
          [0, 0, -1],
        ),
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        for (const [x, w] of [
          [0.3, 0.09],
          [0.12, 0.04],
        ] as const)
          facing(
            t,
            [
              v(x + 0.2, y0 + 0.08, -0.077),
              v(x + 0.2 - w, y0 + 0.08, -0.077),
              v(x - 0.25 - w, y0 + H - 0.08, -0.077),
              v(x - 0.25, y0 + H - 0.08, -0.077),
            ],
            [0, 0, -1],
          );
      },
      { ...flat, gloss: 1 },
    );
    m.toy(
      {
        name: 'forty bulbs',
        sound: 'click',
        dusk: true,
        says: [
          'Thirty-nine. Somebody’s borrowed one.',
          'You look marvellous. It’s the bulbs. It isn’t the bulbs.',
        ],
      },
      () => {
        m.part(
          'bulb',
          (t) => {
            for (let i = 0; i < 40; i++) {
              const k = (i / 40) * 2 * (2 * W + H);
              const e = 2 * W;
              const [x, y] =
                k < e
                  ? [-W + k, y0]
                  : k < e + H
                    ? [W, y0 + (k - e)]
                    : k < 2 * e + H
                      ? [W - (k - e - H), y0 + H]
                      : [-W, y0 + H - (k - 2 * e - H)];
              ball(t, x, y, -0.1, 0.035, 1, 7, 4);
            }
          },
          lit,
        );
        m.lamp([0, y0 + H * 0.5, -0.65], 'bulb', 1.15, 4.4);
      },
    );
    m.part(
      'tomato',
      (t) => {
        lathe(
          t,
          [p(0, 0.76), p(0.03, 0.76), p(0.03, 0.83), p(0.018, 0.84), p(0.018, 0.89), p(0, 0.9)],
          9,
          0.5,
          -0.3,
        );
      },
      shiny,
    );
    m.part(
      'icing',
      (t) => {
        ball(t, 0.28, 0.82, -0.33, 0.06, 1, 9, 5);
        lathe(t, [p(0, 0.76), p(0.09, 0.76), p(0.09, 0.81), p(0, 0.82)], 12, -0.42, -0.3);
        ball(t, -0.42, 0.85, -0.3, 0.06, 0.6, 9, 5);
      },
      matt,
    );
    m.part(
      'gold',
      (t) => lathe(t, [p(0, 0.88), p(0.02, 0.88), p(0.02, 0.92), p(0, 0.94)], 8, 0.28, -0.33),
      shiny,
    );
    // A stool, silver at the foot.
    m.at({ at: [0, 0, -0.95] }, () => {
      m.part(
        'silver',
        (t) => lathe(t, [p(0, 0), p(0.2, 0), p(0.2, 0.03), p(0.04, 0.07), p(0.04, 0.38), p(0, 0.38)], 14),
        shiny,
      );
      m.part('two', (t) => drum(t, 0, 0, 0.38, 0.5, 0.24, 18, 0.05), matt);
    });
  },
});

/** The cocktail cabinet; only it is all milk shakes. */
export const cabinet = piece({
  id: 'in_r223_3_shakes',
  name: 'Milk shake cabinet',
  shelf: 'kitchen',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 1.7, 1, 3, 0.1), skin: skin('slate') },
  build(o, m) {
    const w = o.w / 2;
    m.solid(-w, w, -0.62, 0, 1.1);
    m.part(
      o.skin,
      (t) => {
        soft(t, -w, w, 0.06, 1.0, -0.55, 0, 0.12);
      },
      shiny,
    );
    m.part(
      'silver',
      (t) => {
        soft(t, -w - 0.05, w + 0.05, 1.0, 1.07, -0.64, 0, 0.03);
        soft(t, -w + 0.06, w - 0.06, 0, 0.08, -0.5, -0.04, 0.02);
        for (let i = 0; i < 7; i++) {
          const a = 0.25 + (i / 6) * 2.64;
          pipe(
            t,
            [v(cos(a) * 0.12, 0.2 + sin(a) * 0.12, -0.562), v(cos(a) * w * 0.86, 0.2 + sin(a) * 0.7, -0.562)],
            0.013,
            4,
          );
        }
      },
      shiny,
    );
    // Behind, shelves of glasses, on a mirror.
    m.part('ice', (t) => soft(t, -w + 0.06, w - 0.06, 1.12, 2.05, -0.05, 0, 0.02), shiny);
    m.part(
      'silver',
      (t) => {
        for (const y of [1.45, 1.8]) soft(t, -w + 0.04, w - 0.04, y - 0.02, y, -0.2, 0, 0.006);
        pipe(
          t,
          [
            v(-w + 0.05, 1.1, -0.04),
            v(-w + 0.05, 1.8, -0.04),
            ...Array.from({ length: 9 }, (_, i): V3 =>
              v(-cos((i / 8) * 3.14159) * (w - 0.05), 1.8 + sin((i / 8) * 3.14159) * 0.42, -0.04),
            ),
            v(w - 0.05, 1.1, -0.04),
          ],
          0.03,
          6,
        );
      },
      shiny,
    );
    const shake = (x: number, y: number, z: number, c: string, k: number) => {
      m.part(
        c,
        (t) =>
          lathe(
            t,
            [
              p(0, y),
              p(0.04 * k, y),
              p(0.018 * k, y + 0.03 * k),
              p(0.045 * k, y + 0.07 * k),
              p(0.062 * k, y + 0.22 * k),
              p(0, y + 0.22 * k),
            ],
            11,
            x,
            z,
          ),
        shiny,
      );
      m.part(
        'snow',
        (t) => {
          ball(t, x, y + 0.24 * k, z, 0.052 * k, 0.8, 8, 5);
          ball(t, x, y + 0.285 * k, z, 0.032 * k, 0.9, 7, 4);
        },
        matt,
      );
      m.part(
        'tomato',
        (t) => {
          ball(t, x, y + 0.325 * k, z, 0.018 * k, 1, 6, 4);
          pipe(t, [v(x + 0.02 * k, y + 0.2 * k, z), v(x + 0.05 * k, y + 0.4 * k, z)], 0.008 * k, 4);
        },
        shiny,
      );
    };
    ['icing', 'choc', 'lemon', 'mint', 'lavender'].forEach((c, i) =>
      shake(w - 0.24 - i * ((o.w - 0.48) / 4), 1.45, -0.12, c, 0.72),
    );
    m.toy(
      {
        name: 'milk shakes',
        kind: 'once',
        secs: 2.4,
        sound: 'glug',
        says: [
          'Shaken. Not stirred. Not shared.',
          'Strawberry, on the rocks. No: just strawberry.',
          'The usual, sir? Two straws?',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.25, 0], every: 0.4 }, () =>
          m.at({ at: [w - 0.35, 1.07, -0.32], tip: 12 }, () =>
            m.part(
              'silver',
              (t) =>
                lathe(
                  t,
                  [
                    p(0, 0),
                    p(0.06, 0),
                    p(0.085, 0.2),
                    p(0.07, 0.25),
                    p(0.05, 0.3),
                    p(0.03, 0.34),
                    p(0, 0.35),
                  ],
                  12,
                ),
              shiny,
            ),
          ),
        );
        for (const [x, c] of [
          [0.05, 'icing'],
          [-0.24, 'choc'],
          [-0.52, 'lemon'],
        ] as const)
          shake(x, 1.07, -0.36, c, 1);
      },
    );
    m.place([0, 0, -1.05], 'cook', 'work', 180);
  },
});

/** A white piano. (It is the building's idea of a joke that it has only white keys.) */
export const piano = piece({
  id: 'in_r223_3_piano',
  name: 'White piano',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('snow') },
  build(o, m) {
    m.solid(-0.78, 0.78, -0.55, 1.05, 1.05);
    // (Its keys to the front, its tail to the back.)
    const tail: P2[] = [
      p(-0.76, -0.4),
      p(0.76, -0.4),
      p(0.76, 0.35),
      p(0.55, 0.85),
      p(0.15, 1.05),
      p(-0.3, 1.05),
      p(-0.76, 0.8),
    ];
    const flatShape = (t: number[], y0: number, y1: number, k = 1) => {
      facing(
        t,
        tail.map(([x, z]) => v(x * k, y1, z * k)),
        [0, 1, 0],
      );
      tail.forEach(([x, z], i) => {
        const [a, b] = tail[(i + 1) % tail.length]!;
        const [nx, nz] = [b - z, -(a - x)];
        facing(
          t,
          [v(x * k, y0, z * k), v(a * k, y0, b * k), v(a * k, y1, b * k), v(x * k, y1, z * k)],
          [nx, 0, nz].map((q) => q * (nx * (x + a) + nz * (z + b - 0.6) > 0 ? 1 : -1)) as V3,
        );
      });
    };
    m.part(
      o.skin,
      (t) => {
        flatShape(t, 0.62, 0.9);
        soft(t, -0.76, 0.76, 0.6, 0.72, -0.56, -0.36, 0.02);
        for (const [x, z] of [
          [-0.62, -0.3],
          [0.62, -0.3],
          [-0.1, 0.85],
        ] as const)
          lathe(t, [p(0, 0.05), p(0.03, 0.05), p(0.045, 0.3), p(0.065, 0.62)], 9, x, z);
      },
      { ...shiny, crease: 0 },
    );
    m.part(
      'brass',
      (t) => {
        for (const [x, z] of [
          [-0.62, -0.3],
          [0.62, -0.3],
          [-0.1, 0.85],
        ] as const)
          ball(t, x, 0.035, z, 0.035, 1, 7, 4);
      },
      shiny,
    );
    m.part(
      'ink',
      (t) => {
        soft(t, -0.7, 0.7, 0.72, 0.74, -0.54, -0.4, 0.003);
      },
      matt,
    );
    m.part(
      'gold',
      (t) =>
        facing(
          t,
          tail.map(([x, z]) => v(x * 0.92, 0.905, z * 0.92 + 0.02)),
          [0, 1, 0],
        ),
      { ...flat, gloss: 0.8 },
    );
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const x = -0.6 + i * 0.15;
          pipe(t, [v(x, 0.915, -0.28), v(x * 0.8 - 0.05, 0.915, 0.55 + 0.3 * (1 - Math.abs(x)))], 0.004, 3);
        }
      },
      { casts: false },
    );
    // The lid, up on its stick: a mirror, of course.
    m.at({ at: [-0.76, 0.92, 0], tip: 38 }, () => {
      m.part(
        o.skin,
        (t) => {
          facing(
            t,
            tail.map(([x, z]) => v(x + 0.76, 0.0, z)),
            [0, 1, 0],
          );
        },
        shiny,
      );
      m.part(
        'slate',
        (t) =>
          facing(
            t,
            tail.map(([x, z]) => v(x + 0.76, -0.012, z)),
            [0, -1, 0],
          ),
        shiny,
      );
    });
    m.part('brass', (t) => pipe(t, [v(0.6, 0.9, 0.1), v(0.35, 1.72, 0.1)], 0.014, 5), shiny);
    // Keys that play by themselves, all white.
    m.toy(
      {
        name: 'piano',
        kind: 'once',
        secs: 4,
        sound: 'piano',
        says: [
          'It only does the happy notes.',
          'All white keys. The black ones clashed.',
          'It’s playing itself. It’s very pleased with itself.',
        ],
      },
      () => {
        for (let q = 0; q < 4; q++)
          m.move({ k: 'bob', way: [0, -0.018, 0], every: 0.5, phase: q / 4 }, () =>
            m.part(
              'milk',
              (t) => {
                for (let i = q; i < 16; i += 4)
                  soft(t, -0.69 + i * 0.0863, -0.69 + i * 0.0863 + 0.08, 0.735, 0.762, -0.55, -0.4, 0.005);
              },
              shiny,
            ),
          );
        for (let i = 0; i < 3; i++)
          m.move({ k: 'flicker', at: [0, 1.1, -0.2], by: 0, rate: 1 }, () =>
            m.move({ k: 'ride', way: [0.25 * (i - 1), 0.9, -0.1], every: 1.8, phase: i / 3 }, () =>
              m.part(
                ['silver', 'gold', 'icing'][i]!,
                (t) => {
                  const x = (i - 1) * 0.3;
                  ball(t, x, 1.05, -0.2, 0.06, 0.8, 8, 5);
                  pipe(
                    t,
                    [v(x + 0.05, 1.06, -0.2), v(x + 0.05, 1.32, -0.2), v(x - 0.05, 1.25, -0.2)],
                    0.013,
                    4,
                  );
                },
                shiny,
              ),
            ),
          );
      },
    );
    m.at({ at: [0, 0, -1.0] }, () => {
      m.part(
        'silver',
        (t) => {
          for (const s of [-1, 1])
            pipe(t, [v(s * 0.26, 0, -0.1), v(s * 0.26, 0.42, 0), v(s * 0.26, 0, 0.1)], 0.018, 5);
        },
        shiny,
      );
      m.part('two', (t) => soft(t, -0.34, 0.34, 0.42, 0.52, -0.17, 0.17, 0.045), matt);
      m.solid(-0.34, 0.34, -0.17, 0.17, 0.5);
      m.place([0, 0.51, 0], 'play', 'sit', 180);
    });
  },
});

/** The leopard-skin rug. Do look where you tread: she is only resting. */
export const leopard = piece({
  id: 'in_r223_3_leopard',
  name: 'Leopard who looks like a rug',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 1.25, 0.7, 2, 0.05), skin: skin('sunflower') },
  build: (o, m) =>
    m.at({ scale: o.s }, () => {
      m.toy(
        {
          name: 'leopard rug',
          kind: 'once',
          secs: 3.2,
          sound: 'roar',
          says: [
            '“I beg your pardon. That was my tail.”',
            'It’s not a rug. It never was a rug.',
            'She does it to people she likes.',
          ],
        },
        () => {
          // Flat out: four paws, a tail.
          m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.8 }, () => {
            m.part(
              o.skin,
              (t) => {
                lathe(
                  t,
                  [p(0, 0.02), p(0.42, 0.02), p(0.46, 0.05), p(0.4, 0.1), p(0, 0.15)].map(([a, b]) =>
                    p(a, b),
                  ),
                  16,
                  0,
                  0.1,
                );
                for (const s of [-1, 1])
                  for (const z of [-0.2, 0.5])
                    pipe(
                      t,
                      [
                        v(s * 0.25, 0.07, z * 0.7 + 0.03),
                        v(s * 0.58, 0.05, z + (z > 0 ? 0.12 : -0.1)),
                        v(s * 0.7, 0.05, z + (z > 0 ? 0.18 : -0.18)),
                      ],
                      [0.11, 0.075, 0.09],
                      8,
                    );
              },
              matt,
            );
            m.part(
              'ink',
              (t) => {
                for (let i = 0; i < 15; i++) {
                  const [a, q] = [i * 2.4, 0.1 * Math.sqrt(i)];
                  const [x, z] = [cos(a) * q, 0.1 + sin(a) * q];
                  const y = 0.152 - q * q * 0.36;
                  for (let k = 0; k < 3; k++)
                    ball(t, x + cos(a + k * 2.1) * 0.035, y, z + sin(a + k * 2.1) * 0.035, 0.019, 0.5, 5, 3);
                }
                for (const s of [-1, 1])
                  for (const z of [-0.26, 0.56]) ball(t, s * 0.52, 0.115, z, 0.03, 0.5, 6, 3);
              },
              matt,
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1])
                  for (const z of [-0.38, 0.68])
                    for (let k = -1; k < 2; k++) ball(t, s * 0.76, 0.045, z + k * 0.045, 0.028, 0.8, 5, 3);
              },
              matt,
            );
          });
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0.06, 0.5], by: 0.4, every: 0.7 }, () => {
            m.part(
              o.skin,
              (t) => pipe(t, bend([0, 0.06, 0.48], [0.05, 0.06, 0.95], [0.4, 0.06, 1.05], 7), 0.042, 7),
              matt,
            );
            m.part(
              'ink',
              (t) => {
                ball(t, 0.41, 0.06, 1.05, 0.055, 1, 7, 4);
                for (const [x, z] of [
                  [0.06, 0.72],
                  [0.17, 0.92],
                ] as const)
                  ball(t, x, 0.075, z, 0.045, 0.8, 7, 4);
              },
              matt,
            );
          });
          // Her head comes up.
          m.move({ k: 'open', way: [0, 0.24, 0.02] }, () =>
            m.at({ at: [0, 0.1, -0.42] }, () => {
              m.part(
                o.skin,
                (t) => {
                  ball(t, 0, 0.09, 0, 0.18, 0.85, 13, 8);
                  for (const s of [-1, 1]) ball(t, s * 0.13, 0.22, 0.03, 0.055, 1, 8, 5);
                  pipe(t, [v(0, 0.03, 0.08), v(0, -0.04, 0.24)], [0.12, 0.13], 9);
                },
                matt,
              );
              m.part(
                'snow',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.05, 0.03, -0.15, 0.062, 0.8, 8, 5);
                },
                matt,
              );
              m.part(
                'ink',
                (t) => {
                  ball(t, 0, 0.075, -0.205, 0.03, 0.7, 7, 4);
                  for (const [x, y, z] of [
                    [0.09, 0.2, -0.11],
                    [-0.09, 0.2, -0.11],
                    [0, 0.235, -0.07],
                    [0.15, 0.1, -0.08],
                    [-0.15, 0.1, -0.08],
                  ] as const)
                    ball(t, x, y, z, 0.018, 0.8, 5, 3);
                },
                matt,
              );
              eyes(m, 0.075, 0.135, -0.15, 0.028);
              m.part(
                'icing',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.13, 0.225, -0.005, 0.03, 1, 6, 4);
                },
                matt,
              );
            }),
          );
        },
      );
    }),
});

/** A bed under a silver fan. */
export const bed = piece({
  id: 'in_r223_3_bed',
  name: 'Bed with a fan of silver',
  shelf: 'beds',
  zero: 'back',
  solid: 'own',
  params: { quilt: skin('tomato', 'Quilt') },
  build(o, m) {
    m.solid(-0.9, 0.9, -2.08, 0, 0.7);
    m.part(
      'slate',
      (t) => {
        soft(t, -0.86, 0.86, 0.04, 0.3, -2.06, -0.04, 0.06);
      },
      shiny,
    );
    fan(m, 0.98, 0.42);
    m.at({ at: [0, 0, -0.14] }, () => {
      m.part(
        'snow',
        (t) => {
          soft(t, -0.8, 0.8, 0.28, 0.44, -1.9, 0, 0.05);
          for (const x of [-0.4, 0.4]) soft(t, x - 0.3, x + 0.3, 0.42, 0.58, -0.44, -0.1, 0.07);
        },
        matt,
      );
      m.part(o.quilt, (t) => soft(t, -0.84, 0.84, 0.3, 0.54, -1.94, -0.66, 0.06), satin);
      m.part(
        'silver',
        (t) => {
          soft(t, -0.845, 0.845, 0.47, 0.565, -0.82, -0.6, 0.03);
          for (let i = 0; i < 5; i++)
            for (let k = 0; k < 4; k++) ball(t, -0.6 + i * 0.3, 0.54, -1.7 + k * 0.24, 0.02, 0.7, 6, 3);
        },
        shiny,
      );
    });
    for (const x of [-0.4, 0.4]) m.place([x, 0.42, -1], 'sleep', 'lie');
  },
});
function fan(m: RoomMaker, r: number, y: number): void {
  for (const q of [0, 1])
    m.part(
      q ? 'silver' : 'navy',
      (t) => {
        for (let i = q; i < 11; i += 2) {
          const [a, b] = [(i / 11) * 3.14159, ((i + 1) / 11) * 3.14159];
          board(
            t,
            [
              p(0, y),
              p(cos(a) * r, y + sin(a) * r),
              p(cos((a + b) / 2) * r * 1.07, y + sin((a + b) / 2) * r * 1.07),
              p(cos(b) * r, y + sin(b) * r),
            ],
            -0.1,
            0.09,
          );
        }
      },
      shiny,
    );
  m.part(
    'silver',
    (t) => {
      soft(t, -r, r, 0, y + 0.02, -0.1, -0.01, 0.02);
      pipe(t, [v(0, y + 0.04, -0.06), v(0, y + 0.04, -0.13)], 0.16, 14);
    },
    shiny,
  );
}

/** The floor: black and pale, and polished so that one sees one's shoes. */
export const inlay = piece({
  id: 'in_r223_3_floor',
  name: 'Fan set in the floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 2.6, 1, 5, 0.1), skin: skin('silver') },
  build(o, m) {
    const r = o.r;
    m.part(
      'navy',
      (t) => {
        disc(t, 0, 0.007, 0, r, 36);
      },
      { ...flat, gloss: 1 },
    );
    m.part(
      o.skin,
      (t) => {
        around(16, (c, s) =>
          cloth(t, [
            [v(c * r * 0.2, 0.013, s * r * 0.2), v(c * r * 0.2, 0.013, s * r * 0.2)],
            [
              v(c * r * 0.94 - s * 0.07, 0.013, s * r * 0.94 + c * 0.07),
              v(c * r * 0.94 + s * 0.07, 0.013, s * r * 0.94 - c * 0.07),
            ],
          ]),
        );
        disc(t, 0, 0.012, 0, r * 0.2, 18);
        pipe(
          t,
          Array.from({ length: 37 }, (_, i) => v(cos(i * 0.17453) * r, 0.006, sin(i * 0.17453) * r)),
          0.02,
          4,
        );
      },
      { ...flat, gloss: 1 },
    );
  },
});

/** Silver sunburst: everything shines, including the milk. */
const room: RoomRecipe = {
  v: 1,
  id: 'R223-3',
  name: 'Silver sunburst',
  w: 9.6,
  d: 6.6,
  h: 3.7,
  floor: 'check',
  paper: 'plain',
  paint: {
    wall: 'teal',
    floor: 'cream',
    floor2: 'mist',
    trim: 'silver',
    wood: 'walnut',
    metal: 'silver',
    one: 'slate',
    two: 'icing',
    three: 'icing',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 0.4, w: 1.2, h: 2.4, top: 'arch', c: 'slate' },
    { kind: 'window', wall: 'front', along: 3.2, w: 1.7, h: 1.3 },
    {
      kind: 'window',
      wall: 'back',
      along: -2.75,
      w: 0.95,
      h: 2.1,
      up: 0.8,
      top: 'arch',
      bars: 'middle',
      c: 'silver',
    },
    {
      kind: 'window',
      wall: 'back',
      along: 1.85,
      w: 0.95,
      h: 2.1,
      up: 0.8,
      top: 'arch',
      bars: 'middle',
      c: 'silver',
    },
    {
      kind: 'window',
      wall: 'left',
      along: -1.55,
      w: 1.0,
      h: 1.5,
      up: 1.2,
      top: 'arch',
      bars: 'middle',
      c: 'silver',
    },
  ],
  pieces: [
    { p: 'in_r223_3_burst', wall: ['back', -0.45, 0], o: { w: 3.3, h: 3.45, n: 3 } },
    { p: 'in_r223_3_floor', at: [0.2, 0, 0.3], o: { r: 2.2 } },
    { p: 'in_r223_3_piano', at: [0.45, 0, 1.75], deg: -10 },
    { p: 'in_r223_3_bed', wall: ['back', 3.55] },
    { p: 'in_r223_3_shakes', wall: ['back', -3.75], o: { w: 1.8 } },
    { p: 'in_r223_3_dressing', wall: ['left', 0.55] },
    { p: 'in_r223_3_leopard', at: [-1.45, 0, -0.2], deg: 28 },
    { p: 'in_counter', wall: ['left', -1.55], o: { w: 1.7, skin: 'one', has: 'both' } },
    { nook: 'table', at: [2.3, 0, -1.8] },
    { p: 'in_pendant', at: [2.3, 0, -1.8], o: { kind: 'ball', drop: 1.7, skin: 'bulb', power: 1.2 } },
    { nook: 'bed', wall: ['right', 0.55] },
    { nook: 'fond', at: [-0.9, 0, -2.05], deg: 12 },
    { nook: 'small', wall: ['right', 1.75] },
    { p: 'in_doormat', at: [0.4, 0, -2.85] },
  ],
};
export default room;
