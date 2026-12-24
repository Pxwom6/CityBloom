import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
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
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import {
  TAU,
  appears,
  around,
  bowTie,
  bx,
  egg,
  eyes,
  facing2,
  flat,
  folk,
  glasses,
  lit,
  matt,
  plate,
  rod,
  satin,
  shiny,
} from './_out';

/** Inside the flower, on the day of the show. The judges have got rulers, and one of them has got the giggles. */

/** A petal: a rounded blade from the floor, leaning in at the top. */
export const petals = piece({
  id: 'in_gardenexpo_petals',
  name: 'Petals for a wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('How wide', 2.8, 1, 5, 0.1),
    h: size('How high', 3.7, 2, 5, 0.1),
    skin: skin('flamingo'),
    two: skin('blush'),
  },
  build(o, m) {
    const petal = (c: string, x: number, w: number, h: number, z: number) => {
      const n = 10;
      const at = (i: number, j: number): V3 => {
        const u = i / n;
        const top = u > 0.66 ? Math.sqrt(Math.max(0, 1 - ((u - 0.66) / 0.34) * ((u - 0.66) / 0.34))) : 1;
        const s = j / 3 - 1;
        // Cupped, with a crease up the middle.
        const cup = (1 - s * s) * 0.07 - (j === 3 ? 0.035 : 0);
        return [x + (s * w * (0.7 + 0.3 * sin(u * 2.2)) * top) / 2, u * h, z - 0.03 - cup - u * u * 0.16];
      };
      m.part(
        c,
        (t) => {
          for (let i = 0; i < n; i++)
            for (let j = 0; j < 6; j++)
              facing(t, [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], [0, 0, -1]);
        },
        { gloss: 0.4, crease: 25, casts: false },
      );
    };
    petal(o.two, -o.w * 0.31, o.w * 0.38, o.h * 0.88, 0);
    petal(o.two, o.w * 0.31, o.w * 0.38, o.h * 0.88, 0);
    petal(o.skin, 0, o.w * 0.66, o.h, -0.1);
  },
});

/** A rose, as big as a bath, because it is one. There is a shower rose in the rose. */
export const bath = piece({
  id: 'in_gardenexpo_bath',
  name: 'Rose bath with a shower rose',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.15, 0.8, 1.5, 0.05), skin: skin('coral') },
  build(o, m) {
    const r = o.r;
    // Petals, outside to inside, each a curled cup.
    const cup = (t: Tris, a: number, rr: number, h: number, w: number, curl: number) => {
      const n = 6;
      const at = (i: number, j: number): V3 => {
        const s = i / n - 0.5;
        const b = a + s * w;
        const u = j / 5;
        const out =
          rr * (0.55 + 0.45 * sin(Math.min(1, u * 1.25) * 1.57)) + (u > 0.8 ? curl * (u - 0.8) * 5 : 0);
        const top = h * (1 - 0.55 * 4 * s * s * Math.sqrt(Math.abs(s) * 2));
        return [cos(b) * out, 0.06 + u * top - (u > 0.9 ? curl * 0.3 : 0), sin(b) * out];
      };
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 5; j++) facing2(t, [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]);
    };
    m.part(
      'leaf',
      (t) => {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU + 0.3;
          const [c, s] = [cos(a), sin(a)];
          facing2(t, [
            v(c * r * 0.4, 0.05, s * r * 0.4),
            v(c * r * 1.0 - s * 0.24, 0.12, s * r * 1.0 + c * 0.24),
            v(c * r * 1.42, 0.03, s * r * 1.42),
            v(c * r * 1.0 + s * 0.24, 0.12, s * r * 1.0 - c * 0.24),
          ]);
        }
      },
      satin,
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        for (let i = 0; i < 5; i++) cup(t, (i / 5) * TAU + 0.35, r * 1.08, 0.62, 1.7, 0.16);
      },
      { gloss: 0.5, crease: 60 },
    );
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < 5; i++) cup(t, (i / 5) * TAU + 0.98, r * 0.93, 0.74, 1.65, 0.12);
      },
      { gloss: 0.5, crease: 60 },
    );
    m.part(
      `${o.skin}+`,
      (t) => {
        for (let i = 0; i < 4; i++) cup(t, (i / 4) * TAU + 0.6, r * 0.78, 0.7, 1.9, 0.06);
      },
      { gloss: 0.5, crease: 60 },
    );
    m.part(
      'pool',
      (t) =>
        facing(
          t,
          Array.from({ length: 20 }, (_, i) =>
            v(cos((i / 20) * TAU) * r * 0.76, 0.52, sin((i / 20) * TAU) * r * 0.76),
          ),
          [0, 1, 0],
        ),
      { gloss: 1, crease: 0 },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 9; i++)
          ball(
            t,
            cos(i * 2.4) * r * (0.35 + (i % 3) * 0.13),
            0.53,
            sin(i * 2.4) * r * (0.35 + (i % 3) * 0.13),
            0.08 + (i % 3) * 0.03,
            0.8,
            7,
            4,
          );
      },
      { gloss: 0.8 },
    );
    // The shower: a stalk, and a watering can's rose on the end.
    m.part(
      'verdigris',
      (t) => {
        pipe(
          t,
          [
            v(r * 0.95, 0, 0.62),
            v(r * 0.98, 1.2, 0.62),
            v(r * 0.86, 2.05, 0.5),
            v(0.42, 2.28, 0.2),
            v(0.12, 2.18, 0.02),
          ],
          0.045,
          8,
        );
        for (const [y, s] of [
          [0.9, 1],
          [1.45, -1],
        ] as const)
          facing2(t, [
            v(r * 0.98, y, 0.62),
            v(r * 0.98 + s * 0.16, y + 0.2, 0.55),
            v(r * 0.98 + s * 0.36, y + 0.16, 0.5),
            v(r * 0.98 + s * 0.2, y + 0.02, 0.56),
          ]);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => lathe(t, [p(0.05, 2.2), p(0.23, 2.04), p(0.24, 2.0), p(0, 1.99)], 16, 0.06, -0.02),
      shiny,
    );
    m.toy(
      {
        name: 'shower rose',
        sound: 'splash',
        says: [
          'Ooh! Ooh! Hot! Cold! Lovely.',
          '“Do you MIND? I’m being judged.”',
          'A rose in a rose. The judges had a sit down.',
          '“It’s not a costume,” says the hedgehog. “It’s a hat.”',
        ],
      },
      () => {
        for (let i = 0; i < 9; i++)
          appears(m, [0.06, 1.9, 0], () =>
            m.move({ k: 'bob', way: [0, -0.16, 0], every: 0.24 + (i % 3) * 0.05, phase: i * 0.11 }, () =>
              m.part(
                'aqua',
                (t) => {
                  const [c, s] = [cos((i / 9) * TAU) * 0.15, sin((i / 9) * TAU) * 0.15];
                  for (let j = 0; j < 4; j++)
                    rod(
                      t,
                      v(0.06 + c * (1 + j * 0.3), 1.93 - j * 0.3, s * (1 + j * 0.3)),
                      v(0.06 + c * (1.15 + j * 0.3), 1.77 - j * 0.3, s * (1.15 + j * 0.3)),
                      0.016,
                      4,
                    );
                },
                { gloss: 1, casts: false },
              ),
            ),
          );
        m.move({ k: 'bob', way: [0, 0.1, 0], every: 0.6 }, () =>
          m.at({ at: [0, 0.26, 0.02], deg: 8, scale: 1.02 }, () => {
            folk(m, {
              c: 'biscuit',
              belly: 'cream',
              ear: 'small',
              muzzle: 'cream',
              arms: 'up',
              body: () => {
                m.part(
                  'cocoa',
                  (t) => {
                    for (let j = 0; j < 4; j++)
                      for (let i = 0; i < 6; i++) {
                        const a = 0.25 + (i / 5) * 2.64 + (j % 2) * 0.2;
                        const [y, q] = [0.2 + j * 0.1, 0.2 - j * 0.02];
                        pipe(
                          t,
                          [
                            v(cos(a) * q * 0.9, y, sin(a) * q * 0.9),
                            v(cos(a) * q * 1.75, y + 0.05, sin(a) * q * 1.75),
                          ],
                          [0.035, 0.002],
                          4,
                        );
                      }
                  },
                  matt,
                );
              },
              head: () => {
                m.part(
                  'cocoa',
                  (t) => {
                    for (let j = 0; j < 3; j++)
                      for (let i = 0; i < 7; i++) {
                        const a = -0.1 + (i / 6) * 3.35;
                        const b = 0.05 + j * 0.42;
                        const n: V3 = [cos(a) * cos(b), sin(b), sin(a) * cos(b)];
                        pipe(
                          t,
                          [
                            v(n[0] * 0.18, n[1] * 0.18, n[2] * 0.18),
                            v(n[0] * 0.33, n[1] * 0.33 + 0.03, n[2] * 0.33),
                          ],
                          [0.035, 0.002],
                          4,
                        );
                      }
                  },
                  matt,
                );
                // A shower cap, which is a daisy.
                m.part(
                  'snow',
                  (t) => around(8, (c, s) => egg(t, c * 0.14, 0.23, s * 0.14, 0.075, 0.03, 0.075, 7, 4)),
                  matt,
                );
                m.part('sunflower', (t) => ball(t, 0, 0.24, 0, 0.09, 0.7, 9, 5), matt);
              },
            });
            m.part(
              'sunflower',
              (t) => {
                // The back-brush, in the hand that is up.
                rod(t, v(0.33, 0.55, -0.06), v(0.36, 1.0, -0.06), 0.02, 5);
                soft(t, 0.3, 0.42, 0.98, 1.16, -0.1, -0.02, 0.03);
              },
              satin,
            );
          }),
        );
      },
    );
    m.solidRound(0, 0, r * 1.05, 0.8);
  },
});

/** The prizes. The judges' decision is final, and very small. */
export const podium = piece({
  id: 'in_gardenexpo_podium',
  name: 'First, second and third',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    const steps = [
      [0, 0.72],
      [1.02, 0.46],
      [-1.02, 0.3],
    ] as const;
    m.part(
      'ivory',
      (t) => {
        for (const [x, h] of steps) bx(t, x, 0, 0, 1.0, h, 0.86, 0.03);
      },
      satin,
    );
    m.part(
      'coral',
      (t) => {
        for (const [x, h] of steps) bx(t, x, h - 0.02, 0, 1.02, 0.06, 0.9, 0.012);
      },
      satin,
    );
    m.part(
      'plum',
      (t) => {
        for (const [k, [x, h]] of steps.entries())
          for (let i = 0; i <= k; i++)
            board(
              t,
              Array.from({ length: 10 }, (_, j) =>
                p(
                  x + (i - k / 2) * 0.18 + cos((j / 10) * TAU) * 0.065,
                  h * 0.48 + sin((j / 10) * TAU) * 0.065,
                ),
              ),
              -0.445,
              0.02,
            );
      },
      satin,
    );
    const rosette = (x: number, y: number, z: number, r: number, c: string) => {
      m.part(
        c,
        (t) => {
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * TAU;
            board(
              t,
              Array.from({ length: 6 }, (_, j) =>
                p(
                  x + cos(a) * r * 0.8 + cos((j / 6) * TAU) * r * 0.27,
                  y + sin(a) * r * 0.8 + sin((j / 6) * TAU) * r * 0.27,
                ),
              ),
              z + (i % 2) * 0.004,
              0.02,
            );
          }
          for (const s of [-1, 1])
            board(
              t,
              [
                p(x + s * r * 0.1, y - r * 0.5),
                p(x + s * r * 0.55, y - r * 0.4),
                p(x + s * r * 0.95, y - r * 2.1),
                p(x + s * r * 0.6, y - r * 1.9),
                p(x + s * r * 0.4, y - r * 2.2),
              ],
              z + 0.02,
              0.015,
            );
        },
        matt,
      );
      m.part('snow', (t) => plate(t, x, y, z - 0.02, r * 0.68, 0.02, 14), satin);
      m.part('gold', (t) => plate(t, x, y, z - 0.035, r * 0.3, 0.015, 8), shiny);
    };
    // First: a weed. It is quite a nice weed.
    m.toy(
      {
        name: 'first prize',
        kind: 'once',
        secs: 3,
        sound: 'cheer',
        says: [
          'First prize! It’s a weed.',
          '“It’s come up through the car park,” says the judge, and has to stop.',
          'It’s never won anything before. It’s never been asked.',
          'Somebody’s crying. It’s the sunflower.',
        ],
      },
      () => {
        m.part(
          'gold',
          (t) => {
            lathe(
              t,
              [
                p(0, 0.76),
                p(0.2, 0.76),
                p(0.08, 0.84),
                p(0.07, 0.94),
                p(0.2, 1.02),
                p(0.23, 1.14),
                p(0.2, 1.14),
                p(0.17, 1.07),
                p(0, 1.07),
              ],
              16,
            );
            for (const s of [-1, 1])
              pipe(
                t,
                [v(s * 0.21, 1.1, 0), v(s * 0.32, 1.08, 0), v(s * 0.29, 0.98, 0), v(s * 0.17, 0.98, 0)],
                0.02,
                5,
              );
          },
          shiny,
        );
        m.part('choc', (t) => drum(t, 0, 0, 1.07, 1.12, 0.18, 14, 0.01), matt);
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.1, 0], by: 0.2, every: 0.75 }, () => {
          m.part(
            'meadow',
            (t) => {
              rod(t, v(0, 1.1, 0), v(0.015, 1.4, 0), 0.012, 5);
              for (const [a, y, l] of [
                [0.2, 1.14, 0.17],
                [2.6, 1.13, 0.15],
                [4.2, 1.15, 0.16],
                [5.4, 1.13, 0.14],
                [3.3, 1.2, 0.1],
                [0, 1.22, 0.1],
              ] as const)
                pipe(
                  t,
                  [
                    v(0, y, 0),
                    v(cos(a) * l * 0.6, y + 0.06, sin(a) * l * 0.6),
                    v(cos(a) * l, y + 0.02, sin(a) * l),
                  ],
                  [0.012, 0.028, 0.003],
                  4,
                );
            },
            matt,
          );
          m.part(
            'sunflower',
            (t) =>
              around(8, (c, s) =>
                egg(t, 0.015 + c * 0.04, 1.43 + s * 0.04, -0.005, 0.026, 0.026, 0.014, 6, 3),
              ),
            matt,
          );
          m.part('snow', (t) => ball(t, 0.015, 1.43, -0.015, 0.024, 1, 7, 4), matt);
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, 0.015 + s * 0.009, 1.435, -0.037, 0.0045, 1, 5, 3);
            },
            shiny,
          );
        });
        rosette(0.0, 0.5, -0.46, 0.17, 'sunflower');
      },
    );
    // Second: a sunflower, who was going to win, and has gone to sleep about it.
    m.at({ at: [1.02, 0.5, 0.02] }, () => {
      m.part(
        'steel',
        (t) => lathe(t, [p(0, 0), p(0.2, 0), p(0.27, 0.36), p(0.29, 0.38), p(0.25, 0.37), p(0, 0.32)], 16),
        shiny,
      );
      m.part('choc', (t) => drum(t, 0, 0, 0.3, 0.33, 0.24, 14, 0.01), matt);
      m.toy(
        {
          name: 'second prize',
          kind: 'once',
          secs: 3.4,
          sound: 'musicbox',
          says: [
            'Zzz. She’s been up since sunrise. It’s her job.',
            '“It’s the TAKING PART,” she says, in her sleep, through her teeth.',
            'Shh. She thinks she’s won.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.3, 0], by: 0.07, every: 1.7 }, () => {
            m.part(
              'leaf',
              (t) => {
                pipe(t, bend([0, 0.3, 0], [0.02, 1.5, 0.14], [-0.08, 1.12, -0.32], 7), 0.035, 7);
                for (const s of [-1, 1]) {
                  facing2(t, [
                    v(0, 0.6, 0.03),
                    v(s * 0.2, 0.74, -0.04),
                    v(s * 0.42, 0.56, -0.1),
                    v(s * 0.2, 0.52, -0.02),
                  ]);
                }
              },
              satin,
            );
            m.at({ at: [-0.08, 1.08, -0.36], lean: -34, tip: 14 }, () => {
              m.part(
                'sunflower',
                (t) => {
                  for (const q of [0, 1])
                    for (let i = 0; i < 13; i++) {
                      const a = ((i + q * 0.5) / 13) * TAU;
                      const [c, s] = [cos(a), sin(a)];
                      facing2(t, [
                        v(c * 0.17, s * 0.17, q * 0.03),
                        v(c * 0.27 - s * 0.055, s * 0.27 + c * 0.055, -0.01 + q * 0.03),
                        v(c * 0.38, s * 0.38, 0.03 + q * 0.03),
                        v(c * 0.27 + s * 0.055, s * 0.27 - c * 0.055, -0.01 + q * 0.03),
                      ]);
                    }
                },
                matt,
              );
              m.part('cocoa', (t) => egg(t, 0, 0, -0.01, 0.2, 0.2, 0.07, 14, 6), matt);
              eyes(m, 0, 0.03, -0.085, 0.07, 0.022, 'cocoa');
              m.part(
                'coral',
                (t) => {
                  for (const s of [-1, 1]) egg(t, s * 0.115, -0.04, -0.062, 0.03, 0.02, 0.01, 6, 3);
                },
                matt,
              );
            });
          }),
      );
      rosette(0.0, -0.24, -0.46, 0.13, 'coral');
    });
    // Third: a cactus. It has got its hands up.
    m.at({ at: [-1.02, 0.34, 0.02] }, () => {
      m.part(
        'terracotta',
        (t) =>
          lathe(
            t,
            [p(0, 0), p(0.15, 0), p(0.2, 0.22), p(0.23, 0.22), p(0.23, 0.29), p(0.18, 0.29), p(0, 0.26)],
            14,
          ),
        matt,
      );
      m.toy(
        {
          name: 'third prize',
          kind: 'once',
          secs: 1.6,
          sound: 'pop',
          says: [
            '“Don’t shoot! I’ll take third!”',
            'He only came in to use the phone.',
            'Nobody’s pinned his rosette on. Nobody’s going to.',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.08, 0], every: 0.4 }, () => {
            m.part(
              'leaf',
              (t) => {
                pipe(t, [v(0, 0.24, 0), v(0, 0.55, 0), v(0, 0.82, 0)], [0.13, 0.15, 0.12], 11);
                ball(t, 0, 0.82, 0, 0.12, 1, 11, 6);
                for (const s of [-1, 1]) {
                  pipe(
                    t,
                    [
                      v(s * 0.1, 0.48 + s * 0.04, 0),
                      v(s * 0.28, 0.5 + s * 0.04, 0),
                      v(s * 0.29, 0.74 + s * 0.04, 0),
                    ],
                    [0.065, 0.068, 0.06],
                    8,
                  );
                  ball(t, s * 0.29, 0.74 + s * 0.04, 0, 0.06, 1, 8, 5);
                }
              },
              matt,
            );
            m.part(
              'snow',
              (t) => {
                for (let i = 0; i < 14; i++) {
                  const a = i * 2.4;
                  rod(
                    t,
                    v(cos(a) * 0.14, 0.34 + i * 0.034, sin(a) * 0.14),
                    v(cos(a) * 0.19, 0.36 + i * 0.034, sin(a) * 0.19),
                    0.005,
                    3,
                  );
                }
              },
              matt,
            );
            m.part(
              'flamingo',
              (t) => around(6, (c, s) => egg(t, c * 0.045, 0.97, s * 0.045, 0.035, 0.04, 0.035, 6, 4)),
              matt,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.05, 0.72, -0.13, 0.016, 1.2, 6, 4);
                ball(t, 0, 0.65, -0.143, 0.016, 1.2, 6, 4);
              },
              shiny,
            );
          }),
      );
      rosette(0.0, -0.17, -0.46, 0.11, 'lagoon');
    });
    m.solid(-1.52, 1.52, -0.45, 0.45, 1.2);
  },
});

/** The first judge: a snail. He started measuring on Monday. */
export const snail = piece({
  id: 'in_gardenexpo_snail',
  name: 'Judge with a ruler',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('plum') },
  build(o, m) {
    // The ruler, and how far he has got.
    m.part('snow', (t) => bx(t, -0.95, 0, -0.32, 2.5, 0.022, 0.24, 0.005), satin);
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 25; i++)
          facing(
            t,
            [
              v(-2.15 + i * 0.1, 0.025, -0.44),
              v(-2.14 + i * 0.1, 0.025, -0.44),
              v(-2.14 + i * 0.1, 0.025, -0.44 + (i % 5 ? 0.07 : 0.14)),
              v(-2.15 + i * 0.1, 0.025, -0.44 + (i % 5 ? 0.07 : 0.14)),
            ],
            [0, 1, 0],
          );
      },
      flat,
    );
    m.toy(
      {
        name: 'snail judge',
        kind: 'once',
        secs: 4,
        sound: 'squeak',
        says: [
          '“Hang on. …Hang on. …Nearly.”',
          'He started on Monday. He’s up to four.',
          '“I’ll be with you on Thursday.”',
          '“Beautiful garden. Delicious.”',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [-0.14, 0, 0], every: 4 }, () =>
          m.at({ at: [0.05, 0, 0.12], deg: 90, scale: 1.5 }, () => {
            m.part(
              'honey',
              (t) => {
                pipe(
                  t,
                  [
                    v(0, 0.03, 0.55),
                    v(0, 0.06, 0.3),
                    v(0, 0.09, -0.1),
                    v(0, 0.12, -0.34),
                    v(0, 0.3, -0.45),
                    v(0, 0.46, -0.48),
                  ],
                  [0.02, 0.09, 0.12, 0.12, 0.105, 0.115],
                  10,
                );
                ball(t, 0, 0.5, -0.49, 0.125, 1, 11, 7);
                for (const s of [-1, 1])
                  pipe(t, [v(s * 0.05, 0.58, -0.5), v(s * 0.09, 0.78, -0.55)], 0.018, 5);
              },
              satin,
            );
            m.part(
              o.skin,
              (t) => {
                // The house: a coil, either side.
                egg(t, 0, 0.36, 0.08, 0.17, 0.29, 0.29, 16, 9);
              },
              shiny,
            );
            m.part(
              'flamingo',
              (t) => {
                for (const s of [-1, 1]) {
                  const q: V3[] = [];
                  for (let i = 0; i <= 20; i++) {
                    const a = i * 0.55;
                    const r = 0.24 * (1 - i / 22);
                    q.push(v(s * (0.09 + 0.09 * (i / 20)), 0.36 + sin(a) * r, 0.08 + cos(a) * r));
                  }
                  pipe(t, q, 0.02, 4);
                }
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.09, 0.81, -0.56, 0.05, 1, 8, 5);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.092, 0.812, -0.602, 0.02, 1, 6, 4);
                pipe(t, [v(-0.05, 0.47, -0.605), v(0, 0.45, -0.615), v(0.05, 0.47, -0.605)], 0.008, 4);
                // (A bowler. He is the chairman.)
                lathe(
                  t,
                  [p(0.14, 0.61), p(0.085, 0.615), p(0.08, 0.68), p(0.04, 0.715), p(0, 0.72)],
                  12,
                  0,
                  -0.44,
                );
              },
              satin,
            );
            m.at({ at: [0, -0.16, -0.31], scale: 1 }, () => bowTie(m, 'tomato', 0.5, -0.27));
          }),
        ),
    );
    m.solid(-0.75, 0.7, -0.45, 0.4, 1);
  },
});

/** The veg. It has been judged by a rabbit. */
export const veg = piece({
  id: 'in_gardenexpo_veg',
  name: 'Vegetables, judged',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How long', 2.8, 2, 4, 0.1) },
  build(o, m) {
    const k = o.w / 2;
    m.part(
      'snow',
      (t) => {
        bx(t, 0, 0.72, 0, o.w, 0.05, 0.9, 0.012);
        // The cloth, in scallops.
        const n = Math.round(o.w / 0.28);
        for (let i = 0; i < n; i++) {
          const [a, b] = [-k + (i * o.w) / n, -k + ((i + 1) * o.w) / n];
          facing2(t, [
            v(a, 0.76, -0.455),
            v(b, 0.76, -0.455),
            v(b, 0.34, -0.47),
            v((a + b) / 2, 0.24, -0.48),
            v(a, 0.34, -0.47),
          ]);
        }
        for (const s of [-1, 1])
          facing2(t, [
            v(s * (k + 0.005), 0.76, -0.45),
            v(s * (k + 0.005), 0.76, 0.45),
            v(s * (k + 0.02), 0.3, 0.45),
            v(s * (k + 0.02), 0.3, -0.45),
          ]);
      },
      matt,
    );
    m.part(
      'larch',
      (t) => {
        for (const x of [-k + 0.1, k - 0.1])
          for (const z of [-0.36, 0.36]) bx(t, x, 0, z, 0.07, 0.72, 0.07, 0.01);
      },
      satin,
    );
    // A pumpkin that needed a lorry.
    m.at({ at: [k - 0.52, 0.77, 0.02] }, () => {
      m.part(
        'marigold',
        (t) => around(9, (c, s) => egg(t, c * 0.2, 0.28, s * 0.2, 0.19, 0.28, 0.19, 9, 7)),
        satin,
      );
      m.part(
        'leaf',
        (t) => pipe(t, [v(0, 0.5, 0), v(0.02, 0.62, 0), v(0.09, 0.68, 0.02)], [0.05, 0.035, 0.03], 6),
        matt,
      );
    });
    // Leeks, in a row, at attention.
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 4; i++)
          pipe(t, [v(0.05 + i * 0.13, 0.82, -0.32), v(0.05 + i * 0.13, 0.82, 0.02)], 0.045, 7);
      },
      satin,
    );
    m.part(
      'leaf',
      (t) => {
        for (let i = 0; i < 4; i++)
          for (const s of [-1, 0, 1])
            pipe(
              t,
              [
                v(0.05 + i * 0.13, 0.82, 0.0),
                v(0.05 + i * 0.13 + s * 0.02, 0.84, 0.2),
                v(0.05 + i * 0.13 + s * 0.06, 0.82, 0.4),
              ],
              [0.045, 0.028, 0.005],
              4,
            );
      },
      satin,
    );
    // The carrots: one whole, two halves, and three tops.
    m.part(
      'marigold',
      (t) => {
        pipe(t, [v(-0.18, 0.82, 0.16), v(-0.18, 0.8, -0.3)], [0.06, 0.008], 8);
        pipe(t, [v(-0.36, 0.82, 0.16), v(-0.36, 0.81, -0.08)], [0.06, 0.04], 8);
        pipe(t, [v(-0.54, 0.82, 0.16), v(-0.54, 0.82, 0.06)], [0.06, 0.055], 8);
        pipe(t, [v(-0.72, 0.82, 0.16), v(-0.72, 0.82, 0.12)], [0.06, 0.055], 8);
      },
      satin,
    );
    m.part(
      'meadow',
      (t) => {
        for (const x of [-0.18, -0.36, -0.54, -0.72])
          for (const s of [-1, 0, 1])
            pipe(
              t,
              [v(x, 0.83, 0.15), v(x + s * 0.05, 0.92, 0.28), v(x + s * 0.09, 0.88, 0.4)],
              [0.015, 0.02, 0.004],
              4,
            );
      },
      matt,
    );
    m.toy(
      {
        name: 'rabbit judge',
        kind: 'once',
        secs: 2.4,
        sound: 'scratch',
        says: [
          'Crunch crunch. “Eight out of ten. Bring me another.”',
          '“I have to be SURE,” she says. Crunch.',
          '“There were six carrots. That’s all I’m saying.”',
          '“Who grew this? …Who grew THIS? …Burp.”',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.06, 0], every: 0.4 }, () =>
          m.at({ at: [-k + 0.35, 0, 0.8], deg: -14, scale: 1.3 }, () =>
            folk(m, {
              c: 'snow',
              belly: 'snow',
              ear: 'rabbit',
              inner: 'blush',
              muzzle: 'snow',
              nose: 'coral',
              arms: 'front',
              tail: 'puff',
              body: () => {
                m.part(
                  'plum',
                  (t) => lathe(t, [p(0.215, 0.08), p(0.217, 0.2), p(0.2, 0.34), p(0.145, 0.48)], 12),
                  satin,
                );
                m.part(
                  'sunflower',
                  (t) =>
                    board(
                      t,
                      Array.from({ length: 10 }, (_, i) =>
                        p(0.08 + cos((i / 10) * TAU) * 0.05, 0.36 + sin((i / 10) * TAU) * 0.05),
                      ),
                      -0.2,
                      0.02,
                    ),
                  satin,
                );
                m.part(
                  'marigold',
                  (t) => pipe(t, [v(0, 0.36, -0.32), v(0.02, 0.5, -0.26)], [0.02, 0.045], 7),
                  satin,
                );
                glasses(m, 'tomato');
              },
              head: () => {
                m.part(
                  'blush',
                  (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.11, -0.05, -0.13, 0.075, 1, 8, 5);
                  },
                  matt,
                );
              },
            }),
          ),
        ),
    );
    m.solid(-k, k, -0.48, 0.46, 0.8);
    m.solidRound(-k + 0.35, 0.8, 0.28, 1.2);
    m.place([0.4, 0, -1.0], 'work', 'stand', 180);
  },
});

/** Tulips, as lamps. They shut when it gets light. */
export const tulip = piece({
  id: 'in_gardenexpo_tulip',
  name: 'Tulip lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 1.9, 1, 3, 0.1), skin: skin('sunflower') },
  build(o, m) {
    const h = o.h;
    m.part(
      'leaf',
      (t) => {
        drum(t, 0, 0, 0, 0.05, 0.26, 16, 0.02);
        pipe(t, [v(0, 0.04, 0), v(0.05, h * 0.5, 0.03), v(0, h, 0)], [0.045, 0.036, 0.036], 7);
        for (const s of [-1, 1]) {
          const way = bend([0, 0.05, 0], [s * 0.18, h * 0.5, -0.04], [s * 0.42, h * 0.62, -0.1], 5);
          for (let i = 0; i < 5; i++) {
            const w = (q: number) => 0.1 * sin((0.1 + q / 5.6) * Math.PI);
            facing2(t, [
              v(way[i]![0], way[i]![1], way[i]![2] - w(i)),
              v(way[i + 1]![0], way[i + 1]![1], way[i + 1]![2] - w(i + 1)),
              v(way[i + 1]![0], way[i + 1]![1], way[i + 1]![2] + w(i + 1)),
              v(way[i]![0], way[i]![1], way[i]![2] + w(i)),
            ]);
          }
        }
      },
      satin,
    );
    m.toy(
      {
        name: 'tulip lamp',
        sound: 'click',
        dusk: true,
        says: ['Good night, tulip. Oh. Good morning, tulip.', 'It’s not a bulb. Well, it was.'],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * TAU;
              const q = (b: number, r: number, y: number): V3 => [cos(a + b) * r, h + y, sin(a + b) * r];
              const k = i % 2 ? 1 : 0.9;
              for (const [b0, b1] of [
                [-0.62, 0],
                [0, 0.62],
              ] as const) {
                facing2(t, [
                  q(b0 * 0.6, 0.05, 0),
                  q(b1 * 0.6, 0.05, 0),
                  q(b1, 0.2 * k, 0.12),
                  q(b0, 0.2 * k, 0.12),
                ]);
                facing2(t, [
                  q(b0, 0.2 * k, 0.12),
                  q(b1, 0.2 * k, 0.12),
                  q(b1 * 0.8, 0.2 * k, 0.3),
                  q(b0 * 0.8, 0.2 * k, 0.3),
                ]);
                facing2(t, [q(b0 * 0.8, 0.2 * k, 0.3), q(b1 * 0.8, 0.2 * k, 0.3), q(0, 0.19 * k, 0.46)]);
              }
            }
          },
          { glow: 0.62, casts: false, crease: 40 },
        );
        m.part('bulb', (t) => ball(t, 0, h + 0.2, 0, 0.1, 1.3, 8, 5), lit);
        m.lamp([0, h + 0.45, -0.1], 'bulb', 1.9, 5);
      },
    );
  },
});

/** A watering can, and the wellingtons that go with it. Somebody has planted the wellingtons. */
export const can = piece({
  id: 'in_gardenexpo_can',
  name: 'Watering can and planted wellies',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('lagoon') },
  build(o, m) {
    m.toy(
      {
        name: 'watering can',
        kind: 'once',
        secs: 2,
        sound: 'glug',
        says: [
          'Glug glug. Welcome to the show.',
          'The wellies are coming up lovely.',
          'It’s raining, but only here.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.1, 0], by: 0.16, every: 1 }, () => {
          m.part(
            o.skin,
            (t) => {
              drum(t, 0, 0, 0, 0.62, 0.38, 20, 0.04, 0.34);
              pipe(t, [v(0.3, 0.16, 0), v(0.62, 0.42, 0), v(0.84, 0.84, 0)], [0.09, 0.06, 0.05], 9);
              pipe(t, bend([-0.33, 0.12, 0], [-0.78, 0.46, 0], [-0.3, 0.6, 0], 7), 0.04, 7);
              pipe(t, bend([-0.26, 0.6, 0], [0, 0.98, 0], [0.26, 0.6, 0], 7), 0.035, 7);
            },
            shiny,
          );
          m.part(
            'snow',
            (t) => {
              for (const [x, y] of [
                [-0.12, 0.3],
                [0.14, 0.42],
                [0.02, 0.14],
              ] as const)
                board(
                  t,
                  Array.from({ length: 12 }, (_, i) =>
                    p(
                      x + cos((i / 12) * TAU) * (i % 2 ? 0.05 : 0.085),
                      y + sin((i / 12) * TAU) * (i % 2 ? 0.05 : 0.085),
                    ),
                  ),
                  -0.375,
                  0.03,
                );
            },
            satin,
          );
          m.at({ at: [0.86, 0.88, 0], tip: -52 }, () =>
            m.part('gold', (t) => drum(t, 0, 0, -0.03, 0.09, 0.1, 14, 0.01, 0.17), shiny),
          );
        }),
    );
    for (const [i, [x, z, a, c]] of (
      [
        [-0.78, -0.5, 24, 'tomato'],
        [-0.42, -0.66, -10, 'tomato'],
      ] as const
    ).entries())
      m.at({ at: [x, 0, z], deg: a }, () => {
        m.part(
          c,
          (t) => {
            lathe(t, [p(0.1, 0.05), p(0.105, 0.2), p(0.115, 0.46), p(0.125, 0.47), p(0.1, 0.44)], 12);
            egg(t, 0, 0.09, -0.12, 0.105, 0.09, 0.16, 10, 6);
          },
          shiny,
        );
        m.part(
          'snow',
          (t) => {
            soft(t, -0.11, 0.11, 0, 0.035, -0.29, 0.11, 0.015);
          },
          satin,
        );
        m.part(
          'leaf',
          (t) => {
            for (let j = 0; j < 4; j++)
              rod(
                t,
                v(cos(j * 1.6) * 0.04, 0.42, sin(j * 1.6) * 0.04),
                v(cos(j * 1.6) * 0.13, 0.66 + (j % 2) * 0.1, sin(j * 1.6) * 0.13),
                0.011,
                4,
              );
          },
          matt,
        );
        for (let j = 0; j < 4; j++) {
          const [fx, fy, fz] = [cos(j * 1.6) * 0.13, 0.68 + (j % 2) * 0.1, sin(j * 1.6) * 0.13];
          m.part(
            (['sunflower', 'snow', 'flamingo', 'lilac'] as const)[(j + i) % 4]!,
            (t) =>
              around(6, (cc, s) => egg(t, fx + cc * 0.045, fy, fz + s * 0.045, 0.035, 0.018, 0.035, 6, 3)),
            matt,
          );
          m.part('marigold', (t) => ball(t, fx, fy + 0.012, fz, 0.025, 1, 6, 3), matt);
        }
      });
    m.solid(-0.45, 0.6, -0.4, 0.4, 0.7);
    m.solid(-0.92, -0.28, -0.9, -0.38, 0.6);
    m.place([0.35, 0, -1.0], 'work', 'stand', 180);
  },
});

/** The middle of the flower, as a floor: yellow, and all dots. */
export const middle = piece({
  id: 'in_gardenexpo_middle',
  name: 'Middle of the flower',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 3.1, 1, 5, 0.1), skin: skin('sunflower'), two: skin('marigold') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        const n = 24;
        facing(
          t,
          Array.from({ length: n * 2 }, (_, i) => {
            const r = o.r * (i % 2 ? 1 : 0.93);
            return v(cos((i / (n * 2)) * TAU) * r, 0.008, sin((i / (n * 2)) * TAU) * r);
          }),
          [0, 1, 0],
        );
      },
      { crease: 0, casts: false, gloss: 0 },
    );
    m.part(
      o.two,
      (t) => {
        for (let i = 4; i < 130; i++) {
          const [a, r] = [i * 2.39996, o.r * 0.9 * Math.sqrt(i / 130)];
          const q: P2[] = Array.from({ length: 6 }, (_, j) =>
            p(cos(a) * r + cos((j / 6) * TAU) * 0.055, sin(a) * r + sin((j / 6) * TAU) * 0.055),
          );
          facing(
            t,
            q.map(([x, z]) => v(x, 0.014, z)),
            [0, 1, 0],
          );
        }
      },
      { crease: 0, casts: false, gloss: 0 },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'gardenexpo',
  name: 'Flower show',
  w: 12.2,
  d: 9.2,
  h: 3.6,
  shape: 'round',
  floor: 'carpet',
  paper: 'plain',
  paint: {
    floor: 'meadow',
    floor2: 'leaf',
    wall: 'ivory',
    wall2: 'blush',
    trim: 'plum',
    one: 'coral',
    two: 'flamingo',
    three: 'sunflower',
    metal: 'gold',
    wood: 'larch',
  },
  dim: 0.26,
  says: [
    'I’m not crying. It’s the pollen. It’s the WEED.',
    'Mine came fourth. There were three.',
    'Don’t lean on that. That’s a petal.',
    'Is she in the show, or is she in the bath?',
    'He’s only got to four. Bring him a chair.',
    'There used to be six carrots.',
  ],
  openings: [{ kind: 'door', wall: 0, along: 0, w: 1.9, h: 2.7, top: 'arch', c: 'plum' }],
  pieces: [
    { p: 'in_gardenexpo_middle', at: [0.1, 0, 0], o: { r: 3 } },
    ...[3, 4, 5, 6, 7, 8, 9, 10, 11].map((wall) => ({
      p: 'in_gardenexpo_petals',
      wall: [wall, 0, 0] as [number, number, number],
      o: { w: 2.45, h: 3.5, skin: wall % 2 ? 'flamingo' : 'coral', two: 'blush' },
    })),
    { p: 'in_gardenexpo_bath', at: [3.2, 0, 1.1], deg: 0, o: { r: 1.15, skin: 'tomato' } },
    { p: 'in_gardenexpo_podium', at: [-0.2, 0, 2.9] },
    { p: 'in_gardenexpo_veg', at: [-3.7, 0, 0.75], deg: 38 },
    { p: 'in_gardenexpo_snail', at: [0.75, 0, -0.35], deg: -36 },
    { p: 'in_gardenexpo_can', at: [3.3, 0, -2.0], deg: 24 },
    { p: 'in_gardenexpo_tulip', at: [1.75, 0, 3.35], o: { h: 2, skin: 'sunflower' } },
    { p: 'in_gardenexpo_tulip', at: [-2.35, 0, 3.0], o: { h: 1.8, skin: 'flamingo' } },
    { p: 'in_gardenexpo_tulip', at: [5.0, 0, -0.7], o: { h: 1.7, skin: 'tomato' } },
    { p: 'in_gardenexpo_tulip', at: [-3.6, 0, -2.0], o: { h: 1.3, skin: 'sunflower' } },
    { p: 'in_doormat', at: [0, 0, -3.95], o: { w: 1.6, skin: 'plum' } },
  ],
};
export default room;
