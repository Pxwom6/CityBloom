import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  heart,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import {
  TAU,
  appears,
  around,
  bird,
  bowTie,
  bx,
  egg,
  facing2,
  flat,
  lit,
  matt,
  ring,
  rod,
  sag,
  satin,
  shiny,
} from './_out';

/** The bandstand, from the inside, five minutes before the concert. Every tuba has got somebody in it. */

const RAW = { gloss: 0, crease: 0, casts: false } as const;

/** One side of the bandstand: posts, an arch of fretwork, and a railing you can see the park through. */
export const side = piece({
  id: 'in_park_small_side',
  name: 'Side of a bandstand',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 3.4, 2, 5, 0.1),
    h: size('Height', 3.3, 2.4, 4.4, 0.1),
    rail: { kind: 'yes', name: 'Railing', def: true },
    trees: { kind: 'count', name: 'What is outside', min: 0, max: 3, def: 1 },
  },
  build(o, m) {
    const [k, h] = [o.w / 2, o.h];
    // The park, through the arch.
    m.part(
      'sky',
      (t) =>
        facing(
          t,
          [v(-k, h * 0.3, -0.004), v(k, h * 0.3, -0.004), v(k, h, -0.004), v(-k, h, -0.004)],
          [0, 0, -1],
        ),
      { gloss: 0, crease: 0, glow: 0.2, casts: false },
    );
    m.part(
      'meadow',
      (t) => {
        facing(
          t,
          [
            v(-k, 0, -0.005),
            v(k, 0, -0.005),
            v(k, h * 0.34, -0.005),
            v(0, h * 0.4, -0.005),
            v(-k, h * 0.33, -0.005),
          ],
          [0, 0, -1],
        );
      },
      RAW,
    );
    if (o.trees) {
      m.part(
        'leaf',
        (t) => {
          for (const [x, y, r] of o.trees === 1
            ? [
                [-0.55, 0.58, 0.17],
                [-0.38, 0.52, 0.12],
              ]
            : o.trees === 2
              ? [
                  [0.5, 0.6, 0.2],
                  [0.66, 0.52, 0.14],
                ]
              : [
                  [-0.62, 0.52, 0.13],
                  [0.6, 0.55, 0.16],
                ])
            board(t, round(10, r! * k, x! * k, y! * h, 1.15), -0.012, 0.006);
        },
        RAW,
      );
      m.part(
        'snow',
        (t) => {
          for (const [x, y, r] of [
            [0.1, 0.78, 0.13],
            [0.22, 0.8, 0.17],
            [0.36, 0.78, 0.12],
          ] as const)
            board(t, round(8, r * k, (o.trees === 2 ? -x : x) * k, y * h, 0.7), -0.012, 0.006);
        },
        RAW,
      );
      m.part(
        'tomato',
        (t) => {
          for (let i = 0; i < 7; i++)
            board(
              t,
              round(6, 0.045, (-0.8 + i * 0.27) * k, (0.24 + ((i * 5) % 3) * 0.035) * h),
              -0.012,
              0.006,
            );
        },
        RAW,
      );
    }
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) {
          lathe(
            t,
            [
              p(0.1, 0),
              p(0.1, 0.12),
              p(0.06, 0.2),
              p(0.055, h * 0.72),
              p(0.09, h * 0.75),
              p(0.09, h * 0.79),
              p(0.06, h * 0.82),
              p(0.06, h),
            ],
            8,
            s * (k - 0.02),
            -0.12,
          );
        }
        // The arch, and its curls.
        const n = 14;
        for (let i = 0; i < n; i++) {
          const q = (j: number): [number, number] => {
            const a = Math.PI * (1 - j / n);
            return [cos(a) * (k - 0.06), h * 0.72 + sin(a) * h * 0.2];
          };
          const [a, b] = [q(i), q(i + 1)];
          facing2(t, [v(a[0], a[1], -0.1), v(b[0], b[1], -0.1), v(b[0], h, -0.1), v(a[0], h, -0.1)]);
        }
        pipe(
          t,
          Array.from({ length: n + 1 }, (_, j) =>
            v(
              cos(Math.PI * (1 - j / n)) * (k - 0.06),
              h * 0.72 + sin(Math.PI * (1 - j / n)) * h * 0.2,
              -0.11,
            ),
          ),
          0.035,
          6,
        );
      },
      { gloss: 0.5, crease: 35 },
    );
    m.part(
      'verdigris',
      (t) => {
        bx(t, 0, h - 0.14, -0.12, o.w, 0.14, 0.1, 0.015);
        for (let i = 0; i < 3; i++) board(t, heart(0.13, -k + ((i + 0.5) * o.w) / 3, h - 0.25), -0.13, 0.02);
      },
      satin,
    );
    if (o.rail) {
      const n = Math.round(o.w / 0.27);
      for (const q of [0, 1])
        m.part(
          q ? 'snow' : 'tomato',
          (t) => {
            for (let i = q; i < n; i += 2) bx(t, -k + ((i + 0.5) * o.w) / n, 0.08, -0.1, 0.1, 0.72, 0.04, 0);
          },
          satin,
        );
      m.part(
        'snow',
        (t) => {
          soft(t, -k, k, 0.8, 0.88, -0.17, -0.04, 0.02);
          bx(t, 0, 0.06, -0.1, o.w, 0.05, 0.06, 0.008);
        },
        satin,
      );
    }
  },
});

/** The duck off the pond: the enormous one. She heard there was music. She heard there was bread. */
export const duck = piece({
  id: 'in_park_small_duck',
  name: 'Enormous duck, looking in',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { s: size('How big', 1, 0.6, 1.3, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'enormous duck',
        kind: 'once',
        secs: 2.6,
        sound: 'quack',
        says: [
          'QUACK!',
          'QUACK? “She says, is there bread?”',
          '“QUACK.” Everybody has to start again from the beginning.',
          'She’s only little, on the inside.',
          'QUACK! “It’s her solo.”',
        ],
      },
      () =>
        m.at({ at: [0, 0, -0.52], scale: o.s }, () =>
          m.move({ k: 'bob', way: [0, 0.12, -0.24], every: 1.3 }, () => {
            m.part(
              'sunflower',
              (t) => {
                // As much neck as comes through.
                pipe(t, [v(0, 0.55, -0.24), v(0, 0.95, -0.34), v(0, 1.5, -0.42)], [0.74, 0.66, 0.6], 20);
                ball(t, 0, 1.72, -0.5, 0.82, 1, 24, 15);
                for (const [x, y, z, a] of [
                  [0, 2.55, -0.42, 0],
                  [0.13, 2.5, -0.3, 0.6],
                  [-0.12, 2.5, -0.32, -0.5],
                ] as const)
                  pipe(
                    t,
                    [v(x * 0.4, 2.36, -0.42), v(x, y, z), v(x + sin(a) * 0.2, y + 0.16, z + 0.1)],
                    [0.12, 0.1, 0.01],
                    7,
                  );
              },
              { gloss: 0.6 },
            );
            m.part(
              'marigold',
              (t) => {
                egg(t, 0, 1.62, -1.3, 0.42, 0.13, 0.4, 18, 8);
                egg(t, 0, 1.48, -1.22, 0.34, 0.09, 0.34, 16, 6);
              },
              { gloss: 0.7 },
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) {
                  egg(t, s * 0.36, 1.98, -1.14, 0.125, 0.15, 0.08, 14, 8);
                  ball(t, s * 0.12, 1.7, -1.58, 0.025, 1, 6, 4);
                }
                pipe(t, bend([-0.41, 1.57, -1.3], [0, 1.52, -2.1], [0.41, 1.57, -1.3], 9), 0.014, 4);
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) {
                  ball(t, s * 0.36 + 0.045, 2.04, -1.2, 0.045, 1, 8, 5);
                  ball(t, s * 0.36 - 0.04, 1.93, -1.2, 0.02, 1, 6, 4);
                }
              },
              lit,
            );
            m.part(
              'coral',
              (t) => {
                for (const s of [-1, 1]) egg(t, s * 0.56, 1.64, -1.02, 0.12, 0.08, 0.06, 10, 5);
              },
              matt,
            );
            // There is one on her head. He came with her.
            m.at({ at: [0.18, 2.5, -0.62], deg: 20, scale: 1 }, () => duckling(m, 'butter'));
          }),
        ),
    );
    m.solidRound(0, -0.52 - 0.5 * o.s, 0.85 * o.s, 2.4);
  },
});

/** A duckling, sitting. */
function duckling(m: RoomMaker, c = 'sunflower'): void {
  m.part(
    c,
    (t) => {
      egg(t, 0, 0.07, 0.02, 0.09, 0.075, 0.11, 10, 6);
      ball(t, 0, 0.18, -0.05, 0.072, 1, 10, 6);
      pipe(t, [v(0, 0.09, 0.1), v(0, 0.15, 0.16)], [0.04, 0.005], 5);
      pipe(t, [v(0, 0.24, -0.04), v(0.01, 0.285, -0.02)], [0.015, 0.002], 4);
    },
    matt,
  );
  m.part('marigold', (t) => egg(t, 0, 0.17, -0.13, 0.035, 0.014, 0.035, 8, 4), satin);
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.033, 0.2, -0.107, 0.012, 1, 6, 4);
    },
    shiny,
  );
}

/** A tuba on a chair. Tap it: it does its own note, and up comes whoever lives in it. */
export const tuba = piece({
  id: 'in_park_small_tuba',
  name: 'Tuba with a duckling in it',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {
    note: { kind: 'count', name: 'Note', min: 0, max: 24, def: 12 },
    s: size('Size', 1, 0.6, 1.3, 0.05),
    skin: skin('verdigris'),
  },
  build(o, m) {
    // A folding chair.
    m.part(
      'larch',
      (t) => {
        soft(t, -0.21, 0.21, 0.42, 0.46, -0.2, 0.2, 0.015);
        soft(t, -0.21, 0.21, 0.74, 0.9, 0.2, 0.235, 0.012);
      },
      satin,
    );
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * 0.19, 0, -0.24), v(s * 0.19, 0.92, 0.22), 0.017, 5);
          rod(t, v(s * 0.165, 0, 0.24), v(s * 0.165, 0.43, -0.18), 0.017, 5);
        }
      },
      satin,
    );
    const g = o.s;
    m.at({ at: [0, 0.46, -0.03], scale: g }, () => {
      m.part(
        'gold',
        (t) => {
          // Round the bottom, up the side, and out at the top.
          pipe(
            t,
            bend([-0.17, 0.62, 0], [-0.2, -0.16, 0], [0.04, 0.09, 0], 7),
            [0.03, 0.034, 0.04, 0.046, 0.052, 0.058, 0.062, 0.066],
            8,
          );
          pipe(
            t,
            bend([0.04, 0.09, 0], [0.24, 0.06, 0], [0.13, 0.5, 0], 6),
            [0.066, 0.072, 0.078, 0.085, 0.09, 0.094, 0.098],
            10,
          );
          lathe(
            t,
            [
              p(0.098, 0.48),
              p(0.12, 0.62),
              p(0.17, 0.75),
              p(0.31, 0.88),
              p(0.33, 0.885),
              p(0.3, 0.86),
              p(0.15, 0.72),
              p(0.08, 0.6),
            ],
            22,
            0.13,
            0,
          );
          pipe(
            t,
            bend([-0.17, 0.62, 0], [-0.16, 0.8, -0.03], [-0.03, 0.72, -0.2], 5),
            [0.028, 0.024, 0.02, 0.018, 0.018, 0.026],
            7,
          );
          for (let i = 0; i < 3; i++) {
            rod(t, v(-0.08 + i * 0.075, 0.24, -0.07), v(-0.08 + i * 0.075, 0.44, -0.07), 0.026, 7);
          }
          pipe(t, [v(-0.12, 0.26, -0.07), v(0.12, 0.26, -0.07)], 0.02, 5);
        },
        shiny,
      );
      m.part('ink', (t) => ring(t, 0.13, 0.7, 0, 0, 0.14, 14), flat);
      m.toy(
        {
          name: 'tuba',
          kind: 'once',
          secs: 1.4,
          sound: 'horn',
          note: o.note - 12,
          says: [
            'Oom.',
            'Pah.',
            'Oom-pah! “Peep!”',
            'It sounds better with him in it.',
            '“Budge up,” says the tuba.',
          ],
        },
        () => {
          m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.7 }, () =>
            m.at({ at: [0.13, 0.76, 0], deg: 8 - o.note * 2, scale: 1.25 }, () => duckling(m)),
          );
          m.move({ k: 'bob', way: [0, -0.05, 0], every: 0.35 }, () =>
            m.part(
              'snow',
              (t) => {
                for (let i = 0; i < 3; i++) drum(t, -0.08 + i * 0.075, -0.07, 0.46, 0.485, 0.022, 7, 0.004);
              },
              satin,
            ),
          );
          for (let i = 0; i < 2; i++)
            appears(m, [0.13, 1.3, -0.1], () =>
              m.part(
                i ? 'tomato' : 'verdigris',
                (t) => {
                  const [x, y] = [0.0 + i * 0.3, 1.32 + i * 0.13];
                  egg(t, x, y, -0.05, 0.05, 0.038, 0.03, 8, 5);
                  rod(t, v(x + 0.043, y, -0.05), v(x + 0.043, y + 0.2, -0.05), 0.01, 4);
                  facing2(t, [
                    v(x + 0.043, y + 0.2, -0.05),
                    v(x + 0.12, y + 0.14, -0.05),
                    v(x + 0.043, y + 0.12, -0.05),
                  ]);
                },
                lit,
              ),
            );
        },
      );
    });
    m.solidRound(0, 0, 0.3, 1.2);
  },
});

/** The conductor. She is a goose, and she will wait. */
export const goose = piece({
  id: 'in_park_small_goose',
  name: 'Conductor on her box',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part('tomato', (t) => bx(t, 0, 0, 0, 0.8, 0.26, 0.72, 0.03), satin);
    m.part(
      'snow',
      (t) => {
        bx(t, 0, 0.26, 0, 0.88, 0.05, 0.8, 0.015);
        board(t, star(5, 0.09, 0.04, 0, 0.14), -0.375, 0.02);
      },
      satin,
    );
    m.toy(
      {
        name: 'conductor',
        kind: 'once',
        secs: 2.8,
        sound: 'honk',
        says: [
          'Tap tap tap. “From the top. WITHOUT the quacking.”',
          'HONK! “That was a B FLAT, Gerald.”',
          '“When I do THIS, you do THAT.”',
          '“And who brought the bread?”',
        ],
      },
      () => {
        m.at({ at: [0, 0.31, 0.05], scale: 1.55 }, () => {
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.3, every: 1.4 }, () => {
            bird(m, { c: 'snow', wing: 'mist', beak: 'marigold', neck: 0.24, legs: 0.12, tail: 0.1 });
            m.part(
              'ink',
              (t) => {
                // Tails, for a bird that has one already.
                lathe(t, [p(0.158, 0.2), p(0.155, 0.3), p(0.1, 0.4)], 12, 0, 0.02);
                for (const s of [-1, 1])
                  facing2(t, [
                    v(s * 0.02, 0.32, 0.17),
                    v(s * 0.12, 0.3, 0.13),
                    v(s * 0.1, 0.06, 0.26),
                    v(s * 0.04, 0.08, 0.28),
                  ]);
              },
              satin,
            );
            m.at({ at: [0, 0, 0], scale: 0.9 }, () => bowTie(m, 'tomato', 0.5, -0.19));
          });
          m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.12, 0.33, -0.04], by: 0.55, every: 0.5 }, () => {
            m.part(
              'snow',
              (t) =>
                pipe(
                  t,
                  [v(-0.12, 0.33, -0.02), v(-0.26, 0.42, -0.1), v(-0.32, 0.56, -0.16)],
                  [0.05, 0.045, 0.025],
                  7,
                ),
              matt,
            );
            m.part(
              'birch',
              (t) => pipe(t, [v(-0.31, 0.53, -0.15), v(-0.36, 0.8, -0.28)], [0.012, 0.005], 5),
              satin,
            );
          });
          m.part(
            'snow',
            (t) =>
              pipe(
                t,
                [v(0.12, 0.33, -0.02), v(0.27, 0.36, -0.1), v(0.33, 0.47, -0.17)],
                [0.05, 0.045, 0.02],
                7,
              ),
            matt,
          );
        });
      },
    );
    m.solid(-0.44, 0.44, -0.4, 0.4, 1.4);
  },
});

/** The stand with the music on it. It says what to play. It is all one duck. */
export const score = piece({
  id: 'in_park_small_score',
  name: 'Music stand',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 1.05, 0.6, 1.4, 0.05) },
  build(o, m) {
    m.part(
      'ink',
      (t) => {
        around(3, (c, s) => rod(t, v(0, 0.22, 0), v(c * 0.24, 0, s * 0.24), 0.014, 5), 0.5, 0.5 + TAU);
        rod(t, v(0, 0.2, 0), v(0, o.h, 0), 0.015, 5);
      },
      satin,
    );
    m.at({ at: [0, o.h, 0], lean: 28 }, () => {
      m.part(
        'ink',
        (t) => {
          soft(t, -0.3, 0.3, 0, 0.4, 0, 0.02, 0.008);
          bx(t, 0, -0.01, -0.03, 0.6, 0.03, 0.07, 0.005);
        },
        satin,
      );
      m.toy(
        {
          name: 'music',
          kind: 'once',
          secs: 1.4,
          sound: 'swish',
          says: [
            'Turn over. …It’s the same on the other side.',
            'Page one: quack. Page two: quack, but sadly.',
            'It’s in the key of bread.',
          ],
        },
        () => {
          m.part(
            'paper',
            (t) => {
              for (const s of [-1, 1])
                facing2(t, [
                  v(0, 0.02, -0.015),
                  v(s * 0.26, 0.02, -0.03),
                  v(s * 0.26, 0.38, -0.03),
                  v(0, 0.38, -0.015),
                ]);
            },
            matt,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1])
                for (const y of [0.09, 0.2, 0.31]) {
                  for (let i = 0; i < 2; i++)
                    facing(
                      t,
                      [
                        v(s * 0.13 - 0.1, y + i * 0.03, -0.034),
                        v(s * 0.13 + 0.1, y + i * 0.03, -0.034),
                        v(s * 0.13 + 0.1, y + i * 0.03 + 0.005, -0.034),
                        v(s * 0.13 - 0.1, y + i * 0.03 + 0.005, -0.034),
                      ],
                      [0, 0, -1],
                    );
                  for (let i = 0; i < 3; i++)
                    ball(
                      t,
                      s * 0.13 - 0.07 + i * 0.07,
                      y + ((i * 5 + s) % 3) * 0.012,
                      -0.036,
                      0.012,
                      1,
                      5,
                      3,
                    );
                }
            },
            flat,
          );
          m.move({ k: 'open', axis: [0, 1, 0], at: [0, 0, -0.02], by: 2.6 }, () =>
            m.part(
              'paper',
              (t) =>
                facing2(t, [
                  v(0, 0.02, -0.022),
                  v(-0.26, 0.02, -0.04),
                  v(-0.26, 0.38, -0.04),
                  v(0, 0.38, -0.022),
                ]),
              matt,
            ),
          );
        },
      );
    });
  },
});

/** The smallest of them has the triangle. He has been counting since page one. */
export const triangle = piece({
  id: 'in_park_small_triangle',
  name: 'Triangle player',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'larch',
      (t) => {
        drum(t, 0, 0, 1.02, 1.08, 0.2, 14, 0.02);
        around(
          4,
          (c, s) => rod(t, v(c * 0.1, 1.02, s * 0.1), v(c * 0.24, 0, s * 0.24), 0.02, 5),
          0.78,
          0.78 + TAU,
        );
        around(
          4,
          (c, s) => {
            const q = (a: number, b: number): V3 => [a * 0.18, 0.42, b * 0.18];
            rod(t, q(c, s), q(-s, c), 0.013, 4);
          },
          0.78,
          0.78 + TAU,
        );
      },
      satin,
    );
    m.toy(
      {
        name: 'triangle',
        kind: 'once',
        secs: 2,
        sound: 'chime',
        note: 12,
        says: [
          'Ting!',
          '“Four hundred and eight, four hundred and nine…” TING!',
          'That’s his bit done. He can go home now.',
          'He practises every night. Ting.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.5 }, () => {
          m.at({ at: [0, 1.08, 0.02], scale: 1.3 }, () => duckling(m, 'butter'));
          m.part(
            'tomato',
            (t) => pipe(t, [v(-0.07, 1.23, -0.09), v(0, 1.2, -0.13), v(0.07, 1.23, -0.09)], 0.018, 5),
            matt,
          );
        });
        m.part(
          'chrome',
          (t) => {
            rod(t, v(0.28, 1.6, -0.1), v(0.28, 1.46, -0.1), 0.006, 3);
            pipe(
              t,
              [
                v(0.35, 1.2, -0.1),
                v(0.41, 1.2, -0.1),
                v(0.28, 1.46, -0.1),
                v(0.15, 1.2, -0.1),
                v(0.32, 1.2, -0.1),
              ],
              0.018,
              6,
            );
          },
          shiny,
        );
        m.part(
          'larch',
          (t) => {
            rod(t, v(0.28, 1.6, -0.1), v(0.2, 1.62, 0.1), 0.012, 4);
            rod(t, v(0.2, 1.62, 0.1), v(0.14, 1.06, 0.12), 0.016, 5);
          },
          satin,
        );
        for (let i = 0; i < 3; i++)
          appears(m, [0.28, 1.5, -0.2], () =>
            m.part(
              'snow',
              (t) => board(t, star(4, 0.08, 0.018, 0.1 + i * 0.2, 1.52 + (i % 2) * 0.14), -0.2, 0.006),
              lit,
            ),
          );
      },
    );
  },
});

/** The big drum. It has a heart on it, and it means it. */
export const drums = piece({
  id: 'in_park_small_drum',
  name: 'Big bass drum',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.58, 0.35, 0.8, 0.02) },
  build(o, m) {
    const r = o.r;
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * r * 0.8, 0, -0.26), v(-s * r * 0.35, 0.26, -0.26), 0.026, 5);
          rod(t, v(s * r * 0.8, 0, 0.26), v(-s * r * 0.35, 0.26, 0.26), 0.026, 5);
        }
      },
      satin,
    );
    m.toy(
      {
        name: 'big drum',
        kind: 'once',
        secs: 1.2,
        sound: 'drum',
        says: [
          'BOOM. All the ducklings jump.',
          'Boom! It’s not in the music. It’s just nice.',
          'Next door says boom back.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.3 }, () => {
          const y = r + 0.14;
          const wheel = (t: Tris, q: number, z0: number, z1: number, n = 28) => {
            for (let i = 0; i < n; i++) {
              const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
              facing(
                t,
                [
                  v(cos(a) * q, y + sin(a) * q, z0),
                  v(cos(b) * q, y + sin(b) * q, z0),
                  v(cos(b) * q, y + sin(b) * q, z1),
                  v(cos(a) * q, y + sin(a) * q, z1),
                ],
                [cos((a + b) / 2), sin((a + b) / 2), 0],
              );
            }
          };
          m.part('blue', (t) => wheel(t, r * 0.96, -0.24, 0.24), satin);
          m.part(
            'tomato',
            (t) => {
              for (const s of [-1, 1]) {
                wheel(t, r * 1.02, s * 0.24 - 0.04, s * 0.24 + 0.04);
                ring2(t, y, r * 0.9, r * 1.02, s * 0.28);
              }
            },
            satin,
          );
          m.part(
            'snow',
            (t) => {
              board(t, round(28, r * 0.93, 0, y), -0.265, 0.02);
              for (let i = 0; i < 9; i++) {
                const [a, b, c] = [(i / 9) * TAU, ((i + 0.5) / 9) * TAU, ((i + 1) / 9) * TAU];
                rod(t, v(cos(a) * r, y + sin(a) * r, -0.2), v(cos(b) * r, y + sin(b) * r, 0.2), 0.01, 3);
                rod(t, v(cos(b) * r, y + sin(b) * r, 0.2), v(cos(c) * r, y + sin(c) * r, -0.2), 0.01, 3);
              }
            },
            satin,
          );
          m.part('coral', (t) => board(t, heart(r * 0.85, 0, y), -0.28, 0.02), satin);
        }),
    );
    // A beater, held by somebody just out of sight behind it: his hat and his feet.
    m.part('sunflower', (t) => ball(t, 0.1, r * 2 + 0.24, 0.42, 0.13, 1, 11, 7), matt);
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) ball(t, 0.1 + s * 0.055, r * 2 + 0.28, 0.315, 0.018, 1, 6, 4);
      },
      shiny,
    );
    m.part(
      'marigold',
      (t) => {
        for (const s of [-1, 1]) egg(t, 0.05 + s * 0.14, 0.03, 0.4, 0.075, 0.03, 0.12, 8, 4);
      },
      satin,
    );
    m.part(
      'tomato',
      (t) => {
        drum(t, 0.1, 0.42, r * 2 + 0.34, r * 2 + 0.44, 0.11, 13, 0.01, 0.13);
        egg(t, 0.1, r * 2 + 0.35, 0.3, 0.1, 0.014, 0.07, 8, 3);
      },
      satin,
    );
    m.solid(-r, r, -0.3, 0.55, r * 2);
  },
});
function ring2(t: Tris, y: number, r0: number, r1: number, z: number): void {
  const n = 28;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
    facing(
      t,
      [
        v(cos(a) * r0, y + sin(a) * r0, z),
        v(cos(b) * r0, y + sin(b) * r0, z),
        v(cos(b) * r1, y + sin(b) * r1, z),
        v(cos(a) * r1, y + sin(a) * r1, z),
      ],
      [0, 0, z],
    );
  }
}

/** What they are paid. */
export const bread = piece({
  id: 'in_park_small_bread',
  name: 'Barrow of bread',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part(
      'verdigris',
      (t) => {
        facing2(t, [v(-0.3, 0.3, -0.34), v(0.3, 0.3, -0.34), v(0.42, 0.66, -0.56), v(-0.42, 0.66, -0.56)]);
        facing2(t, [v(-0.3, 0.3, 0.34), v(0.3, 0.3, 0.34), v(0.42, 0.66, 0.42), v(-0.42, 0.66, 0.42)]);
        for (const s of [-1, 1])
          facing2(t, [
            v(s * 0.3, 0.3, -0.34),
            v(s * 0.3, 0.3, 0.34),
            v(s * 0.42, 0.66, 0.42),
            v(s * 0.42, 0.66, -0.56),
          ]);
        facing2(t, [v(-0.3, 0.3, -0.34), v(0.3, 0.3, -0.34), v(0.3, 0.3, 0.34), v(-0.3, 0.3, 0.34)]);
      },
      { gloss: 0.6, crease: 0 },
    );
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * 0.13, 0.2, -0.62), v(s * 0.36, 0.5, 0.95), 0.026, 6);
          rod(t, v(s * 0.3, 0.38, 0.4), v(s * 0.32, 0, 0.46), 0.024, 5);
        }
      },
      satin,
    );
    m.part(
      'ink',
      (t) => {
        pipe(
          t,
          Array.from({ length: 19 }, (_, i) =>
            v(0, 0.2 + cos((i / 18) * TAU) * 0.16, -0.62 + sin((i / 18) * TAU) * 0.16),
          ),
          0.045,
          7,
        );
        rod(t, v(-0.14, 0.2, -0.62), v(0.14, 0.2, -0.62), 0.02, 5);
      },
      satin,
    );
    m.toy(
      {
        name: 'bread',
        kind: 'once',
        secs: 1.6,
        sound: 'pop',
        says: [
          'That’s their wages. Don’t let her see.',
          'Two loaves a night, and a crust for the triangle.',
          'She’s seen it.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.5 }, () => {
          m.part(
            'crust',
            (t) => {
              for (const [x, y, z, a] of [
                [-0.18, 0.66, -0.25, 0.3],
                [0.16, 0.68, -0.05, -0.4],
                [-0.12, 0.7, 0.18, 1.2],
              ] as const)
                pipe(
                  t,
                  [
                    v(x - cos(a) * 0.2, y, z - sin(a) * 0.2),
                    v(x - cos(a) * 0.14, y + 0.02, z - sin(a) * 0.14),
                    v(x + cos(a) * 0.14, y + 0.02, z + sin(a) * 0.14),
                    v(x + cos(a) * 0.2, y, z + sin(a) * 0.2),
                  ],
                  [0.04, 0.11, 0.11, 0.04],
                  9,
                );
              pipe(t, [v(0.2, 0.62, 0.3), v(0.3, 1.0, -0.2), v(0.34, 1.12, -0.36)], [0.055, 0.06, 0.02], 8);
              pipe(
                t,
                [v(0.02, 0.62, 0.32), v(0.05, 1.08, -0.1), v(0.06, 1.2, -0.24)],
                [0.055, 0.06, 0.02],
                8,
              );
            },
            matt,
          );
          m.part(
            'waffle',
            (t) => {
              for (const [x, y, z] of [
                [-0.05, 0.84, -0.12],
                [0.1, 0.62, -0.36],
                [-0.28, 0.66, 0.02],
              ] as const)
                ball(t, x, y, z, 0.1, 0.8, 9, 5);
            },
            matt,
          );
        });
      },
    );
    m.solid(-0.42, 0.42, -0.6, 0.9, 0.7);
  },
});

/** The roof, from below: spokes, bunting and bulbs, meeting in the middle. */
export const garlands = piece({
  id: 'in_park_small_garland',
  name: 'Bulbs and bunting',
  shelf: 'lights',
  zero: 'wall',
  params: { w: size('Width', 3.3, 1.5, 6, 0.1) },
  build(o, m) {
    const k = o.w / 2;
    const way = sag([-k, 0, -0.18], [k, 0, -0.18], 0.4, 12);
    m.part('ink', (t) => pipe(t, way, 0.01, 3), matt);
    m.toy(
      {
        name: 'bandstand lights',
        sound: 'click',
        dusk: true,
        says: ['Ooooh.', 'One of them’s gone. It’s always that one.'],
      },
      () => {
        m.part(
          'bulb',
          (t) => {
            for (let i = 1; i < 12; i++) ball(t, way[i]![0], way[i]![1] - 0.05, -0.18, 0.055, 1.15, 6, 4);
          },
          lit,
        );
        m.lamp([0, -0.45, -0.8], 'bulb', 1.8, 5);
      },
    );
    for (const [j, c] of (['tomato', 'snow', 'sunflower', 'verdigris'] as const).entries())
      m.part(
        c,
        (t) => {
          for (let i = j; i < 12; i += 4) {
            const [a, b] = [way[i]!, way[i + 1]!];
            facing2(t, [
              v(a[0] + 0.03, a[1], -0.16),
              v(b[0] - 0.03, b[1], -0.16),
              v((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.26, -0.16),
            ]);
          }
        },
        matt,
      );
  },
});

/** The boards of the stand, in a star, as they were laid by somebody who had the time. */
export const boards = piece({
  id: 'in_park_small_boards',
  name: 'Star in the floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 3.4, 1, 6, 0.1), skin: skin('sunflower'), two: skin('flamingo') },
  build(o, m) {
    // Petals, as on the flower beds outside.
    for (const q of [0, 1])
      m.part(
        q ? o.two : o.skin,
        (t) => {
          for (let i = q; i < 16; i += 2) {
            const a = (i / 16) * TAU;
            const at = (r: number, b: number, y = 0.008 + q * 0.001): V3 => [
              cos(a + b) * r,
              y,
              sin(a + b) * r,
            ];
            facing(
              t,
              [
                at(o.r * 0.24, 0),
                at(o.r * 0.6, 0.17),
                at(o.r * 0.86, 0.17),
                at(o.r * 0.97, 0.09),
                at(o.r, 0),
                at(o.r * 0.97, -0.09),
                at(o.r * 0.86, -0.17),
                at(o.r * 0.6, -0.17),
              ],
              [0, 1, 0],
            );
          }
        },
        RAW,
      );
    m.part('verdigris', (t) => ring(t, 0, 0.012, 0, 0, o.r * 0.3, 24), RAW);
    m.part('snow', (t) => ring(t, 0, 0.014, 0, o.r * 0.24, o.r * 0.27, 24), RAW);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'park_small',
  name: 'Bandstand',
  w: 10.4,
  d: 9.4,
  h: 3.4,
  shape: 'eight',
  floor: 'boards',
  paper: 'plain',
  paint: {
    floor: 'larch',
    floor2: 'honey',
    wall: 'meadow',
    wall2: 'verdigris',
    trim: 'verdigris',
    one: 'verdigris',
    two: 'tomato',
    three: 'sunflower',
    metal: 'gold',
    wood: 'larch',
  },
  dim: 0.24,
  says: [
    'Is that duck supposed to be there?',
    'I like the big number. The one that goes quack.',
    'They’re very good. They’re very small.',
    'Has anybody got any bread? Don’t say it out loud!',
    'Shh! He’s going to do the triangle.',
    'It’s standing room only. She’s standing in the pond.',
  ],
  openings: [{ kind: 'door', wall: 0, along: 0, w: 2.2, h: 2.6, top: 'arch', c: 'verdigris' }],
  pieces: [
    { p: 'in_park_small_boards', at: [0, 0, 0], o: { r: 3.5 } },
    ...(
      [
        [1, 2],
        [2, 1],
        [3, 3],
        [5, 1],
        [6, 2],
        [7, 3],
      ] as const
    ).map(([wall, trees]) => ({
      p: 'in_park_small_side',
      wall: [wall, 0, 0] as [number, number, number],
      o: { w: wall % 2 ? 3.7 : 3.4, h: 3.35, trees },
    })),
    { p: 'in_park_small_side', wall: [4, 0, 0], o: { w: 3.7, h: 3.35, trees: 0, rail: false } },
    { p: 'in_park_small_duck', wall: [4, 0], o: { s: 1.15 } },
    { p: 'in_park_small_tuba', at: [2.6, 0, 0.35], deg: -48, o: { note: 0, s: 1.25, skin: 'verdigris' } },
    { p: 'in_park_small_tuba', at: [1.95, 0, 1.5], deg: -30, o: { note: 4, s: 1.12, skin: 'tomato' } },
    { p: 'in_park_small_tuba', at: [-1.95, 0, 1.5], deg: 30, o: { note: 9, s: 1, skin: 'tomato' } },
    { p: 'in_park_small_tuba', at: [-2.65, 0, 0.35], deg: 48, o: { note: 14, s: 0.88, skin: 'verdigris' } },
    { p: 'in_park_small_drum', at: [3.3, 0, 2.1], deg: -38, o: { r: 0.6 } },
    { p: 'in_park_small_triangle', at: [-3.2, 0, 1.75], deg: 35 },
    { p: 'in_park_small_goose', at: [0, 0, -1.0], deg: 180 },
    { p: 'in_park_small_score', at: [0, 0, -0.1], deg: 180, o: { h: 0.95 } },
    { p: 'in_park_small_bread', at: [-3.0, 0, -1.7], deg: 40 },
    { p: 'in_bench', at: [2.9, 0, -2.0], deg: 150, o: { w: 1.6 } },
    { p: 'in_park_small_garland', wall: [3, 0, 2.95], o: { w: 3.5 } },
    { p: 'in_park_small_garland', wall: [5, 0, 2.95], o: { w: 3.5 } },
    { p: 'in_park_small_garland', wall: [6, 0, 2.95], o: { w: 3.3 } },
    { p: 'in_doormat', at: [0, 0, -4.1], o: { w: 1.6, skin: 'verdigris' } },
  ],
};
export default room;
