import { penguin } from '../../../kit/shelves/insideShop';
import { piece, size } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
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
  heart,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
} from '../../../../inside/shapes';
import { disc, drawn, fish, flat, matt, satin, shiny, splat, strip, tillOn } from './_folk';

/** The fish shop: all ice, and staffed by people who like it that way. */

/** A lump of ice to stand things in. */
function cubes(m: RoomMaker, x: number, z: number, y: number, n: number, seed: number, s = 0.13): void {
  for (let i = 0; i < n; i++)
    m.at(
      {
        at: [(speck(i, seed) - 0.5) * x, y + speck(i, seed + 3) * 0.04, (speck(i, seed + 7) - 0.5) * z],
        deg: speck(i, seed + 1) * 90,
        lean: speck(i, seed + 5) * 60,
      },
      () =>
        m.part(i % 3 ? 'ice' : 'snow', (t) => box(t, -s / 2, s / 2, -s / 2, s / 2, -s / 2, s / 2), {
          gloss: 1,
          crease: 0,
        }),
    );
}

/** She came in from the harbour full, and nobody has got round to emptying her. */
export const boat = piece({
  id: 'in_c003_2_boat',
  name: 'Boat full of fish',
  shelf: 'shop',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    const hull = [p(-0.24, 0), p(-0.5, 0.26), p(-0.6, 0.66), p(0.6, 0.66), p(0.5, 0.26), p(0.24, 0)];
    const line = [
      [-1.75, 0.04, 1.42],
      [-1.45, 0.45, 1.2],
      [-0.95, 0.85, 1.06],
      [0, 1, 1],
      [0.9, 0.96, 1.02],
      [1.4, 0.8, 1.1],
      [1.46, 0.78, 1.12],
    ] as const;
    m.part('blue', (t) => drawn(t, hull, line), { gloss: 0.9, crease: 34 });
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1])
          pipe(
            t,
            line.map(([x, z, y]) => v(x, 0.44 * y, s * (0.555 * z + 0.004))),
            0.045,
            6,
          );
      },
      satin,
    );
    m.part(
      'sunflower',
      (t) => {
        pipe(
          t,
          [
            ...line.map(([x, z, y]) => v(x, 0.68 * y, -0.6 * z)),
            ...[...line].reverse().map(([x, z, y]) => v(x, 0.68 * y, 0.6 * z)),
          ],
          0.045,
          6,
        );
        for (const x of [-0.75, 0.75])
          for (const s of [-1, 1]) soft(t, x - 0.2, x + 0.2, 0, 0.12, s * 0.46 - 0.08, s * 0.46 + 0.08, 0.02);
      },
      satin,
    );
    m.part(
      'snow',
      (t) => {
        for (const [x, r] of [
          [-0.95, 0.42],
          [-0.35, 0.52],
          [0.35, 0.54],
          [0.95, 0.46],
        ] as const)
          dome(t, x, 0.64, 0, r, 0.2, 12, 3);
      },
      { gloss: 0.6 },
    );
    cubes(m, 2.5, 0.95, 0.76, 16, 4);
    const caught = [
      ['coral', 'shell', 1.22, 0.43],
      ['teal', 'mintice', 1.09, 0.38],
      ['sunflower', 'cream2', 1.02, 0.43],
      ['periwinkle', 'powder', 1.22, 0.38],
      ['flamingo', 'shell', 0.96, 0.4],
    ] as const;
    caught.forEach(([c, b, l, h], i) =>
      m.at({ at: [-1 + i * 0.5, 1.04, i % 2 ? 0.16 : -0.1], deg: i % 2 ? 160 : 10, lean: 0 }, () =>
        m.at({ tip: i % 2 ? -52 : -58 }, () => fish(m, c, b, l, h, i % 2 ? undefined : 'snow')),
      ),
    );
    // The crab in the bows: not for sale, sales.
    m.toy(
      {
        name: 'crab',
        kind: 'once',
        secs: 2.4,
        sound: 'click',
        says: ['Snip snip.', 'He’s the captain. Mind your bag.', 'Sideways discount: walk out that way.'],
      },
      () =>
        m.at({ at: [-1.42, 0.92, -0.05], deg: 14 }, () =>
          m.move({ k: 'bob', way: [0.12, 0, 0], every: 0.5 }, () => {
            m.part(
              'tomato',
              (t) => {
                ball(t, 0, 0.09, 0, 0.17, 0.6, 12, 6);
                for (const s of [-1, 1]) {
                  for (const z of [-0.06, 0.03, 0.11])
                    pipe(t, bend([s * 0.12, 0.08, z], [s * 0.27, 0.16, z], [s * 0.28, -0.02, z], 3), 0.02, 5);
                  pipe(
                    t,
                    bend([s * 0.13, 0.1, -0.08], [s * 0.3, 0.16, -0.16], [s * 0.21, 0.27, -0.2], 4),
                    0.026,
                    5,
                  );
                  ball(t, s * 0.2, 0.31, -0.21, 0.075, 1.15, 8, 5);
                  pipe(t, [v(s * 0.05, 0.15, -0.1), v(s * 0.055, 0.25, -0.12)], 0.013, 4);
                }
              },
              satin,
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.055, 0.27, -0.125, 0.036, 1, 7, 4);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.055, 0.27, -0.155, 0.018, 1, 6, 3);
              },
              shiny,
            );
          }),
        ),
    );
    m.solid(-1.4, 1.4, -0.58, 0.58, 0.9);
    m.place([0.5, 0, -1], 'shop', 'stand', 180);
    m.place([1.95, 0, -0.25], 'shop', 'stand', 95);
  },
});

/** A counter cut out of the harbour, with something still in it. A lobster minds the till. */
export const counter = piece({
  id: 'in_c003_2_counter',
  name: 'Counter of ice',
  shelf: 'shop',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'ice',
      (t) => {
        soft(t, -1.05, -0.36, 0, 0.92, -0.36, 0.34, 0.05);
        soft(t, -0.35, 0.34, 0, 0.88, -0.38, 0.34, 0.05);
        soft(t, 0.35, 1.05, 0, 0.94, -0.35, 0.34, 0.05);
      },
      { gloss: 1 },
    );
    // Shapes in the ice: a boot, and somebody's umbrella; and the shine.
    m.part(
      'powder-',
      (t) => {
        board(
          t,
          [p(0.55, 0.2), p(0.88, 0.2), p(0.88, 0.32), p(0.72, 0.38), p(0.72, 0.7), p(0.55, 0.7)],
          -0.356,
          0.01,
        );
        board(t, round(10, 0.13, 0, 0.5), -0.386, 0.01);
        board(t, [p(0.1, 0.5), p(0.24, 0.6), p(0.24, 0.4)], -0.386, 0.01);
      },
      { crease: 0, casts: false },
    );
    m.part(
      'snow',
      (t) => {
        for (const x of [-0.92, -0.76])
          board(t, [p(x, 0.18), p(x + 0.05, 0.18), p(x + 0.24, 0.76), p(x + 0.19, 0.76)], -0.366, 0.008);
        soft(t, -1.12, 1.12, 0.9, 0.97, -0.42, 0.38, 0.03);
      },
      shiny,
    );
    m.at({ at: [0.7, 0.97, 0] }, () =>
      tillOn(m, 'blue', ['Ker-ching. It’s stuck. It’s frozen. Ker-ching.', 'Pay with the wet end first.']),
    );
    m.at({ at: [-0.35, 0.97, 0.02], scale: 1.3 }, () =>
      m.toy(
        {
          name: 'lobster',
          kind: 'once',
          secs: 2.4,
          sound: 'tap',
          says: [
            'He does up the bags. Nobody’s asked how he learnt.',
            'Would you like a claw with that?',
            'Next, please. Snip.',
          ],
        },
        () => {
          m.part(
            'red',
            (t) => {
              ball(t, 0, 0.2, 0, 0.15, 1.3, 12, 7);
              ball(t, 0, 0.42, -0.02, 0.115, 1, 11, 6);
              for (let i = 0; i < 4; i++)
                ball(t, 0, 0.06 - i * 0.012, 0.14 + i * 0.08, 0.1 - i * 0.012, 0.8, 9, 4);
              pipe(t, bend([-0.12, 0.28, 0], [-0.28, 0.3, -0.06], [-0.3, 0.12, -0.18], 4), 0.032, 6);
              for (const s of [-1, 1]) {
                pipe(
                  t,
                  bend([s * 0.04, 0.5, -0.04], [s * 0.1, 0.76, -0.1], [s * 0.3, 0.8, -0.06], 5),
                  [0.014, 0.012, 0.008],
                  4,
                );
                pipe(t, [v(s * 0.05, 0.48, -0.06), v(s * 0.06, 0.56, -0.08)], 0.018, 5);
              }
            },
            satin,
          );
          m.part(
            'coral',
            (t) => {
              for (const y of [0.1, 0.18, 0.26]) ball(t, 0, y, -0.06, 0.105, 0.42, 9, 4);
            },
            satin,
          );
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.06, 0.58, -0.09, 0.044, 1, 8, 5);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.058, 0.58, -0.125, 0.022, 1, 6, 3);
            },
            shiny,
          );
          // One claw holds the bag shut; the other waves the next one on.
          m.part(
            'red',
            (t) => {
              ball(t, -0.3, 0.13, -0.22, 0.085, 1.2, 9, 5);
              soft(t, -0.42, -0.2, 0.1, 0.16, -0.33, -0.27, 0.02);
            },
            satin,
          );
          m.part('crust', (t) => soft(t, -0.42, -0.2, -0.1 + 0.1, 0.12, -0.36, -0.22, 0.015), matt);
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0.12, 0.28, 0], by: 0.35, every: 0.7 }, () =>
            m.part(
              'red',
              (t) => {
                pipe(t, bend([0.12, 0.28, 0], [0.32, 0.28, 0], [0.3, 0.5, -0.02], 4), 0.032, 6);
                board(
                  t,
                  [
                    p(0.24, 0.5),
                    p(0.36, 0.5),
                    p(0.44, 0.62),
                    p(0.42, 0.78),
                    p(0.36, 0.84),
                    p(0.35, 0.68),
                    p(0.3, 0.68),
                    p(0.27, 0.8),
                    p(0.2, 0.72),
                    p(0.19, 0.58),
                  ],
                  -0.08,
                  0.12,
                  0.03,
                );
              },
              satin,
            ),
          );
        },
      ),
    );
    m.place([0.35, 0, 0.75], 'serve', 'serve', 0);
    m.place([-0.35, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** He applied in writing. Tap him: down he goes on his front, all the way to the customer. */
export const staff = piece({
  id: 'in_c003_2_staff',
  name: 'Penguin who works here',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { slide: size('How far he slides', 1.4, 0.3, 4, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'penguin',
        kind: 'once',
        secs: 2.6,
        sound: 'whee',
        says: [
          'Coming!',
          'Employee of the month. Every month. In the freezer.',
          'He starts when it’s cold and he never stops.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, 0, -o.slide], time: 0.7 }, () =>
          m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.1, 0], by: -1.35, time: 0.35 }, () =>
            m.at({ scale: 2.7 }, () => {
              penguin(m);
              m.part(
                'snow',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.05, 0.305, -0.108, 0.03, 1.1, 8, 4);
                },
                shiny,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.047, 0.303, -0.13, 0.014, 1.1, 6, 3);
                },
                shiny,
              );
              m.part(
                'sunflower',
                (t) => {
                  lathe(
                    t,
                    [p(0.155, 0.362), p(0.11, 0.365), p(0.108, 0.41), p(0.07, 0.445), p(0, 0.455)],
                    12,
                    0,
                    0.005,
                  );
                  board(t, [p(-0.09, 0.05), p(0.09, 0.05), p(0.08, 0.2), p(-0.08, 0.2)], -0.185, 0.02, 0.006);
                },
                satin,
              );
              m.part(
                'blue',
                (t) =>
                  board(
                    t,
                    [p(-0.045, 0.12), p(0.02, 0.15), p(0.045, 0.17), p(0.045, 0.09), p(0.02, 0.105)],
                    -0.19,
                    0.008,
                  ),
                flat,
              );
            }),
          ),
        ),
    );
  },
});

/** The catch of the day, who takes his time over the menu. */
export const diner = piece({
  id: 'in_c003_2_diner',
  name: 'Catch of the day',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    // A tub to sit in, a tub to eat off.
    m.part(
      'birch',
      (t) => {
        lathe(t, [p(0, 0), p(0.36, 0), p(0.44, 0.5), p(0.4, 0.5), p(0.38, 0.4), p(0, 0.4)], 16, 0, 0.5);
        lathe(t, [p(0, 0), p(0.27, 0), p(0.3, 0.62), p(0, 0.62)], 14, 0, -0.42);
      },
      { gloss: 0.3 },
    );
    m.part(
      'blue',
      (t) => {
        for (const y of [0.1, 0.36])
          lathe(
            t,
            [p(0.372 + y * 0.14, y), p(0.39 + y * 0.14, y + 0.03), p(0.38 + y * 0.14, y + 0.07)],
            16,
            0,
            0.5,
          );
      },
      satin,
    );
    m.part('pool', (t) => disc(t, 0, 0.44, 0.5, 0.385, 16), shiny);
    m.part(
      'snow',
      (t) => {
        drum(t, 0, -0.42, 0.62, 0.65, 0.44, 18, 0.012);
        drum(t, 0.02, -0.46, 0.65, 0.665, 0.16, 14, 0.006);
      },
      satin,
    );
    m.part(
      'sunflower',
      (t) => {
        drum(t, 0.3, -0.36, 0.65, 0.8, 0.035, 8, 0.01);
      },
      satin,
    );
    m.part('flame', (t) => ball(t, 0.3, 0.85, -0.36, 0.03, 1.5, 7, 4), { glow: 1 });
    m.toy(
      {
        name: 'catch of the day',
        kind: 'once',
        secs: 3.4,
        sound: 'splash',
        says: [
          'He’s choosing who to go home with.',
          'He likes the look of you.',
          'You’ll need a bath. A big one.',
          'He’ll have the one in the hat.',
        ],
      },
      () =>
        m.at({ at: [0, 1.02, 0.42] }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, -0.5, 0], by: 0.07, every: 1.2 }, () => {
            m.at({ deg: 90 }, () =>
              m.at({ tip: -76 }, () => fish(m, 'lagoon', 'cream2', 1.75, 0.78, 'teal')),
            );
            // A napkin, for best; and what there is today.
            m.part(
              'tomato',
              (t) => board(t, [p(-0.24, 0.16), p(0.24, 0.16), p(0, -0.24)], -0.36, 0.04, 0.01),
              matt,
            );
            m.at({ at: [-0.02, -0.02, -0.62], lean: -14 }, () => {
              m.part(
                'navy',
                (t) => {
                  for (const s of [-1, 1])
                    soft(t, s * 0.17 - 0.165, s * 0.17 + 0.165, -0.22, 0.26, 0, 0.03, 0.01);
                },
                satin,
              );
              m.part(
                'cream2',
                (t) => {
                  for (const s of [-1, 1])
                    soft(t, s * 0.17 - 0.14, s * 0.17 + 0.14, -0.19, 0.23, 0.028, 0.036, 0.003);
                },
                matt,
              );
              m.part('sunflower', (t) => board(t, heart(0.2, 0, 0.04), -0.012, 0.012), satin);
            });
            m.part(
              'lagoon-',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.33, -0.02, -0.56, 0.075, 1.4, 8, 5);
              },
              satin,
            );
          }),
        ),
    );
    m.place([-1, 0, -0.35], 'shop', 'stand', -120);
  },
});

/** A round window with a cat on the other side of it, as close as a cat can get. */
export const nose = piece({
  id: 'in_c003_2_nose',
  name: 'Cat at the window',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('Radius', 0.62, 0.4, 1, 0.02) },
  build(o, m) {
    const k = o.r / 0.62;
    m.at({ scale: k }, () => {
      m.part('powder', (t) => board(t, round(22, 0.6), -0.015, 0.012), flat);
      m.toy(
        {
          name: 'cat',
          kind: 'once',
          secs: 3,
          sound: 'squeak',
          says: ['Meow, says the glass.', 'He’s only looking.', 'Eeeeeeeek. He’s very slowly slipping.'],
        },
        () =>
          m.move({ k: 'bob', way: [0, -0.07, 0], every: 1.5 }, () => {
            m.part(
              'ginger',
              (t) => {
                board(t, round(18, 0.27, 0, 0.1), -0.07, 0.05, 0.02);
                board(t, [p(-0.36, -0.42), p(0.36, -0.42), p(0.3, -0.06), p(-0.3, -0.06)], -0.05, 0.03, 0.01);
                for (const s of [-1, 1]) {
                  board(t, [p(s * 0.09, 0.32), p(s * 0.27, 0.24), p(s * 0.25, 0.47)], -0.06, 0.04, 0.01);
                  board(t, round(12, 0.105, s * 0.4, 0.16), -0.075, 0.05, 0.02);
                  board(
                    t,
                    [
                      p(s * 0.24, -0.28),
                      p(s * 0.42, -0.1),
                      p(s * 0.48, 0.12),
                      p(s * 0.33, 0.12),
                      p(s * 0.18, -0.08),
                    ],
                    -0.055,
                    0.03,
                    0.01,
                  );
                }
              },
              matt,
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) board(t, round(12, 0.115, s * 0.085, 0.01), -0.085, 0.03, 0.012);
                board(t, round(14, 0.17, 0, -0.26), -0.062, 0.03, 0.01);
                for (const s of [-1, 1]) board(t, round(12, 0.07, s * 0.115, 0.18), -0.084, 0.03, 0.01);
              },
              satin,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) board(t, round(10, 0.045, s * 0.1, 0.18), -0.092, 0.03);
              },
              shiny,
            );
            m.part(
              'flamingo',
              (t) => {
                board(t, [p(-0.06, 0.09), p(0.06, 0.09), p(0, 0.03)], -0.096, 0.03, 0.005);
                for (const s of [-1, 1]) {
                  board(t, round(10, 0.05, s * 0.4, 0.13), -0.09, 0.03);
                  for (const a of [-1, 0, 1])
                    board(t, round(7, 0.022, s * 0.4 + a * 0.05, 0.215 - (a ? 0.012 : 0)), -0.09, 0.03);
                }
              },
              satin,
            );
          }),
      );
      m.part('brass', (t) => rim(t, 0.62), shiny);
      m.part(
        'snow',
        (t) => {
          for (const [x, l] of [
            [-0.3, 0.34],
            [-0.2, 0.2],
          ] as const)
            board(
              t,
              [
                p(x, 0.2),
                p(x + 0.04, 0.2),
                p(x + 0.04 + l * 0.5, 0.2 + l * 0.6),
                p(x + l * 0.5, 0.2 + l * 0.6),
              ],
              -0.105,
              0.004,
            );
        },
        { clear: true, casts: false, crease: 0 },
      );
    });
  },
});
/** A brass rim with eight bolts, flat to the wall. */
function rim(t: Parameters<typeof ball>[0], r: number): void {
  pipe(
    t,
    Array.from({ length: 25 }, (_, i) => v(cos((i / 24) * 6.28318) * r, sin((i / 24) * 6.28318) * r, -0.07)),
    0.075,
    7,
  );
  for (let i = 0; i < 8; i++)
    ball(t, cos(i * 0.7854 + 0.39) * r, sin(i * 0.7854 + 0.39) * r, -0.145, 0.028, 1, 6, 3);
}

/** Snow along the top of a wall, and icicles in a row: play them. */
export const icicles = piece({
  id: 'in_c003_2_icicles',
  name: 'Icicles',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 4, 1, 12, 0.1),
    h: size('Height', 3.4, 2, 5, 0.1),
    seed: size('Whose', 1, 1, 20, 1),
  },
  build(o, m) {
    const n = Math.round(o.w / 0.4);
    m.part(
      'snow',
      (t) => {
        const q = Array.from({ length: n + 1 }, (_, i) =>
          p(-o.w / 2 + (i / n) * o.w, o.h - 0.13 - speck(i, o.seed) * 0.16),
        );
        board(t, [...q, p(o.w / 2, o.h), p(-o.w / 2, o.h)], -0.16, 0.15, 0.03);
      },
      { gloss: 0.5 },
    );
    m.toy(
      {
        name: 'icicles',
        kind: 'once',
        secs: 2,
        sound: 'chime',
        says: ['Ting ting ting.', 'Lick at your own risk.'],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, o.h - 0.1, -0.08], by: 0.06, every: 0.3 }, () =>
          m.part(
            'ice',
            (t) => {
              for (let i = 0; i < n; i++) {
                const x = -o.w / 2 + ((i + 0.5) / n) * o.w;
                const l = 0.16 + speck(i, o.seed + 4) * 0.42;
                pipe(
                  t,
                  [v(x, o.h - 0.12, -0.09), v(x, o.h - 0.16 - l * 0.6, -0.09), v(x, o.h - 0.16 - l, -0.09)],
                  [0.055, 0.03, 0.004],
                  6,
                );
              }
            },
            { gloss: 1, glow: 0.12 },
          ),
        ),
    );
  },
});

/** A net over the wall, with what it has caught: floats, a star, one boot. */
export const net = piece({
  id: 'in_c003_2_net',
  name: 'Net and floats',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2.4, 1, 5, 0.1), h: size('Height', 1.5, 0.8, 3, 0.1) },
  build(o, m) {
    const { w, h } = o;
    const sag = (x: number) => 0.24 * (1 - (x / (w / 2)) * (x / (w / 2)));
    const at = (i: number, j: number, a: number, b: number) => {
      const x = (i / a - 0.5) * w;
      return v(x, h - (j / b) * h * 0.92 - sag(x) * (0.3 + j / b), -0.05 - (j / b) * 0.05);
    };
    const [a, b] = [9, 6];
    m.part(
      'teal',
      (t) => {
        for (let i = 0; i <= a; i++) pipe(t, [at(i, 0, a, b), at(i, b / 2, a, b), at(i, b, a, b)], 0.012, 3);
        for (let j = 0; j <= b; j++)
          pipe(
            t,
            Array.from({ length: 6 }, (_, i) => at((i / 5) * a, j, a, b)),
            j ? 0.012 : 0.03,
            j ? 3 : 5,
          );
      },
      { gloss: 0.1 },
    );
    for (const [x, y, r, c] of [
      [-0.34, 0.05, 0.15, 'lagoon'],
      [0.12, -0.06, 0.19, 'sunflower'],
      [0.38, 0.14, 0.13, 'tomato'],
    ] as const)
      m.part(c, (t) => ball(t, x * w, y + 0.06, -0.17, r, 1, 12, 7), shiny);
    m.part(
      'marigold',
      (t) => {
        board(t, star(5, 0.2, 0.09, -0.12 * w, h * 0.5), -0.13, 0.06, 0.02);
      },
      satin,
    );
    m.part(
      'navy',
      (t) =>
        board(
          t,
          [
            p(0.2 * w, h * 0.42),
            p(0.2 * w + 0.27, h * 0.42),
            p(0.2 * w + 0.27, h * 0.42 + 0.1),
            p(0.2 * w + 0.13, h * 0.42 + 0.14),
            p(0.2 * w + 0.13, h * 0.42 + 0.38),
            p(0.2 * w, h * 0.42 + 0.38),
          ],
          -0.18,
          0.12,
          0.03,
        ),
      satin,
    );
  },
});

/** Where the floor froze. Step on it. */
export const slip = piece({
  id: 'in_c003_2_slip',
  name: 'Slippery bit',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1.1, 0.5, 2.5, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'slippery bit',
        kind: 'once',
        secs: 1.5,
        sound: 'whee',
        tread: true,
        says: ['Wheeeee.', 'We did put a sign up. It slid off.'],
      },
      () => {
        m.part('screen', (t) => splat(t, 0, 0.008, 0, o.r, 4), { gloss: 1, crease: 0, casts: false });
      },
    );
    m.part(
      'snow',
      (t) => {
        for (const [x, z, l, c] of [
          [-0.5, -0.1, 0.9, 0.24],
          [-0.2, 0.2, 0.7, -0.2],
          [0.05, -0.3, 0.6, 0.14],
        ] as const)
          strip(
            t,
            bend(
              [x * o.r, 0.012, z * o.r],
              [(x + l / 2) * o.r, 0.012, (z + c * 2) * o.r],
              [(x + l) * o.r, 0.012, z * o.r],
              8,
            ),
            0.025,
          );
      },
      flat,
    );
    // The sign, which slid off.
    m.at({ at: [o.r * 0.95, 0, o.r * 0.42], deg: -24 }, () => {
      m.part(
        'sunflower',
        (t) => {
          for (const s of [-1, 1]) pipe(t, [v(0, 0.56, 0), v(0, 0.01, s * 0.16)], 0.02, 4);
          board(t, [p(-0.17, 0.05), p(0.17, 0.05), p(0.1, 0.56), p(-0.1, 0.56)], -0.05, 0.03, 0.01);
        },
        satin,
      );
      m.part(
        'ink',
        (t) => {
          ball(t, 0.01, 0.4, -0.055, 0.032, 1, 7, 3);
          board(
            t,
            [
              p(-0.03, 0.34),
              p(0.04, 0.34),
              p(0.1, 0.18),
              p(0.06, 0.16),
              p(0, 0.26),
              p(-0.08, 0.2),
              p(-0.1, 0.24),
            ],
            -0.062,
            0.01,
          );
        },
        flat,
      );
    });
  },
});

/** Drifts, for the corners. */
export const drift = piece({
  id: 'in_c003_2_drift',
  name: 'Snowdrift',
  shelf: 'walls',
  zero: 'back',
  solid: 'none',
  params: { w: size('Width', 3, 1, 10, 0.1), seed: size('Whose', 1, 1, 20, 1) },
  build(o, m) {
    m.part(
      'snow',
      (t) => {
        const n = Math.round(o.w / 0.42);
        for (let i = 0; i < n; i++) {
          const r = 0.26 + speck(i, o.seed) * 0.2;
          const x = -o.w / 2 + ((i + 0.5) / n) * o.w;
          const ring = Array.from({ length: 9 }, (_, j) =>
            p(-cos((j / 8) * 3.1416) * r * 1.25, sin((j / 8) * 3.1416) * r * 0.62),
          );
          for (let j = 0; j < 8; j++) {
            const [q, w] = [ring[j]!, ring[j + 1]!];
            t.push(x + q[0], q[1], -0.01, x + w[0], w[1], -0.01, x, 0, -r * 1.3);
          }
        }
      },
      { gloss: 0.3, crease: 70 },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C003-2',
  name: 'Fish shop',
  w: 8,
  d: 5.8,
  h: 3.5,
  floor: 'check',
  paper: 'half',
  paint: {
    floor: 'powder',
    floor2: 'snow',
    wall: 'powder',
    wall2: 'blue',
    trim: 'snow',
    one: 'blue',
    two: 'sunflower',
    three: 'coral',
    wood: 'birch',
    metal: 'coal',
  },
  says: [
    'Fresh today. Fresh yesterday, too. Nothing goes off in here.',
    'Shut the door! You’re letting the cold out.',
    'You get used to it. I haven’t, but you do.',
    'The one on the roof? He’s not for sale. He’s the manager.',
    'Is that my nose? No? It’s somebody’s.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -2, w: 1.3, h: 2.5, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 1.4, w: 4, h: 1.9, up: 0.7 },
    { kind: 'window', wall: 'left', along: -1.7, w: 1.2, h: 1.6, up: 1.1, top: 'round', c: 'sunflower' },
    { kind: 'window', wall: 'right', along: 0.4, w: 1.4, h: 1.6, up: 1.1, c: 'sunflower' },
  ],
  pieces: [
    { p: 'in_c003_2_slip', at: [-0.95, 0, -1.6], o: { r: 1.05 } },
    { p: 'in_c003_2_boat', at: [1.65, 0, -0.95], deg: 10 },
    { p: 'in_c003_2_counter', at: [1.35, 0, 1.5] },
    { p: 'in_c003_2_staff', at: [-0.4, 0, 1.45], deg: 6, o: { slide: 1.5 } },
    { p: 'in_c003_2_diner', at: [-2.5, 0, 0.95], deg: 14 },
    { p: 'in_c003_2_nose', wall: ['back', -0.35, 1.9], o: { r: 0.72 } },
    { p: 'in_c003_2_net', wall: ['left', 0.85, 1.25], o: { w: 2.8, h: 1.5 } },
    { p: 'in_neon', wall: ['back', 2.3, 2.3], o: { of: 'fish', s: 1.5, c: 'neonyellow', c2: 'neonblue' } },
    { p: 'in_c003_2_icicles', wall: ['back', 0], o: { w: 7.9, h: 3.5, seed: 3 } },
    { p: 'in_c003_2_icicles', wall: ['left', 0], o: { w: 5.6, h: 3.5, seed: 8 } },
    { p: 'in_pallet', at: [3.4, 0, 2.25], o: { n: 5, of: 'fish', shape: 'boxes', skin: 'sunflower' } },
    { p: 'in_island', at: [-3.3, 0, -1.6], deg: 20, o: { kind: 'barrel', of: 'fish' } },
    { p: 'in_c003_2_drift', wall: ['back', -2.9], o: { w: 2, seed: 2 } },
    { p: 'in_pendant', at: [1.35, 0, 0.9], o: { kind: 'cone', skin: 'tomato', drop: 0.85 } },
    { p: 'in_pendant', at: [1.65, 0, -1.1], o: { kind: 'cone', skin: 'tomato', drop: 0.8 } },
    { p: 'in_pendant', at: [-2.2, 0, 0.3], o: { kind: 'cone', skin: 'tomato', drop: 0.8 } },
  ],
};
export default room;
