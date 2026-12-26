import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  board,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  rad,
  round,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import { shiny, satin, matt, flat, rod, ring, around, disc, eyes, lamp, bird, animal } from './_terraces';

/** A number from a number, the same everywhere: which way a twig sticks out. */
const odd = (i: number, k = 1): number => {
  const q = sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return q - Math.floor(q);
};

/** The bed. Every twig was chosen, one at a time, and there was an argument about most of them. */
export const nest = piece({
  id: 'in_r102_2_nest',
  name: 'Nest for two',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('How big', 1.15, 0.8, 1.8, 0.05),
    apart: size('How far apart they sleep', 0.36, 0.3, 0.9, 0.02),
  },
  build(o, m) {
    const R = o.r;
    m.solidRound(0, 0, R + 0.1, 0.7);
    m.part(
      'umber',
      (t) =>
        lathe(
          t,
          [
            p(R * 0.86, 0),
            p(R + 0.02, 0.1),
            p(R + 0.06, 0.32),
            p(R - 0.06, 0.52),
            p(R - 0.24, 0.42),
            p(R - 0.34, 0.2),
            p(0, 0.16),
          ],
          18,
        ),
      matt,
    );
    const cs = ['walnut', 'chestnut', 'larch', 'bark', 'oak'];
    cs.forEach((c, q) =>
      m.part(
        c,
        (t) => {
          for (let i = q; i < 74; i += cs.length) {
            const a = i * 0.72 + odd(i) * 0.3;
            const l = 0.32 + odd(i, 2) * 0.3;
            const y = 0.06 + (i / 74) * 0.5;
            const r = R + 0.05 - (i / 74) * 0.06 + odd(i, 3) * 0.05;
            const pt = (k: number, up: number): V3 => v(cos(a + k) * r, y + up, sin(a + k) * r);
            const up = (odd(i, 4) - 0.4) * 0.26;
            pipe(t, [pt(-l, -up * 0.6), pt(0, 0.02), pt(l, up)], [0.02, 0.028, 0.014], 4);
            if (i % 7 === 0)
              pipe(
                t,
                [pt(l * 0.5, up * 0.6), v(cos(a + l) * (r + 0.2), y + 0.3, sin(a + l) * (r + 0.2))],
                [0.018, 0.008],
                4,
              );
          }
        },
        matt,
      ),
    );
    m.part(
      'leaf',
      (t) => {
        around(
          6,
          (_, c, s, i) =>
            facing(
              t,
              [
                v(c * (R + 0.12), 0.42 + (i % 2) * 0.1, s * (R + 0.12)),
                v(c * (R + 0.2) - s * 0.07, 0.5, s * (R + 0.2) + c * 0.07),
                v(c * (R + 0.32), 0.48, s * (R + 0.32)),
                v(c * (R + 0.2) + s * 0.07, 0.5, s * (R + 0.2) - c * 0.07),
              ],
              [0, 1, 0],
            ),
          0.4,
        );
      },
      flat,
    );
    // Eggs, by way of pillows; and one blue blanket.
    m.part(
      'ivory',
      (t) => {
        ball(t, -o.apart, 0.38, 0.46, 0.25, 0.85, 12, 7);
        ball(t, o.apart, 0.38, 0.5, 0.25, 0.85, 12, 7);
      },
      { gloss: 0.5 },
    );
    m.part(
      'oat-',
      (t) => {
        for (const [q, x, z] of [
          [-1, -0.06, 0.32],
          [-1, 0.08, 0.38],
          [-1, -0.02, 0.5],
          [1, -0.08, 0.36],
          [1, 0.08, 0.4],
          [1, 0, 0.52],
        ] as const)
          disc(t, q * o.apart + x, 0.585 - Math.abs(z - 0.45) * 0.25, z, 0.03, 7);
      },
      flat,
    );
    m.part(
      'lagoon',
      (t) => {
        const n = 18;
        const at = (i: number, k: number): V3 => {
          const x = -1 + (i / n) * 2;
          const z0 = -Math.sqrt(Math.max(0, 1 - x * x)) * (R - 0.2);
          const z = 0.18 + (z0 - 0.18) * k;
          return v(x * (R - 0.2), 0.42 + (1 - x * x) * 0.13 * (1 - k * 0.6) + sin(x * 9) * 0.012, z);
        };
        for (let i = 0; i < n; i++)
          for (let k = 0; k < 3; k++)
            facing(
              t,
              [at(i, k / 3), at(i + 1, k / 3), at(i + 1, (k + 1) / 3), at(i, (k + 1) / 3)],
              [0, 1, 0],
            );
      },
      matt,
    );
    m.part(
      'snow',
      (t) =>
        pipe(
          t,
          Array.from({ length: 11 }, (_, i) => {
            const x = -1 + i * 0.2;
            return v(x * (R - 0.2), 0.44 + (1 - x * x) * 0.13, 0.17);
          }),
          0.045,
          5,
        ),
      matt,
    );
    for (const s of [-1, 1]) m.place([s * o.apart, 0.36, -0.1], 'sleep', 'lie');
  },
});

/** Breakfast, in a tube, with somewhere to stand while you have it. */
export const seeds = piece({
  id: 'in_r102_2_seeds',
  name: 'Seed dispenser',
  shelf: 'kitchen',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.solidRound(0, 0, 0.38, 2);
    m.part(
      'pine',
      (t) => {
        drum(t, 0, 0, 0, 0.07, 0.4, 16, 0.02);
        lathe(t, [p(0.33, 0.44), p(0.42, 0.56), p(0.4, 0.58), p(0.3, 0.5), p(0, 0.48)], 16);
        drum(t, 0, 0, 0.05, 0.46, 0.09, 10, 0.02);
        lathe(t, [p(0.36, 1.95), p(0.33, 2.0), p(0.05, 2.24), p(0, 2.24)], 16);
      },
      satin,
    );
    // Four sorts of seed, in layers, like a cake.
    for (const [c, a, b] of [
      ['butter', 0.5, 0.9],
      ['ink', 0.9, 1.2],
      ['crust', 1.2, 1.56],
      ['moss', 1.56, 1.74],
    ] as const)
      m.part(c, (t) => lathe(t, [p(0.245, a), p(0.245, b), p(0, b + 0.04)], 14), { gloss: 0.3, crease: 30 });
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 26; i++) {
          const [a, y] = [i * 2.4, 0.92 + odd(i) * 0.26];
          ball(t, cos(a) * 0.243, y, sin(a) * 0.243, 0.02, 1.7, 4, 3);
        }
      },
      matt,
    );
    m.part('ice', (t) => lathe(t, [p(0.28, 0.5), p(0.28, 1.97)], 16), {
      clear: true,
      gloss: 1,
      casts: false,
    });
    m.toy(
      {
        name: 'seed dispenser',
        kind: 'once',
        secs: 2.8,
        sound: 'belt',
        says: [
          'Sunflower or sunflower?',
          'He only eats the black ones. Somebody has to eat the others.',
          'Peck twice for porridge.',
        ],
      },
      () => {
        m.part(
          'larch',
          (t) => {
            rod(t, v(-0.62, 0.66, -0.2), v(0.62, 0.66, -0.2), 0.032, 8);
            rod(t, v(0, 0.78, -0.1), v(0, 0.78, -0.42), 0.028, 7);
          },
          satin,
        );
        m.part(
          'tomato',
          (t) => {
            for (const s of [-1, 1]) ball(t, s * 0.62, 0.66, -0.2, 0.05, 1, 8, 5);
          },
          shiny,
        );
        for (let i = 0; i < 7; i++)
          m.move({ k: 'ride', way: [0, -0.62, 0], every: 0.6, phase: i / 7 }, () =>
            m.part(i % 3 ? 'butter' : 'ink', (t) =>
              ball(t, -0.12 + (i % 4) * 0.07, 0.72, -0.44 - (i % 3) * 0.04, 0.032, 1.4, 5, 4),
            ),
          );
        m.part('pine', (t) => soft(t, -0.17, 0.17, 0.66, 0.72, -0.5, -0.24, 0.02), satin);
      },
    );
    m.part('butter', (t) => lathe(t, [p(0.3, 0.01), p(0.14, 0.09), p(0, 0.12)], 11, 0, -0.52), matt);
    m.place([0, 0, -0.95], 'cook', 'stand', 180);
  },
});

/** The new neighbour. He says he is a robin, and nobody likes to ask. */
export const neighbour = piece({
  id: 'in_r102_2_neighbour',
  name: 'New neighbour, on a perch',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.solidRound(0, 0, 0.26, 1.7);
    m.part(
      'larch',
      (t) => {
        drum(t, 0, 0, 0, 0.06, 0.28, 14, 0.02);
        rod(t, v(0, 0.05, 0), v(0, 0.62, 0), 0.04, 7);
        rod(t, v(-0.42, 0.63, 0), v(0.42, 0.63, 0), 0.04, 8);
      },
      satin,
    );
    m.toy(
      {
        name: 'new neighbour',
        kind: 'once',
        secs: 2.6,
        sound: 'meow',
        says: [
          '“Tweet.” (He’s practising.)',
          'He says he’s a robin. A big one.',
          '“I too enjoy a worm.”',
          'Lovely singing voice. A bit furry.',
        ],
      },
      () => {
        m.at({ at: [0, 0.63, 0] }, () => {
          animal(m, {
            c: 'mist',
            belly: 'tomato',
            ear: 'cat',
            arms: 'none',
            tail: 'long',
            nods: { k: 'swing', axis: [0, 1, 0], at: [0, 0.7, 0], by: 0.25, every: 5 },
            head: () => {
              // The beak is an ice-cream cone, on elastic. A tap, and it slips.
              m.move({ k: 'open', way: [0, -0.16, -0.02], time: 0.2 }, () => {
                m.part(
                  'marigold',
                  (t) => pipe(t, [v(0, -0.04, -0.17), v(0, -0.055, -0.4)], [0.075, 0.006], 9),
                  satin,
                );
              });
              m.part(
                'snow',
                (t) => {
                  for (const s of [-1, 1])
                    rod(t, v(s * 0.07, -0.03, -0.18), v(s * 0.205, 0.0, -0.02), 0.008, 3);
                },
                flat,
              );
            },
            body: () => {
              // Wings, cut out of a cereal box; feathers, from the good pillow.
              for (const s of [-1, 1])
                m.move(
                  { k: 'swing', axis: [0, 0, 1], at: [s * 0.16, 0.42, 0], by: s * 0.5, every: 0.35 },
                  () =>
                    m.part(
                      'crust',
                      (t) =>
                        board(
                          t,
                          [
                            p(s * 0.14, 0.46),
                            p(s * 0.46, 0.4),
                            p(s * 0.52, 0.28),
                            p(s * 0.42, 0.27),
                            p(s * 0.42, 0.18),
                            p(s * 0.32, 0.2),
                            p(s * 0.3, 0.12),
                            p(s * 0.17, 0.2),
                          ],
                          -0.02,
                          0.03,
                        ),
                      matt,
                    ),
                );
            },
          });
        });
      },
    );
    m.part(
      'snow',
      (t) => {
        for (const [x, z, a] of [
          [0.5, -0.3, 20],
          [-0.4, -0.42, 80],
          [0.24, -0.6, 140],
        ] as const) {
          const [c, s] = [cos(rad(a)), sin(rad(a))];
          facing(
            t,
            [
              v(x - c * 0.1, 0.012, z - s * 0.1),
              v(x - s * 0.03, 0.03, z + c * 0.03),
              v(x + c * 0.1, 0.02, z + s * 0.1),
              v(x + s * 0.03, 0.03, z - c * 0.03),
            ],
            [0, 1, 0],
          );
        }
      },
      flat,
    );
  },
});

/** Art. They are all of cats, and all of them are a very long way away. */
export const farCats = piece({
  id: 'in_r102_2_picture',
  name: 'Picture of a cat, far away',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 1, 0.5, 2, 0.1),
    h: size('Height', 0.75, 0.4, 1.6, 0.05),
    sky: skin('sky', 'Sky'),
    land: skin('meadow', 'Land'),
  },
  build(o, m) {
    const [w, h] = [o.w / 2, o.h / 2];
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, s * (w + 0.05) - 0.05, s * (w + 0.05) + 0.05, -h - 0.1, h + 0.1, -0.07, 0, 0.02);
          soft(t, -w - 0.1, w + 0.1, s * (h + 0.05) - 0.05, s * (h + 0.05) + 0.05, -0.07, 0, 0.02);
        }
      },
      shiny,
    );
    m.part(o.sky, (t) => soft(t, -w, w, -h, h, -0.02, 0, 0.002), flat);
    m.part(
      o.land,
      (t) =>
        board(
          t,
          [
            p(-w, -h),
            p(w, -h),
            p(w, -h * 0.15),
            p(w * 0.35, h * 0.1),
            p(-w * 0.2, -h * 0.12),
            p(-w * 0.7, h * 0.08),
            p(-w, 0),
          ],
          -0.028,
          0.008,
        ),
      flat,
    );
    m.part(
      `${o.land}-`,
      (t) =>
        board(t, [p(-w, -h), p(w, -h), p(w, -h * 0.55), p(0, -h * 0.4), p(-w, -h * 0.62)], -0.034, 0.008),
      flat,
    );
    const [x, y] = [w * 0.36, h * 0.12];
    m.part(
      'ink',
      (t) => {
        board(t, round(7, 0.026, x, y + 0.02), -0.04, 0.008);
        board(t, round(6, 0.018, x - 0.018, y + 0.052), -0.04, 0.008);
        for (const s of [-1, 1])
          board(
            t,
            [
              p(x - 0.018 + s * 0.01 - 0.007, y + 0.06),
              p(x - 0.018 + s * 0.01 + 0.007, y + 0.06),
              p(x - 0.018 + s * 0.012, y + 0.085),
            ],
            -0.04,
            0.008,
          );
        pipe(
          t,
          [v(x + 0.022, y + 0.01, -0.036), v(x + 0.05, y + 0.03, -0.036), v(x + 0.045, y + 0.065, -0.036)],
          0.005,
          3,
        );
      },
      flat,
    );
  },
});

/** An egg, kept warm. It is a lamp. It is also an egg. */
export const eggLamp = piece({
  id: 'in_r102_2_egg',
  name: 'Egg lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.5, 2, 0.1), cup: skin('two', 'Egg cup') },
  build(o, m) {
    m.solidRound(0, 0, 0.27 * o.s, 1.1 * o.s);
    m.at({ scale: o.s }, () => {
      m.part(
        o.cup,
        (t) =>
          lathe(
            t,
            [
              p(0, 0),
              p(0.2, 0),
              p(0.19, 0.04),
              p(0.07, 0.12),
              p(0.07, 0.18),
              p(0.25, 0.32),
              p(0.3, 0.48),
              p(0.27, 0.48),
              p(0, 0.34),
            ],
            16,
          ),
        shiny,
      );
      m.part('snow', (t) => lathe(t, [p(0.287, 0.4), p(0.305, 0.46)], 16), shiny);
    });
    const shell = (a: number, b: number): [number, number][] =>
      Array.from({ length: 6 }, (_, i) => {
        const q = a + ((b - a) * i) / 5;
        return [Math.max(0, cos(rad(q)) * 0.27), 0.62 + sin(rad(q)) * (q > 0 ? 0.42 : 0.28)];
      });
    lamp(
      m,
      {
        name: 'egg',
        at: [0, 0.75 * o.s, -0.34 * o.s],
        power: 1.3,
        reach: 4.8,
        says: ['Any day now.', 'Keep it warm. It’s our Kevin.', 'Tap, tap. (Something taps back.)'],
      },
      () =>
        m.at({ scale: o.s }, () =>
          m.part('cream2', (t) => lathe(t, shell(-80, 26), 16), { glow: 0.62, gloss: 0.4, casts: false }),
        ),
    );
    m.toy(
      {
        name: 'who’s in the egg',
        kind: 'once',
        secs: 2.4,
        sound: 'tweet',
        says: ['Not yet.', 'Five more minutes.', 'Is it spring? No? Goodnight.'],
      },
      () =>
        m.at({ scale: o.s }, () => {
          m.move({ k: 'open', way: [0, 0.2, 0], time: 0.3 }, () =>
            m.part('cream2', (t) => lathe(t, [...shell(27, 90)], 16), { glow: 0.3, gloss: 0.4 }),
          );
          m.at({ at: [0, 0.6, 0.0], scale: 0.9 }, () => {
            m.part('sunflower', (t) => ball(t, 0, 0.12, 0, 0.17, 1, 10, 6), matt);
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.065, 0.21, -0.14, 0.02, 1.2, 6, 4);
              },
              shiny,
            );
            m.part(
              'marigold',
              (t) => pipe(t, [v(0, 0.17, -0.15), v(0, 0.155, -0.22)], [0.03, 0.005], 5),
              satin,
            );
          });
        }),
    );
  },
});

/**
 * Their eldest. He was one of three eggs, he is as tall as the door, and he is always hungry. Tapped, he opens up and
 * everybody runs: a worm, a fish, and then the teapot by mistake. Whose egg he was, nobody likes to ask.
 */
export const kevin = piece({
  id: 'in_r102_2_kevin',
  name: 'Enormous chick',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 1, 0.5, 1.6, 0.05), skin: skin('periwinkle', 'Fluff') },
  build(o, m) {
    m.at({ scale: o.s }, () =>
      m.toy(
        {
          name: 'Kevin',
          kind: 'once',
          secs: 8,
          sound: 'tweet',
          then: [
            ['pop', 1.5],
            ['pop', 2.7],
            ['clunk', 4.1],
            ['parp', 5.6],
            ['cuckoo', 6.6],
          ],
          says: [
            '“MORE.” He’s big for his age. He’s two weeks.',
            'He says “cuckoo”. We don’t know where he gets it.',
            'He has his mother’s eyes. Nobody has his feet.',
            'That was the good teapot, Kevin.',
          ],
        },
        () => {
          const tuft = (t: number[], x: number, y: number, z: number, r: number) =>
            ball(t, x, y, z, r, 0.96, 14, 9);
          m.move({ k: 'bob', way: [0, 0.1, 0], every: 0.8 }, () => {
            m.part(o.skin, (t) => tuft(t, 0, 0.56, 0.06, 0.56), matt);
            // (Fluff that hasn't made up its mind.)
            m.part(
              `${o.skin}+`,
              (t) => {
                for (let i = 0; i < 16; i++) {
                  const [q, y] = [i * 2.4, 0.3 + odd(i) * 0.6];
                  const r = 0.56 * Math.sqrt(Math.max(0.05, 1 - ((y - 0.56) * (y - 0.56)) / 0.34));
                  const [c, n] = [cos(q), sin(q)];
                  if (n < -0.55) continue;
                  pipe(
                    t,
                    [
                      v(c * r * 0.96, y, 0.06 + n * r * 0.96),
                      v(c * (r + 0.13), y + 0.09, 0.06 + n * (r + 0.13)),
                    ],
                    [0.06, 0.008],
                    4,
                  );
                }
              },
              matt,
            );
            m.part('cream2', (t) => ball(t, 0, 0.5, -0.12, 0.45, 1.05, 12, 7), matt);
            for (const q of [-1, 1])
              m.move({ k: 'swing', axis: [0, 0, 1], at: [q * 0.46, 0.8, 0], by: q * 0.9, every: 0.3 }, () =>
                m.part(
                  `${o.skin}-`,
                  (t) =>
                    pipe(
                      t,
                      [v(q * 0.44, 0.82, 0), v(q * 0.66, 0.62, -0.04), v(q * 0.66, 0.4, -0.06)],
                      [0.09, 0.13, 0.03],
                      7,
                    ),
                  matt,
                ),
              );
            // A bib, with what he had yesterday on it.
            m.part(
              'snow',
              (t) =>
                board(
                  t,
                  [p(-0.24, 0.92), p(0.24, 0.92), p(0.27, 0.66), p(0.14, 0.5), p(-0.14, 0.5), p(-0.27, 0.66)],
                  -0.595,
                  0.03,
                ),
              matt,
            );
            m.part(
              'salmon',
              (t) =>
                pipe(
                  t,
                  Array.from({ length: 9 }, (_, i) =>
                    v(-0.13 + i * 0.033, 0.71 + sin(i * 1.6) * 0.045, -0.6),
                  ),
                  0.02,
                  5,
                ),
              satin,
            );
            // His head: it goes back, and his beak is most of it.
            m.move({ k: 'open', axis: [1, 0, 0], at: [0, 1.0, 0.05], by: 0.36, time: 0.25 }, () => {
              m.part(o.skin, (t) => tuft(t, 0, 1.24, 0.02, 0.37), matt);
              m.part(
                `${o.skin}+`,
                (t) => {
                  for (const [x, z, l] of [
                    [-0.2, 0.16, 0.24],
                    [0.22, 0.12, 0.2],
                  ] as const)
                    pipe(t, [v(x, 1.42, z), v(x * 1.7, 1.46 + l * 0.6, z + 0.12)], [0.06, 0.01], 5);
                },
                matt,
              );
              eyes(m, 0, 1.33, -0.29, 0.19, 0.085);
              const half = (up: 1 | -1) =>
                m.move({ k: 'open', axis: [1, 0, 0], at: [0, 1.17, -0.2], by: up * 0.62, time: 0.25 }, () => {
                  m.part(
                    up > 0 ? 'marigold' : 'marigold-',
                    (t) =>
                      pipe(
                        t,
                        [v(0, 1.17 + up * 0.035, -0.26), v(0, 1.17 + up * 0.03, -0.42), v(0, 1.165, -0.66)],
                        [0.17, 0.14, 0.02],
                        9,
                      ),
                    satin,
                  );
                });
              half(1);
              half(-1);
              m.part('tomato2', (t) => ball(t, 0, 1.17, -0.27, 0.15, 1, 10, 6), { gloss: 0.6 });
              // Granny knitted the hat for a robin.
              m.at({ at: [0.05, 1.55, 0.02], tip: -10 }, () => {
                m.part(
                  'tomato',
                  (t) => lathe(t, [p(0.2, 0), p(0.2, 0.05), p(0.17, 0.14), p(0.07, 0.21), p(0, 0.22)], 12),
                  matt,
                );
                m.part(
                  'snow',
                  (t) => {
                    drum(t, 0, 0, -0.02, 0.05, 0.215, 12, 0.02);
                    ball(t, 0, 0.26, 0, 0.075, 1, 8, 5);
                  },
                  matt,
                );
              });
            });
          });
          // Dinner. (Each comes over the edge of the nest, and is not seen again.)
          m.far(() => {
            const from: V3 = [-1.7, 0.75, -1.3];
            const into: V3 = [1.7, 0.55, 0.95];
            m.passes(
              into,
              () =>
                m.part(
                  'salmon',
                  (t) =>
                    pipe(
                      t,
                      Array.from({ length: 8 }, (_, i) =>
                        v(from[0] - 0.2 + i * 0.06, from[1] + sin(i * 1.4) * 0.07, from[2]),
                      ),
                      0.05,
                      6,
                    ),
                  satin,
                ),
              { after: 0.7, lasts: 0.8, up: 0.7 },
            );
            m.passes(into, () => m.at({ at: from, deg: 90, scale: 2.4 }, () => good(m, 'fish', 1)), {
              after: 1.9,
              lasts: 0.8,
              up: 0.7,
            });
            m.passes(into, () => m.at({ at: from, scale: 2.2 }, () => good(m, 'teapots', 1)), {
              after: 3.2,
              lasts: 0.9,
              up: 0.8,
            });
          });
        },
      ),
    );
    m.place([-0.3, 0, -2.05], 'play', 'stand', 180);
  },
});

/** Mum and Dad. Together they come up to his knee. */
export const parent = piece({
  id: 'in_r102_2_parent',
  name: 'Proud robin',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 1, 0.5, 2, 0.1), of: skin('tomato', 'Apron') },
  build(o, m) {
    m.toy(
      {
        name: 'proud robin',
        kind: 'once',
        secs: 2,
        sound: 'tweet',
        note: 5,
        says: ['He’s eaten the curtains. Bless him.', 'He was such a big egg.', 'He gets it from your side.'],
      },
      () =>
        m.at({ scale: o.s }, () => {
          bird(m, 'umber', { belly: 'tomato2', wing: 'bark', beak: 'coal' });
          m.part('snow', (t) => soft(t, -0.07, 0.07, 0.06, 0.17, -0.128, -0.1, 0.02), matt);
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.32, -0.15], by: 0.7, every: 0.4 }, () =>
            m.part(
              'salmon',
              (t) =>
                pipe(
                  t,
                  [v(-0.11, 0.27, -0.2), v(-0.03, 0.33, -0.2), v(0.04, 0.29, -0.2), v(0.12, 0.33, -0.2)],
                  0.02,
                  5,
                ),
              satin,
            ),
          );
        }),
    );
  },
});

/** The family, framed. It took two frames in the end. */
export const portrait = piece({
  id: 'in_r102_2_portrait',
  name: 'Family portrait',
  shelf: 'walls',
  zero: 'wall',
  params: {},
  build(_o, m) {
    const frame = (x0: number, x1: number, y0: number, y1: number, c: string) => {
      m.part(
        c,
        (t) => {
          for (const [a, b, d, e] of [
            [x0 - 0.07, x0, y0 - 0.07, y1 + 0.07],
            [x1, x1 + 0.07, y0 - 0.07, y1 + 0.07],
            [x0, x1, y0 - 0.07, y0],
            [x0, x1, y1, y1 + 0.07],
          ] as const)
            soft(t, a, b, d, e, -0.07, 0, 0.02);
        },
        shiny,
      );
      m.part('butter', (t) => soft(t, x0, x1, y0, y1, -0.02, 0, 0.002), flat);
    };
    m.toy(
      {
        name: 'family portrait',
        kind: 'once',
        secs: 2.4,
        sound: 'giggle',
        says: ['“Budge up,” said the painter.', 'Mum, Dad, and most of Kevin.', 'His head came out lovely.'],
      },
      () => {
        frame(-0.62, 0.62, -0.42, 0.34, 'gold');
        const [body, head] = [round(16, 0.4, 0, 0), round(16, 0.25, 0, 0.68)];
        m.part(
          'periwinkle',
          (t) =>
            board(
              t,
              [p(-0.4, -0.42), p(0.4, -0.42), p(0.42, 0), p(0.3, 0.34), p(-0.3, 0.34), p(-0.42, 0)],
              -0.03,
              0.012,
            ),
          flat,
        );
        m.part(
          'cream2',
          (t) =>
            board(
              t,
              body.map(([x, y]) => p(x * 0.7, y * 0.7 - 0.12)),
              -0.038,
              0.01,
            ),
          flat,
        );
        // (Nailed on above, afterwards.)
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.0, 0], by: 0.12, every: 0.7 }, () => {
          frame(-0.34, 0.34, 0.45, 0.95, 'walnut');
          m.part('periwinkle', (t) => board(t, head, -0.03, 0.012), flat);
          m.part('marigold', (t) => board(t, [p(-0.1, 0.68), p(0.1, 0.68), p(0, 0.54)], -0.045, 0.012), flat);
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) board(t, round(8, 0.03, s * 0.11, 0.75), -0.045, 0.01);
            },
            flat,
          );
        });
        for (const s of [-1, 1]) {
          m.part('umber', (t) => board(t, round(9, 0.075, s * 0.5, -0.31), -0.045, 0.012), flat);
          m.part('tomato2', (t) => board(t, round(8, 0.05, s * 0.5, -0.325), -0.055, 0.01), flat);
          m.part('umber', (t) => board(t, round(8, 0.05, s * 0.5, -0.21), -0.045, 0.012), flat);
          m.part(
            'ink',
            (t) => {
              for (const k of [-1, 1]) board(t, round(5, 0.009, s * 0.5 + k * 0.02, -0.2), -0.055, 0.01);
            },
            flat,
          );
        }
      },
    );
  },
});

/**
 * The dawn chorus: five birds on the perch, and a seed on the floor before each. Step on one and its bird sings its one
 * note. With one pair of feet it is a tune; with two it is a choir.
 */
export const choir = piece({
  id: 'in_r102_2_choir',
  name: 'Dawn chorus',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    const L = 1.42;
    m.solid(-L - 0.1, L + 0.1, -0.12, 0.12, 1.3);
    m.part(
      'walnut',
      (t) => {
        rod(t, v(-L - 0.12, 0.86, 0), v(L + 0.12, 0.86, 0), 0.045, 8);
        for (const s of [-1, 1]) {
          rod(t, v(s * L, 0.04, 0), v(s * L, 0.86, 0), 0.05, 7);
          soft(t, s * L - 0.2, s * L + 0.2, 0, 0.07, -0.2, 0.2, 0.03);
        }
      },
      satin,
    );
    const birds = [
      ['tomato', 'snow'],
      ['sunflower', 'cream2'],
      ['lettuce', 'butter'],
      ['blue', 'ice'],
      ['plum', 'icing'],
    ] as const;
    birds.forEach(([c, belly], i) => {
      const x = L - 0.26 - i * ((L - 0.26) / 2);
      m.toy(
        {
          name: 'singer',
          kind: 'once',
          secs: 0.9,
          sound: 'tweet',
          note: [0, 2, 4, 7, 9][i]!,
          tread: true,
          says: ['La.', 'One note each. It’s fairer.', 'Feet are the best conductors.'],
        },
        () => {
          m.part(c, (t) => disc(t, x, 0.022, -0.95, 0.24, 14), { glow: 0.85, gloss: 0.6, casts: false });
          m.move({ k: 'bob', way: [0, 0.2, 0], every: 0.9 }, () =>
            m.at({ at: [x, 0.9, 0], scale: 1.12 }, () => {
              bird(m, c, { belly });
              m.appear(
                [0, 0.33, -0.16],
                () => {
                  m.part(
                    'ink',
                    (t) => {
                      ball(t, 0.02, 0.6, -0.1, 0.07, 0.8, 7, 4);
                      rod(t, v(0.08, 0.6, -0.1), v(0.08, 0.86, -0.1), 0.016, 4);
                      rod(t, v(0.08, 0.85, -0.1), v(0.2, 0.76, -0.1), 0.022, 4);
                    },
                    shiny,
                  );
                },
                { lasts: 0.85 },
              );
            }),
          );
        },
      );
      m.part('ink', (t) => ring(t, x, 0.012, -0.95, 0.24, 0.29, 16), flat);
    });
    for (const s of [-1, 1]) m.place([s * 0.6, 0, -0.95], 'play', 'stand', 180);
  },
});

/** The bird-box flats: one hole, one nest, five singers, and Kevin. */
const room: RoomRecipe = {
  v: 1,
  id: 'R102-2',
  name: 'Bird-box flats',
  w: 8.4,
  d: 6.2,
  h: 3.6,
  yaw: -0.22,
  floor: 'boards',
  paper: 'planks',
  dim: 0.3,
  paint: {
    floor: 'walnut',
    floor2: 'umber',
    wood: 'larch',
    trim: 'butter',
    wall: 'verdigris',
    wall2: 'teal',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.6, h: 2.4, top: 'arch', c: 'teal' },
    {
      kind: 'window',
      wall: 'back',
      along: 0.85,
      w: 2.5,
      h: 2.5,
      up: 0.95,
      top: 'round',
      bars: 'none',
      c: 'walnut',
    },
    {
      kind: 'window',
      wall: 'right',
      along: 0.75,
      w: 1,
      h: 1,
      up: 1.4,
      top: 'round',
      bars: 'none',
      c: 'walnut',
    },
  ],
  pieces: [
    { p: 'in_r102_2_nest', at: [2.4, 0, 1.4], deg: 0, o: { r: 1.5, apart: 0.84 } },
    { p: 'in_r102_2_kevin', at: [2.4, 0.18, 1.86], deg: 8, o: { s: 1.12 } },
    { p: 'in_r102_2_parent', at: [3.05, 0.5, 0.12], deg: 150 },
    { p: 'in_r102_2_choir', at: [-0.85, 0, 2.62] },
    { p: 'in_r102_2_neighbour', at: [-2.75, 0, 2.5], deg: 4 },
    { p: 'in_r102_2_seeds', at: [-3.62, 0, 2.0], deg: -30 },
    { p: 'in_r102_2_egg', at: [3.75, 0, -0.45], o: { s: 0.8, cup: 'tomato' } },
    { p: 'in_r102_2_portrait', wall: ['back', -2.55, 2.45] },
    {
      p: 'in_r102_2_picture',
      wall: ['right', -1.2, 1.95],
      o: { w: 1.1, h: 0.8, sky: 'powder', land: 'frost' },
    },
    { p: 'in_counter', wall: ['right', 0.75], o: { w: 1.9, skin: 'marigold', has: 'both' } },
    { p: 'in_pendant', at: [-2.75, 0, -1.3], o: { kind: 'ball', skin: 'butter', drop: 0.7, power: 1.4 } },
    { nook: 'table', at: [-2.0, 0, -1.35] },
    { nook: 'bed', wall: ['left', -1.75] },
    { nook: 'fond', at: [1.35, 0, -1.6] },
    { p: 'in_doormat', at: [0, 0, -2.7], o: { skin: 'moss' } },
  ],
};
export default room;
