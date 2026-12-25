import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, cos, drum, lathe, p, pipe, sin, soft, v, type V3 } from '../../../../inside/shapes';
import { around, bedding, cloth, disc, eyes, flat, leaf, lit, matt, satin, shiny } from './_tower';

/** The bed: six red petals round it, that shut at night, with everybody in. */
export const tulip = piece({
  id: 'in_r223_4_bed',
  name: 'Bed in a tulip',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('How big', 1.15, 0.9, 1.5, 0.05),
    h: size('How tall its petals', 1.75, 0.8, 2.6, 0.05),
    skin: skin('tomato', 'Petals'),
    quilt: skin('sunflower', 'Quilt'),
  },
  build(o, m) {
    const { r, h } = o;
    m.solidRound(0, 0, r, 0.6);
    m.part(
      'leaf',
      (t) =>
        lathe(
          t,
          [p(0, 0), p(r * 0.5, 0), p(r * 0.95, 0.14), p(r * 1.02, 0.3), p(r * 0.94, 0.34), p(0, 0.34)],
          20,
        ),
      satin,
    );
    m.at({ at: [0, 0, r * 0.84] }, () =>
      bedding(m, 1.42, 1.76, 0.32, o.quilt, { kind: 'dots', c2: 'cream' }),
    );
    m.toy(
      {
        name: 'petals',
        sound: 'swish',
        dusk: true,
        says: [
          'Closing time. Mind your elbows.',
          'They open at seven. There’s no arguing with a tulip.',
          'Good night, good night, good night, good night, good night, good night.',
        ],
      },
      () => {
        for (let i = 0; i < 6; i++) {
          const a = 0.5236 + i * 1.0472;
          const [c, s] = [cos(a), sin(a)];
          // (The two in front lie lower, so that one can get in.)
          const front = s < -0.4;
          m.move(
            { k: 'open', axis: [-s, 0, c], at: [c * r * 0.94, 0.26, s * r * 0.94], by: front ? 0.5 : 0.62 },
            () => {
              const N = 6;
              const L = front ? h * 0.72 : h;
              const row = (k: number, out: number): V3[] => {
                // A petal: broad half way up, coming to a point, cupped across and curling out at its tip.
                const q = k / N;
                const wide =
                  (q < 0.45
                    ? 0.66 + 0.34 * sin((q / 0.45) * 1.5708)
                    : cos(((q - 0.45) / 0.55) * 1.45) * 0.98 + 0.02) *
                  r *
                  0.62;
                const far = r * 0.94 + (front ? 0.42 : 0.3) * L * sin(q * 1.4) + out;
                const y = 0.24 + L * (q - 0.16 * q * q);
                return [-1, -0.6, 0, 0.6, 1].map((e) => {
                  const cup = e * e * 0.2 * r;
                  return v(
                    c * (far - cup) - s * e * wide,
                    y + 0.02 * (1 - e * e),
                    s * (far - cup) + c * e * wide,
                  );
                });
              };
              m.part(
                i % 2 ? o.skin : `${o.skin}+`,
                (t) =>
                  cloth(
                    t,
                    Array.from({ length: N + 1 }, (_, k) => row(k, 0)),
                  ),
                satin,
              );
              m.part(
                `${o.skin}-`,
                (t) =>
                  pipe(
                    t,
                    Array.from({ length: N }, (_, k) => {
                      const q = row(k, 0.02)[2]!;
                      return v(q[0], q[1], q[2]);
                    }),
                    [0.03, 0.026, 0.022, 0.016, 0.012, 0.006],
                    4,
                  ),
                satin,
              );
            },
          );
        }
        // What is in the middle of a tulip, lit.
        for (let i = 0; i < 5; i++) {
          const x = (i - 2) * 0.24;
          m.part(
            'leaf+',
            (t) =>
              pipe(
                t,
                bend(
                  [x * 0.5, 0.5, r * 0.88],
                  [x * 0.7, 1.3, r * 0.92],
                  [x, 1.55 + 0.1 * (i % 2), r * 0.62],
                  5,
                ),
                0.018,
                4,
              ),
            matt,
          );
          m.part('sunflower', (t) => ball(t, x, 1.58 + 0.1 * (i % 2), r * 0.6, 0.065, 1.5, 8, 5), lit);
        }
        m.lamp([0, 1.5, -0.1], 'bulb', 1.4, 4.8);
      },
    );
  },
});

/** The bee, in a dressing gown. Not before coffee. */
export const bee = piece({
  id: 'in_r223_4_bee',
  name: 'Bee in a dressing gown',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.2, 0.6, 2, 0.05), gown: skin('lavender', 'Gown') },
  build: (o, m) =>
    m.at({ scale: o.s }, () => {
      m.solidRound(0, 0, 0.24, 1);
      m.toy(
        {
          name: 'bee',
          kind: 'once',
          secs: 2.8,
          sound: 'buzz',
          says: [
            '“Not before coffee, please.”',
            '“Is it Monday? Bzz. It’s always Monday.”',
            '“I live here. You’re the one who visits.”',
          ],
        },
        () => {
          m.move({ k: 'bob', way: [0, 0.05, 0], every: 1.1 }, () => {
            // Slippers.
            m.part(
              'icing',
              (t) => {
                for (const s of [-1, 1]) {
                  ball(t, s * 0.075, 0.04, -0.05, 0.065, 0.62, 8, 5);
                  ball(t, s * 0.075, 0.075, -0.11, 0.028, 1, 6, 4);
                }
              },
              matt,
            );
            for (const q of [0, 1])
              m.part(
                q ? 'ink' : 'sunflower',
                (t) => {
                  for (let i = q; i < 5; i += 2)
                    lathe(
                      t,
                      [
                        p(0.12 + 0.05 * sin(i * 0.6), 0.1 + i * 0.09),
                        p(0.12 + 0.05 * sin((i + 1) * 0.6), 0.1 + (i + 1) * 0.09),
                      ],
                      13,
                    );
                },
                matt,
              );
            // The gown, open down the front.
            m.part(
              o.gown,
              (t) => {
                const at = (i: number, k: number): V3 => {
                  const a = -1.05 + (i / 10) * 5.24;
                  const [q, y] = [
                    [0.24, 0.07],
                    [0.235, 0.25],
                    [0.215, 0.42],
                    [0.165, 0.56],
                  ][k]!;
                  return v(cos(a) * q!, y!, sin(a) * q!);
                };
                cloth(
                  t,
                  [0, 1, 2, 3].map((k) => Array.from({ length: 11 }, (_, i) => at(i, k))),
                );
                for (const s of [-1, 1])
                  pipe(
                    t,
                    s > 0
                      ? [v(0.17, 0.5, 0), v(0.25, 0.4, -0.08), v(0.17, 0.42, -0.21)]
                      : [v(-0.17, 0.5, 0), v(-0.26, 0.38, -0.02), v(-0.22, 0.27, -0.09)],
                    [0.055, 0.055, 0.06],
                    7,
                  );
              },
              matt,
            );
            m.part(
              'snow',
              (t) => {
                pipe(t, [v(0.12, 0.07, -0.205), v(0.115, 0.3, -0.21), v(0.1, 0.56, -0.13)], 0.024, 5);
                pipe(t, [v(-0.12, 0.07, -0.205), v(-0.115, 0.3, -0.21), v(-0.1, 0.56, -0.13)], 0.024, 5);
              },
              matt,
            );
            m.part(
              'tomato',
              (t) => {
                pipe(
                  t,
                  [v(0.21, 0.3, -0.08), v(0.12, 0.29, -0.215), v(-0.12, 0.29, -0.215), v(-0.21, 0.3, -0.08)],
                  0.018,
                  5,
                );
                for (const s of [-1, 1])
                  pipe(t, [v(0.05, 0.29, -0.23), v(0.05 + s * 0.035, 0.17, -0.235)], [0.014, 0.02], 5);
              },
              satin,
            );
            // His head; half an eye open.
            m.part('sunflower', (t) => ball(t, 0, 0.7, -0.01, 0.165, 0.95, 13, 8), matt);
            eyes(m, 0.062, 0.73, -0.155, 0.032, 'marigold');
            m.part(
              'ink',
              (t) => {
                pipe(t, bend([0.04, 0.645, -0.165], [0, 0.655, -0.175], [-0.04, 0.64, -0.165], 4), 0.008, 4);
                for (const s of [-1, 1]) {
                  pipe(
                    t,
                    bend([s * 0.05, 0.84, -0.03], [s * 0.09, 0.98, -0.06], [s * 0.16, 0.94, -0.12], 5),
                    0.011,
                    4,
                  );
                  ball(t, s * 0.165, 0.94, -0.125, 0.03, 1, 7, 4);
                }
              },
              satin,
            );
            // His cup.
            m.part(
              'snow',
              (t) => {
                lathe(
                  t,
                  [p(0, 0), p(0.04, 0), p(0.055, 0.1), p(0.045, 0.1), p(0, 0.08)].map(([a, b]) =>
                    p(a, b + 0.42),
                  ),
                  11,
                  0.15,
                  -0.27,
                );
              },
              shiny,
            );
            m.part('coffee', (t) => disc(t, 0.15, 0.505, -0.27, 0.045, 9), shiny);
            m.move({ k: 'flicker', at: [0.15, 0.54, -0.27], by: 0, rate: 0.6, rise: 0.25 }, () =>
              m.part('snow', (t) => ball(t, 0.15, 0.55, -0.27, 0.028, 1.3, 6, 4), { gloss: 0, casts: false }),
            );
          });
          for (const s of [-1, 1])
            m.move({ k: 'swing', axis: [0, 1, 0], at: [s * 0.05, 0.5, 0.17], by: 0.35, every: 0.16 }, () =>
              m.part(
                'ice',
                (t) => {
                  leaf(
                    t,
                    [v(s * 0.05, 0.48, 0.18), v(s * 0.24, 0.66, 0.24), v(s * 0.4, 0.72, 0.24)],
                    0.2,
                    [0, 1, 0],
                  );
                  leaf(
                    t,
                    [v(s * 0.05, 0.44, 0.18), v(s * 0.2, 0.44, 0.24), v(s * 0.33, 0.38, 0.24)],
                    0.15,
                    [0, 1, 0],
                  );
                },
                { clear: true, gloss: 1, casts: false },
              ),
            );
        },
      );
    }),
});

/** Breakfast, on a leaf: toast, an egg, and the honey, which is his. */
export const breakfast = piece({
  id: 'in_r223_4_leaf',
  name: 'Breakfast on a leaf',
  shelf: 'tables',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.solidRound(0, 0, 0.5, 0.6);
    m.part(
      'leaf-',
      (t) => {
        pipe(
          t,
          bend([0.1, 0, 0.1], [-0.15, 0.3, 0], [0, 0.52, 0], 6),
          [0.09, 0.07, 0.055, 0.05, 0.05, 0.05, 0.06],
          7,
        );
      },
      matt,
    );
    m.part(
      'leaf',
      (t) =>
        leaf(
          t,
          [v(-0.85, 0.6, 0.03), v(-0.45, 0.545, 0.0), v(0, 0.53, 0), v(0.45, 0.545, 0), v(0.92, 0.64, -0.05)],
          1.0,
          [0, 0, 1],
          -0.03,
          0.75,
        ),
      satin,
    );
    m.part(
      'lettuce',
      (t) => {
        pipe(t, [v(-0.82, 0.605, 0.03), v(0, 0.543, 0), v(0.88, 0.64, -0.05)], 0.014, 4);
      },
      matt,
    );
    m.at({ at: [0, 0.545, 0] }, () => {
      m.part(
        'snow',
        (t) => {
          lathe(
            t,
            [p(0, 0.004), p(0.1, 0.004), p(0.15, 0.025), p(0.14, 0.028), p(0, 0.012)],
            14,
            0.32,
            -0.12,
          );
        },
        shiny,
      );
      m.part(
        'toast',
        (t) => {
          for (let i = 0; i < 2; i++)
            soft(
              t,
              0.25 + i * 0.03,
              0.4 + i * 0.03,
              0.02 + i * 0.03,
              0.048 + i * 0.03,
              -0.2 + i * 0.02,
              -0.05 + i * 0.02,
              0.015,
            );
        },
        matt,
      );
      m.part(
        'lagoon',
        (t) =>
          lathe(
            t,
            [p(0, 0), p(0.05, 0), p(0.025, 0.04), p(0.05, 0.09), p(0.04, 0.09), p(0, 0.06)],
            10,
            -0.35,
            -0.12,
          ),
        shiny,
      );
      m.toy(
        {
          name: 'egg',
          kind: 'once',
          secs: 2,
          sound: 'pop',
          says: ['Good morning! Close the lid, please.', 'Soft-boiled. It has feelings.'],
        },
        () => {
          m.part('cream', (t) => ball(t, -0.35, 0.12, -0.12, 0.05, 1.25, 9, 6), satin);
          m.move({ k: 'open', way: [0, 0.09, 0] }, () => {
            m.part(
              'cream',
              (t) => {
                ball(t, -0.35, 0.165, -0.12, 0.034, 0.7, 8, 4);
              },
              satin,
            );
            m.part('sunflower', (t) => ball(t, -0.35, 0.125, -0.12, 0.036, 1, 8, 5), matt);
          });
        },
      );
      m.part(
        'marigold',
        (t) =>
          lathe(
            t,
            [p(0, 0), p(0.07, 0), p(0.095, 0.06), p(0.08, 0.14), p(0.06, 0.16), p(0, 0.16)],
            12,
            0.0,
            0.1,
          ),
        { gloss: 1, glow: 0.25 },
      );
      m.part(
        'birch',
        (t) => {
          pipe(t, [v(0, 0.15, 0.1), v(0.07, 0.34, 0.08)], 0.01, 4);
          ball(t, 0.075, 0.35, 0.08, 0.02, 1, 6, 4);
          drum(t, 0, 0.1, 0.155, 0.175, 0.07, 11, 0.006);
        },
        matt,
      );
    });
  },
});

/** Dewdrops for lamps, along a blade of grass. */
export const dew = piece({
  id: 'in_r223_4_lamp',
  name: 'Dewdrop lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { h: size('How tall', 2.1, 1, 3, 0.1), n: count('Drops', 4, 1, 7), skin: skin('bulb', 'Light') },
  build(o, m) {
    const way = bend([0, 0, 0], [0.05, o.h * 1.3, 0], [-0.75, o.h * 0.72, -0.25], 9);
    m.part(
      'leaf',
      (t) => {
        leaf(t, way, 0.24, [0, 0.15, 1], 0.4, 0.2);
        leaf(
          t,
          bend([0.03, 0, 0.03], [0.2, o.h * 0.6, 0.1], [0.5, o.h * 0.55, 0.1], 6),
          0.18,
          [0, 0.15, 1],
          0.4,
          0.2,
        );
      },
      satin,
    );
    m.part('choc', (t) => ball(t, 0, 0.02, 0, 0.16, 0.45, 9, 4), matt);
    m.toy(
      {
        name: 'dewdrops',
        sound: 'chime',
        dusk: true,
        says: [
          'Plink, plink, plink, plink. They don’t fall. They ring.',
          'Freshly collected at five this morning.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const q = way[Math.min(9, 4 + Math.round((i * 5) / Math.max(1, o.n - 1)))]!;
          const r = 0.085 + 0.02 * (i % 2);
          m.move({ k: 'bob', way: [0, -0.04, 0], every: 2 + i * 0.3, phase: i / 5 }, () =>
            m.part(
              o.skin,
              (t) =>
                lathe(
                  t,
                  [
                    p(0, q[1] - 0.26 - r),
                    p(r * 0.8, q[1] - 0.24 - r * 0.5),
                    p(r, q[1] - 0.24),
                    p(r * 0.5, q[1] - 0.24 + r),
                    p(0, q[1] - 0.04),
                  ],
                  10,
                  q[0],
                  q[2] - 0.05,
                ),
              { glow: 0.85, casts: false },
            ),
          );
        }
        m.lamp([-0.5, o.h * 0.75, -0.45], o.skin, 1.2, 4.6);
      },
    );
  },
});

/** Great leaves up the wall, for whatever they are the leaves of. */
export const blades = piece({
  id: 'in_r223_4_blades',
  name: 'Tulip leaves',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { h: size('How tall', 2.8, 1, 4, 0.1), skin: skin('leaf') },
  build(o, m) {
    m.solid(-0.4, 0.4, -0.35, 0, 1.5);
    const h = o.h;
    m.part(
      o.skin,
      (t) => {
        leaf(
          t,
          bend([0.12, 0, -0.18], [0.25, h * 0.7, -0.2], [0.62, h, -0.32], 8),
          0.62,
          [0.4, 0, -1],
          0.25,
          0.4,
        );
      },
      satin,
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        leaf(
          t,
          bend([-0.12, 0, -0.18], [-0.22, h * 0.6, -0.16], [-0.72, h * 0.78, -0.4], 8),
          0.56,
          [-0.4, 0, -1],
          0.25,
          0.4,
        );
      },
      satin,
    );
    m.part(
      'lettuce',
      (t) => {
        leaf(
          t,
          bend([0, 0, -0.24], [0.02, h * 0.5, -0.24], [0.1, h * 0.62, -0.5], 6),
          0.42,
          [1, 0, -0.2],
          0.25,
          0.4,
        );
      },
      satin,
    );
  },
});

/** A ladybird for sitting on. She turns round if you are too heavy. */
export const ladybird = piece({
  id: 'in_r223_4_ladybird',
  name: 'Ladybird pouffe',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.6, 1.6, 0.05), skin: skin('tomato') },
  build: (o, m) =>
    m.at({ scale: o.s }, () => {
      m.solidRound(0, 0, 0.36, 0.44);
      m.part(
        o.skin,
        (t) => lathe(t, [p(0.4, 0.09), p(0.41, 0.18), p(0.32, 0.36), p(0.15, 0.44), p(0, 0.45)], 18),
        satin,
      );
      m.part(
        'ink',
        (t) => {
          lathe(t, [p(0, 0.05), p(0.36, 0.06), p(0.41, 0.1)], 18);
          for (const [a, q] of [
            [0.5, 0.26],
            [2.6, 0.26],
            [3.9, 0.27],
            [5.6, 0.27],
            [1.57, 0.13],
          ] as const)
            ball(t, cos(a) * q, 0.45 - q * q * 1.25, sin(a) * q, 0.062, 0.42, 9, 4);
          pipe(t, [v(0, 0.36, -0.33), v(0, 0.46, 0), v(0, 0.36, 0.33)], 0.012, 4);
          ball(t, 0, 0.17, -0.4, 0.145, 0.95, 11, 7);
          for (const s of [-1, 1]) {
            pipe(
              t,
              bend([s * 0.05, 0.28, -0.45], [s * 0.09, 0.4, -0.5], [s * 0.13, 0.38, -0.56], 4),
              0.01,
              4,
            );
            ball(t, s * 0.135, 0.38, -0.565, 0.022, 1, 6, 4);
            for (const z of [-0.2, 0.02, 0.24])
              pipe(t, [v(s * 0.34, 0.08, z), v(s * 0.46, 0.0, z)], 0.025, 5);
          }
        },
        satin,
      );
      eyes(m, 0.055, 0.2, -0.53, 0.03);
      m.place([0, 0.44, 0.02], 'rest', 'sit');
    }),
});

/** Buttercups, underfoot. */
export const floor = piece({
  id: 'in_r223_4_floor',
  name: 'Petals on the floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 2.2, 1, 5, 0.1), skin: skin('blush') },
  build(o, m) {
    const r = o.r;
    for (const q of [0, 1])
      m.part(
        q ? o.skin : `${o.skin}+`,
        (t) =>
          around(
            6,
            (c, s) => {
              const at = (k: number, e: number): V3 =>
                v(c * r * k - s * e * r, 0.008 + q * 0.005, s * r * k + c * e * r);
              cloth(t, [
                [at(0.15, 0), at(0.15, 0)],
                [at(0.45, -0.2), at(0.45, 0.2)],
                [at(0.72, -0.25), at(0.72, 0.25)],
                [at(0.92, -0.15), at(0.92, 0.15)],
                [at(1, -0.02), at(1, 0.02)],
              ]);
            },
            q * 0.5236,
          ),
        flat,
      );
  },
});

/** Tulip in bloom: it opens at seven, shuts at dusk, and is fully booked. */
const room: RoomRecipe = {
  v: 1,
  id: 'R223-4',
  name: 'Tulip in bloom',
  w: 8.6,
  d: 8,
  h: 3.3,
  shape: 'round',
  floor: 'carpet',
  paper: 'plain',
  paint: {
    wall: 'butter',
    floor: 'mintice',
    floor2: 'mintice',
    trim: 'leaf',
    wood: 'larch',
    one: 'leaf',
    two: 'tomato',
    three: 'sunflower',
  },
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.1, h: 2.3, top: 'round', c: 'tomato' },
    { kind: 'window', wall: 5, along: 0, w: 1.15, h: 1.5, up: 1.05, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 7, along: 0, w: 1.15, h: 1.5, up: 1.05, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 9, along: 0, w: 1.15, h: 1.5, up: 1.05, top: 'arch', bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r223_4_floor', at: [-0.15, 0, 1.0], o: { r: 2.6 } },
    { p: 'in_r223_4_bed', at: [-0.15, 0, 1.35], o: { r: 1.1, h: 1.7 } },
    { p: 'in_r223_4_blades', wall: [8, 0], o: { h: 2.9 } },
    { p: 'in_r223_4_blades', wall: [6, 0], flip: true, o: { h: 2.7 } },
    { p: 'in_counter', wall: [10, 0.05], o: { w: 1.6, skin: 'two', has: 'both' } },
    { p: 'in_r223_4_bee', at: [1.75, 0, 0.1], deg: 18 },
    { p: 'in_r223_4_leaf', at: [-2.35, 0, 0.55], deg: 65 },
    { p: 'in_r223_4_ladybird', at: [-1.55, 0, -0.35], deg: -150 },
    { p: 'in_r223_4_ladybird', at: [-3.15, 0, -0.2], deg: 160, o: { skin: 'marigold', s: 0.85 } },
    { p: 'in_r223_4_lamp', at: [2.7, 0, 1.75], deg: -10, o: { h: 2 } },
    { p: 'in_r223_4_lamp', at: [-3.1, 0, 1.4], deg: 130, o: { h: 1.6 } },
    { nook: 'table', at: [2.15, 0, -1.45] },
    { nook: 'bed', at: [-2.85, 0, -1.85], deg: -60 },
    { nook: 'fond', at: [-0.35, 0, -1.35], deg: 12 },
    { p: 'in_doormat', at: [0, 0, -3.4] },
  ],
};
export default room;
