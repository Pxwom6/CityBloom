import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  lathe,
  p,
  pipe,
  round,
  sin,
  type Tris,
  v,
} from '../../../../inside/shapes';
import {
  around,
  bx,
  chip,
  disc,
  egg,
  eyes,
  lit,
  loop,
  mat,
  matt,
  rod,
  satin,
  shiny,
  SIDES,
  smile,
  warp,
} from './_shed';

/** The egg farm: the furniture is egg boxes, the staff are hens, and one of the eggs is ticking. */

/** An egg, standing up. */
const eggy = (t: Tris, x: number, y: number, z: number, r: number, n = 13): void =>
  lathe(
    t,
    [
      p(0, y),
      p(r * 0.55, y + r * 0.1),
      p(r * 0.92, y + r * 0.5),
      p(r, y + r * 0.95),
      p(r * 0.86, y + r * 1.6),
      p(r * 0.5, y + r * 2.15),
      p(0, y + r * 2.4),
    ],
    n,
    x,
    z,
  );

/** A hen, `s` big, facing the street. */
function hen(m: RoomMaker, c: string, s: number, head?: () => void): void {
  m.at({ scale: s }, () => {
    m.part(
      c,
      (t) => {
        egg(t, 0, 0.42, 0.05, 0.31, 0.3, 0.36, 14, 8);
        pipe(t, [v(0, 0.5, -0.12), v(0, 0.78, -0.2), v(0, 0.92, -0.2)], [0.22, 0.14, 0.14], 10);
        ball(t, 0, 0.94, -0.2, 0.15, 1, 12, 7);
        for (const [x, y] of [
          [-0.09, 0.78],
          [0, 0.88],
          [0.09, 0.78],
        ] as const)
          pipe(t, [v(x * 0.5, 0.5, 0.28), v(x, y, 0.46), v(x * 1.4, y + 0.02, 0.54)], [0.12, 0.08, 0.02], 7);
      },
      { gloss: 0.2 },
    );
    m.part(
      `${c}-`,
      (t) => {
        for (const s2 of SIDES) egg(t, s2 * 0.29, 0.44, 0.06, 0.06, 0.18, 0.24, 10, 6);
      },
      { gloss: 0.2 },
    );
    m.part(
      'tomato',
      (t) => {
        for (const [y, z, r] of [
          [1.08, -0.27, 0.05],
          [1.11, -0.19, 0.06],
          [1.08, -0.11, 0.05],
        ] as const)
          ball(t, 0, y, z, r, 1.2, 7, 4);
        egg(t, 0, 0.81, -0.34, 0.045, 0.07, 0.03, 7, 4);
      },
      satin,
    );
    m.part(
      'marigold',
      (t) => {
        pipe(t, [v(0, 0.93, -0.32), v(0, 0.91, -0.45)], [0.055, 0.005], 6);
        for (const s2 of SIDES) {
          rod(t, v(s2 * 0.12, 0.16, 0.03), v(s2 * 0.12, 0.02, 0.03), 0.022, 5);
          for (const x of [-0.05, 0, 0.05])
            rod(t, v(s2 * 0.12, 0.02, 0.03), v(s2 * 0.12 + x, 0.015, -0.1), 0.016, 4);
        }
      },
      satin,
    );
    eyes(m, 0, 0.98, -0.31, 0.065, 0.034);
    head?.();
  });
}

/** An egg box to sit in: the lid's the back. */
export const box6 = piece({
  id: 'in_i012_2_box',
  name: 'Egg-box sofa',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: {
    n: count('Places', 3, 1, 5),
    skin: skin('periwinkle', 'Box'),
    eggs: count('Eggs in it', 1, 0, 5),
  },
  build(o, m) {
    const w = o.n * 0.72 + 0.12;
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0.0, 0, w, 0.3, 1.0, 0.06);
        for (let i = 0; i <= o.n; i++) {
          const x = -w / 2 + 0.06 + i * 0.72;
          for (const z of [-0.36, 0.36])
            lathe(t, [p(0.17, 0.2), p(0.1, 0.52), p(0.07, 0.58), p(0, 0.59)], 8, x, z);
        }
        // The lid, thrown back, with its bumps.
        m.at({}, () =>
          warp(
            t,
            (q) => {
              bx(q, 0, 0, 0, w + 0.06, 1.0, 0.2, 0.09);
              for (let i = 0; i < o.n; i++)
                egg(q, -w / 2 + 0.42 + i * 0.72, 0.55, -0.06, 0.28, 0.33, 0.14, 11, 6);
            },
            (x, y, z) => v(x, y + 0.28, z + 0.56 + y * 0.28),
          ),
        );
      },
      matt,
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        for (let i = 0; i < o.n; i++) disc(t, -w / 2 + 0.42 + i * 0.72, 0.305, -0.02, 0.29, 14);
      },
      matt,
    );
    for (let i = 0; i < o.n; i++) {
      const x = -w / 2 + 0.42 + i * 0.72;
      if (i < o.eggs)
        m.toy(
          {
            name: 'egg',
            kind: 'once',
            secs: 2,
            sound: 'squeak',
            says: ['Sorry, is this seat taken? Yes. By an egg.', 'He was here first.'],
          },
          () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 0.3, 0], by: 0.16, every: 0.5 }, () => {
              m.part('biscuit', (t) => eggy(t, x, 0.26, -0.02, 0.27), satin);
              m.at({ at: [x, 0, 0] }, () => {
                eyes(m, 0, 0.62, -0.27, 0.08, 0.038);
                smile(m, 0, 0.5, -0.285, 0.1, 0.012);
              });
            }),
        );
      else m.place([x, 0.36, -0.08], 'rest', 'sit', 0);
    }
    m.solid(-w / 2, w / 2, -0.5, 0.8, 0.5);
  },
});

/** The sorting desk: three hens, three stamps. LARGE, SMALL, and the other one. */
export const desk = piece({
  id: 'in_i012_2_desk',
  name: 'Sorting desk',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 4, 2.4, 6, 0.1) },
  build(o, m) {
    const w = o.w;
    m.part(
      'lagoon',
      (t) => {
        bx(t, 0, 0.0, 0, w, 0.72, 0.8, 0.05);
        bx(t, 0, 0.72, 0, w + 0.14, 0.09, 0.95, 0.04);
      },
      satin,
    );
    m.part('snow', (t) => {
      for (let i = 0; i < 3; i++) board(t, round(16, 0.23, (i - 1) * (w / 3), 0.38), -0.42, 0.03, 0.01);
    });
    m.part(
      'tomato',
      (t) => {
        board(t, round(14, 0.15, w / 3, 0.38, 1.25), -0.44, 0.03);
        board(t, round(10, 0.07, 0, 0.38, 1.25), -0.44, 0.03);
        const x = -w / 3;
        pipe(
          t,
          [
            v(x - 0.08, 0.44, -0.44),
            v(x - 0.04, 0.5, -0.44),
            v(x + 0.05, 0.49, -0.44),
            v(x + 0.07, 0.42, -0.44),
            v(x, 0.36, -0.44),
            v(x, 0.31, -0.44),
          ],
          0.022,
          5,
        );
        ball(t, x, 0.24, -0.44, 0.027, 1, 6, 3);
      },
      satin,
    );
    const says = [
      ['LARGE. Thump.', 'Large! Next! Large!'],
      ['Small. (tap)', 'Small, but she’s very encouraging about it.'],
      ['ODD. Ooh, very odd.', 'Is that one… square? ODD.', 'That’s not even an egg, that’s Colin.'],
    ];
    const coats = ['cream', 'crust', 'ginger'];
    for (let i = 0; i < 3; i++) {
      const x = (1 - i) * (w / 3);
      m.toy(
        { name: ['large', 'small', 'odd'][i]!, kind: 'once', secs: 2, sound: 'thump', says: says[i]! },
        () => {
          m.at({ at: [x + 0.15, i === 1 ? 0.22 : 0.05, 0.85], deg: i * 5 - 5 }, () =>
            hen(m, coats[i]!, i === 0 ? 1.18 : i === 1 ? 0.95 : 1.08, () => {
              if (i === 2)
                m.at({ at: [0, 0.98, -0.32] }, () =>
                  m.part(
                    'ink',
                    (t) => {
                      for (const s of SIDES) loop(t, s * 0.075, 0, -0.03, 0.055, 0.012, 12, 4);
                    },
                    shiny,
                  ),
                );
              if (i === 0)
                m.part(
                  'leaf',
                  (t) => {
                    egg(t, 0, 1.07, -0.36, 0.17, 0.018, 0.12, 10, 3);
                    lathe(t, [p(0.16, 1.05), p(0.165, 1.09), p(0.15, 1.12)], 14, 0, -0.2);
                  },
                  satin,
                );
            }),
          );
          m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.4 }, () => {
            m.part(
              'oak',
              (t) => {
                drum(t, x - 0.32, 0.1, 1.02, 1.24, 0.045, 9, 0.02);
                ball(t, x - 0.32, 1.28, 0.1, 0.07, 1, 8, 5);
              },
              satin,
            );
            m.part('tomato', (t) => bx(t, x - 0.32, 0.96, 0.1, 0.2, 0.08, 0.16, 0.02), satin);
          });
        },
      );
      if (i === 1) m.part('larch', (t) => drum(t, x + 0.15, 0.85, 0, 0.23, 0.34, 12, 0.03));
    }
    m.part(
      'biscuit',
      (t) => {
        for (const x of [0.02, 0.42]) eggy(t, w / 3 + x - 0.12, 0.81, -0.22, 0.17, 12);
        for (const x of [-0.12, 0.08, 0.27]) eggy(t, x, 0.81, -0.25, 0.085, 9);
      },
      satin,
    );
    // The odd ones: a square one, a stripy one, and one with a handle.
    m.part('snow', (t) => bx(t, -w / 3 + 0.1, 0.81, -0.22, 0.26, 0.26, 0.24, 0.05), satin);
    m.part('sunflower', (t) => eggy(t, -w / 3 - 0.32, 0.81, -0.25, 0.135, 11), satin);
    m.part('plum', (t) => {
      for (const y of [0.87, 0.97, 1.06])
        lathe(t, [p(0.118, y - 0.02), p(0.14, y), p(0.12, y + 0.02)], 12, -w / 3 - 0.32, -0.25);
    });
    m.solid(-w / 2, w / 2, -0.45, 0.45, 0.85);
    m.solid(-w / 2, w / 2, 0.55, 1.2, 1);
    m.place([0.6, 0, -0.85], 'work', 'work', 180);
    m.place([-0.9, 0, -0.85], 'work', 'work', 180);
  },
});

/** It ticks. */
export const ticking = piece({
  id: 'in_i012_2_ticking',
  name: 'Ticking egg',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.62, 0.3, 0.9, 0.02) },
  build(o, m) {
    const r = o.r;
    m.part(
      'straw',
      (t) => {
        for (let i = 0; i < 26; i++) {
          const a = i * 2.4;
          rod(
            t,
            v(cos(a) * r * 1.35, 0.08 + (i % 4) * 0.06, sin(a) * r * 1.35),
            v(cos(a + 0.9) * r * 1.3, 0.1 + ((i + 2) % 4) * 0.07, sin(a + 0.9) * r * 1.3),
            0.05,
            4,
          );
        }
        lathe(t, [p(0, 0), p(r * 1.3, 0), p(r * 1.45, 0.16), p(r * 1.1, 0.24), p(0, 0.1)], 16);
      },
      matt,
    );
    m.toy(
      {
        name: 'ticking egg',
        kind: 'once',
        secs: 4.2,
        sound: 'alarm',
        says: [
          'BRRRING! Good morning!',
          'Tick… tick… tick… he’s an early bird.',
          '“Am I late? I’ve got a hat on and everything.”',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.1, 0], by: 0.06, every: 0.28 }, () => {
          // The bottom half, with a clock in it.
          m.part(
            'snow',
            (t) => {
              lathe(
                t,
                [
                  p(0, 0.08),
                  p(r * 0.55, 0.08 + r * 0.1),
                  p(r * 0.92, 0.08 + r * 0.5),
                  p(r, 0.08 + r * 0.95),
                  p(r * 0.965, 0.08 + r * 1.28),
                  p(r * 0.9, 0.08 + r * 1.28),
                  p(0, 0.08 + r * 1.1),
                ],
                20,
              );
              around(10, (c, s) =>
                lathe(t, [p(0, r * 1.55), p(r * 0.13, r * 1.3), p(0, r * 1.25)], 4, c * r * 0.9, s * r * 0.9),
              );
            },
            satin,
          );
          m.part(
            'butter',
            (t) => board(t, round(20, r * 0.5, 0, 0.08 + r * 0.78), -r * 1.04, 0.08, 0.02),
            shiny,
          );
          m.part('tomato', (t) => loop(t, 0, 0.08 + r * 0.78, -r * 1.04, r * 0.52, 0.035, 22, 5), shiny);
          m.part('ink', (t) => {
            around(12, (c, s) =>
              chip(t, c * r * 0.4, 0.07 + r * 0.78 + s * r * 0.4, -r * 1.045, 0.025, 0.03),
            );
            rod(t, v(0, 0.08 + r * 0.78, -r * 1.06), v(-r * 0.2, 0.08 + r * 0.98, -r * 1.06), 0.016, 4);
          });
          m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0.08 + r * 0.78, 0], rate: -0.7 }, () =>
            m.part('ink', (t) =>
              rod(t, v(0, 0.08 + r * 0.78, -r * 1.07), v(0, 0.08 + r * 1.14, -r * 1.07), 0.013, 4),
            ),
          );
          // The chick, up and dressed.
          m.move({ k: 'open', way: [0, r * 0.75, 0], time: 0.35 }, () => {
            m.at({ at: [0, r * 0.75, 0], scale: r / 0.62 }, () => {
              m.part(
                'yellow',
                (t) => {
                  ball(t, 0, 0.1, 0, 0.36, 0.95, 14, 8);
                  ball(t, 0, 0.47, -0.04, 0.27, 0.95, 14, 8);
                  for (const s of SIDES) egg(t, s * 0.36, 0.16, 0, 0.08, 0.17, 0.13, 8, 5);
                },
                { gloss: 0.1 },
              );
              m.part(
                'marigold',
                (t) => pipe(t, [v(0, 0.45, -0.28), v(0, 0.43, -0.42)], [0.07, 0.006], 6),
                satin,
              );
              eyes(m, 0, 0.53, -0.27, 0.1, 0.045);
              m.part(
                'navy',
                (t) => {
                  drum(t, 0, -0.03, 0.68, 0.72, 0.27, 16, 0.015);
                  drum(t, 0, -0.03, 0.71, 1.02, 0.18, 16, 0.02);
                },
                satin,
              );
              m.part(
                'tomato',
                (t) => {
                  lathe(t, [p(0.184, 0.73), p(0.19, 0.75), p(0.187, 0.81)], 16, 0, -0.03);
                  for (const s of SIDES)
                    board(t, [p(0, 0.2), p(s * 0.13, 0.27), p(s * 0.13, 0.13)], -0.36, 0.05, 0.01);
                },
                satin,
              );
            });
            // The lid, on top of the hat.
            m.part(
              'snow',
              (t) =>
                lathe(
                  t,
                  [
                    p(r * 0.5, r * 1.62),
                    p(r * 0.94, r * 1.36),
                    p(r * 0.86, r * 1.73),
                    p(r * 0.5, r * 2.28),
                    p(0, r * 2.53),
                  ].map(([x, y]) => p(x, y)),
                  18,
                ),
              satin,
            );
          });
        });
      },
    );
    // (Shut, it's a whole egg: the lid sits on the crack.)
    m.solidRound(0, 0, r * 1.35, r * 2.4);
  },
});

/** Eggs, sunbathing under a heat lamp. */
export const sunbeds = piece({
  id: 'in_i012_2_sunbeds',
  name: 'Eggs under the lamp',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { n: count('How many', 3, 1, 5) },
  build(o, m) {
    const w = o.n * 0.62 + 0.1;
    m.part('sand', (t) => bx(t, 0, 0, 0, w + 0.2, 0.18, 1.3, 0.06), matt);
    const towels = ['tomato', 'lagoon', 'sunflower', 'plum', 'coral'];
    for (let i = 0; i < o.n; i++) {
      const x = -w / 2 + 0.36 + i * 0.62;
      m.part(towels[i % 5]!, (t) => mat(t, x - 0.24, x + 0.24, -0.5, 0.52, 0.186), matt);
      m.part(
        'snow',
        (t) => {
          for (const z of [-0.32, 0, 0.32]) mat(t, x - 0.24, x + 0.24, z - 0.05, z + 0.05, 0.19);
        },
        matt,
      );
    }
    m.toy(
      {
        name: 'heat lamp',
        dusk: true,
        sound: 'click',
        says: [
          'Turn over in ten minutes, or you’re soft on one side.',
          'Three minutes: soft. Four minutes: a bit pink.',
        ],
      },
      () => {
        m.part('flame', (t) => egg(t, 0, 1.92, 0.05, 0.27, 0.1, 0.27, 14, 5), lit);
        m.lamp([0, 1.5, -0.1], 'flame', 1.5, 5);
      },
    );
    m.part(
      'tomato',
      (t) => {
        lathe(t, [p(0.36, 1.92), p(0.38, 1.96), p(0.2, 2.2), p(0.08, 2.28), p(0, 2.28)], 18, 0, 0.05);
      },
      shiny,
    );
    m.part(
      'chrome',
      (t) =>
        pipe(
          t,
          [
            v(w / 2 + 0.25, 0, 0.5),
            v(w / 2 + 0.25, 2.2, 0.5),
            v(w / 2 + 0.05, 2.45, 0.4),
            v(0, 2.42, 0.05),
            v(0, 2.25, 0.05),
          ],
          0.035,
          7,
        ),
      shiny,
    );
    m.toy(
      {
        name: 'eggs',
        kind: 'once',
        secs: 2.4,
        sound: 'squeak',
        says: [
          '“Do my back?” “You’re all back.”',
          'Sunny side up, please.',
          'One of them’s gone golden. It’s very pleased.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = -w / 2 + 0.36 + i * 0.62;
          m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 0.2, 0], by: 0.14, every: 0.6 + i * 0.1 }, () =>
            m.at({ at: [x, 0.38, 0.38], lean: -82 }, () => {
              m.part(
                ['biscuit', 'snow', 'crust', 'shell', 'cream'][i % 5]!,
                (t) => eggy(t, 0, 0, 0, 0.2, 13),
                satin,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of SIDES) egg(t, s * 0.075, 0.32, -0.165, 0.062, 0.045, 0.03, 9, 4);
                  rod(t, v(-0.04, 0.33, -0.185), v(0.04, 0.33, -0.185), 0.012, 4);
                },
                shiny,
              );
              smile(m, 0, 0.2, -0.19, 0.09, 0.011);
            }),
          );
        }
      },
    );
    m.solid(-w / 2 - 0.1, w / 2 + 0.1, -0.65, 0.65, 0.4);
  },
});

/** The night shift: he does six o'clock, and that's his lot. */
export const rooster = piece({
  id: 'in_i012_2_rooster',
  name: 'Rooster, off duty',
  shelf: 'pets',
  zero: 'back',
  params: {},
  build(_o, m) {
    m.part(
      'larch',
      (t) => {
        for (const s of SIDES) bx(t, s * 0.62, 0, -0.5, 0.12, 1.25, 0.9, 0.03);
        bx(t, 0, 0.95, -0.5, 1.3, 0.1, 0.95, 0.03);
        bx(t, 0, 0.05, -0.5, 1.3, 0.1, 0.95, 0.03);
      },
      satin,
    );
    m.part('straw', (t) => egg(t, 0, 1.05, -0.5, 0.55, 0.14, 0.42, 13, 5), matt);
    m.toy(
      {
        name: 'rooster',
        kind: 'once',
        secs: 2.6,
        sound: 'cluck',
        says: [
          'Not till six. It’s in his contract.',
          '“Cock-a-doodle… zzz.”',
          'He’s got a snooze button. It’s his.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.05, -0.5], by: 0.05, every: 1.7 }, () =>
          m.at({ at: [0, 0.95, -0.72], deg: 24 }, () => {
            hen(m, 'snow', 1.05, () => {
              m.part(
                'plum',
                (t) => {
                  for (const s of SIDES) egg(t, s * 0.075, 0.985, -0.325, 0.07, 0.05, 0.045, 9, 5);
                  lathe(t, [p(0.15, 0.965), p(0.162, 0.985), p(0.15, 1.005)], 14, 0, -0.2);
                },
                matt,
              );
            });
            m.part('teal', (t) => {
              for (const [x, y] of [
                [-0.12, 0.95],
                [0.02, 1.12],
                [0.15, 0.98],
              ] as const)
                pipe(
                  t,
                  bend([x * 0.3, 0.55, 0.3], [x, y, 0.42], [x * 1.4, y - 0.15, 0.72], 5),
                  [0.09, 0.08, 0.07, 0.05, 0.015],
                  6,
                );
            });
          }),
        ),
    );
    // Pigeonholes: the rest are below, being eggs.
    m.part(
      'biscuit',
      (t) => {
        for (const x of [-0.35, 0, 0.35]) for (const y of [0.15]) eggy(t, x, y, -0.5, 0.15, 10);
      },
      satin,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I012-2',
  name: 'Egg farm',
  w: 10.2,
  d: 6.5,
  h: 3.4,
  floor: 'check',
  paper: 'dado',
  dim: 0.12,
  paint: {
    floor: 'butter',
    floor2: 'cream',
    wall: 'apricot',
    wall2: 'lagoon',
    trim: 'snow',
    wood: 'larch',
    one: 'lagoon',
    two: 'red',
    three: 'sunflower',
  },
  says: [
    'Tick tick tick. Don’t look at me.',
    'The hens are the management. We carry things.',
    'Which came first? She did. She’s always early.',
    'Walk softly. No, softer.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 2, h: 2.6, style: 'barn', c: 'red' },
    { kind: 'window', wall: 'front', along: -3.2, w: 1.5, h: 1.3, up: 1.1 },
    { kind: 'window', wall: 'back', along: -3.2, w: 1.5, h: 1.3, up: 1.6, top: 'arch' },
    { kind: 'window', wall: 'back', along: 0.3, w: 1.5, h: 1.3, up: 1.6, top: 'arch' },
    { kind: 'window', wall: 'left', along: -0.6, w: 1.6, h: 1.4, up: 1.2, top: 'arch' },
  ],
  pieces: [
    { p: 'in_i012_2_desk', at: [0.75, 0, 1.1], deg: 3, o: { w: 3.9 } },
    { p: 'in_i012_2_ticking', at: [-1.35, 0, -0.95], o: { r: 0.62 } },
    { p: 'in_i012_2_box', at: [3.5, 0, -0.95], deg: 36, o: { n: 3, skin: 'periwinkle', eggs: 1 } },
    { p: 'in_i012_2_sunbeds', at: [-3.6, 0, -0.9], deg: -22, o: { n: 3 } },
    { p: 'in_i012_2_rooster', at: [-3.7, 0, 3.1], o: {} },
    { p: 'in_shelves', wall: ['left', 1.75], o: { w: 1.5, h: 1.7, of: 'boxes', n: 3, skin: 'larch' } },
    { p: 'in_pendant', at: [0.6, 0, 0.5], o: { skin: 'sunflower', drop: 0.7, kind: 'ball' } },
    { p: 'in_pendant', at: [3.4, 0, -1.3], o: { skin: 'sunflower', drop: 0.85, kind: 'ball' } },
    { p: 'in_doormat', at: [0, 0, -2.85], o: { w: 1.6 } },
  ],
};
export default room;
