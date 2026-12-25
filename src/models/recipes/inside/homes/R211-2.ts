import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, cos, drum, lathe, p, pipe, sin, soft, v, type V3 } from '../../../../inside/shapes';
import { around, bird, bush, disc, flat, leaf, lit, matt, satin, shiny } from './_tower';

/** The table: tennis at one end, dinner at the other, and a ball that nobody has hit since Sunday and that hasn't stopped. */
export const tennis = piece({
  id: 'in_r211_2_table',
  name: 'Table tennis for dinner',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('teal'), l: size('Length', 2.7, 2, 3.4, 0.1) },
  build(o, m) {
    const [l, w, h] = [o.l / 2, 0.76, 0.76];
    m.solid(-l, l, -w, w, h);
    m.part(o.skin, (t) => soft(t, -l, l, h - 0.06, h, -w, w, 0.02), satin);
    m.part(
      'snow',
      (t) => {
        const put = (x0: number, x1: number, z0: number, z1: number) =>
          soft(t, x0, x1, h - 0.02, h + 0.004, z0, z1, 0.002);
        put(-l + 0.02, l - 0.02, -w + 0.02, -w + 0.05);
        put(-l + 0.02, l - 0.02, w - 0.05, w - 0.02);
        put(-l + 0.02, -l + 0.05, -w + 0.02, w - 0.02);
        put(l - 0.05, l - 0.02, -w + 0.02, w - 0.02);
        put(-l + 0.02, l - 0.02, -0.01, 0.01);
      },
      flat,
    );
    m.part(
      'oak',
      (t) => {
        for (const x of [-l + 0.3, l - 0.3]) {
          for (const z of [-0.5, 0.5]) pipe(t, [v(x, h - 0.05, z * 0.7), v(x, 0, z)], 0.035, 6);
          pipe(t, [v(x, 0.3, -0.44), v(x, 0.3, 0.44)], 0.025, 5);
        }
      },
      { gloss: 0.4 },
    );
    // The net, on which the napkins are dried.
    m.part(
      'navy',
      (t) => {
        for (const s of [-1, 1])
          pipe(t, [v(0, h - 0.03, s * (w + 0.06)), v(0, h + 0.17, s * (w + 0.06))], 0.018, 6);
      },
      satin,
    );
    m.part(
      'snow',
      (t) => {
        pipe(t, [v(0, h + 0.16, -w - 0.06), v(0, h + 0.16, w + 0.06)], 0.014, 4);
        for (let i = 0; i < 17; i++)
          pipe(t, [v(0, h + 0.005, -w - 0.03 + i * 0.099), v(0, h + 0.16, -w - 0.03 + i * 0.099)], 0.005, 3);
        for (const y of [0.05, 0.1]) pipe(t, [v(0, h + y, -w - 0.05), v(0, h + y, w + 0.05)], 0.004, 3);
      },
      { ...flat, casts: false },
    );
    m.part(
      'tomato',
      (t) => {
        soft(t, -0.02, 0.02, h + 0.02, h + 0.17, 0.42, 0.62, 0.008);
      },
      matt,
    );
    m.toy(
      {
        name: 'the ball',
        on: true,
        sound: 'pop',
        says: [
          'Nobody’s hit it since Sunday. Nobody likes to stop it.',
          '4,012 all.',
          'Pass the peas. Duck. Pass the salt.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [-(o.l - 0.5), 0, 0.5], every: 1.7 }, () =>
          m.move({ k: 'bob', way: [0, 0.42, 0], every: 0.85 }, () =>
            m.part('neonyellow', (t) => ball(t, l - 0.25, h + 0.05, -0.25, 0.05, 1, 10, 6), shiny),
          ),
        );
      },
    );
    // Laid at both ends: a plate, a bat, a plate. (One of the plates is a bat.)
    const plate = (x: number, z: number, c: string, food: string) => {
      m.part(
        'snow',
        (t) =>
          lathe(
            t,
            [p(0, h + 0.005), p(0.09, h + 0.005), p(0.15, h + 0.03), p(0.14, h + 0.032), p(0, h + 0.014)],
            14,
            x,
            z,
          ),
        shiny,
      );
      m.part(c, (t) => ball(t, x - 0.03, h + 0.025, z, 0.055, 0.6, 8, 4), matt);
      m.part(
        food,
        (t) => {
          for (let i = 0; i < 6; i++)
            ball(t, x + 0.05 + cos(i * 2.4) * 0.03, h + 0.03, z + sin(i * 2.4) * 0.04, 0.017, 1, 5, 3);
        },
        shiny,
      );
    };
    plate(l - 0.5, 0.38, 'toast', 'leaf');
    plate(-l + 0.5, -0.38, 'toast', 'leaf');
    plate(l - 0.95, -0.42, 'bread', 'tomato');
    const bat = (x: number, z: number, a: number, c: string) => {
      m.part(c, (t) => disc(t, x, h + 0.028, z, 0.11, 14), matt);
      m.part(
        'larch',
        (t) => {
          drum(t, x, z, h + 0.006, h + 0.024, 0.112, 14, 0.006);
          pipe(
            t,
            [
              v(x + cos(a) * 0.1, h + 0.018, z + sin(a) * 0.1),
              v(x + cos(a) * 0.23, h + 0.018, z + sin(a) * 0.23),
            ],
            0.018,
            6,
          );
        },
        { gloss: 0.3 },
      );
    };
    bat(l - 0.42, -0.1, 0.5, 'tomato');
    bat(-l + 0.42, 0.14, 3.6, 'navy');
    m.part(
      'butter',
      (t) => {
        ball(t, -l + 0.42, h + 0.05, 0.14, 0.05, 0.6, 8, 4);
      },
      matt,
    );
    m.part(
      'sunflower',
      (t) =>
        lathe(
          t,
          [p(0, h), p(0.07, h), p(0.085, h + 0.12), p(0.05, h + 0.2), p(0.06, h + 0.24), p(0, h + 0.2)],
          11,
          0.35,
          0.52,
        ),
      shiny,
    );
    // Benches at the sides, a place at each end.
    for (const s of [-1, 1]) {
      m.at({ at: [0, 0, s * (w + 0.42)] }, () => {
        m.part(
          'oak',
          (t) => {
            soft(t, -0.85, 0.85, 0.42, 0.48, -0.16, 0.16, 0.02);
            for (const x of [-0.65, 0.65]) soft(t, x - 0.04, x + 0.04, 0, 0.43, -0.13, 0.13, 0.015);
          },
          { gloss: 0.4 },
        );
        m.solid(-0.85, 0.85, -0.16, 0.16, 0.48);
        for (const x of s > 0 ? [-0.42, 0.42] : [0.4]) m.place([x, 0.46, 0], 'eat', 'sit', s > 0 ? 0 : 180);
      });
    }
  },
});

/** Overhead: posts and beams, a vine, grapes, and lights strung along it. */
export const pergola = piece({
  id: 'in_r211_2_pergola',
  name: 'Pergola with grapes',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Width', 5.2, 2, 8, 0.1),
    d: size('Depth', 2.4, 1, 5, 0.1),
    h: size('Height', 2.75, 2, 3.4, 0.05),
    skin: skin('snow'),
  },
  build(o, m) {
    const [W, D, h] = [o.w / 2, o.d / 2, o.h];
    m.part(
      o.skin,
      (t) => {
        for (const x of [-W + 0.2, W - 0.2])
          for (const z of [-D + 0.1, D - 0.1]) {
            soft(t, x - 0.06, x + 0.06, 0, h, z - 0.06, z + 0.06, 0.02);
          }
        for (const z of [-D + 0.1, D - 0.1]) soft(t, -W, W, h, h + 0.12, z - 0.05, z + 0.05, 0.02);
        const n = Math.round(o.w / 0.62);
        for (let i = 0; i <= n; i++) {
          const x = -W + 0.1 + (i * (o.w - 0.2)) / n;
          soft(t, x - 0.035, x + 0.035, h + 0.1, h + 0.2, -D - 0.12, D + 0.12, 0.015);
        }
      },
      satin,
    );
    for (const x of [-W + 0.2, W - 0.2])
      for (const z of [-D + 0.1, D - 0.1]) m.solid(x - 0.08, x + 0.08, z - 0.08, z + 0.08, h);
    // The vine goes up one post and along.
    const way: V3[] = [
      v(W - 0.12, 0, D - 0.02),
      v(W - 0.28, 0.9, D - 0.18),
      v(W - 0.1, 1.7, D - 0.02),
      v(W - 0.25, h + 0.1, D - 0.1),
      v(W * 0.4, h + 0.24, D * 0.3),
      v(-W * 0.1, h + 0.2, -D * 0.3),
      v(-W * 0.7, h + 0.24, -D * 0.6),
    ];
    m.part('umber', (t) => pipe(t, way, [0.05, 0.045, 0.04, 0.035, 0.03, 0.025, 0.015], 6), matt);
    for (const q of [0, 1])
      m.part(
        q ? 'leaf+' : 'leaf',
        (t) => {
          for (let i = q; i < 34; i += 2) {
            const x = W - 0.2 - (i / 33) * o.w * 0.9;
            const z = D * 0.8 * cos(i * 1.9) * (0.4 + (0.6 * ((i * 7) % 5)) / 4);
            const a = i * 2.4;
            leaf(
              t,
              [
                v(x, h + 0.2, z),
                v(x + cos(a) * 0.14, h + 0.26, z + sin(a) * 0.14),
                v(x + cos(a) * 0.3, h + 0.12, z + sin(a) * 0.3),
              ],
              0.3,
              [-sin(a), 0, cos(a)],
            );
          }
        },
        matt,
      );
    m.part(
      'plum',
      (t) => {
        for (let i = 0; i < 5; i++) {
          const x = W * 0.72 - i * o.w * 0.17;
          const z = -D * 0.75 + (i % 2) * 0.5;
          for (let k = 0; k < 9; k++)
            ball(
              t,
              x + cos(k * 2.4) * 0.055 * (1 - k * 0.08),
              h + 0.02 - k * 0.035,
              z + sin(k * 2.4) * 0.055 * (1 - k * 0.08),
              0.045,
              1,
              6,
              4,
            );
        }
      },
      shiny,
    );
    m.toy(
      {
        name: 'pergola lights',
        sound: 'click',
        dusk: true,
        says: ['It’s dinner time when they come on.', 'One of them is a grape. Nobody has found which.'],
      },
      () => {
        m.part(
          'bulb',
          (t) => {
            for (let i = 0; i < 11; i++) {
              const x = -W + 0.3 + (i * (o.w - 0.6)) / 10;
              ball(t, x, h - 0.12 - 0.07 * (i % 2), -D + 0.02, 0.055, 1.1, 8, 5);
            }
          },
          lit,
        );
        m.lamp([W * 0.5, h - 0.4, -D * 0.5], 'bulb', 1.1, 5);
        m.lamp([-W * 0.5, h - 0.4, -D * 0.5], 'bulb', 1.1, 5);
      },
    );
    m.part(
      'ink',
      (t) =>
        pipe(
          t,
          Array.from({ length: 21 }, (_, i) =>
            v(-W + 0.2 + (i * (o.w - 0.4)) / 20, h - 0.02 - 0.05 * (i % 2), -D + 0.03),
          ),
          0.006,
          3,
        ),
      { casts: false },
    );
  },
});

/** The pigeon has a ring of keys. He lets himself in. */
export const janitor = piece({
  id: 'in_r211_2_pigeon',
  name: 'Pigeon with the keys',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'oak',
      (t) => {
        pipe(t, [v(0, 0, 0), v(0, 1.02, 0)], 0.035, 7);
        pipe(t, [v(-0.26, 1.02, 0), v(0.26, 1.02, 0)], 0.032, 7);
        drum(t, 0, 0, 0, 0.05, 0.2, 12, 0.02);
      },
      { gloss: 0.4 },
    );
    m.toy(
      {
        name: 'pigeon',
        kind: 'once',
        secs: 2.6,
        sound: 'ring',
        says: [
          'He has a key to every flat, and one we can’t place.',
          'Coo. (He’s come about the boiler.)',
          'Jingle, jingle. That’s him doing his rounds.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.05, 0], by: 0.2, every: 0.55 }, () =>
          m.at({ at: [0, 1.03, 0], deg: -25, scale: 1.35 }, () => {
            bird(m, 'gunmetal', { belly: 'mist', wing: 'steel', tail: 'slate', beak: 'coral' });
            m.part(
              'navy',
              (t) => {
                drum(t, 0, -0.035, 0.405, 0.45, 0.07, 10, 0.015);
                drum(t, 0, -0.06, 0.4, 0.41, 0.095, 10, 0.003);
              },
              satin,
            );
            // The ring, in his beak.
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.33, -0.19], by: 0.5, every: 0.42 }, () => {
              m.part(
                'brass',
                (t) => {
                  pipe(
                    t,
                    Array.from({ length: 13 }, (_, i) =>
                      v(cos(i * 0.5236) * 0.1, 0.22 + sin(i * 0.5236) * 0.1, -0.19),
                    ),
                    0.011,
                    5,
                  );
                  for (const [a, l] of [
                    [-0.6, 0.15],
                    [-0.15, 0.19],
                    [0.3, 0.14],
                    [0.7, 0.17],
                  ] as const) {
                    const q = v(sin(a) * 0.1, 0.22 - cos(a) * 0.1, -0.19);
                    const e = v(sin(a) * (0.1 + l), 0.22 - cos(a) * (0.1 + l), -0.19);
                    pipe(t, [q, e], 0.01, 4);
                    ball(t, q[0] * 1.15, q[1] - 0.012, -0.19, 0.027, 1, 6, 4);
                    pipe(t, [e, v(e[0] + 0.03, e[1] + 0.005, -0.19)], 0.01, 4);
                  }
                },
                shiny,
              );
            });
          }),
        );
      },
    );
  },
});

/** She serves. She has served since the 1950s, and she has never once waited for anybody to be ready. */
export const server = piece({
  id: 'in_r211_2_server',
  name: 'Ball machine',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { n: count('Balls', 24, 6, 30), skin: skin('coral') },
  build(o, m) {
    const TUNE = [0, 2, 4, 5, 7, 9, 11, 12];
    const gap = 0.2;
    m.toy(
      {
        name: 'ball machine',
        kind: 'once',
        secs: 1 + o.n * gap + 2.2,
        sound: 'whirr',
        then: [
          ...Array.from({ length: Math.min(16, o.n) }, (_, i): ['pop', number, number] => [
            'pop',
            0.7 + (i * (gap * o.n)) / Math.min(16, o.n),
            TUNE[i % 8]! + (i > 7 ? 3 : 0),
          ]),
          ['parp', 1 + o.n * gap + 0.4, 4],
        ],
        says: [
          'Pop. Pop. Pop. Pop. Popopopopop.',
          'She’s warming up. That’s her warming up.',
          'Fifteen–love. Thirty–love. Four hundred–love.',
          'Mind the soup!',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.1, 0], by: 0.05, every: 0.2 }, () => {
          m.part(
            o.skin,
            (t) => {
              soft(t, -0.26, 0.26, 0.16, 0.72, -0.24, 0.24, 0.08);
              pipe(t, [v(0, 0.56, -0.2), v(0, 0.72, -0.4), v(0, 0.8, -0.46)], [0.1, 0.09, 0.115], 11);
            },
            shiny,
          );
          m.part('ice', (t) => lathe(t, [p(0.16, 0.7), p(0.34, 1.02), p(0.36, 1.04)], 16), {
            clear: true,
            gloss: 1,
            casts: false,
          });
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 9; i++)
                ball(
                  t,
                  cos(i * 2.4) * 0.028 * (i + 1),
                  0.82 + 0.012 * i,
                  sin(i * 2.4) * 0.028 * (i + 1),
                  0.06,
                  1,
                  7,
                  5,
                );
              for (const s of [-1, 1]) ball(t, s * 0.11, 0.5, -0.24, 0.065, 1.1, 9, 5);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.1, 0.5, -0.295, 0.028, 1.2, 7, 4);
              pipe(t, [v(-0.08, 0.34, -0.245), v(0, 0.3, -0.25), v(0.08, 0.34, -0.245)], 0.012, 5);
              for (const x of [-0.2, 0.2])
                for (const z of [-0.16, 0.16]) drum(t, x, z, 0, 0.17, 0.06, 9, 0.02);
            },
            shiny,
          );
        });
        m.far(() => {
          for (let i = 0; i < o.n; i++) {
            // Every which way, but most of it over the table; each goes up, comes down, and goes up a bit again.
            const a = -1.5708 + ((i * 0.618) % 1) * 2.6 - 1.3;
            const far = 1.1 + 0.42 * ((i * 5) % 6);
            const [dx, dz] = [cos(a) * far, sin(a) * far];
            const c = ['neonyellow', 'snow', 'marigold'][i % 3]!;
            const go = 0.7 + i * gap;
            const up = 1.05 + 0.2 * (i % 4);
            m.passes(
              [dx, -0.74, dz],
              () => m.part(c, (t) => ball(t, 0, 0.8, -0.46, 0.085, 1, 8, 5), { gloss: 1, casts: false }),
              { after: go, lasts: 0.95, up },
            );
            m.passes(
              [dx * 0.4, 0, dz * 0.4],
              () =>
                m.part(c, (t) => ball(t, dx, 0.06, dz - 0.46, 0.052, 1, 7, 5), { gloss: 1, casts: false }),
              { after: go + 0.95, lasts: 0.55, up: 0.5 },
            );
          }
        });
      },
    );
    m.solid(-0.27, 0.27, -0.42, 0.26, 1);
  },
});

/** The grill: three sausages and a pineapple ring, and somebody's eyebrow of smoke. */
export const grill = piece({
  id: 'in_r211_2_grill',
  name: 'Balcony grill',
  shelf: 'kitchen',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('tomato') },
  build(o, m) {
    m.part(
      'gunmetal',
      (t) =>
        around(3, (c, s) => pipe(t, [v(c * 0.18, 0.6, s * 0.18), v(c * 0.33, 0, s * 0.33)], 0.025, 6), 0.5),
      satin,
    );
    m.part(
      o.skin,
      (t) => {
        lathe(t, [p(0, 0.5), p(0.17, 0.52), p(0.33, 0.66), p(0.38, 0.82), p(0.355, 0.82), p(0, 0.7)], 18);
      },
      shiny,
    );
    // (Its lid leans against the leg.)
    m.at({ at: [0.42, 0.26, 0.1], tip: -72 }, () => {
      m.part(o.skin, (t) => lathe(t, [p(0.36, 0), p(0.31, 0.14), p(0.17, 0.23), p(0, 0.25)], 18), shiny);
      m.part('ink', (t) => ball(t, 0, 0.29, 0, 0.045, 1, 8, 5), satin);
    });
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const x = -0.32 + i * 0.08;
          const z = Math.sqrt(0.13 - x * x);
          pipe(t, [v(x, 0.83, -z), v(x, 0.83, z)], 0.008, 4);
        }
      },
      satin,
    );
    m.part(
      'flame',
      (t) => {
        for (let i = 0; i < 12; i++)
          ball(
            t,
            cos(i * 2.4) * 0.05 * Math.sqrt(i),
            0.74,
            sin(i * 2.4) * 0.05 * Math.sqrt(i) * 1.6,
            0.055,
            0.7,
            6,
            3,
          );
      },
      { glow: 0.8, casts: false },
    );
    m.toy(
      {
        name: 'grill',
        on: true,
        sound: 'sizzle',
        says: ['Mind your eyebrows. Dad didn’t.', 'Medium, please. No: a bit more medium.'],
      },
      () => {
        for (let i = 0; i < 3; i++)
          m.move({ k: 'spin', axis: [0, 0, 1], at: [-0.18 + i * 0.13, 0.88, 0], rate: 0.12 }, () =>
            m.part(
              i === 1 ? 'crust' : 'terracotta',
              (t) =>
                pipe(
                  t,
                  [
                    v(-0.18 + i * 0.13, 0.88, -0.18),
                    v(-0.18 + i * 0.13, 0.88, -0.15),
                    v(-0.18 + i * 0.13, 0.88, 0.1),
                    v(-0.18 + i * 0.13, 0.88, 0.13),
                  ],
                  [0.015, 0.045, 0.045, 0.015],
                  7,
                ),
              shiny,
            ),
          );
        m.part(
          'sunflower',
          (t) =>
            pipe(
              t,
              Array.from({ length: 9 }, (_, i) =>
                v(0.23 + cos(i * 0.785) * 0.06, 0.86, 0.03 + sin(i * 0.785) * 0.06),
              ),
              0.025,
              5,
            ),
          satin,
        );
        for (let i = 0; i < 3; i++)
          m.move({ k: 'flicker', at: [0, 1.05, 0], by: 0, rate: 0.4 + i * 0.06, rise: 0.6 }, () =>
            m.part('snow', (t) => ball(t, -0.08 + i * 0.09, 1.05, 0.03 * i, 0.08, 0.9, 7, 4), {
              gloss: 0,
              casts: false,
            }),
          );
        m.lamp([0, 1.1, -0.2], 'flame', 0.8, 2.8);
      },
    );
    m.place([0, 0, -0.85], 'cook', 'work', 180);
  },
});

/** Herbs on steps, tallest at the back, each with its flag. */
export const herbs = piece({
  id: 'in_r211_2_herbs',
  name: 'Herbs on steps',
  shelf: 'show',
  zero: 'back',
  params: { w: size('Width', 1.6, 0.8, 3, 0.1), n: count('Steps', 3, 1, 4) },
  build(o, m) {
    const w = o.w / 2;
    m.part(
      'larch',
      (t) => {
        for (let k = 0; k < o.n; k++) {
          const [y, z] = [0.24 + k * 0.28, -0.34 * (o.n - k)];
          soft(t, -w, w, y - 0.04, y, z, z + 0.3, 0.015);
          for (const s of [-1, 1])
            soft(t, s * (w - 0.06) - 0.03, s * (w - 0.06) + 0.03, 0, y - 0.03, z + 0.1, z + 0.2, 0.01);
        }
      },
      { gloss: 0.3 },
    );
    const per = Math.max(2, Math.round(o.w / 0.36));
    for (let k = 0; k < o.n; k++) {
      const [y, z] = [0.24 + k * 0.28, -0.34 * (o.n - k) + 0.15];
      m.part(
        ['terracotta', 'coral', 'terracotta', 'brick'][k]!,
        (t) => {
          for (let i = 0; i < per; i++)
            lathe(
              t,
              [p(0, y), p(0.075, y), p(0.1, y + 0.15), p(0.11, y + 0.18), p(0.085, y + 0.18), p(0, y + 0.15)],
              10,
              w - 0.18 - (i * (o.w - 0.36)) / (per - 1),
              z,
            );
        },
        matt,
      );
      for (const q of [0, 1, 2])
        m.part(
          ['leaf', 'sage', 'lettuce-'][q]!,
          (t) => {
            for (let i = 0; i < per; i++) {
              if ((i + k) % 3 !== q) continue;
              const x = w - 0.18 - (i * (o.w - 0.36)) / (per - 1);
              if (q === 1)
                around(7, (c, s) =>
                  pipe(t, [v(x, y + 0.15, z), v(x + c * 0.1, y + 0.42, z + s * 0.08)], [0.014, 0.02], 4),
                );
              else bush(t, x, y + 0.13, z, 0.22, 0.24, 0.2, 5, i + k);
            }
          },
          matt,
        );
    }
    m.part(
      'lavender',
      (t) => {
        for (let i = 0; i < 7; i++)
          ball(
            t,
            w - 0.18 + 0.1 * cos(i),
            0.24 + (o.n - 1) * 0.28 + 0.44,
            -0.19 + 0.08 * sin(i),
            0.03,
            1.4,
            6,
            4,
          );
      },
      matt,
    );
  },
});

/** Corner balconies: the doors have been open since spring, and dinner is a match. */
const room: RoomRecipe = {
  v: 1,
  id: 'R211-2',
  also: ['R213-4', 'R212-4'],
  name: 'Corner balconies and a pergola',
  w: 9.8,
  d: 6.6,
  h: 3.1,
  shape: 'cut',
  floor: 'tiles',
  paper: 'half',
  paint: {
    wall: 'cream',
    wall2: 'salmon',
    floor: 'peach',
    floor2: 'cream',
    trim: 'snow',
    wood: 'oak',
    two: 'teal',
    three: 'sunflower',
  },
  openings: [
    { kind: 'door', wall: 0, along: 0.4, w: 1.1, h: 2.2, c: 'teal' },
    { kind: 'window', wall: 0, along: 2.4, w: 1.4, h: 1.2 },
    // (Both corners stand open, down to the floor.)
    { kind: 'window', wall: 4, along: 0, w: 1.9, h: 2.5, up: 0.12, top: 'arch', bars: 'middle', c: 'teal' },
    { kind: 'window', wall: 2, along: 0, w: 1.9, h: 2.5, up: 0.12, top: 'arch', bars: 'middle', c: 'teal' },
    { kind: 'window', wall: 3, along: -1.25, w: 1.3, h: 1.35, up: 1.15, bars: 'middle', c: 'teal' },
    { kind: 'window', wall: 3, along: 1.25, w: 1.3, h: 1.35, up: 1.15, bars: 'middle', c: 'teal' },
  ],
  pieces: [
    { p: 'in_r211_2_pergola', at: [0.1, 0, 2.3], o: { w: 5.4, d: 1.7, h: 2.5 } },
    { p: 'in_r211_2_table', at: [0.45, 0, -0.25], o: { l: 2.7 } },
    { p: 'in_pendant', at: [0.45, 0, -0.25], o: { kind: 'paper', drop: 1.05, skin: 'bulb', power: 1.4 } },
    { p: 'in_floor_lamp', wall: ['right', -2.35], o: { skin: 'three', kind: 'shade' } },
    { p: 'in_r211_2_herbs', wall: [3, 1.0], o: { w: 1.7, n: 3 } },
    { p: 'in_sofa', wall: [3, -1.05], o: { w: 2, skin: 'teal', pillow: 'three' } },
    { p: 'in_r211_2_server', at: [-1.75, 0, 0.1], deg: -62 },
    { p: 'in_r211_2_grill', at: [3.35, 0, 1.7], deg: 40 },
    { p: 'in_counter', wall: [5, 0.05], o: { w: 1.8, skin: 'two', has: 'both' } },
    { p: 'in_r211_2_pigeon', at: [-3.0, 0, 1.75], deg: -30 },
    {
      p: 'in_bed',
      wall: [1, -1.25],
      o: { w: 1.6, l: 1.9, quilt: 'sunflower', pattern: 'stripes', head: 'square', skin: 'oak' },
    },
    { nook: 'bed', wall: [1, 0.85] },
    { nook: 'fond', at: [-2.1, 0, -1.55], deg: 10 },
    { nook: 'pet', at: [2.6, 0, -1.95], deg: 25 },
    { nook: 'small', wall: [5, -1.35] },
    { p: 'in_doormat', at: [0.4, 0, -2.9] },
  ],
};
export default room;
