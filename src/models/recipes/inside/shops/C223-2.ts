import { piece, size, skin, yes } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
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
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { TAU, around, bx, egg, facing2, flat, folk, lit, matt, plate, rod, satin, shiny } from './_tall';

/** The knight's stable. He is brushed every morning. He is made of wood, and he likes it. */

/** A round foot, and the rings every chess piece stands on. */
function foot(m: RoomMaker, c: string, r: number): void {
  m.part(
    c,
    (t) =>
      lathe(
        t,
        [
          p(0, 0),
          p(r, 0),
          p(r * 1.02, r * 0.12),
          p(r * 0.95, r * 0.24),
          p(r * 0.78, r * 0.32),
          p(r * 0.8, r * 0.4),
          p(r * 0.62, r * 0.52),
          p(r * 0.5, r * 0.72),
        ],
        26,
      ),
    shiny,
  );
  m.part(
    'gold',
    (t) => lathe(t, [p(r * 0.97, r * 0.22), p(r * 1.0, r * 0.26), p(r * 0.92, r * 0.3)], 26),
    shiny,
  );
}

/** The knight, three metres of him, with a saddle he will not explain. */
export const knight = piece({
  id: 'in_c223_2_knight',
  name: 'White knight',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('Size', 1, 0.4, 1.3, 0.05), skin: skin('cream') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.toy(
        {
          name: 'white knight',
          kind: 'once',
          secs: 1.5,
          sound: 'thump',
          says: [
            'Two along and one across. He can’t help it.',
            'He jumped the filing cabinet once. Beautiful.',
            'He goes round corners. It’s all he does.',
            'Good lad. Mind your feet.',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.5, 0], every: 0.75 }, () => {
            foot(m, o.skin, 0.98);
            // His chest and neck, and the long arch of the back of it.
            m.part(
              o.skin,
              (t) => {
                pipe(
                  t,
                  [v(0, 0.5, 0.08), v(0, 0.95, 0.1), v(0, 1.45, 0.16), v(0, 1.95, 0.14), v(0, 2.32, -0.04)],
                  [0.55, 0.54, 0.47, 0.41, 0.3],
                  16,
                );
                egg(t, 0, 1.0, -0.18, 0.43, 0.5, 0.4, 14, 8);
                // His head: brow, cheek, nose.
                egg(t, 0, 2.28, -0.16, 0.285, 0.31, 0.34, 14, 9);
                egg(t, 0, 2.05, -0.36, 0.235, 0.27, 0.32, 13, 8);
                pipe(t, [v(0, 2.24, -0.34), v(0, 2.03, -0.68), v(0, 1.9, -0.9)], [0.235, 0.185, 0.17], 12);
                egg(t, 0, 1.87, -0.93, 0.175, 0.15, 0.13, 11, 7);
                for (const s of [-1, 1])
                  pipe(
                    t,
                    [v(s * 0.13, 2.48, -0.03), v(s * 0.17, 2.7, -0.04), v(s * 0.15, 2.88, -0.09)],
                    [0.09, 0.085, 0.012],
                    8,
                  );
              },
              { gloss: 0.9 },
            );
            m.part(
              'blush',
              (t) => {
                for (const s of [-1, 1])
                  pipe(
                    t,
                    [v(s * 0.145, 2.55, -0.095), v(s * 0.165, 2.68, -0.11), v(s * 0.15, 2.79, -0.11)],
                    [0.04, 0.045, 0.01],
                    6,
                  );
              },
              matt,
            );
            // The mane, cut like the crest of a helmet.
            m.part(
              'tomato',
              (t) => {
                const line: P2[] = [];
                const way: P2[] = [
                  [-0.22, 2.62],
                  [0.06, 2.66],
                  [0.34, 2.5],
                  [0.55, 2.2],
                  [0.66, 1.85],
                  [0.68, 1.5],
                  [0.64, 1.2],
                ];
                way.forEach(([z, y], i) => {
                  line.push([z, y]);
                  if (i < way.length - 1) {
                    const n = way[i + 1]!;
                    line.push([(z + n[0]) / 2 - (i < 2 ? 0 : 0.09), (y + n[1]) / 2 - (i < 2 ? 0.09 : 0)]);
                  }
                });
                line.push([0.3, 1.3], [0.32, 1.8], [0.2, 2.2], [-0.05, 2.4]);
                turned(t, (q) => board(q, line, -0.075, 0.15, 0.03));
              },
              satin,
            );
            // Eyes that have seen the whole board.
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) {
                  egg(t, s * 0.235, 2.32, -0.33, 0.035, 0.065, 0.055, 9, 6);
                  egg(t, s * 0.075, 1.92, -1.045, 0.028, 0.022, 0.016, 7, 4);
                }
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.266, 2.35, -0.35, 0.014, 1, 5, 3);
              },
              shiny,
            );
            // Bridle, reins, and the rosette he won for standing still.
            m.part(
              'tomato',
              (t) => {
                hoopAbout(t, [0, 1.98, -0.76], 0.2, 0.19, 0.55);
                hoopAbout(t, [0, 2.26, -0.2], 0.3, 0.33, 0.5);
                for (const s of [-1, 1]) {
                  rod(t, v(s * 0.2, 1.97, -0.74), v(s * 0.28, 2.18, -0.3), 0.022, 5);
                  pipe(
                    t,
                    bend([s * 0.2, 1.95, -0.76], [s * 0.5, 1.45, -0.6], [s * 0.45, 1.5, 0.1], 6),
                    0.02,
                    5,
                  );
                }
              },
              satin,
            );
            m.part(
              'gold',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.21, 1.97, -0.74, 0.04, 0.8, 8, 5);
              },
              shiny,
            );
            rosette(m, [0.0, 1.32, -0.6], 1.5, -8);
            // The saddle.
            m.part(
              'tomato',
              (t) => {
                const n = 12;
                for (let i = 0; i < n; i++) {
                  const q = (j: number, k: number): V3 => {
                    const a = -0.5 + (j / n) * (Math.PI + 1);
                    return [
                      cos(a) * (0.57 + k * 0.01),
                      0.72 + k * 0.42 + sin(a) * 0.02,
                      0.1 + sin(a) * (0.57 - k * 0.0),
                    ];
                  };
                  facing2(t, [q(i, 0), q(i + 1, 0), q(i + 1, 1), q(i, 1)]);
                }
              },
              satin,
            );
            m.part(
              'gold',
              (t) => {
                for (const y of [0.72, 1.14])
                  pipe(
                    t,
                    Array.from({ length: 13 }, (_, i) =>
                      v(cos(-0.5 + (i / 12) * 4.14) * 0.585, y, 0.1 + sin(-0.5 + (i / 12) * 4.14) * 0.585),
                    ),
                    0.022,
                    5,
                  );
              },
              shiny,
            );
          }),
      );
    });
    m.solidRound(0, 0, 0.98 * o.s, 2);
  },
});
/** Something `make` makes in [z, y], put along the middle of a horse. */
function turned(t: Tris, make: (q: Tris) => void): void {
  const q: Tris = [];
  make(q);
  for (let i = 0; i < q.length; i += 3) t.push(-q[i + 2]!, q[i + 1]!, q[i]!);
}
/** A strap round a nose. */
function hoopAbout(t: Tris, at: V3, rx: number, ry: number, lean: number): void {
  pipe(
    t,
    Array.from({ length: 15 }, (_, i) => {
      const a = (i / 14) * TAU;
      const y = sin(a) * ry;
      return v(at[0] + cos(a) * rx, at[1] + y * cos(lean), at[2] - y * sin(lean));
    }),
    0.024,
    5,
  );
}
/** A rosette: gold in the middle, and two tails. */
function rosette(m: RoomMaker, at: V3, s: number, tip = 0): void {
  m.at({ at, scale: s, tip }, () => {
    m.part(
      'lagoon',
      (t) => {
        board(
          t,
          Array.from({ length: 24 }, (_, i) =>
            p(cos((i / 24) * TAU) * (i % 2 ? 0.13 : 0.108), sin((i / 24) * TAU) * (i % 2 ? 0.13 : 0.108)),
          ),
          -0.03,
          0.03,
          0.006,
        );
        for (const k of [-1, 1])
          board(
            t,
            [
              p(k * 0.015, -0.07),
              p(k * 0.085, -0.07),
              p(k * 0.12, -0.34),
              p(k * 0.075, -0.29),
              p(k * 0.035, -0.34),
            ],
            -0.014,
            0.012,
          );
      },
      satin,
    );
    m.part('gold', (t) => plate(t, 0, 0, -0.028, 0.068, 0.02, 14), shiny);
  });
}

/** The groom, his ladder, and a polishing cloth you could camp in. */
export const groom = piece({
  id: 'in_c223_2_groom',
  name: 'Groom on a ladder',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('How high', 1.55, 0.8, 2.4, 0.05), skin: skin('sunflower') },
  build(o, m) {
    const h = o.h;
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * 0.34, 0, -0.5), v(s * 0.26, h, 0), 0.035, 6);
          rod(t, v(s * 0.34, 0, 0.55), v(s * 0.26, h, 0.1), 0.03, 6);
        }
        for (let i = 1; i < 5; i++)
          bx(t, 0, (h * i) / 5, -0.5 + (0.5 * i) / 5, 0.62 - i * 0.03, 0.045, 0.15, 0.012);
        bx(t, 0, h, 0.03, 0.66, 0.06, 0.42, 0.015);
      },
      satin,
    );
    m.toy(
      {
        name: 'groom',
        sound: 'squeak',
        says: [
          'Squeak squeak squeak. Look at that. You can see your lunch in him.',
          'He likes it behind the ears.',
          'Beeswax. Don’t ask the bees.',
        ],
      },
      () => {
        m.at({ at: [0, h + 0.06, 0.03], scale: 1.1 }, () =>
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.12, every: 0.7 }, () =>
            folk(m, {
              c: 'steel',
              belly: 'mist',
              ear: 'small',
              muzzle: 'snow',
              arms: 'up',
              body: () =>
                m.part('navy', (t) => lathe(t, [p(0.222, 0.08), p(0.225, 0.2), p(0.208, 0.33)], 12), matt),
              head: () => {
                m.part('snow', (t) => egg(t, 0, 0.09, -0.12, 0.045, 0.11, 0.1, 8, 6), matt);
                m.part(
                  'ink',
                  (t) => {
                    for (const s of [-1, 1]) egg(t, s * 0.09, 0.08, -0.135, 0.042, 0.1, 0.06, 8, 6);
                  },
                  matt,
                );
                m.part(
                  'snow',
                  (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.085, 0.05, -0.192, 0.017, 1, 6, 4);
                  },
                  shiny,
                );
                m.part(
                  'brick',
                  (t) => {
                    egg(t, 0, 0.18, -0.02, 0.2, 0.065, 0.2, 11, 5);
                    egg(t, 0, 0.155, -0.2, 0.13, 0.018, 0.1, 9, 4);
                  },
                  matt,
                );
              },
            }),
          ),
        );
        // The cloth, over both his paws and most of the ladder.
        m.move({ k: 'bob', way: [0.34, 0.16, 0], every: 0.7 }, () => {
          const [n, k] = [8, 5];
          const at = (i: number, j: number): V3 => {
            const x = -0.62 + (i / n) * 1.24;
            const y = h + 0.95 - (j / k) * 1.25 - 0.09 * Math.abs(sin(i * 0.8));
            return [x * (1 + j * 0.02), y, -0.36 - 0.07 * sin(i * 1.7 + j) - 0.1 * sin((j / k) * 3)];
          };
          m.part(
            o.skin,
            (t) => {
              for (let i = 0; i < n; i++)
                for (let j = 0; j < k; j++)
                  facing2(t, [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]);
            },
            { gloss: 0, crease: 60 },
          );
          m.part(
            'snow',
            (t) => {
              for (let i = 1; i < n; i += 2)
                for (let j = 1; j < k; j += 2) {
                  const [x, y, z] = at(i, j);
                  board(
                    t,
                    Array.from({ length: 8 }, (_, q) =>
                      p(x + cos((q / 8) * TAU) * 0.055, y + sin((q / 8) * TAU) * 0.055),
                    ),
                    z - 0.025,
                    0.012,
                  );
                }
            },
            flat,
          );
        });
        for (const [x, y] of [
          [0.75, 0.5],
          [0.95, 0.1],
          [0.6, 0.85],
        ] as const)
          m.move({ k: 'flicker', at: [x, h + y, -0.45], by: 0.1, rate: 0.9 + x * 0.3, rise: 0.08 }, () =>
            m.part(
              'neonyellow',
              (t) =>
                board(
                  t,
                  Array.from({ length: 8 }, (_, i) =>
                    p(
                      x + cos((i / 8) * TAU) * (i % 2 ? 0.035 : 0.15),
                      h + y + sin((i / 8) * TAU) * (i % 2 ? 0.035 : 0.15),
                    ),
                  ),
                  -0.45,
                  0.01,
                ),
              lit,
            ),
          );
      },
    );
    m.solid(-0.36, 0.36, -0.52, 0.55, 1.6);
  },
});

/** A pawn looks over the door of its stall. */
export const stall = piece({
  id: 'in_c223_2_stall',
  name: 'Stall with a pawn in it',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: {
    w: size('Width', 1.45, 1.1, 2, 0.05),
    skin: skin('ivory'),
    crown: yes('Going to be a queen', false),
  },
  build(o, m) {
    const k = o.w / 2;
    m.part(
      'walnut',
      (t) => {
        for (const s of [-1, 1]) {
          bx(t, s * k, 0, -0.55, 0.09, 1.25, 1.1, 0.02);
          bx(t, s * k, 0, -1.12, 0.13, 1.45, 0.13, 0.03);
        }
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * k, 1.5, -1.12, 0.09, 1, 9, 6);
      },
      shiny,
    );
    // The door, with an X to it.
    m.part('brick', (t) => bx(t, 0, 0.1, -1.12, o.w - 0.16, 0.82, 0.05, 0.012), matt);
    m.part(
      'snow',
      (t) => {
        for (const y of [0.1, 0.84]) bx(t, 0, y, -1.155, o.w - 0.16, 0.08, 0.03, 0.006);
        for (const s of [-1, 1]) {
          bx(t, s * (k - 0.12), 0.1, -1.155, 0.08, 0.82, 0.03, 0.006);
          rod(t, v(s * (k - 0.16), 0.18, -1.155), v(-s * (k - 0.16), 0.84, -1.155), 0.03, 4);
        }
      },
      matt,
    );
    m.part(
      'honey+',
      (t) => {
        egg(t, 0.1, 0.05, -0.5, k * 0.8, 0.2, 0.42, 10, 5);
      },
      matt,
    );
    m.toy(
      {
        name: 'pawn',
        kind: 'once',
        secs: 1.7,
        sound: 'pop',
        says: o.crown
          ? ['She’s nearly at the other end. Then you’ll see.', 'Your Majesty. Not yet. Soon.']
          : [
              'One step at a time. Two if he’s excited.',
              'Munch.',
              'He only goes forwards. We had to turn the whole stable round.',
            ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.3, -0.08], every: 0.85 }, () => {
          m.at({ at: [0, 0.12, -0.58] }, () => {
            m.part(
              o.skin,
              (t) => {
                lathe(
                  t,
                  [
                    p(0, 0),
                    p(0.36, 0),
                    p(0.37, 0.09),
                    p(0.28, 0.16),
                    p(0.2, 0.32),
                    p(0.15, 0.62),
                    p(0.24, 0.72),
                    p(0.25, 0.77),
                    p(0.14, 0.81),
                  ],
                  16,
                );
                ball(t, 0, 1.02, 0, 0.26, 1, 15, 9);
              },
              shiny,
            );
            const dark = o.skin === 'coal' || o.skin === 'ink';
            m.part(
              dark ? 'snow' : 'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.09, 1.07, -0.235, 0.03, 1.3, 7, 4);
              },
              shiny,
            );
            // A nosebag.
            m.part(
              'birch',
              (t) => {
                lathe(t, [p(0, 0.72), p(0.15, 0.74), p(0.185, 0.88), p(0.17, 0.98)], 11, 0, -0.17);
                for (const s of [-1, 1])
                  pipe(
                    t,
                    [v(s * 0.15, 0.97, -0.17), v(s * 0.265, 1.05, 0), v(s * 0.1, 1.18, 0.16)],
                    0.018,
                    4,
                  );
              },
              matt,
            );
            m.part(
              'honey+',
              (t) =>
                around(9, (c, s, i) =>
                  rod(
                    t,
                    v(c * 0.09, 0.94, -0.17 + s * 0.09),
                    v(c * 0.18, 1.04 + (i % 3) * 0.03, -0.2 + s * 0.17),
                    0.013,
                    3,
                  ),
                ),
              matt,
            );
            if (o.crown)
              m.part(
                'gold',
                (t) => {
                  lathe(t, [p(0.15, 1.21), p(0.17, 1.3)], 14);
                  around(6, (c, s) => lathe(t, [p(0.045, 1.28), p(0, 1.42)], 5, c * 0.16, s * 0.16));
                },
                shiny,
              );
          });
        }),
    );
    m.solid(-k - 0.05, k + 0.05, -1.18, 0, 1.3);
  },
});

/** The sofa has been moved. Two along, one across: there are the marks. */
export const sofa = piece({
  id: 'in_c223_2_sofa',
  name: 'Sofa moved in an L',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato') },
  build(o, m) {
    // Where it was, and the way it went. (It is at the end of it.)
    const foots = (x: number, z: number, c: string) =>
      m.part(
        c,
        (t) => {
          for (const a of [-0.8, 0.8]) for (const b of [-0.32, 0.32]) board2(t, x + a, z + b, 0.09);
        },
        { ...flat, gloss: 0 },
      );
    foots(1.4, -2.5, 'tomato');
    m.part(
      'tomato',
      (t) => {
        for (let i = 0; i < 7; i++) patchy(t, 1.4, -2 + i * 0.29, 0.07, 0.16);
        for (let i = 0; i < 2; i++) patchy(t, 1.3 - i * 0.29, 0.02, 0.16, 0.07);
      },
      { ...flat, gloss: 0 },
    );
    m.toy(
      {
        name: 'sofa',
        kind: 'once',
        secs: 1.2,
        sound: 'thump',
        says: [
          'It was over there this morning.',
          'Two along, one across. He’s been practising on the furniture.',
          'Last week it was the fridge.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.3, 0], every: 0.6 }, () => {
          m.part(
            o.skin,
            (t) => {
              bx(t, 0, 0.12, 0, 1.9, 0.3, 0.82, 0.07);
              bx(t, 0, 0.3, 0.33, 1.9, 0.62, 0.24, 0.1);
              for (const s of [-1, 1]) {
                bx(t, s * 0.88, 0.12, -0.02, 0.24, 0.5, 0.86, 0.09);
                bx(t, s * 0.37, 0.36, -0.08, 0.72, 0.14, 0.62, 0.05);
              }
            },
            { gloss: 0.15 },
          );
          m.part(
            'walnut',
            (t) => {
              for (const a of [-0.8, 0.8])
                for (const b of [-0.32, 0.32]) drum(t, a, b, 0, 0.13, 0.05, 7, 0.01, 0.06);
            },
            satin,
          );
          for (const [x, c] of [
            [0.52, 'ivory'],
            [-0.5, 'coal'],
          ] as const)
            m.at({ at: [x, 0.5, 0.12], lean: 16, tip: x * 18 }, () =>
              m.part(c, (t) => bx(t, 0, 0, 0, 0.42, 0.42, 0.13, 0.06), matt),
            );
        }),
    );
    m.solid(-0.98, 0.98, -0.42, 0.44, 0.92);
    m.place([-0.4, 0, -0.1], 'rest', 'sit', 0);
    m.place([0.42, 0, -0.1], 'watch', 'sit', 0);
  },
});
const patchy = (t: Tris, x: number, z: number, w: number, d: number): void =>
  facing(
    t,
    [
      v(x - w / 2, 0.012, z - d / 2),
      v(x + w / 2, 0.012, z - d / 2),
      v(x + w / 2, 0.012, z + d / 2),
      v(x - w / 2, 0.012, z + d / 2),
    ],
    [0, 1, 0],
  );
function board2(t: Tris, x: number, z: number, r: number): void {
  for (let i = 0; i < 9; i++) {
    const [a, b] = [(i / 9) * TAU, ((i + 1) / 9) * TAU];
    facing(
      t,
      [v(x, 0.012, z), v(x + cos(a) * r, 0.012, z + sin(a) * r), v(x + cos(b) * r, 0.012, z + sin(b) * r)],
      [0, 1, 0],
    );
  }
}

/** Hay, in bales, with a mug on one. */
export const hay = piece({
  id: 'in_c223_2_hay',
  name: 'Hay bales',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { n: { kind: 'count', name: 'How many', min: 1, max: 3, def: 2 } },
  build(o, m) {
    const at: [number, number, number, number][] = [
      [0, 0, 0, 0],
      [0.12, 0.5, 0.05, 9],
      [-1.05, 0, -0.1, -14],
    ];
    for (const [x, y, z, deg] of at.slice(0, o.n))
      m.at({ at: [x, y, z], deg }, () => {
        m.part('honey+', (t) => bx(t, 0, 0, 0, 0.95, 0.5, 0.52, 0.07), { gloss: 0, crease: 0 });
        m.part(
          'biscuit',
          (t) => {
            for (let i = 0; i < 22; i++) {
              const [a, b] = [((i * 37) % 90) / 100 - 0.45, ((i * 53) % 44) / 100 + 0.03];
              rod(t, v(a, b, -0.262), v(a + 0.12, b + (((i * 7) % 5) - 2) * 0.02, -0.275), 0.008, 3);
            }
          },
          { gloss: 0, casts: false },
        );
        m.part(
          'tomato',
          (t) => {
            for (const q of [-0.24, 0.24]) bx(t, q, -0.004, 0, 0.03, 0.512, 0.532, 0.004);
          },
          matt,
        );
      });
    m.solid(-0.5, 0.5, -0.28, 0.3, o.n > 1 ? 1 : 0.5);
    if (o.n > 2) {
      m.solid(-1.5, -0.6, -0.4, 0.25, 0.5);
      m.place([-1.05, 0.04, -0.1], 'eat', 'sit', -14);
    }
  },
});

/** Horseshoes, one of them lucky and one of them enormous. */
export const shoes = piece({
  id: 'in_c223_2_shoes',
  name: 'Horseshoes and rosettes',
  shelf: 'walls',
  zero: 'wall',
  params: {},
  build(_o, m) {
    const shoe = (x: number, y: number, s: number, c: string) =>
      m.part(
        c,
        (t) => {
          const line: P2[] = [];
          for (let i = 0; i <= 12; i++)
            line.push([
              x + cos(-0.85 + (i / 12) * 4.84) * 0.3 * s,
              y + sin(-0.85 + (i / 12) * 4.84) * 0.34 * s,
            ]);
          for (let i = 12; i >= 0; i--)
            line.push([
              x + cos(-0.75 + (i / 12) * 4.64) * 0.19 * s,
              y + sin(-0.75 + (i / 12) * 4.64) * 0.22 * s,
            ]);
          for (let i = 0; i < 12; i++)
            board(t, [line[i]!, line[i + 1]!, line[24 - i]!, line[25 - i]!], -0.05 * s, 0.05 * s);
        },
        shiny,
      );
    m.toy(
      {
        name: 'horseshoe',
        kind: 'once',
        secs: 1.4,
        sound: 'ring',
        says: ['Clang! That’s lucky.', 'He’s got no legs. We still buy the shoes.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.1, 0.45, 0], by: 0.24, every: 0.5 }, () =>
          shoe(0.1, 0.05, 1.5, 'gunmetal'),
        ),
    );
    shoe(1.0, 0.18, 0.8, 'gold');
    rosette(m, [-0.95, 0.25, -0.02], 1.7);
    rosette(m, [-1.6, 0.05, -0.02], 1.3, 6);
  },
});

/** A lantern on a hook. */
export const lantern = piece({
  id: 'in_c223_2_lantern',
  name: 'Stable lantern',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 0.9, 0.3, 2.4, 0.1) },
  build(o, m) {
    const y = -o.drop - 0.2;
    m.part(
      'ink',
      (t) => {
        rod(t, v(0, 0, 0), v(0, y + 0.3, 0), 0.014, 4);
        lathe(t, [p(0.17, y - 0.17), p(0.18, y - 0.13), p(0.13, y - 0.12)], 6);
        lathe(t, [p(0.2, y + 0.13), p(0.11, y + 0.23), p(0, y + 0.3)], 6);
        around(6, (c, s) =>
          rod(t, v(c * 0.14, y - 0.14, s * 0.14), v(c * 0.16, y + 0.14, s * 0.16), 0.011, 4),
        );
      },
      satin,
    );
    m.toy(
      {
        name: 'lantern',
        sound: 'click',
        dusk: true,
        says: ['There. He doesn’t like the dark squares either.'],
      },
      () => {
        m.part(
          'amber',
          (t) => lathe(t, [p(0, y - 0.13), p(0.12, y - 0.13), p(0.14, y + 0.13), p(0, y + 0.13)], 6),
          lit,
        );
        m.lamp([0, y - 0.1, 0], 'bulb', 2.3, 5.4);
      },
    );
  },
});

/** Two clocks in one box. Yours is the one that is running. */
export const clock = piece({
  id: 'in_c223_2_clock',
  name: 'Desk with a chess clock',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('walnut') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0.68, 0, 1.7, 0.08, 0.8, 0.025);
        for (const s of [-1, 1]) {
          drum(t, s * 0.62, 0, 0, 0.1, 0.25, 14, 0.02);
          lathe(t, [p(0.2, 0.08), p(0.09, 0.22), p(0.075, 0.5), p(0.17, 0.69)], 12, s * 0.62, 0);
        }
      },
      satin,
    );
    m.at({ at: [0.1, 0.76, 0], deg: -10, scale: 1.15 }, () => {
      m.part('rust', (t) => bx(t, 0, 0, 0, 0.72, 0.36, 0.2, 0.04), shiny);
      m.toy(
        {
          name: 'chess clock',
          sound: 'clunk',
          says: ['Clunk. Your go.', 'Clunk. No, your go.', 'He’s been thinking since Friday.'],
        },
        () => {
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1]) plate(t, s * 0.17, 0.19, -0.1, 0.13, 0.02, 16);
            },
            satin,
          );
          for (const s of [-1, 1]) {
            m.move({ k: 'spin', axis: [0, 0, 1], at: [s * 0.17, 0.19, 0], rate: s > 0 ? 0.4 : 0.05 }, () =>
              m.part('ink', (t) => bx(t, s * 0.17, 0.19, -0.126, 0.018, 0.105, 0.008, 0.002), flat),
            );
            m.move({ k: 'open', way: [0, s * 0.05, 0] }, () =>
              m.part('gold', (t) => drum(t, s * 0.17, 0, 0.36, 0.42, 0.05, 10, 0.01), shiny),
            );
          }
        },
      );
    });
    // Whose go it is on the board, which is a small one.
    m.at({ at: [-0.52, 0.76, 0.02], deg: 8 }, () => {
      m.part('ivory', (t) => bx(t, 0, 0, 0, 0.4, 0.03, 0.4, 0.006), satin);
      m.part(
        'coal',
        (t) => {
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 4; j++)
              if ((i + j) % 2)
                facing(
                  t,
                  [
                    v(-0.18 + i * 0.09, 0.033, -0.18 + j * 0.09),
                    v(-0.09 + i * 0.09, 0.033, -0.18 + j * 0.09),
                    v(-0.09 + i * 0.09, 0.033, -0.09 + j * 0.09),
                    v(-0.18 + i * 0.09, 0.033, -0.09 + j * 0.09),
                  ],
                  [0, 1, 0],
                );
          lathe(t, [p(0.035, 0.03), p(0.015, 0.09), p(0.025, 0.12), p(0, 0.15)], 7, 0.05, 0.05);
        },
        satin,
      );
      m.part(
        'tomato',
        (t) => lathe(t, [p(0.035, 0.03), p(0.015, 0.09), p(0.025, 0.12), p(0, 0.15)], 7, -0.12, -0.05),
        satin,
      );
    });
    m.part(
      'coal',
      (t) => {
        drum(t, 0, 0.78, 0.36, 0.46, 0.25, 14, 0.03);
        drum(t, 0, 0.78, 0, 0.36, 0.13, 10, 0.02, 0.2);
      },
      satin,
    );
    m.solid(-0.88, 0.88, -0.42, 0.42, 1);
    m.place([0, 0, 0.78], 'desk', 'sit', 0);
    m.place([0.1, 0, -0.95], 'shop', 'stand', 180);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C223-2',
  name: 'Chess-knight tower',
  w: 11,
  d: 7.4,
  h: 4,
  floor: 'check',
  paper: 'planks',
  paint: {
    floor: 'ivory',
    floor2: 'slate',
    wall: 'ivory',
    wall2: 'walnut',
    trim: 'walnut',
    wood: 'walnut',
    one: 'tomato',
    two: 'lagoon',
    three: 'sunflower',
  },
  dim: 0.34,
  says: [
    'Walk on the white ones. I don’t know why. Everybody does.',
    'He’s fifteen hands. He’s got no feet, but he’s fifteen hands.',
    'Checking the hay. Check. Good, mate.',
    'The bishop won’t come in. He can’t get through the door straight.',
    'We’ve a castle round the back, for the bins.',
    'Your move.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 2.2, h: 2.9, c: 'brick' },
    { kind: 'window', wall: 'front', along: 3.3, w: 1.6, h: 1.6, up: 0.9 },
    { kind: 'window', wall: 'front', along: -3.3, w: 1.6, h: 1.6, up: 0.9 },
    { kind: 'window', wall: 'back', along: 3.9, w: 1.4, h: 1.2, up: 2.2, top: 'arch' },
    { kind: 'window', wall: 'right', along: 1.4, w: 1.4, h: 1.4, up: 1.5, top: 'arch' },
    { kind: 'window', wall: 'right', along: -1.4, w: 1.4, h: 1.4, up: 1.5, top: 'arch' },
  ],
  pieces: [
    { p: 'in_c223_2_knight', at: [0.3, 0, 1.7], deg: 56 },
    { p: 'in_c223_2_groom', at: [-1.75, 0, 1.45], deg: -24 },
    { p: 'in_c223_2_stall', wall: ['left', -1.55], o: { skin: 'ivory' } },
    { p: 'in_c223_2_stall', wall: ['left', 0.02], o: { skin: 'coal' } },
    { p: 'in_c223_2_stall', wall: ['left', 1.6], o: { skin: 'ivory', crown: true } },
    { p: 'in_c223_2_shoes', wall: ['back', -2.9, 2.7] },
    { p: 'in_c223_2_hay', at: [2.35, 0, 3.15], deg: 4 },
    { p: 'in_c223_2_hay', at: [-3.45, 0, 3.1], deg: -6, o: { n: 3 } },
    { p: 'in_c223_2_clock', at: [-3.6, 0, -0.35], deg: 14 },
    { p: 'in_c223_2_sofa', at: [1.9, 0, -2.3], deg: 180 },
    { p: 'in_c223_2_lantern', at: [2.6, 0, 0.9], o: { drop: 0.6 } },
    { p: 'in_c223_2_lantern', at: [-3.8, 0, -0.5], o: { drop: 0.6 } },
    { p: 'in_c223_2_lantern', at: [2.2, 0, -1.9], o: { drop: 0.7 } },
    { p: 'in_doormat', at: [0, 0, -3.2], o: { w: 1.7, skin: 'crust' } },
  ],
};
export default room;
