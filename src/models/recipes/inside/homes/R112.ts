import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  cos,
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
import { shiny, satin, matt, flat, lit, TAU, rod, around, mat, lamp, eyes, animal, sheet } from './_terraces';

/** The sofa, on its way up. It's been on its way up since the summer; he got on to steady it. */
export const hoist = piece({
  id: 'in_r112_hoist',
  name: 'Sofa on the hoist',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    high: size('Height of the room', 3.6, 2.6, 5, 0.05),
    up: size('How far up', 1.25, 0.3, 2, 0.05),
    skin: skin('tomato'),
  },
  build(o, m) {
    const { high, up } = o;
    m.part('oak', (t) => soft(t, -0.12, 0.12, high - 0.34, high - 0.08, -1.7, 1.35, 0.02), satin);
    m.part(
      'gunmetal',
      (t) => {
        box(t, -0.14, 0.14, high - 0.36, high - 0.06, -0.09, 0.09);
        rod(t, v(0, high - 0.36, 0), v(0, high - 0.52, 0), 0.03, 6);
      },
      satin,
    );
    m.move({ k: 'swing', axis: [0, 0, 1], at: [0, high - 0.62, 0], by: 0.02, every: 4.4 }, () =>
      m.at({ at: [0, high - 0.64, 0] }, () => {
        m.part(
          'brass',
          (t) => {
            board(t, round(16, 0.17), -0.05, 0.1, 0.02);
          },
          shiny,
        );
        m.part(
          'gunmetal',
          (t) => {
            rod(t, v(0, 0, -0.08), v(0, 0, 0.08), 0.04, 7);
          },
          satin,
        );
      }),
    );
    m.toy(
      {
        name: 'sofa on the hoist',
        sound: 'creak',
        says: [
          'Down a bit. “Mmm?” Up a bit. “Mmm.”',
          'He’s on chapter two. He started in June.',
          'He only got on to steady it.',
          '“Would you mind? It’s just getting good.” (It’s the index.)',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, -(up - 0.16), 0], time: 1.6 }, () => {
          m.part(
            'linen-',
            (t) => {
              rod(t, v(0, high - 0.8, 0), v(0, up + 1.42, 0), 0.026, 6);
              for (const x of [-1, 1])
                for (const z of [-0.36, 0.36]) rod(t, v(0, up + 1.42, 0), v(x, up + 0.02, z), 0.016, 5);
            },
            matt,
          );
          m.part(
            'gunmetal',
            (t) =>
              pipe(
                t,
                [
                  v(0, up + 1.56, 0),
                  v(0.07, up + 1.48, 0),
                  v(0.05, up + 1.38, 0),
                  v(-0.04, up + 1.38, 0),
                  v(-0.07, up + 1.44, 0),
                ],
                0.022,
                6,
              ),
            satin,
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, up + 1.42, 0], by: 0.018, every: 3.8 }, () => {
            m.part(
              'larch',
              (t) => {
                for (const z of [-0.36, 0, 0.36])
                  soft(t, -1.08, 1.08, up - 0.05, up, z - 0.09, z + 0.09, 0.008);
                for (const x of [-1, 1]) soft(t, x - 0.05, x + 0.05, up - 0.1, up - 0.05, -0.45, 0.45, 0.008);
              },
              satin,
            );
            m.at({ at: [0, up, 0] }, () => {
              m.part(
                o.skin,
                (t) => {
                  soft(t, -0.95, 0.95, 0.08, 0.36, -0.38, 0.4, 0.07);
                  soft(t, -0.95, 0.95, 0.3, 0.88, 0.2, 0.42, 0.09);
                  for (const s of [-1, 1])
                    soft(t, s * 0.92 - 0.12, s * 0.92 + 0.12, 0.08, 0.6, -0.4, 0.4, 0.08);
                },
                matt,
              );
              m.part(
                `${o.skin}+`,
                (t) => {
                  for (const x of [-0.4, 0.4]) soft(t, x - 0.385, x + 0.385, 0.33, 0.47, -0.4, 0.22, 0.05);
                },
                matt,
              );
              m.part(
                'oak',
                (t) => {
                  for (const x of [-0.85, 0.85])
                    for (const z of [-0.3, 0.32]) lathe(t, [p(0.025, 0), p(0.04, 0.09), p(0, 0.09)], 7, x, z);
                },
                satin,
              );
              // The reader, who is a sloth, and comfortable.
              m.at({ at: [0.3, 0.44, 0.02], deg: -8 }, () => {
                animal(
                  m,
                  {
                    c: 'umber',
                    belly: 'biscuit',
                    ear: 'none',
                    muzzle: 'biscuit',
                    nose: 'ink',
                    arms: 'front',
                    sit: true,
                    tail: 'none',
                    fat: 1.08,
                    nods: { k: 'swing', axis: [1, 0, 0], at: [0, 0.6, 0], by: 0.05, every: 6 },
                    head: () => {
                      m.part('biscuit', (t) => ball(t, 0, 0.0, -0.05, 0.185, 0.95, 10, 6), matt);
                      m.part(
                        'umber',
                        (t) => {
                          for (const s of [-1, 1])
                            pipe(
                              t,
                              [v(s * 0.06, 0.03, -0.215), v(s * 0.15, -0.03, -0.175)],
                              [0.045, 0.03],
                              6,
                            );
                        },
                        matt,
                      );
                      eyes(m, 0, 0.03, -0.235, 0.075, 0.018, false);
                      m.part('ink', (t) => ball(t, 0, -0.03, -0.235, 0.032, 0.7, 7, 4), shiny);
                      m.part(
                        'brass',
                        (t) => {
                          for (const s of [-1, 1])
                            pipe(
                              t,
                              Array.from({ length: 11 }, (_, i) => {
                                const a = (i * TAU) / 10;
                                return v(s * 0.08 + cos(a) * 0.06, 0.03 + sin(a) * 0.06, -0.25);
                              }),
                              0.009,
                              4,
                            );
                          rod(t, v(-0.02, 0.04, -0.25), v(0.02, 0.04, -0.25), 0.009, 4);
                        },
                        shiny,
                      );
                    },
                  },
                  0.86,
                );
                m.at({ at: [0, 0.4, -0.36], lean: 40 }, () => {
                  m.part(
                    'lagoon',
                    (t) => {
                      for (const s of [-1, 1])
                        sheet(t, [
                          v(0, -0.13, 0),
                          v(s * 0.2, -0.13, -0.05),
                          v(s * 0.2, 0.15, -0.05),
                          v(0, 0.15, 0),
                        ]);
                    },
                    { crease: 0 },
                  );
                  m.part(
                    'milk',
                    (t) => {
                      for (const s of [-1, 1])
                        soft(t, s * 0.1 - 0.085, s * 0.1 + 0.085, -0.115, 0.135, -0.004, 0.03, 0.01);
                    },
                    matt,
                  );
                });
              });
              // His tea, his other tea, and a lamp to read by.
              m.part('sunflower', (t) => soft(t, -0.72, -0.36, 0.46, 0.74, 0.04, 0.2, 0.06), matt);
              m.part(
                'snow',
                (t) => {
                  for (const [x, z] of [
                    [0.93, -0.1],
                    [0.9, 0.12],
                  ] as const)
                    drum(t, x, z, 0.6, 0.68, 0.045, 9, 0.006);
                },
                shiny,
              );
            });
          });
        });
      },
    );
  },
});

/** One of the iron posts that hold up next door. */
export const post = piece({
  id: 'in_r112_post',
  name: 'Iron column',
  shelf: 'walls',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 3.6, 1, 5, 0.05), skin: skin('pine') },
  build(o, m) {
    const h = o.h;
    m.solidRound(0, 0, 0.16, h);
    m.part(
      o.skin,
      (t) => {
        lathe(
          t,
          [
            p(0, 0),
            p(0.2, 0),
            p(0.2, 0.12),
            p(0.13, 0.18),
            p(0.1, 0.3),
            p(0.085, h - 0.55),
            p(0.13, h - 0.5),
            p(0.1, h - 0.44),
            p(0.2, h - 0.2),
            p(0.2, h - 0.08),
            p(0, h - 0.08),
          ],
          14,
        );
        for (const s of [-1, 1])
          pipe(t, bend([s * 0.09, h - 0.62, 0], [s * 0.2, h - 0.2, 0], [s * 0.52, h - 0.1, 0], 5), 0.035, 6);
        soft(t, -0.6, 0.6, h - 0.1, h, -0.13, 0.13, 0.015);
      },
      satin,
    );
    m.part(
      'brass',
      (t) => {
        for (const y of [0.24, h - 0.5]) lathe(t, [p(0.12, y - 0.03), p(0.145, y), p(0.12, y + 0.03)], 14);
      },
      shiny,
    );
  },
});

/** Doors for bales of tea. They slide, and there is the whole city, and a drop. */
export const doors = piece({
  id: 'in_r112_doors',
  name: 'Loading doors',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Opening', 2, 1, 4, 0.1), h: size('Height', 2.2, 1, 3, 0.1), skin: skin('pine') },
  build(o, m) {
    const [w, h] = [o.w / 2, o.h];
    m.part(
      'gunmetal',
      (t) => {
        soft(t, -w * 2.05, w * 2.05, h + 0.1, h + 0.17, -0.1, 0, 0.01);
      },
      satin,
    );
    m.toy(
      {
        name: 'loading doors',
        sound: 'clunk',
        on: true,
        says: [
          'Rumble. There’s the city. Mind the step, there isn’t one.',
          'Rumble. Draught’s gone.',
          'Tea went out of here once. Now it only comes in, in cups.',
        ],
      },
      () => {
        for (const s of [-1, 1])
          m.move({ k: 'open', way: [s * w * 0.95, 0, 0], time: 0.7 }, () => {
            m.part(
              o.skin,
              (t) => {
                for (let i = 0; i < 4; i++) {
                  const e = w / 4;
                  const x = (s * (i + 0.5) * w) / 4;
                  soft(t, x - e / 2 + 0.006, x + e / 2 - 0.006, 0, h + 0.02, -0.08, -0.03, 0.008);
                }
              },
              satin,
            );
            m.part(
              `${o.skin}+`,
              (t) => {
                for (const y of [0.16, h - 0.16])
                  soft(
                    t,
                    Math.min(s * 0.03, s * (w - 0.03)),
                    Math.max(s * 0.03, s * (w - 0.03)),
                    y - 0.07,
                    y + 0.07,
                    -0.11,
                    -0.07,
                    0.01,
                  );
                const [a, b] = [s * 0.08, s * (w - 0.08)];
                board(
                  t,
                  s > 0
                    ? [p(a, 0.22), p(a + 0.13, 0.22), p(b, h - 0.22), p(b - 0.13, h - 0.22)]
                    : [p(b, h - 0.22), p(a - 0.13, 0.22), p(a, 0.22), p(b + 0.13, h - 0.22)],
                  -0.105,
                  0.03,
                  0.005,
                );
              },
              satin,
            );
            m.part(
              'gunmetal',
              (t) => {
                for (const k of [0.2, 0.8]) {
                  box(t, s * w * k - 0.03, s * w * k + 0.03, h - 0.05, h + 0.12, -0.115, -0.09);
                  board(t, round(12, 0.075, s * w * k, h + 0.17), -0.125, 0.03, 0.006);
                }
                rod(t, v(s * 0.1, 1.0, -0.13), v(s * 0.1, 1.28, -0.13), 0.016, 6);
              },
              satin,
            );
          });
      },
    );
  },
});

/** A bicycle, parked up the wall, out of the way of the rug. */
export const bike = piece({
  id: 'in_r112_bike',
  name: 'Bicycle on the wall',
  shelf: 'show',
  zero: 'wall',
  params: { skin: skin('sunflower') },
  build(o, m) {
    const [z, r] = [-0.16, 0.34];
    const [A, B, C, S, H] = [p(-0.55, 0.36), p(0.55, 0.36), p(0.02, 0.33), p(0.14, 0.86), p(-0.36, 0.88)];
    const go = (t: Tris, a: P2, b: P2, w = 0.024) => rod(t, v(a[0], a[1], z), v(b[0], b[1], z), w, 6);
    m.toy(
      {
        name: 'bicycle',
        kind: 'once',
        secs: 3.4,
        sound: 'bell',
        says: [
          'Ting ting! Out of the way, wall!',
          'He rides it to the fridge.',
          'It’s a very short road, and all uphill.',
        ],
      },
      () => {
        for (const [x, y] of [A, B])
          m.move({ k: 'spin', axis: [0, 0, 1], at: [x, y, z], rate: 0.9 }, () => {
            m.part(
              'rubber',
              (t) =>
                pipe(
                  t,
                  Array.from({ length: 21 }, (_, i) => {
                    const a = (i * TAU) / 20;
                    return v(x + cos(a) * r, y + sin(a) * r, z);
                  }),
                  0.03,
                  6,
                ),
              satin,
            );
            m.part(
              'chrome',
              (t) => {
                around(8, (_, c, s) => rod(t, v(x, y, z), v(x + c * r, y + s * r, z), 0.007, 3));
                ball(t, x, y, z, 0.035, 1, 7, 4);
              },
              shiny,
            );
            m.part('tomato', (t) => ball(t, x + r * 0.6, y, z, 0.035, 0.6, 6, 3), { ...shiny, glow: 0.2 });
          });
        m.part(
          o.skin,
          (t) => {
            go(t, H, S);
            go(t, p(-0.4, 0.78), C);
            go(t, S, C);
            go(t, B, C);
            go(t, B, p(0.12, 0.78), 0.016);
            go(t, A, p(-0.34, 0.98), 0.02);
          },
          shiny,
        );
        m.part(
          'oak',
          (t) => {
            soft(t, 0.02, 0.3, 0.92, 0.98, z - 0.08, z + 0.06, 0.03);
            go(t, S, p(0.16, 0.94), 0.016);
            pipe(
              t,
              [
                v(-0.44, 1.02, z - 0.13),
                v(-0.36, 1.05, z - 0.05),
                v(-0.33, 1.02, z),
                v(-0.36, 1.05, z + 0.05),
                v(-0.44, 1.02, z + 0.11),
              ],
              0.018,
              6,
            );
          },
          satin,
        );
        m.part(
          'crust',
          (t) => {
            soft(t, -0.72, -0.46, 0.78, 0.98, z - 0.13, z + 0.1, 0.03);
          },
          matt,
        );
        m.part(
          'leaf',
          (t) => {
            for (const x of [-0.66, -0.58, -0.51])
              pipe(
                t,
                [v(x, 0.96, z), v(x - 0.02, 1.12, z - 0.02), v(x - 0.06, 1.2, z)],
                [0.02, 0.028, 0.006],
                5,
              );
          },
          matt,
        );
        m.part(
          'chrome',
          (t) => {
            board(t, round(10, 0.07, C[0], C[1]), z - 0.05, 0.02);
            rod(t, v(C[0], C[1], z - 0.05), v(C[0] - 0.12, C[1] - 0.1, z - 0.06), 0.012, 5);
          },
          shiny,
        );
      },
    );
    m.part(
      'gunmetal',
      (t) => {
        for (const x of [-0.12, 0.08]) pipe(t, [v(x, 0.93, 0), v(x, 0.87, z), v(x, 0.9, z - 0.05)], 0.016, 5);
      },
      satin,
    );
  },
});

/** A fridge out of a ship. The ship didn't know, and neither did he. */
export const shipFridge = piece({
  id: 'in_r112_fridge',
  name: 'Fridge from a ship',
  shelf: 'kitchen',
  zero: 'back',
  params: { skin: skin('steel') },
  build(o, m) {
    const [w, h, d] = [0.46, 1.7, 0.66];
    m.part(
      o.skin,
      (t) => {
        soft(t, -w, w, 0.06, h, -d, 0, 0.09);
      },
      { gloss: 0.8 },
    );
    m.part(
      'gunmetal',
      (t) => {
        for (const x of [-0.34, 0.34]) for (const z of [-0.55, -0.1]) drum(t, x, z, 0, 0.07, 0.05, 7);
        for (const y of [0.24, 0.62, 1.0, 1.38])
          for (const s of [-1, 1]) ball(t, s * (w - 0.05), y, -d - 0.005, 0.024, 1, 6, 3);
        for (const y of [0.42, 1.3])
          soft(t, w - 0.12, w + 0.035, y - 0.05, y + 0.05, -d - 0.05, -d + 0.02, 0.012);
      },
      satin,
    );
    m.toy(
      {
        name: 'fridge from a ship',
        kind: 'once',
        secs: 2.8,
        sound: 'fridge',
        says: [
          '“Ahoy. Are we nearly there?”',
          'It came with him in it. He’s very little trouble.',
          'Milk, eggs, bear.',
          'He’d like the window on the cold side, please.',
        ],
      },
      () => {
        m.part('ice', (t) => board(t, round(18, 0.24, 0, 1.06), -d - 0.02, 0.03), {
          glow: 0.55,
          casts: false,
        });
        m.move({ k: 'open', way: [0, 0.2, 0], time: 0.35 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.8, 0], by: 0.12, every: 0.8 }, () =>
            m.at({ at: [0, 0.86, -d - 0.03] }, () => {
              m.part(
                'snow',
                (t) => {
                  ball(t, 0, 0, 0.02, 0.145, 0.95, 12, 6);
                  for (const s of [-1, 1]) ball(t, s * 0.105, 0.115, 0.03, 0.045, 1, 7, 4);
                  ball(t, 0, -0.03, -0.08, 0.07, 0.8, 8, 4);
                },
                matt,
              );
              m.part('ink', (t) => ball(t, 0, -0.005, -0.145, 0.026, 0.8, 6, 3), shiny);
              eyes(m, 0, 0.045, -0.115, 0.055, 0.017, false);
              m.part(
                'navy',
                (t) => {
                  drum(t, 0, 0.02, 0.11, 0.18, 0.11, 11, 0.02);
                  soft(t, -0.08, 0.08, 0.1, 0.12, -0.15, -0.05, 0.008);
                },
                satin,
              );
            }),
          ),
        );
      },
    );
    m.part(
      'brass',
      (t) => {
        pipe(
          t,
          Array.from({ length: 19 }, (_, i) => {
            const a = (i * TAU) / 18;
            return v(cos(a) * 0.26, 1.06 + sin(a) * 0.26, -d - 0.05);
          }),
          0.04,
          6,
        );
        around(8, (_, c, s) => ball(t, c * 0.26, 1.06 + s * 0.26, -d - 0.09, 0.018, 1, 5, 3));
        pipe(
          t,
          [
            v(-w + 0.1, 0.42, -d - 0.02),
            v(-w + 0.1, 0.42, -d - 0.1),
            v(-w + 0.1, 0.7, -d - 0.1),
            v(-w + 0.1, 0.7, -d - 0.02),
          ],
          0.022,
          6,
        );
      },
      shiny,
    );
    m.part(
      'tomato',
      (t) => {
        pipe(
          t,
          Array.from({ length: 13 }, (_, i) => {
            const a = (i * TAU) / 12;
            return v(0.1 + cos(a) * 0.09, 0.42 + sin(a) * 0.09, -d - 0.05);
          }),
          0.018,
          5,
        );
      },
      shiny,
    );
  },
});

const RUG = ['tomato', 'sunflower', 'pine', 'cream2', 'lagoon', 'coral', 'plum', 'butter'] as const;
/** The rug. They measured the warehouse; they were thinking of a different warehouse. */
export const longRug = piece({
  id: 'in_r112_rug',
  name: 'Very long rug',
  shelf: 'walls',
  zero: 'middle',
  solid: 'own',
  params: { l: size('How much is down', 7, 2, 12, 0.1), w: size('Width', 1.3, 0.8, 3, 0.1) },
  build(o, m) {
    const [x0, w] = [-o.l / 2, o.w / 2];
    const x1 = x0 + o.l;
    m.solid(x1 - 0.15, x1 + 0.55, -w - 0.05, w + 0.05, 0.6);
    const n = Math.round(o.l / 0.24);
    RUG.forEach((c, k) =>
      m.part(
        c,
        (t) => {
          for (let i = k; i < n; i += RUG.length)
            mat(t, x0 + (i * o.l) / n, x0 + ((i + 1) * o.l) / n, -w, w, 0.012);
        },
        flat,
      ),
    );
    m.part(
      'cream2',
      (t) => {
        for (let i = 0; i < 12; i++) {
          const z = -w + ((i + 0.5) * o.w) / 12;
          box(t, x0 - 0.12, x0, 0.004, 0.014, z - 0.012, z + 0.012);
        }
      },
      flat,
    );
    // What there was left over, and who is in it.
    const [cx, r] = [x1 + 0.2, 0.3];
    RUG.slice(0, 4).forEach((c, k) =>
      m.part(
        c,
        (t) => {
          for (let i = k; i < 16; i += 4) {
            const [a, b] = [(i * TAU) / 16, ((i + 1) * TAU) / 16];
            facing(
              t,
              [
                v(cx + cos(a) * r, r + sin(a) * r, -w),
                v(cx + cos(b) * r, r + sin(b) * r, -w),
                v(cx + cos(b) * r, r + sin(b) * r, w),
                v(cx + cos(a) * r, r + sin(a) * r, w),
              ],
              [cos((a + b) / 2), sin((a + b) / 2), 0],
            );
          }
        },
        { gloss: 0 },
      ),
    );
    for (const s of [-1, 1]) {
      m.part(
        'crust',
        (t) => {
          const q: V3[] = Array.from({ length: 16 }, (_, i) =>
            v(cx + cos((i * TAU) / 16) * r, r + sin((i * TAU) / 16) * r, s * w),
          );
          facing(t, q, [0, 0, s]);
        },
        flat,
      );
      m.part(
        'cream2',
        (t) =>
          pipe(
            t,
            Array.from({ length: 22 }, (_, i) => {
              const a = i * 0.72;
              const R = 0.27 - i * 0.0115;
              return v(cx + cos(a) * R, r + sin(a) * R, s * (w + 0.008));
            }),
            0.013,
            4,
          ),
        flat,
      );
    }
    m.toy(
      {
        name: 'rolled-up rug',
        kind: 'once',
        secs: 2.4,
        sound: 'boing',
        says: [
          'There’s another four metres in there. And Mr Finch.',
          '“Is it dinner?”',
          'He was helping to roll it. He’s very thorough.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, 0, -0.34], time: 0.25 }, () =>
          m.at({ at: [cx, r - 0.14, -w + 0.2], scale: 0.95 }, () => {
            m.part(
              'oak',
              (t) => {
                ball(t, 0, 0.14, 0, 0.17, 0.95, 11, 6);
                for (const s of [-1, 1])
                  pipe(
                    t,
                    [v(s * 0.13, 0.25, 0.02), v(s * 0.2, 0.12, -0.02), v(s * 0.19, 0.0, -0.03)],
                    [0.03, 0.055, 0.04],
                    6,
                  );
              },
              matt,
            );
            m.part('milk', (t) => ball(t, 0, 0.08, -0.12, 0.085, 0.8, 9, 5), matt);
            m.part('ink', (t) => ball(t, 0, 0.12, -0.2, 0.034, 0.8, 7, 4), shiny);
            eyes(m, 0, 0.18, -0.145, 0.06, 0.022, false);
          }),
        );
      },
    );
  },
});

/** A works lamp big enough to land by. */
export const works = piece({
  id: 'in_r112_lamp',
  name: 'Factory lamp',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 0.7, 0.2, 2, 0.1), skin: skin('pine') },
  build(o, m) {
    m.part('ink', (t) => rod(t, v(0, 0, 0), v(0, -o.drop, 0), 0.014, 4), flat);
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [
            p(0.36, -o.drop - 0.3),
            p(0.34, -o.drop - 0.27),
            p(0.14, -o.drop - 0.14),
            p(0.09, -o.drop),
            p(0, -o.drop + 0.02),
          ],
          16,
        ),
      satin,
    );
    m.part(
      'snow',
      (t) => lathe(t, [p(0, -o.drop - 0.12), p(0.12, -o.drop - 0.15), p(0.35, -o.drop - 0.3)], 16),
      { gloss: 0.4, casts: false },
    );
    lamp(m, { name: 'factory lamp', at: [0, -o.drop - 0.5, 0], c: 'butter', power: 1.5, reach: 5.2 }, () =>
      m.part('bulb', (t) => ball(t, 0, -o.drop - 0.24, 0, 0.09, 1, 9, 6), lit),
    );
  },
});

/** The warehouse lofts. Everything in it came up by the hoist, except for one sofa, which is still coming. */
const room: RoomRecipe = {
  v: 1,
  id: 'R112',
  name: 'Warehouse lofts',
  w: 9.4,
  d: 6,
  h: 3.7,
  floor: 'boards',
  paper: 'brick',
  dim: 0.42,
  paint: { floor: 'crust', floor2: 'oak', wood: 'oak', trim: 'cream2', wall: 'brick' },
  openings: [
    { kind: 'door', wall: 'front', along: -1.6, w: 1.25, h: 2.3, c: 'pine' },
    { kind: 'window', wall: 'front', along: 1.6, w: 1.8, h: 1.6, up: 0.8, bars: 'grid' },
    { kind: 'window', wall: 'back', along: -0.2, w: 1.9, h: 2.1, up: 0.3, bars: 'none' },
    { kind: 'window', wall: 'left', along: -0.6, w: 1.3, h: 1.6, up: 1.2, top: 'arch', bars: 'grid' },
  ],
  pieces: [
    { p: 'in_r112_doors', wall: ['back', -0.2, 0.22], o: { w: 2, h: 2.2 } },
    { p: 'in_r112_hoist', at: [0.2, 0, 1.55], deg: 4, o: { high: 3.7, up: 1.2 } },
    { p: 'in_r112_post', at: [2.35, 0, 1.75], o: { h: 3.7 } },
    { p: 'in_r112_post', at: [-2.3, 0, 1.75], o: { h: 3.7 } },
    { p: 'in_r112_bike', wall: ['back', 3.35, 1.55] },
    { p: 'in_r112_rug', at: [-0.45, 0, 0.1], o: { l: 6.4, w: 1.25 } },
    { p: 'in_r112_fridge', wall: ['left', 1.25] },
    { p: 'in_counter', wall: ['left', -0.75], o: { w: 2, skin: 'pine', has: 'both' } },
    { p: 'in_bookcase', wall: ['back', -3.3], o: { w: 1.7, h: 2.2, skin: 'oak' } },
    { p: 'in_r112_lamp', at: [3.35, 0, 1.6], o: { drop: 0.5 } },
    { p: 'in_floor_lamp', at: [-4.2, 0, 2.5], o: { skin: 'tomato' } },
    {
      p: 'in_terrace_sconce',
      wall: ['back', -1.75, 1.9],
      o: { kind: 'globe', skin: 'butter', arm: 'gunmetal' },
    },
    { nook: 'table', at: [2.35, 0, -1.55] },
    {
      p: 'in_bed',
      wall: ['right', -1.05],
      o: { w: 1.5, l: 1.9, quilt: 'tomato', pattern: 'patch', head: 'bars', skin: 'gunmetal' },
    },
    { nook: 'bed', wall: ['right', 1.1] },
    { nook: 'fond', at: [-2.95, 0, -2.4], deg: -70 },
    { p: 'in_doormat', at: [-1.6, 0, -2.6], o: { skin: 'pine' } },
    { nook: 'two', at: [0.1, 0, -1.35] },
  ],
};
export default room;
