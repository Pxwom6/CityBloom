import { steam } from '../../../kit/shelves/insideHome';
import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, board, cos, drum, hoop, lathe, p, pipe, sin, v } from '../../../../inside/shapes';
import { TAU, around, bx, disc, egg, flat, half, lit, mouse, plate, rod, shiny } from './_town';

/** The gas station: the biggest hob in town, and one egg. */

/** The hob: four rings you could dance on, each with its own knob, and one very small breakfast. */
export const hob = piece({
  id: 'in_gas_hob',
  name: 'The biggest hob in town',
  shelf: 'civic',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 4.6, 3.4, 6, 0.1), d: size('Depth', 2.6, 2, 3.6, 0.1), skin: skin('snow') },
  build(o, m) {
    const [w, d] = [o.w, o.d];
    const h = 0.72;
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0.08, 0, w, h - 0.12, d, 0.07);
        bx(t, 0, h - 0.06, 0, w + 0.14, 0.09, d + 0.14, 0.035);
      },
      { gloss: 0.8 },
    );
    m.part('gunmetal', (t) => bx(t, 0, 0, 0, w - 0.2, 0.1, d - 0.2, 0.02), half);
    m.part('ink', (t) => bx(t, 0, h + 0.02, 0.06, w - 0.12, 0.025, d - 0.34, 0.01), { gloss: 0.8 });
    const spots: [number, number, number, number, number, string][] = [
      [w * 0.25, d * 0.2, 0.6, 1.2, 4, 'back left'],
      [-w * 0.25, d * 0.2, 0.6, 1.2, 0, 'back right'],
      [w * 0.25, -d * 0.24, 0.48, 1, 7, 'front left'],
      [-w * 0.25, -d * 0.24, 0.48, 1, 11, 'front right'],
    ];
    const says = [
      ['Whoomph. Lovely. That’s Elm Street’s dinner on.'],
      ['Medium. We never do high. The ceiling sulks.'],
      ['Somebody’s bath just got warm.'],
      ['One egg. It’s a small station.'],
    ];
    for (const [i, [x, z, r, , note]] of spots.entries()) {
      m.part(
        'gunmetal',
        (t) => {
          drum(t, x, z, h + 0.03, h + 0.1, r * 0.72, 20, 0.02);
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * TAU + 0.26;
            const c = [x + cos(a) * r * 0.62, z + sin(a) * r * 0.62] as const;
            const e = [x + cos(a) * r * 1.16, z + sin(a) * r * 1.16] as const;
            pipe(t, [v(c[0], h + 0.24, c[1]), v(e[0], h + 0.24, e[1]), v(e[0], h + 0.03, e[1])], 0.035, 5);
          }
        },
        half,
      );
      m.part('marigold', (t) => hoop(t, x, h + 0.1, z, r * 0.72, 0.022, 22, 5), shiny);
      m.toy({ name: 'gas ring', on: i !== 1, sound: 'match', note, says: says[i]! }, () => {
        const n = 12;
        m.move({ k: 'flicker', at: [x, h + 0.1, z], by: 0.16, rate: 0.9 + i * 0.13 }, () => {
          m.part(
            'neonblue',
            (t) =>
              around(n, r * 0.76, (fx, fz, a) =>
                lathe(
                  t,
                  [p(0, h + 0.07), p(0.062, h + 0.14), p(0.05, h + 0.24), p(0, h + 0.4)],
                  6,
                  x + fx + cos(a) * 0.03,
                  z + fz + sin(a) * 0.03,
                ),
              ),
            { glow: 0.6, casts: false },
          );
          m.part(
            'ice',
            (t) =>
              around(n, r * 0.76, (fx, fz) =>
                lathe(
                  t,
                  [p(0, h + 0.07), p(0.032, h + 0.12), p(0, h + 0.24)],
                  5,
                  x + fx * 1.05,
                  z + fz * 1.05,
                ),
              ),
            lit,
          );
        });
        m.lamp([x, h + 0.16, z], 'neonblue', 0.7, 3);
        // Its knob, on the front, that points at what it is doing.
        const kx = x * 1.5 - (i > 1 ? Math.sign(x) * 0.55 : 0) - (i < 2 ? -Math.sign(x) * 0.18 : 0);
        m.move({ k: 'open', axis: [0, 0, 1], at: [kx, 0.42, 0], by: 1.57 }, () => {
          m.part('blue', (t) => plate(t, kx, 0.42, -d / 2 - 0.02, 0.17, 0.12, 18), shiny);
          m.part('sunflower', (t) => bx(t, kx, 0.44, -d / 2 - 0.145, 0.05, 0.13, 0.03, 0.01), half);
        });
        m.part('gunmetal', (t) => plate(t, kx, 0.42, -d / 2 + 0.01, 0.22, 0.03, 18), half);
      });
    }
    // The frying pan, and breakfast.
    {
      const [x, z] = [spots[3]![0], spots[3]![1]];
      m.part(
        'coal',
        (t) => {
          lathe(
            t,
            [
              p(0, h + 0.27),
              p(0.42, h + 0.27),
              p(0.52, h + 0.42),
              p(0.49, h + 0.42),
              p(0.4, h + 0.31),
              p(0, h + 0.31),
            ],
            22,
            x,
            z,
          );
          rod(t, v(x + 0.5, h + 0.4, z - 0.02), v(x + 1.15, h + 0.5, z - 0.14), 0.045, 7);
        },
        half,
      );
      m.toy(
        {
          name: 'egg',
          kind: 'once',
          secs: 2,
          sound: 'sizzle',
          says: ['Sunny side up. It’s the only side we do.', 'It’s for the mouse. He has it with a soldier.'],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.55, 0], every: 1 }, () =>
            m.move({ k: 'spin', axis: [1, 0, 0], at: [x, h + 0.36, z], rate: 1 }, () => {
              m.part(
                'snow',
                (t) => {
                  egg(t, x, h + 0.34, z, 0.2, 0.035, 0.18, 12, 5);
                  egg(t, x + 0.13, h + 0.335, z + 0.07, 0.12, 0.028, 0.1, 9, 4);
                  egg(t, x - 0.1, h + 0.335, z - 0.09, 0.12, 0.028, 0.1, 9, 4);
                },
                half,
              );
              m.part('marigold', (t) => egg(t, x, h + 0.36, z, 0.085, 0.06, 0.085, 11, 6), shiny);
            }),
          ),
      );
    }
    // The big pot at the back, with half the town's soup in.
    {
      const [x, z] = [spots[0]![0], spots[0]![1]];
      m.part(
        'tomato',
        (t) => {
          lathe(
            t,
            [
              p(0, h + 0.27),
              p(0.56, h + 0.27),
              p(0.6, h + 0.34),
              p(0.6, h + 1.05),
              p(0.64, h + 1.1),
              p(0.55, h + 1.1),
              p(0.55, h + 0.95),
            ],
            24,
            x,
            z,
          );
          for (const s of [-1, 1])
            pipe(
              t,
              bend(
                [x + s * 0.58, h + 0.92, z - 0.14],
                [x + s * 0.86, h + 0.92, z],
                [x + s * 0.58, h + 0.92, z + 0.14],
                6,
              ),
              0.04,
              6,
            );
        },
        shiny,
      );
      m.part('marigold', (t) => disc(t, x, h + 0.99, z, 0.56, 20), { gloss: 0.8, crease: 0 });
      m.toy(
        {
          name: 'soup',
          kind: 'once',
          secs: 2.4,
          sound: 'bubbles',
          says: [
            'Carrot. It’s been on since the station opened.',
            'There’s a ladle in there somewhere. And a ladder.',
          ],
        },
        () => {
          m.move({ k: 'spin', axis: [0, 1, 0], at: [x, 0, z], rate: 0.42 }, () =>
            m.part(
              'oak',
              (t) => {
                rod(t, v(x + 0.28, h + 0.9, z), v(x + 0.52, h + 1.95, z), 0.045, 7);
              },
              half,
            ),
          );
          for (let i = 0; i < 5; i++)
            m.move(
              {
                k: 'flicker',
                at: [x + cos(i * 2.4) * 0.3, h + 0.99, z + sin(i * 2.4) * 0.3],
                by: 0.3,
                rate: 0.7 + i * 0.1,
              },
              () =>
                m.part(
                  'apricot',
                  (t) => ball(t, x + cos(i * 2.4) * 0.3, h + 0.99, z + sin(i * 2.4) * 0.3, 0.09, 1, 8, 4),
                  shiny,
                ),
            );
        },
      );
      steam(m, x, h + 1.15, z, 3, 'snow', 2);
    }
    m.solid(-w / 2 - 0.07, w / 2 + 0.07, -d / 2 - 0.07, d / 2 + 0.07, h + 0.05);
    m.place([-w * 0.05, 0, -d / 2 - 0.65], 'cook', 'work', 180);
    m.place([w / 2 + 0.6, 0, 0.2], 'work', 'work', 90);
  },
});

/** Pip, who lights it. He has done his shift, and his match is still warm. */
export const lighter = piece({
  id: 'in_gas_lighter',
  name: 'Pip, who lights it',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { l: size('Match', 2, 1, 3, 0.1) },
  build(o, m) {
    // His bed is the matchbox, half open.
    m.part('tomato', (t) => bx(t, 0.36, 0, 0, 0.62, 0.36, 0.78, 0.02), half);
    m.part(
      'sunflower',
      (t) =>
        board(
          t,
          [
            p(0.36, 0.05),
            p(0.44, 0.13),
            p(0.4, 0.17),
            p(0.41, 0.31),
            p(0.33, 0.24),
            p(0.27, 0.15),
            p(0.3, 0.08),
          ],
          -0.41,
          0.02,
        ),
      half,
    );
    m.part('rust', (t) => bx(t, 0.675, 0.06, 0, 0.02, 0.24, 0.72, 0.004), flat);
    m.part(
      'cream2',
      (t) => {
        bx(t, -0.28, 0.02, 0, 0.72, 0.05, 0.7, 0.01);
        for (const s of [-1, 1]) bx(t, -0.28, 0.02, s * 0.34, 0.72, 0.28, 0.03, 0.01);
        bx(t, -0.63, 0.02, 0, 0.03, 0.28, 0.7, 0.01);
      },
      { gloss: 0.1 },
    );
    m.part(
      'snow',
      (t) => {
        bx(t, -0.24, 0.07, 0, 0.66, 0.12, 0.6, 0.05);
        bx(t, -0.5, 0.17, 0, 0.2, 0.09, 0.44, 0.04);
      },
      { gloss: 0 },
    );
    m.toy(
      {
        name: 'Pip',
        kind: 'once',
        secs: 2.4,
        sound: 'squeak',
        says: [
          'Zzz… blue ones… zzz… all of them blue…',
          'He lights the lot at five. Then it’s bedtime.',
          'Mind the match. He’s proud of that match.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.03, 0], every: 1.2 }, () => {
          m.at({ at: [-0.46, 0.28, 0], tip: 78, deg: 0, scale: 1.7 }, () => mouse(m, 'blue', true));
          m.part('blue', (t) => egg(t, -0.08, 0.22, 0, 0.32, 0.1, 0.28, 13, 6), { gloss: 0 });
          m.part(
            'sunflower',
            (t) => {
              for (const [x, z] of [
                [-0.05, -0.12],
                [0.08, 0.06],
                [-0.2, 0.08],
              ] as const)
                ball(t, x, 0.302, z, 0.026, 0.6, 7, 4);
            },
            flat,
          );
        });
        for (const [i, k] of [0.05, 0.07, 0.1].entries())
          m.move(
            { k: 'flicker', at: [-0.5 - i * 0.05, 0.6 + i * 0.16, -0.1], by: 0.1, rate: 0.42, rise: 0.25 },
            () =>
              m.part(
                'periwinkle',
                (t) =>
                  board(
                    t,
                    [
                      p(-k, k),
                      p(k, k),
                      p(k, k * 0.6),
                      p(-k * 0.3, -k * 0.6),
                      p(k, -k * 0.6),
                      p(k, -k),
                      p(-k, -k),
                      p(-k, -k * 0.6),
                      p(k * 0.3, k * 0.6),
                      p(-k, k * 0.6),
                    ].map(([a, b]) => p(a - 0.5 - i * 0.07, b + 0.62 + i * 0.17)),
                    -0.2,
                    0.015,
                  ),
                { casts: false },
              ),
          );
      },
    );
    // The match, leaning on the box. It is longer than you are.
    m.part(
      'birch',
      (t) =>
        pipe(
          t,
          [
            v(0.95, 0.04, -0.62),
            v(0.45, 0.4, -0.05),
            v(0.95 - o.l * 0.42, 0.04 + o.l * 0.31, -0.62 + o.l * 0.48),
          ],
          0.045,
          5,
        ),
      half,
    );
    m.part(
      'poppy',
      (t) => egg(t, 0.95 - o.l * 0.42, 0.05 + o.l * 0.31, -0.62 + o.l * 0.48, 0.085, 0.085, 0.1, 9, 6),
      { gloss: 0.2 },
    );
    m.solid(-0.65, 0.68, -0.42, 0.42, 0.45);
  },
});

/** Salt and pepper, as tall as you. Pepper is not to be shaken indoors. */
export const cruet = piece({
  id: 'in_gas_cruet',
  name: 'Salt and pepper',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1.45, 0.8, 2.2, 0.05) },
  build(o, m) {
    const h = o.h;
    for (const [s, c, n] of [
      [1, 'snow', 5],
      [-1, 'soot', 3],
    ] as const) {
      const x = s * h * 0.34;
      const make = (): void => {
        m.part(
          c,
          (t) =>
            lathe(
              t,
              [
                p(0, 0),
                p(h * 0.29, 0),
                p(h * 0.3, 0.05),
                p(h * 0.21, h * 0.55),
                p(h * 0.23, h * 0.72),
                p(0, h * 0.72),
              ],
              16,
              x,
              0,
            ),
          shiny,
        );
        m.part(
          'chrome',
          (t) => {
            lathe(
              t,
              [p(h * 0.245, h * 0.7), p(h * 0.25, h * 0.77), p(h * 0.2, h * 0.92), p(h * 0.09, h), p(0, h)],
              16,
              x,
              0,
            );
          },
          shiny,
        );
        m.part(
          'ink',
          (t) => {
            for (let i = 0; i < n; i++)
              ball(
                t,
                x + cos((i / n) * TAU) * h * 0.09,
                h * 0.985,
                sin((i / n) * TAU) * h * 0.09,
                0.022,
                0.6,
                6,
                4,
              );
          },
          flat,
        );
        m.part(
          s > 0 ? 'blue' : 'sunflower',
          (t) =>
            board(
              t,
              s > 0
                ? [
                    p(-0.09, 0.1),
                    p(0.09, 0.1),
                    p(0.09, 0.04),
                    p(-0.03, 0.04),
                    p(-0.03, 0.02),
                    p(0.09, 0.02),
                    p(0.09, -0.1),
                    p(-0.09, -0.1),
                    p(-0.09, -0.04),
                    p(0.03, -0.04),
                    p(0.03, -0.02),
                    p(-0.09, -0.02),
                  ].map(([a, b]) => p(x - a * 1.2, h * 0.36 + b * 1.4))
                : [
                    p(-0.08, -0.12),
                    p(-0.02, -0.12),
                    p(-0.02, -0.03),
                    p(0.06, -0.03),
                    p(0.09, 0.02),
                    p(0.09, 0.09),
                    p(0.05, 0.12),
                    p(-0.08, 0.12),
                  ]
                    .map(([a, b]) => p(x - a * 1.2, h * 0.36 + b * 1.4))
                    .reverse(),
              -h * 0.27,
              0.03,
              0.006,
            ),
          half,
        );
      };
      if (s > 0) make();
      else
        m.toy(
          {
            name: 'pepper',
            kind: 'once',
            secs: 1.6,
            sound: 'pop',
            says: ['Aaah… aaaah… CHOO!', 'We told you. It’s on the sign.', 'Bless you.'],
          },
          () => {
            m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 0, 0], by: 0.12, every: 0.4 }, make);
            for (let i = 0; i < 7; i++)
              m.move(
                {
                  k: 'flicker',
                  at: [x + cos(i * 2.4) * 0.3, h * 1.1 + (i % 3) * 0.12, sin(i * 2.4) * 0.3],
                  by: 0.1,
                  rate: 0.9,
                  rise: 0.4,
                },
                () =>
                  m.part(
                    'gunmetal',
                    (t) =>
                      ball(
                        t,
                        x + cos(i * 2.4) * 0.3,
                        h * 1.1 + (i % 3) * 0.12,
                        sin(i * 2.4) * 0.3,
                        0.04,
                        1,
                        6,
                        4,
                      ),
                    { casts: false },
                  ),
              );
          },
        );
    }
    m.solid(-h * 0.62, h * 0.62, -h * 0.29, h * 0.29, h);
  },
});

/** An hourglass for eggs, that is turned over by a wheel because it takes two. */
export const timer = piece({
  id: 'in_gas_timer',
  name: 'Egg timer',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 1.5, 0.8, 2.4, 0.1), skin: skin('three') },
  build(o, m) {
    const h = o.h;
    const y = h * 0.62;
    m.part(
      'gunmetal',
      (t) => {
        drum(t, 0, 0, 0, 0.08, 0.42, 20, 0.02);
        for (const s of [-1, 1]) rod(t, v(s * 0.44, 0.06, 0), v(s * 0.44, y, 0), 0.04, 7);
        for (const s of [-1, 1]) bx(t, s * 0.4, 0, 0, 0.16, 0.08, 0.3, 0.02);
      },
      half,
    );
    m.toy(
      {
        name: 'egg timer',
        kind: 'once',
        secs: 2,
        sound: 'swish',
        says: [
          'Three minutes for runny. Four for a doorstop.',
          'We’ve timed everything in eggs since. It’s two eggs to the bus.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, y, 0], rate: 0.5 }, () => {
          const g = h * 0.5;
          m.part(
            o.skin,
            (t) => {
              for (const s of [-1, 1]) drum(t, 0, 0, y + s * g - 0.045, y + s * g + 0.045, 0.36, 20, 0.02);
              for (let i = 0; i < 3; i++)
                rod(
                  t,
                  v(cos(i * 2.094 + 0.5) * 0.31, y - g, sin(i * 2.094 + 0.5) * 0.31),
                  v(cos(i * 2.094 + 0.5) * 0.31, y + g, sin(i * 2.094 + 0.5) * 0.31),
                  0.028,
                  6,
                );
            },
            shiny,
          );
          m.part(
            'marigold',
            (t) => {
              lathe(
                t,
                [p(0, y - g + 0.05), p(0.23, y - g + 0.05), p(0.22, y - g * 0.68), p(0, y - g * 0.42)],
                14,
              );
              lathe(t, [p(0, y + 0.03), p(0.03, y + 0.03), p(0.17, y + g * 0.4), p(0, y + g * 0.36)], 14);
              rod(t, v(0, y - g * 0.6, 0), v(0, y + 0.05, 0), 0.012, 4);
            },
            { gloss: 0.2 },
          );
          m.part(
            'ice',
            (t) =>
              lathe(
                t,
                [
                  p(0.25, y - g + 0.045),
                  p(0.26, y - g * 0.5),
                  p(0.045, y),
                  p(0.26, y + g * 0.5),
                  p(0.25, y + g - 0.045),
                ],
                16,
              ),
            { clear: true, gloss: 1 },
          );
        }),
    );
  },
});

/** Three dials, that measure what matters. */
export const dials = piece({
  id: 'in_gas_dials',
  name: 'Three dials',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('Size', 0.42, 0.25, 0.7, 0.02) },
  build(o, m) {
    const r = o.r;
    m.part(
      'marigold',
      (t) => pipe(t, [v(-r * 3.4, -r * 1.7, -0.08), v(r * 3.4, -r * 1.7, -0.08)], 0.07, 8),
      half,
    );
    for (const [i, c] of ['blue', 'marigold', 'tomato'].entries()) {
      const x = (1 - i) * r * 2.5;
      m.part('marigold', (t) => rod(t, v(x, -r * 1.7, -0.08), v(x, -r, -0.06), 0.045, 7), half);
      m.part(c, (t) => plate(t, x, 0, -0.01, r * 1.1, 0.07, 24), half);
      m.part('cream2', (t) => plate(t, x, 0, -0.07, r * 0.94, 0.02, 24), half);
      m.part(
        'ink',
        (t) => {
          for (let k = 0; k < 7; k++) {
            const a = -0.5 + (k / 6) * 4.14;
            rod(
              t,
              v(x + cos(a) * r * 0.72, sin(a) * r * 0.72, -0.092),
              v(x + cos(a) * r * 0.86, sin(a) * r * 0.86, -0.092),
              0.012,
              4,
            );
          }
          plate(t, x, 0, -0.1, r * 0.13, 0.02, 10);
        },
        flat,
      );
      // Out, toast, and dragon.
      if (i === 0)
        m.part(
          'neonblue',
          (t) => lathe(t, [p(0, -r * 0.62), p(r * 0.13, -r * 0.48), p(0, -r * 0.18)], 6, x, -0.1),
          { casts: false },
        );
      if (i === 1)
        m.part('crust', (t) => bx(t, x, -r * 0.62, -0.1, r * 0.4, r * 0.36, 0.03, 0.012), { casts: false });
      if (i === 2) {
        m.part('leaf', (t) => egg(t, x, -r * 0.44, -0.1, r * 0.2, r * 0.17, 0.03, 9, 5), { casts: false });
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1]) ball(t, x + s * r * 0.08, -r * 0.38, -0.13, 0.015, 1, 5, 3);
          },
          flat,
        );
      }
      m.toy(
        {
          name: 'dial',
          kind: 'once',
          secs: 1.6,
          sound: 'clunk',
          note: i * 4,
          says: [
            ['Blue. That’s how you know it’s ready.'],
            ['A little past toast.'],
            ['It’s never been to dragon. Well. Once.'],
          ][i]!,
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 0, 0], by: 0.7, every: 0.8 }, () =>
            m.at({ at: [x, 0, 0], tip: [40, -10, -50][i]! }, () =>
              m.part(
                'tomato',
                (t) => board(t, [p(-0.028, -r * 0.18), p(0.028, -r * 0.18), p(0, r * 0.72)], -0.1, 0.014),
                half,
              ),
            ),
          ),
      );
    }
  },
});

/** The gas itself, in two glass balls, being good. */
export const globes = piece({
  id: 'in_gas_globes',
  name: 'Two balls of gas',
  shelf: 'civic',
  zero: 'middle',
  solid: 'own',
  params: { r: size('Size', 0.55, 0.3, 0.9, 0.05) },
  build(o, m) {
    const r = o.r;
    for (const s of [-1, 1]) {
      const [x, y] = [s * (r + 0.1), r + 0.5];
      m.part(
        'gunmetal',
        (t) => {
          around(
            4,
            r * 0.62,
            (a, b) => rod(t, v(x + a * 1.2, 0, b * 1.2), v(x + a, y - r * 0.7, b), 0.04, 6),
            0.78,
          );
          pipe(
            t,
            Array.from({ length: 21 }, (_, i) =>
              v(x + cos((i / 20) * TAU) * r * 1.02, y, sin((i / 20) * TAU) * r * 1.02),
            ),
            0.035,
            5,
          );
        },
        half,
      );
      m.toy(
        {
          name: 'ball of gas',
          on: true,
          sound: 'steam',
          note: s > 0 ? 0 : 5,
          says:
            s > 0 ? ['It’s invisible. We painted it so we’d know where it was.'] : ['That one’s the spare.'],
        },
        () => {
          m.move({ k: 'spin', axis: [0, 1, 0], at: [x, y, 0], rate: 0.12 * s }, () =>
            m.part(
              s > 0 ? 'neonblue' : 'sky',
              (t) => {
                for (let i = 0; i < 3; i++)
                  egg(
                    t,
                    x + cos(i * 2.094) * r * 0.32,
                    y + (i - 1) * r * 0.3,
                    sin(i * 2.094) * r * 0.32,
                    r * 0.42,
                    r * 0.26,
                    r * 0.42,
                    10,
                    6,
                  );
              },
              { glow: 0.55, casts: false },
            ),
          );
          m.lamp([x, y, 0], 'neonblue', 0.6, 2.6);
        },
      );
      m.part('ice', (t) => ball(t, x, y, 0, r, 1, 18, 10), { clear: true, gloss: 1 });
      m.part('sunflower', (t) => drum(t, x, 0, y + r * 0.96, y + r * 1.12, r * 0.25, 14, 0.02), shiny);
    }
    m.solid(-r * 2.1 - 0.1, r * 2.1 + 0.1, -r, r, r * 2 + 0.6);
  },
});
const room: RoomRecipe = {
  v: 1,
  id: 'gas',
  name: 'Blue flame crown',
  w: 11,
  d: 7.2,
  h: 3.7,
  shape: 'cut',
  floor: 'check',
  paper: 'half',
  paint: {
    floor: 'ivory',
    floor2: 'sky',
    wall: 'ivory',
    wall2: 'verdigris',
    trim: 'snow',
    one: 'blue',
    two: 'sunflower',
    three: 'marigold',
    metal: 'gunmetal',
    wood: 'larch',
  },
  says: [
    'We cook for eleven thousand. They just don’t know it’s us.',
    'Blue’s good. Yellow’s lazy. Pink’s a birthday.',
    'Oven gloves on, please. The big ones.',
    'Can you smell toast? Good. That’s the toast.',
    'Tiptoe past the matchbox.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.9, h: 2.6, top: 'arch', c: 'blue' },
    { kind: 'window', wall: 'front', along: 3, w: 1, h: 2, up: 0.9, top: 'arch' },
    { kind: 'window', wall: 'front', along: -3, w: 1, h: 2, up: 0.9, top: 'arch' },
    { kind: 'window', wall: 'left', along: -1, w: 1, h: 2, up: 1, top: 'arch' },
    { kind: 'window', wall: 'left', along: 1, w: 1, h: 2, up: 1, top: 'arch' },
    { kind: 'window', wall: 'right', along: 0.9, w: 1, h: 2, up: 1, top: 'arch' },
    { kind: 'window', wall: 'back', along: -3, w: 1, h: 2, up: 1.1, top: 'arch' },
  ],
  pieces: [
    { p: 'in_gas_hob', at: [0.4, 0, 0.75], o: { w: 4.6, d: 2.5 } },
    { p: 'in_gas_dials', wall: ['back', 0.1, 2.7], o: { r: 0.42 } },
    { p: 'in_gas_lighter', at: [-3.1, 0, -1.2], deg: 28 },
    { p: 'in_gas_cruet', at: [-3.35, 0, 1.05], deg: -26, o: { h: 1.5 } },
    { p: 'in_gas_timer', at: [4.3, 0, -1.7], deg: 14, o: { h: 1.5, skin: 'two' } },
    { p: 'in_gas_globes', at: [4.35, 0, 0.55], deg: 90, o: { r: 0.5 } },
    { p: 'in_pegs', wall: ['right', -1.2, 1.55], o: { n: 3, of: 'aprons', boots: false } },
    { p: 'in_rug', at: [0.4, 0, -1.55], o: { w: 3.2, d: 1.1, kind: 'dots', a: 'one', b: 'snow' } },
    { p: 'in_pendant', at: [2.6, 0, -1.2], o: { skin: 'one', drop: 0.7, power: 1.5 } },
    { p: 'in_pendant', at: [-3.1, 0, 0], o: { skin: 'one', drop: 0.7, power: 1.5 } },
  ],
};
export default room;
