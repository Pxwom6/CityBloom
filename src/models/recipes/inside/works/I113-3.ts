import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  dome,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
} from '../../../../inside/shapes';
import { boots, cup } from '../../../kit/shelves/insideHome';
import { cog } from '../../../kit/shelves/insideWork';
import { appears, beltOf, flat, folk, lit, mouse, sandwich, shiny, someone, TAU } from './_works-one';

/** The clock works: a hundred clocks that watch you, a cuckoo who has overslept, and a certificate for being late. */

const CS = ['tomato', 'sunflower', 'pool', 'leaf', 'plum', 'marigold', 'flamingo', 'teal'];
/** Two hands at the middle of a face `r` across half of it, telling the city's time: ten minutes ago. */
function handsOn(m: RoomMaker, x: number, y: number, z: number, r: number, c = 'ink'): void {
  // (Drawn ten minutes back: a twelfth of an hour hand's hour, and two fives of the other's.)
  const back = (deg: number) => {
    const g = (deg / 360) * TAU;
    return [sin(g), cos(g)] as const;
  };
  for (const [hand, long, k, deg] of [
    ['hour', 0.5, 0.06, 5],
    ['minute', 0.78, 0.042, 60],
  ] as const)
    m.move({ k: 'hand', axis: [0, 0, 1], at: [x, y, z], of: hand }, () =>
      m.part(
        c,
        (t) => {
          const [s, q] = back(deg);
          pipe(
            t,
            [
              v(x - s * r * 0.12, y - q * r * 0.12, z - (hand === 'hour' ? 0 : 0.012)),
              v(x + s * r * long, y + q * r * long, z - (hand === 'hour' ? 0 : 0.012)),
            ],
            r * k,
            5,
          );
        },
        flat,
      ),
    );
  m.part(c, (t) => ball(t, x, y, z - 0.012, r * 0.08, 0.7, 7, 4), shiny);
}
const marks = (m: RoomMaker, x: number, y: number, z: number, r: number, c = 'ink', n = 12): void =>
  m.part(
    c,
    (t) => {
      for (let i = 0; i < n; i++) {
        const g = (i / n) * TAU;
        const [s, k] = [sin(g), cos(g)];
        const a = r * (i % 3 ? 0.87 : 0.8);
        const w = r * (i % 3 ? 0.02 : 0.035);
        facing(
          t,
          [
            v(x + s * a - k * w, y + k * a + s * w, z),
            v(x + s * a + k * w, y + k * a - s * w, z),
            v(x + s * r * 0.95 + k * w, y + k * r * 0.95 - s * w, z),
            v(x + s * r * 0.95 - k * w, y + k * r * 0.95 + s * w, z),
          ],
          [0, 0, -1],
        );
      }
    },
    flat,
  );

/** The whole wall of them. They tick, left, right; and then somebody touches one. */
export const wall = piece({
  id: 'in_i113_3_wall',
  name: 'Clocks that look',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 7, 3, 12, 0.1), h: size('Height', 2.6, 1.5, 4, 0.1) },
  build(o, m) {
    // Where each hangs: x, y as parts of the wall, its size, its colour, its shape.
    const all: [number, number, number, number, 'round' | 'square' | 'house' | 'star' | 'cat'][] = [
      [-0.43, 0.3, 0.42, 0, 'round'],
      [-0.28, 0.72, 0.4, 1, 'house'],
      [-0.13, 0.28, 0.46, 2, 'square'],
      [0.03, 0.7, 0.5, 3, 'round'],
      [0.17, 0.2, 0.36, 4, 'cat'],
      [0.31, 0.68, 0.42, 5, 'square'],
      [0.45, 0.28, 0.42, 6, 'house'],
      [-0.45, 0.86, 0.26, 7, 'round'],
      [-0.29, 0.14, 0.26, 5, 'star'],
      [0.47, 0.88, 0.28, 2, 'star'],
      [0.03, 0.08, 0.24, 1, 'round'],
      [0.18, 0.93, 0.25, 3, 'round'],
    ];
    const face = (x: number, y: number, r: number, i: number, kind: string) => {
      const c = CS[i % 8]!;
      const back = kind === 'square' ? 4 : 24;
      if (kind === 'square')
        m.part(
          c,
          (t) =>
            board(t, [p(x - r, y - r), p(x + r, y - r), p(x + r, y + r), p(x - r, y + r)], -0.12, 0.12, 0.02),
          { gloss: 0.7 },
        );
      else if (kind === 'house') {
        m.part(
          'chestnut',
          (t) =>
            board(
              t,
              [
                p(x - r * 0.95, y - r),
                p(x + r * 0.95, y - r),
                p(x + r * 0.95, y + r * 0.75),
                p(x, y + r * 1.55),
                p(x - r * 0.95, y + r * 0.75),
              ],
              -0.12,
              0.12,
              0.02,
            ),
          { gloss: 0.4 },
        );
        m.part(
          c,
          (t) => {
            for (const s of [-1, 1])
              pipe(t, [v(x, y + r * 1.62, -0.1), v(x + s * r * 1.15, y + r * 0.7, -0.1)], 0.045, 6);
          },
          { gloss: 0.6 },
        );
        m.part('chestnut-', (t) => {
          for (const s of [-1, 1]) {
            pipe(
              t,
              [v(x + s * r * 0.3, y - r, -0.06), v(x + s * r * 0.3, y - r * (1.7 + s * 0.25), -0.06)],
              0.008,
              3,
            );
            ball(t, x + s * r * 0.3, y - r * (1.75 + s * 0.25), -0.06, 0.05, 1.7, 7, 5);
          }
        });
      } else if (kind === 'star')
        m.part(
          c,
          (t) => {
            for (let k = 0; k < 8; k++) {
              const g = (k / 8) * TAU;
              board(
                t,
                [
                  p(x, y),
                  p(x + sin(g - 0.3) * r * 0.9, y + cos(g - 0.3) * r * 0.9),
                  p(x + sin(g) * r * 1.45, y + cos(g) * r * 1.45),
                  p(x + sin(g + 0.3) * r * 0.9, y + cos(g + 0.3) * r * 0.9),
                ],
                -0.08,
                0.08,
              );
            }
          },
          { gloss: 0.7 },
        );
      else {
        m.part(c, (t) => board(t, round(back, r * 1.08, x, y), -0.12, 0.12, 0.02), { gloss: 0.7 });
        if (kind === 'cat') {
          m.part(
            c,
            (t) => {
              for (const s of [-1, 1])
                board(
                  t,
                  [
                    p(x + s * r * 0.35, y + r * 0.9),
                    p(x + s * r * 1.0, y + r * 0.45),
                    p(x + s * r * 0.95, y + r * 1.5),
                  ],
                  -0.1,
                  0.08,
                );
            },
            { gloss: 0.7 },
          );
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [x, y - r, -0.06], by: 0.32, every: 1 },
            () =>
              m.part(
                c,
                (t) =>
                  pipe(
                    t,
                    bend(
                      [x, y - r * 0.9, -0.06],
                      [x, y - r * 2.0, -0.06],
                      [x + r * 0.45, y - r * 2.0, -0.06],
                      6,
                    ),
                    0.045,
                    6,
                  ),
                { gloss: 0.7 },
              ),
            false,
          );
        } else
          m.part(
            'gold',
            (t) => {
              for (const s of [-1, 1]) ball(t, x + s * r * 0.5, y + r * 1.12, -0.06, r * 0.2, 0.9, 8, 5);
            },
            shiny,
          );
      }
      m.part('cream2', (t) => board(t, round(22, r * 0.9, x, y), -0.135, 0.02), { ...flat, gloss: 0.4 });
      marks(m, x, y, -0.138, r * 0.9);
      const [ey, er, eg] = [y + r * 0.3, r * 0.2, r * 0.27];
      m.part(
        'snow',
        (t) => {
          for (const s of [-1, 1]) board(t, round(12, er, x + s * eg, ey), -0.145, 0.012);
        },
        flat,
      );
      // Tick, tock: left, right.
      m.move(
        { k: 'bob', way: [er * 1.1, 0, 0], every: 1, phase: (i % 4) * 0.03 },
        () =>
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) board(t, round(9, er * 0.45, x + s * eg - er * 0.5, ey), -0.152, 0.01);
            },
            flat,
          ),
        false,
      );
      m.part(
        'ink',
        (t) =>
          pipe(
            t,
            bend(
              [x - r * 0.2, y - r * 0.42, -0.142],
              [x, y - r * 0.55, -0.142],
              [x + r * 0.2, y - r * 0.42, -0.142],
              4,
            ),
            r * 0.03,
            4,
          ),
        flat,
      );
      handsOn(m, x, y, -0.165, r * 0.86, i % 2 ? 'tomato' : 'navy');
      // Touched: they stop, and they all look at you.
      appears(m, [x, ey, -0.16], () => {
        m.part(
          'snow',
          (t) => {
            for (const s of [-1, 1]) board(t, round(14, er * 1.45, x + s * eg * 1.1, ey), -0.185, 0.015);
          },
          { ...flat, glow: 0.3 },
        );
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1])
              board(t, round(10, er * 0.62, x + s * eg * 1.1 - er * 0.18, ey - er * 0.35), -0.2, 0.012);
          },
          flat,
        );
      });
    };
    m.toy(
      {
        name: 'clocks',
        kind: 'once',
        secs: 3.2,
        sound: 'click',
        says: [
          'They all look.',
          '…',
          'Tick. (Sorry.) Tock.',
          'Don’t touch it again. Oh, go on.',
          'They want to know what time you call this.',
        ],
      },
      () => {
        for (const [fx, fy, r, c, kind] of all) face(fx * o.w, (fy - 0.5) * o.h, r, c, kind);
      },
    );
  },
});

/** The big one: a case like a wardrobe, a pendulum like a frying pan, and somebody's coat in the bottom. */
export const long = piece({
  id: 'in_i113_3_long',
  name: 'Clock as tall as the room',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: {
    h: size('Height', 3.9, 2.5, 5, 0.1),
    w: size('Width', 1.9, 1.2, 2.6, 0.1),
    skin: skin('mahogany'),
  },
  build(o, m) {
    const { h, w } = o;
    const a = w / 2;
    const d = 0.9;
    const f = h - a * 0.98;
    m.part(
      o.skin,
      (t) => {
        soft(t, -a, a, 0, 0.42, -d - 0.06, 0, 0.03);
        for (const s of [-1, 1])
          soft(t, s * (a - 0.16) - 0.1, s * (a - 0.16) + 0.1, 0.4, f - a * 0.72, -d, 0, 0.02);
        soft(t, -a * 1.08, a * 1.08, f - a * 0.95, h - 0.12, -d - 0.05, 0, 0.05);
        board(
          t,
          [p(-a * 1.08, h - 0.14), p(a * 1.08, h - 0.14), p(a * 0.5, h + 0.14), p(-a * 0.5, h + 0.14)],
          -d,
          d,
          0.02,
        );
      },
      { gloss: 0.7 },
    );
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) {
          ball(t, s * a * 0.9, h - 0.02, -d * 0.6, 0.12, 1.1, 10, 6);
        }
        ball(t, 0, h + 0.2, -d * 0.6, 0.13, 1.1, 10, 6);
        pipe(
          t,
          Array.from({ length: 31 }, (_, i) =>
            v(cos((i / 30) * TAU) * a * 0.86, f + sin((i / 30) * TAU) * a * 0.86, -d - 0.07),
          ),
          0.055,
          7,
        );
      },
      shiny,
    );
    m.part(
      'soot',
      (t) =>
        facing(
          t,
          [
            v(-a + 0.2, 0.42, -0.04),
            v(a - 0.2, 0.42, -0.04),
            v(a - 0.2, f - a * 0.8, -0.04),
            v(-a + 0.2, f - a * 0.8, -0.04),
          ],
          [0, 0, -1],
        ),
      flat,
    );
    m.part('cream2', (t) => board(t, round(30, a * 0.84, 0, f), -d - 0.085, 0.04), { ...flat, gloss: 0.5 });
    marks(m, 0, f, -d - 0.092, a * 0.82);
    handsOn(m, 0, f, -d - 0.12, a * 0.76, 'navy');
    m.toy(
      {
        name: 'pendulum',
        on: true,
        sound: 'click',
        note: -7,
        says: [
          'Tock. …Tick. (It does them the other way round.)',
          'Mind your head. Mind your head. Mind your head.',
          'It loses ten minutes a day. We’ve looked behind the sofa.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, f - a * 0.7, -0.4], by: 0.17, every: 1.1 }, () => {
          m.part(
            'gold',
            (t) => {
              pipe(t, [v(0, f - a * 0.7, -0.4), v(0, 0.95, -0.4)], 0.035, 7);
            },
            shiny,
          );
          m.at({ at: [0, 0.98, -0.4] }, () => {
            m.part('gold', (t) => board(t, round(22, 0.33), -0.05, 0.1, 0.03), shiny);
            m.part('tomato', (t) => board(t, round(18, 0.17), -0.065, 0.03, 0.01), shiny);
          });
          m.at({ at: [0.02, 1.28, -0.42], scale: 0.75 }, () => mouse(m, 'mist', 'scarf'));
        }),
    );
    m.at({ at: [-a + 0.42, 0.42, -0.5], scale: 1.5 }, () => boots(m, 0, 0, 'leaf', 'soot'));
    m.lamp([0, 1.5, -1.3], 'butter', 0.9, 2.6);
    m.solid(-a, a, -d - 0.05, 0, h);
    m.place([0.2, 0, -d - 0.8], 'watch', 'stand', 180);
  },
});

/** The cuckoo. It is ten past. He knows it is ten past. */
export const cuckoo = piece({
  id: 'in_i113_3_cuckoo',
  name: 'Cuckoo, running late',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 1.35, 0.8, 2, 0.05), skin: skin('chestnut') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        o.skin,
        (t) => {
          board(
            t,
            [p(-0.62, -0.7), p(0.62, -0.7), p(0.62, 0.45), p(0, 1.0), p(-0.62, 0.45)],
            -0.42,
            0.42,
            0.02,
          );
        },
        { gloss: 0.3 },
      );
      m.part(
        'tomato',
        (t) => {
          for (const s of [-1, 1]) {
            facing(
              t,
              [v(0, 1.12, -0.56), v(s * 0.86, 0.36, -0.56), v(s * 0.86, 0.36, 0), v(0, 1.12, 0)],
              [s, 1, 0],
            );
            facing(
              t,
              [v(0, 1.02, -0.56), v(s * 0.8, 0.31, -0.56), v(s * 0.86, 0.36, -0.56), v(0, 1.12, -0.56)],
              [0, 0, -1],
            );
            facing(
              t,
              [v(0, 1.02, -0.56), v(s * 0.8, 0.31, -0.56), v(s * 0.8, 0.31, 0), v(0, 1.02, 0)],
              [-s, -1, 0],
            );
          }
        },
        { gloss: 0.4 },
      );
      m.part(
        'leaf',
        (t) => {
          for (let i = 0; i < 9; i++) {
            const f = (i / 8) * 2 - 1;
            ball(t, f * 0.6, -0.68 + (i % 2) * 0.05, -0.45, 0.11, 0.8, 8, 5);
          }
          for (const s of [-1, 1])
            for (let i = 0; i < 3; i++) ball(t, s * 0.56, -0.5 + i * 0.26, -0.45, 0.09, 0.9, 7, 5);
        },
        { gloss: 0.3 },
      );
      m.part(
        'snow',
        (t) => {
          for (let i = 0; i < 5; i++) ball(t, -0.48 + i * 0.24, -0.61, -0.54, 0.045, 1, 6, 4);
        },
        flat,
      );
      m.part('cream2', (t) => board(t, round(20, 0.32, 0, -0.22), -0.45, 0.04), flat);
      marks(m, 0, -0.22, -0.46, 0.31);
      handsOn(m, 0, -0.22, -0.475, 0.29, 'tomato');
      m.part(
        'soot',
        (t) => board(t, [p(-0.21, 0.2), p(0.21, 0.2), p(0.21, 0.5), p(0, 0.66), p(-0.21, 0.5)], -0.43, 0.02),
        flat,
      );
      m.toy(
        {
          name: 'cuckoo',
          kind: 'once',
          secs: 3.2,
          sound: 'cuckoo',
          says: [
            '“Cuck— is it? Already? —oo.”',
            '“Sorry, sorry, sorry, CUCKOO, sorry.”',
            'He was up all night. Doing the hours.',
            '“I’ll do two next time.”',
          ],
        },
        () => {
          for (const s of [-1, 1])
            m.move({ k: 'open', axis: [0, 1, 0], at: [s * 0.21, 0.35, -0.44], by: s * 2.1 }, () =>
              m.part(
                'sunflower',
                (t) => board(t, [p(0, 0.2), p(s * 0.21, 0.2), p(s * 0.21, 0.5), p(0, 0.66)], -0.46, 0.03),
                { gloss: 0.6 },
              ),
            );
          m.move({ k: 'open', way: [0, 0, -0.4] }, () =>
            m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.2, -0.24], by: 0.22, every: 0.35 }, () =>
              m.at({ at: [0, 0, -0.26] }, () => {
                m.part('pinewood', (t) => {
                  soft(t, -0.05, 0.05, 0.2, 0.24, -0.3, 0.2, 0.01);
                });
                m.part(
                  'pool',
                  (t) => {
                    ball(t, 0, 0.36, 0, 0.13, 1.05, 11, 7);
                    ball(t, 0, 0.53, -0.03, 0.095, 1, 10, 6);
                    pipe(t, [v(0, 0.35, 0.1), v(0, 0.4, 0.26)], [0.05, 0.03], 6);
                  },
                  { gloss: 0.3 },
                );
                m.part(
                  'snow',
                  (t) => {
                    hoop(t, 0, 0.44, -0.01, 0.105, 0.032, 12, 5);
                    ball(t, 0, 0.35, -0.09, 0.08, 1.1, 8, 5);
                  },
                  { gloss: 0.1 },
                );
                m.part(
                  'marigold',
                  (t) => pipe(t, [v(0, 0.52, -0.1), v(0, 0.51, -0.23)], [0.038, 0.006], 6),
                  shiny,
                );
                m.part(
                  'ink',
                  (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.045, 0.56, -0.105, 0.016, 1.1, 6, 4);
                  },
                  shiny,
                );
                // A nightcap, with its bobble, and a coffee.
                m.part(
                  'tomato',
                  (t) =>
                    pipe(
                      t,
                      bend([0, 0.58, -0.02], [0.02, 0.86, 0.02], [0.2, 0.66, 0.04], 6),
                      [0.092, 0.08, 0.064, 0.048, 0.034, 0.02],
                      9,
                    ),
                  { gloss: 0.05 },
                );
                m.part(
                  'snow',
                  (t) => {
                    ball(t, 0.21, 0.63, 0.04, 0.04, 1, 7, 4);
                    hoop(t, 0, 0.585, -0.02, 0.085, 0.022, 12, 4);
                  },
                  { gloss: 0.05 },
                );
                m.at({ at: [-0.14, 0.3, -0.12], scale: 0.9 }, () => cup(m, 0, 0, 0, 'sunflower'));
              }),
            ),
          );
        },
      );
      for (const s of [-1, 1])
        m.move({ k: 'bob', way: [0, -0.28 * s, 0], every: 9 }, () => {
          m.part(
            'gold',
            (t) => pipe(t, [v(s * 0.24, -0.7, -0.25), v(s * 0.24, -1.24, -0.25)], 0.012, 4),
            shiny,
          );
          m.part(
            'umber',
            (t) => {
              ball(t, s * 0.24, -1.36, -0.25, 0.085, 1.8, 9, 7);
            },
            { gloss: 0.4 },
          );
        });
    });
  },
});

/** The works, in the works: three cogs, each turning the next, and a mouse who thinks she is doing it. */
export const cogs = piece({
  id: 'in_i113_3_cogs',
  name: 'Cogs, and who turns them',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.6, 1.5, 0.05) },
  build(o, m) {
    const g = o.s;
    m.part(
      'oak',
      (t) => {
        soft(t, -1.6 * g, 1.5 * g, 0, 0.14, -0.35, 0.35, 0.03);
        for (const [x, y] of [
          [-0.62, 1.0],
          [0.85, 1.48],
          [0.62, 0.42],
        ] as const)
          pipe(t, [v(x * g, 0.1, 0.12), v(x * g, y * g, 0.12)], 0.06, 7);
      },
      { gloss: 0.4 },
    );
    m.toy(
      {
        name: 'cogs',
        on: true,
        sound: 'click',
        says: [
          'Click, click, click, clonk, click.',
          'She thinks it’s her. Nobody’s told her.',
          'If it stops, it stops being Wednesday.',
        ],
      },
      () => {
        const one = (x: number, y: number, r: number, c: string, teeth: number, rate: number) =>
          m.move({ k: 'spin', axis: [0, 0, 1], at: [x * g, y * g, 0], rate }, () =>
            m.at({ at: [x * g, y * g, 0], lean: 0 }, () => cog(m, c, r * g, teeth, 0.16)),
          );
        one(-0.62, 1.0, 0.95, 'brass', 18, 0.07);
        one(0.85, 1.48, 0.62, 'copper', 12, -0.105);
        one(0.62, 0.42, 0.38, 'steel', 8, 0.16);
        m.at({ at: [-0.62 * g, 1.96 * g, -0.02], deg: -80, scale: 0.95 }, () =>
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.18 }, () => mouse(m, 'tabby', 'cap')),
        );
      },
    );
    m.solid(-1.6 * g, 1.5 * g, -0.35, 0.35, 2.2 * g);
    m.place([0.1, 0, -1.0], 'work', 'work', 180);
  },
});

/** Framed. They are very proud. */
export const certificate = piece({
  id: 'in_i113_3_certificate',
  name: 'Certificate, for lateness',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 1.3, 0.8, 2, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () =>
      m.toy(
        {
          name: 'certificate',
          kind: 'once',
          secs: 2,
          sound: 'cheer',
          says: [
            '“Ten minutes late, every day, without fail, since 1887.”',
            'It arrived late.',
            'It’s the only thing we’ve ever won. We missed the ceremony.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.5, 0], by: 0.07, every: 0.5 }, () => {
            m.part(
              'gold',
              (t) => {
                for (const s of [-1, 1]) {
                  soft(t, -0.6, 0.6, s * 0.42 - 0.045, s * 0.42 + 0.045, -0.07, 0, 0.02);
                  soft(t, s * 0.57 - 0.045, s * 0.57 + 0.045, -0.44, 0.44, -0.07, 0, 0.02);
                }
              },
              shiny,
            );
            m.part(
              'paper',
              (t) => board(t, [p(-0.55, -0.4), p(0.55, -0.4), p(0.55, 0.4), p(-0.55, 0.4)], -0.02, 0.02),
              flat,
            );
            m.part(
              'navy',
              (t) => {
                pipe(t, [v(-0.3, 0.22, -0.026), v(0.3, 0.22, -0.026)], 0.03, 4);
                for (let i = 0; i < 3; i++)
                  pipe(
                    t,
                    [v(-0.38 + i * 0.05, 0.06 - i * 0.1, -0.026), v(0.38 - i * 0.07, 0.06 - i * 0.1, -0.026)],
                    0.012,
                    4,
                  );
              },
              flat,
            );
            m.part(
              'tomato',
              (t) => {
                for (const s of [-1, 1])
                  board(
                    t,
                    [
                      p(0.33 + s * 0.02, -0.22),
                      p(0.33 + s * 0.11, -0.22),
                      p(0.33 + s * 0.14, -0.42),
                      p(0.33 + s * 0.07, -0.38),
                      p(0.33 + s * 0.03, -0.42),
                    ],
                    -0.035,
                    0.012,
                  );
              },
              flat,
            );
            m.part(
              'gold',
              (t) => {
                board(t, round(12, 0.125, 0.33, -0.18), -0.05, 0.025);
              },
              shiny,
            );
          }),
      ),
    );
  },
});

/** Alarm clocks go by on their own two feet; one of them, a sundial, will not be going in till it's sunny. */
export const line = piece({
  id: 'in_i113_3_belt',
  name: 'Alarm clocks, going by',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 4.6, 2, 8, 0.1), skin: skin('one') },
  build(o, m) {
    beltOf(
      m,
      {
        w: o.w,
        n: 5,
        slow: 20,
        skin: o.skin,
        sound: 'alarm',
        says: [
          'BRRRRING! Sorry. BRRRING! Sorry.',
          'That one’s an egg timer. It thinks it’s Big Ben.',
          'They go off at seven. They go OFF at seven.',
        ],
      },
      (i) => {
        if (i === 2) {
          m.part(
            'oak',
            (t) => {
              for (const y of [0.03, 0.58]) drum(t, 0, 0, y - 0.03, y + 0.03, 0.19, 14, 0.015);
              for (let k = 0; k < 3; k++) {
                const g = k * 2.1 + 0.5;
                pipe(
                  t,
                  [v(cos(g) * 0.15, 0.04, sin(g) * 0.15), v(cos(g) * 0.15, 0.58, sin(g) * 0.15)],
                  0.014,
                  5,
                );
              }
            },
            { gloss: 0.5 },
          );
          m.part(
            'ice',
            (t) => lathe(t, [p(0.13, 0.06), p(0.13, 0.16), p(0.025, 0.31), p(0.13, 0.46), p(0.13, 0.56)], 14),
            { gloss: 1, clear: true },
          );
          m.part('honey', (t) => {
            lathe(t, [p(0.12, 0.06), p(0.1, 0.14), p(0, 0.2)], 12);
            lathe(t, [p(0, 0.33), p(0.08, 0.41), p(0, 0.42)], 12);
            pipe(t, [v(0, 0.34, 0), v(0, 0.16, 0)], 0.008, 4);
          });
          return;
        }
        const c = CS[(i * 3) % 8]!;
        const r = 0.23;
        m.move(
          { k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.07, every: 0.5, phase: i * 0.2 },
          () => {
            m.part(
              c,
              (t) => {
                m.at({}, () => pipe(t, [v(0, 0.33, -0.09), v(0, 0.33, 0.09)], r, 18));
                for (const s of [-1, 1]) {
                  pipe(t, [v(s * 0.12, 0.16, 0), v(s * 0.17, 0.03, -0.01)], 0.024, 5);
                }
              },
              shiny,
            );
            m.part(
              'gold',
              (t) => {
                for (const s of [-1, 1]) dome(t, s * 0.12, 0.54, 0, 0.09, 0.075, 10, 3);
                pipe(t, [v(0, 0.55, 0), v(0, 0.65, 0)], 0.012, 4);
                ball(t, 0, 0.66, 0, 0.025, 1, 6, 4);
              },
              shiny,
            );
            m.part('cream2', (t) => board(t, round(18, r * 0.86, 0, 0.33), -0.1, 0.02), flat);
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.065, 0.38, -0.105, 0.022, 1.2, 6, 4);
                pipe(t, bend([-0.05, 0.29, -0.104], [0, 0.265, -0.104], [0.05, 0.29, -0.104], 4), 0.008, 4);
              },
              flat,
            );
            m.part(
              'tomato',
              (t) => {
                for (const s of [-1, 1])
                  soft(t, s * 0.175 - 0.045, s * 0.175 + 0.045, 0, 0.05, -0.1, 0.03, 0.015);
              },
              { gloss: 0.5 },
            );
          },
          false,
        );
      },
    );
    m.place([0.3, 0, 0.8], 'work', 'work', 0);
  },
});

/** He is having yesterday's lunch. It is still yesterday, here. */
export const late = piece({
  id: 'in_i113_3_late',
  name: 'Somebody mending a watch',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('sunflower') },
  build(o, m) {
    m.part(
      'oak',
      (t) => {
        soft(t, -0.75, 0.75, 0.72, 0.8, -0.36, 0.36, 0.02);
        for (const x of [-0.66, 0.66])
          for (const z of [-0.28, 0.28]) pipe(t, [v(x, 0, z), v(x, 0.74, z)], 0.04, 6);
      },
      { gloss: 0.4 },
    );
    m.at({ at: [0.42, 0.8, 0.05], deg: -20 }, () => sandwich(m, 1.2));
    m.part(
      'gold',
      (t) => {
        drum(t, -0.12, -0.05, 0.8, 0.84, 0.14, 16, 0.015);
        hoop(t, -0.12, 0.82, -0.22, 0.03, 0.01, 8, 4);
      },
      shiny,
    );
    m.part('cream2', (t) => drum(t, -0.12, -0.05, 0.84, 0.845, 0.115, 14, 0));
    m.toy(
      {
        name: 'watch mender',
        kind: 'once',
        secs: 2,
        sound: 'boing',
        says: [
          'Boing. “Nobody move. NOBODY MOVE.”',
          '“It had forty-one bits. It’s got forty now. It goes better.”',
          '“Lunch? I’ve just had yesterday’s.”',
        ],
      },
      () => {
        m.at({ at: [-0.08, 0, 0.72] }, () => {
          someone(
            m,
            { ...folk(0, 'none', 60), face: { skin: 0, hair: 6, cut: 2, hat: 0, shirt: 7, glasses: true } },
            { armL: [-68, 8], armR: [-68, -8], head: [-18, 0] },
          );
          m.part(
            'soot',
            (t) => pipe(t, [v(0.09, 1.27, -0.22), v(0.09, 1.245, -0.36)], [0.05, 0.065], 9),
            shiny,
          );
        });
        m.move({ k: 'bob', way: [0.1, 0.75, -0.1], every: 1 }, () =>
          m.part(
            'chrome',
            (t) =>
              pipe(
                t,
                Array.from({ length: 25 }, (_, i) =>
                  v(-0.12 + cos(i * 0.9) * 0.05, 0.86 + i * 0.006, -0.05 + sin(i * 0.9) * 0.05),
                ),
                0.01,
                4,
              ),
            shiny,
          ),
        );
      },
    );
    m.lamp([-0.1, 1.7, -0.35], 'bulb', 0.9, 2.2);
    m.part(
      o.skin,
      (t) => {
        pipe(t, [v(0.68, 0.8, 0.2), v(0.62, 1.45, 0.15), v(0.2, 1.62, 0.0)], 0.022, 5);
        lathe(t, [p(0.17, 1.46), p(0.06, 1.62), p(0, 1.63)], 12, 0.12, -0.02);
      },
      { gloss: 0.8 },
    );
    m.part('bulb', (t) => ball(t, 0.12, 1.49, -0.02, 0.055, 1, 8, 5), lit);
    m.solid(-0.75, 0.75, -0.36, 0.95, 1.4);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I113-3',
  name: 'Clock works',
  w: 13,
  d: 7.8,
  h: 4.2,
  floor: 'parquet',
  paper: 'half',
  paint: { floor: 'birch', floor2: 'cream', wall2: 'white' },
  says: [
    'Am I late? Good.',
    'I’ve lost ten minutes. They were here a minute ago.',
    'Tick. That’s all I’ve got to say.',
    'It’s always lunch SOMEWHERE on that wall.',
    'He’s cuckoo. No, that’s his name.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.4, w: 1.9, h: 2.8, top: 'arch', c: 'tomato' },
    { kind: 'window', wall: 'left', along: 1.5, w: 1.5, h: 1.8, up: 1.4, top: 'arch', bars: 'cross' },
    { kind: 'window', wall: 'front', along: 4, w: 1.8, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: -3.6, w: 1.8, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i113_3_long', wall: ['back', -4.9, 0], o: { h: 3.8, w: 1.95 } },
    { p: 'in_i113_3_wall', wall: ['back', 1.55, 2.5], o: { w: 8.4, h: 2.5 } },
    { p: 'in_i113_3_cuckoo', wall: ['left', -1.2, 2.55] },
    { p: 'in_i113_3_certificate', wall: ['right', -0.6, 2.3] },
    { p: 'in_i113_3_cogs', at: [1.5, 0, 1.0], deg: -8, o: { s: 1.2 } },
    { p: 'in_i113_3_belt', at: [2.9, 0, -1.9], deg: 5, o: { w: 4.6 } },
    { p: 'in_i113_3_late', at: [-3.7, 0, 0.5], deg: 14 },
    { p: 'in_w1_lamp', at: [3.6, 0, -1.2], o: { drop: 0.7, skin: 'one' } },
    { p: 'in_w1_lamp', at: [-0.4, 0, 0.8], o: { drop: 0.6, skin: 'one' } },
    { p: 'in_w1_lamp', at: [-3.4, 0, -1.6], o: { drop: 0.8, skin: 'one' } },
    { p: 'in_rug', at: [-3.7, 0, 0.6], deg: 14, o: { w: 3.2, d: 2.4, a: 'tomato' } },
  ],
};
export default room;
