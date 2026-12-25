import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  dome,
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
  type V3,
} from '../../../../inside/shapes';
import { catSitting } from '../../../kit/shelves/insideHome';
import { beltOf, flat, mouse, shiny, TAU } from './_works-one';

/** The thread mill: reels as tall as pillars, and one thread through everything, the spaghetti included. */

/** A reel of thread standing up, wound with `c`, its winding showing. */
function reelOn(m: RoomMaker, r: number, h: number, c: string, wood = 'larch', turns = 7): void {
  m.part(
    wood,
    (t) => {
      const e = Math.min(0.2, h * 0.09);
      lathe(
        t,
        [
          p(0, 0),
          p(r, 0),
          p(r, e * 0.6),
          p(r * 0.72, e * 1.5),
          p(r * 0.72, h - e * 1.5),
          p(r, h - e * 0.6),
          p(r, h),
          p(r * 0.3, h),
          p(r * 0.26, h - e * 0.4),
          p(0, h - e * 0.4),
        ],
        18,
      );
    },
    { gloss: 0.5 },
  );
  const [a, b] = [h * 0.13, h * 0.87];
  m.part(
    c,
    (t) => {
      const q: P2[] = [p(r * 0.7, a)];
      for (let i = 0; i < turns; i++) {
        const [y0, y1] = [a + ((b - a) * i) / turns, a + ((b - a) * (i + 1)) / turns];
        q.push(p(r * 0.9, y0 + 0.01), p(r * 0.935, (y0 + y1) / 2), p(r * 0.9, y1 - 0.01), p(r * 0.86, y1));
      }
      q.push(p(r * 0.7, b));
      lathe(t, q, 18);
    },
    { gloss: 0.35, crease: 40 },
  );
  m.part(
    `${c}-`,
    (t) => {
      for (let i = 0; i < 9; i++) {
        const g = i * 2.4;
        const y = a + (b - a) * (0.06 + ((i * 4) % 9) / 10);
        pipe(
          t,
          [0, 1, 2, 3].map((k) =>
            v(cos(g + k * 0.35) * r * 0.945, y + k * 0.02, sin(g + k * 0.35) * r * 0.945),
          ),
          0.014,
          4,
        );
      }
    },
    flat,
  );
}

/** A reel for a pillar: it turns, always, and the ceiling rests on it. */
export const reel = piece({
  id: 'in_i101_3_reel',
  name: 'Reel for a pillar',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    r: size('How wide', 0.66, 0.3, 1.2, 0.02),
    h: size('How tall', 3.2, 0.6, 4.2, 0.1),
    skin: skin('two'),
  },
  build(o, m) {
    m.toy(
      {
        name: 'reel',
        on: true,
        sound: 'whirr',
        says: [
          'It holds the roof up, and it’s going round. Best not to think.',
          'Four miles, this one. It knows a man who measured.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.09 }, () => {
          reelOn(m, o.r, o.h, o.skin);
          // A label, so that its going round can be seen.
          m.part(
            'snow',
            (t) => {
              for (const s of [0, 3.14])
                facing(
                  t,
                  [
                    v(cos(s) * o.r * 0.95, o.h * 0.42, sin(s) * o.r * 0.95 - 0.22),
                    v(cos(s) * o.r * 0.95, o.h * 0.42, sin(s) * o.r * 0.95 + 0.22),
                    v(cos(s) * o.r * 0.95, o.h * 0.6, sin(s) * o.r * 0.95 + 0.22),
                    v(cos(s) * o.r * 0.95, o.h * 0.6, sin(s) * o.r * 0.95 - 0.22),
                  ],
                  [cos(s), 0, sin(s)],
                );
            },
            flat,
          );
        });
      },
    );
  },
});

/** A needle no tailor could lift, stuck in the floor, with the thread through its eye. */
export const needle = piece({
  id: 'in_i101_3_needle',
  name: 'Needle',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('How tall', 2.9, 1, 4, 0.1), lean: size('Leans', 10, -30, 30, 1) },
  build(o, m) {
    const { h } = o;
    m.toy(
      {
        name: 'needle',
        kind: 'once',
        secs: 2,
        sound: 'boing',
        says: [
          'Boing-oing-oing-oing.',
          'It was looked for in a haystack for years. It’s been here.',
          'Don’t sit there. Or there.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.05, every: 0.22 }, () =>
          m.at({ tip: o.lean }, () => {
            m.part(
              'chrome',
              (t) => {
                lathe(t, [p(0, 0), p(0.055, 0.02), p(0.1, h * 0.4), p(0.1, h - 0.86), p(0, h - 0.84)], 12);
                const q: V3[] = Array.from({ length: 17 }, (_, i) =>
                  v(sin((i / 16) * TAU) * 0.13, h - 0.45 - cos((i / 16) * TAU) * 0.42, 0),
                );
                pipe(t, q, 0.062, 8);
              },
              shiny,
            );
          }),
        ),
    );
    m.solidRound(0, 0, 0.22, 1.6);
  },
});

/** The thread itself: from the keyhole, round every reel, through the needle and a bowl of lunch, and out. */
export const thread = piece({
  id: 'in_i101_3_thread',
  name: 'The thread',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('red'), r: size('How thick', 0.034, 0.01, 0.08, 0.002) },
  build(o, m) {
    // (All of it in the room's own metres: the piece stands at its middle.)
    const wind = (
      x: number,
      z: number,
      r: number,
      y0: number,
      y1: number,
      from: number,
      by: number,
    ): V3[] => {
      const n = Math.max(4, Math.round(Math.abs(by) * 14));
      return Array.from({ length: n + 1 }, (_, i) =>
        v(
          x + cos((from + (by * i) / n) * TAU) * r,
          y0 + ((y1 - y0) * i) / n,
          z + sin((from + (by * i) / n) * TAU) * r,
        ),
      );
    };
    const way: V3[] = [
      v(6.1, 1.05, -0.9),
      v(5.6, 0.95, -0.4),
      v(5.2, 1.3, 0.8),
      ...wind(4.35, 2.2, 0.7, 1.5, 2.3, 0.95, 1.3),
      v(2.9, 2.35, 2.0),
      ...wind(1.5, 2.45, 0.7, 2.2, 1.3, 0.95, -1.25),
      v(-0.1, 1.5, 1.6),
      ...wind(-1.6, 2.35, 0.7, 1.7, 2.5, 0.3, 1.2),
      v(-2.6, 2.4, 0.6),
      v(-2.9, 2.3, -0.7),
    ];
    m.part(o.skin, (t) => pipe(t, way, o.r, 6), { gloss: 0.4 });
    // From the needle's eye down into the bowl, and out of it again to the window.
    m.part(
      o.skin,
      (t) => {
        pipe(t, [...bend([-2.9, 2.3, -0.7], [-3.1, 1.1, -1.1], [-3.62, 1.0, -1.35], 6)], o.r, 6);
        pipe(
          t,
          [
            ...bend([-4.05, 1.02, -1.25], [-4.9, 1.2, -0.9], [-5.1, 1.7, 0.9], 6),
            v(-4.9, 2.2, 2.3),
            v(-4.75, 2.35, 3.8),
          ],
          o.r,
          6,
        );
      },
      { gloss: 0.4 },
    );
  },
});

/** A keyhole for a very large key, and a thread for a very long day. */
export const keyhole = piece({
  id: 'in_i101_3_keyhole',
  name: 'Back door with a keyhole',
  shelf: 'walls',
  zero: 'wall',
  params: { skin: skin('navy') },
  build(o, m) {
    m.part('trim', (t) => {
      for (const [x0, x1, y0, y1] of [
        [-0.74, -0.6, 0, 2.24],
        [0.6, 0.74, 0, 2.24],
        [-0.74, 0.74, 2.1, 2.24],
      ] as const)
        soft(t, x0, x1, y0, y1, -0.1, 0, 0.02);
    });
    m.part(o.skin, (t) => soft(t, -0.6, 0.6, 0, 2.1, -0.06, 0, 0.02), { gloss: 0.6 });
    m.part(
      `${o.skin}+`,
      (t) => {
        for (const y of [0.18, 1.48]) soft(t, -0.44, 0.44, y, y + 0.44, -0.08, -0.04, 0.02);
      },
      { gloss: 0.6 },
    );
    m.part('brass', (t) => board(t, round(20, 0.27, 0, 1.05, 1.2), -0.09, 0.04, 0.012), shiny);
    m.part(
      'soot',
      (t) => {
        board(t, round(14, 0.09, 0, 1.12), -0.096, 0.01);
        board(t, [p(-0.045, 1.1), p(0.045, 1.1), p(0.085, 0.86), p(-0.085, 0.86)], -0.096, 0.01);
      },
      flat,
    );
  },
});

/** A sock, two metres of it. Pull the thread and it goes; and there is somebody in the toe. */
export const sock = piece({
  id: 'in_i101_3_sock',
  name: 'Sock on a line',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { a: skin('leaf'), b: skin('snow', 'And') },
  build(o, m) {
    const y = 2.35;
    m.part(
      'wood',
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, s * 0.95 - 0.06, s * 0.95 + 0.06, 0, y + 0.1, -0.06, 0.06, 0.02);
          soft(t, s * 0.95 - 0.08, s * 0.95 + 0.08, 0, 0.09, -0.4, 0.4, 0.02);
        }
        pipe(t, [v(-1.05, y, 0), v(1.05, y, 0)], 0.045, 7);
      },
      { gloss: 0.4 },
    );
    m.part(
      'sunflower',
      (t) => {
        for (const x of [-0.24, 0.24]) soft(t, x - 0.04, x + 0.04, y - 0.16, y + 0.12, -0.09, 0.09, 0.02);
      },
      { gloss: 0.6 },
    );
    const n = 7;
    const each = 0.19;
    const top = y - 0.08;
    m.toy(
      {
        name: 'thread’s end',
        kind: 'once',
        secs: 4.5,
        sound: 'whirr',
        says: [
          'Oh. That was somebody’s sock.',
          'There’s always one more pull in it.',
          'He says it was draughty anyway.',
        ],
      },
      () => {
        m.part('tomato', (t) => soft(t, -0.36, 0.36, top - 0.26, top, -0.2, 0.2, 0.06), { gloss: 0.1 });
        for (let i = 0; i < n; i++)
          m.move({ k: 'bob', way: [0, i * each + 0.02, 0], every: 4.5 }, () =>
            m.part(
              i % 2 ? o.b : o.a,
              (t) =>
                soft(
                  t,
                  -0.32 + i * 0.004,
                  0.32 - i * 0.004,
                  top - 0.26 - (i + 1) * each,
                  top - 0.24 - i * each,
                  -0.17,
                  0.17,
                  0.045,
                ),
              { gloss: 0.1 },
            ),
          );
        m.move({ k: 'bob', way: [0, n * each + 0.02, 0], every: 4.5 }, () => {
          const f = top - 0.26 - n * each;
          m.part(
            o.a,
            (t) => {
              soft(t, -0.3, 0.3, f - 0.26, f + 0.02, -0.18, 0.18, 0.08);
              soft(t, -0.72, 0.1, f - 0.36, f - 0.06, -0.19, 0.19, 0.12);
            },
            { gloss: 0.1 },
          );
          m.part(
            'tomato',
            (t) => {
              soft(t, -0.84, -0.56, f - 0.37, f - 0.07, -0.2, 0.2, 0.12);
              soft(t, 0.1, 0.34, f - 0.34, f - 0.06, -0.19, 0.19, 0.1);
            },
            { gloss: 0.1 },
          );
        });
        // Pull here.
        m.move({ k: 'bob', way: [0, -0.2, 0], every: 0.9 }, () => {
          m.part('red', (t) => pipe(t, [v(0.62, y, -0.05), v(0.63, 1.3, -0.12)], 0.022, 5));
          m.part('gold', (t) => m2ring(t, 0.63, 1.17, -0.12, 0.13), shiny);
        });
      },
    );
    m.at({ at: [-0.05, 0, 0.02], scale: 1.45, deg: 12 }, () => mouse(m, 'tabby', 'none'));
    m.solid(-1, 1, -0.25, 0.25, y);
  },
});
function m2ring(t: number[], x: number, y: number, z: number, r: number): void {
  pipe(
    t,
    Array.from({ length: 13 }, (_, i) => v(x + cos((i / 12) * TAU) * r, y + sin((i / 12) * TAU) * r, z)),
    0.034,
    6,
  );
}

/** Lunch, which the thread goes through. It is hard to say which is which. */
export const spaghetti = piece({
  id: 'in_i101_3_lunch',
  name: 'Spaghetti',
  shelf: 'work',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('pool', 'Bowl') },
  build(o, m) {
    // The table is a reel.
    m.at({}, () => reelOn(m, 0.5, 0.72, 'butter', 'larch', 3));
    m.toy(
      {
        name: 'spaghetti',
        kind: 'once',
        secs: 3,
        sound: 'swish',
        says: ['He’s been chewing that bit since ten.', 'One of these is lunch.', 'Knit one, slurp one.'],
      },
      () => {
        m.part(
          o.skin,
          (t) =>
            lathe(
              t,
              [p(0, 0.72), p(0.16, 0.72), p(0.36, 0.95), p(0.39, 0.98), p(0.35, 0.98), p(0, 0.86)],
              18,
            ),
          shiny,
        );
        m.part(
          'butter',
          (t) => {
            dome(t, 0, 0.9, 0, 0.32, 0.17, 14, 4);
            for (let i = 0; i < 9; i++) {
              const a = i * 0.7;
              pipe(
                t,
                bend(
                  [cos(a) * 0.3, 0.95, sin(a) * 0.3],
                  [cos(a + 1) * 0.2, 1.2, sin(a + 1) * 0.2],
                  [cos(a + 2.2) * 0.28, 0.95, sin(a + 2.2) * 0.28],
                  6,
                ),
                0.022,
                5,
              );
            }
          },
          { gloss: 0.5 },
        );
        m.part(
          'red',
          (t) => {
            dome(t, 0.02, 1.02, 0.04, 0.15, 0.08, 10, 3);
          },
          { gloss: 0.8 },
        );
        m.part('mahogany', (t) => {
          for (const [x, z] of [
            [-0.03, 0],
            [0.09, 0.09],
            [0.05, -0.07],
          ] as const)
            ball(t, x, 1.11, z, 0.055, 1, 8, 5);
        });
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0.16, 1, -0.1], rate: 0.9 }, () =>
          m.part(
            'chrome',
            (t) => {
              pipe(t, [v(0.16, 1.02, -0.1), v(0.2, 1.62, -0.12)], [0.03, 0.022], 6);
              for (const k of [-1, 0, 1])
                pipe(t, [v(0.16 + k * 0.035, 1.02, -0.1), v(0.16 + k * 0.035, 0.9, -0.1)], 0.01, 4);
            },
            shiny,
          ),
        );
      },
    );
    m.place([0.1, 0, 0.85], 'eat', 'stand', 0);
  },
});

/** A tomato full of pins, soft to look at. */
export const cushion = piece({
  id: 'in_i101_3_cushion',
  name: 'Pin cushion',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.75, 0.3, 1.2, 0.05), skin: skin('tomato') },
  build(o, m) {
    const { r } = o;
    m.toy(
      {
        name: 'pin cushion',
        kind: 'once',
        secs: 1.2,
        sound: 'squeak',
        says: ['Please don’t sit. Please, please don’t sit.', 'Soft. For a bit.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, -0.07, 0], every: 0.4 }, () => {
          m.part(
            o.skin,
            (t) => {
              ball(t, 0, r * 0.62, 0, r, 0.66, 16, 8);
            },
            { gloss: 0.15 },
          );
          m.part(
            `${o.skin}-`,
            (t) => {
              for (let i = 0; i < 6; i++) {
                const a = (i / 6) * TAU;
                pipe(
                  t,
                  Array.from({ length: 6 }, (_, k) => {
                    const e = 0.1 + k * 0.25;
                    return v(
                      cos(a) * sin(e) * r * 1.005,
                      r * 0.62 + cos(e) * r * 0.665,
                      sin(a) * sin(e) * r * 1.005,
                    );
                  }),
                  0.02,
                  4,
                );
              }
            },
            flat,
          );
          m.part('leaf', (t) => {
            for (let i = 0; i < 5; i++) {
              const a = (i / 5) * TAU + 0.3;
              pipe(
                t,
                [
                  v(0, r * 1.29, 0),
                  v(cos(a) * r * 0.24, r * 1.31, sin(a) * r * 0.24),
                  v(cos(a) * r * 0.48, r * 1.16, sin(a) * r * 0.48),
                ],
                [0.05, 0.07, 0.012],
                5,
              );
            }
          });
        }),
    );
    const cs = ['sunflower', 'pool', 'snow', 'plum', 'leaf', 'flamingo', 'navy'];
    for (let i = 0; i < 7; i++) {
      const a = i * 0.93 + 0.4;
      const e = 0.62 + (i % 3) * 0.22;
      const at = (k: number) =>
        v(cos(a) * sin(e) * r * k, r * 0.62 + cos(e) * r * 0.66 * k, sin(a) * sin(e) * r * k);
      m.part('chrome', (t) => pipe(t, [at(0.9), at(1.5)], 0.014, 4), shiny);
      m.part(
        cs[i]!,
        (t) => {
          const q = at(1.54);
          ball(t, q[0], q[1], q[2], 0.075, 1, 8, 5);
        },
        shiny,
      );
    }
  },
});

/** All the loose ends of the week, in a ball, and somebody walking on it. */
export const woolBall = piece({
  id: 'in_i101_3_ball',
  name: 'Ball of ends',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.62, 0.3, 1.2, 0.02), skin: skin('plum') },
  build(o, m) {
    const { r } = o;
    m.toy(
      {
        name: 'ball of ends',
        on: true,
        sound: 'meow',
        says: [
          'It’s not lost. It’s in there somewhere.',
          'Left a bit. Left a bit. Purrfect.',
          'She’s done eleven miles today.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [1, 0, 0], at: [0, r, 0], rate: 0.16 }, () => {
          m.part(o.skin, (t) => ball(t, 0, r, 0, r * 0.97, 1, 16, 9), { gloss: 0.1 });
          for (const [i, c] of ['flamingo', 'sunflower', 'pool', 'plum-'].entries())
            m.part(
              c,
              (t) => {
                for (let k = 0; k < 2; k++) {
                  const [a, b] = [i * 1.1 + k * 0.5, i * 0.8 + k * 1.7];
                  m.at({}, () => {
                    pipe(
                      t,
                      Array.from({ length: 17 }, (_, j) => {
                        const g = (j / 16) * TAU;
                        const [x0, y0, z0] = [cos(g), sin(g), 0.12 * k];
                        const [x1, z1] = [x0 * cos(a) + z0 * sin(a), z0 * cos(a) - x0 * sin(a)];
                        return v(
                          x1 * r * 0.98,
                          r + (y0 * cos(b) - z1 * sin(b)) * r * 0.98,
                          (y0 * sin(b) + z1 * cos(b)) * r * 0.98,
                        );
                      }),
                      0.028,
                      5,
                    );
                  });
                }
              },
              { gloss: 0.15 },
            );
        });
        m.move({ k: 'bob', way: [0, 0.03, 0], every: 0.5 }, () =>
          m.at({ at: [0, r * 1.98, 0], deg: 20, scale: 1.35 }, () => catSitting(m, 'ginger')),
        );
      },
    );
  },
});

/** Little reels go by, to be told apart from the big ones. */
export const line = piece({
  id: 'in_i101_3_belt',
  name: 'Belt of reels',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 4, 2, 8, 0.1), skin: skin('three') },
  build(o, m) {
    const cs = ['tomato', 'sunflower', 'leaf', 'pool', 'plum', 'flamingo'];
    beltOf(
      m,
      {
        w: o.w,
        n: 6,
        slow: 15,
        skin: o.skin,
        says: [
          'Red, yellow, green, blue, purple, pink. Then red. Nobody argues with it.',
          'Mind your sleeves. And your jumper. And your socks.',
        ],
      },
      (i) => reelOn(m, 0.17, 0.38, cs[i % 6]!, 'larch', 3),
    );
    m.place([o.w * 0.2, 0, -0.85], 'work', 'work', 180);
    m.place([-o.w * 0.24, 0, -0.85], 'work', 'work', 180);
  },
});

/** Scissors on the wall, chained up, after last time. */
export const scissors = piece({
  id: 'in_i101_3_scissors',
  name: 'Scissors',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 1.3, 0.6, 2.4, 0.1), skin: skin('tomato') },
  build(o, m) {
    const s = o.s;
    m.toy(
      {
        name: 'scissors',
        kind: 'once',
        secs: 1.8,
        sound: 'swish',
        says: ['Snip. Only pretend.', 'No. Not in here. Never in here.'],
      },
      () => {
        for (const k of [-1, 1])
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: k * 0.24, every: 0.6 }, () =>
            m.at({ tip: k * 20 }, () => {
              m.part(
                'chrome',
                (t) =>
                  board(
                    t,
                    [
                      p(-0.06 * s, -0.1 * s),
                      p(0.06 * s, -0.1 * s),
                      p(0.05 * s, 0.1 * s),
                      p(k * 0.015 * s, 0.62 * s),
                      p(-0.05 * s, 0.1 * s),
                    ],
                    -0.05 - (k > 0 ? 0.03 : 0),
                    0.03,
                    0.006,
                  ),
                shiny,
              );
              m.part(
                o.skin,
                (t) => {
                  pipe(t, [v(0, -0.08 * s, -0.05), v(-k * 0.03 * s, -0.26 * s, -0.05)], 0.035 * s, 6);
                  pipe(
                    t,
                    Array.from({ length: 13 }, (_, i) =>
                      v(
                        -k * 0.05 * s + cos((i / 12) * TAU) * 0.13 * s,
                        -0.4 * s + sin((i / 12) * TAU) * 0.17 * s,
                        -0.05,
                      ),
                    ),
                    0.036 * s,
                    6,
                  );
                },
                shiny,
              );
            }),
          );
      },
    );
    m.part('gold', (t) => board(t, star(8, 0.05 * s, 0.035 * s), -0.12, 0.05), shiny);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I101-3',
  name: 'Thread mill',
  w: 12.4,
  d: 7.6,
  h: 3.9,
  floor: 'boards',
  paper: 'plain',
  paint: { floor: 'birch', floor2: 'oat' },
  says: [
    'Don’t pull it. All right, once.',
    'I’ve lost the end. I had it in March.',
    'It goes in at the keyhole. We’ve never asked what’s behind the door.',
    'A stitch in time saves nine. We make the nine.',
    'Is that my cardigan? It was my cardigan.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.2, w: 1.7, h: 2.5, c: 'navy' },
    { kind: 'window', wall: 'back', along: 4.75, w: 1.7, h: 1.6, up: 1.5, bars: 'grid' },
    { kind: 'window', wall: 'back', along: 0.05, w: 1.5, h: 1.5, up: 1.7, bars: 'grid' },
    { kind: 'window', wall: 'back', along: -2.95, w: 1.2, h: 1.5, up: 1.7, bars: 'grid' },
    { kind: 'window', wall: 'front', along: 4, w: 1.6, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: -3.6, w: 1.6, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i101_3_reel', at: [4.35, 0, 2.2], o: { skin: 'tomato' } },
    { p: 'in_i101_3_reel', at: [1.5, 0, 2.45], o: { skin: 'sunflower' } },
    { p: 'in_i101_3_reel', at: [-1.6, 0, 2.35], o: { skin: 'teal' } },
    { p: 'in_i101_3_thread', at: [0, 0, 0] },
    { p: 'in_i101_3_keyhole', wall: ['left', -0.9, 0] },
    { p: 'in_i101_3_needle', at: [-3.35, 0, -0.65], deg: 60, o: { h: 2.9, lean: -8 } },
    { p: 'in_i101_3_lunch', at: [-3.85, 0, -1.4], deg: 10 },
    { p: 'in_i101_3_belt', at: [0.1, 0, 1.05], o: { w: 4.4 } },
    { p: 'in_i101_3_sock', at: [3.5, 0, -1.7], deg: -8 },
    { p: 'in_i101_3_cushion', at: [-1.7, 0, -1.9] },
    { p: 'in_i101_3_ball', at: [-5.1, 0, 1.4], deg: 10 },
    { p: 'in_i101_3_scissors', wall: ['left', 2.2, 2.2] },
    { p: 'in_w1_lamp', at: [3.6, 0, -0.4], o: { drop: 0.8, skin: 'one' } },
    { p: 'in_w1_lamp', at: [0, 0, 0.1], o: { drop: 0.8, skin: 'one' } },
    { p: 'in_w1_lamp', at: [-4, 0, -0.9], o: { drop: 0.8, skin: 'one' } },
    { p: 'in_doormat', at: [0.2, 0, -3.4], o: { w: 1.4 } },
  ],
};
export default room;
