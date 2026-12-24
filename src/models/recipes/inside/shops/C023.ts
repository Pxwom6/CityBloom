import { count, piece, pick, size, skin } from '../../../../inside/furniture';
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
  facing,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import { around, bow, chefHat, disc, eyes, facing2, flat, folk, matt, satin, shiny, tillOn } from './_folk';

/** The food hall: under glass and green iron, a tap of noodles, a pizza out of reach, and a queue with eight arms. */

/** What is on a plate, or a tray: its zero on the plate. */
type Dish = 'burger' | 'soup' | 'cake' | 'pie' | 'salad' | 'ice' | 'fries';
function dish(m: RoomMaker, d: Dish, s = 1): void {
  m.at({ scale: s }, () => {
    if (d === 'burger') {
      m.part(
        'crust',
        (t) => {
          lathe(t, [p(0, 0), p(0.13, 0), p(0.135, 0.045)], 9);
          lathe(t, [p(0.14, 0.11), p(0.135, 0.16), p(0.08, 0.215), p(0, 0.225)], 9);
        },
        satin,
      );
      m.part('leaf', (t) => lathe(t, [p(0.11, 0.045), p(0.16, 0.06), p(0.11, 0.075)], 9), satin);
      m.part('cocoa', (t) => lathe(t, [p(0.13, 0.07), p(0.14, 0.09), p(0.13, 0.11)], 9), satin);
    } else if (d === 'soup') {
      m.part(
        'blue',
        (t) => lathe(t, [p(0.05, 0), p(0.13, 0.06), p(0.155, 0.12), p(0.14, 0.12), p(0.1, 0.08)], 9),
        shiny,
      );
      m.part('marigold', (t) => disc(t, 0, 0.1, 0, 0.135, 9), shiny);
    } else if (d === 'cake') {
      m.part('flamingo', (t) => drum(t, 0, 0, 0, 0.13, 0.13, 10, 0.02), shiny);
      m.part(
        'snow',
        (t) => {
          around(5, (c, q) => ball(t, c * 0.1, 0.135, q * 0.1, 0.032, 1, 6, 3));
        },
        satin,
      );
      m.part('red', (t) => ball(t, 0, 0.16, 0, 0.035, 1, 6, 3), shiny);
    } else if (d === 'pie') {
      m.part(
        'crust',
        (t) => {
          lathe(t, [p(0.1, 0), p(0.155, 0.08), p(0.13, 0.1), p(0, 0.14)], 9);
        },
        satin,
      );
      m.part('red', (t) => around(4, (c, q) => ball(t, c * 0.06, 0.125, q * 0.06, 0.025, 0.6, 6, 3)), shiny);
    } else if (d === 'salad') {
      m.part('larch', (t) => lathe(t, [p(0.05, 0), p(0.14, 0.09), p(0.12, 0.09)], 9), satin);
      m.part(
        'meadow',
        (t) => around(6, (c, q, i) => ball(t, c * 0.07, 0.1 + (i % 2) * 0.03, q * 0.07, 0.06, 0.8, 6, 4)),
        matt,
      );
      m.part('tomato', (t) => around(3, (c, q) => ball(t, c * 0.06, 0.16, q * 0.06, 0.03, 1, 6, 4)), shiny);
    } else if (d === 'fries') {
      m.part('tomato', (t) => lathe(t, [p(0.05, 0), p(0.09, 0.14)], 8), satin);
      m.part(
        'sunflower',
        (t) => {
          for (let i = 0; i < 7; i++) {
            const [x, z] = [(speck(i, 3) - 0.5) * 0.13, (speck(i, 6) - 0.5) * 0.11];
            pipe(t, [v(x * 0.6, 0.06, z * 0.6), v(x * 1.3, 0.2 + speck(i, 9) * 0.08, z * 1.3)], 0.014, 4);
          }
        },
        satin,
      );
    } else {
      m.part(
        'shopglass',
        (t) => lathe(t, [p(0.06, 0), p(0.02, 0.02), p(0.02, 0.06), p(0.09, 0.16)], 9),
        shiny,
      );
      for (const [c, x, y, z] of [
        ['flamingo', -0.045, 0.19, 0],
        ['butter', 0.045, 0.19, 0.01],
        ['mintice', 0, 0.26, 0],
      ] as const)
        m.part(c, (t) => ball(t, x, y, z, 0.062, 1, 8, 5), satin);
    }
  });
}

/** Noodles, on tap: down from the ceiling, into a bowl to swim in. */
export const noodles = piece({
  id: 'in_c023_noodles',
  name: 'Noodles from the ceiling',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('Bowl', 1.05, 0.7, 1.6, 0.05), h: size('The tap’s height', 4.1, 2.5, 6, 0.1) },
  build(o, m) {
    const { r, h } = o;
    m.part(
      'red',
      (t) =>
        lathe(
          t,
          [
            p(0.4 * r, 0),
            p(0.44 * r, 0.12),
            p(0.52 * r, 0.14),
            p(0.86 * r, 0.42),
            p(r, 0.82),
            p(r * 1.02, 0.87),
            p(r * 0.96, 0.87),
            p(r * 0.82, 0.5),
          ],
          30,
        ),
      { gloss: 1, crease: 30 },
    );
    m.part(
      'cream2',
      (t) => {
        lathe(t, [p(r * 0.955, 0.66), p(r * 0.995, 0.77)], 24);
      },
      shiny,
    );
    m.part('marigold', (t) => disc(t, 0, 0.72, 0, r * 0.93, 28), { gloss: 1, crease: 0 });
    // Coils of it, and what has gone in with it.
    m.part(
      'butter',
      (t) => {
        for (let i = 0; i < 8; i++) {
          const a = i * 0.7;
          const [x, z, q] = [cos(a) * r * 0.42, sin(a) * r * 0.42, r * (0.24 + (i % 3) * 0.05)];
          pipe(
            t,
            Array.from({ length: 11 }, (_, k) =>
              v(
                x + cos((k / 10) * 6.283 + i) * q,
                0.75 + (i % 3) * 0.025 + sin(k * 1.9) * 0.02,
                z + sin((k / 10) * 6.283 + i) * q,
              ),
            ),
            0.032,
            4,
          );
        }
      },
      satin,
    );
    m.part(
      'snow',
      (t) => {
        for (const a of [-2.3, -0.7]) {
          ball(t, cos(a) * r * 0.68, 0.76, sin(a) * r * 0.68, 0.17, 0.4, 12, 5);
        }
      },
      shiny,
    );
    m.part(
      'sunflower',
      (t) => {
        for (const a of [-2.3, -0.7]) ball(t, cos(a) * r * 0.68, 0.8, sin(a) * r * 0.68, 0.085, 0.6, 9, 4);
      },
      shiny,
    );
    m.part(
      'leaf',
      (t) => {
        for (let i = 0; i < 8; i++) {
          const a = i * 2.4;
          const q = r * (0.5 + speck(i, 2) * 0.35);
          pipe(t, [v(cos(a) * q, 0.77, sin(a) * q), v(cos(a) * q + 0.05, 0.79, sin(a) * q)], 0.03, 6);
        }
      },
      satin,
    );
    // The tap.
    m.part(
      'copper',
      (t) => {
        lathe(t, [p(0.24, h - 0.34), p(0.3, h - 0.2), p(0.18, h - 0.1), p(0.15, h + 0.3), p(0, h + 0.3)], 16);
        lathe(t, [p(0, h - 0.3), p(0.22, h - 0.3), p(0.24, h - 0.34)], 16);
        pipe(t, [v(0.1, h - 0.02, 0), v(0.42, h - 0.02, 0)], 0.05, 8);
      },
      shiny,
    );
    m.toy(
      {
        name: 'noodles',
        on: true,
        sound: 'glug',
        says: [
          'Say when.',
          'It’s one noodle. We’ve never found the end.',
          'Who left the noodles running?',
          'Today’s soup: yesterday’s soup, and noodles.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [1, 0, 0], at: [0.42, h - 0.02, 0], rate: 0.25 }, () =>
          m.part(
            'tomato',
            (t) => {
              around(4, (c, s) =>
                pipe(t, [v(0.44, h - 0.02, 0), v(0.44, h - 0.02 + c * 0.17, s * 0.17)], [0.03, 0.045], 6),
              );
              ball(t, 0.44, h - 0.02, 0, 0.06, 1, 8, 5);
            },
            shiny,
          ),
        );
        for (let i = 0; i < 8; i++) {
          const a = i * 2.4;
          const q = 0.03 + (i % 3) * 0.065;
          const [x, z] = [cos(a) * q, sin(a) * q];
          m.move(
            {
              k: 'bob',
              way: [cos(a + 1) * 0.05, 0, sin(a + 1) * 0.05],
              every: 0.8 + (i % 4) * 0.17,
              phase: i * 0.21,
            },
            () =>
              m.part(
                i % 3 ? 'butter' : 'cream2',
                (t) => {
                  const n = 6;
                  pipe(
                    t,
                    Array.from({ length: n + 1 }, (_, k) =>
                      v(
                        x * (1 + k * 0.1) + sin(k * 1.5 + i) * 0.035,
                        h - 0.28 - ((h - 1.06) * k) / n,
                        z * (1 + k * 0.1) + cos(k * 1.3 + i) * 0.035,
                      ),
                    ),
                    0.028,
                    4,
                  );
                },
                satin,
              ),
          );
        }
        m.move({ k: 'bob', way: [0, 0.03, 0], every: 0.5 }, () =>
          m.part('butter', (t) => ball(t, 0, 0.76, 0, 0.42, 0.42, 16, 6), satin),
        );
      },
    );
    // Chopsticks, two people long; and somebody holding on.
    m.part(
      'oak',
      (t) => {
        for (const s of [0, 1])
          pipe(
            t,
            [v(-0.42 * r, 0.62, -0.25 + s * 0.2), v(-1.32 * r, 2.1 + s * 0.08, -0.42 + s * 0.34)],
            [0.035, 0.06],
            8,
          );
      },
      satin,
    );
    m.part(
      'tomato',
      (t) => {
        for (const s of [0, 1])
          pipe(
            t,
            [v(-1.2 * r, 1.9 + s * 0.08, -0.4 + s * 0.32), v(-1.32 * r, 2.1 + s * 0.08, -0.42 + s * 0.34)],
            [0.062, 0.064],
            8,
          );
      },
      shiny,
    );
    m.toy(
      {
        name: 'swimmer',
        kind: 'once',
        secs: 2.6,
        sound: 'splash',
        says: [
          'Come in! It’s lovely and savoury.',
          'He fell in on Monday. He’s stopped shouting.',
          'Two lengths before lunch. Lunch is the pool.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 1.1 }, () =>
          m.at({ at: [0.52 * r, 0.42, -0.5 * r], deg: 25, scale: 0.72 }, () => {
            folk(m, {
              c: 'mist',
              belly: 'snow',
              ear: 'round',
              inner: 'icing',
              muzzle: 'snow',
              arms: 'up',
              head: () => {
                m.part('blue', (t) => dome(t, 0, 0.06, 0, 0.222, 0.19, 14, 4), satin);
                m.part('snow', (t) => lathe(t, [p(0.226, 0.06), p(0.222, 0.1)], 14), satin);
              },
            });
            m.part(
              'tomato',
              (t) =>
                pipe(
                  t,
                  Array.from({ length: 15 }, (_, i) =>
                    v(cos((i / 14) * 6.283) * 0.3, 0.42, sin((i / 14) * 6.283) * 0.3),
                  ),
                  0.085,
                  8,
                ),
              shiny,
            );
            m.part(
              'snow',
              (t) => around(4, (c, s) => ball(t, c * 0.3, 0.42, s * 0.3, 0.092, 1, 8, 5), 0.6, 6.9),
              shiny,
            );
          }),
        ),
    );
    m.solidRound(0, 0, r * 0.98, 1);
    m.place([0.15, 0, -r - 0.5], 'shop', 'stand', 180);
  },
});

/** A stall made of what it sells: the burger. */
export const burger = piece({
  id: 'in_c023_burger',
  name: 'Burger stall',
  shelf: 'shop',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How wide', 1.15, 0.8, 1.6, 0.05) },
  build(o, m) {
    const { r } = o;
    m.part(
      'crust',
      (t) => {
        lathe(t, [p(r * 0.9, 0), p(r, 0.1), p(r * 1.02, 0.42), p(r * 0.97, 0.5)], 24);
      },
      { gloss: 0.5, crease: 24 },
    );
    m.part(
      'cocoa',
      (t) => lathe(t, [p(r * 0.98, 0.5), p(r * 1.05, 0.56), p(r * 1.05, 0.68), p(r * 0.98, 0.74)], 24),
      satin,
    );
    m.part(
      'sunflower',
      (t) => {
        around(6, (c, s) =>
          facing(
            t,
            [
              v(c * r * 1.055 - s * 0.24, 0.74, s * r * 1.055 + c * 0.24),
              v(c * r * 1.055 + s * 0.24, 0.74, s * r * 1.055 - c * 0.24),
              v(c * r * 1.075, 0.5, s * r * 1.075),
            ],
            [c, 0, s],
          ),
        );
        lathe(t, [p(r * 1.07, 0.735), p(r * 1.07, 0.76), p(r * 0.7, 0.76)], 24);
      },
      shiny,
    );
    m.part(
      'leaf',
      (t) => {
        const n = 26;
        for (let i = 0; i < n; i++) {
          const [a, b] = [(i / n) * 6.28318, ((i + 1) / n) * 6.28318];
          const at = (k: number, an: number, q: number) =>
            v(cos(an) * r * q, 0.8 + (k % 2 ? 0.045 : -0.03), sin(an) * r * q);
          facing2(t, [
            v(cos(a) * r * 0.92, 0.8, sin(a) * r * 0.92),
            v(cos(b) * r * 0.92, 0.8, sin(b) * r * 0.92),
            at(i + 1, b, 1.14),
            at(i, a, 1.14),
          ]);
        }
      },
      { gloss: 0.4 },
    );
    // The top it is served on, with room for one inside.
    m.part(
      'tomato',
      (t) => {
        lathe(
          t,
          [p(r * 0.99, 0.81), p(r * 1.02, 0.85), p(r * 0.99, 0.9), p(r * 0.62, 0.9), p(r * 0.6, 0.81)],
          24,
        );
      },
      shiny,
    );
    m.part('walnut', (t) => lathe(t, [p(r * 0.6, 0.86), p(r * 0.6, 0.02)], 20), matt);
    // Sauce bottles hold the bun up.
    for (const [a, c] of [
      [-2.55, 'red'],
      [-0.6, 'sunflower'],
      [1.57, 'leaf'],
    ] as const)
      m.part(
        c,
        (t) => {
          const [x, z] = [cos(a) * r * 0.84, sin(a) * r * 0.84];
          lathe(t, [p(0.11, 0.9), p(0.115, 1.4), p(0.05, 1.52), p(0.035, 1.75), p(0, 1.76)], 12, x, z);
        },
        shiny,
      );
    m.toy(
      {
        name: 'bun',
        kind: 'once',
        secs: 2.4,
        sound: 'boing',
        says: [
          'Do you want fries? We can’t reach them.',
          'It’s the roof. Don’t eat the roof.',
          'No onions. They made the till cry.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, 0.34, 0], time: 0.25 }, () => {
          m.part(
            'crust',
            (t) =>
              lathe(
                t,
                [
                  p(r * 0.5, 1.72),
                  p(r * 1.02, 1.72),
                  p(r * 1.1, 1.8),
                  p(r * 1.06, 2.0),
                  p(r * 0.86, 2.28),
                  p(r * 0.5, 2.46),
                  p(0, 2.52),
                ],
                24,
              ),
            { gloss: 0.6, crease: 30 },
          );
          m.part(
            'cream2',
            (t) => {
              lathe(t, [p(0, 1.735), p(r * 0.52, 1.725)], 20);
              for (let i = 0; i < 17; i++) {
                const a = i * 2.4;
                const q = 0.12 + (i / 17) * 0.8;
                const y = 2.53 - q * q * 0.42;
                ball(t, cos(a) * r * q, y, sin(a) * r * q, 0.045, 0.6, 5, 3);
              }
            },
            matt,
          );
        }),
    );
    m.at({ at: [-r * 0.5, 0.9, -r * 0.62], deg: -20 }, () =>
      tillOn(
        m,
        'teal',
        ['Ker-ching. That’s one burger, or four dollars.', 'One burger. Do you want to sit in it or on it?'],
        0.95,
      ),
    );
    m.at({ at: [0.02, 0.9, -r * 0.82] }, () => dish(m, 'burger', 1.05));
    m.at({ at: [0.36, 0.9, -r * 0.72] }, () => dish(m, 'fries', 1.05));
    m.solidRound(0, 0, r * 1.02, 0.9);
    m.place([0, 0.02, 0.05], 'serve', 'serve', 0);
    m.place([0, 0, -r - 0.42], 'shop', 'stand', 180);
  },
});

/** The pizza oven, its cook, and the pizza, which has rather got away from him. */
export const pizza = piece({
  id: 'in_c023_pizza',
  name: 'Pizza that went up',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { up: size('How high it goes', 2.9, 1.8, 4.5, 0.1) },
  build(o, m) {
    // The oven: a brick beehive with a grin of fire.
    m.at({ at: [0.75, 0, -0.95] }, () => {
      m.part(
        'brick',
        (t) => {
          drum(t, 0, 0, 0, 0.78, 0.86, 18, 0.02);
        },
        matt,
      );
      m.part(
        'snow',
        (t) => {
          drum(t, 0, 0, 0.78, 0.86, 0.92, 18, 0.02);
          lathe(
            t,
            [p(0.82, 0.86), p(0.84, 1.1), p(0.74, 1.46), p(0.46, 1.74), p(0.16, 1.84), p(0, 1.84)],
            18,
          );
        },
        matt,
      );
      m.part(
        'tomato',
        (t) => {
          lathe(t, [p(0.17, 1.8), p(0.15, 2.5), p(0.22, 2.52), p(0.22, 2.62), p(0, 2.62)], 12);
        },
        satin,
      );
      m.part(
        'ink',
        (t) =>
          facing(
            t,
            [
              ...Array.from({ length: 11 }, (_, i) =>
                v(cos((i / 10) * 3.1416) * 0.42, 1.02 + sin((i / 10) * 3.1416) * 0.36, -0.875),
              ),
              v(-0.42, 0.88, -0.875),
              v(0.42, 0.88, -0.875),
            ],
            [0, 0, -1],
          ),
        flat,
      );
      m.part(
        'brick',
        (t) => {
          for (let i = 0; i < 7; i++) {
            const a = (i / 6) * 3.1416;
            const [x, y] = [cos(a) * 0.48, 1.0 + sin(a) * 0.43];
            box(t, x - 0.08, x + 0.08, y - 0.08, y + 0.08, -0.95, -0.76, ['z+']);
          }
        },
        matt,
      );
      for (let i = 0; i < 5; i++)
        m.move(
          { k: 'flicker', at: [-0.26 + i * 0.13, 0.9, -0.89], by: 0.35, rate: 4 + i, rise: true } as never,
          () =>
            m.part(
              i % 2 ? 'neonyellow' : 'marigold',
              (t) => {
                const x = -0.26 + i * 0.13;
                board(
                  t,
                  [
                    p(x - 0.075, 0.9),
                    p(x + 0.075, 0.9),
                    p(x + 0.05, 1.03),
                    p(x, 1.2 + (i % 2) * 0.06),
                    p(x - 0.05, 1.03),
                  ],
                  -0.89 - i * 0.004,
                  0.01,
                );
              },
              { glow: 1, casts: false },
            ),
        );
      m.lamp([0, 0.45, -1.95], 'marigold', 0.9, 3);
    });
    // The table he works at.
    m.part('teal', (t) => soft(t, -1.75, -0.35, 0, 0.8, -1.5, -0.85, 0.03), satin);
    m.part('snow', (t) => soft(t, -1.8, -0.3, 0.8, 0.87, -1.55, -0.8, 0.02), shiny);
    m.part(
      'cream2',
      (t) => {
        ball(t, -1.5, 0.92, -1.2, 0.12, 0.7, 10, 5);
        ball(t, -1.26, 0.9, -1.34, 0.1, 0.7, 10, 5);
      },
      matt,
    );
    m.part(
      'red',
      (t) => {
        drum(t, -0.55, -1.32, 0.87, 1.06, 0.09, 12, 0.015);
      },
      shiny,
    );
    m.part(
      'leaf',
      (t) => {
        for (let i = 0; i < 4; i++) ball(t, -0.86 + i * 0.05, 0.9, -1.36 + (i % 2) * 0.06, 0.045, 0.5, 6, 3);
      },
      matt,
    );
    m.toy(
      {
        name: 'pizza',
        on: true,
        sound: 'whee',
        says: [
          'It’ll come down. It came down last year.',
          'Extra high, was it? Extra HIGH.',
          'Don’t look at it. It only shows off.',
          'That one’s a Margherita. She’s a bit of a one.',
        ],
      },
      () => {
        m.at({ at: [-1.05, 0, -0.42], scale: 1.32 }, () => {
          folk(m, {
            c: 'ginger',
            belly: 'snow',
            ear: 'cat',
            inner: 'cream2',
            muzzle: 'snow',
            arms: 'up',
            tail: 'long',
            nods: { k: 'swing', axis: [1, 0, 0], at: [0, 0.55, 0], by: 0.1, every: 0.8 },
            head: () => chefHat(m, 0.17),
            body: () => {
              m.part(
                'snow',
                (t) =>
                  board(
                    t,
                    [p(-0.13, 0.42), p(0.13, 0.42), p(0.18, 0.08), p(-0.18, 0.08)],
                    -0.235,
                    0.05,
                    0.01,
                  ),
                matt,
              );
              m.at({ at: [0, 0.5, -0.16] }, () => bow(m, 'tomato', 0.24, 0));
            },
          });
        });
        const y = o.up;
        m.move({ k: 'bob', way: [0, 0.34, 0], every: 1.15 }, () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [-1.05, 0, -0.5], rate: 1.1 }, () =>
            m.at({ at: [-1.05, y, -0.5], tip: 8, lean: -14 }, () => {
              m.part(
                'crust',
                (t) => {
                  lathe(t, [p(0, -0.025), p(0.52, -0.02), p(0.6, 0.01), p(0.59, 0.06), p(0.52, 0.045)], 18);
                },
                satin,
              );
              m.part(
                'tomato',
                (t) => {
                  disc(t, 0, 0.046, 0, 0.53, 20);
                },
                satin,
              );
              m.part(
                'butter',
                (t) => {
                  for (let i = 0; i < 9; i++) {
                    const a = i * 2.4;
                    disc(
                      t,
                      cos(a) * (0.12 + i * 0.036),
                      0.052 + i * 0.0008,
                      sin(a) * (0.12 + i * 0.036),
                      0.11,
                      9,
                    );
                  }
                },
                satin,
              );
              m.part(
                'red',
                (t) => {
                  for (let i = 0; i < 7; i++) {
                    const a = i * 0.8976;
                    drum(t, cos(a) * 0.36, sin(a) * 0.36, 0.055, 0.075, 0.065, 9, 0.005);
                  }
                },
                shiny,
              );
              m.part(
                'leaf',
                (t) => {
                  for (let i = 0; i < 4; i++) {
                    const a = i * 1.57 + 0.4;
                    ball(t, cos(a) * 0.17, 0.07, sin(a) * 0.17, 0.05, 0.4, 6, 3);
                  }
                },
                satin,
              );
              // A string of cheese, going round after it.
              m.part(
                'butter',
                (t) => {
                  for (const a of [0.4, 2.6, 4.4])
                    pipe(
                      t,
                      bend(
                        [cos(a) * 0.5, 0.01, sin(a) * 0.5],
                        [cos(a) * 0.58, -0.12, sin(a) * 0.58],
                        [cos(a) * 0.62, -0.24, sin(a) * 0.62],
                        4,
                      ),
                      [0.03, 0.02, 0.016, 0.026],
                      5,
                    );
                },
                satin,
              );
            }),
          ),
        );
      },
    );
    m.solidRound(0.75, -0.95, 0.88, 2.2);
    m.solid(-1.8, -0.3, -1.55, -0.22, 0.87);
    m.place([-0.15, 0, -2.0], 'shop', 'stand', 175);
  },
});

/** Next, please. Next, please. Next, please. Next, please. */
export const octopus = piece({
  id: 'in_c023_octopus',
  name: 'Octopus with four trays',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('plum') },
  build(o, m) {
    m.toy(
      {
        name: 'octopus',
        kind: 'once',
        secs: 3.2,
        sound: 'pop',
        says: [
          'No, no, I’ve got it. I’ve got it. I’ve got it. I’ve got it.',
          'It’s all for me. Is that a problem?',
          'Could you get the door? I’m only an octopus.',
          'I’d like a tray, please.',
        ],
      },
      () => {
        const C = o.skin;
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 1.4 }, () => {
          m.part(
            C,
            (t) => {
              lathe(
                t,
                [
                  p(0.2, 0.32),
                  p(0.27, 0.5),
                  p(0.24, 0.66),
                  p(0.33, 0.86),
                  p(0.37, 1.1),
                  p(0.3, 1.36),
                  p(0.14, 1.5),
                  p(0, 1.52),
                ],
                18,
              );
            },
            { gloss: 0.7, crease: 40 },
          );
          m.part(
            `${C}+`,
            (t) => {
              for (const [x, y, z, r] of [
                [0.2, 1.36, -0.12, 0.06],
                [-0.1, 1.45, -0.12, 0.045],
                [-0.26, 1.28, -0.14, 0.05],
                [0.06, 1.42, 0.2, 0.06],
              ] as const)
                ball(t, x, y, z, r, 0.6, 7, 3);
            },
            satin,
          );
          eyes(m, 0, 1.06, -0.33, 0.14, 0.075);
          m.part(
            'ink',
            (t) => pipe(t, bend([-0.08, 0.86, -0.335], [0, 0.8, -0.36], [0.08, 0.86, -0.335], 5), 0.014, 5),
            shiny,
          );
          m.at({ at: [0, 0.66, -0.25] }, () => bow(m, 'sunflower', 0.3, 0));
        });
        // Four to stand on.
        m.part(
          C,
          (t) => {
            for (const a of [-2.6, -0.55, 0.55, 2.6]) {
              const [c, s] = [cos(a), sin(a)];
              pipe(
                t,
                [
                  v(c * 0.12, 0.42, s * 0.12),
                  v(c * 0.3, 0.16, s * 0.3),
                  v(c * 0.46, 0.06, s * 0.46),
                  v(c * 0.6, 0.07, s * 0.56),
                  v(c * 0.62, 0.2, s * 0.6),
                ],
                [0.13, 0.11, 0.08, 0.055, 0.025],
                7,
              );
            }
          },
          { gloss: 0.7 },
        );
        // And four to carry with.
        const trays: [V3, Dish, Dish, string][] = [
          [[-0.86, 1.0, -0.4], 'burger', 'fries', 'teal'],
          [[0.86, 1.05, -0.4], 'soup', 'pie', 'tomato'],
          [[-0.66, 1.72, 0.25], 'cake', 'ice', 'sunflower'],
          [[0.66, 1.8, 0.25], 'salad', 'cake', 'blue'],
        ];
        trays.forEach(([at, a, b, c], i) =>
          m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.9 + i * 0.17, phase: i * 0.25 }, () => {
            const [x, y, z] = at;
            const s = x < 0 ? -1 : 1;
            m.part(
              C,
              (t) => {
                pipe(
                  t,
                  bend(
                    [s * 0.16, 0.62, z * 0.3],
                    [s * 0.78, 0.42 + (y > 1.5 ? 0.35 : 0), z * 0.8],
                    [x, y - 0.05, z],
                    6,
                  ),
                  [0.115, 0.1, 0.085, 0.07, 0.055, 0.045, 0.04],
                  7,
                );
                ball(t, x, y - 0.045, z, 0.075, 0.5, 8, 4);
              },
              { gloss: 0.7 },
            );
            m.part(
              c,
              (t) => {
                soft(t, x - 0.3, x + 0.3, y - 0.01, y + 0.02, z - 0.2, z + 0.2, 0.008);
                for (const q of [-1, 1]) {
                  soft(t, x + q * 0.3 - 0.015, x + q * 0.3 + 0.015, y, y + 0.05, z - 0.2, z + 0.2, 0.008);
                  soft(t, x - 0.3, x + 0.3, y, y + 0.05, z + q * 0.2 - 0.015, z + q * 0.2 + 0.015, 0.008);
                }
              },
              shiny,
            );
            m.at({ at: [x - 0.13, y + 0.02, z] }, () => dish(m, a, 0.92));
            m.at({ at: [x + 0.14, y + 0.02, z] }, () => dish(m, b, 0.92));
          }),
        );
      },
    );
  },
});

/** The long table, laid, with stools like bottle tops. */
export const table = piece({
  id: 'in_c023_table',
  name: 'Long table',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { n: count('Each side', 3, 1, 5), skin: skin('sunflower') },
  build(o, m) {
    const w = o.n * 0.82;
    m.part(
      'oak',
      (t) => {
        soft(t, -w / 2, w / 2, 0.7, 0.78, -0.4, 0.4, 0.03);
      },
      satin,
    );
    m.part(
      'green',
      (t) => {
        for (const s of [-1, 1]) {
          pipe(t, [v(s * (w / 2 - 0.3), 0.72, 0), v(s * (w / 2 - 0.3), 0.06, 0)], 0.05, 8);
          soft(t, s * (w / 2 - 0.3) - 0.07, s * (w / 2 - 0.3) + 0.07, 0, 0.07, -0.32, 0.32, 0.02);
        }
        pipe(t, [v(-w / 2 + 0.3, 0.3, 0), v(w / 2 - 0.3, 0.3, 0)], 0.03, 6);
      },
      satin,
    );
    const what: Dish[] = ['soup', 'pie', 'salad', 'burger', 'cake', 'fries', 'ice', 'soup', 'pie', 'cake'];
    for (let i = 0; i < o.n; i++)
      for (const s of [-1, 1]) {
        const x = (i + 0.5 - o.n / 2) * 0.82;
        m.part(
          'green',
          (t) => {
            drum(t, x, s * 0.72, 0, 0.03, 0.15, 9, 0.008);
            pipe(t, [v(x, 0.02, s * 0.72), v(x, 0.44, s * 0.72)], 0.035, 7);
          },
          satin,
        );
        m.part(o.skin, (t) => drum(t, x, s * 0.72, 0.43, 0.5, 0.2, 10, 0.025), shiny);
        m.part(
          'snow',
          (t) => {
            lathe(
              t,
              [p(0, 0.782), p(0.12, 0.784), p(0.17, 0.8), p(0.16, 0.806), p(0.11, 0.793), p(0, 0.792)],
              10,
              x,
              s * 0.22,
            );
          },
          shiny,
        );
        m.at({ at: [x, 0.79, s * 0.22] }, () => dish(m, what[(i * 2 + (s > 0 ? 1 : 0)) % 10]!, 0.85));
        m.place([x, 0.51, s * 0.7], 'eat', 'sit', s < 0 ? 180 : 0);
        m.solidRound(x, s * 0.72, 0.18, 0.5);
      }
    m.toy(
      {
        name: 'salt',
        kind: 'once',
        secs: 1.4,
        sound: 'scratch',
        says: ['Pass the salt. No, further. No, further.', 'Is anybody sitting here? You are. Right.'],
      },
      () =>
        m.move({ k: 'ride', way: [w * 0.3, 0, 0], every: 0.7, phase: 0 }, () => {
          m.part('snow', (t) => drum(t, -w * 0.15, 0, 0.78, 0.92, 0.045, 10, 0.01), shiny);
          m.part('chrome', (t) => dome(t, -w * 0.15, 0.92, 0, 0.045, 0.035, 9, 3), shiny);
        }),
    );
    m.solid(-w / 2, w / 2, -0.4, 0.4, 0.78);
  },
});

/** Green iron along the top of a wall: columns, arches between, a lamp under each. */
export const iron = piece({
  id: 'in_c023_iron',
  name: 'Iron arches',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 7.8, 2, 14, 0.1),
    h: size('Height', 4.4, 2.5, 6, 0.1),
    n: count('Bays', 3, 1, 6),
    skin: skin('green'),
  },
  build(o, m) {
    const s = o.w / o.n;
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i <= o.n; i++) {
          const x = Math.max(-o.w / 2 + 0.1, Math.min(o.w / 2 - 0.1, i * s - o.w / 2));
          soft(t, x - 0.09, x + 0.09, 0, o.h - 0.05, -0.12, 0, 0.02);
          soft(t, x - 0.14, x + 0.14, 0, 0.35, -0.16, 0, 0.02);
          soft(t, x - 0.14, x + 0.14, o.h - 1.12, o.h - 1.0, -0.16, 0, 0.02);
        }
        for (let i = 0; i < o.n; i++) {
          const c = (i + 0.5) * s - o.w / 2;
          pipe(
            t,
            Array.from({ length: 11 }, (_, k) =>
              v(
                c + cos((k / 10) * 3.1416) * (s / 2 - 0.08),
                o.h - 1.02 + sin((k / 10) * 3.1416) * 0.78,
                -0.07,
              ),
            ),
            0.05,
            5,
          );
          for (const q of [-1, 1])
            pipe(
              t,
              Array.from({ length: 7 }, (_, k) =>
                v(
                  c + q * (s / 2 - 0.26) + cos((k / 6) * 6.283) * 0.13,
                  o.h - 0.26 + sin((k / 6) * 6.283) * 0.13,
                  -0.06,
                ),
              ),
              0.025,
              4,
            );
        }
        box(t, -o.w / 2, o.w / 2, o.h - 0.16, o.h - 0.06, -0.1, 0, ['z+']);
      },
      satin,
    );
    m.part(
      'sunflower',
      (t) => {
        for (let i = 0; i <= o.n; i++) {
          const x = Math.max(-o.w / 2 + 0.1, Math.min(o.w / 2 - 0.1, i * s - o.w / 2));
          ball(t, x, o.h - 1.06, -0.17, 0.055, 1, 7, 4);
        }
      },
      shiny,
    );
  },
});

/** Bunting over it all. */
export const bunting = piece({
  id: 'in_c023_bunting',
  name: 'Bunting',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: {
    w: size('Width', 8, 2, 13, 0.1),
    sag: size('How far it hangs', 0.6, 0.1, 2, 0.1),
    way: pick('Kind', ['flags', 'lemons'], 'flags'),
  },
  build(o, m) {
    const n = Math.round(o.w / 0.42);
    const at = (i: number) => {
      const x = i / n - 0.5;
      return v(x * o.w, -0.12 - o.sag * (1 - 4 * x * x), 0);
    };
    m.part('cream2', (t) =>
      pipe(
        t,
        Array.from({ length: n + 1 }, (_, i) => at(i)),
        0.012,
        3,
      ),
    );
    m.toy(
      { name: 'bunting', kind: 'once', secs: 2, sound: 'swish', says: ['Hooray! What for? Lunch.'] },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, -0.4, 0], by: 0.3, every: 0.6 }, () =>
          ['tomato', 'sunflower', 'teal', 'flamingo'].forEach((c, k) =>
            m.part(
              c,
              (t) => {
                for (let i = k; i < n; i += 4) {
                  const [a, b] = [at(i), at(i + 1)];
                  facing2(t, [
                    v(a[0] + 0.03, a[1], 0),
                    v(b[0] - 0.03, b[1], 0),
                    v((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.34, 0),
                  ]);
                }
              },
              { ...matt, crease: 0 },
            ),
          ),
        ),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C023',
  name: 'Food hall',
  w: 11.4,
  d: 7.8,
  h: 4.4,
  floor: 'check',
  paper: 'dado',
  paint: {
    floor: 'peach',
    floor2: 'apricot',
    wall: 'butter',
    wall2: 'mintice',
    trim: 'green',
    one: 'green',
    two: 'tomato',
    three: 'sunflower',
    wood: 'oak',
    metal: 'copper',
  },
  says: [
    'I’ll have what she’s having. All of it. And hers.',
    'Is this the queue? It’s got a lot of elbows.',
    'Don’t look up with your mouth open. Do, actually.',
    'I’ve only come in for a sandwich. That was Tuesday.',
    'Save me a seat! Save me a pie!',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 2, h: 3, top: 'round', glass: true, c: 'teal' },
    { kind: 'window', wall: 'front', along: 3.7, w: 2.4, h: 2, up: 0.7, c: 'green' },
    { kind: 'window', wall: 'front', along: -3.7, w: 2.4, h: 2, up: 0.7, c: 'green' },
    {
      kind: 'window',
      wall: 'back',
      along: 0,
      w: 2.8,
      h: 1.9,
      up: 1.7,
      top: 'arch',
      bars: 'grid',
      c: 'green',
    },
    {
      kind: 'window',
      wall: 'back',
      along: 3.7,
      w: 2.4,
      h: 1.7,
      up: 1.9,
      top: 'arch',
      bars: 'cross',
      c: 'green',
    },
    {
      kind: 'window',
      wall: 'back',
      along: -3.7,
      w: 2.4,
      h: 1.7,
      up: 1.9,
      top: 'arch',
      bars: 'cross',
      c: 'green',
    },
    {
      kind: 'window',
      wall: 'right',
      along: 0,
      w: 1.8,
      h: 1.9,
      up: 1.5,
      top: 'round',
      bars: 'cross',
      c: 'green',
    },
    {
      kind: 'window',
      wall: 'left',
      along: 0,
      w: 1.8,
      h: 1.9,
      up: 1.5,
      top: 'round',
      bars: 'cross',
      c: 'green',
    },
  ],
  pieces: [
    { p: 'in_c023_iron', wall: ['back', 0], o: { w: 11.4, h: 4.4, n: 3 } },
    { p: 'in_c023_iron', wall: ['left', 0], o: { w: 7.7, h: 4.4, n: 2 } },
    { p: 'in_c023_iron', wall: ['right', 0], o: { w: 7.7, h: 4.4, n: 2 } },
    { p: 'in_c023_noodles', at: [0.2, 0, 1.0], o: { r: 1.1, h: 4.0 } },
    { p: 'in_c023_burger', at: [3.95, 0, 1.6], o: { r: 1.1 } },
    { p: 'in_c023_pizza', wall: ['back', 3.55], o: { up: 2.9 } },
    { p: 'in_c023_octopus', at: [2.4, 0, -0.95], deg: 28 },
    { p: 'in_c023_table', at: [-3.2, 0, -1.9], deg: 6, o: { n: 3 } },
    { p: 'in_c023_table', at: [4.05, 0, -2.4], deg: -4, o: { n: 2, skin: 'tomato' } },
    { p: 'in_c023_bunting', at: [0, 0, -0.4], o: { w: 11, sag: 0.5 } },
    { p: 'in_pendant', at: [2.6, 0, 0.6], o: { kind: 'bell', skin: 'green', drop: 0.9, power: 1.3 } },
    { p: 'in_pendant', at: [-2.4, 0, -0.6], o: { kind: 'bell', skin: 'green', drop: 0.9, power: 1.3 } },
  ],
};
export default room;
