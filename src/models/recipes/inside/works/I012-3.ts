import { steam } from '../../../kit/shelves/insideHome';
import { count, piece, size } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  facing,
  heart,
  lathe,
  p,
  type P2,
  pipe,
  rad,
  sin,
  v,
} from '../../../../inside/shapes';
import { speck } from '../../../../inside/shell';
import {
  appears,
  around,
  bx,
  disc,
  egg,
  eyes,
  flat,
  lit,
  loop,
  matt,
  mouse,
  rod,
  satin,
  shiny,
  SIDES,
  smile,
  TAU,
  warp,
} from './_shed';

/** The pumpkin farm: inside the big one, with the candle lit and the soup on it. */

/** A pumpkin, its foot at y, `r` across. */
function gourd(m: RoomMaker, x: number, y: number, z: number, r: number, c = 'marigold', n = 9): void {
  m.part(
    c,
    (t) =>
      around(n, (a, b) =>
        egg(t, x + a * r * 0.55, y + r * 0.62, z + b * r * 0.55, r * 0.5, r * 0.62, r * 0.5, 8, 6),
      ),
    { gloss: 0.5 },
  );
  m.part('leaf', (t) =>
    pipe(
      t,
      [v(x, y + r * 1.08, z), v(x + r * 0.05, y + r * 1.35, z), v(x + r * 0.25, y + r * 1.5, z)],
      [r * 0.15, r * 0.1, r * 0.12],
      6,
    ),
  );
}

/** The pumpkin's own ribs, round the inside. */
export const ribs = piece({
  id: 'in_i012_3_ribs',
  name: 'Ribs of the pumpkin',
  shelf: 'walls',
  zero: 'wall',
  params: {
    h: size('Height', 3.6, 2, 6, 0.1),
    w: size('How wide', 0.42, 0.2, 1, 0.02),
    pulp: count('Strings of pulp', 2, 0, 5),
    seed: count('Whose', 1, 1, 9),
  },
  build(o, m) {
    m.part(
      'sunflower',
      (t) =>
        pipe(
          t,
          [v(0, 0, -0.08), v(0, o.h * 0.5, -0.14), v(0, o.h - 0.05, -0.08)],
          [o.w * 0.4, o.w * 0.55, o.w * 0.35],
          9,
        ),
      { gloss: 0.5 },
    );
    m.part(
      'honey',
      (t) => {
        for (let i = 0; i < o.pulp; i++) {
          const x = (speck(i, o.seed) - 0.5) * 1.3 + (i % 2 ? 0.35 : -0.35);
          const l = 0.4 + speck(i, o.seed + 1) * 0.7;
          pipe(
            t,
            bend([x, o.h - 0.02, -0.06], [x + 0.12, o.h - l * 0.6, -0.16], [x - 0.04, o.h - l, -0.1], 5),
            [0.03, 0.025, 0.022, 0.02, 0.03],
            5,
          );
        }
      },
      { gloss: 0.6 },
    );
    m.part(
      'cream',
      (t) => {
        for (let i = 0; i < o.pulp; i++) {
          const x = (speck(i, o.seed) - 0.5) * 1.3 + (i % 2 ? 0.35 : -0.35);
          const l = 0.4 + speck(i, o.seed + 1) * 0.7;
          egg(t, x - 0.04, o.h - l - 0.09, -0.1, 0.07, 0.11, 0.035, 8, 5);
        }
      },
      satin,
    );
  },
});

/** The grin, from behind: pull the vine and it lights up outside. */
export const grin = piece({
  id: 'in_i012_3_grin',
  name: 'The grin, from behind',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2.3, 1, 4, 0.1), y: size('How high', 1.15, 0.5, 2.5, 0.05) },
  build(o, m) {
    const w = o.w / 2;
    const up = (x: number): number => o.y + (x / w) * (x / w) * 0.42;
    const teeth: P2[] = [];
    for (let i = 0; i <= 12; i++)
      teeth.push(
        p(
          -w + (i * w) / 6,
          up(-w + (i * w) / 6) + (i % 4 === 2 ? 0.02 : 0.24) + (i === 0 || i === 12 ? -0.1 : 0),
        ),
      );
    for (let i = 12; i >= 0; i--)
      teeth.push(
        p(
          -w + (i * w) / 6,
          up(-w + (i * w) / 6) - (i % 4 === 0 && i % 12 ? 0.02 : 0.3) * (i === 0 || i === 12 ? 0 : 1),
        ),
      );
    m.part(
      'rust',
      (t) => {
        for (let i = 0; i < 12; i++)
          facing(
            t,
            [
              v(teeth[i]![0], teeth[i]![1] + 0.05, -0.02),
              v(teeth[i + 1]![0], teeth[i + 1]![1] + 0.05, -0.02),
              v(teeth[24 - i]![0], teeth[24 - i]![1] - 0.05, -0.02),
              v(teeth[25 - i]![0], teeth[25 - i]![1] - 0.05, -0.02),
            ],
            [0, 0, -1],
          );
      },
      flat,
    );
    m.toy(
      {
        name: 'vine',
        dusk: true,
        sound: 'boing',
        says: [
          'It’s GRINNING! Go and look!',
          'A lady outside dropped her shopping.',
          'Off. (It’s sulking.)',
          'Pull for grin. Pull again for normal.',
        ],
      },
      () => {
        m.part(
          'neonyellow',
          (t) => {
            for (let i = 0; i < 12; i++)
              facing(
                t,
                [
                  v(teeth[i]![0], teeth[i]![1], -0.03),
                  v(teeth[i + 1]![0], teeth[i + 1]![1], -0.03),
                  v(teeth[24 - i]![0], teeth[24 - i]![1], -0.03),
                  v(teeth[25 - i]![0], teeth[25 - i]![1], -0.03),
                ],
                [0, 0, -1],
              );
          },
          lit,
        );
        m.lamp([0, o.y + 0.3, -0.7], 'neonyellow', 1.3, 5);
        m.move({ k: 'swing', axis: [0, 0, 1], at: [w + 0.55, 3.5, -0.3], by: 0.06, every: 1.4 }, () => {
          m.part('meadow', (t) => {
            pipe(
              t,
              bend([w + 0.5, 3.55, -0.12], [w + 0.75, 2.6, -0.34], [w + 0.5, 1.35, -0.36], 8),
              0.035,
              6,
            );
            pipe(
              t,
              Array.from({ length: 13 }, (_, i) =>
                v(w + 0.5 + cos(i * 0.9) * 0.09, 1.35 - i * 0.028, -0.36 + sin(i * 0.9) * 0.09),
              ),
              0.022,
              5,
            );
          });
          m.part('leaf', (t) => {
            for (const [x, y] of [
              [w + 0.8, 2.95],
              [w + 0.42, 2.35],
              [w + 0.84, 1.8],
            ] as const)
              board(t, heart(0.3, x, y), -0.38, 0.03);
          });
        });
      },
    );
  },
});

/** The candle, and the soup on top of it. */
export const soup = piece({
  id: 'in_i012_3_soup',
  name: 'Soup, on the candle',
  shelf: 'cook',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.6, 1.4, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'cream',
        (t) => {
          lathe(
            t,
            [
              p(0, 0),
              p(0.62, 0),
              p(0.66, 0.05),
              p(0.5, 0.09),
              p(0.42, 0.12),
              p(0.4, 0.62),
              p(0.33, 0.6),
              p(0, 0.55),
            ],
            20,
          );
          around(7, (c, s, i) =>
            pipe(
              t,
              [v(c * 0.4, 0.62, s * 0.4), v(c * 0.43, 0.62 - 0.12 - (i % 3) * 0.1, s * 0.43)],
              [0.06, 0.075],
              6,
            ),
          );
        },
        satin,
      );
      for (const [k, c, h] of [
        [1, 'flame', 0.62],
        [0.7, 'marigold', 0.5],
        [0.42, 'neonyellow', 0.36],
      ] as const)
        m.move({ k: 'flicker', at: [0, 0.6, 0], by: 0.12, rate: 0.7 }, () =>
          m.part(
            c,
            (t) =>
              lathe(
                t,
                [p(0, 0.6), p(0.2 * k, 0.72), p(0.15 * k, 0.6 + h * 0.55), p(0, 0.6 + h)],
                10,
                0,
                -0.03 * (1 / k),
              ),
            lit,
          ),
        );
      m.lamp([0, 0.95, -0.75], 'flame', 2, 7);
      m.part(
        'iron',
        (t) => {
          around(
            3,
            (c, s) => pipe(t, [v(c * 0.95, 0, s * 0.95), v(c * 0.78, 1.25, s * 0.78)], 0.045, 6),
            0.52,
            0.52 + TAU,
          );
          lathe(t, [p(0.72, 1.2), p(0.8, 1.2), p(0.8, 1.28), p(0.72, 1.28)], 22);
        },
        satin,
      );
      m.part(
        'plum',
        (t) => {
          lathe(
            t,
            [
              p(0, 1.18),
              p(0.45, 1.2),
              p(0.82, 1.42),
              p(0.94, 1.78),
              p(0.86, 2.02),
              p(0.95, 2.08),
              p(0.93, 2.14),
              p(0.8, 2.08),
              p(0.8, 1.98),
              p(0, 1.98),
            ],
            24,
          );
          for (const s of SIDES) loop(t, s * 0.99, 1.86, 0, 0.14, 0.035, 14, 6);
        },
        { gloss: 0.8 },
      );
      m.part('marigold', (t) => disc(t, 0, 2.0, 0, 0.82, 24), shiny);
      m.toy(
        {
          name: 'soup',
          kind: 'once',
          secs: 3.4,
          sound: 'bubbles',
          says: [
            'Blub. Needs salt.',
            'It’s pumpkin. It’s always pumpkin.',
            'Technically we’re eating the kitchen.',
            'Who put a duck in it?',
          ],
        },
        () => {
          for (let i = 0; i < 6; i++) {
            const [x, z] = [cos(i * 2.4) * 0.45, sin(i * 2.4) * 0.45];
            m.move({ k: 'bob', way: [0, 0.13, 0], every: 0.5 + (i % 3) * 0.13, phase: i / 6 }, () =>
              m.part('sunflower', (t) => ball(t, x, 1.95, z, 0.12, 1, 9, 5), shiny),
            );
          }
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 2, 0], rate: 0.3 }, () => {
            m.part(
              'larch',
              (t) => {
                pipe(t, [v(0.3, 1.9, 0.1), v(0.78, 2.95, 0.3)], [0.05, 0.04], 7);
                ball(t, 0.79, 2.98, 0.3, 0.07, 1, 7, 4);
              },
              satin,
            );
            appears(m, [-0.4, 2.0, 0], () =>
              m.at({ at: [-0.42, 1.94, -0.1], deg: 60 }, () => {
                m.part(
                  'yellow',
                  (t) => {
                    egg(t, 0, 0.1, 0.03, 0.15, 0.12, 0.19, 10, 6);
                    ball(t, 0, 0.28, -0.09, 0.105, 1, 10, 6);
                  },
                  shiny,
                );
                m.part('tomato', (t) => egg(t, 0, 0.26, -0.21, 0.05, 0.02, 0.06, 7, 3), shiny);
                eyes(m, 0, 0.32, -0.17, 0.05, 0.026);
              }),
            );
          });
        },
      );
      steam(m, 0, 2.15, 0, 4, 'snow', 2.6);
      // A mouse with a straw, on a ladder of matchsticks.
      m.part('birch', (t) => {
        for (const s of SIDES)
          rod(t, v(-0.95 + s * 0.1, 0.02, -0.95), v(-0.72 + s * 0.1, 2.05, -0.5), 0.02, 4);
        for (let i = 1; i < 10; i++)
          rod(
            t,
            v(-1.05 + i * 0.023, 0.02 + i * 0.2, -0.95 + i * 0.045),
            v(-0.85 + i * 0.023, 0.02 + i * 0.2, -0.95 + i * 0.045),
            0.015,
            4,
          );
      });
      m.at({ at: [-0.74, 1.88, -0.66], deg: 200, scale: 1.5 }, () => mouse(m, 'mist'));
      m.part('tomato', (t) =>
        pipe(t, [v(-0.66, 2.22, -0.5), v(-0.52, 2.35, -0.38), v(-0.4, 1.98, -0.26)], 0.018, 5),
      );
    });
    m.solidRound(0, 0, 0.98 * o.s, 2);
  },
});

/** Seeds: everybody gets one. */
export const seeds = piece({
  id: 'in_i012_3_seeds',
  name: 'Seeds for cushions',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: {
    n: count('How many', 3, 1, 6),
    r: size('Round something this big', 1.7, 0.8, 4, 0.1),
    from: size('From (degrees)', 200, 0, 360, 5),
    to: size('To (degrees)', 340, 0, 420, 5),
  },
  build(o, m) {
    for (let i = 0; i < o.n; i++) {
      const a = rad(o.from + ((o.to - o.from) * i) / Math.max(1, o.n - 1));
      const [x, z] = [cos(a) * o.r, sin(a) * o.r];
      const deg = -90 - (a * 360) / TAU + 180;
      m.at({ at: [x, 0, z], deg }, () => {
        m.part(
          'cream',
          (t) =>
            warp(
              t,
              (q) => egg(q, 0, 0.2, 0, 0.42, 0.2, 0.55, 16, 7),
              (px, y, pz) => v(px * (1 - (pz + 0.55) * 0.42) * 1.15, y, pz),
            ),
          satin,
        );
        m.part('biscuit', (t) => {
          const q = Array.from({ length: 17 }, (_, k) => {
            const b = (k / 16) * TAU;
            const pz = sin(b) * 0.42;
            return v(cos(b) * 0.31 * (1 - (pz + 0.55) * 0.42) * 1.15, 0.36, pz);
          });
          pipe(t, q, 0.014, 4);
        });
      });
      m.solidRound(x, z, 0.38, 0.4);
      m.place([x, 0.39, z], i % 2 ? 'eat' : 'rest', 'sit', deg);
    }
  },
});

/** A pumpkin with a chisel, doing a person. It's the time of year. */
export const carver = piece({
  id: 'in_i012_3_carver',
  name: 'Pumpkin, carving',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    // The person: marble, or possibly turnip.
    m.part(
      'plum',
      (t) => {
        bx(t, 0.55, 0, 0, 0.62, 0.75, 0.62, 0.04);
        bx(t, 0.55, 0.7, 0, 0.72, 0.1, 0.72, 0.03);
      },
      satin,
    );
    m.part(
      'ivory',
      (t) => {
        lathe(t, [p(0, 0.8), p(0.2, 0.8), p(0.13, 0.92), p(0.13, 1.02), p(0, 1.05)], 12, 0.55, 0);
        egg(t, 0.55, 1.36, 0, 0.27, 0.36, 0.26, 14, 8);
        egg(t, 0.55, 1.36, -0.26, 0.05, 0.09, 0.07, 8, 5);
        for (const s of SIDES) egg(t, 0.55 + s * 0.27, 1.36, 0, 0.05, 0.09, 0.05, 7, 4);
        for (let i = 0; i < 5; i++)
          ball(t, 0.39 + i * 0.08, 1.68 - (i - 2) * (i - 2) * 0.02, -0.06, 0.09, 1, 8, 5);
      },
      { gloss: 0.4 },
    );
    m.part('mist', (t) => {
      for (const s of SIDES) egg(t, 0.55 + s * 0.1, 1.45, -0.225, 0.045, 0.03, 0.02, 7, 4);
      pipe(t, bend([0.44, 1.2, -0.215], [0.55, 1.13, -0.25], [0.66, 1.2, -0.215], 5), 0.018, 4);
    });
    m.toy(
      {
        name: 'carver',
        kind: 'once',
        secs: 2.8,
        sound: 'clunk',
        says: [
          'Tink tink tink. “Hold still.”',
          '“We put a candle in them and stand them on the step.”',
          '“He came out a bit grumpy. They do.”',
          '“Scoop out the middle first. Not much in there.”',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.42, 0, 0], by: 0.06, every: 0.5 }, () => {
          m.at({ at: [-0.42, 0, 0], deg: 6 }, () => {
            m.part('leaf', (t) => {
              for (const s of SIDES) {
                pipe(t, [v(s * 0.17, 0.5, 0), v(s * 0.2, 0.08, 0)], 0.055, 6);
                egg(t, s * 0.2, 0.06, -0.07, 0.09, 0.06, 0.15, 8, 4);
              }
              pipe(t, bend([0.45, 0.95, -0.1], [0.75, 0.75, -0.2], [0.68, 1.12, -0.35], 5), 0.045, 6);
              pipe(t, bend([-0.45, 0.95, -0.1], [-0.7, 1.2, -0.3], [-0.45, 1.45, -0.4], 5), 0.045, 6);
            });
            gourd(m, 0, 0.42, 0, 0.62, 'marigold');
            eyes(m, 0, 0.92, -0.56, 0.15, 0.08);
            smile(m, 0, 0.68, -0.6, 0.26, 0.02);
            m.at({ at: [0, 1.12, 0] }, () =>
              m.part(
                'navy',
                (t) => {
                  egg(t, 0.03, 0.1, 0, 0.3, 0.09, 0.28, 13, 5);
                  ball(t, 0.03, 0.2, 0, 0.03, 1, 5, 3);
                },
                matt,
              ),
            );
          });
        });
        m.move({ k: 'bob', way: [0.06, 0.05, 0], every: 0.3 }, () => {
          m.part('chrome', (t) => rod(t, v(0.12, 1.28, -0.26), v(0.33, 1.33, -0.2), 0.022, 5), shiny);
          m.part(
            'oak',
            (t) => {
              rod(t, v(-0.02, 1.25, -0.28), v(0.12, 1.28, -0.26), 0.035, 6);
              rod(t, v(-0.62, 1.42, -0.5), v(-0.52, 1.75, -0.45), 0.028, 5);
              bx(t, -0.51, 1.7, -0.45, 0.2, 0.14, 0.14, 0.03);
            },
            satin,
          );
        });
      },
    );
    m.part('ivory', (t) => {
      for (let i = 0; i < 9; i++)
        bx(
          t,
          0.55 + cos(i * 2.4) * (0.45 + (i % 3) * 0.08),
          0,
          sin(i * 2.4) * 0.5 - 0.1,
          0.07,
          0.05,
          0.06,
          0.01,
        );
    });
    m.solidRound(0.55, 0, 0.42, 1.7);
    m.solidRound(-0.42, 0, 0.55, 1.6);
  },
});

/** A patch of them, coming on nicely; one's a ball. */
export const patchy = piece({
  id: 'in_i012_3_patch',
  name: 'Pumpkins, various',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    gourd(m, 0.1, 0, 0.1, 0.55, 'tangerine', 8);
    gourd(m, -0.72, 0, 0.05, 0.36, 'honey', 7);
    gourd(m, 0.62, 0, -0.5, 0.32, 'mint', 7);
    m.part('meadow', (t) =>
      pipe(t, bend([-0.72, 0.5, 0.05], [-0.2, 0.05, -0.6], [0.62, 0.45, -0.5], 7), 0.025, 5),
    );
    m.toy(
      {
        name: 'one in the patch',
        kind: 'once',
        secs: 2,
        sound: 'boing',
        says: ['That one’s a ball.', 'We watered it for a month.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.6, 0], every: 0.55 }, () => {
          m.part('marigold', (t) => ball(t, -0.25, 0.26, -0.62, 0.25, 1, 14, 8), satin);
          m.part('ink', (t) => {
            for (const a of [0, 1.05, 2.1]) {
              const q = Array.from({ length: 17 }, (_, i) => {
                const b = (i / 16) * TAU;
                return v(
                  -0.25 + cos(b) * 0.252 * cos(a),
                  0.26 + sin(b) * 0.252,
                  -0.62 + cos(b) * 0.252 * sin(a),
                );
              });
              pipe(t, q, 0.009, 3);
            }
          });
        }),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I012-3',
  name: 'Pumpkin farm',
  w: 9.6,
  d: 7.6,
  h: 3.6,
  shape: 'round',
  floor: 'boards',
  paper: 'plain',
  dim: 0.3,
  paint: {
    floor: 'honey',
    floor2: 'apricot',
    wall: 'marigold',
    wall2: 'marigold',
    trim: 'meadow',
    wood: 'plum',
    one: 'plum',
    two: 'mint',
    three: 'sunflower',
  },
  says: [
    'Mind the pulp. It gets in your hair.',
    'We don’t have a roof. We have a lid.',
    'Soup’s up. Soup’s always up.',
    'Every October somebody tries to scoop us.',
  ],
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.9, h: 2.6, style: 'barn', c: 'navy' },
    { kind: 'window', wall: 5, along: 0, w: 1.0, h: 1.0, up: 1.8, top: 'round' },
    { kind: 'window', wall: 9, along: 0, w: 1.0, h: 1.0, up: 1.8, top: 'round' },
  ],
  pieces: [
    { p: 'in_i012_3_soup', at: [0.1, 0, 0.75], deg: 0, o: { s: 1.0 } },
    { p: 'in_i012_3_grin', wall: [7, 0], o: { w: 1.9, y: 1.85 } },
    { p: 'in_i012_3_seeds', at: [0.1, 0, 0.75], o: { n: 5, r: 2.05, from: 195, to: 345 } },
    { p: 'in_i012_3_carver', at: [-3.15, 0, 0.1], deg: -24 },
    { p: 'in_i012_3_patch', at: [3.35, 0, -0.35], deg: 30 },
    { p: 'in_i012_3_ribs', wall: [7, 0.98], o: { seed: 1, pulp: 0 } },
    { p: 'in_i012_3_ribs', wall: [7, -0.98], o: { seed: 2, pulp: 2 } },
    { p: 'in_i012_3_ribs', wall: [9, 0.95], o: { seed: 3, pulp: 2 } },
    { p: 'in_i012_3_ribs', wall: [9, -0.95], o: { seed: 4, pulp: 2 } },
    { p: 'in_i012_3_ribs', wall: [5, 0.95], o: { seed: 5, pulp: 2 } },
    { p: 'in_i012_3_ribs', wall: [5, -0.95], o: { seed: 6, pulp: 2 } },
    { p: 'in_i012_3_ribs', wall: [11, 0.6], o: { seed: 7, pulp: 2 } },
    { p: 'in_i012_3_ribs', wall: [3, -0.6], o: { seed: 8, pulp: 2 } },
    { p: 'in_doormat', at: [0, 0, -3.1], o: { w: 1.5 } },
  ],
};
export default room;
