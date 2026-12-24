import { steam } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin, yes } from '../../../../inside/furniture';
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
  sin,
  soft,
  type Tris,
  v,
} from '../../../../inside/shapes';
import { speck } from '../../../../inside/shell';
import {
  around,
  bx,
  chip,
  disc,
  egg,
  facing2,
  flat,
  glass,
  lit,
  matt,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  smile,
  splat,
} from './_shed';

/** The candle maker's: nothing in here has a corner any more. It has all dripped. */

const WAX = ['cream2', 'icing', 'butter', 'mauve', 'mintice', 'apricot', 'powder'] as const;

/** Wax run over an edge along x, from x0 to x1 at height y, hanging in front of z. */
function drips(
  t: Tris,
  x0: number,
  x1: number,
  y: number,
  z: number,
  long = 0.3,
  seed = 1,
  step = 0.13,
): void {
  const n = Math.max(2, Math.round((x1 - x0) / step));
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) / n) * (x1 - x0);
    const l = long * (0.25 + speck(i, seed) * 0.8);
    const r = 0.045 + speck(i, seed + 4) * 0.025;
    pipe(t, [v(x, y, z), v(x, y - l * 0.7, z), v(x, y - l, z)], [r, r * 0.8, r * 1.05], 6);
  }
  soft(t, x0, x1, y - 0.03, y + 0.05, z - 0.05, z + 0.06, 0.035);
}

/** A flame, its foot at (x, y, z). */
function flame(m: RoomMaker, x: number, y: number, z: number, h = 0.14): void {
  m.move({ k: 'flicker', at: [x, y, z], by: 0.16, rate: 0.7 }, () => {
    m.part(
      'flame',
      (t) => lathe(t, [p(0, y), p(h * 0.3, y + h * 0.3), p(h * 0.16, y + h * 0.68), p(0, y + h)], 6, x, z),
      lit,
    );
    m.part(
      'neonyellow',
      (t) => lathe(t, [p(0, y + 0.004), p(h * 0.15, y + h * 0.24), p(0, y + h * 0.6)], 5, x, z - h * 0.17),
      lit,
    );
  });
}

/** Shelves of candles from wall to wall: three rows, no two alike. */
export const wall = piece({
  id: 'in_i001_2_wall',
  name: 'A thousand candles',
  shelf: 'lights',
  zero: 'wall',
  params: { w: size('Width', 5, 1.5, 8, 0.1), n: count('Rows', 3, 1, 4), seed: count('Whose', 1, 1, 9) },
  build(o, m) {
    const step = 0.3;
    const k = Math.floor(o.w / step);
    const all: [number, number, number, number][] = [];
    for (let r = 0; r < o.n; r++) {
      const y = r * 0.72;
      m.part('walnut', (t) => bx(t, 0, y - 0.07, -0.17, o.w, 0.07, 0.34, 0.02));
      m.part(
        'cream2',
        (t) => drips(t, -o.w / 2, o.w / 2, y - 0.01, -0.34, 0.26, o.seed * 7 + r, 0.16),
        satin,
      );
      for (let i = 0; i < k; i++) {
        const q = speck(i + r * 31, o.seed);
        const x = -o.w / 2 + (i + 0.5) * (o.w / k) + (q - 0.5) * 0.06;
        all.push([x, y, 0.16 + speck(i + r * 17, o.seed + 3) * 0.26, Math.floor(q * 97) % WAX.length]);
      }
    }
    WAX.forEach((c, j) =>
      m.part(
        c,
        (t) => {
          for (const [x, y, h, w] of all)
            if (w === j) {
              const r = h < 0.22 ? 0.09 : 0.055;
              lathe(
                t,
                [p(0, y), p(r * 1.5, y), p(r, y + 0.04), p(r, y + h), p(r * 0.4, y + h + 0.012), p(0, y + h)],
                8,
                x,
                -0.16,
              );
            }
        },
        satin,
      ),
    );
    m.toy(
      {
        name: 'every candle',
        on: true,
        sound: 'swish',
        says: ['Ffffffff. All of them. In one!', 'And back they come. They sulk if you leave them out.'],
      },
      () => {
        for (const [x, y, h] of all) flame(m, x, y + h, -0.16, 0.15);
        for (const s of SIDES) m.lamp([s * o.w * 0.27, o.n * 0.36, -0.6], 'flame', 1.1, 5);
      },
    );
  },
});

/** The chimney is a candle, and it starts down here. Somebody has carved steps for a mouse. */
export const chimney = piece({
  id: 'in_i001_2_chimney',
  name: 'The foot of the big candle',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How thick', 0.8, 0.4, 1.2, 0.05), h: size('Up to', 3.5, 2.4, 5, 0.1) },
  build(o, m) {
    const { r, h } = o;
    m.part(
      'brass',
      (t) => {
        lathe(
          t,
          [p(0, 0), p(r * 1.45, 0), p(r * 1.55, 0.1), p(r * 1.5, 0.22), p(r * 1.38, 0.12), p(0, 0.12)],
          22,
        );
        pipe(
          t,
          bend([r * 1.45, 0.12, 0], [r * 2.3, 0.5, 0], [r * 1.5, 0.75, 0], 6).map(([x, y]) =>
            v(x * 0.7, y, -x * 0.72),
          ),
          0.06,
          7,
        );
      },
      shiny,
    );
    m.part('cream2', (t) => lathe(t, [p(0, 0.1), p(r * 1.1, 0.1), p(r, 0.3), p(r, h), p(0, h)], 20), satin);
    m.part(
      'snow',
      (t) => {
        around(11, (c, s, i) => {
          const l = 0.6 + speck(i, 3) * 1.9;
          const q = 0.1 + speck(i, 8) * 0.07;
          pipe(
            t,
            [
              v(c * r * 0.97, h, s * r * 0.97),
              v(c * r, h - l * 0.8, s * r),
              v(c * r * 1.02, h - l, s * r * 1.02),
            ],
            [q, q * 0.85, q * 1.3],
            7,
          );
        });
      },
      satin,
    );
    // A mouse's front door, half way round.
    m.at({ at: [0.1, 0.12, -r * 0.99], deg: -6 }, () => {
      m.toy(
        {
          name: 'small front door',
          kind: 'once',
          secs: 3,
          sound: 'squeak',
          says: ['No heating bills.', 'Shh. It’s a night-light, and it’s day.', 'Mind the wet wax.'],
        },
        () => {
          m.part(
            'coffee',
            (t) =>
              board(
                t,
                [p(-0.15, 0), p(0.15, 0), p(0.15, 0.24), p(0.08, 0.35), p(-0.08, 0.35), p(-0.15, 0.24)],
                -0.02,
                0.02,
              ),
            { glow: 0.25 },
          );
          m.move({ k: 'open', axis: [0, 1, 0], at: [-0.14, 0, -0.03], by: 1.9 }, () => {
            m.part(
              'plum',
              (t) =>
                board(
                  t,
                  [
                    p(-0.14, 0.01),
                    p(0.14, 0.01),
                    p(0.14, 0.23),
                    p(0.075, 0.335),
                    p(-0.075, 0.335),
                    p(-0.14, 0.23),
                  ],
                  -0.05,
                  0.03,
                  0.008,
                ),
              satin,
            );
            m.part('gold', (t) => ball(t, 0.09, 0.16, -0.06, 0.018, 1, 6, 4), shiny);
          });
          m.move({ k: 'open', way: [0, 0, -0.14] }, () => {
            m.part('steel', (t) => {
              egg(t, 0, 0.08, 0.05, 0.065, 0.08, 0.05, 8, 5);
              ball(t, 0, 0.19, 0.03, 0.055, 0.95, 8, 5);
              for (const s of SIDES) ball(t, s * 0.05, 0.245, 0.035, 0.033, 1, 7, 4);
            });
            m.part(
              'ink',
              (t) => {
                for (const s of SIDES) ball(t, s * 0.022, 0.2, -0.02, 0.01, 1.2, 5, 3);
              },
              shiny,
            );
            m.part('tomato', (t) => lathe(t, [p(0.045, 0.235), p(0, 0.32)], 7, 0, 0.03));
          });
        },
      );
    });
    m.solidRound(0, 0, r * 1.5, 1.6);
  },
});

/** The dipping wheel: down they go, up they come, a coat fatter. */
export const dipper = piece({
  id: 'in_i001_2_dipper',
  name: 'Dipping wheel',
  shelf: 'work',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('three', 'Wax') },
  build(o, m) {
    m.part(
      'copper',
      (t) =>
        lathe(
          t,
          [
            p(0, 0.1),
            p(0.78, 0.1),
            p(0.9, 0.25),
            p(0.88, 0.78),
            p(0.95, 0.82),
            p(0.95, 0.88),
            p(0.8, 0.86),
            p(0.8, 0.7),
            p(0, 0.7),
          ],
          22,
        ),
      shiny,
    );
    m.part('iron', (t) =>
      around(4, (c, s) => rod(t, v(c * 0.72, 0, s * 0.72), v(c * 0.68, 0.16, s * 0.68), 0.06, 6)),
    );
    m.part(o.skin, (t) => disc(t, 0, 0.77, 0, 0.82, 22), { gloss: 0.9 });
    m.part(
      o.skin,
      (t) =>
        around(13, (c, s, i) =>
          pipe(
            t,
            [v(c * 0.94, 0.88, s * 0.94), v(c * 0.93, 0.8 - speck(i, 6) * 0.35, s * 0.93)],
            [0.07, 0.055],
            6,
          ),
        ),
      satin,
    );
    m.part('walnut', (t) => rod(t, v(0, 0.7, 0), v(0, 2.12, 0), 0.055, 8));
    m.toy(
      {
        name: 'dipping wheel',
        on: true,
        sound: 'glug',
        says: ['Dunk. Wait. Dunk. That’s the whole job.', 'Forty dips makes a fat one.'],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.05 }, () => {
          m.part('walnut', (t) => {
            for (const a of [0, 45, 90, 135]) {
              const [c, s] = [cos((a / 180) * 3.14159), sin((a / 180) * 3.14159)];
              rod(t, v(c * 0.72, 1.98, s * 0.72), v(-c * 0.72, 1.98, -s * 0.72), 0.03, 5);
            }
          });
          m.part('gold', (t) => ball(t, 0, 2.16, 0, 0.09, 1, 9, 6), shiny);
          around(8, (c, s, i) =>
            m.move({ k: 'bob', way: [0, -0.55, 0], every: 4.8, phase: i / 8 }, () => {
              const [x, z] = [c * 0.62, s * 0.62];
              m.part('linen', (t) => rod(t, v(x, 1.98, z), v(x, 1.66, z), 0.01, 4));
              m.part(
                [o.skin, 'icing', 'mauve', 'mintice'][i % 4]!,
                (t) => lathe(t, [p(0, 1.18), p(0.075, 1.22), p(0.05, 1.68), p(0, 1.7)], 8, x, z),
                satin,
              );
            }),
          );
        }),
    );
    steam(m, 0.3, 0.85, -0.2, 2, 'snow', 1.6);
    m.solidRound(0, 0, 0.95, 1.2);
    m.place([0, 0, -1.35], 'work', 'work', 180);
    m.place([1.36, 0, 0.1], 'work', 'work', 90);
  },
});

/** It is the building's birthday. It's on the cake. */
export const cake = piece({
  id: 'in_i001_2_cake',
  name: 'Birthday cake for the building',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'walnut',
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.4, 0),
            p(0.36, 0.08),
            p(0.14, 0.14),
            p(0.14, 0.5),
            p(0.72, 0.56),
            p(0.74, 0.62),
            p(0, 0.62),
          ],
          18,
        ),
      satin,
    );
    m.part(
      'snow',
      (t) => {
        drum(t, 0, 0, 0.62, 0.64, 0.7, 22, 0.008);
        drum(t, 0, 0, 0.93, 0.98, 0.605, 22, 0.02);
        around(18, (c, s) => ball(t, c * 0.6, 0.67, s * 0.6, 0.05, 0.9, 6, 4));
      },
      satin,
    );
    m.part('icing', (t) => drum(t, 0, 0, 0.64, 0.97, 0.6, 22, 0.04));
    m.part('jam', (t) => around(12, (c, s) => ball(t, c * 0.5, 1.0, s * 0.5, 0.045, 1, 7, 4)), shiny);
    // The house on top, and its own candle of a chimney.
    m.part('apricot', (t) => bx(t, -0.06, 0.98, 0.04, 0.42, 0.26, 0.34, 0.01));
    m.part('pine', (t) => {
      facing2(t, [v(-0.31, 1.22, -0.17), v(0.19, 1.22, -0.17), v(0.19, 1.42, 0.04), v(-0.31, 1.42, 0.04)]);
      facing2(t, [v(-0.31, 1.22, 0.25), v(0.19, 1.22, 0.25), v(0.19, 1.42, 0.04), v(-0.31, 1.42, 0.04)]);
    });
    m.part('apricot-', (t) => {
      for (const x of [-0.27, 0.15]) facing2(t, [v(x, 1.23, -0.12), v(x, 1.23, 0.2), v(x, 1.4, 0.04)]);
    });
    m.part('plum', (t) => chip(t, -0.02, 0.98, -0.134, 0.1, 0.17), flat);
    m.part(
      'neonyellow',
      (t) => {
        for (const x of [-0.18, 0.1]) chip(t, x, 1.05, -0.134, 0.07, 0.08);
      },
      { ...flat, glow: 0.9 },
    );
    m.part('cream2', (t) => drum(t, 0.3, 0.02, 0.98, 1.52, 0.055, 9, 0.01), satin);
    m.toy(
      {
        name: 'birthday cake',
        on: true,
        sound: 'cheer',
        says: ['Make a wish! It wished for a garage.', 'A hundred and one today. It doesn’t look it.'],
      },
      () => {
        flame(m, 0.3, 1.52, 0.02, 0.22);
        around(7, (c, s, i) => {
          if (i !== 0) flame(m, c * 0.36, 1.14, s * 0.36, 0.11);
        });
        m.lamp([0.3, 1.85, -0.1], 'flame', 1, 4);
      },
    );
    around(7, (c, s, i) => {
      if (i !== 0)
        m.part(WAX[i % 7]!, (t) => drum(t, c * 0.36, s * 0.36, 0.97, 1.14, 0.022, 6, 0.004), satin);
    });
    m.place([0, 0, -1.05], 'watch', 'stand', 180);
  },
});

/** The only thing in here that isn't lit. Nobody has told it. */
export const bulb = piece({
  id: 'in_i001_2_bulb',
  name: 'Light bulb',
  shelf: 'lights',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'two',
      (t) => {
        drum(t, 0, 0, 0.36, 0.44, 0.27, 14, 0.035);
        around(3, (c, s) => rod(t, v(c * 0.18, 0.38, s * 0.18), v(c * 0.24, 0, s * 0.24), 0.03, 5));
      },
      satin,
    );
    m.toy(
      {
        name: 'light bulb',
        sound: 'click',
        says: ['Oh! It works. It’s so embarrassed.', 'It only came to ask about a job.'],
      },
      () => {
        m.part(
          'chrome',
          (t) => {
            for (let i = 0; i < 4; i++) drum(t, 0, 0, 0.45 + i * 0.045, 0.49 + i * 0.045, 0.1, 10, 0.012);
            drum(t, 0, 0, 0.44, 0.46, 0.06, 8, 0);
          },
          shiny,
        );
        m.part(
          'ice',
          (t) =>
            lathe(
              t,
              [p(0.09, 0.63), p(0.12, 0.7), p(0.24, 0.9), p(0.25, 1.05), p(0.17, 1.2), p(0, 1.26)],
              16,
            ),
          glass,
        );
        m.part(
          'bulb',
          (t) =>
            lathe(
              t,
              [p(0.06, 0.66), p(0.1, 0.72), p(0.21, 0.92), p(0.22, 1.05), p(0.14, 1.17), p(0, 1.22)],
              14,
            ),
          { glow: 1, gloss: 1, casts: false },
        );
        m.lamp([0, 1.0, -0.4], 'bulb', 1.3, 4.5);
      },
    );
    m.part(
      'ink',
      (t) => {
        for (const s of SIDES) ball(t, s * 0.075, 1.02, -0.245, 0.026, 1.2, 7, 4);
      },
      shiny,
    );
    m.part(
      'coral',
      (t) => {
        for (const s of SIDES) plate(t, s * 0.14, 0.95, -0.215, 0.03, 0.01, 8);
      },
      flat,
    );
    smile(m, 0, 0.93, -0.252, 0.07, 0.007);
  },
});

/** A moth, on his holidays. */
export const moth = piece({
  id: 'in_i001_2_moth',
  name: 'Moth on his holidays',
  shelf: 'pets',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part('larch', (t) => {
      for (const s of SIDES) {
        rod(t, v(s * 0.3, 0.02, -0.5), v(s * 0.3, 0.95, 0.42), 0.028, 5);
        rod(t, v(s * 0.3, 0.02, 0.35), v(s * 0.3, 0.42, -0.3), 0.028, 5);
      }
      rod(t, v(-0.3, 0.93, 0.4), v(0.3, 0.93, 0.4), 0.028, 5);
      rod(t, v(-0.3, 0.4, -0.3), v(0.3, 0.4, -0.3), 0.028, 5);
    });
    for (const [i, c] of (['tomato', 'snow', 'tomato', 'snow', 'tomato'] as const).entries())
      m.part(
        c,
        (t) => {
          const x = -0.26 + i * 0.13;
          const way = [v(0, 0.92, 0.4), v(0, 0.5, 0.2), v(0, 0.3, 0), v(0, 0.39, -0.3)];
          for (let k = 0; k < 3; k++)
            facing2(t, [
              v(x - 0.066, way[k]![1], way[k]![2]),
              v(x + 0.066, way[k]![1], way[k]![2]),
              v(x + 0.066, way[k + 1]![1], way[k + 1]![2]),
              v(x - 0.066, way[k + 1]![1], way[k + 1]![2]),
            ]);
        },
        matt,
      );
    m.toy(
      {
        name: 'moth',
        kind: 'once',
        secs: 2.6,
        sound: 'swish',
        says: [
          'Two weeks, all-inclusive. He’s in heaven.',
          'Factor fifty. He isn’t silly.',
          'He only looks at them. He has learnt.',
        ],
      },
      () => {
        m.at({ at: [0, 0.5, 0.04], lean: 32 }, () => {
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0.05], by: 0.35, every: 0.18 }, () => {
            m.part('biscuit', (t) => {
              for (const s of SIDES) {
                board(
                  t,
                  [
                    p(s * 0.06, 0.06),
                    p(s * 0.42, 0.42),
                    p(s * 0.54, 0.3),
                    p(s * 0.44, 0.04),
                    p(s * 0.1, -0.04),
                  ],
                  0.06,
                  0.02,
                );
                board(
                  t,
                  [p(s * 0.07, 0.0), p(s * 0.42, 0.02), p(s * 0.36, -0.22), p(s * 0.1, -0.12)],
                  0.07,
                  0.02,
                );
              }
            });
            m.part(
              'marigold',
              (t) => {
                for (const s of SIDES) plate(t, s * 0.37, 0.22, 0.058, 0.07, 0.01, 10);
              },
              flat,
            );
          });
          m.part(
            'cream',
            (t) => {
              egg(t, 0, 0.02, 0, 0.12, 0.2, 0.11, 10, 6);
              ball(t, 0, 0.29, -0.02, 0.125, 0.95, 11, 7);
            },
            matt,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of SIDES) {
                plate(t, s * 0.055, 0.31, -0.13, 0.05, 0.02, 10);
                pipe(t, bend([s * 0.04, 0.4, 0], [s * 0.08, 0.55, 0], [s * 0.2, 0.56, 0], 4), 0.012, 4);
              }
            },
            shiny,
          );
          smile(m, 0, 0.24, -0.135, 0.07, 0.008);
        });
      },
    );
    // His drink.
    m.part('walnut', (t) => drum(t, 0.55, -0.1, 0, 0.32, 0.13, 10, 0.02));
    m.part(
      'jam',
      (t) => lathe(t, [p(0, 0.33), p(0.045, 0.33), p(0.07, 0.48), p(0, 0.47)], 9, 0.55, -0.1),
      shiny,
    );
    m.part('sunflower', (t) => rod(t, v(0.55, 0.42, -0.1), v(0.6, 0.62, -0.1), 0.01, 4));
  },
});

/** Wax on the floor, in pools, some with footprints; one has a boot still in it. */
export const pools = piece({
  id: 'in_i001_2_pools',
  name: 'Spilt wax',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    r: size('How big', 0.9, 0.3, 1.6, 0.05),
    c: skin('icing'),
    seed: count('Whose', 1, 1, 9),
    boot: yes('A boot', false),
  },
  build(o, m) {
    m.part(o.c, (t) => splat(t, 0, 0.008, 0, o.r, o.seed), { ...flat, gloss: 0.8 });
    m.part(`${o.c}+`, (t) => splat(t, 0.1 * o.r, 0.012, 0.05, o.r * 0.6, o.seed + 2), {
      ...flat,
      gloss: 0.8,
    });
    if (o.boot)
      m.toy(
        {
          name: 'boot',
          kind: 'once',
          secs: 1.6,
          sound: 'squeak',
          says: ['Squelch. No. It’s part of the floor now.', 'He went home in the other one.'],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.13, every: 0.5 }, () => {
            m.part(
              'navy',
              (t) => {
                pipe(t, [v(0, 0.02, 0), v(0, 0.36, 0.02)], [0.095, 0.115], 9);
                egg(t, 0, 0.06, -0.1, 0.09, 0.08, 0.15, 9, 5);
              },
              satin,
            );
            m.part(
              'sunflower',
              (t) => lathe(t, [p(0.118, 0.32), p(0.128, 0.38), p(0.1, 0.38)], 9, 0, 0.02),
              satin,
            );
          }),
      );
  },
});

/** Wax along the top of a wall, come through from the roof. */
export const run = piece({
  id: 'in_i001_2_run',
  name: 'Wax down the wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 5, 1, 12, 0.1),
    h: size('Height', 3.5, 2, 5, 0.1),
    c: skin('cream2'),
    seed: count('Whose', 1, 1, 9),
  },
  build(o, m) {
    const n = Math.round(o.w / 0.36);
    m.part(
      o.c,
      (t) => {
        for (let i = 0; i < n; i++) {
          const x = -o.w / 2 + ((i + 0.5) / n) * o.w;
          const l = 0.2 + speck(i, o.seed) * speck(i, o.seed + 1) * 1.1;
          const r = 0.15 + speck(i, o.seed + 5) * 0.06;
          pipe(
            t,
            [v(x, o.h, -0.1), v(x, o.h - l * 0.75, -0.1), v(x, o.h - l, -0.1)],
            [r, r * 0.62, r * 0.8],
            7,
          );
        }
      },
      satin,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I001-2',
  name: 'Candle maker',
  w: 9.2,
  d: 6,
  h: 3.5,
  floor: 'boards',
  paper: 'plain',
  dim: 0.45,
  paint: {
    floor: 'chestnut',
    floor2: 'walnut',
    wall: 'plum',
    wall2: 'plum',
    trim: 'cream2',
    wood: 'walnut',
    one: 'navy',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'Don’t sneeze. I sneezed once. Took a week.',
    'The tall one? That’s the chimney. We don’t light it indoors.',
    'I had corners when I started here.',
    'Electric? In this house? Shh. It’ll hear.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1.2, w: 1.4, h: 2.5, top: 'round', c: 'plum' },
    { kind: 'window', wall: 'front', along: -1.8, w: 1.2, h: 1.6, up: 1 },
    { kind: 'window', wall: 'left', along: 0.4, w: 1.3, h: 1.7, up: 1.2, top: 'arch', c: 'cream2' },
    { kind: 'window', wall: 'right', along: 0, w: 1.4, h: 1.6, up: 1, c: 'cream2' },
  ],
  pieces: [
    { p: 'in_i001_2_wall', wall: ['back', 0.65, 0.75], o: { w: 5.5, n: 3, seed: 2 } },
    { p: 'in_i001_2_chimney', at: [3.0, 0, 1.6], o: { r: 0.78, h: 3.45 } },
    { p: 'in_i001_2_dipper', at: [-0.7, 0, 0.2] },
    { p: 'in_i001_2_cake', at: [-3.05, 0, -0.65] },
    { p: 'in_i001_2_bulb', at: [3.75, 0, -1.6], deg: 30 },
    { p: 'in_i001_2_moth', at: [1.95, 0, -0.75], deg: -26 },
    { p: 'in_i001_2_pools', at: [-1.7, 0, -2.05], o: { r: 0.72, c: 'icing', seed: 3, boot: true } },
    { p: 'in_i001_2_run', wall: ['back', 0.8], o: { w: 7.2, h: 3.5, seed: 2 } },
    { p: 'in_i001_2_run', wall: ['left', 0], o: { w: 5.6, h: 3.5, seed: 4 } },
    { p: 'in_pegs', wall: ['left', -1.35, 1.45], o: { n: 3, of: 'aprons', boots: true } },
    {
      p: 'in_shelves',
      wall: ['right', -0.8],
      o: { w: 1.8, h: 0.95, of: 'candles', and: 'matches', n: 2, big: 1.6, skin: 'navy' },
    },
    { p: 'in_doormat', at: [1.2, 0, -2.6], o: { w: 1.2 } },
  ],
};
export default room;
