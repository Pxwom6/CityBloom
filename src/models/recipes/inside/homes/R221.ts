import { good } from '../../../kit/shelves/insideGoods';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
} from '../../../../inside/shapes';
import { around, bedding, cloth, disc, flat, leaf, lit, matt, satin, shiny } from './_tower';

/** The golden duck, her middle at a spot. */
function golden(m: RoomMaker, x: number, y: number, z: number, k: number): void {
  m.part(
    'gold',
    (t) => {
      ball(t, x, y, z, 0.16 * k, 0.8, 10, 6);
      ball(t, x, y + 0.17 * k, z - 0.05 * k, 0.1 * k, 1, 9, 5);
      ball(t, x, y + 0.16 * k, z - 0.16 * k, 0.045 * k, 0.5, 7, 4);
      pipe(t, [v(x, y + 0.02, z + 0.1 * k), v(x, y + 0.1 * k, z + 0.24 * k)], [0.07 * k, 0.015], 6);
    },
    { gloss: 1, glow: 0.12 },
  );
}

/** A row of pillars with a roof on: it came with the flat. (The flat came with it, really.) */
export const pillars = piece({
  id: 'in_r221_pillars',
  name: 'Pillars and a gable',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: {
    w: size('Width', 6, 2, 10, 0.1),
    n: count('Pillars', 4, 2, 8),
    h: size('How tall', 2.35, 1.5, 3.5, 0.05),
  },
  build(o, m) {
    const [w, h] = [o.w / 2, o.h];
    for (let i = 0; i < o.n; i++) {
      const x = -w + 0.26 + (i * (o.w - 0.52)) / (o.n - 1);
      m.solidRound(x, -0.3, 0.24, h);
      m.part(
        'snow',
        (t) => {
          soft(t, x - 0.26, x + 0.26, 0, 0.1, -0.56, -0.04, 0.02);
          lathe(
            t,
            [
              p(0.24, 0.1),
              p(0.25, 0.15),
              p(0.2, 0.2),
              p(0.19, 0.24),
              p(0.165, h - 0.24),
              p(0.19, h - 0.2),
              p(0.24, h - 0.12),
            ],
            14,
            x,
            -0.3,
          );
          soft(t, x - 0.27, x + 0.27, h - 0.12, h, -0.57, -0.03, 0.02);
        },
        satin,
      );
      m.part(
        'mist',
        (t) =>
          around(10, (c, s) =>
            pipe(
              t,
              [v(x + c * 0.196, 0.28, -0.3 + s * 0.196), v(x + c * 0.172, h - 0.26, -0.3 + s * 0.172)],
              0.012,
              4,
            ),
          ),
        matt,
      );
      m.part(
        'gold',
        (t) => {
          hoop(t, x, 0.2, -0.3, 0.205, 0.016, 14, 4);
          hoop(t, x, h - 0.2, -0.3, 0.19, 0.016, 14, 4);
        },
        shiny,
      );
    }
    m.part(
      'snow',
      (t) => {
        soft(t, -w - 0.05, w + 0.05, h, h + 0.22, -0.62, 0, 0.02);
        for (const s of [-1, 1])
          board(
            t,
            [p(s * (w + 0.12), h + 0.2), p(s * (w + 0.12), h + 0.34), p(0, h + 1.02), p(0, h + 0.88)],
            -0.68,
            0.68,
          );
      },
      satin,
    );
    m.part(
      'lagoon',
      (t) => {
        box(t, -w + 0.05, w - 0.05, h + 0.05, h + 0.17, -0.632, -0.62, ['z+']);
        board(t, [p(-w + 0.35, h + 0.24), p(w - 0.35, h + 0.24), p(0, h + 0.86)], -0.5, 0.06);
      },
      { ...flat, casts: false },
    );
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < o.w * 3; i++) {
          const x = -w + 0.17 + i * 0.333;
          soft(t, x - 0.04, x + 0.04, h + 0.075, h + 0.145, -0.65, -0.62, 0.008);
        }
      },
      shiny,
    );
    // Whoever it is a temple of: a duck. And in front of a temple, a bath.
    m.toy(
      {
        name: 'golden duck',
        kind: 'once',
        secs: 6.2,
        sound: 'drum',
        then: [
          ['whee', 0.9],
          ['splash', 1.85],
          ['cheer', 2.7],
        ],
        says: [
          'Two turns and a half, and feet first. FLAT.',
          'Three thousand years up there, waiting for somebody to say go.',
          'The judges are ducks. It’s a fix.',
        ],
      },
      () => {
        const duck = (k: number) => golden(m, 0, h + 0.44, -0.66, k);
        // A cord to pull, for whoever can't reach a goddess.
        m.move({ k: 'open', way: [0, -0.16, 0], time: 0.15 }, () => {
          const x = w - 0.02;
          m.part('gold', (t) => pipe(t, [v(x, h + 0.1, -0.68), v(x, 1.25, -0.68)], 0.018, 5), shiny);
          m.part(
            'tomato',
            (t) => lathe(t, [p(0, 1.3), p(0.05, 1.27), p(0.09, 1.0), p(0, 0.98)], 9, x, -0.68),
            satin,
          );
        });
        // Up on her toes first…
        m.vanish([0, h + 0.3, -0.62], () => duck(1), { after: 0.85, lasts: 4.6, flat: true });
        // … and off.
        const [down, out] = [-h + 0.15, -1.36];
        m.far(() => {
          m.passes(
            [-0.5, down, out],
            () =>
              m.move({ k: 'spin', axis: [1, 0, 0], at: [0, h + 0.5, -0.62], rate: -2.5 }, () => duck(1.35)),
            { after: 0.85, lasts: 1, up: 0.75 },
          );
          // The splash: a crown of it, and drops as far as the breakfast table.
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * 6.2832;
            const k = 0.5 + (i % 3) * 0.35;
            m.passes(
              [cos(a) * k * 1.5, -0.1, sin(a) * k],
              () =>
                m.part(
                  i % 3 ? 'pool' : 'snow',
                  (t) => ball(t, -0.5, 0.6, -1.98, 0.09 + (i % 4) * 0.025, 1.15, 7, 5),
                  {
                    gloss: 1,
                  },
                ),
              { after: 1.85, lasts: 0.8 + (i % 3) * 0.12, up: 0.9 + (i % 4) * 0.3 },
            );
          }
          // Three judges come up out of the water. Two stars, two stars, and one who has seen better.
          for (const i of [0, 1, 2])
            m.appear(
              [-1.3 + i * 0.8, 0.35, -2.3],
              () =>
                m.at({ at: [-1.3 + i * 0.8, 0.4, -2.3], scale: 1.4 }, () => {
                  m.part(
                    'sunflower',
                    (t) => {
                      ball(t, 0, 0.12, 0, 0.15, 0.8, 9, 5);
                      ball(t, 0, 0.32, -0.06, 0.11, 1, 9, 5);
                    },
                    satin,
                  );
                  m.part('marigold', (t) => ball(t, 0, 0.31, -0.18, 0.05, 0.5, 7, 4), satin);
                  m.part(
                    'ink',
                    (t) => {
                      for (const s of [-1, 1]) ball(t, s * 0.05, 0.36, -0.15, 0.016, 1, 5, 3);
                    },
                    shiny,
                  );
                  m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.7, phase: i * 0.3 }, () => {
                    m.part('oak', (t) => pipe(t, [v(0.2, 0.15, -0.02), v(0.2, 0.55, -0.02)], 0.02, 5), satin);
                    m.part('snow', (t) => board(t, round(14, 0.23, 0.2, 0.74), -0.03, 0.03, 0.006), satin);
                    m.part(
                      i === 1 ? 'tomato' : 'gold',
                      (t) =>
                        board(t, star(i === 1 ? 4 : 5, 0.17, i === 1 ? 0.04 : 0.075, 0.2, 0.74), -0.05, 0.02),
                      { gloss: 1, casts: false },
                    );
                  });
                }),
              { after: 2.7 + i * 0.25, lasts: 2.9 },
            );
        });
      },
    );
  },
});

/** A very long bath, up a step, with a duck who swims lengths. Sixty before breakfast. */
export const bath = piece({
  id: 'in_r221_bath',
  name: 'Very long bath',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { l: size('How long', 5.2, 2, 8, 0.1), w: size('How wide', 1.3, 0.9, 2, 0.05) },
  build(o, m) {
    const [l, w, h] = [o.l / 2, o.w / 2, 0.52];
    m.solid(-l, l, -w, w, h);
    m.step(-l - 0.1, l + 0.1, -w - 0.36, -w, 0.24);
    m.part(
      'mist',
      (t) => {
        soft(t, -l - 0.1, l + 0.1, 0, 0.24, -w - 0.36, w + 0.02, 0.03);
      },
      satin,
    );
    const edge = 0.14;
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, -l, l, 0.2, h, s * (w - edge / 2) - edge / 2, s * (w - edge / 2) + edge / 2, 0.03);
          soft(
            t,
            s * (l - edge / 2) - edge / 2,
            s * (l - edge / 2) + edge / 2,
            0.2,
            h,
            -w + 0.05,
            w - 0.05,
            0.03,
          );
        }
      },
      satin,
    );
    // A wave in little stones along the front of it.
    m.part(
      'lagoon',
      (t) => {
        const n = Math.round(o.l / 0.26);
        for (let i = 0; i < n; i++) {
          const x = l - 0.16 - (i * (o.l - 0.32)) / (n - 1);
          hoopFlat(t, x, 0.37, -w - 0.006, 0.075);
        }
      },
      { ...flat, casts: false },
    );
    m.part(
      'gold',
      (t) => {
        box(t, -l + 0.03, l - 0.03, 0.275, 0.295, -w - 0.006, -w, ['z+']);
        box(t, -l + 0.03, l - 0.03, 0.455, 0.475, -w - 0.006, -w, ['z+']);
      },
      { ...flat, casts: false },
    );
    m.part(
      'pool',
      (t) =>
        facing(
          t,
          [
            v(-l + edge, h - 0.1, -w + edge),
            v(l - edge, h - 0.1, -w + edge),
            v(l - edge, h - 0.1, w - edge),
            v(-l + edge, h - 0.1, w - edge),
          ],
          [0, 1, 0],
        ),
      { gloss: 1, casts: false },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 7; i++)
          disc(t, -l + 0.5 + i * ((o.l - 1) / 6), h - 0.095, 0.12 * cos(i * 2.2), 0.12, 9, 0.3);
      },
      { ...flat, casts: false },
    );
    m.toy(
      {
        name: 'duck',
        on: true,
        sound: 'quack',
        says: [
          'Fifty-nine… sixty. Breakfast.',
          'He does lengths. You do the bubbles.',
          'It’s his bath. You may stand in it.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [-(o.l - 1.1), 0, 0], every: 15 }, () =>
          m.move({ k: 'bob', way: [0, 0.035, 0], every: 0.9 }, () =>
            m.at({ at: [l - 0.55, h - 0.12, -0.05], deg: 90, scale: 1.5 }, () => {
              good(m, 'ducks', 0);
              m.part(
                'tomato',
                (t) => {
                  drum(t, 0, 0, 0.2, 0.215, 0.05, 10, 0.004);
                },
                satin,
              );
            }),
          ),
        ),
    );
    // Steam, at the warm end; and the tap: a lion, who gargles.
    m.at({ at: [l - 0.02, h, 0] }, () => {
      m.part(
        'snow',
        (t) => {
          soft(t, -0.1, 0.1, -0.02, 0.62, -0.24, 0.24, 0.05);
        },
        satin,
      );
      m.at({ at: [-0.12, 0.36, 0], deg: 90 }, () => {
        m.part(
          'gold',
          (t) => {
            around(10, (c, s) => ball(t, c * 0.16, s * 0.16, 0.03, 0.065, 1, 6, 4));
            ball(t, 0, 0, -0.02, 0.14, 1, 11, 7);
            ball(t, 0, -0.045, -0.12, 0.065, 0.9, 9, 5);
            for (const s of [-1, 1]) ball(t, s * 0.1, 0.12, -0.03, 0.04, 1, 7, 4);
          },
          shiny,
        );
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1]) ball(t, s * 0.05, 0.035, -0.145, 0.014, 1, 6, 3);
            ball(t, 0, -0.02, -0.182, 0.02, 0.8, 6, 3);
          },
          shiny,
        );
        m.toy(
          {
            name: 'lion',
            on: true,
            sound: 'glug',
            says: ['He gargles in the key of G.', 'Hot from the left nostril, cold from the right.'],
          },
          () => {
            m.part(
              'ice',
              (t) =>
                pipe(
                  t,
                  bend([0, -0.08, -0.16], [0, -0.1, -0.34], [0, -0.45, -0.36], 6),
                  [0.03, 0.034, 0.038, 0.042, 0.046, 0.05, 0.055],
                  7,
                ),
              { clear: true, gloss: 1 },
            );
            for (let i = 0; i < 2; i++)
              m.move({ k: 'flicker', at: [0, -0.35, -0.36], by: 0, rate: 0.6, rise: 0.8 }, () =>
                m.part('snow', (t) => ball(t, 0.12 * (i ? 1 : -1), -0.32, -0.38 - i * 0.12, 0.1, 0.8, 7, 4), {
                  gloss: 0,
                  casts: false,
                }),
              );
          },
        );
      });
    });
    m.place([0, h - 0.42, 0.05], 'rest', 'sit');
  },
});
const hoopFlat = (t: number[], x: number, y: number, z: number, r: number) => {
  const q = Array.from({ length: 8 }, (_, i) =>
    v(x + cos(0.4 + i * 0.72) * r * (1 - i * 0.075), y + sin(0.4 + i * 0.72) * r * (1 - i * 0.075), z),
  );
  pipe(t, q, 0.012, 4);
};

/** A bust of the founder. Somebody has given him a bubble pipe, and he has never looked better. */
export const bust = piece({
  id: 'in_r221_bust',
  name: 'Bust with a bubble pipe',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.15, 0.6, 1.8, 0.05) },
  build: (o, m) =>
    m.at({ scale: o.s }, () => {
      m.part(
        'mist',
        (t) => {
          soft(t, -0.2, 0.2, 0, 0.08, -0.2, 0.2, 0.02);
          lathe(t, [p(0.16, 0.08), p(0.13, 0.14), p(0.115, 0.7), p(0.15, 0.78), p(0.17, 0.8)], 12);
          soft(t, -0.19, 0.19, 0.8, 0.86, -0.19, 0.19, 0.02);
        },
        satin,
      );
      m.at({ at: [0, 0.86, 0] }, () => {
        m.part(
          'snow',
          (t) => {
            lathe(
              t,
              [
                p(0, 0),
                p(0.1, 0),
                p(0.09, 0.05),
                p(0.2, 0.13),
                p(0.19, 0.18),
                p(0.09, 0.24),
                p(0.075, 0.32),
                p(0, 0.32),
              ],
              12,
            );
            ball(t, 0, 0.42, 0, 0.13, 1.18, 12, 8);
            ball(t, 0, 0.4, -0.13, 0.028, 1.3, 7, 4);
            for (const s of [-1, 1]) {
              ball(t, s * 0.13, 0.42, 0, 0.032, 1.2, 6, 4);
              ball(t, s * 0.045, 0.475, -0.112, 0.026, 0.55, 7, 4);
            }
            // Curls, and a beard of the better sort.
            around(9, (c, s) => ball(t, c * 0.115, 0.53, 0.01 + s * 0.11, 0.045, 1, 6, 4));
            around(5, (c, s) => ball(t, c * 0.05, 0.57, 0.01 + s * 0.05, 0.045, 1, 6, 4));
            for (const [x, y] of [
              [0, 0.27],
              [0.055, 0.3],
              [-0.055, 0.3],
              [0.09, 0.35],
              [-0.09, 0.35],
              [0.03, 0.24],
              [-0.03, 0.24],
            ] as const)
              ball(t, x, y, -0.085, 0.042, 1.1, 7, 4);
          },
          satin,
        );
        m.part(
          'leaf',
          (t) =>
            around(
              10,
              (c, s, i) =>
                leaf(
                  t,
                  [
                    v(c * 0.145, 0.5, 0.01 + s * 0.14),
                    v(c * 0.165, 0.53, 0.01 + s * 0.16),
                    v(c * 0.15 - s * 0.07, 0.57 - 0.02 * (i % 2), 0.01 + s * 0.145 + c * 0.07),
                  ],
                  0.05,
                  [0, 1, 0],
                ),
              0.3,
            ),
          satin,
        );
        m.part(
          'tomato',
          (t) => {
            pipe(t, bend([0.02, 0.33, -0.12], [0.03, 0.27, -0.24], [0.03, 0.31, -0.29], 5), 0.014, 5);
            lathe(t, [p(0, 0.3), p(0.03, 0.31), p(0.045, 0.38), p(0.035, 0.38), p(0, 0.34)], 10, 0.03, -0.3);
          },
          shiny,
        );
        m.toy(
          {
            name: 'bust',
            on: true,
            sound: 'bubbles',
            says: [
              'He founded something. Bubbles, we think.',
              'It’s a very serious pipe.',
              '“Hm,” he doesn’t say.',
            ],
          },
          () => {
            for (let i = 0; i < 4; i++)
              m.move(
                { k: 'ride', way: [0.12 * (i % 2 ? 1 : -1), 0.85, -0.1], every: 3.6, phase: i / 4 },
                () =>
                  m.part('ice', (t) => ball(t, 0.03, 0.42, -0.3, 0.035 + 0.012 * (i % 3), 1, 9, 6), {
                    clear: true,
                    gloss: 1,
                    casts: false,
                  }),
              );
          },
        );
      });
    }),
});

/** A sun lounger with a towel on it. The towel was there first. */
export const lounger = piece({
  id: 'in_r221_lounger',
  name: 'Lounger with a towel on it',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { towel: skin('tomato', 'Towel') },
  build(o, m) {
    m.solid(-0.34, 0.34, -0.95, 0.75, 0.42);
    m.part(
      'snow',
      (t) => {
        soft(t, -0.33, 0.33, 0.24, 0.34, -0.95, 0.2, 0.04);
        for (const s of [-1, 1])
          for (const z of [-0.78, 0.35])
            soft(t, s * 0.26 - 0.035, s * 0.26 + 0.035, 0, 0.27, z - 0.035, z + 0.035, 0.01);
      },
      satin,
    );
    m.at({ at: [0, 0.29, 0.16], lean: -38 }, () =>
      m.part('snow', (t) => soft(t, -0.33, 0.33, -0.05, 0.05, 0, 0.72, 0.04), satin),
    );
    // The towel, down the length of it.
    const way: [number, number][] = [
      [-0.98, 0.1],
      [-0.97, 0.36],
      [-0.5, 0.36],
      [0.17, 0.36],
      [0.62, 0.7],
      [0.66, 0.68],
    ];
    for (const q of [0, 1])
      m.part(
        q ? 'snow' : o.towel,
        (t) => {
          for (let i = 0; i < 5; i++)
            if (i % 2 === q) {
              const [x0, x1] = [-0.27 + i * 0.108, -0.27 + (i + 1) * 0.108];
              cloth(
                t,
                way.map(([z, y]) => [v(x0, y, z), v(x1, y, z)]),
              );
            }
        },
        matt,
      );
    m.part(
      'lagoon',
      (t) => {
        drum(t, 0.52, -0.1, 0, 0.03, 0.16, 12, 0.01);
        pipe(t, [v(0.52, 0.02, -0.1), v(0.52, 0.34, -0.1)], 0.02, 5);
        drum(t, 0.52, -0.1, 0.34, 0.37, 0.18, 14, 0.01);
      },
      satin,
    );
    m.part(
      'ice',
      (t) =>
        lathe(t, [p(0, 0.375), p(0.035, 0.375), p(0.05, 0.52), p(0.042, 0.52), p(0, 0.4)], 9, 0.52, -0.1),
      { clear: true, gloss: 1 },
    );
    m.part(
      'marigold',
      (t) => lathe(t, [p(0, 0.385), p(0.032, 0.385), p(0.04, 0.48), p(0, 0.48)], 9, 0.52, -0.1),
      shiny,
    );
    m.place([0, 0.33, -0.05], 'rest', 'sit');
  },
});

/** The bed has a gable of its own: small people keep small temples. */
export const bed = piece({
  id: 'in_r221_bed',
  name: 'Bed with a gable',
  shelf: 'beds',
  zero: 'back',
  solid: 'own',
  params: { quilt: skin('lagoon', 'Quilt') },
  build(o, m) {
    m.solid(-0.95, 0.95, -2.15, 0, 0.7);
    m.part(
      'snow',
      (t) => {
        soft(t, -0.9, 0.9, 0, 0.3, -2.1, -0.02, 0.03);
        for (const s of [-1, 1]) {
          lathe(
            t,
            [p(0.1, 0), p(0.1, 0.06), p(0.07, 0.1), p(0.06, 1.2), p(0.09, 1.26), p(0.1, 1.32)],
            10,
            s * 0.86,
            -0.12,
          );
          lathe(
            t,
            [p(0.1, 0), p(0.1, 0.06), p(0.07, 0.1), p(0.065, 0.5), p(0.1, 0.56), p(0.08, 0.62), p(0, 0.64)],
            10,
            s * 0.86,
            -2.04,
          );
        }
        soft(t, -0.98, 0.98, 1.32, 1.42, -0.24, 0, 0.015);
        for (const s of [-1, 1])
          board(t, [p(s * 1.02, 1.41), p(s * 1.02, 1.49), p(0, 1.86), p(0, 1.78)], -0.26, 0.26);
        soft(t, -0.84, 0.84, 0.3, 1.0, -0.12, -0.03, 0.02);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        board(t, [p(-0.72, 1.44), p(0.72, 1.44), p(0, 1.72)], -0.14, 0.05);
      },
      shiny,
    );
    m.at({ at: [0, 0, -0.14] }, () => bedding(m, 1.56, 1.88, 0.28, o.quilt, { kind: 'stripes', c2: 'snow' }));
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.86, 0.67, -2.04, 0.05, 1, 8, 5);
      },
      shiny,
    );
  },
});

/** Bowls of fire on tall legs, as temples have, only these are bulbs. */
export const bowl = piece({
  id: 'in_r221_lamp',
  name: 'Bowl of light',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { h: size('How tall', 1.35, 0.6, 2.2, 0.05) },
  build(o, m) {
    const h = o.h;
    m.part(
      'gold',
      (t) => {
        around(
          3,
          (c, s) =>
            pipe(
              t,
              [v(c * 0.24, 0, s * 0.24), v(c * 0.08, h * 0.55, s * 0.08), v(c * 0.16, h, s * 0.16)],
              0.02,
              6,
            ),
          0.5,
        );
        hoop(t, 0, h * 0.55, 0, 0.09, 0.016, 12, 4);
        lathe(
          t,
          [
            p(0, h - 0.06),
            p(0.14, h - 0.03),
            p(0.25, h + 0.08),
            p(0.27, h + 0.1),
            p(0.23, h + 0.09),
            p(0, h + 0.02),
          ],
          16,
        );
      },
      shiny,
    );
    m.toy(
      {
        name: 'bowl of light',
        sound: 'match',
        dusk: true,
        says: ['Eternal. Except Tuesdays, for cleaning.', 'It never goes out. You may.'],
      },
      () => {
        for (const [x, z, k, rate] of [
          [0, 0, 1, 1.6],
          [0.09, 0.03, 0.7, 2.2],
          [-0.09, 0.02, 0.75, 1.9],
        ] as const)
          m.move({ k: 'flicker', at: [x, h + 0.06, z], by: 0.14, rate }, () => {
            m.part(
              'flame',
              (t) =>
                lathe(
                  t,
                  [p(0, h + 0.04), p(0.07 * k, h + 0.1), p(0.055 * k, h + 0.2 * k), p(0, h + 0.4 * k)],
                  8,
                  x,
                  z,
                ),
              lit,
            );
            m.part(
              'bulb',
              (t) => lathe(t, [p(0, h + 0.05), p(0.04 * k, h + 0.1), p(0, h + 0.24 * k)], 6, x, z - 0.045),
              lit,
            );
          });
        m.lamp([0, h + 0.3, -0.2], 'flame', 1.2, 4.6);
      },
    );
  },
});

/** Temple on the roof: nobody built it, and nobody minds. */
const room: RoomRecipe = {
  v: 1,
  id: 'R221',
  name: 'Temple on the roof',
  w: 9.8,
  d: 6.6,
  h: 3.5,
  floor: 'check',
  paper: 'plain',
  paint: {
    wall: 'apricot',
    floor: 'ivory',
    floor2: 'powder',
    trim: 'snow',
    wood: 'oak',
    one: 'lagoon',
    two: 'lagoon',
    three: 'tomato',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 0.7, w: 1.2, h: 2.4, top: 'arch', c: 'lagoon' },
    { kind: 'window', wall: 'front', along: 3.3, w: 1.7, h: 1.3 },
    ...[-2.45, -0.45, 1.55].map((along) => ({
      kind: 'window' as const,
      wall: 'back' as const,
      along,
      w: 1.35,
      h: 1.85,
      up: 0.4,
      bars: 'none' as const,
    })),
    { kind: 'window', wall: 'left', along: -1.1, w: 1.3, h: 1.3, up: 1.1, top: 'arch', bars: 'none' },
  ],
  pieces: [
    { p: 'in_r221_pillars', wall: ['back', -0.45], o: { w: 6.1, n: 4, h: 2.3 } },
    { p: 'in_r221_bath', at: [0.75, 0, 1.35], o: { l: 5.2, w: 1.25 } },
    { p: 'in_r221_bed', wall: ['back', 3.85] },
    { p: 'in_r221_bust', at: [-2.3, 0, 1.0], deg: -12 },
    { p: 'in_r221_lounger', at: [0.55, 0, -0.75], deg: 14 },
    { p: 'in_r221_lounger', at: [-0.65, 0, -0.75], deg: 10, o: { towel: 'sunflower' } },
    { p: 'in_r221_lamp', at: [4.35, 0, 0.75] },
    { p: 'in_r221_lamp', at: [-1.75, 0, -0.6], o: { h: 1.2 } },
    { p: 'in_counter', wall: ['left', -1.35], o: { w: 1.8, skin: 'one', has: 'both' } },
    { p: 'in_tree', at: [4.25, 0, 2.7], o: { h: 2.2, kind: 'round', tub: true, skin: 'terracotta' } },
    { nook: 'table', at: [2.55, 0, -1.8] },
    { p: 'in_pendant', at: [2.55, 0, -1.8], o: { kind: 'ball', drop: 1.6, skin: 'bulb', power: 1.2 } },
    { nook: 'bed', wall: ['right', 0.6] },
    { nook: 'fond', at: [-1.5, 0, -1.95], deg: 12 },
    { nook: 'small', wall: ['right', 1.75] },
    { p: 'in_doormat', at: [0.7, 0, -2.9] },
  ],
};
export default room;
