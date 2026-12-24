import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import { appears, bow, during, flat, folk, lit, matt, satin, shiny, smile, TAU } from './_towers';

/** The comb-topped tower: a salon for wigs, poodles and one lion. The sheep is sweeping up himself. */

/** The comb: it holds up the ceiling, and there's hair in it. */
export const comb = piece({
  id: 'in_c213_3_comb',
  name: 'Comb, with hair in it',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: {
    w: size('Width', 6, 3, 9, 0.1),
    h: size('Height', 3.4, 2.4, 4.4, 0.05),
    skin: skin('teal'),
    hair: skin('ginger'),
  },
  build(o, m) {
    const [x, h] = [o.w / 2, o.h];
    const n = Math.round(o.w / 0.44);
    m.part(
      o.skin,
      (t) => {
        soft(t, -x, x, h - 0.5, h, -0.62, -0.28, 0.1);
        for (const s of [-1, 1]) soft(t, s * x - 0.17, s * x + 0.17, 0.02, h - 0.2, -0.62, -0.28, 0.08);
        for (let i = 1; i < n; i++)
          pipe(
            t,
            [
              v(-x + (i * o.w) / n, h - 0.42, -0.45),
              v(-x + (i * o.w) / n, 0.4, -0.45),
              v(-x + (i * o.w) / n, 0.02, -0.45),
            ],
            [0.085, 0.08, 0.05],
            8,
          );
      },
      shiny,
    );
    m.part(
      `${o.skin}+`,
      (t) => {
        for (let i = 0; i < 9; i++) ball(t, -x + 0.5 + i * ((o.w - 1) / 8), h - 0.24, -0.62, 0.06, 1, 7, 4);
      },
      shiny,
    );
    m.toy(
      {
        name: 'the comb',
        kind: 'once',
        secs: 3.5,
        sound: 'swish',
        says: [
          'There’s a knot. There’s a sandwich in the knot.',
          'Nearly there. Sing something.',
          'That’s not a parting. That’s a goodbye.',
          'It’s been through every head in this town.',
        ],
      },
      () => {
        // Locks, in and out of its teeth, and away over the floor.
        for (let k = 0; k < 6; k++)
          m.move({ k: 'bob', way: [0.12, 0.05, 0], every: 1.2, phase: k / 6 }, () =>
            m.part(
              k % 2 ? o.hair : `${o.hair}+`,
              (t) => {
                const way: V3[] = [];
                const y = 2.45 - k * 0.32;
                for (let i = 0; i <= n * 2; i++) {
                  const a = x - 0.1 - (i / (n * 2)) * (o.w - 0.2);
                  way.push(
                    v(
                      a,
                      y + sin(i * 0.5 + k) * 0.07 - (i / (n * 2)) * 0.45,
                      -0.45 + (i % 2 ? 0 : i % 4 ? 0.17 : -0.17),
                    ),
                  );
                }
                pipe(t, way, 0.075, 6);
              },
              { gloss: 0.5 },
            ),
          );
      },
    );
    m.solid(-x - 0.17, x + 0.17, -0.65, -0.25, h);
  },
});

/** Hair for a carpet: it comes from under the comb, and nobody has found the end. */
export const locks = piece({
  id: 'in_c213_3_locks',
  name: 'Locks on the floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 5, 2, 9, 0.1), l: size('Length', 4.6, 2, 7, 0.1), skin: skin('ginger') },
  build(o, m) {
    const n = 11;
    for (let k = 0; k < n; k++)
      m.part(
        [o.skin, `${o.skin}+`, `${o.skin}-`][k % 3]!,
        (t) => {
          const [w, y] = [o.w / n / 1.25, 0.008 + (k % 3) * 0.004];
          const x0 = o.w / 2 - (k + 0.5) * (o.w / n);
          const long = o.l * (0.8 + ((k * 5) % 4) * 0.066);
          const at = (i: number, e: number): V3 => {
            const u = i / 14;
            return v(
              x0 * (1 + u * 0.18) + sin(u * 7 + k * 0.4) * 0.17 * u + e * w * (u > 0.8 ? (1 - u) * 5 : 1),
              y,
              o.l / 2 - u * long,
            );
          };
          for (let i = 0; i < 14; i++)
            facing(t, [at(i, -1), at(i, 1), at(i + 1, 1), at(i + 1, -1)], [0, 1, 0]);
        },
        { ...matt, casts: false, crease: 0 },
      );
  },
});

/** Puffs of poodle. */
const puff = (m: RoomMaker, c: string, list: readonly (readonly [number, number, number, number])[]): void =>
  m.part(
    c,
    (t) => {
      for (const [x, y, z, r] of list) {
        ball(t, x, y, z, r, 1, 11, 7);
        for (let i = 0; i < 7; i++) {
          const a = i * 2.4;
          ball(
            t,
            x + cos(a) * r * 0.62,
            y + sin(i * 1.9) * r * 0.55,
            z + sin(a) * r * 0.62,
            r * 0.52,
            1,
            7,
            4,
          );
        }
      }
    },
    matt,
  );

/** The dryer is a rocket. Three, two, one: volume. */
export const rocket = piece({
  id: 'in_c213_3_rocket',
  name: 'Dryer like a rocket',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato'), dog: skin('flamingo', 'The poodle') },
  build(o, m) {
    chair(m, 'navy');
    // Its gantry.
    m.part(
      'steel',
      (t) => {
        for (const s of [-1, 1]) pipe(t, [v(s * 0.16, 0, 0.72), v(s * 0.16, 3.0, 0.72)], 0.035, 6);
        for (let i = 0; i < 9; i++)
          pipe(t, [v(-0.16, 0.15 + i * 0.33, 0.72), v(0.16, 0.3 + i * 0.33, 0.72)], 0.018, 4);
        soft(t, -0.45, 0.45, 0, 0.07, 0.5, 0.95, 0.02);
      },
      satin,
    );
    m.toy(
      {
        name: 'the dryer',
        kind: 'once',
        secs: 4.6,
        sound: 'whirr',
        says: [
          'Three. Two. One. Volume.',
          'Houston, we have a perm.',
          'Is it hot enough, madam? Blink once for yes. Your eyebrows have gone.',
          'She only came in for a trim. She’s going to be in orbit.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.55, 0], every: 4.6 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 2.6, 0], by: 0.03, every: 0.12 }, () => {
            m.part(
              'snow',
              (t) => lathe(t, [p(0.4, 1.68), p(0.45, 1.75), p(0.43, 2.15), p(0.36, 2.55), p(0, 2.56)], 20),
              shiny,
            );
            m.part(
              o.skin,
              (t) => {
                lathe(t, [p(0.37, 2.5), p(0.28, 2.75), p(0.14, 3.0), p(0, 3.1)], 20);
                lathe(t, [p(0.462, 1.7), p(0.462, 1.84)], 20);
                for (let i = 0; i < 4; i++) {
                  const a = (i / 4) * TAU + 0.6;
                  const [c, s] = [cos(a), sin(a)];
                  const q = [
                    v(c * 0.4, 2.1, s * 0.4),
                    v(c * 0.72, 1.78, s * 0.72),
                    v(c * 0.72, 1.55, s * 0.72),
                    v(c * 0.43, 1.74, s * 0.43),
                  ];
                  facing(t, q, [-s, 0, c]);
                  facing(t, q, [s, 0, -c]);
                }
              },
              shiny,
            );
            m.part(
              'gold',
              (t) =>
                pipe(
                  t,
                  Array.from({ length: 15 }, (_, i) =>
                    v(cos((i / 14) * TAU) * 0.15, 2.18 + sin((i / 14) * TAU) * 0.15, -0.43),
                  ),
                  0.03,
                  5,
                ),
              shiny,
            );
            m.part('pool', (t) => ball(t, 0, 2.18, -0.37, 0.14, 1, 12, 7), shiny);
            m.part(
              'neonyellow',
              (t) => {
                hoop(t, 0, 1.68, 0, 0.36, 0.035, 20, 5);
              },
              { glow: 1, casts: false },
            );
            for (let i = 0; i < 5; i++) {
              const a = (i / 5) * TAU;
              m.move({ k: 'flicker', at: [cos(a) * 0.3, 1.66, sin(a) * 0.3], by: 0.3, rate: 3 }, () =>
                m.part(
                  i % 2 ? 'flame' : 'neonyellow',
                  (t) => lathe(t, [p(0.09, 1.68), p(0.06, 1.5), p(0, 1.3)], 7, cos(a) * 0.3, sin(a) * 0.3),
                  { glow: 1, casts: false },
                ),
              );
            }
          }),
        );
        m.lamp([0, 1.5, -0.55], 'flame', 1.3, 4);
        // The poodle. First a poodle; then rather more poodle.
        m.at({ at: [0, 0.52, -0.02] }, () => {
          m.part(
            o.dog,
            (t) => {
              lathe(t, [p(0, 0), p(0.19, 0), p(0.21, 0.2), p(0.14, 0.44), p(0, 0.5)], 12);
              for (const s of [-1, 1]) {
                pipe(
                  t,
                  [v(s * 0.1, 0.05, -0.14), v(s * 0.12, 0.03, -0.42), v(s * 0.12, -0.26, -0.46)],
                  0.058,
                  7,
                );
                pipe(t, [v(s * 0.16, 0.36, -0.03), v(s * 0.3, 0.2, -0.2)], 0.05, 6);
              }
            },
            matt,
          );
          puff(m, `${o.dog}+`, [
            [0.12, -0.32, -0.48, 0.1],
            [-0.12, -0.32, -0.48, 0.1],
            [0, 0.4, -0.04, 0.2],
          ]);
          m.part(
            o.dog,
            (t) => {
              ball(t, 0, 0.7, -0.06, 0.18, 0.95, 12, 7);
              pipe(t, [v(0, 0.66, -0.16), v(0, 0.63, -0.37)], [0.095, 0.07], 8);
            },
            matt,
          );
          m.part(
            'ink',
            (t) => {
              ball(t, 0, 0.655, -0.43, 0.036, 0.8, 7, 4);
              for (const s of [-1, 1])
                pipe(
                  t,
                  bend(
                    [s * 0.09 - 0.035, 0.735, -0.21],
                    [s * 0.09, 0.765, -0.235],
                    [s * 0.09 + 0.035, 0.735, -0.21],
                    3,
                  ),
                  0.009,
                  4,
                );
              smile(t, 0, 0.575, -0.385, 0.09, 0.008);
            },
            shiny,
          );
          m.at({ at: [0, 0.48, -0.2] }, () => bow(m, 'tomato', 0.26, 0));
          m.move({ k: 'open', way: [0, 0.03, 0] }, () =>
            puff(m, `${o.dog}+`, [
              [0, 0.92, -0.02, 0.17],
              [0.2, 0.66, -0.02, 0.1],
              [-0.2, 0.66, -0.02, 0.1],
            ]),
          );
          during(m, 1.2, 60, () =>
            puff(m, `${o.dog}+`, [
              [0, 1.0, 0.02, 0.3],
              [0.29, 0.72, 0, 0.2],
              [-0.29, 0.72, 0, 0.2],
            ]),
          );
        });
      },
    );
    m.solidRound(0, 0, 0.5, 1.6);
    m.solid(-0.45, 0.45, 0.52, 0.95, 3);
    m.place([0.95, 0, -0.35], 'work', 'work', 110);
  },
});
/** A salon chair: up and down, and round. */
function chair(m: RoomMaker, c: string): void {
  m.part(
    'chrome',
    (t) => {
      drum(t, 0, 0, 0, 0.06, 0.36, 20, 0.02);
      pipe(t, [v(0, 0.05, 0), v(0, 0.4, 0)], 0.07, 8);
      pipe(t, [v(-0.2, 0.2, -0.5), v(-0.2, 0.36, -0.28)], 0.02, 4);
      pipe(t, [v(0.2, 0.2, -0.5), v(0.2, 0.36, -0.28)], 0.02, 4);
      pipe(t, [v(-0.24, 0.2, -0.5), v(0.24, 0.2, -0.5)], 0.03, 5);
    },
    shiny,
  );
  m.part(
    c,
    (t) => {
      soft(t, -0.34, 0.34, 0.38, 0.52, -0.32, 0.34, 0.06);
      soft(t, -0.32, 0.32, 0.46, 1.12, 0.26, 0.4, 0.06);
      for (const s of [-1, 1]) soft(t, s * 0.36 - 0.06, s * 0.36 + 0.06, 0.64, 0.74, -0.26, 0.32, 0.03);
    },
    { gloss: 0.7 },
  );
}

/** The lion is in curlers. Nobody has laughed yet. */
export const lion = piece({
  id: 'in_c213_3_lion',
  name: 'Lion in curlers',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('honey'), mane: skin('sienna', 'The mane') },
  build(o, m) {
    chair(m, 'teal');
    m.toy(
      {
        name: 'the lion',
        kind: 'once',
        secs: 2.8,
        sound: 'roar',
        says: [
          'ROAR. I mean: just the ends, please.',
          'Nobody laugh. He’s got a wedding on Saturday.',
          'It’s called a blow-wave. Mostly blow.',
          'He bit the last one. It was a very bad fringe.',
        ],
      },
      () => {
        m.at({ at: [0, 0.46, -0.02], scale: 1.18 }, () => {
          // The cape, tucked in.
          m.part(
            'snow',
            (t) => {
              lathe(t, [p(0.44, 0.02), p(0.36, 0.22), p(0.2, 0.46), p(0.1, 0.5)], 18);
            },
            matt,
          );
          m.part(
            'coral',
            (t) => {
              for (let i = 0; i < 11; i++) {
                const a = (i / 11) * TAU;
                ball(
                  t,
                  cos(a) * (0.33 - (i % 2) * 0.07),
                  0.24 + (i % 2) * 0.11,
                  sin(a) * (0.33 - (i % 2) * 0.07),
                  0.034,
                  1,
                  6,
                  3,
                );
              }
            },
            flat,
          );
          m.part(
            o.skin,
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.13, -0.04, -0.45, 0.09, 0.8, 9, 5);
            },
            { gloss: 0.12 },
          );
          m.at({ at: [0, 0.74, -0.05] }, () => {
            m.move({ k: 'swing', axis: [1, 0, 0], at: [0, -0.1, 0.1], by: 0.14, every: 0.9 }, () => {
              m.part(
                o.mane,
                (t) => {
                  ball(t, 0, 0, 0.1, 0.31, 1, 15, 9);
                },
                matt,
              );
              // Curlers, all the way round.
              for (const k of [0, 1])
                m.part(
                  k ? 'neonpink' : 'pool',
                  (t) => {
                    for (let i = k; i < 11; i += 2) {
                      const a = (i / 11) * TAU + 0.3;
                      const [c, s] = [cos(a), sin(a)];
                      pipe(
                        t,
                        [
                          v(c * 0.33 + s * 0.09, s * 0.33 - c * 0.09, 0.0),
                          v(c * 0.33 - s * 0.09, s * 0.33 + c * 0.09, 0.0),
                        ],
                        0.066,
                        9,
                      );
                    }
                  },
                  { gloss: 0.6 },
                );
              m.part(
                o.mane,
                (t) => {
                  for (let i = 0; i < 11; i++) {
                    const a = (i / 11) * TAU + 0.3;
                    const [c, s] = [cos(a), sin(a)];
                    pipe(
                      t,
                      [
                        v(c * 0.33 + s * 0.045, s * 0.33 - c * 0.045, 0.0),
                        v(c * 0.33 - s * 0.045, s * 0.33 + c * 0.045, 0.0),
                      ],
                      0.073,
                      9,
                    );
                  }
                },
                matt,
              );
              m.part(
                o.skin,
                (t) => {
                  ball(t, 0, 0, -0.04, 0.23, 0.95, 15, 9);
                  for (const s of [-1, 1]) ball(t, s * 0.17, 0.2, 0.0, 0.065, 1, 8, 5);
                },
                { gloss: 0.12 },
              );
              m.part(
                'cream2',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.06, -0.08, -0.22, 0.085, 0.85, 9, 5);
                  ball(t, 0, -0.15, -0.19, 0.06, 0.8, 8, 4);
                },
                { gloss: 0.12 },
              );
              m.part(
                'ink',
                (t) => {
                  board(t, [p(-0.045, -0.015), p(0.045, -0.015), p(0, -0.065)], -0.315, 0.05, 0.01);
                  for (const s of [-1, 1]) ball(t, s * 0.09, 0.065, -0.235, 0.028, 1.2, 7, 4);
                },
                shiny,
              );
              m.part(
                'umber',
                (t) => {
                  for (const s of [-1, 1])
                    pipe(t, [v(s * 0.045, 0.135, -0.24), v(s * 0.14, 0.115, -0.215)], 0.014, 4);
                },
                matt,
              );
            });
          });
        });
        for (let i = 0; i < 5; i++) {
          const a = -0.9 + i * 0.45;
          appears(m, [0, 1.35, -0.4], () =>
            m.part(
              'neonyellow',
              (t) =>
                pipe(
                  t,
                  [v(sin(a) * 0.62, 1.4 + cos(a) * 0.58, -0.2), v(sin(a) * 0.86, 1.4 + cos(a) * 0.82, -0.2)],
                  0.028,
                  5,
                ),
              lit,
            ),
          );
        }
      },
    );
    m.solidRound(0, 0, 0.5, 1.6);
    m.place([-0.9, 0, 0.25], 'work', 'work', -80);
  },
});

/** Sweeping up the hair is the sheep. It was his. */
export const sheep = piece({
  id: 'in_c213_3_sheep',
  name: 'Sheep, with a broom',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.35, 0.8, 1.8, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'the sheep',
        kind: 'once',
        secs: 3.2,
        sound: 'scratch',
        says: [
          'I only sat down for a minute.',
          'That’s me, that is. That’s all me.',
          'It’s a bit draughty round the everything.',
          'Baaaa-ld. Go on. Get it over with.',
        ],
      },
      () => {
        m.at({ scale: o.s }, () => {
          folk(m, {
            c: 'slate',
            ear: 'none',
            muzzle: 'mist',
            nose: 'ink',
            arms: 'none',
            feet: 'ink',
            head: () => {
              m.part(
                'snow',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.08, 0.05, -0.158, 0.05, 1.15, 9, 5);
                },
                shiny,
              );
              m.part(
                'slate',
                (t) => {
                  for (const s of [-1, 1])
                    pipe(
                      t,
                      [v(s * 0.17, 0.05, 0), v(s * 0.3, 0.0, -0.02), v(s * 0.36, -0.07, -0.03)],
                      [0.045, 0.05, 0.015],
                      7,
                    );
                },
                matt,
              );
              m.part(
                'snow',
                (t) => {
                  for (const [a, b, c, r] of [
                    [0, 0.2, -0.06, 0.1],
                    [-0.1, 0.17, 0.0, 0.085],
                    [0.1, 0.17, 0.0, 0.085],
                    [0, 0.24, 0.05, 0.1],
                    [-0.05, 0.13, 0.13, 0.1],
                    [0.06, 0.12, 0.13, 0.1],
                  ] as const)
                    ball(t, a, b, c, r, 0.9, 8, 5);
                },
                matt,
              );
            },
            body: () => {
              // Shorn pink, but for two buttons of wool they forgot; and a towel, for decency.
              m.part(
                'shell',
                (t) =>
                  lathe(t, [p(0.157, 0.06), p(0.218, 0.15), p(0.203, 0.33), p(0.139, 0.5), p(0, 0.558)], 14),
                { gloss: 0.12 },
              );
              m.part(
                'pool',
                (t) => {
                  lathe(t, [p(0.225, 0.08), p(0.222, 0.27)], 14);
                },
                matt,
              );
              m.part(
                'snow',
                (t) => {
                  lathe(t, [p(0.226, 0.13), p(0.226, 0.16)], 14);
                  ball(t, 0.15, 0.4, 0.09, 0.045, 1, 7, 4);
                  ball(t, 0, 0.17, 0.23, 0.085, 1, 8, 5);
                },
                matt,
              );
            },
          });
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.75, 0], by: 0.24, every: 0.8 }, () => {
            m.part(
              'shell',
              (t) => {
                for (const s of [-1, 1])
                  pipe(
                    t,
                    bend([s * 0.14, 0.44, 0], [s * 0.26, 0.42, -0.2], [0.02, s > 0 ? 0.62 : 0.4, -0.32], 4),
                    [0.05, 0.046, 0.044, 0.05],
                    7,
                  );
              },
              matt,
            );
            m.part('larch', (t) => pipe(t, [v(0.02, 0.86, -0.3), v(0.02, 0.2, -0.38)], 0.022, 6), satin);
            m.part(
              'sunflower',
              (t) => {
                for (let i = 0; i < 7; i++)
                  pipe(
                    t,
                    [v(-0.08 + i * 0.033, 0.2, -0.38), v(-0.16 + i * 0.06, 0.015, -0.42)],
                    [0.024, 0.02],
                    5,
                  );
              },
              matt,
            );
          });
        });
        // The pile.
        m.at({ at: [0.15, 0, -0.98] }, () =>
          m.move({ k: 'bob', way: [0, 0.08, 0], every: 0.8 }, () =>
            m.part(
              'snow',
              (t) => {
                for (const [a, b, c, r] of [
                  [0, 0.16, 0, 0.27],
                  [0.3, 0.11, 0.06, 0.2],
                  [-0.3, 0.12, 0.05, 0.21],
                  [0.1, 0.38, 0.05, 0.19],
                  [-0.14, 0.32, -0.02, 0.18],
                  [0.18, 0.12, -0.22, 0.17],
                  [-0.1, 0.1, -0.24, 0.16],
                  [0.5, 0.06, 0.0, 0.1],
                ] as const)
                  ball(t, a, b, c, r, 0.9, 10, 6);
              },
              matt,
            ),
          ),
        );
      },
    );
  },
});

/** Wigs, turning, so you can see the back. */
export const wigs = piece({
  id: 'in_c213_3_wigs',
  name: 'Wigs on turning stands',
  shelf: 'shop',
  zero: 'back',
  solid: 'own',
  params: { n: count('Wigs', 4, 2, 6), skin: skin('snow'), from: count('First', 0, 0, 5) },
  build(o, m) {
    const w = o.n * 0.66;
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, w / 2, 0.72, 0.8, -0.56, 0, 0.03);
        soft(t, -w / 2 + 0.06, w / 2 - 0.06, 0, 0.74, -0.5, -0.02, 0.03);
      },
      satin,
    );
    m.part(
      'teal',
      (t) => {
        for (let i = 0; i < o.n; i++)
          soft(
            t,
            -w / 2 + 0.12 + i * ((w - 0.12) / o.n),
            -w / 2 + (i + 1) * ((w - 0.12) / o.n),
            0.12,
            0.62,
            -0.525,
            -0.49,
            0.02,
          );
      },
      satin,
    );
    for (let i = 0; i < o.n; i++) {
      const x = w / 2 - (i + 0.5) * 0.66;
      m.toy(
        {
          name: 'a wig',
          kind: 'once',
          secs: 3,
          sound: 'pop',
          note: i * 3,
          says: [
            'That one’s for a judge. That one’s for a clown. Don’t mix them up.',
            'It suits you. Turn round. It suits you more like that.',
            'Do not feed the green one.',
            'Genuine horse. He’s asked for it back.',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.75 }, () =>
            m.at({ at: [x, 0.8, -0.28], scale: 1.15 }, () =>
              m.move(
                { k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: i % 2 ? 0.07 : -0.09 },
                () => {
                  m.part(
                    'biscuit',
                    (t) => {
                      lathe(
                        t,
                        [
                          p(0.11, 0),
                          p(0.06, 0.06),
                          p(0.055, 0.14),
                          p(0.13, 0.2),
                          p(0.145, 0.34),
                          p(0.11, 0.45),
                          p(0, 0.48),
                        ],
                        13,
                      );
                      pipe(t, [v(0, 0.29, -0.13), v(0, 0.27, -0.18)], 0.02, 5);
                    },
                    { gloss: 0.5 },
                  );
                  wig(m, (i + o.from) % 6);
                },
                false,
              ),
            ),
          ),
      );
    }
    m.solid(-w / 2, w / 2, -0.56, 0, 0.8);
  },
});
function wig(m: RoomMaker, k: number): void {
  if (k === 0)
    m.part(
      'sunflower',
      (t) => {
        for (let i = 0; i < 9; i++)
          ball(
            t,
            cos(i * 0.7 + 0.2) * 0.12,
            0.44 + (i % 3) * 0.05,
            sin(i * 0.7 + 0.2) * 0.12 + 0.02,
            0.1,
            1,
            8,
            5,
          );
        for (const s of [-1, 1])
          pipe(
            t,
            bend([s * 0.13, 0.42, 0.02], [s * 0.24, 0.24, 0], [s * 0.17, 0.06, -0.04], 5),
            [0.08, 0.075, 0.07, 0.06, 0.03],
            7,
          );
      },
      { gloss: 0.4 },
    );
  else if (k === 1) {
    m.part(
      'plum',
      (t) =>
        lathe(t, [p(0.16, 0.36), p(0.2, 0.46), p(0.19, 0.6), p(0.16, 0.74), p(0.1, 0.88), p(0, 0.93)], 14),
      { gloss: 0.4 },
    );
    m.part(
      'plum+',
      (t) => {
        for (let i = 0; i < 4; i++) hoop(t, 0, 0.47 + i * 0.12, 0, 0.2 - i * 0.018, 0.03, 14, 5);
      },
      { gloss: 0.4 },
    );
    m.part('snow', (t) => ball(t, 0.1, 0.84, -0.1, 0.04, 1, 7, 4), shiny);
  } else if (k === 2)
    m.part(
      'neongreen',
      (t) => {
        for (let i = 0; i < 8; i++) {
          const a = -0.5 + i * 0.36;
          pipe(
            t,
            [
              v(0, 0.36 + cos(a - 0.8) * 0.1, -0.14 + i * 0.042),
              v(0, 0.46 + sin((i / 7) * 3) * 0.3 + 0.12, -0.24 + i * 0.075),
            ],
            [0.05, 0.006],
            6,
          );
        }
      },
      { gloss: 0.5 },
    );
  else if (k === 3)
    m.part(
      'snow',
      (t) => {
        ball(t, 0, 0.42, 0.02, 0.17, 0.75, 12, 6);
        for (const s of [-1, 1])
          for (let i = 0; i < 4; i++)
            pipe(t, [v(s * 0.17, 0.4 - i * 0.09, -0.07), v(s * 0.17, 0.4 - i * 0.09, 0.09)], 0.05, 8);
      },
      matt,
    );
  else if (k === 4)
    m.part(
      'tomato',
      (t) => {
        for (let i = 0; i < 16; i++) {
          const a = i * 2.4;
          const y = 0.36 + (i / 16) * 0.24;
          const r = 0.19 - (i / 16) * 0.08;
          if (sin(a) < -0.6 && y < 0.44) continue;
          ball(t, cos(a) * r, y, sin(a) * r + 0.02, 0.085, 1, 8, 5);
        }
      },
      matt,
    );
  else {
    m.part(
      'choc',
      (t) => {
        lathe(t, [p(0.165, 0.3), p(0.175, 0.4), p(0.13, 0.5), p(0, 0.54)], 14, 0, 0.02);
        for (const s of [-1, 1]) {
          pipe(
            t,
            [v(s * 0.16, 0.36, 0.02), v(s * 0.24, 0.24, 0.0), v(s * 0.25, 0.04, 0.0)],
            [0.05, 0.055, 0.03],
            7,
          );
        }
      },
      { gloss: 0.4 },
    );
    m.part(
      'coral',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.25, 0.1, 0, 0.055, 0.6, 7, 4);
      },
      shiny,
    );
  }
}

/** A mirror with its bulbs on, a shelf, and things in bottles. */
export const mirror = piece({
  id: 'in_c213_3_mirror',
  name: 'Mirror with bulbs',
  shelf: 'lights',
  zero: 'back',
  solid: 'own',
  params: {
    w: size('Width', 1.3, 0.8, 2, 0.05),
    skin: skin('coral'),
    kind: pick('Shape', ['arch', 'round'], 'arch'),
  },
  build(o, m) {
    const x = o.w / 2;
    const y = 1.5;
    m.part(
      o.skin,
      (t) => {
        soft(t, -x - 0.08, x + 0.08, 0.74, 0.84, -0.42, 0, 0.03);
        for (const s of [-1, 1])
          soft(t, s * (x - 0.12) - 0.09, s * (x - 0.12) + 0.09, 0, 0.76, -0.36, -0.04, 0.02);
      },
      satin,
    );
    const line = Array.from({ length: 19 }, (_, i) => {
      const a = (i / 18) * 3.1416;
      return p(cos(a) * x, y + 0.12 + sin(a) * x);
    });
    const ring = [p(-x, 0.92), p(x, 0.92), ...line];
    m.part(
      o.skin,
      (t) =>
        board(
          t,
          ring.map(([a, b]) => p(a * 1.12, (b - 1.5) * 1.1 + 1.5)),
          -0.05,
          0.05,
          0.01,
        ),
      shiny,
    );
    m.part(
      'ice',
      (t) =>
        facing(
          t,
          ring.map(([a, b]) => v(a, b, -0.055)),
          [0, 0, -1],
        ),
      { gloss: 1 },
    );
    m.part(
      'snow',
      (t) => {
        for (const [a, w] of [
          [-0.12, 0.05],
          [0.04, 0.02],
        ] as const)
          facing(
            t,
            [
              v(a, 1.05, -0.058),
              v(a + w, 1.05, -0.058),
              v(a + w + 0.3, 1.8, -0.058),
              v(a + 0.3, 1.8, -0.058),
            ],
            [0, 0, -1],
          );
      },
      flat,
    );
    m.toy(
      {
        name: 'the mirror',
        dusk: true,
        sound: 'click',
        says: [
          'Who’s that? Oh. It’s me. I look marvellous.',
          'And the back? Lovely. And the back of the back?',
          'Your nose has always been there, sir.',
        ],
      },
      () => {
        m.part(
          'bulb',
          (t) => {
            line.forEach(([a, b], i) => {
              if (i % 2 === 0) ball(t, a * 1.1, (b - 1.5) * 1.09 + 1.5, -0.08, 0.055, 1, 8, 5);
            });
            for (const s of [-1, 1]) ball(t, s * x * 1.1, 1.2, -0.08, 0.055, 1, 8, 5);
          },
          { glow: 1, casts: false },
        );
        m.lamp([0, 1.75, -0.75], 'amber', 1.25, 4.2);
      },
    );
    for (const [i, c] of ['flamingo', 'lagoon', 'sunflower'].entries())
      m.part(
        c,
        (t) => {
          const a = x * 0.7 - i * 0.17;
          drum(t, a, -0.2, 0.84, 1.0 + (i % 2) * 0.06, 0.055, 10, 0.012);
          pipe(t, [v(a, 1.0, -0.2), v(a, 1.13, -0.2), v(a - 0.06, 1.13, -0.2)], 0.014, 4);
        },
        shiny,
      );
    m.solid(-x, x, -0.42, 0, 1.9);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C213-3',
  name: 'Comb-topped tower',
  w: 11.2,
  d: 8.6,
  h: 3.8,
  dim: 0.35,
  floor: 'check',
  paper: 'stripes',
  paint: {
    wall: 'blush',
    wall2: 'shell',
    floor: 'snow',
    floor2: 'mintice',
    trim: 'teal',
    wood: 'larch',
    metal: 'chrome',
    one: 'teal',
    two: 'coral',
    three: 'sunflower',
  },
  says: [
    'Going anywhere nice? Going anywhere with that hair?',
    'Short back and sides. And front. And everything.',
    'Who’s next? Not you, sir, you’re a wig.',
    'Mind the rocket.',
    'We do perms, sets and lions.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.5, glass: true, c: 'teal' },
    { kind: 'window', wall: 'front', along: 3.2, w: 2.4, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'front', along: -3.2, w: 2.4, h: 1.9, up: 0.6, bars: 'middle' },
    {
      kind: 'window',
      wall: 'left',
      along: -2.3,
      w: 1.8,
      h: 1.5,
      up: 1.4,
      top: 'arch',
      bars: 'middle',
      c: 'teal',
    },
  ],
  pieces: [
    { p: 'in_c213_3_comb', wall: ['back', 0.1], o: { w: 5.4, h: 3.5, skin: 'teal', hair: 'ginger' } },
    { p: 'in_c213_3_locks', at: [-0.1, 0, 1.25], o: { w: 4.9, l: 4.9, skin: 'ginger' } },
    { p: 'in_c213_3_mirror', wall: ['back', -4.15], o: { w: 1.4, skin: 'coral' } },
    { p: 'in_c213_3_mirror', wall: ['back', 4.25], o: { w: 1.4, skin: 'coral' } },
    { p: 'in_c213_3_lion', at: [4.05, 0, 1.8], deg: 18 },
    { p: 'in_c213_3_rocket', at: [-3.7, 0, 1.3], deg: -14, o: { skin: 'tomato', dog: 'flamingo' } },
    { p: 'in_c213_3_wigs', wall: ['left', 0.4], o: { n: 5 } },
    { p: 'in_c213_3_sheep', at: [2.4, 0, -1.2], deg: -24, o: { s: 1.35 } },
    { p: 'in_sofa', at: [-3.9, 0, -2.6], deg: 150, o: { w: 2, skin: 'teal', pillow: 'coral' } },
    { p: 'in_tower_lamp', at: [2.3, 0, -3.3], o: { drop: 0.4, skin: 'coral', power: 2 } },
    { p: 'in_doormat', at: [0, 0, -3.9], o: { w: 1.4, skin: 'teal' } },
  ],
};
export default room;
