import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  bend,
  board,
  box,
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
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { duck, flat, folk, hat, matt, satin, shiny, TAU } from './_towers';

/** Inside a rolled-up newspaper: the news goes round the walls like a roller towel, and today it's all about a duck. */

/** A page of news on a plane: `at(right, up)` with 0 in its middle. Headline, picture of a duck or not, and grey words. */
function page(
  m: RoomMaker,
  w: number,
  h: number,
  at: (r: number, u: number) => V3,
  look: V3,
  lost: boolean,
  seed = 0,
): void {
  const quad = (t: Tris, x: number, y: number, a: number, b: number): void =>
    facing(t, [at(x, y), at(x + a, y), at(x + a, y + b), at(x, y + b)], look);
  const [l, top] = [-w / 2 + w * 0.05, h / 2 - h * 0.05];
  const col = (w * 0.9) / 3;
  m.part(
    'ink',
    (t) => {
      // A headline: fat blocks, some letters wide.
      let x = l;
      for (let i = 0; x < w * 0.42; i++) {
        const a = w * (0.05 + (((i + seed) * 7) % 5) * 0.022);
        quad(t, x, top - h * 0.12, Math.min(a, w * 0.45 - x), h * 0.09);
        x += a + w * 0.024;
      }
      quad(t, l, top - h * 0.155, w * 0.9, h * 0.008);
    },
    flat,
  );
  m.part(
    'steel',
    (t) => {
      for (let c = 0; c < 3; c++) {
        const from = lost && c < 2 ? h * 0.62 : h * 0.2;
        for (let y = from; y < h * 0.9; y += h * 0.05)
          quad(
            t,
            l + c * col + w * 0.012,
            top - y - h * 0.018,
            col * ((Math.round(y * 97) + c + seed) % 4 === 0 ? 0.5 : 0.88),
            h * 0.02,
          );
      }
    },
    flat,
  );
  if (!lost) return;
  // The picture: a duck, last seen heading for the pond.
  const [cx, cy, s] = [l + col, top - h * 0.385, Math.min(col * 0.86, h * 0.2)];
  m.part('powder', (t) => quad(t, l + w * 0.012, top - h * 0.585, col * 2 - w * 0.03, h * 0.4), flat);
  const lift = (r: number, u: number): V3 => {
    const q = at(cx + r * s, cy + u * s);
    return v(q[0] + look[0] * 0.006, q[1] + look[1] * 0.006, q[2] + look[2] * 0.006);
  };
  const blob = (t: Tris, x: number, y: number, a: number, b: number): void =>
    facing(
      t,
      Array.from({ length: 14 }, (_, i) => lift(x + cos((i / 14) * TAU) * a, y + sin((i / 14) * TAU) * b)),
      look,
    );
  m.part(
    'sunflower',
    (t) => {
      blob(t, -0.1, -0.3, 0.62, 0.36);
      blob(t, 0.34, 0.28, 0.34, 0.34);
      facing(t, [lift(-0.6, -0.3), lift(-0.45, -0.05), lift(-0.95, 0.16)], look);
    },
    flat,
  );
  m.part('marigold', (t) => facing(t, [lift(0.6, 0.34), lift(1.0, 0.2), lift(0.6, 0.12)], look), flat);
  m.part(
    'ink',
    (t) => {
      const e = (r: number, u: number) => {
        const q = lift(r, u);
        return v(q[0] + look[0] * 0.004, q[1] + look[1] * 0.004, q[2] + look[2] * 0.004);
      };
      facing(
        t,
        Array.from({ length: 8 }, (_, i) =>
          e(0.42 + cos((i / 8) * TAU) * 0.06, 0.36 + sin((i / 8) * TAU) * 0.08),
        ),
        look,
      );
    },
    flat,
  );
}

/** A length of the towel: news between two rollers. */
export const towel = piece({
  id: 'in_c212_3_towel',
  name: 'The news, going round',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 2.2, 1, 4, 0.05),
    h: size('Height', 2.1, 1, 3, 0.05),
    lost: count('The duck', 0, 0, 1),
    seed: count('Another', 0, 0, 9),
  },
  build(o, m) {
    const [x, y] = [o.w / 2, o.h / 2];
    m.part(
      'ivory',
      (t) => {
        box(t, -x, x, -y, y, -0.16, -0.15);
      },
      matt,
    );
    page(m, o.w * 0.92, o.h * 0.94, (r, u) => v(-r, u, -0.164), [0, 0, -1], o.lost === 1, o.seed);
    m.toy(
      {
        name: 'a roller',
        kind: 'once',
        secs: 2.6,
        sound: 'whirr',
        says: [
          'Page four, coming round again.',
          'Don’t dry your hands on it. You’ll be backwards all day.',
          'Read quicker, there’s more behind it.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [x, 0, -0.11], rate: 0.8 }, () => {
          m.part(
            'tomato',
            (t) => {
              for (const s of [-1, 1])
                drum(t, x, -0.11, s * (y + 0.07) - 0.07, s * (y + 0.07) + 0.07, 0.1, 10, 0.02);
            },
            shiny,
          );
          m.part('ivory', (t) => drum(t, x, -0.11, -y, y, 0.075, 10, 0), { crease: 10 });
          m.part(
            'ink',
            (t) => {
              for (let i = 0; i < 6; i++)
                pipe(
                  t,
                  [
                    v(x + 0.078, -y * 0.8 + i * y * 0.3, -0.11),
                    v(x + 0.078, -y * 0.8 + i * y * 0.3 + y * 0.18, -0.11),
                  ],
                  0.008,
                  3,
                );
            },
            flat,
          );
        });
      },
    );
  },
});

/** The press: paper off one great roll, up, over, and out as this morning's. */
export const press = piece({
  id: 'in_c212_3_press',
  name: 'Printing press',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 2.3, 1.6, 3, 0.1), skin: skin('tomato') },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) {
          const q: P2[] = [
            p(-1.05, 0),
            p(1.15, 0),
            p(1.15, 0.95),
            p(0.75, 1.75),
            p(-0.25, 1.95),
            p(-0.72, 1.2),
            p(-1.05, 0.95),
          ];
          const at = (e: number) => q.map(([z, y]) => v(s * x + e * 0.07, y, z));
          facing(t, at(1), [1, 0, 0]);
          facing(t, at(-1), [-1, 0, 0]);
          for (let i = 0; i < q.length; i++) {
            const j = (i + 1) % q.length;
            const [a, b] = [at(1), at(-1)];
            facing(
              t,
              [a[i]!, a[j]!, b[j]!, b[i]!],
              [0, (q[i]![1] + q[j]![1]) / 2 - 0.9, (q[i]![0] + q[j]![0]) / 2],
            );
          }
        }
      },
      { gloss: 0.8, crease: 20 },
    );
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1])
          for (const [z, y, r] of [
            [0.62, 0.66, 0.2],
            [-0.32, 1.42, 0.13],
            [0.42, 1.44, 0.13],
            [-0.5, 0.75, 0.1],
          ] as const)
            pipe(t, [v(s * (x + 0.06), y, z), v(s * (x + 0.13), y, z)], r, 14);
      },
      shiny,
    );
    m.toy(
      {
        name: 'the press',
        sound: 'hum',
        says: [
          'Stop the press! …Start the press. I dropped my glasses.',
          'It’s all duck today. Tomorrow’s mostly duck.',
          'Hot off it. Mind your fingers.',
          'Forty thousand an hour. We’ve sold eleven.',
        ],
      },
      () => {
        const roller = (z: number, y: number, r: number, c: string, rate: number, print: boolean) =>
          m.move({ k: 'spin', axis: [1, 0, 0], at: [0, y, z], rate }, () => {
            m.part(c, (t) => pipe(t, [v(-x + 0.08, y, z), v(x - 0.08, y, z)], r, 22), {
              gloss: print ? 0.1 : 1,
            });
            if (print)
              m.part(
                'ink',
                (t) => {
                  for (let i = 0; i < 9; i++) {
                    const a = (i / 9) * TAU;
                    for (let k = 0; k < 5; k++) {
                      const b = -x + 0.2 + k * ((o.w - 0.4) / 5);
                      const [y0, z0, y1, z1] = [
                        sin(a) * r * 1.004,
                        cos(a) * r * 1.004,
                        sin(a + 0.24) * r * 1.004,
                        cos(a + 0.24) * r * 1.004,
                      ];
                      const l = ((o.w - 0.4) / 5) * (0.5 + ((i * 3 + k) % 4) * 0.12);
                      facing(
                        t,
                        [
                          v(b, y + y0, z + z0),
                          v(b + l, y + y0, z + z0),
                          v(b + l, y + y1, z + z1),
                          v(b, y + y1, z + z1),
                        ],
                        [0, y0 + y1, z0 + z1],
                      );
                    }
                  }
                },
                flat,
              );
          });
        roller(0.62, 0.66, 0.56, 'ivory', -0.35, false);
        roller(0.42, 1.44, 0.24, 'ivory', 0.8, true);
        roller(-0.32, 1.42, 0.34, 'ivory', -0.58, true);
        roller(-0.5, 0.75, 0.16, 'steel', 0.9, false);
        // The paper between them, and the papers it turns into, going down the slide.
        m.part(
          'ivory',
          (t) => {
            for (const [a, b] of [
              [
                [1.12, 0.8],
                [0.66, 1.46],
              ],
              [
                [0.42, 1.69],
                [-0.32, 1.77],
              ],
              [
                [-0.64, 1.36],
                [-0.67, 0.8],
              ],
              [
                [-0.62, 0.64],
                [-1.05, 0.5],
              ],
            ] as const) {
              const q = [
                v(-x + 0.14, a[1], a[0]),
                v(x - 0.14, a[1], a[0]),
                v(x - 0.14, b[1], b[0]),
                v(-x + 0.14, b[1], b[0]),
              ];
              const n: V3 = [0, Math.abs(b[0] - a[0]) + 0.01, a[1] > b[1] ? -0.6 : 0.6];
              facing(t, q, n);
              facing(t, q, [0, -n[1], -n[2]]);
            }
          },
          matt,
        );
        for (let i = 0; i < 4; i++)
          m.move({ k: 'ride', way: [0, -0.24, -0.9], every: 2.2, phase: i / 4 }, () =>
            m.at({ at: [0, 0.52, -0.95], lean: -15 }, () => {
              m.part('snow', (t) => soft(t, -0.36, 0.36, 0, 0.035, -0.24, 0.24, 0.012), matt);
              page(m, 0.68, 0.44, (r, u) => v(-r, 0.037, u), [0, 1, 0], true, i);
            }),
          );
      },
    );
    m.part(
      'steel',
      (t) => {
        const q = [v(-0.46, 0.5, -0.9), v(0.46, 0.5, -0.9), v(0.46, 0.2, -2.0), v(-0.46, 0.2, -2.0)];
        facing(t, q, [0, 1, -0.2]);
        for (const s of [-1, 1]) {
          pipe(t, [v(s * 0.47, 0.54, -0.9), v(s * 0.47, 0.24, -2.0)], 0.03, 5);
          pipe(t, [v(s * 0.4, 0.22, -1.9), v(s * 0.4, 0, -1.95)], 0.026, 5);
        }
      },
      shiny,
    );
    m.at({ at: [0, 0, -2.35] }, () => bundle(m, 4));
    m.solid(-x - 0.12, x + 0.12, -1.08, 1.2, 1.9);
    m.solid(-0.5, 0.5, -2.62, -1.0, 0.5);
    m.place([x + 0.7, 0, -0.6], 'work', 'work', 100);
  },
});

/** Yesterday's, tied up with string. */
function bundle(m: RoomMaker, n: number): void {
  m.part(
    'ivory',
    (t) => {
      for (let i = 0; i < n; i++)
        soft(t, -0.36 + (i % 2) * 0.015, 0.36 + (i % 2) * 0.015, i * 0.1, i * 0.1 + 0.098, -0.25, 0.25, 0.02);
    },
    matt,
  );
  page(m, 0.68, 0.46, (r, u) => v(-r, n * 0.1 + 0.003, u), [0, 1, 0], true, n);
  m.part(
    'tomato',
    (t) => {
      box(t, -0.02, 0.02, 0, n * 0.1 + 0.01, -0.262, 0.262);
      box(t, -0.375, 0.39, 0, n * 0.1 + 0.01, -0.02, 0.02);
    },
    matt,
  );
}
export const bundles = piece({
  id: 'in_c212_3_bundle',
  name: 'Bundle of papers',
  shelf: 'seats',
  zero: 'middle',
  params: { n: count('How many', 4, 1, 9), sit: count('To sit on', 1, 0, 1) },
  build(o, m) {
    bundle(m, o.n);
    if (o.sit) m.place([0, o.n * 0.1 + 0.01, 0], 'rest', 'sit', 0);
  },
});

/** The duck. In the armchair. Reading about it. */
export const reader = piece({
  id: 'in_c212_3_duck',
  name: 'The duck, reading',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('teal') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.62, 0.62, 0.12, 0.44, -0.42, 0.44, 0.09);
        soft(t, -0.64, 0.64, 0.2, 1.28, 0.24, 0.54, 0.13);
        for (const s of [-1, 1]) soft(t, s * 0.62 - 0.14, s * 0.62 + 0.14, 0.1, 0.72, -0.46, 0.44, 0.1);
      },
      { gloss: 0.15 },
    );
    m.part(
      'oak',
      (t) => {
        for (const a of [-0.55, 0.55]) for (const b of [-0.34, 0.4]) drum(t, a, b, 0, 0.12, 0.04, 7, 0.01);
      },
      satin,
    );
    m.toy(
      {
        name: 'the duck',
        kind: 'once',
        secs: 3,
        sound: 'quack',
        says: [
          'Quack. (Lost? I’m in the good chair.)',
          'She’s reading about a duck. She hopes they find him.',
          'There’s a reward. She’s thinking about it.',
          'Page two’s got her best side.',
        ],
      },
      () => {
        m.at({ at: [0, 0.42, 0.02], scale: 1.0 }, () =>
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.5 }, () =>
            duck(m, 0.98, 'sunflower', () =>
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) {
                    pipe(
                      t,
                      Array.from({ length: 11 }, (_, i) =>
                        v(
                          s * 0.115 + cos((i / 10) * TAU) * 0.075,
                          0.06 + sin((i / 10) * TAU) * 0.075,
                          -0.245,
                        ),
                      ),
                      0.011,
                      4,
                    );
                  }
                  pipe(t, [v(-0.04, 0.06, -0.25), v(0.04, 0.06, -0.25)], 0.011, 4);
                },
                shiny,
              ),
            ),
          ),
        );
        // The paper, wide open, with her on the front of it.
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.5, -0.5], by: 0.06, every: 0.5 }, () => {
          for (const s of [-1, 1])
            m.at({ at: [0, 0.76, -0.62], deg: s * 14, lean: 14 }, () => {
              m.part(
                'ivory',
                (t) => box(t, s > 0 ? 0 : -0.6, s > 0 ? 0.6 : 0, -0.38, 0.38, -0.006, 0.006),
                matt,
              );
              m.at({ at: [s * 0.3, 0, 0] }, () =>
                page(m, 0.56, 0.72, (r, u) => v(-r, u, -0.009), [0, 0, -1], s < 0, s + 2),
              );
            });
        });
      },
    );
    m.solid(-0.76, 0.76, -0.7, 0.54, 1.3);
    m.place([0.95, 0, -1.15], 'watch', 'stand', 150);
  },
});

/** Our reporter. Hat, card, telephone, no duck. */
export const reporter = piece({
  id: 'in_c212_3_reporter',
  name: 'Reporter, on the telephone',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('oak') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.85, 0.85, 0.62, 0.72, -0.4, 0.4, 0.04);
        for (const s of [-1, 1]) soft(t, s * 0.62 - 0.18, s * 0.62 + 0.18, 0, 0.64, -0.32, 0.32, 0.03);
      },
      satin,
    );
    // Typewriter, with half of it written.
    m.at({ at: [0.3, 0.72, -0.05] }, () => {
      m.part(
        'navy',
        (t) => {
          soft(t, -0.24, 0.24, 0, 0.09, -0.16, 0.24, 0.03);
          soft(t, -0.22, 0.22, 0.05, 0.2, -0.16, 0.06, 0.04);
        },
        shiny,
      );
      m.part('ivory', (t) => box(t, -0.15, 0.15, 0.18, 0.52, -0.09, -0.08), matt);
      m.part(
        'snow',
        (t) => {
          for (let i = 0; i < 12; i++)
            drum(t, -0.15 + (i % 4) * 0.1, 0.1 + Math.floor(i / 4) * 0.045, 0.085, 0.112, 0.018, 6, 0.004);
        },
        satin,
      );
    });
    m.part(
      'ivory',
      (t) => {
        for (let i = 0; i < 4; i++)
          box(
            t,
            -0.72 + i * 0.05,
            -0.42 + i * 0.05,
            0.72 + i * 0.012,
            0.732 + i * 0.012,
            -0.3 + i * 0.03,
            -0.02 + i * 0.03,
          );
      },
      matt,
    );
    m.toy(
      {
        name: 'the reporter',
        kind: 'once',
        secs: 3,
        sound: 'ring',
        says: [
          'A duck. Yellow. About so big. Answers to “Quack”.',
          'Hold the front page! Hold it. Is anybody holding it?',
          'Did she have any enemies? Any bread?',
          'I’ve looked everywhere. Not behind me. Why?',
        ],
      },
      () => {
        m.part(
          'ink',
          (t) => {
            board(t, [p(-0.44, 0.72), p(-0.12, 0.72), p(-0.17, 0.88), p(-0.39, 0.88)], -0.16, 0.24, 0.03);
          },
          shiny,
        );
        m.at({ at: [-0.05, 0.12, 0.72], scale: 1.55 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.1, 0], by: 0.07, every: 0.4 }, () => {
            folk(m, {
              c: 'ginger',
              belly: 'cream2',
              ear: 'cat',
              muzzle: 'snow',
              arms: 'none',
              sit: true,
              head: () => {
                hat(m, 'umber', 'ink', 0.13, 0.27, 0.15, 0.15);
                m.part('snow', (t) => soft(t, -0.2, -0.1, 0.2, 0.3, -0.14, -0.12, 0.004), matt);
              },
              body: () => {
                m.part(
                  'drill',
                  (t) => {
                    lathe(t, [p(0.225, 0.06), p(0.225, 0.2), p(0.205, 0.34), p(0.14, 0.51)], 13);
                  },
                  matt,
                );
                m.part(
                  'tomato',
                  (t) =>
                    board(
                      t,
                      [p(-0.025, 0.5), p(0.025, 0.5), p(0.04, 0.27), p(0, 0.2), p(-0.04, 0.27)],
                      -0.22,
                      0.03,
                      0.008,
                    ),
                  satin,
                );
              },
            });
            m.part(
              'drill',
              (t) => {
                pipe(
                  t,
                  bend([0.14, 0.44, 0], [0.4, 0.4, -0.06], [0.24, 0.62, -0.06], 5),
                  [0.058, 0.055, 0.05, 0.05],
                  7,
                );
                pipe(
                  t,
                  bend([-0.14, 0.44, 0], [-0.34, 0.34, -0.1], [-0.12, 0.42, -0.34], 5),
                  [0.058, 0.055, 0.05, 0.05],
                  7,
                );
              },
              matt,
            );
            m.part(
              'ink',
              (t) => {
                pipe(
                  t,
                  bend([0.24, 0.8, -0.02], [0.32, 0.66, -0.12], [0.17, 0.58, -0.2], 5),
                  [0.05, 0.034, 0.034, 0.05],
                  8,
                );
              },
              shiny,
            );
            m.part(
              'sunflower',
              (t) => {
                pipe(t, [v(-0.13, 0.42, -0.4), v(-0.16, 0.3, -0.44)], 0.014, 5);
              },
              shiny,
            );
          }),
        );
      },
    );
    m.solid(-0.85, 0.85, -0.4, 0.4, 0.75);
    m.solidRound(-0.05, 0.75, 0.38, 1.5);
  },
});

/** A front page for a carpet. */
export const front = piece({
  id: 'in_c212_3_front',
  name: 'Front page for a carpet',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 4.2, 1.5, 7, 0.1), h: size('Length', 3.6, 1.5, 7, 0.1) },
  build(o, m) {
    m.part('ivory', (t) => box(t, -o.w / 2, o.w / 2, 0, 0.012, -o.h / 2, o.h / 2, ['y-']), matt);
    m.part(
      'mist',
      (t) =>
        facing(
          t,
          [
            v(-0.02, 0.014, -o.h / 2),
            v(0.02, 0.014, -o.h / 2),
            v(0.02, 0.014, o.h / 2),
            v(-0.02, 0.014, o.h / 2),
          ],
          [0, 1, 0],
        ),
      flat,
    );
    page(m, o.w, o.h, (r, u) => v(-r, 0.016, u), [0, 1, 0], true, 3);
  },
});

/** A paper aeroplane, still going. */
export const plane = piece({
  id: 'in_c212_3_plane',
  name: 'Paper aeroplane',
  shelf: 'fun',
  zero: 'ceiling',
  solid: 'none',
  params: {
    r: size('Round', 2.2, 0.8, 4, 0.1),
    drop: size('How far down', 1.2, 0.3, 2.4, 0.1),
    s: size('How big', 1.4, 0.6, 2.4, 0.1),
  },
  build(o, m) {
    m.toy(
      {
        name: 'the paper aeroplane',
        on: true,
        sound: 'whee',
        says: [
          'It’s the late edition.',
          'It left on Tuesday. No one’s told it.',
          'Duck! No, not THE duck. Just duck.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.09 }, () =>
          m.move({ k: 'bob', way: [0, 0.4, 0], every: 3.7 }, () =>
            m.at({ at: [o.r, -o.drop - 0.2, 0], tip: -16, scale: o.s }, () =>
              m.part(
                'snow',
                (t) => {
                  const [n, a, b, c, d] = [
                    v(0, 0, 0.42),
                    v(0.28, 0.06, -0.26),
                    v(-0.28, 0.06, -0.26),
                    v(0, 0.02, -0.26),
                    v(0, -0.12, -0.24),
                  ];
                  for (const q of [
                    [n, a, c],
                    [n, c, b],
                    [n, c, d],
                  ] as const) {
                    facing(t, q, [0.2, 1, 0]);
                    facing(t, q, [-0.2, -1, 0]);
                  }
                },
                { gloss: 0.1, crease: 5 },
              ),
            ),
          ),
        );
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C212-3',
  name: 'Rolled newspaper tower',
  w: 11.2,
  d: 10,
  h: 3.9,
  shape: 'round',
  dim: 0.25,
  floor: 'boards',
  paper: 'plain',
  paint: {
    wall: 'mist',
    wall2: 'steel',
    floor: 'larch',
    floor2: 'oak',
    trim: 'coal',
    wood: 'oak',
    one: 'tomato',
    two: 'coal',
    three: 'sunflower',
  },
  says: [
    'Read all about it! Read some about it!',
    'We’ve run out of commas so we’re just going to keep going',
    'Is it still news if it’s Tuesday’s?',
    'Extra! Extra! …That’s all it says.',
    'There’s a duck in the — never mind.',
  ],
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.7, h: 2.5, glass: true, c: 'tomato' },
    { kind: 'window', wall: 1, along: 0, w: 1.4, h: 1.7, up: 0.8, bars: 'middle' },
    { kind: 'window', wall: 13, along: 0, w: 1.4, h: 1.7, up: 0.8, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_c212_3_towel', wall: [4, 0, 2.3], o: { seed: 1 } },
    { p: 'in_c212_3_towel', wall: [5, 0, 2.3], o: { seed: 4 } },
    { p: 'in_c212_3_towel', wall: [6, 0, 2.3], o: { seed: 2, lost: 1 } },
    { p: 'in_c212_3_towel', wall: [7, 0, 2.3], o: { seed: 6 } },
    { p: 'in_c212_3_towel', wall: [8, 0, 2.3], o: { seed: 3 } },
    { p: 'in_c212_3_towel', wall: [9, 0, 2.3], o: { seed: 5, lost: 1 } },
    { p: 'in_c212_3_towel', wall: [10, 0, 2.3], o: { seed: 0 } },
    { p: 'in_c212_3_front', at: [-0.3, 0, -1.9], deg: -8, o: { w: 4.4, h: 3.4 } },
    { p: 'in_c212_3_press', at: [0.3, 0, 2.9], o: { w: 2.3, skin: 'tomato' } },
    { p: 'in_c212_3_reporter', at: [3.2, 0, 0.7], deg: 30 },
    { p: 'in_c212_3_duck', at: [-3.4, 0, 0.6], deg: -34, o: { skin: 'teal' } },
    { p: 'in_c212_3_bundle', at: [-3.7, 0, -1.7], deg: 28, o: { n: 4 } },
    { p: 'in_c212_3_bundle', at: [3.9, 0, -1.5], deg: -20, o: { n: 5 } },
    { p: 'in_c212_3_plane', at: [0, 0, 0], o: { r: 2.7, drop: 0.55, s: 0.9 } },
    { p: 'in_tower_lamp', at: [2.5, 0, -0.9], o: { drop: 0.6, skin: 'tomato', power: 2 } },
    { p: 'in_tower_lamp', at: [-2.4, 0, -0.9], o: { drop: 0.6, skin: 'tomato', power: 2 } },
    { p: 'in_doormat', at: [0, 0, -4.6], o: { w: 1.4, skin: 'tomato' } },
  ],
};
export default room;
