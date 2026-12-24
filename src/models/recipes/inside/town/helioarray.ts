import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  v,
} from '../../../../inside/shapes';
import { TAU, asleep, bx, egg, eyes, flat, half, lit, ring, rod, shiny } from './_town';

/** The sun farm: where they keep today's sun, and three cats who follow it round the floor. */

/** The sun, brought in to be looked after: a face, two rows of rays, and a pair of dark glasses. */
export const sun = piece({
  id: 'in_helioarray_sun',
  name: 'The sun, having a sit down',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('Size', 0.8, 0.4, 1.4, 0.05), h: size('How high', 2, 1.2, 3, 0.1) },
  build(o, m) {
    const [r, y] = [o.r, o.h];
    m.part(
      'snow',
      (t) => {
        lathe(
          t,
          [
            p(0, 0),
            p(r * 0.95, 0),
            p(r * 0.95, 0.1),
            p(r * 0.6, 0.2),
            p(r * 0.2, 0.34),
            p(0.1, y - r * 0.9),
            p(0, y - r * 0.9),
          ],
          24,
        );
      },
      half,
    );
    m.toy(
      {
        name: 'the sun',
        on: true,
        sound: 'chime',
        says: [
          'He’s got the afternoon off.',
          'Factor fifty, please. Yes, indoors.',
          'We just polish him and put him back out.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, y, 0], rate: 0.05 }, () =>
          m.part(
            'marigold',
            (t) => {
              for (let i = 0; i < 14; i++) {
                const a = (i / 14) * TAU;
                const k = i % 2 ? 1.32 : 1.52;
                board(
                  t,
                  [
                    p(cos(a - 0.16) * r * 1.05, y + sin(a - 0.16) * r * 1.05),
                    p(cos(a + 0.16) * r * 1.05, y + sin(a + 0.16) * r * 1.05),
                    p(cos(a) * r * k, y + sin(a) * r * k),
                  ],
                  -0.06,
                  0.12,
                  0.03,
                );
              }
            },
            { glow: 0.6, casts: false },
          ),
        );
        m.part('sunflower', (t) => egg(t, 0, y, 0, r, r, r * 0.45, 24, 14), { glow: 0.55 });
        // Very pleased with himself.
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1])
              board(t, round(16, r * 0.25, s * r * 0.32, y + r * 0.16, 0.85), -r * 0.47, 0.05, 0.015);
            bx(t, 0, y + r * 0.2, -r * 0.45, r * 0.22, r * 0.07, 0.04, 0.01);
            for (const s of [-1, 1])
              rod(
                t,
                v(s * r * 0.55, y + r * 0.22, -r * 0.42),
                v(s * r * 0.93, y + r * 0.28, -r * 0.1),
                0.022,
                5,
              );
            pipe(
              t,
              bend(
                [-r * 0.42, y - r * 0.24, -r * 0.4],
                [0, y - r * 0.66, -r * 0.56],
                [r * 0.42, y - r * 0.24, -r * 0.4],
                9,
              ),
              0.032,
              6,
            );
          },
          shiny,
        );
        m.part(
          'snow',
          (t) => {
            for (const s of [-1, 1])
              board(
                t,
                [
                  p(s * r * 0.32 + 0.02, y + r * 0.25),
                  p(s * r * 0.32 + r * 0.09, y + r * 0.28),
                  p(s * r * 0.32 + r * 0.02, y + r * 0.08),
                  p(s * r * 0.32 - r * 0.05, y + r * 0.05),
                ],
                -r * 0.48 - 0.008,
                0.006,
              );
          },
          flat,
        );
        m.part(
          'coral',
          (t) => {
            for (const s of [-1, 1])
              egg(t, s * r * 0.58, y - r * 0.14, -r * 0.35, r * 0.13, r * 0.1, 0.04, 9, 5);
          },
          { casts: false, glow: 0.3 },
        );
        m.lamp([0, y, 0], 'bulb', 2, 7);
      },
    );
  },
});

/** The warm patch, going round the floor, and the cats, going round after it. */
export const patch = piece({
  id: 'in_helioarray_patch',
  name: 'A warm patch, with cats',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How far round', 2.5, 1.2, 3.6, 0.1), secs: size('Seconds to go round', 60, 20, 120, 5) },
  build(o, m) {
    const R = o.r;
    m.toy(
      {
        name: 'cats',
        kind: 'once',
        secs: 2,
        sound: 'meow',
        says: [
          'It moves. They move. It’s the oldest clock there is.',
          'Small, medium and Gladys.',
          'Best seat in town and it won’t keep still.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: -1 / o.secs }, () => {
          m.part(
            'neonyellow',
            (t) => {
              facing(
                t,
                round(20, 0.92).map(([x, z]) => v(x * 1.05 + R, 0.03, z * 0.8)),
                [0, 1, 0],
              );
            },
            { glow: 0.75, casts: false, crease: 0 },
          );
          m.part(
            'bulb',
            (t) =>
              facing(
                t,
                round(18, 0.66).map(([x, z]) => v(x * 1.05 + R, 0.036, z * 0.8)),
                [0, 1, 0],
              ),
            { glow: 0.95, casts: false, crease: 0 },
          );
          m.lamp([R, 0.05, 0], 'neonyellow', 0.9, 2.6);
          // Gladys got there first.
          m.at({ at: [R, 0.03, 0.02], deg: 20, scale: 1.45 }, () => {
            m.part(
              'snow',
              (t) => {
                egg(t, 0, 0.09, 0, 0.2, 0.09, 0.13, 13, 7);
                ball(t, 0.19, 0.12, -0.05, 0.085, 0.95, 11, 7);
                for (const s of [-1, 1]) lathe(t, [p(0.032, 0.18), p(0, 0.235)], 5, 0.19 + s * 0.045, -0.045);
                pipe(t, bend([-0.17, 0.05, 0.06], [-0.28, 0.03, -0.2], [0.02, 0.035, -0.15], 7), 0.028, 6);
              },
              { gloss: 0.1 },
            );
            m.part(
              'honey',
              (t) => {
                egg(t, -0.06, 0.13, 0.02, 0.09, 0.055, 0.08, 9, 5);
                egg(t, 0.215, 0.165, -0.03, 0.045, 0.04, 0.05, 8, 5);
              },
              { gloss: 0.1 },
            );
            m.at({ at: [0.19, 0, -0.05] }, () => asleep(m, 0.125, -0.082, 0.035, 0.02));
          });
          // The other two are walking as fast as is dignified.
          for (const [a, c, k] of [
            [0.52, 'ginger', 1.05],
            [0.88, 'coal', 0.72],
          ] as const)
            m.at({ at: [cos(a) * R, 0, sin(a) * R], deg: 180 - (a * 180) / Math.PI, scale: k }, () => {
              m.move({ k: 'bob', way: [0, 0.03, 0], every: 0.7, phase: a }, () => {
                m.part(
                  c,
                  (t) => {
                    egg(t, 0, 0.25, 0.02, 0.1, 0.095, 0.21, 11, 7);
                    ball(t, 0, 0.37, -0.21, 0.095, 0.94, 11, 7);
                    for (const s of [-1, 1]) lathe(t, [p(0.035, 0.43), p(0, 0.505)], 5, s * 0.052, -0.2);
                    pipe(
                      t,
                      bend([0, 0.29, 0.2], [0, 0.32, 0.44], [0.02, 0.62, 0.34], 6),
                      [0.036, 0.033, 0.03, 0.028, 0.026, 0.024],
                      6,
                    );
                  },
                  { gloss: 0.1 },
                );
                eyes(m, 0.385, -0.292, 0.04, 0.017);
                m.part('blush', (t) => ball(t, 0, 0.352, -0.302, 0.014, 0.8, 6, 4), flat);
              });
              for (const [lx, lz, ph] of [
                [-0.05, -0.12, 0],
                [0.05, -0.12, 0.5],
                [-0.05, 0.15, 0.5],
                [0.05, 0.15, 0],
              ] as const)
                m.move(
                  { k: 'swing', axis: [1, 0, 0], at: [lx, 0.2, lz], by: 0.35, every: 1.4, phase: ph },
                  () => m.part(c, (t) => rod(t, v(lx, 0.2, lz), v(lx, 0.03, lz), 0.033, 6), { gloss: 0.1 }),
                );
            });
        });
      },
    );
    // Where it will be, and when: hours painted on the floor.
    m.part(
      'marigold',
      (t) => {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          const [c, s] = [cos(a), sin(a)];
          const [k0, k1, w] = i % 3 ? [R + 0.95, R + 1.12, 0.035] : [R + 0.88, R + 1.18, 0.07];
          facing(
            t,
            [
              v(c * k0 - s * w, 0.008, s * k0 + c * w),
              v(c * k0 + s * w, 0.008, s * k0 - c * w),
              v(c * k1 + s * w, 0.008, s * k1 - c * w),
              v(c * k1 - s * w, 0.008, s * k1 + c * w),
            ],
            [0, 1, 0],
          );
        }
        ring(t, 0, 0.008, 0, R + 1.24, R + 1.29, 32);
      },
      flat,
    );
  },
});

/** A mirror that follows you, or the sun, whichever is nearer. */
export const mirror = piece({
  id: 'in_helioarray_mirror',
  name: 'Sun mirror',
  shelf: 'work',
  zero: 'middle',
  solid: 'round',
  params: { w: size('Width', 1.15, 0.7, 2, 0.05), skin: skin('two') },
  build(o, m) {
    const w = o.w;
    m.part(
      'snow',
      (t) => lathe(t, [p(0, 0), p(0.36, 0), p(0.36, 0.05), p(0.1, 0.16), p(0.07, 0.95), p(0, 0.95)], 16),
      half,
    );
    m.toy(
      {
        name: 'mirror',
        sound: 'creak',
        says: [
          'Left a bit. That’s Thursday’s hot water.',
          'You’ve got something on your cheek. It’s sunshine.',
        ],
      },
      () => {
        m.move({ k: 'open', axis: [0, 1, 0], at: [0, 0, 0], by: 0.9 }, () => {
          m.at({ at: [0, 1.05, 0], lean: -24 }, () => {
            m.part(o.skin, (t) => bx(t, 0, -w * 0.4, 0.03, w + 0.12, w * 0.8 + 0.12, 0.07, 0.03), half);
            m.part('ice', (t) => bx(t, 0, -w * 0.4 + 0.06, -0.012, w, w * 0.8, 0.03, 0.01), {
              gloss: 1,
              glow: 0.12,
            });
            m.part(
              'snow',
              (t) => {
                for (const [a, k] of [
                  [-0.12, 0.09],
                  [0.1, 0.05],
                ] as const)
                  facing(
                    t,
                    [
                      v(a * w - k, -w * 0.28, -0.032),
                      v(a * w + k, -w * 0.28, -0.032),
                      v(a * w + k + w * 0.2, w * 0.38, -0.032),
                      v(a * w - k + w * 0.2, w * 0.38, -0.032),
                    ],
                    [0, 0, -1],
                  );
              },
              { glow: 0.4, casts: false, crease: 0 },
            );
            m.move({ k: 'flicker', at: [w * 0.34, w * 0.3, -0.05], by: 0, rate: 2 }, () =>
              m.part(
                'bulb',
                (t) =>
                  board(
                    t,
                    [
                      p(0, 0.2),
                      p(0.04, 0.04),
                      p(0.2, 0),
                      p(0.04, -0.04),
                      p(0, -0.2),
                      p(-0.04, -0.04),
                      p(-0.2, 0),
                      p(-0.04, 0.04),
                    ].map(([a, b]) => p(a + w * 0.34, b + w * 0.32)),
                    -0.06,
                    0.012,
                  ),
                lit,
              ),
            );
          });
        });
        m.lamp([0, 1.1, -0.8], 'bulb', 0.5, 2.6);
      },
    );
  },
});

/** Sunshine, saved for later. It keeps for a week if you don't leave the lid off. */
export const jars = piece({
  id: 'in_helioarray_jars',
  name: 'Jars of sunshine',
  shelf: 'kitchen',
  zero: 'back',
  params: { n: count('Jars across', 4, 2, 7), skin: skin('wood') },
  build(o, m) {
    const w = o.n * 0.46 + 0.16;
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) bx(t, s * (w / 2 - 0.03), 0, -0.2, 0.06, 1.75, 0.38, 0.015);
        for (const y of [0.1, 0.68, 1.26]) bx(t, 0, y, -0.2, w - 0.06, 0.05, 0.36, 0.012);
        bx(t, 0, 1.72, -0.2, w + 0.06, 0.06, 0.42, 0.02);
      },
      half,
    );
    for (const [j, y] of [0.15, 0.73, 1.31].entries()) {
      m.toy(
        {
          name: 'jars of sunshine',
          dusk: true,
          on: false,
          sound: 'pop',
          note: j * 4,
          says: [
            ['April. A bit watery, but you can taste the daffodils.'],
            ['July. Lovely with toast.'],
            ['That’s last Tuesday. It was a good Tuesday.'],
          ][j]!,
        },
        () => {
          m.part(
            'neonyellow',
            (t) => {
              for (let i = 0; i < o.n; i++)
                drum(
                  t,
                  ((o.n - 1) / 2 - i) * 0.46,
                  -0.2,
                  y + 0.01,
                  y + 0.25 - ((i + j) % 3) * 0.05,
                  0.125,
                  11,
                  0.02,
                );
            },
            { glow: 1, casts: false },
          );
          m.lamp([0, y + 0.1, -0.15], 'neonyellow', 0.6, 2.4);
        },
      );
      m.part(
        'marigold',
        (t) => {
          for (let i = 0; i < o.n; i++)
            drum(
              t,
              ((o.n - 1) / 2 - i) * 0.46,
              -0.2,
              y + 0.005,
              y + 0.245 - ((i + j) % 3) * 0.05,
              0.12,
              11,
              0.02,
            );
        },
        { glow: 0.35 },
      );
      m.part(
        'ice',
        (t) => {
          for (let i = 0; i < o.n; i++)
            drum(t, ((o.n - 1) / 2 - i) * 0.46, -0.2, y, y + 0.32, 0.145, 11, 0.03);
        },
        { clear: true, gloss: 1 },
      );
      m.part(
        ['tomato', 'blue', 'leaf'][j]!,
        (t) => {
          for (let i = 0; i < o.n; i++)
            drum(t, ((o.n - 1) / 2 - i) * 0.46, -0.2, y + 0.31, y + 0.37, 0.13, 11, 0.012);
        },
        half,
      );
      m.part(
        'paper',
        (t) => {
          for (let i = 0; i < o.n; i++)
            bx(t, ((o.n - 1) / 2 - i) * 0.46, y + 0.08, -0.343, 0.13, 0.1, 0.012, 0.003);
        },
        flat,
      );
    }
  },
});

/** The thermos the whole town runs on after dark. */
export const thermos = piece({
  id: 'in_helioarray_thermos',
  name: 'Thermos of sunshine',
  shelf: 'civic',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 2.1, 1.2, 3, 0.1), skin: skin('three') },
  build(o, m) {
    const h = o.h;
    m.part(o.skin, (t) => drum(t, 0, 0, 0, h * 0.72, h * 0.2, 22, 0.05), shiny);
    m.part(
      'snow',
      (t) => {
        drum(t, 0, 0, h * 0.2, h * 0.27, h * 0.205, 22, 0.01);
        drum(t, 0, 0, h * 0.5, h * 0.57, h * 0.205, 22, 0.01);
      },
      shiny,
    );
    m.part(
      'sunflower',
      (t) => {
        board(t, round(16, h * 0.075, 0, h * 0.385), -h * 0.2 - 0.03, 0.05, 0.012);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          board(
            t,
            [
              p(cos(a - 0.2) * h * 0.09, h * 0.385 + sin(a - 0.2) * h * 0.09),
              p(cos(a + 0.2) * h * 0.09, h * 0.385 + sin(a + 0.2) * h * 0.09),
              p(cos(a) * h * 0.125, h * 0.385 + sin(a) * h * 0.125),
            ],
            -h * 0.2 - 0.02,
            0.03,
          );
        }
      },
      { glow: 0.3 },
    );
    m.part(
      'chrome',
      (t) => {
        drum(t, 0, 0, h * 0.72, h * 0.77, h * 0.17, 20, 0.015);
        pipe(t, bend([h * 0.19, h * 0.62, 0], [h * 0.42, h * 0.4, 0], [h * 0.19, h * 0.16, 0], 8), 0.05, 7);
      },
      shiny,
    );
    m.toy(
      {
        name: 'thermos',
        kind: 'once',
        secs: 3,
        sound: 'pop',
        says: ['Shh, don’t let it out. That’s tonight’s telly.', 'Still warm from lunchtime.'],
      },
      () => {
        m.move({ k: 'open', way: [-h * 0.1, h * 0.24, 0] }, () =>
          m.at({ at: [0, h * 0.77, 0] }, () =>
            m.part(
              'snow',
              (t) =>
                lathe(
                  t,
                  [
                    p(0, 0),
                    p(h * 0.17, 0),
                    p(h * 0.175, 0.03),
                    p(h * 0.15, h * 0.17),
                    p(h * 0.12, h * 0.2),
                    p(0, h * 0.2),
                  ],
                  20,
                ),
              half,
            ),
          ),
        );
        m.move({ k: 'flicker', at: [0, h * 0.77, 0], by: 0, rate: 0.5 }, () => {
          m.part('neonyellow', (t) => lathe(t, [p(h * 0.13, h * 0.77), p(h * 0.3, h * 1.25)], 16), {
            glow: 1,
            clear: true,
            casts: false,
          });
        });
        for (let i = 0; i < 7; i++)
          m.move(
            {
              k: 'flicker',
              at: [cos(i * 2.4) * 0.16, h * 0.85 + i * 0.05, sin(i * 2.4) * 0.16],
              by: 0.1,
              rate: 0.5,
              rise: 0.6,
            },
            () =>
              m.part(
                'bulb',
                (t) => ball(t, cos(i * 2.4) * 0.16, h * 0.85 + i * 0.05, sin(i * 2.4) * 0.16, 0.05, 1, 6, 4),
                lit,
              ),
          );
        m.lamp([0, h * 0.9, 0], 'neonyellow', 1.6, 4.5);
      },
    );
  },
});

/** A deckchair, stripes and all. */
export const deckchair = piece({
  id: 'in_helioarray_deckchair',
  name: 'Deckchair',
  shelf: 'seats',
  zero: 'middle',
  params: { a: skin('one'), b: skin('snow') },
  build(o, m) {
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * 0.36, 0.02, -0.5), v(s * 0.36, 1.05, 0.5), 0.028, 6);
          rod(t, v(s * 0.32, 0.02, 0.45), v(s * 0.32, 0.55, -0.42), 0.028, 6);
        }
        for (const [y, z] of [
          [1.05, 0.5],
          [0.52, -0.42],
          [0.04, 0.45],
          [0.04, -0.5],
        ] as const)
          rod(t, v(-0.37, y, z), v(0.37, y, z), 0.026, 6);
      },
      half,
    );
    const sag = [v(0, 1.04, 0.5), v(0, 0.66, 0.3), v(0, 0.38, 0.05), v(0, 0.36, -0.18), v(0, 0.52, -0.42)];
    for (const [k, c] of [o.a, o.b].entries())
      m.part(
        c,
        (t) => {
          for (let i = k; i < 6; i += 2) {
            const [x0, x1] = [-0.33 + i * 0.11, -0.33 + (i + 1) * 0.11];
            for (let j = 0; j < 4; j++) {
              const [q, s] = [sag[j]!, sag[j + 1]!];
              facing(
                t,
                [v(x0, q[1], q[2]), v(x1, q[1], q[2]), v(x1, s[1], s[2]), v(x0, s[1], s[2])],
                [0, 1, -0.7],
              );
              facing(
                t,
                [
                  v(x0, q[1] - 0.012, q[2] + 0.012),
                  v(x1, q[1] - 0.012, q[2] + 0.012),
                  v(x1, s[1] - 0.012, s[2] + 0.012),
                  v(x0, s[1] - 0.012, s[2] + 0.012),
                ],
                [0, -1, 0.7],
              );
            }
          }
        },
        { gloss: 0 },
      );
    m.place([0, 0.4, -0.08], 'rest', 'sit');
    m.solid(-0.38, 0.38, -0.48, 0.5, 0.6);
  },
});
/** Sun cream, factor lots. A cat has been in it, and then for a walk. */
export const cream = piece({
  id: 'in_helioarray_cream',
  name: 'The big sun cream',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1.45, 0.8, 2.4, 0.05), skin: skin('apricot') },
  build(o, m) {
    const h = o.h;
    const r = h * 0.27;
    m.toy(
      {
        name: 'sun cream',
        kind: 'once',
        secs: 1.6,
        sound: 'splash',
        says: [
          'Factor four hundred. You’ll come out paler.',
          'Splup. That’s one elbow done.',
          'Behind the ears! He hasn’t got any. Behind the ears anyway.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.09, every: 0.8 }, () => {
          m.part(
            o.skin,
            (t) =>
              lathe(
                t,
                [
                  p(0, 0),
                  p(r * 0.92, 0),
                  p(r, h * 0.05),
                  p(r, h * 0.62),
                  p(r * 0.86, h * 0.74),
                  p(r * 0.4, h * 0.79),
                  p(0, h * 0.79),
                ],
                22,
              ),
            shiny,
          );
          m.part(
            'verdigris',
            (t) => {
              lathe(
                t,
                [
                  p(r * 0.42, h * 0.78),
                  p(r * 0.45, h * 0.8),
                  p(r * 0.42, h * 0.92),
                  p(r * 0.2, h * 0.94),
                  p(0, h * 0.94),
                ],
                18,
              );
              rod(t, v(0, h * 0.93, 0), v(0, h * 0.97, 0), r * 0.13, 8);
              pipe(
                t,
                [v(0, h * 0.985, r * 0.2), v(0, h * 0.985, -r * 0.5), v(0, h * 0.95, -r * 0.68)],
                [r * 0.16, r * 0.14, r * 0.1],
                8,
              );
            },
            shiny,
          );
          // The label: him, on a good day.
          m.part('snow', (t) => board(t, round(24, r * 0.72, 0, h * 0.36), -r * 1.04, 0.06, 0.012), half);
          m.part(
            'sunflower',
            (t) => {
              board(t, round(18, r * 0.36, 0, h * 0.36), -r * 1.04 - 0.02, 0.025, 0.006);
              for (let i = 0; i < 8; i++) {
                const a = (i / 8) * TAU;
                const [c, s] = [cos(a), sin(a)];
                board(
                  t,
                  [
                    p(c * r * 0.42 - s * r * 0.08, h * 0.36 + s * r * 0.42 + c * r * 0.08),
                    p(c * r * 0.62, h * 0.36 + s * r * 0.62),
                    p(c * r * 0.42 + s * r * 0.08, h * 0.36 + s * r * 0.42 - c * r * 0.08),
                  ],
                  -r * 1.04 - 0.012,
                  0.015,
                );
              }
            },
            half,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1])
                board(t, round(9, r * 0.045, s * r * 0.13, h * 0.38), -r * 1.04 - 0.032, 0.014);
              pipe(
                t,
                bend(
                  [-r * 0.15, h * 0.345, -r * 1.04 - 0.024],
                  [0, h * 0.3, -r * 1.04 - 0.03],
                  [r * 0.15, h * 0.345, -r * 1.04 - 0.024],
                  5,
                ),
                r * 0.022,
                4,
              );
            },
            flat,
          );
        });
        m.move({ k: 'flicker', at: [0, h * 0.5, -r * 0.7], by: 0, rate: 1 }, () =>
          m.move({ k: 'ride', way: [0, -h * 0.86, -r * 0.9], every: 0.8, phase: 0 }, () =>
            m.part('snow', (t) => egg(t, 0, h * 0.92, -r * 0.75, r * 0.13, r * 0.18, r * 0.13, 8, 5), shiny),
          ),
        );
      },
    );
    // The splat, and the paws that went through it, one, two, three, and off for a lie down.
    m.part(
      'snow',
      (t) => {
        egg(t, 0, 0.012, -r * 1.75, r * 0.62, 0.02, r * 0.42, 14, 3);
        egg(t, r * 0.5, 0.012, -r * 1.9, r * 0.26, 0.016, r * 0.2, 10, 3);
        for (let i = 0; i < 7; i++) {
          const x = r * 0.9 + i * 0.25;
          const z = -r * 1.9 + (i % 2 ? 0.075 : -0.075) + i * i * 0.04;
          egg(t, x, 0.008, z, 0.05, 0.008, 0.042, 7, 3);
          for (const q of [-1, 0, 1]) egg(t, x + 0.062, 0.008, z + q * 0.035, 0.02, 0.007, 0.017, 5, 2);
        }
      },
      { gloss: 0.8, casts: false },
    );
    m.solidRound(0, 0, r * 1.05, h);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'helioarray',
  name: 'Smiling sun farm',
  w: 9.6,
  d: 8.6,
  h: 3.9,
  shape: 'round',
  floor: 'boards',
  paper: 'half',
  paint: {
    floor: 'birch',
    floor2: 'crust',
    wall: 'sky',
    wall2: 'sunflower',
    trim: 'snow',
    one: 'tomato',
    two: 'verdigris',
    three: 'blue',
    wood: 'larch',
  },
  says: [
    'Cloudy tomorrow. We’re opening a jar.',
    'The cats aren’t staff. They’ve just never left.',
    'Four hundred mirrors out there, and nobody’s checked their hair.',
    'Put the lid back on, you’re letting August out.',
    'Hot work, this. Sitting next to it.',
  ],
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.4, h: 2.4, c: 'tomato' },
    { kind: 'window', wall: 2, along: 0, w: 1.5, h: 1.9, up: 1.2 },
    { kind: 'window', wall: 4, along: 0, w: 1.5, h: 1.9, up: 1.2 },
    { kind: 'window', wall: 8, along: 0, w: 1.5, h: 1.9, up: 1.2 },
    { kind: 'window', wall: 10, along: 0, w: 1.5, h: 1.9, up: 1.2 },
  ],
  pieces: [
    { p: 'in_helioarray_sun', at: [0, 0, 0.4], o: { r: 0.85, h: 1.95 } },
    { p: 'in_helioarray_patch', at: [0, 0, 0.1], o: { r: 2.35, secs: 60 } },
    { p: 'in_helioarray_jars', wall: [7, 0], o: { n: 4 } },
    { p: 'in_helioarray_thermos', at: [-3.65, 0, 1.3], o: { h: 2.2 } },
    { p: 'in_helioarray_mirror', at: [2.6, 0, 2.9], deg: 10, o: { w: 1.15 } },
    { p: 'in_helioarray_deckchair', at: [-3.7, 0, -0.9], deg: -70, o: { a: 'one' } },
    { p: 'in_helioarray_deckchair', at: [-2.9, 0, -2.4], deg: -120, o: { a: 'three' } },
    { p: 'in_helioarray_cream', at: [0.95, 0, -2.75], deg: 12, o: { h: 1.45 } },
    { p: 'in_flowers', at: [3.8, 0, 0.2], o: { s: 4.5, c: 'sunflower' } },
    { p: 'in_helioarray_mirror', at: [3.3, 0, -2.0], deg: 120, o: { w: 0.95, skin: 'one' } },
  ],
};
export default room;
