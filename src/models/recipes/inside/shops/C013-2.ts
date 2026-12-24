import { good } from '../../../kit/shelves/insideGoods';
import { count, piece, pick, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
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
} from '../../../../inside/shapes';
import { around, eyes, facing2, flat, matt, satin, shiny, tillOn } from './_folk';

/** The fruit shop: slices of sun on the walls, a counter with a bite of summer in it, and nobody touch that orange. */

const FRUIT = {
  orange: ['marigold', 'butter', 'marigold+'],
  lemon: ['sunflower', 'cream2', 'sunflower+'],
  lime: ['leaf', 'cream2', 'slime'],
  pink: ['marigold', 'cream2', 'salmon'],
} as const;
/** A slice, as big as a window, with the light on behind it. */
export const slice = piece({
  id: 'in_c013_2_slice',
  name: 'Slice of citrus',
  shelf: 'lights',
  zero: 'wall',
  params: {
    r: size('Radius', 0.6, 0.25, 1.4, 0.05),
    of: pick('Fruit', ['orange', 'lemon', 'lime', 'pink'], 'orange'),
  },
  build(o, m) {
    const [peel, pith, flesh] = FRUIT[o.of as keyof typeof FRUIT];
    const { r } = o;
    m.part(peel, (t) => board(t, round(30, r), -0.1, 0.1, 0.03), { gloss: 0.7 });
    m.part(pith, (t) => board(t, round(28, r * 0.91), -0.112, 0.02), { ...flat });
    m.toy(
      {
        name: 'slice',
        on: true,
        sound: 'squeak',
        says: ['Good for your cold. Good for the wall.', 'Squirt.', 'It’s ripe at about four.'],
      },
      () => {
        m.part(
          flesh,
          (t) => {
            for (let i = 0; i < 9; i++) {
              const a = (i / 9) * 6.28318;
              const seg: P2[] = [
                p(cos(a) * r * 0.1, sin(a) * r * 0.1),
                ...[-0.27, -0.14, 0, 0.14, 0.27].map((d) => p(cos(a + d) * r * 0.82, sin(a + d) * r * 0.82)),
              ];
              board(t, seg, -0.13, 0.02, 0.008);
            }
          },
          { glow: 0.25, gloss: 0.8, casts: false },
        );
        m.lamp([0, 0, -0.6], flesh, 0.55, 2.8);
      },
    );
  },
});

/** The counter: one slice of watermelon, flat side up. */
export const melon = piece({
  id: 'in_c013_2_melon',
  name: 'Watermelon counter',
  shelf: 'shop',
  zero: 'middle',
  params: { w: size('Width', 2.7, 1.8, 3.6, 0.1) },
  build(o, m) {
    const { w } = o;
    const half = (k: number): P2[] =>
      Array.from({ length: 19 }, (_, i) =>
        p(
          cos(3.14159 + (i / 18) * 3.14159) * (w / 2) * k,
          0.93 + sin(3.14159 + (i / 18) * 3.14159) * 0.9 * k,
        ),
      );
    m.part('leaf-', (t) => board(t, half(1), -0.36, 0.7, 0.03), shiny);
    m.part(
      'lettuce',
      (t) => {
        for (let i = 1; i < 9; i++) {
          const a = 3.14159 + (i / 9) * 3.14159;
          const [c, s] = [cos(a), sin(a)];
          const q = 1.003;
          const d = 0.05;
          facing(
            t,
            [
              v(c * (w / 2) * q - s * d, 0.93 + s * 0.9 * q + c * d, -0.33),
              v(c * (w / 2) * q + s * d, 0.93 + s * 0.9 * q - c * d, -0.33),
              v(c * (w / 2) * q + s * d, 0.93 + s * 0.9 * q - c * d, 0.31),
              v(c * (w / 2) * q - s * d, 0.93 + s * 0.9 * q + c * d, 0.31),
            ],
            [c, s, 0],
          );
        }
      },
      satin,
    );
    m.part('snow', (t) => board(t, half(0.93), -0.375, 0.02), flat);
    m.part('coral', (t) => board(t, half(0.86), -0.39, 0.03, 0.01), { gloss: 0.7 });
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 13; i++) {
          const a = 3.14159 + (((i % 7) + 0.5 + (i > 6 ? 0.5 : 0)) / 7) * 3.14159;
          const q = i > 6 ? 0.42 : 0.66;
          ball(t, cos(a) * (w / 2) * q, 0.93 + sin(a) * 0.9 * q, -0.39, 0.036, 1.5, 7, 4);
        }
      },
      shiny,
    );
    m.part('coral', (t) => soft(t, -w / 2 + 0.05, w / 2 - 0.05, 0.9, 0.95, -0.37, 0.33, 0.015), {
      gloss: 0.7,
    });
    m.part('larch', (t) => {
      for (const s of [-1, 1])
        board(
          t,
          [p(s * w * 0.14, 0), p(s * w * 0.4, 0), p(s * w * 0.36, 0.34), p(s * w * 0.3, 0.12)],
          -0.24,
          0.46,
          0.02,
        );
    });
    m.at({ at: [w / 2 - 0.5, 0.95, 0] }, () =>
      tillOn(m, 'leaf', ['Ker-ching. Five a day. That’s your five.', 'We take cash, cards, and pips.']),
    );
    // The telephone.
    m.at({ at: [-0.42, 0.95, -0.02], deg: -14 }, () => {
      m.part(
        'leaf',
        (t) => {
          soft(t, -0.17, 0.17, 0, 0.1, -0.12, 0.12, 0.03);
          for (const s of [-1, 1]) soft(t, s * 0.1 - 0.025, s * 0.1 + 0.025, 0.08, 0.17, -0.05, 0.05, 0.015);
        },
        shiny,
      );
      m.part(
        'snow',
        (t) => {
          for (let i = 0; i < 9; i++)
            drum(t, -0.05 + (i % 3) * 0.05, -0.08 + Math.floor(i / 3) * 0.045, 0.1, 0.112, 0.017, 6, 0.003);
        },
        satin,
      );
      m.toy(
        {
          name: 'banana phone',
          kind: 'once',
          secs: 3,
          sound: 'ring',
          says: [
            'Ring ring. Hello? …It’s for you. It’s a pear.',
            'We had a melon, but nobody could lift it.',
            'The line’s a bit ripe.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.2, 0], by: 0.16, every: 0.18 }, () => {
            m.part(
              'sunflower',
              (t) =>
                pipe(
                  t,
                  bend([-0.25, 0.3, 0], [0, 0.1, 0], [0.25, 0.3, 0], 7),
                  [0.03, 0.055, 0.066, 0.07, 0.066, 0.055, 0.035, 0.02],
                  8,
                ),
              satin,
            );
            m.part(
              'coffee',
              (t) => {
                ball(t, -0.255, 0.305, 0, 0.026, 1, 6, 3);
                ball(t, 0.255, 0.31, 0, 0.022, 1, 6, 3);
              },
              matt,
            );
          }),
      );
    });
    m.part('ink', (t) =>
      pipe(
        t,
        Array.from({ length: 15 }, (_, i) =>
          v(-0.6 - i * 0.02, 0.98 + cos(i * 1.57) * 0.025, 0.06 + sin(i * 1.57) * 0.025 + i * 0.008),
        ),
        0.009,
        4,
      ),
    );
    m.place([0.1, 0, 0.78], 'serve', 'serve', 0);
    m.place([-0.1, 0, -1.0], 'shop', 'stand', 180);
  },
});

/** Oranges. Twenty-nine of them do as they are told. */
export const pyramid = piece({
  id: 'in_c013_2_pyramid',
  name: 'Oranges, very carefully',
  shelf: 'show',
  zero: 'middle',
  params: { n: count('Along the bottom', 4, 3, 5), r: size('Each', 0.19, 0.1, 0.3, 0.01) },
  build(o, m) {
    const { n, r } = o;
    const w = n * 2 * r + 0.16;
    m.part(
      'larch',
      (t) => {
        soft(t, -w / 2, w / 2, 0.4, 0.5, -w / 2, w / 2, 0.02);
        for (const x of [-1, 1])
          for (const z of [-1, 1])
            soft(
              t,
              x * (w / 2 - 0.08) - 0.05,
              x * (w / 2 - 0.08) + 0.05,
              0,
              0.42,
              z * (w / 2 - 0.08) - 0.05,
              z * (w / 2 - 0.08) + 0.05,
              0.015,
            );
        for (const s of [-1, 1]) {
          soft(t, -w / 2, w / 2, 0.46, 0.6, s * (w / 2 - 0.02) - 0.02, s * (w / 2 - 0.02) + 0.02, 0.01);
          soft(t, s * (w / 2 - 0.02) - 0.02, s * (w / 2 - 0.02) + 0.02, 0.46, 0.6, -w / 2, w / 2, 0.01);
        }
      },
      { gloss: 0.3 },
    );
    m.toy(
      {
        name: 'bottom left orange',
        kind: 'once',
        secs: 3.2,
        sound: 'pop',
        says: [
          'NOT THAT ONE. …Oh. Oh, it’s holding.',
          'Four hours, that took. Four.',
          'Everybody breathe out. Slowly.',
          'We don’t sell oranges. We’ve never dared.',
        ],
      },
      () => {
        for (let j = 0; j < n; j++) {
          const k = n - j;
          const y = 0.5 + r + j * r * 1.42;
          m.move(
            {
              k: 'swing',
              axis: [0.3, 0, 1],
              at: [0, 0.5, 0],
              by: 0.03 + j * 0.025,
              every: 0.5 + j * 0.09,
              phase: j * 0.2,
            },
            () => {
              m.part(
                'marigold',
                (t) => {
                  for (let a = 0; a < k; a++)
                    for (let b = 0; b < k; b++) {
                      if (j > 0 && a > 0 && b > 0 && a < k - 1 && b < k - 1) continue;
                      if (j === 0 && a > 0 && a < k - 1 && b > 0) continue;
                      if (j === 0 && a === k - 1 && b === 0) continue;
                      ball(t, (a - (k - 1) / 2) * 2 * r, y, (b - (k - 1) / 2) * 2 * r, r * 0.99, 1, 9, 6);
                    }
                },
                { gloss: 0.5 },
              );
              m.part(
                'leaf',
                (t) => {
                  for (let a = 0; a < k; a++)
                    ball(
                      t,
                      (a - (k - 1) / 2) * 2 * r,
                      y + r * 0.96,
                      -((k - 1) / 2) * 2 * r,
                      r * 0.16,
                      0.6,
                      5,
                      3,
                    );
                },
                matt,
              );
            },
          );
        }
        const e = ((n - 1) / 2) * 2 * r;
        m.move({ k: 'open', way: [0, 0, -0.07], time: 0.2 }, () => {
          m.part('tomato', (t) => ball(t, e, 0.5 + r, -e, r * 0.99, 1, 11, 7), { gloss: 0.6 });
          eyes(m, e, 0.5 + r * 1.2, -e - r * 0.8, r * 0.36, r * 0.24);
        });
      },
    );
    // And the sign that says so: a finger, crossed out.
    m.at({ at: [w / 2 - 0.12, 0, -w / 2 - 0.16], deg: -12 }, () => {
      m.part('larch', (t) => pipe(t, [v(0, 0, 0), v(0, 0.34, 0)], 0.02, 5));
      m.part('snow', (t) => board(t, round(14, 0.14, 0, 0.42), -0.03, 0.03, 0.006), satin);
      m.part(
        'tomato',
        (t) => {
          pipe(
            t,
            Array.from({ length: 15 }, (_, i) =>
              v(cos((i / 14) * 6.28318) * 0.125, 0.42 + sin((i / 14) * 6.28318) * 0.125, -0.035),
            ),
            0.016,
            5,
          );
          pipe(t, [v(-0.09, 0.33, -0.04), v(0.09, 0.51, -0.04)], 0.015, 5);
        },
        satin,
      );
      m.part('crema', (t) => {
        pipe(t, [v(0, 0.36, -0.034), v(0, 0.49, -0.034)], 0.022, 6);
        ball(t, 0, 0.36, -0.034, 0.045, 1, 7, 4);
      });
    });
    m.place([-w / 2 - 0.45, 0, -0.35], 'look', 'stand', -110);
  },
});

/** A changing room. There is somebody in it. */
export const changing = piece({
  id: 'in_c013_2_changing',
  name: 'Pineapple changing room',
  shelf: 'fun',
  zero: 'back',
  solid: 'round',
  params: {},
  build(_o, m) {
    const z = -0.95;
    const R = 0.9;
    const rad = (y: number) => {
      const k = (y - 1.05) / 1.15;
      return R * Math.sqrt(Math.max(0.12, 1 - k * k * 0.72));
    };
    // The shell, open at the front.
    m.part(
      'marigold',
      (t) => {
        const rows = 8;
        for (let j = 0; j < rows; j++) {
          const [y0, y1] = [(j / rows) * 2.1, ((j + 1) / rows) * 2.1];
          for (let i = 0; i < 18; i++) {
            const [a0, a1] = [-1.5708 + 0.72 + (i / 18) * 4.843, -1.5708 + 0.72 + ((i + 1) / 18) * 4.843];
            const q = (a: number, y: number) => v(cos(a) * rad(y), y, z + sin(a) * rad(y));
            facing2(t, [q(a0, y0), q(a1, y0), q(a1, y1), q(a0, y1)]);
          }
        }
      },
      { gloss: 0.3, crease: 60 },
    );
    m.part(
      'sunflower',
      (t) => {
        for (let j = 0; j < 7; j++)
          for (let i = 0; i < 12; i++) {
            const a = -1.5708 + 0.9 + ((i + (j % 2) * 0.5) / 12) * 4.6;
            const y = 0.24 + j * 0.27;
            if (a > 4.05) continue;
            if (sin(a) > 0.75) continue;
            ball(t, cos(a) * (rad(y) + 0.0), y, z + sin(a) * (rad(y) + 0.0), 0.085, 0.85, 6, 3);
          }
      },
      satin,
    );
    m.part(
      'leaf',
      (t) => {
        for (let j = 0; j < 3; j++)
          around(
            8 - j * 2,
            (c, s, i) => {
              const q = 0.36 - j * 0.12;
              const h = 0.42 + j * 0.2;
              pipe(
                t,
                bend(
                  [c * q * 0.8, 2.06, z + s * q * 0.8],
                  [c * q * 1.1, 2.06 + h * 0.6, z + s * q * 1.1],
                  [c * (q + 0.34 - j * 0.1), 2.1 + h + (i % 2) * 0.06, z + s * (q + 0.34 - j * 0.1)],
                  3,
                ),
                [0.12, 0.1, 0.06, 0.008],
                5,
              );
            },
            j * 0.4,
            j * 0.4 + 6.28318,
          );
        drum(t, 0, z, 2.02, 2.12, 0.42, 14, 0.03);
      },
      satin,
    );
    m.part(
      'coffee',
      (t) =>
        facing(
          t,
          Array.from({ length: 14 }, (_, i) =>
            v(cos((i / 14) * 6.28318) * 0.6, 0.012, z + sin((i / 14) * 6.28318) * 0.6),
          ),
          [0, 1, 0],
        ),
      flat,
    );
    m.toy(
      {
        name: 'changing room',
        kind: 'once',
        secs: 3,
        sound: 'swish',
        says: [
          'DO you mind!',
          'A peel is a very personal thing.',
          'It’s a bit tight under the arms. I haven’t got arms.',
        ],
      },
      () => {
        // The banana within, half out of its peel.
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, z], by: 0.06, every: 0.3 }, () =>
          m.at({ at: [0, 0.05, z + 0.02] }, () => {
            m.part(
              'cream2',
              (t) =>
                pipe(
                  t,
                  [v(0, 0.4, 0), v(0.02, 0.9, 0.02), v(-0.02, 1.3, 0), v(-0.06, 1.46, 0)],
                  [0.2, 0.21, 0.17, 0.07],
                  11,
                ),
              { gloss: 0.3 },
            );
            m.part(
              'sunflower',
              (t) => {
                pipe(t, [v(0, 0, 0), v(0, 0.3, 0), v(0, 0.66, 0)], [0.1, 0.22, 0.24], 11);
                around(
                  4,
                  (c, s) =>
                    pipe(
                      t,
                      bend(
                        [c * 0.2, 0.62, s * 0.2],
                        [c * 0.38, 0.86, s * 0.38],
                        [c * 0.46, 0.4, s * 0.46],
                        5,
                      ),
                      [0.1, 0.11, 0.1, 0.08, 0.05, 0.02],
                      6,
                    ),
                  0.785,
                  0.785 + 6.28318,
                );
              },
              satin,
            );
            eyes(m, -0.02, 1.16, -0.16, 0.075, 0.058);
            m.part('ink', (t) => {
              ball(t, -0.02, 1.0, -0.2, 0.035, 1.2, 8, 4);
              for (const s of [-1, 1])
                pipe(t, [v(-0.02 + s * 0.13, 1.27, -0.17), v(-0.02 + s * 0.05, 1.3, -0.18)], 0.012, 4);
            });
            m.part('coral', (t) => {
              for (const s of [-1, 1]) ball(t, -0.02 + s * 0.14, 1.05, -0.16, 0.035, 0.7, 7, 3);
            });
          }),
        );
        // The curtain, in four folds that go to one side.
        m.part('brass', (t) => pipe(t, [v(-0.66, 1.84, z - 0.62), v(0.66, 1.84, z - 0.62)], 0.024, 6), shiny);
        for (let i = 0; i < 5; i++)
          m.move({ k: 'open', way: [-0.2 * (4 - i) + 0.0, 0, 0], time: 0.35 }, () =>
            m.part(
              i % 2 ? 'snow' : 'tomato',
              (t) =>
                pipe(
                  t,
                  [v(0.48 - i * 0.24, 1.84, z - 0.62), v(0.48 - i * 0.24, 0.16, z - 0.66)],
                  [0.125, 0.14],
                  8,
                ),
              matt,
            ),
          );
      },
    );
    m.solidRound(0, z, 0.92, 2.1);
    m.place([0.35, 0, -2.25], 'look', 'stand', 180);
  },
});

/** An apple, let; and the tenant, with a book. */
export const apple = piece({
  id: 'in_c013_2_apple',
  name: 'Apple with a reader',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.5, 1.6, 0.05), c: skin('tomato') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        o.c,
        (t) =>
          lathe(
            t,
            [
              p(0, 0.05),
              p(0.24, 0),
              p(0.46, 0.22),
              p(0.56, 0.55),
              p(0.5, 0.86),
              p(0.3, 1.0),
              p(0.1, 0.94),
              p(0, 0.86),
            ],
            20,
          ),
        shiny,
      );
      m.part('walnut', (t) =>
        pipe(t, bend([0, 0.86, 0], [0, 1.08, 0], [0.1, 1.24, 0], 4), [0.04, 0.032, 0.03, 0.038], 6),
      );
      m.part(
        'leaf',
        (t) => facing2(t, [v(0.05, 1.08, 0), v(0.18, 1.24, -0.09), v(0.42, 1.3, -0.04), v(0.24, 1.14, 0.07)]),
        satin,
      );
      // Front door, back door.
      m.part(
        'cream2',
        (t) => {
          ball(t, -0.12, 0.6, -0.47, 0.17, 1, 12, 6);
        },
        matt,
      );
      m.part('coffee', (t) => ball(t, -0.12, 0.6, -0.54, 0.125, 1, 11, 6), matt);
      m.toy(
        {
          name: 'worm',
          kind: 'once',
          secs: 3,
          sound: 'match',
          says: [
            'Chapter nine. The core.',
            'Do you knock on fruit? I’d like it if you knocked.',
            'Two rooms, one bath. All edible.',
          ],
        },
        () => {
          m.move({ k: 'open', way: [0, 0, 0.13], time: 0.3 }, () => {
            m.part(
              'lettuce',
              (t) => {
                for (const [x, y, z, r] of [
                  [-0.12, 0.6, -0.58, 0.085],
                  [-0.1, 0.63, -0.7, 0.085],
                  [-0.08, 0.72, -0.78, 0.082],
                ] as const)
                  ball(t, x, y, z, r, 1, 10, 5);
                ball(t, -0.07, 0.86, -0.8, 0.12, 0.95, 12, 7);
              },
              satin,
            );
            m.at({ at: [-0.07, 0.88, -0.8] }, () => {
              eyes(m, 0, 0.02, -0.095, 0.047, 0.036);
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1])
                    pipe(
                      t,
                      Array.from({ length: 9 }, (_, i) =>
                        v(
                          s * 0.05 + cos((i / 8) * 6.28318) * 0.045,
                          0.02 + sin((i / 8) * 6.28318) * 0.045,
                          -0.128,
                        ),
                      ),
                      0.008,
                      4,
                    );
                },
                shiny,
              );
            });
            // Held up in front, on nothing at all.
            m.at({ at: [-0.07, 0.66, -0.98], lean: -24 }, () => {
              m.part(
                'blue',
                (t) => {
                  for (const s of [-1, 1])
                    facing2(t, [
                      v(0, -0.09, -0.02),
                      v(s * 0.16, -0.09, 0.03),
                      v(s * 0.16, 0.1, 0.03),
                      v(0, 0.1, -0.02),
                    ]);
                },
                satin,
              );
              m.part(
                'snow',
                (t) => {
                  for (const s of [-1, 1])
                    facing(
                      t,
                      [
                        v(0, -0.08, -0.005),
                        v(s * 0.15, -0.08, 0.042),
                        v(s * 0.15, 0.09, 0.042),
                        v(0, 0.09, -0.005),
                      ],
                      [0, 0.2, 1],
                    );
                },
                flat,
              );
            });
          });
        },
      );
      // What he has finished.
      m.at({ at: [-0.62, 0, -0.32], deg: 20, scale: 1.2 }, () => {
        for (let i = 0; i < 4; i++)
          m.at({ at: [0, i * 0.055, 0], deg: i * 17 }, () =>
            m.part(
              ['plum', 'sunflower', 'teal', 'tomato'][i]!,
              (t) => soft(t, -0.13, 0.13, 0, 0.05, -0.09, 0.09, 0.01),
              satin,
            ),
          );
      });
    });
    m.place([0.55 * o.s, 0, -0.95 * o.s], 'look', 'stand', 150);
  },
});

/** Crates, three steps of them, and a flag in each with the price. */
export const crates = piece({
  id: 'in_c013_2_crates',
  name: 'Steps of fruit',
  shelf: 'shop',
  zero: 'back',
  params: { n: count('Across', 3, 1, 5), seed: count('Which', 1, 1, 9) },
  build(o, m) {
    const W = 0.72;
    const w = o.n * W;
    const kinds = ['strawberries', 'greens', 'melons', 'carrots', 'grapes', 'lemons', 'plums'];
    for (let j = 0; j < 3; j++) {
      const [y, z] = [0.18 + j * 0.3, -1.2 + j * 0.42];
      m.part('oak', (t) => soft(t, -w / 2, w / 2, 0, y, z - 0.2, z + 0.22, 0.015), { gloss: 0.2 });
      for (let i = 0; i < o.n; i++)
        m.at({ at: [(i + 0.5) * W - w / 2, y, z], lean: -14 }, () => {
          m.part(
            'larch',
            (t) => {
              for (const s of [-1, 1]) {
                box(t, s * 0.33 - 0.015, s * 0.33 + 0.015, 0, 0.17, -0.2, 0.2);
                box(t, -0.33, 0.33, 0, 0.17, s * 0.19 - 0.015, s * 0.19 + 0.015);
              }
            },
            { crease: 0 },
          );
          const k = kinds[(i * 2 + j * 3 + o.seed) % kinds.length]!;
          const heap = (c: string, r: number, sy = 1) =>
            m.part(
              c,
              (t) => {
                const n = r > 0.075 ? 3 : 4;
                for (let a = 0; a < n; a++)
                  for (let b = 0; b < 2; b++)
                    ball(
                      t,
                      (a - (n - 1) / 2) * (0.6 / n),
                      0.09 + ((a + b) % 2) * 0.03,
                      (b - 0.5) * 0.18,
                      r,
                      sy,
                      8,
                      5,
                    );
              },
              { gloss: 0.7 },
            );
          if (k === 'lemons') heap('sunflower', 0.082, 0.85);
          else if (k === 'plums') heap('plum', 0.082);
          else if (k === 'grapes') {
            m.part(
              'slime',
              (t) => {
                for (let a = 0; a < 20; a++)
                  ball(
                    t,
                    (speck(a, 3) - 0.5) * 0.52,
                    0.09 + speck(a, 5) * 0.09,
                    (speck(a, 7) - 0.5) * 0.28,
                    0.046,
                    1,
                    6,
                    3,
                  );
              },
              shiny,
            );
          } else {
            const big = k === 'melons';
            for (let a = 0; a < (big ? 2 : 4); a++)
              m.at(
                {
                  at: [
                    big ? (a - 0.5) * 0.32 : (a - 1.5) * 0.15,
                    0.03 + (a % 2) * 0.02,
                    big ? 0 : a % 2 ? 0.07 : -0.07,
                  ],
                  deg: a * 50,
                  scale: big ? 1.5 : 1.35,
                },
                () => good(m, k, a),
              );
          }
          m.part(
            'snow',
            (t) => board(t, [p(0.12, 0.2), p(0.29, 0.2), p(0.29, 0.31), p(0.12, 0.31)], 0.14, 0.012),
            matt,
          );
          m.part(
            'tomato',
            (t) => {
              pipe(t, [v(0.205, 0.05, 0.155), v(0.205, 0.21, 0.155)], 0.009, 4);
              board(t, round(8, 0.03, 0.17, 0.255), 0.135, 0.006);
              board(t, [p(0.215, 0.235), p(0.265, 0.235), p(0.265, 0.275), p(0.215, 0.275)], 0.135, 0.006);
            },
            flat,
          );
        });
    }
    m.place([0, 0, -1.85], 'shop', 'stand', 180);
  },
});

/** Grapes, lit. */
export const grapes = piece({
  id: 'in_c013_2_grapes',
  name: 'Grapes, lit',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How low', 0.7, 0.3, 2, 0.05), c: skin('plum') },
  build(o, m) {
    const y = -o.drop;
    m.part('walnut', (t) => pipe(t, [v(0, 0, 0), v(0.03, y * 0.5, 0), v(0, y, 0)], 0.018, 5));
    m.part(
      'leaf',
      (t) => {
        for (const s of [-1, 1])
          facing2(t, [
            v(0, y + 0.02, 0),
            v(s * 0.14, y + 0.12, -0.05),
            v(s * 0.3, y + 0.04, -0.03),
            v(s * 0.16, y - 0.07, -0.05),
          ]);
      },
      satin,
    );
    m.toy(
      {
        name: 'grapes',
        on: true,
        sound: 'pop',
        says: ['Seedless. Wireless. Nearly.', 'One’s gone. Who had one?'],
      },
      () => {
        m.part(
          `${o.c}+`,
          (t) => {
            for (let j = 0; j < 5; j++) {
              const n = [5, 6, 5, 3, 1][j]!;
              const q = [0.13, 0.17, 0.13, 0.08, 0][j]!;
              around(
                n,
                (c, s) => ball(t, c * q, y - 0.08 - j * 0.115, s * q, 0.083, 1, 7, 5),
                j * 0.5,
                j * 0.5 + 6.28318,
              );
            }
          },
          { glow: 0.3, gloss: 1 },
        );
        m.lamp([0, y - 0.4, -0.35], 'bulb', 1.25, 5);
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C013-2',
  name: 'Fruit shop',
  w: 8.4,
  d: 6,
  h: 3.5,
  floor: 'boards',
  paper: 'half',
  paint: {
    floor: 'birch',
    floor2: 'birch',
    wall: 'mintice',
    wall2: 'leaf',
    trim: 'snow',
    one: 'leaf',
    two: 'tomato',
    three: 'sunflower',
    wood: 'larch',
  },
  says: [
    'Squeeze anything but that.',
    'Is it ripe? It’s reading. It’s fine.',
    'I had one this morning. It had me back.',
    'Mind the oranges. MIND the oranges.',
    'It’s for you. It’s the pears again.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 2.3, w: 1.4, h: 2.4, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: -1, w: 3.6, h: 1.8, up: 0.7 },
    { kind: 'window', wall: 'right', along: 0.2, w: 1.4, h: 1.5, up: 1.1, bars: 'cross' },
  ],
  pieces: [
    { p: 'in_c013_2_changing', wall: ['back', 3.05] },
    { p: 'in_c013_2_melon', at: [0.75, 0, 1.25], o: { w: 2.6 } },
    { p: 'in_c013_2_pyramid', at: [-1.05, 0, -0.95], deg: 14, o: { n: 4, r: 0.18 } },
    { p: 'in_c013_2_crates', wall: ['left', 0.55], o: { n: 3, seed: 1 } },
    { p: 'in_c013_2_apple', at: [-3.25, 0, -1.65], deg: -10, o: { s: 1.05 } },
    { p: 'in_c013_2_slice', wall: ['back', -0.15, 2.45], o: { r: 0.68, of: 'orange' } },
    { p: 'in_c013_2_slice', wall: ['back', -1.7, 2.6], o: { r: 0.5, of: 'lime' } },
    { p: 'in_c013_2_slice', wall: ['back', 1.35, 2.75], o: { r: 0.48, of: 'lemon' } },
    { p: 'in_c013_2_slice', wall: ['left', -0.55, 2.5], o: { r: 0.55, of: 'pink' } },
    { p: 'in_c013_2_slice', wall: ['left', 1.1, 2.65], o: { r: 0.62, of: 'lemon' } },
    { p: 'in_c013_2_grapes', at: [0.9, 0, 0.3], o: { drop: 0.7 } },
    { p: 'in_c013_2_grapes', at: [-1.9, 0, -0.2], o: { drop: 0.6, c: 'slime' } },
    { p: 'in_island', at: [1.5, 0, -1.35], deg: 10, o: { kind: 'barrel', of: 'apples' } },
  ],
};
export default room;
