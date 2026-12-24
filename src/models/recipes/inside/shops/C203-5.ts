import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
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
  star,
  v,
  type P2,
  type Tris,
} from '../../../../inside/shapes';
import { appears, during, flat, lit, matt, satin, shiny, smile, TAU } from './_towers';

/** The bell-bottomed tower: it stands on two very wide trouser legs, and the filing is done in steps. */

/** One of the building's own legs, coming down through the ceiling, in a flare and a platform shoe. It taps its foot. */
export const leg = piece({
  id: 'in_c203_5_leg',
  name: 'Trouser leg',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    h: size('Height', 3.8, 2.4, 5, 0.05),
    r: size('How flared', 1.0, 0.6, 1.4, 0.05),
    skin: skin('denim'),
    shoe: skin('tomato'),
    beat: count('On the', 0, 0, 1),
  },
  build(o, m) {
    const { h, r } = o;
    m.toy(
      {
        name: 'the trouser leg',
        kind: 'once',
        secs: 4.2,
        sound: 'disco',
        says: [
          'That’s the whole building’s knee. Mind it.',
          'It’s the left one that’s the good dancer.',
          'Thirty-inch bottoms. Thirty FOOT, sorry.',
          'Don’t tickle it. Marketing’s in the pocket.',
        ],
      },
      () => {
        m.move(
          { k: 'swing', axis: [0, 0, 1], at: [0, h, 0], by: 0.045, every: 1.05, phase: o.beat * 0.5 },
          () => {
            m.part(
              o.skin,
              (t) => {
                // Folds at the hem: the wider, the wavier.
                const n = 28;
                const ring = (y: number, R: number, w: number) =>
                  Array.from({ length: n }, (_, i) => {
                    const a = (i / n) * TAU;
                    const q = R * (1 + w * cos(a * 7));
                    return v(cos(a) * q, y, sin(a) * q);
                  });
                const rows = [
                  ring(0.2, r, 0.07),
                  ring(0.55, r * 0.86, 0.05),
                  ring(1.0, r * 0.64, 0.02),
                  ring(1.6, r * 0.46, 0),
                  ring(2.4, r * 0.44, 0),
                  ring(h, r * 0.56, 0),
                ];
                for (let j = 0; j + 1 < rows.length; j++)
                  for (let i = 0; i < n; i++) {
                    const k = (i + 1) % n;
                    const [a, b] = [rows[j]!, rows[j + 1]!];
                    facing(t, [a[i]!, a[k]!, b[k]!, b[i]!], [a[i]![0], 0.2, a[i]![2]]);
                  }
                facing(t, rows[0]!, [0, -1, 0]);
              },
              { gloss: 0.05, crease: 50 },
            );
            // The seam, in orange thread, and a flower where the knee went through.
            m.part(
              'marigold',
              (t) => {
                for (let i = 0; i < 13; i++) {
                  const y = 0.42 + i * 0.25;
                  const q =
                    y < 1.0
                      ? r * (1.0 - (y - 0.2) * 0.44)
                      : y < 1.6
                        ? r * (0.66 - (y - 1.0) * 0.31)
                        : r * 0.47;
                  if (y + 0.14 < h)
                    pipe(
                      t,
                      [
                        v(r * 0.1, y, -q * 1.01),
                        v(r * 0.1, y + 0.13, -(q - (y < 1.6 ? 0.045 : -0.004)) * 1.01),
                      ],
                      0.017,
                      4,
                    );
                }
              },
              flat,
            );
            m.at({ at: [-r * 0.12, 1.85, -r * 0.45] }, () => {
              m.part(
                'snow',
                (t) => {
                  for (let i = 0; i < 6; i++)
                    board(
                      t,
                      round(9, 0.085, cos((i / 6) * TAU) * 0.12, sin((i / 6) * TAU) * 0.12),
                      -0.03,
                      0.03,
                      0.008,
                    );
                },
                satin,
              );
              m.part('sunflower', (t) => board(t, round(10, 0.075), -0.05, 0.05, 0.012), satin);
            });
          },
        );
        // Heel on the floor, toe in the air.
        m.move(
          { k: 'swing', axis: [1, 0, 0], at: [0, 0.05, 0.35], by: 0.1, every: 0.52, phase: 0.25 },
          () => {
            m.part(
              'sunflower',
              (t) => {
                soft(t, -r * 0.42, r * 0.42, 0, 0.2, -r * 1.42, -r * 0.2, 0.06);
                soft(t, -r * 0.34, r * 0.34, 0, 0.34, r * 0.05, r * 0.7, 0.05);
              },
              shiny,
            );
            m.part(
              o.shoe,
              (t) => {
                pipe(
                  t,
                  [
                    v(0, 0.36, r * 0.56),
                    v(0, 0.36, r * 0.1),
                    v(0, 0.36, -r * 0.5),
                    v(0, 0.33, -r * 0.95),
                    v(0, 0.3, -r * 1.28),
                    v(0, 0.27, -r * 1.42),
                  ],
                  [r * 0.2, r * 0.27, r * 0.29, r * 0.31, r * 0.24, r * 0.1],
                  14,
                );
              },
              shiny,
            );
            m.at({ at: [0, 0.625, -r * 0.98], lean: 80 }, () =>
              m.part('snow', (t) => board(t, star(5, r * 0.24, r * 0.1), -0.06, 0.06), shiny),
            );
          },
        );
      },
    );
    m.solid(-r * 0.5, r * 0.5, -r * 1.4, r * 0.75, 0.5);
    m.solidRound(0, 0, r * 0.9, h);
  },
});

/** Filing cabinets, who do it together: out, in, out, and turn. */
export const steps = piece({
  id: 'in_c203_5_files',
  name: 'Filing, in steps',
  shelf: 'work',
  zero: 'back',
  solid: 'own',
  params: { n: count('Cabinets', 4, 2, 7) },
  build(o, m) {
    const cs = ['tomato', 'marigold', 'sunflower', 'lagoon', 'plum', 'coral', 'teal'];
    const w = 0.6;
    const x = (o.n * (w + 0.06)) / 2;
    m.toy(
      {
        name: 'the filing',
        kind: 'once',
        secs: 4.2,
        sound: 'disco',
        note: 5,
        says: [
          'A to E, step to the left. F to K, clap.',
          'And in, and out, and under P for Please Shut The Drawer.',
          'We used to use the alphabet. This is quicker.',
          'Bottom drawer’s got the moves.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++)
          m.at({ at: [x - (i + 0.5) * (w + 0.06), 0, 0] }, () =>
            m.move({ k: 'bob', way: [0, 0.13, 0], every: 0.52, phase: i % 2 ? 0.5 : 0 }, () =>
              m.move(
                { k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.07, every: 1.04, phase: i % 2 ? 0.5 : 0 },
                () => {
                  m.part(
                    cs[i % 7]!,
                    (t) => {
                      soft(t, -w / 2, w / 2, 0.1, 1.42, -0.62, -0.04, 0.03);
                    },
                    satin,
                  );
                  // Little shoes, white.
                  m.part(
                    'snow',
                    (t) => {
                      for (const s of [-1, 1])
                        soft(t, s * 0.15 - 0.1, s * 0.15 + 0.1, 0, 0.12, -0.74, -0.36, 0.045);
                    },
                    shiny,
                  );
                  for (let k = 0; k < 3; k++)
                    m.move({ k: 'bob', way: [0, 0, -0.34], every: 1.04, phase: ((i + k) % 3) / 3 }, () => {
                      const y = 0.18 + k * 0.42;
                      m.part(
                        `${cs[i % 7]!}+`,
                        (t) => soft(t, -w / 2 + 0.05, w / 2 - 0.05, y, y + 0.36, -0.66, -0.58, 0.02),
                        satin,
                      );
                      m.part(
                        'snow',
                        (t) => {
                          box(t, -w / 2 + 0.09, w / 2 - 0.09, y + 0.05, y + 0.31, -0.58, -0.26);
                        },
                        matt,
                      );
                      m.part(
                        'gold',
                        (t) =>
                          pipe(
                            t,
                            [
                              v(-0.09, y + 0.17, -0.66),
                              v(-0.09, y + 0.17, -0.71),
                              v(0.09, y + 0.17, -0.71),
                              v(0.09, y + 0.17, -0.66),
                            ],
                            0.016,
                            5,
                          ),
                        shiny,
                      );
                    });
                  // The two eyes nobody drew on: the labels.
                  m.part(
                    'ink',
                    (t) => {
                      for (const s of [-1, 1]) ball(t, s * 0.1, 1.355, -0.62, 0.032, 1.2, 7, 4);
                    },
                    shiny,
                  );
                },
              ),
            ),
          );
      },
    );
    m.solid(-x, x, -0.72, 0, 1.45);
    m.place([0.2, 0, -1.25], 'work', 'work', 180);
  },
});

/** The head of the department. One leg's enough: it's a very good leg. */
export const flamingo = piece({
  id: 'in_c203_5_boss',
  name: 'Flamingo in flares',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('flamingo'), s: size('How big', 1.05, 0.7, 1.5, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'the head of department',
        kind: 'once',
        secs: 4.2,
        sound: 'disco',
        note: 2,
        says: [
          'Up! Down! Sign here!',
          'I don’t do meetings. I do numbers.',
          'One flare’s plenty. The other one’s at the cleaner’s.',
          'Point at the ceiling. Now point at the invoice.',
        ],
      },
      () => {
        m.at({ scale: o.s }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.05, 0], by: 0.09, every: 1.04 }, () => {
            // The leg he is on, in white, wide at the bottom.
            m.part(
              'snow',
              (t) => {
                lathe(
                  t,
                  [p(0, 0.08), p(0.3, 0.08), p(0.17, 0.42), p(0.1, 0.72), p(0.11, 0.95), p(0, 0.98)],
                  14,
                );
              },
              { gloss: 0.3 },
            );
            m.part(
              'tomato',
              (t) => {
                soft(t, -0.12, 0.12, 0, 0.11, -0.36, 0.08, 0.04);
                for (let i = 0; i < 4; i++) ball(t, 0.03, 0.2 + i * 0.17, -0.285 + i * 0.055, 0.03, 1, 6, 3);
              },
              shiny,
            );
            m.part(
              `${o.skin}-`,
              (t) =>
                pipe(
                  t,
                  [v(0.05, 0.98, 0.05), v(0.34, 0.76, -0.12), v(0.08, 0.7, -0.26)],
                  [0.035, 0.032, 0.026],
                  6,
                ),
              satin,
            );
            // Body, tail, and a neck that joins in.
            m.part(
              o.skin,
              (t) => {
                ball(t, 0, 1.18, 0.06, 0.32, 0.84, 15, 9);
                pipe(t, [v(0, 1.2, 0.3), v(0, 1.26, 0.5), v(0, 1.12, 0.66)], [0.2, 0.14, 0.03], 8);
              },
              { gloss: 0.2 },
            );
            m.part(
              'gold',
              (t) => {
                pipe(
                  t,
                  [
                    v(-0.17, 1.42, -0.14),
                    v(-0.09, 1.24, -0.26),
                    v(0, 1.18, -0.29),
                    v(0.09, 1.24, -0.26),
                    v(0.17, 1.42, -0.14),
                  ],
                  0.018,
                  5,
                );
                board(t, round(12, 0.065, 0, 1.13), -0.33, 0.03, 0.008);
              },
              shiny,
            );
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.35, 0], by: 0.12, every: 0.52 }, () => {
              m.part(
                o.skin,
                (t) => {
                  pipe(
                    t,
                    bend([0, 1.3, -0.12], [0, 1.62, -0.42], [0, 1.88, -0.08], 7),
                    [0.13, 0.09, 0.08, 0.08],
                    9,
                  );
                  ball(t, 0, 1.95, -0.1, 0.14, 1, 12, 8);
                },
                { gloss: 0.2 },
              );
              m.part('snow', (t) => pipe(t, [v(0, 1.94, -0.2), v(0, 1.92, -0.33)], [0.075, 0.06], 8), satin);
              m.part(
                'ink',
                (t) =>
                  pipe(t, [v(0, 1.92, -0.32), v(0, 1.87, -0.42), v(0, 1.79, -0.44)], [0.06, 0.045, 0.008], 8),
                shiny,
              );
              m.part(
                'sunflower',
                (t) => {
                  for (const s of [-1, 1])
                    pipe(
                      t,
                      Array.from({ length: 12 }, (_, i) =>
                        v(s * 0.1 + cos((i / 11) * TAU) * 0.075, 1.99 + sin((i / 11) * TAU) * 0.075, -0.225),
                      ),
                      0.017,
                      5,
                    );
                },
                shiny,
              );
              m.part(
                'plum',
                (t) => {
                  for (const s of [-1, 1]) board(t, round(12, 0.07, s * 0.1, 1.99), -0.225, 0.012);
                },
                shiny,
              );
              m.part(
                'cocoa',
                (t) => {
                  for (const [a, b, c, q] of [
                    [0, 2.1, -0.06, 0.13],
                    [-0.11, 2.06, 0.0, 0.11],
                    [0.11, 2.06, 0.0, 0.11],
                    [0, 2.05, 0.08, 0.13],
                    [-0.08, 2.15, 0.0, 0.1],
                    [0.08, 2.15, 0.0, 0.1],
                  ] as const)
                    ball(t, a, b, c, q, 1, 9, 5);
                },
                { gloss: 0.1 },
              );
            });
            // One wing on the hip. The other one points, and keeps pointing.
            m.part(
              `${o.skin}-`,
              (t) =>
                pipe(
                  t,
                  bend([-0.27, 1.3, 0.04], [-0.62, 1.2, 0.02], [-0.3, 1.02, -0.1], 4),
                  [0.09, 0.1, 0.08, 0.03],
                  7,
                ),
              { gloss: 0.2 },
            );
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0.26, 1.3, 0], by: 0.95, every: 1.04 }, () => {
              m.part(
                `${o.skin}-`,
                (t) =>
                  pipe(
                    t,
                    [v(0.25, 1.28, 0.02), v(0.5, 1.42, -0.02), v(0.8, 1.66, -0.06)],
                    [0.09, 0.1, 0.02],
                    7,
                  ),
                { gloss: 0.2 },
              );
            });
          }),
        );
        for (let i = 0; i < 4; i++)
          during(m, 0.2 + i * 1.04, 0.6 + i * 1.04, () =>
            m.part(
              ['neonyellow', 'neonblue', 'neongreen', 'neonpink'][i]!,
              (t) => board(t, star(4, 0.16, 0.05, 0.98 - (i % 2) * 0.25, 2.02 + (i % 2) * 0.2), -0.2, 0.03),
              lit,
            ),
          );
      },
    );
  },
});

/** The goldfish has sideburns. He had them before you did. */
export const fish = piece({
  id: 'in_c203_5_fish',
  name: 'Goldfish with sideburns',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { r: size('The bowl', 0.52, 0.3, 0.8, 0.02), skin: skin('snow', 'The stand') },
  build(o, m) {
    const r = o.r;
    m.part(
      o.skin,
      (t) => {
        lathe(t, [p(0.36, 0), p(0.3, 0.05), p(0.09, 0.16), p(0.08, 0.5), p(0.34, 0.66), p(0, 0.68)], 18);
      },
      shiny,
    );
    const y = 0.68 + r * 0.92;
    m.toy(
      {
        name: 'the goldfish',
        kind: 'once',
        secs: 3.5,
        sound: 'bubbles',
        says: [
          'Uh-huh.',
          'He grew them himself. It took him all afternoon.',
          'He forgets the words. He never forgets the moves.',
          'Thank you very much. Bloop.',
        ],
      },
      () => {
        m.move(
          { k: 'swing', axis: [0, 0, 1], at: [0, y - 0.1, 0], by: 0.24, every: 0.52 },
          () =>
            m.move({ k: 'bob', way: [0, 0.07, 0], every: 1.7 }, () =>
              m.at({ at: [0, y + 0.07, 0], scale: r * 2.1 }, () => {
                m.part(
                  'marigold',
                  (t) => {
                    ball(t, 0, 0, 0, 0.2, 1.05, 14, 9);
                    for (const s of [-1, 1]) fin(t, s);
                  },
                  shiny,
                );
                m.part(
                  'sunflower',
                  (t) => {
                    board(
                      t,
                      [p(-0.05, 0.18), p(-0.1, 0.34), p(0.02, 0.3), p(0.12, 0.35), p(0.06, 0.18)],
                      -0.015,
                      0.03,
                      0.008,
                    );
                  },
                  shiny,
                );
                // Quiff, sideburns, collar.
                m.part(
                  'cocoa',
                  (t) => {
                    pipe(
                      t,
                      bend([0.1, 0.17, -0.1], [0.05, 0.34, -0.16], [-0.12, 0.24, -0.16], 5),
                      [0.05, 0.085, 0.08, 0.04],
                      8,
                    );
                    for (const s of [-1, 1]) {
                      board(
                        t,
                        [
                          p(s * 0.13, 0.12),
                          p(s * 0.19, 0.12),
                          p(s * 0.18, -0.09),
                          p(s * 0.06, -0.12),
                          p(s * 0.09, -0.04),
                          p(s * 0.13, 0),
                        ],
                        -0.19,
                        0.08,
                        0.02,
                      );
                    }
                  },
                  { gloss: 0.6 },
                );
                m.part(
                  'snow',
                  (t) => {
                    for (const s of [-1, 1]) {
                      ball(t, s * 0.075, 0.055, -0.175, 0.052, 1.1, 9, 5);
                      board(
                        t,
                        [p(s * 0.01, -0.17), p(s * 0.18, -0.12), p(s * 0.24, -0.26), p(s * 0.08, -0.24)],
                        -0.15,
                        0.03,
                        0.008,
                      );
                    }
                  },
                  shiny,
                );
                m.part(
                  'ink',
                  (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.07, 0.05, -0.215, 0.026, 1.1, 7, 4);
                    smile(t, 0.01, -0.055, -0.205, 0.08, 0.008);
                  },
                  shiny,
                );
              }),
            ),
          false,
        );
        for (let i = 0; i < 3; i++)
          m.move(
            { k: 'ride', way: [0, r * 0.8, 0], every: 2.4, phase: i / 3 },
            () =>
              m.part(
                'snow',
                (t) => ball(t, r * 0.45 - i * 0.05, y - r * 0.4, -r * 0.3, 0.03, 1, 6, 4),
                shiny,
              ),
            false,
          );
      },
    );
    m.part(
      'ice',
      (t) =>
        lathe(
          t,
          [
            p(r * 0.5, 0.68),
            p(r * 0.86, 0.68 + r * 0.32),
            p(r, 0.68 + r * 0.85),
            p(r * 0.86, 0.68 + r * 1.4),
            p(r * 0.6, 0.68 + r * 1.68),
            p(r * 0.66, 0.68 + r * 1.74),
          ],
          22,
        ),
      { clear: true, gloss: 1 },
    );
    m.part('pool', (t) => lathe(t, [p(r * 0.92, 0.68 + r * 1.28), p(0, 0.68 + r * 1.28)], 22), {
      clear: true,
      gloss: 1,
    });
    m.part(
      'coral',
      (t) => {
        for (let i = 0; i < 9; i++)
          ball(
            t,
            cos(i * 2.4) * r * 0.36 * ((i % 3) / 3 + 0.3),
            0.72,
            sin(i * 2.4) * r * 0.36 * ((i % 3) / 3 + 0.3),
            0.045,
            0.8,
            6,
            3,
          );
      },
      satin,
    );
  },
});
/** A side fin, `s` the side. */
function fin(t: Tris, s: number): void {
  const q = [v(s * 0.19, 0.02, 0), v(s * 0.36, 0.08, 0.02), v(s * 0.34, -0.1, 0.02)];
  facing(t, q, [0, 0, -1]);
  facing(t, q, [0, 0, 1]);
}

/** A telephone with a dial. It rings so hard that it hops. */
export const phone = piece({
  id: 'in_c203_5_phone',
  name: 'Rotary telephone',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.5, 1.6, 0.05), skin: skin('tomato') },
  build(o, m) {
    const s = o.s;
    m.part(
      'snow',
      (t) => {
        drum(t, 0, 0, 0, 0.06, 0.34, 18, 0.02);
        pipe(t, [v(0, 0.05, 0), v(0, 0.42, 0)], [0.08, 0.06], 9);
        drum(t, 0, 0, 0.42, 0.49, 0.62, 24, 0.025);
      },
      shiny,
    );
    m.at({ at: [0, 0.49, 0], scale: s }, () =>
      m.toy(
        {
          name: 'the telephone',
          kind: 'once',
          secs: 3.2,
          sound: 'ring',
          says: [
            'It’s for you. It’s groovy, whatever that is.',
            'Hello? No, this is the left leg. You want the right leg.',
            'Dial nine for an outside line, and oh for “oh yeah”.',
            'By the time you’ve dialled it, they’ve moved.',
          ],
        },
        () => {
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.05, every: 0.11 }, () => {
            m.part(
              o.skin,
              (t) => {
                const q: P2[] = [
                  p(-0.36, 0),
                  p(0.36, 0),
                  p(0.32, 0.16),
                  p(0.17, 0.34),
                  p(-0.17, 0.34),
                  p(-0.32, 0.16),
                ];
                board(t, q, -0.22, 0.44, 0.06);
              },
              shiny,
            );
            m.part('snow', (t) => pipe(t, [v(0, 0.2, -0.2), v(0, 0.21, -0.27)], 0.165, 20), shiny);
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.205, 0], by: 1.1, every: 1.5 }, () =>
              m.part(
                'ink',
                (t) => {
                  for (let i = 0; i < 10; i++) {
                    const a = 0.5 + (i / 12) * TAU;
                    board(t, round(8, 0.026, cos(a) * 0.115, 0.205 + sin(a) * 0.115), -0.278, 0.01);
                  }
                  board(t, round(12, 0.05, 0, 0.205), -0.285, 0.015);
                },
                satin,
              ),
            );
          });
          m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.4 }, () =>
            m.part(
              o.skin,
              (t) => {
                pipe(
                  t,
                  bend([-0.32, 0.4, 0], [0, 0.56, 0], [0.32, 0.4, 0], 6),
                  [0.07, 0.062, 0.062, 0.062, 0.07],
                  9,
                );
                for (const k of [-1, 1])
                  lathe(t, [p(0.075, 0.42), p(0.125, 0.33), p(0.12, 0.3), p(0, 0.3)], 12, k * 0.34, 0);
              },
              shiny,
            ),
          );
          m.part(
            'ink',
            (t) =>
              pipe(
                t,
                Array.from({ length: 22 }, (_, i) =>
                  v(
                    0.42 + i * 0.012 + cos(i * 2) * 0.03,
                    0.3 - i * 0.012 + (i > 14 ? (i - 14) * 0.012 : 0),
                    sin(i * 2) * 0.035,
                  ),
                ),
                0.012,
                4,
              ),
            satin,
          );
          for (const k of [-1, 1])
            appears(m, [k * 0.5, 0.5, 0], () =>
              m.part(
                'neonyellow',
                (t) => {
                  for (const e of [-0.3, 0.1, 0.5])
                    pipe(t, [v(k * 0.5, 0.42 + e * 0.3, -0.05), v(k * 0.68, 0.46 + e * 0.6, -0.05)], 0.02, 4);
                },
                lit,
              ),
            );
        },
      ),
    );
    m.solidRound(0, 0, 0.55, 1);
    m.place([0.1, 0, -1.05], 'desk', 'work', 180);
  },
});

/** Stripes that come down the wall, turn the corner, and go off across it. */
export const stripes = piece({
  id: 'in_c203_5_stripes',
  name: 'Stripes that turn a corner',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 9, 3, 14, 0.1),
    h: size('Height', 3.8, 2, 5, 0.05),
    at: size('Where they turn', 0.3, 0, 1, 0.05),
    way: count('Which way', 0, 0, 1),
  },
  build(o, m) {
    const k = o.way ? -1 : 1;
    const x0 = (o.at - 0.5) * o.w * k;
    const w = 0.26;
    ['cocoa', 'tomato', 'marigold', 'sunflower'].forEach((c, i) =>
      m.part(
        c,
        (t) => {
          // Down from the ceiling at x0, round a quarter turn, and along to the end.
          const R0 = 0.45 + i * w;
          const cx = x0 - k * (0.45 + 4 * w);
          const cy = 1.05 + 4 * w + 0.45;
          const z = -0.014;
          const [xa, xb] = [cx + k * R0, cx + k * (R0 + w)];
          facing(t, [v(xa, cy, z), v(xb, cy, z), v(xb, o.h, z), v(xa, o.h, z)], [0, 0, -1]);
          const n = 9;
          for (let j = 0; j < n; j++) {
            const q = (e: number, r: number) => {
              const a = (e / n) * 1.5708;
              return v(cx + k * cos(a) * r, cy - sin(a) * r, z);
            };
            facing(t, [q(j, R0), q(j + 1, R0), q(j + 1, R0 + w), q(j, R0 + w)], [0, 0, -1]);
          }
          const end = (-k * o.w) / 2;
          facing(
            t,
            [v(cx, cy - R0, z), v(cx, cy - R0 - w, z), v(end, cy - R0 - w, z), v(end, cy - R0, z)],
            [0, 0, -1],
          );
        },
        { ...flat, gloss: 0.2 },
      ),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C203-5',
  name: 'Bell-bottomed tower',
  w: 11.4,
  d: 8.2,
  h: 3.8,
  dim: 0.5,
  floor: 'carpet',
  paper: 'plain',
  paint: {
    wall: 'vanilla',
    wall2: 'cocoa',
    floor: 'cocoa',
    floor2: 'cocoa',
    trim: 'walnut',
    wood: 'walnut',
    metal: 'gold',
    one: 'tomato',
    two: 'marigold',
    three: 'sunflower',
  },
  says: [
    'Memo: wider.',
    'Can you dig it? No, seriously. The post’s under there.',
    'We don’t walk to the lift. We arrive.',
    'I’ve filed it under F. For funky.',
    'Dress code: flares. Wider than that.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 3.5, w: 1.6, h: 2.5, glass: true, c: 'navy' },
    { kind: 'door', wall: 'front', along: -3.5, w: 1.6, h: 2.5, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 0, w: 2.8, h: 1.7, up: 0.8, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -1.2, w: 2.2, h: 1.2, up: 1.5, bars: 'middle', c: 'walnut' },
  ],
  pieces: [
    { p: 'in_c203_5_stripes', wall: ['back', 0], o: { w: 11.3, h: 3.75, at: 0.72 } },
    { p: 'in_dance_floor', at: [0, 0, -0.7], o: { n: 6, m: 6, t: 0.68 } },
    { p: 'in_c203_5_leg', at: [1.95, 0, 2.55], o: { h: 3.8, r: 1.0, shoe: 'tomato', beat: 0 } },
    { p: 'in_c203_5_leg', at: [-1.95, 0, 2.55], o: { h: 3.8, r: 1.0, shoe: 'tomato', beat: 1 } },
    { p: 'in_c203_5_files', wall: ['back', -4.05], o: { n: 3 } },
    { p: 'in_c203_5_files', wall: ['left', 1.9], o: { n: 4 } },
    { p: 'in_c203_5_boss', at: [0.1, 0, 0.2], o: { s: 1.05 } },
    { p: 'in_c203_5_fish', at: [-4.2, 0, 0.7], o: { r: 0.56 } },
    { p: 'in_c203_5_phone', at: [3.9, 0, -0.6], deg: 20, o: { s: 1.05, skin: 'tomato' } },
    { p: 'in_beanbag', at: [-3.5, 0, -1.5], deg: 40, o: { skin: 'tomato' } },
    { p: 'in_mirror_ball', at: [0, 0, -0.7], o: { r: 0.44, drop: 0.7 } },
    {
      p: 'in_tower_lamp',
      at: [3.9, 0, 1.0],
      o: { drop: 0.4, skin: 'marigold', kind: 'ball', light: 'flame', power: 1.6 },
    },
    {
      p: 'in_tower_lamp',
      at: [-4.0, 0, 1.5],
      o: { drop: 0.4, skin: 'marigold', kind: 'ball', light: 'flame', power: 1.6 },
    },
    { p: 'in_doormat', at: [3.5, 0, -3.7], o: { w: 1.3, skin: 'marigold' } },
    { p: 'in_doormat', at: [-3.5, 0, -3.7], o: { w: 1.3, skin: 'marigold' } },
  ],
};
export default room;
