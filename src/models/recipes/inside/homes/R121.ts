import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin, yes } from '../../../../inside/furniture';
import {
  outward,
  ball,
  bend,
  board,
  box,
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
  star,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  TAU,
  rod,
  around,
  laidOut,
  ring,
  lamp,
  eyes,
  roundWalls,
} from './_terraces';

/** The crescent's own wall: a navy skirt, a gold line, a white pillar at every corner, and a swag that nobody dusts. */
export const panel = piece({
  id: 'in_r121_panel',
  name: 'Crescent panelling',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 2, 0.4, 5, 0.01),
    h: size('Height', 3.4, 2, 5, 0.05),
    skin: skin('navy'),
    swag: yes('Swag', true),
  },
  build(o, m) {
    const w = o.w / 2 + 0.01;
    m.part(o.skin, (t) => box(t, -w, w, 0, 0.86, -0.016, 0, ['z+', 'y-']), { ...flat, gloss: 0.2 });
    m.part(
      `${o.skin}+`,
      (t) => {
        const n = Math.max(1, Math.round(o.w / 0.8));
        for (let i = 0; i < n; i++) {
          const x = -o.w / 2 + ((i + 0.5) * o.w) / n;
          const k = o.w / n / 2 - 0.09;
          for (const [a, b, c, d] of [
            [x - k, x + k, 0.68, 0.705],
            [x - k, x + k, 0.2, 0.225],
            [x - k, x - k + 0.025, 0.2, 0.705],
            [x + k - 0.025, x + k, 0.2, 0.705],
          ] as const)
            box(t, a, b, c, d, -0.024, -0.01, ['z+']);
        }
      },
      flat,
    );
    m.part(
      'gold',
      (t) => {
        box(t, -w, w, 0.86, 0.9, -0.04, 0, ['z+']);
        box(t, -w, w, o.h - 0.32, o.h - 0.28, -0.05, 0, ['z+']);
        if (o.swag)
          pipe(
            t,
            bend([-w * 0.72, o.h - 0.36, -0.04], [0, o.h - 0.86, -0.08], [w * 0.72, o.h - 0.36, -0.04], 8),
            [0.012, 0.026, 0.036, 0.042, 0.046, 0.042, 0.036, 0.026, 0.012],
            6,
          );
      },
      satin,
    );
    m.part(
      'snow',
      (t) => {
        // Half a pillar each side: the next wall has the other half.
        for (const s of [-1, 1]) {
          soft(t, s * w - 0.11, s * w + 0.11, 0, o.h - 0.32, -0.1, 0, 0.03);
          soft(t, s * w - 0.15, s * w + 0.15, o.h - 0.5, o.h - 0.32, -0.14, 0, 0.015);
          soft(t, s * w - 0.15, s * w + 0.15, 0, 0.14, -0.14, 0, 0.015);
        }
        box(t, -w, w, o.h - 0.28, o.h - 0.02, -0.1, 0, ['z+']);
      },
      { gloss: 0.4 },
    );
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) if (o.swag) ball(t, s * w * 0.72, o.h - 0.36, -0.05, 0.045, 1, 8, 4);
      },
      shiny,
    );
  },
});

/** Twelve of these. They have never once been all sat on at the same time. */
export const chair = piece({
  id: 'in_r121_chair',
  name: 'Matching chair',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('navy'), frame: skin('gold', 'Frame') },
  build(o, m) {
    m.solid(-0.22, 0.22, -0.22, 0.24, 0.9);
    m.part(
      o.frame,
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * 0.19, 0, -0.19), v(s * 0.17, 0.42, -0.17), 0.018, 4);
          rod(t, v(s * 0.19, 0, 0.21), v(s * 0.16, 0.62, 0.19), 0.018, 4);
        }
        board(t, round(12, 0.2, 0, 0.82, 1.12), 0.19, 0.035, 0.01);
      },
      shiny,
    );
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.21, 0.21, 0.41, 0.49, -0.21, 0.2, 0.035);
        board(t, round(11, 0.155, 0, 0.82, 1.12), 0.17, 0.03, 0.01);
      },
      matt,
    );
    m.place([0, 0.47, -0.02], 'rest', 'sit');
  },
});

/** The tea trolley, which has rails, and right of way. */
export const trolley = piece({
  id: 'in_r121_trolley',
  name: 'Tea trolley on rails',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('Round', 1.7, 1, 4, 0.05), skin: skin('gold') },
  build(o, m) {
    const { r } = o;
    m.part(
      'oak',
      (t) => {
        for (let i = 0; i < 36; i++) {
          const a = (i * TAU) / 36;
          const [c, s] = [cos(a), sin(a)];
          const at = (R: number, q: number): V3 => v(c * R - s * q, 0.012, s * R + c * q);
          facing(
            t,
            [at(r - 0.27, -0.05), at(r + 0.27, -0.05), at(r + 0.27, 0.05), at(r - 0.27, 0.05)],
            [0, 1, 0],
          );
        }
      },
      flat,
    );
    m.part(
      'gold',
      (t) => {
        for (const q of [-0.17, 0.17]) {
          ring(t, 0, 0.032, 0, r + q - 0.016, r + q + 0.016, 40);
        }
      },
      { ...flat, gloss: 1 },
    );
    m.solid(r - 0.28, r + 0.28, -0.42, 0.42, 0.8);
    m.toy(
      {
        name: 'tea trolley',
        kind: 'once',
        secs: 8,
        sound: 'steam',
        says: [
          'Ding! All change for scones.',
          'Calling at: Aunt, Other Aunt, The Vicar, and Sugar.',
          'Kindly keep your slippers off the line.',
          'It’s four o’clock. It’s always four o’clock, on this line.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: -0.125 }, () =>
          m.at({ at: [r, 0, 0] }, () => {
            m.part(
              'ink',
              (t) => {
                for (const x of [-0.17, 0.17])
                  for (const z of [-0.28, 0.28]) {
                    const q: Tris = [];
                    drum(q, 0, 0, -0.025, 0.025, 0.085, 11);
                    outward(t, (r) => {
                      for (let i = 0; i < q.length; i += 3)
                        r.push(q[i + 1]! + x, q[i]! + 0.115, q[i + 2]! + z);
                    });
                  }
              },
              satin,
            );
            m.part(
              o.skin,
              (t) => {
                for (const y of [0.2, 0.62]) soft(t, -0.24, 0.24, y, y + 0.035, -0.42, 0.42, 0.012);
                for (const x of [-0.21, 0.21])
                  for (const z of [-0.39, 0.39]) rod(t, v(x, 0.12, z), v(x, 0.8, z), 0.016, 5);
                for (const z of [-0.39, 0.39]) rod(t, v(-0.21, 0.8, z), v(0.21, 0.8, z), 0.016, 5);
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                ball(t, 0, 0.77, -0.22, 0.12, 0.88, 12, 6);
                pipe(
                  t,
                  [v(0.0, 0.75, -0.31), v(0.0, 0.8, -0.4), v(0.0, 0.88, -0.43)],
                  [0.04, 0.026, 0.02],
                  6,
                );
                pipe(t, bend([0, 0.82, -0.12], [0, 0.82, 0.02], [0, 0.72, -0.1], 5), 0.014, 5);
                for (const [x, z] of [
                  [-0.12, 0.02],
                  [0.12, 0.05],
                ] as const)
                  lathe(t, [p(0, 0.66), p(0.03, 0.66), p(0.05, 0.73), p(0, 0.72)], 9, x, z);
                for (const [y, R] of [
                  [0.66, 0.15],
                  [0.8, 0.1],
                ] as const)
                  drum(t, 0, 0.26, y, y + 0.015, R, 14, 0.004);
                rod(t, v(0, 0.66, 0.26), v(0, 0.92, 0.26), 0.009, 5);
                drum(t, 0, 0.05, 0.24, 0.26, 0.17, 14, 0.004);
              },
              shiny,
            );
            m.part(
              'navy',
              (t) => {
                lathe(t, [p(0.122, 0.75), p(0.124, 0.78), p(0.12, 0.8)], 12, 0, -0.22);
                ball(t, 0, 0.89, -0.22, 0.025, 1, 6, 4);
              },
              shiny,
            );
            m.part(
              'flamingo',
              (t) => {
                for (let i = 0; i < 7; i++) {
                  const a = i * 0.9;
                  ball(t, cos(a) * 0.1, 0.7, 0.26 + sin(a) * 0.1, 0.034, 0.8, 6, 3);
                }
                ball(t, 0, 0.31, 0.05, 0.13, 0.7, 11, 4);
              },
              satin,
            );
            m.part(
              'cream2',
              (t) => {
                for (let i = 0; i < 4; i++) {
                  const a = i * 1.57;
                  ball(t, cos(a) * 0.06, 0.84, 0.26 + sin(a) * 0.06, 0.03, 0.8, 6, 3);
                }
                lathe(t, [p(0.13, 0.3), p(0.1, 0.39), p(0, 0.41)], 11, 0, 0.05);
              },
              satin,
            );
            m.part(
              'tomato',
              (t) => {
                ball(t, 0, 0.42, 0.05, 0.026, 1, 6, 4);
                ball(t, 0, 0.94, 0.26, 0.026, 1, 6, 4);
              },
              shiny,
            );
          }),
        ),
    );
  },
});

/** Grandfather. He has the hat, he has the moustache, and he has opinions about the time. */
export const grandfather = piece({
  id: 'in_r121_clock',
  name: 'Grandfather, who is a clock',
  shelf: 'show',
  zero: 'back',
  params: { skin: skin('mahogany') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.36, 0.36, 0, 0.42, -0.42, 0, 0.03);
        soft(t, -0.27, 0.27, 0.4, 1.5, -0.36, 0, 0.02);
        soft(t, -0.4, 0.4, 1.46, 2.14, -0.44, 0, 0.05);
      },
      { gloss: 0.7 },
    );
    m.part(
      `${o.skin}+`,
      (t) => {
        soft(t, -0.4, 0.4, 0.4, 0.46, -0.44, 0, 0.012);
        soft(t, -0.43, 0.43, 1.42, 1.48, -0.47, 0, 0.012);
      },
      { gloss: 0.7 },
    );
    m.part('ink', (t) => box(t, -0.17, 0.17, 0.56, 1.36, -0.365, -0.34, ['z+', 'x-', 'x+', 'y-', 'y+']), {
      gloss: 1,
    });
    m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.36, -0.37], by: 0.13, every: 2 }, () =>
      m.part(
        'gold',
        (t) => {
          rod(t, v(0, 1.36, -0.375), v(0, 0.78, -0.375), 0.01, 4);
          board(t, round(16, 0.09, 0, 0.72), -0.39, 0.02, 0.005);
        },
        shiny,
      ),
    );
    m.toy(
      {
        name: 'grandfather',
        kind: 'once',
        secs: 2.6,
        sound: 'gong',
        says: [
          '“Good afternoon.” Bong.',
          '“In my day it was half past.”',
          'He’s never wrong. He’s been early.',
          '“Harrumph.” (That’s a quarter.)',
        ],
      },
      () => {
        m.part('ivory', (t) => board(t, round(24, 0.29, 0, 1.8), -0.46, 0.03, 0.006), { gloss: 0.3 });
        m.part(
          'gold',
          (t) => {
            pipe(
              t,
              Array.from({ length: 23 }, (_, i) => {
                const a = (i * TAU) / 22;
                return v(cos(a) * 0.29, 1.8 + sin(a) * 0.29, -0.455);
              }),
              0.024,
              5,
            );
          },
          shiny,
        );
        m.part(
          'ink',
          (t) =>
            around(12, (_, c, s, i) => {
              if (i !== 9)
                rod(
                  t,
                  v(c * 0.225, 1.8 + s * 0.225, -0.462),
                  v(c * 0.26, 1.8 + s * 0.26, -0.462),
                  i % 3 ? 0.006 : 0.012,
                  3,
                );
            }),
          flat,
        );
        for (const [of, l, w] of [
          ['hour', 0.13, 0.02],
          ['minute', 0.2, 0.014],
        ] as const)
          m.move(
            { k: 'hand', axis: [0, 0, 1], at: [0, 1.8, 0], of },
            () =>
              m.part(
                'ink',
                (t) =>
                  board(
                    t,
                    [p(-w, 1.78), p(w, 1.78), p(w * 0.5, 1.8 + l), p(-w * 0.5, 1.8 + l)],
                    of === 'hour' ? -0.475 : -0.482,
                    0.006,
                  ),
                flat,
              ),
            false,
          );
        eyes(m, 0, 1.87, -0.475, 0.085, 0.034);
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.73, 0], by: 0.12, every: 0.5 }, () =>
          m.part(
            'mist',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  [
                    v(0, 1.735, -0.5),
                    v(s * 0.09, 1.7, -0.505),
                    v(s * 0.18, 1.72, -0.5),
                    v(s * 0.245, 1.79, -0.49),
                  ],
                  [0.032, 0.042, 0.032, 0.005],
                  6,
                );
            },
            matt,
          ),
        );
        m.move({ k: 'open', way: [0, 0.24, 0], time: 0.3 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 2.16, 0], by: 0.12, every: 1.3 }, () =>
            m.at({ at: [0.02, 2.13, -0.22], tip: -5 }, () => {
              m.part(
                'black',
                (t) => {
                  lathe(
                    t,
                    [
                      p(0, 0),
                      p(0.36, 0.0),
                      p(0.37, 0.03),
                      p(0.23, 0.04),
                      p(0.215, 0.4),
                      p(0.245, 0.45),
                      p(0, 0.46),
                    ],
                    18,
                  );
                },
                { gloss: 0.8 },
              );
              m.part('tomato', (t) => lathe(t, [p(0.232, 0.045), p(0.226, 0.13)], 18), matt);
            }),
          ),
        );
      },
    );
  },
});

/** A chandelier, for twelve. Count them. */
export const chandelier = piece({
  id: 'in_r121_chandelier',
  name: 'Chandelier with one too many',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 0.9, 0.4, 2, 0.05), r: size('How big', 0.75, 0.4, 1.4, 0.05) },
  build(o, m) {
    const { drop, r } = o;
    m.part(
      'gold',
      (t) => {
        rod(t, v(0, 0, 0), v(0, -drop + 0.3, 0), 0.012, 4);
        lathe(
          t,
          [
            p(0, -drop - 0.22),
            p(0.05, -drop - 0.18),
            p(0.09, -drop - 0.06),
            p(0.04, -drop + 0.04),
            p(0.07, -drop + 0.16),
            p(0.02, -drop + 0.3),
            p(0, -drop + 0.32),
          ],
          11,
        );
        around(12, (_, c, s, i) => {
          const R = i % 2 ? r : r * 0.62;
          const y = -drop + (i % 2 ? 0.02 : 0.2);
          pipe(
            t,
            [
              v(c * 0.05, -drop + 0.02, s * 0.05),
              v(c * R * 0.55, y - 0.14, s * R * 0.55),
              v(c * R, y, s * R),
            ],
            [0.018, 0.015, 0.012],
            4,
          );
          drum(t, c * R, s * R, y, y + 0.02, 0.05, 8, 0.005);
        });
      },
      shiny,
    );
    lamp(
      m,
      {
        name: 'chandelier',
        at: [0, -drop - 0.25, -0.1],
        c: 'bulb',
        power: 1.7,
        reach: 6.4,
        says: [
          'Twelve candles. Ten, eleven, twelve…',
          'It’s crystal. It’s mostly crystal. That one’s a marble.',
        ],
      },
      () => {
        const at = (i: number): V3 => {
          const a = (i * TAU) / 12;
          const R = i % 2 ? r : r * 0.62;
          return v(cos(a) * R, -drop + (i % 2 ? 0.04 : 0.22), sin(a) * R);
        };
        m.part(
          'ivory',
          (t) => {
            for (let i = 0; i < 12; i++) {
              const [x, y, z] = at(i);
              rod(t, v(x, y, z), v(x, y + 0.13, z), 0.02, 6);
            }
          },
          { glow: 0.2 },
        );
        m.part(
          'flame',
          (t) => {
            for (let i = 0; i < 12; i++) {
              const [x, y, z] = at(i);
              lathe(t, [p(0, y + 0.13), p(0.024, y + 0.165), p(0, y + 0.24)], 6, x, z);
            }
          },
          lit,
        );
      },
    );
    m.part(
      'ice',
      (t) =>
        around(12, (_, c, s, i) => {
          const R = i % 2 ? r : r * 0.62;
          const y = -drop + (i % 2 ? 0.0 : 0.18);
          ball(t, c * R, y - 0.05, s * R, 0.026, 1.6, 5, 3);
          ball(t, c * R * 0.55, y - 0.2, s * R * 0.55, 0.024, 1.6, 5, 3);
        }),
      { gloss: 1 },
    );
    // The thirteenth. He wasn't asked.
    m.at({ at: [0.1, -drop - 0.13, -r * 0.78] }, () =>
      m.toy(
        {
          name: 'thirteenth candle',
          kind: 'once',
          secs: 2.6,
          sound: 'squeak',
          says: [
            '“Shh. Nobody’s counted.”',
            'Thirteen. We don’t talk about thirteen.',
            '“I’m with the band.”',
          ],
        },
        () => {
          m.part(
            'gold-',
            (t) =>
              pipe(
                t,
                [v(-0.08, 0.04, r * 0.7), v(0.02, -0.08, r * 0.3), v(0, 0, 0)],
                [0.012, 0.012, 0.012],
                4,
              ),
            shiny,
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.35, every: 0.7 }, () => {
            m.part(
              'coral',
              (t) => {
                rod(t, v(0, 0, 0), v(0, 0.26, 0), 0.052, 9);
              },
              satin,
            );
            eyes(m, 0, 0.18, -0.045, 0.026, 0.018);
            m.part('flame', (t) => lathe(t, [p(0, 0.26), p(0.045, 0.33), p(0, 0.46)], 8), {
              glow: 1,
              casts: false,
            });
          });
        },
      ),
    );
  },
});

/** A harp, because of course. */
export const harp = piece({
  id: 'in_r121_harp',
  name: 'Harp',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.solid(-0.2, 0.2, -0.45, 0.5, 1.4);
    m.toy(
      {
        name: 'harp',
        kind: 'once',
        secs: 2.6,
        sound: 'musicbox',
        says: [
          'Plinggg. Ooh, very heavenly.',
          'It was meant to be a coat stand.',
          'Plong. That one’s an elastic band.',
        ],
      },
      () => {
        m.part(
          'gold',
          (t) => {
            rod(t, v(0, 0.12, -0.38), v(0, 1.62, -0.42), 0.045, 8);
            pipe(
              t,
              [v(0, 1.62, -0.42), v(0, 1.72, -0.2), v(0, 1.44, 0.1), v(0, 1.36, 0.36), v(0, 1.44, 0.5)],
              [0.06, 0.06, 0.055, 0.06, 0.05],
              7,
            );
            pipe(t, [v(0, 1.4, 0.48), v(0, 0.8, 0.16), v(0, 0.14, -0.2)], [0.06, 0.09, 0.12], 8);
            ball(t, 0, 1.68, -0.44, 0.09, 1, 9, 5);
            soft(t, -0.17, 0.17, 0, 0.13, -0.5, 0.0, 0.03);
          },
          shiny,
        );
        for (let i = 0; i < 9; i++) {
          const k = i / 8;
          const z = -0.3 + k * 0.62;
          m.move({ k: 'bob', way: [0.03, 0, 0], every: 0.09 + i * 0.01, phase: k }, () =>
            m.part(
              i % 3 ? 'snow' : 'tomato',
              (t) => rod(t, v(0, 0.34 + k * 0.72, z), v(0, 1.66 - k * 0.24, z), 0.006, 3),
              flat,
            ),
          );
        }
      },
    );
  },
});

/** The floor's one ornament. */
export const starRug = piece({
  id: 'in_r121_star',
  name: 'Star in the floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1.2, 0.5, 3, 0.05), a: skin('navy'), b: skin('gold') },
  build(o, m) {
    const lay = (q: readonly P2[], y: number, c: string) =>
      m.part(c, (t) => laidOut(t, q, y), { ...flat, gloss: 0.4 });
    lay(round(30, o.r), 0.008, o.a);
    lay(round(30, o.r * 0.93), 0.0095, 'snow');
    lay(round(30, o.r * 0.89), 0.011, o.a);
    lay(star(8, o.r * 0.84, o.r * 0.34), 0.0125, o.b);
    lay(star(8, o.r * 0.5, o.r * 0.24, 0, 0, 0.39), 0.014, 'cream2');
  },
});

const [W, D] = [9.8, 6.8];
/** Where the twelve stand: along the back of the curve, facing in, as if somebody were about to begin. */
const TWELVE = Array.from({ length: 12 }, (_, i) => {
  const a = rad(40 + (i * 94) / 11);
  const [x, z] = [cos(a) * (W / 2 - 0.72), sin(a) * (D / 2 - 0.72)];
  return {
    x: Math.round(x * 100) / 100,
    z: Math.round(z * 100) / 100,
    deg: Math.round((50 - (i * 94) / 11) * 0.85),
  };
});
const WINDOWS = [5, 6, 7, 8, 9];
/** The white crescent: everything in it is a set, except the candle. */
const room: RoomRecipe = {
  v: 1,
  id: 'R121',
  name: 'White crescent',
  w: W,
  d: D,
  h: 3.6,
  shape: 'round',
  floor: 'check',
  dim: 0.42,
  paint: { floor: 'snow', floor2: 'powder', wood: 'mahogany', trim: 'snow', wall: 'snow' },
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.4, h: 2.4, c: 'navy' },
    ...WINDOWS.filter((i) => i !== 9).map((wall) => ({
      kind: 'window' as const,
      wall,
      along: 0,
      w: 0.95,
      h: 1.75,
      up: 1.05,
      top: 'arch' as const,
      bars: 'grid' as const,
    })),
  ],
  pieces: [
    ...roundWalls(W, D).map(({ i, l }) => ({
      p: 'in_r121_panel',
      wall: [i, 0, 0] as [number, number, number],
      o: { w: Math.round(l * 100) / 100, h: 3.6, swag: !WINDOWS.includes(i) || i === 9 },
    })),
    { p: 'in_r121_star', at: [-0.1, 0, 0.1], o: { r: 1.25 } },
    { p: 'in_r121_trolley', at: [-0.1, 0, 0.1], deg: 60, o: { r: 1.62 } },
    ...TWELVE.map(({ x, z, deg }) => ({
      p: 'in_r121_chair',
      at: [x, 0, z] as [number, number, number],
      deg,
    })),
    { p: 'in_r121_clock', wall: [10, 0.25] },
    { p: 'in_r121_chandelier', at: [-0.1, 0, 0.9], o: { drop: 0.75, r: 0.75 } },
    { p: 'in_r121_harp', at: [-0.1, 0, 0.35], deg: 60 },
    { p: 'in_counter', wall: [11, 0], o: { w: 1.7, skin: 'navy', has: 'both' } },
    { p: 'in_terrace_sconce', wall: [4, 0, 2.0], o: { kind: 'candles', arm: 'gold' } },
    { p: 'in_terrace_sconce', wall: [11, 0, 2.0], o: { kind: 'candles', arm: 'gold' } },
    { nook: 'pet', at: [-1.5, 0, -2.3], deg: 20 },
    { nook: 'table', at: [2.55, 0, -1.55], deg: 20 },
    {
      p: 'in_bed',
      at: [-3.85, 0, 0.85],
      deg: -90,
      o: { w: 1.5, l: 1.9, quilt: 'navy', pattern: 'stripes', head: 'round', skin: 'gold' },
    },
    { nook: 'bed', wall: [2, 0.25] },
    { p: 'in_doormat', at: [0, 0, -2.95], o: { skin: 'navy' } },
  ],
};
export default room;
