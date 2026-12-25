import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  dome,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  v,
  type V3,
} from '../../../../inside/shapes';
import {
  around,
  blot,
  bobbleHat,
  bx,
  daisy,
  dozing,
  egg,
  eyes,
  flat,
  half,
  matt,
  rod,
  shiny,
  snores,
  TAU,
} from './_toys';

/** Down the sunflower's stalk: a gardener's shed among the roots, where everything is asleep and labelled "not yet". */

/** The stalk, up through the ceiling to the flower, and its roots, one of which has been made into a seat. */
export const stalk = piece({
  id: 'in_atomsilo_stalk',
  name: 'The stalk',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    h: size('Height', 3.7, 2, 6, 0.1),
    r: size('How thick', 0.42, 0.2, 0.8, 0.02),
    skin: skin('leaf'),
  },
  build(o, m) {
    const { r, h } = o;
    m.part(
      o.skin,
      (t) => {
        lathe(t, [p(r * 1.7, 0), p(r * 1.25, 0.35), p(r, 0.9), p(r * 0.95, h), p(0, h)], 14);
        for (let i = 0; i < 7; i++) {
          const a = -0.3 + i * 0.95;
          const l = 1.05 + ((i * 5) % 3) * 0.22;
          pipe(
            t,
            [
              v(cos(a) * r, 0.42, sin(a) * r),
              v(cos(a) * r * 1.9, 0.2, sin(a) * r * 1.9),
              v(cos(a + 0.12) * l, 0.05, sin(a + 0.12) * l),
              v(cos(a + 0.2) * (l + 0.3), -0.06, sin(a + 0.2) * (l + 0.3)),
            ],
            [0.17, 0.12, 0.075, 0.03],
            7,
          );
        }
      },
      { gloss: 0.3 },
    );
    m.part(
      'meadow',
      (t) => {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + 0.2;
          pipe(t, [v(cos(a) * (r * 1.02), 0.9, sin(a) * r * 1.02), v(cos(a) * r, h, sin(a) * r)], 0.022, 4);
        }
      },
      half,
    );
    // Two leaves, holding up lamps because they were asked nicely.
    for (const [a, y] of [
      [2.6, 1.9],
      [5.6, 2.35],
    ] as const) {
      const to: V3 = [cos(a) * 1.25, y + 0.25, sin(a) * 1.25];
      m.part(
        'meadow',
        (t) => {
          pipe(
            t,
            bend([cos(a) * r, y - 0.2, sin(a) * r], [cos(a) * 0.8, y + 0.5, sin(a) * 0.8], to, 5),
            [0.06, 0.05, 0.045, 0.04, 0.03],
            6,
          );
          egg(t, [cos(a) * 1.0, y + 0.24, sin(a) * 1.0], 0.42, 0.04, 0.3, 10, 4);
        },
        half,
      );
      m.toy(
        {
          name: 'glow-worm',
          on: true,
          dusk: true,
          sound: 'chime',
          says: ['He’s on nights.', 'Say please and he does green.'],
        },
        () => {
          m.part(
            'lime',
            (t) => {
              for (let k = 0; k < 4; k++)
                ball(
                  t,
                  to[0] - cos(a) * k * 0.13,
                  to[1] + 0.09 + (k % 2) * 0.03,
                  to[2] - sin(a) * k * 0.13,
                  0.085 - k * 0.008,
                  1,
                  8,
                  5,
                );
            },
            { glow: 0.9, casts: false },
          );
          m.lamp([to[0], to[1] - 0.15, to[2]], 'butter', 1.6, 4.6);
        },
      );
      m.at({ at: [to[0], to[1] + 0.09, to[2]] }, () => eyes(m, 0.03, -0.075, 0.03, 0.013));
    }
    m.solidRound(0, 0, r * 1.75, 3);
  },
});

/** The bulb itself, as big as a sofa, in bed, in a nightcap. Not yet. */
export const bulb = piece({
  id: 'in_atomsilo_bulb',
  name: 'Bulb in bed',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('fuchsia', 'Quilt') },
  build(o, m) {
    // A window box for a bed, with castors.
    m.part(
      'terracotta',
      (t) => {
        lathe(
          t,
          [
            p(0, 0.12),
            p(0.95, 0.12),
            p(1.12, 0.62),
            p(1.18, 0.62),
            p(1.18, 0.74),
            p(1.0, 0.74),
            p(0.97, 0.6),
            p(0, 0.6),
          ],
          22,
        );
        for (let i = 0; i < 4; i++)
          ball(t, cos(i * 1.57 + 0.78) * 0.72, 0.08, sin(i * 1.57 + 0.78) * 0.72, 0.09, 1, 7, 4);
      },
      half,
    );
    m.part('cocoa', (t) => drum(t, 0, 0, 0.6, 0.68, 0.98, 20, 0.02), matt);
    m.toy(
      {
        name: 'bulb',
        kind: 'once',
        secs: 4,
        sound: 'creak',
        says: [
          'Not yet, says the label.',
          'She’ll be up in the spring. She hasn’t said which.',
          'Mmm. Five more months.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.6, 0], by: 0.09, every: 2 }, () => {
          m.part(
            'honey',
            (t) =>
              lathe(
                t,
                [
                  p(0.35, 0.6),
                  p(0.72, 0.8),
                  p(0.8, 1.1),
                  p(0.62, 1.42),
                  p(0.28, 1.68),
                  p(0.13, 1.86),
                  p(0, 1.95),
                ],
                18,
              ),
            { gloss: 0.6 },
          );
          m.part(
            'crust',
            (t) => {
              for (let i = 0; i < 9; i++) {
                const a = (i / 9) * TAU;
                pipe(
                  t,
                  [
                    v(cos(a) * 0.73, 0.82, sin(a) * 0.73),
                    v(cos(a) * 0.805, 1.1, sin(a) * 0.805),
                    v(cos(a) * 0.63, 1.42, sin(a) * 0.63),
                    v(cos(a) * 0.29, 1.68, sin(a) * 0.29),
                  ],
                  0.012,
                  3,
                );
              }
            },
            matt,
          );
          dozing(m, 1.18, -0.795, 0.24, 0.1);
          m.part('coral', (t) => {
            for (const s of [-1, 1]) ball(t, s * 0.42, 1.02, -0.67, 0.075, 0.7, 7, 4);
          });
          m.part(
            'umber',
            (t) => pipe(t, bend([-0.09, 1.0, -0.82], [0, 0.94, -0.84], [0.09, 1.0, -0.82], 4), 0.016, 4),
            flat,
          );
          // Her nightcap has a bobble; there is a shoot under it, and it knows.
          m.part(
            'pool',
            (t) => {
              lathe(t, [p(0.47, 1.52), p(0.4, 1.68), p(0.2, 1.95), p(0, 2.1)], 14);
              pipe(
                t,
                bend([0, 2.0, 0], [0.12, 2.42, 0], [0.62, 1.95, -0.05], 6),
                [0.16, 0.14, 0.11, 0.09, 0.06, 0.04],
                8,
              );
            },
            matt,
          );
          m.part(
            'snow',
            (t) => {
              hoop(t, 0, 1.53, 0, 0.46, 0.085, 16, 6);
              ball(t, 0.66, 1.88, -0.05, 0.12, 1, 8, 5);
            },
            matt,
          );
          m.part(
            'meadow',
            (t) =>
              pipe(
                t,
                bend([-0.12, 1.9, -0.1], [-0.2, 2.2, -0.16], [-0.36, 2.28, -0.2], 3),
                [0.05, 0.05, 0.03, 0.01],
                6,
              ),
            half,
          );
        });
        snores(m, -0.75, 1.7, -0.55, 1.5, 'lilac');
      },
    );
    // Tucked in.
    m.part(
      o.skin,
      (t) => {
        lathe(t, [p(1.13, 0.68), p(1.14, 0.78), p(0.95, 0.9), p(0.79, 0.93)], 22);
      },
      matt,
    );
    m.part(
      'butter',
      (t) => {
        hoop(t, 0, 0.925, 0, 0.83, 0.06, 22, 5);
      },
      matt,
    );
    m.part('snow', (t) => around(10, 1.02, (x, z) => ball(t, x, 0.84, z, 0.07, 0.6, 6, 3), 0.3), matt);
    m.solidRound(0, 0, 1.18, 1.8);
    m.place([-0.2, 0, -1.65], 'work', 'stand', 180);
  },
});

/** One red button, under glass, on a cushion, with a rope round it. It is the doorbell. */
export const button = piece({
  id: 'in_atomsilo_button',
  name: 'One red button',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('chestnut', 'Stump') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        lathe(t, [p(0.44, 0), p(0.36, 0.12), p(0.33, 0.7), p(0.37, 0.78)], 14);
      },
      matt,
    );
    m.part('waffle', (t) => drum(t, 0, 0, 0.76, 0.8, 0.365, 18, 0.01), matt);
    m.part(
      'crust',
      (t) => {
        hoop(t, 0, 0.8, 0, 0.27, 0.012, 16, 3);
        hoop(t, 0, 0.8, 0, 0.16, 0.01, 12, 3);
      },
      matt,
    );
    m.part('blue', (t) => bx(t, 0, 0.79, 0, 0.44, 0.13, 0.44, 0.06), matt);
    m.part(
      'gold',
      (t) => {
        for (const x of [-0.21, 0.21]) for (const z of [-0.21, 0.21]) ball(t, x, 0.84, z, 0.04, 1, 7, 4);
        drum(t, 0, 0, 0.91, 0.95, 0.15, 16, 0.01);
      },
      shiny,
    );
    m.toy(
      {
        name: 'red button',
        kind: 'once',
        secs: 3.2,
        sound: 'bell',
        says: [
          'Ding-dong! …It’s the doorbell. It has always been the doorbell.',
          'Everybody holds their breath. Then somebody answers the door.',
          'He’s just coming. He’s putting his slippers on.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, -0.05, 0], every: 0.8 }, () =>
          m.part(
            'poppy',
            (t) => {
              drum(t, 0, 0, 0.94, 1.0, 0.115, 16, 0.02);
              dome(t, 0, 0.99, 0, 0.1, 0.05, 14, 3);
            },
            { gloss: 1, glow: 0.35, casts: false },
          ),
        );
        // The cloche goes up by itself. Somebody has thought about this.
        m.move({ k: 'open', way: [0, 0.6, 0], time: 0.6 }, () => {
          m.part(
            'ice',
            (t) => lathe(t, [p(0.27, 0.8), p(0.28, 1.05), p(0.21, 1.27), p(0.08, 1.37), p(0, 1.385)], 16),
            { clear: true, gloss: 1 },
          );
          m.part(
            'gold',
            (t) => {
              hoop(t, 0, 0.81, 0, 0.275, 0.018, 16, 4);
              ball(t, 0, 1.43, 0, 0.05, 1, 8, 5);
            },
            shiny,
          );
        });
        // And the mole who answers it, out of the floor beside the mat.
        m.at({ at: [0.98, 0, -0.35] }, () => {
          m.move({ k: 'open', way: [0, 0.78, 0], time: 0.6 }, () =>
            m.at({ at: [0, -0.78, 0] }, () => {
              m.part(
                'dusk',
                (t) => {
                  lathe(t, [p(0.2, 0), p(0.23, 0.3), p(0.2, 0.56), p(0.1, 0.72), p(0, 0.75)], 12);
                  for (const s of [-1, 1]) egg(t, [s * 0.23, 0.42, -0.14], 0.08, 0.1, 0.05, 7, 4);
                },
                matt,
              );
              m.part(
                'icing',
                (t) => {
                  ball(t, 0, 0.55, -0.215, 0.05, 1, 8, 5);
                  for (const s of [-1, 1]) egg(t, [s * 0.23, 0.44, -0.19], 0.055, 0.06, 0.02, 6, 3);
                },
                half,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) {
                    board(t, round(12, 0.055, s * 0.075, 0.61), -0.21, 0.02);
                    rod(t, v(s * 0.13, 0.61, -0.19), v(s * 0.19, 0.61, -0.05), 0.008, 3);
                  }
                },
                shiny,
              );
              m.at({ at: [0, 0.68, 0.02] }, () => bobbleHat(m, 0.13, 'poppy', 'snow', 0.12));
            }),
          );
        });
      },
    );
    m.at({ at: [0.98, 0, -0.35] }, () =>
      m.part(
        'umber',
        (t) => {
          lathe(t, [p(0.5, 0), p(0.4, 0.1), p(0.29, 0.16), p(0.24, 0.1), p(0.23, 0.02)], 14);
          for (let i = 0; i < 5; i++)
            ball(t, cos(i * 1.4) * 0.47, 0.04, sin(i * 1.4) * 0.47, 0.06, 0.8, 5, 3);
        },
        { gloss: 0, crease: 25 },
      ),
    );
    // A rope, in case of people.
    m.place([-0.1, 0, -0.95], 'watch', 'stand', 180);
  },
});

/** Pots in rows with a picture of what is in them, and a clock with no hands. Tapped, one has a look. */
export const notYet = piece({
  id: 'in_atomsilo_pots',
  name: 'Seeds, not yet',
  shelf: 'work',
  zero: 'back',
  params: { w: size('Width', 3, 1.4, 4, 0.1), rows: count('Rows', 2, 1, 3) },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      'wood',
      (t) => {
        for (let j = 0; j <= o.rows; j++) bx(t, 0, 0.62 + j * 0.52, -0.72 + j * 0.3, o.w, 0.07, 0.36, 0.02);
        for (const s of [-1, 1])
          for (const z of [-0.8, -0.1])
            rod(
              t,
              v(s * (x - 0.08), 0, z),
              v(s * (x - 0.08), z < -0.5 ? 0.64 : 0.62 + o.rows * 0.52, z),
              0.045,
              6,
            );
      },
      half,
    );
    const cs = ['flamingo', 'snow', 'sunflower', 'pool', 'lavender', 'poppy'];
    const n = Math.floor(o.w / 0.5);
    m.toy(
      {
        name: 'seeds',
        kind: 'once',
        secs: 3,
        sound: 'pop',
        says: [
          '“Is it time?” Not yet.',
          'They have a look every hour, and go back in.',
          'That one is a spoon. We live in hope.',
        ],
      },
      () => {
        for (let j = 0; j <= o.rows; j++)
          for (let i = 0; i < n; i++)
            m.at({ at: [((i + 0.5) / n - 0.5) * o.w, 0.69 + j * 0.52, -0.72 + j * 0.3] }, () => {
              m.part(
                'terracotta',
                (t) =>
                  lathe(
                    t,
                    [
                      p(0.1, 0),
                      p(0.14, 0.17),
                      p(0.165, 0.17),
                      p(0.165, 0.23),
                      p(0.13, 0.23),
                      p(0.12, 0.2),
                      p(0, 0.2),
                    ],
                    10,
                  ),
                matt,
              );
              const q = i * 2 + j;
              if (q % 7 === 3) {
                m.part(
                  'chrome',
                  (t) => {
                    rod(t, v(0, 0.15, 0), v(0.02, 0.4, 0), 0.014, 5);
                    egg(t, [0.025, 0.46, 0], 0.055, 0.08, 0.02, 8, 4);
                  },
                  shiny,
                );
                return;
              }
              if (q % 3 === 0)
                m.move({ k: 'open', way: [0, 0.22, 0], time: 0.5 }, () => {
                  m.part(
                    'meadow',
                    (t) => {
                      rod(t, v(0, 0.0, 0), v(0, 0.2, 0), 0.02, 5);
                      for (const s of [-1, 1]) egg(t, [s * 0.06, 0.2, 0], 0.065, 0.02, 0.035, 6, 3);
                    },
                    half,
                  );
                });
              // Its label: what it will be.
              m.part(
                'snow',
                (t) => {
                  bx(t, 0.06, 0.2, 0.02, 0.17, 0.2, 0.015, 0.004);
                },
                flat,
              );
              daisy(m, 0.06, 0.31, 0.012, 0.07, cs[q % 6]!, 6);
            });
      },
    );
    m.place([0.2, 0, -1.4], 'work', 'work', 180);
  },
});

/** A watering can you could take a bath in. It drips on somebody who likes it. */
export const can = piece({
  id: 'in_atomsilo_can',
  name: 'Watering can',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.5, 1.6, 0.05), skin: skin('pool') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        o.skin,
        (t) => {
          lathe(
            t,
            [
              p(0, 0),
              p(0.6, 0),
              p(0.62, 0.06),
              p(0.5, 0.95),
              p(0.52, 1.0),
              p(0.45, 1.0),
              p(0.42, 0.9),
              p(0, 0.86),
            ],
            20,
          );
          pipe(t, [v(0.45, 0.22, 0), v(0.85, 0.5, 0), v(1.15, 1.02, 0)], [0.14, 0.1, 0.075], 9);
          pipe(t, [v(1.13, 0.98, 0), v(1.26, 1.18, 0)], [0.08, 0.2], 12);
          pipe(t, bend([-0.44, 0.86, 0], [-1.15, 0.95, 0], [-0.57, 0.2, 0], 7), 0.05, 7);
          pipe(t, bend([-0.36, 0.98, 0], [0, 1.6, 0], [0.36, 0.98, 0], 7), 0.05, 7);
        },
        { gloss: 0.9 },
      );
      m.part(
        'butter',
        (t) => {
          drum(t, 0, 0, 0.42, 0.52, 0.572, 20, 0.004);
        },
        half,
      );
      m.at({ at: [0, 0.7, -0.53], lean: 9 }, () => daisy(m, 0, 0, 0, 0.2, 'snow'));
      m.toy(
        {
          name: 'watering can',
          kind: 'once',
          secs: 3,
          sound: 'glug',
          says: ['He calls it a shower. She calls it Tuesday.', 'Just the one drip. He’s waited all week.'],
        },
        () => {
          for (let i = 0; i < 3; i++)
            m.move({ k: 'ride', way: [0, -0.95, 0], every: 0.7, phase: i * 0.33 }, () =>
              m.part('aqua', (t) => ball(t, 1.32 + (i - 1) * 0.07, 1.12, (i - 1) * 0.06, 0.035, 1.5, 6, 4), {
                gloss: 1,
                casts: false,
              }),
            );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [1.32, 0, 0], by: 0.12, every: 0.7 }, () =>
            m.at({ at: [1.36, 0, -0.02], deg: 20 }, () => {
              // A worm in a shower cap.
              m.part(
                'blush',
                (t) =>
                  pipe(
                    t,
                    [v(0, 0, 0.1), v(0, 0.02, 0), v(0.02, 0.14, -0.02), v(-0.02, 0.28, 0), v(0, 0.4, -0.02)],
                    [0.05, 0.062, 0.06, 0.06, 0.066],
                    8,
                  ),
                half,
              );
              eyes(m, 0.41, -0.075, 0.028, 0.013);
              m.part(
                'sunflower',
                (t) => {
                  dome(t, 0, 0.42, -0.01, 0.085, 0.075, 10, 3);
                  hoop(t, 0, 0.43, -0.01, 0.075, 0.02, 10, 4);
                },
                half,
              );
            }),
          );
        },
      );
      m.part('powder', (t) => blot(t, 1.36, 0.012, 0, 0.34, 2), { ...flat, gloss: 1 });
    });
    m.solidRound(0, 0, 0.62 * o.s, 1.2);
  },
});

/** Earth, with whatever is in it: stones, roots, a bone somebody is saving, a lost sock. */
export const earth = piece({
  id: 'in_atomsilo_earth',
  name: 'Wall of earth',
  shelf: 'walls',
  zero: 'wall',
  params: { i: count('Which', 0, 0, 20), w: size('Width', 2, 1, 3, 0.1), h: size('Height', 3.4, 2, 5, 0.1) },
  build(o, m) {
    const x = o.w / 2;
    const q = (k: number) => ((o.i * 37 + k * 53) % 100) / 100;
    m.part(
      'waffle',
      (t) =>
        board(
          t,
          [p(-x, 1.15 + q(1) * 0.2), p(0, 1.3 + q(2) * 0.15), p(x, 1.15 + q(3) * 0.2), p(x, 0), p(-x, 0)],
          -0.03,
          0.03,
        ),
      matt,
    );
    m.part(
      'oat',
      (t) => {
        for (let k = 0; k < 3; k++)
          egg(
            t,
            [(q(k) - 0.5) * o.w * 0.85, 0.35 + q(k + 5) * 0.65, -0.03],
            0.09 + q(k + 9) * 0.07,
            0.07 + q(k + 2) * 0.04,
            0.06,
            7,
            4,
          );
      },
      { gloss: 0.1, crease: 20 },
    );
    m.part(
      'leaf',
      (t) => {
        for (let k = 0; k < 2; k++) {
          const a = (q(k + 11) - 0.5) * o.w * 0.8;
          pipe(
            t,
            bend(
              [a, o.h, -0.05],
              [a + 0.25, o.h - 0.5, -0.1],
              [a - 0.1 + q(k) * 0.3, o.h - 0.8 - q(k + 4) * 0.7, -0.05],
              5,
            ),
            [0.06, 0.05, 0.04, 0.03, 0.012],
            5,
          );
        }
      },
      matt,
    );
    if (o.i % 4 === 1)
      m.part(
        'ivory',
        (t) => {
          rod(t, v(-0.2, 1.75, -0.05), v(0.2, 1.9, -0.05), 0.05, 7);
          for (const s of [-1, 1])
            for (const d of [-1, 1])
              ball(t, s * 0.22 - d * 0.03, 1.825 + s * 0.08 + d * 0.06, -0.05, 0.065, 1, 7, 4);
        },
        half,
      );
    if (o.i % 4 === 3) {
      m.part(
        'poppy',
        (t) =>
          pipe(
            t,
            [v(-0.15, 2.15, -0.05), v(-0.12, 1.9, -0.06), v(-0.05, 1.78, -0.06), v(0.12, 1.75, -0.06)],
            0.075,
            8,
          ),
        matt,
      );
      m.part('snow', (t) => drum(t, -0.148, -0.05, 2.08, 2.18, 0.085, 9, 0.01), matt);
    }
  },
});

const at = (deg: number, r: number, k = 0.92): [number, number, number] => [
  Math.round(sin((deg / 360) * TAU) * r * 100) / 100,
  0,
  Math.round(cos((deg / 360) * TAU) * r * k * 100) / 100,
];

const room: RoomRecipe = {
  v: 1,
  id: 'atomsilo',
  name: 'Under the sunflower',
  w: 9.6,
  d: 8.4,
  h: 3.6,
  shape: 'round',
  floor: 'stone',
  paper: 'plain',
  paint: {
    wall: 'chestnut',
    wall2: 'umber',
    floor: 'larch',
    floor2: 'waffle',
    trim: 'meadow',
    wood: 'birch',
  },
  says: [
    'Shh. They’re all asleep. It’s what they’re best at.',
    'The label says “not yet”. It has said that since my gran.',
    'Please don’t press it. The mole has only just sat down.',
    'It’s the quietest job in the forces. I bring a book.',
    'If one comes up, we give it a biscuit and tell it to go back.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.5, h: 2.4, top: 'arch', c: 'leaf' },
    { kind: 'window', wall: 5, along: 0, w: 1.1, h: 1.1, up: 1.9, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 9, along: 0, w: 1.1, h: 1.1, up: 1.9, top: 'round', bars: 'cross' },
  ],
  pieces: [
    ...[4, 6, 7, 8, 10, 11].map((n, i) => ({
      p: 'in_atomsilo_earth',
      wall: [n, 0] as [number, number],
      o: { i: i * 3 + 1, w: 1.95, h: 3.55 },
    })),
    { p: 'in_atomsilo_stalk', at: [0.2, 0, 0.75], o: { h: 3.75 } },
    { p: 'in_atomsilo_bulb', at: [2.65, 0, 0.75], deg: -20 },
    { p: 'in_atomsilo_pots', at: at(-32, 3.95), deg: -32, o: { w: 2.6 } },
    { p: 'in_atomsilo_button', at: [-1.35, 0, -1.55] },
    { p: 'in_atomsilo_can', at: [2.3, 0, -1.9], deg: 200, o: { s: 0.9 } },
    {
      p: 'in_rug',
      at: [0, 0, -2.0],
      o: { w: 1.9, d: 1.5, a: 'leaf', b: 'butter', kind: 'dots', round: true },
    },
    { p: 'in_armchair', at: [-3.3, 0, -0.7], deg: 65, o: { skin: 'moss', pillow: 'sunflower' } },
    { p: 'in_book_pile', at: [-2.9, 0, -1.75], o: { n: 6 } },
    { p: 'in_toys_lantern', at: [-2.2, 0, 1.2], o: { drop: 0.3, skin: 'leaf', power: 1.7, s: 1.5 } },
    { p: 'in_toys_lantern', at: [1.4, 0, -0.9], o: { drop: 0.1, skin: 'leaf', power: 1.7, s: 1.4 } },
    { p: 'in_doormat', at: [0, 0, -3.65], o: { w: 1.2, skin: 'leaf' } },
  ],
};
export default room;
