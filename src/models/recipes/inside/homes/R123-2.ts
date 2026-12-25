import type { RoomRecipe } from '../../../../inside/recipe';
import { count, piece, size, skin, yes } from '../../../../inside/furniture';
import {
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
  round,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  TAU,
  rod,
  disc,
  laidOut,
  mat,
  lamp,
  eyes,
  barber,
  sheet,
} from './_terraces';

const RED = 'tomato';
/** The street comes in at the front door, at high tide. So does the traffic. */
export const canal = piece({
  id: 'in_r123_2_canal',
  name: 'Water by the door',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 4.4, 2, 10, 0.1), d: size('Depth', 1.5, 0.8, 3, 0.05), skin: skin('lagoon') },
  build(o, m) {
    const [w, d] = [o.w / 2, o.d / 2];
    m.part(o.skin, (t) => mat(t, -w, w, -d, d, 0.02), { gloss: 1, crease: 0, glow: 0.06 });
    m.part(
      'pool',
      (t) => {
        for (let i = 0; i < 12; i++) {
          const x = -w + 0.3 + ((i * 0.618) % 1) * (o.w - 0.6);
          const z = -d + 0.15 + ((i * 0.37) % 1) * (o.d - 0.3);
          laidOut(t, round(9, 0.24, x, z, 0.16), 0.024);
        }
      },
      flat,
    );
    for (let i = 0; i < 5; i++)
      m.move({ k: 'bob', way: [0.12, 0, 0], every: 1.6 + i * 0.2, phase: i * 0.21 }, () =>
        m.part(
          'ice',
          (t) =>
            laidOut(
              t,
              round(
                9,
                0.16,
                -w + 0.5 + (i * (o.w - 1)) / 4,
                -d + 0.25 + ((i * 0.43) % 1) * (o.d - 0.5),
                0.14,
              ),
              0.027,
            ),
          flat,
        ),
      );
    m.part(
      'snow',
      (t) => {
        soft(t, -w - 0.14, w + 0.14, 0, 0.1, d, d + 0.16, 0.02);
        soft(t, -w - 0.14, w + 0.14, 0, 0.1, -d - 0.12, -d, 0.02);
        for (const s of [-1, 1])
          soft(t, s * (w + 0.07) - 0.07, s * (w + 0.07) + 0.07, 0, 0.1, -d - 0.1, d + 0.14, 0.02);
      },
      { gloss: 0.4 },
    );
  },
});

/** The gondola is tied to the coat stand. The gondolier isn't tied to anything. */
export const gondola = piece({
  id: 'in_r123_2_gondola',
  name: 'Gondola with a gondolier',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { l: size('Length', 2.9, 2, 4, 0.1), skin: skin('black') },
  build(o, m) {
    const l = o.l / 2;
    m.solid(-l * 0.9, l * 0.9, -0.34, 0.34, 0.9);
    m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.1, 0], by: 0.05, every: 2.2 }, () =>
      m.move({ k: 'bob', way: [0, 0.03, 0], every: 1.7 }, () => {
        const N = 12;
        const at = (i: number) => {
          const u = (i / N) * 2 - 1;
          const q = Math.abs(u);
          return {
            x: u * l * 0.96,
            half: 0.34 * (1 - q * q * q * 0.94),
            top: 0.36 + q * q * q * 0.5,
            low: 0.03 + q * q * q * q * 0.62,
          };
        };
        m.part(
          o.skin,
          (t) => {
            for (let i = 0; i < N; i++) {
              const [a, b] = [at(i), at(i + 1)];
              for (const s of [-1, 1]) {
                facing(
                  t,
                  [
                    v(a.x, a.low, s * a.half * 0.55),
                    v(b.x, b.low, s * b.half * 0.55),
                    v(b.x, b.top, s * b.half),
                    v(a.x, a.top, s * a.half),
                  ],
                  [0, -0.2, s],
                );
                facing(
                  t,
                  [
                    v(a.x, a.low + 0.05, s * a.half * 0.5),
                    v(b.x, b.low + 0.05, s * b.half * 0.5),
                    v(b.x, b.top, s * b.half * 0.9),
                    v(a.x, a.top, s * a.half * 0.9),
                  ],
                  [0, 0.2, -s],
                );
                facing(
                  t,
                  [
                    v(a.x, a.top, s * a.half * 0.88),
                    v(b.x, b.top, s * b.half * 0.88),
                    v(b.x, b.top, s * b.half * 1.03),
                    v(a.x, a.top, s * a.half * 1.03),
                  ],
                  [0, 1, 0],
                );
              }
            }
          },
          { gloss: 0.9 },
        );
        m.part(
          'mahogany',
          (t) => {
            for (let i = 1; i < N - 1; i++) {
              const [a, b] = [at(i), at(i + 1)];
              facing(
                t,
                [
                  v(a.x, a.low + 0.08, -a.half * 0.62),
                  v(b.x, b.low + 0.08, -b.half * 0.62),
                  v(b.x, b.low + 0.08, b.half * 0.62),
                  v(a.x, a.low + 0.08, a.half * 0.62),
                ],
                [0, 1, 0],
              );
            }
          },
          satin,
        );
        m.part(
          'gold',
          (t) => {
            board(
              t,
              [
                p(-l * 0.95, 0.72),
                p(-l * 1.06, 0.92),
                p(-l * 1.08, 1.12),
                p(-l * 1.0, 1.24),
                p(-l * 0.92, 1.18),
                p(-l * 1.0, 1.08),
                p(-l * 0.98, 0.92),
                p(-l * 0.9, 0.78),
              ],
              -0.02,
              0.04,
              0.008,
            );
            for (let i = 0; i < 4; i++)
              box(t, -l * 0.98, -l * 0.98 + 0.14, 0.86 + i * 0.07, 0.89 + i * 0.07, -0.015, 0.015);
            pipe(
              t,
              [v(l * 0.94, 0.8, 0), v(l * 1.04, 1.0, 0), v(l * 1.0, 1.14, 0), v(l * 0.93, 1.08, 0)],
              [0.04, 0.03, 0.03, 0.02],
              6,
            );
            for (const s of [-1, 1])
              for (let i = 2; i < 11; i += 2) {
                const a = at(i);
                ball(t, a.x, a.top + 0.02, s * a.half * 0.96, 0.028, 1, 6, 4);
              }
          },
          shiny,
        );
        m.part(
          RED,
          (t) => {
            soft(t, -0.5, 0.06, 0.18, 0.36, -0.2, 0.2, 0.05);
            soft(t, -0.02, 0.14, 0.24, 0.72, -0.2, 0.2, 0.05);
          },
          matt,
        );
        m.place([-0.24, 0.36, 0], 'rest', 'sit', 90);
        m.toy(
          {
            name: 'gondolier',
            kind: 'once',
            secs: 4,
            sound: 'meow',
            says: [
              '“O sole MIAO…”',
              '“Miao-oh-oh-OHHH.” (He does requests. It’s that one.)',
              '“To the kitchen? Four fish.”',
              'He hasn’t undone the rope. Nobody likes to say.',
            ],
          },
          () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [l * 0.62, 0.42, 0], by: 0.12, every: 1.3 }, () =>
              m.at({ at: [l * 0.62, 0.42, 0], deg: 66 }, () => {
                m.part(
                  'coal',
                  (t) => {
                    for (const s of [-1, 1]) {
                      rod(t, v(s * 0.08, 0, 0), v(s * 0.075, 0.24, 0), 0.055, 7);
                    }
                    pipe(
                      t,
                      bend([0, 0.2, 0.1], [0.05, 0.05, 0.42], [0.1, 0.5, 0.4], 5),
                      [0.04, 0.036, 0.032, 0.028, 0.024, 0.014],
                      6,
                    );
                  },
                  matt,
                );
                for (let i = 0; i < 6; i++)
                  m.part(
                    i % 2 ? RED : 'snow',
                    (t) => {
                      const r = (y: number) => 0.165 - (y - 0.22) * 0.12;
                      const [y0, y1] = [0.2 + i * 0.06, 0.26 + i * 0.06];
                      lathe(t, [p(r(y0), y0), p(r(y1), y1)], 13);
                      if (i === 0) disc(t, 0, 0.2, 0, r(0.2), 13);
                    },
                    matt,
                  );
                m.part(
                  'coal',
                  (t) => {
                    ball(t, 0, 0.72, -0.01, 0.185, 0.9, 13, 7);
                    for (const s of [-1, 1]) lathe(t, [p(0.06, 0.83), p(0, 0.98)], 4, s * 0.11, 0);
                  },
                  matt,
                );
                m.part(
                  'snow',
                  (t) => {
                    ball(t, 0, 0.665, -0.13, 0.09, 0.75, 9, 5);
                  },
                  matt,
                );
                m.part('coral', (t) => ball(t, 0, 0.7, -0.215, 0.022, 0.8, 6, 3), shiny);
                eyes(m, 0, 0.765, -0.165, 0.07, 0.035);
                m.part(
                  'straw',
                  (t) => {
                    lathe(
                      t,
                      [
                        p(0.12, 0.86),
                        p(0.27, 0.86),
                        p(0.27, 0.885),
                        p(0.13, 0.9),
                        p(0.125, 0.98),
                        p(0, 0.99),
                      ],
                      15,
                    );
                  },
                  matt,
                );
                m.part(
                  RED,
                  (t) => {
                    lathe(t, [p(0.134, 0.9), p(0.13, 0.94)], 15);
                    for (const s of [-1, 1])
                      sheet(t, [
                        v(0.1, 0.9, 0.09),
                        v(0.13 + s * 0.05, 0.72, 0.18),
                        v(0.17 + s * 0.05, 0.73, 0.18),
                      ]);
                  },
                  flat,
                );
                m.move({ k: 'swing', axis: [1, 0, 0], at: [-0.24, 0.5, -0.05], by: 0.12, every: 1.4 }, () => {
                  m.part(
                    'coal',
                    (t) => {
                      for (const s of [-1, 1])
                        pipe(
                          t,
                          [
                            v(s * 0.13, 0.5, 0),
                            v(s * 0.17 - 0.06, 0.42, -0.12),
                            v(-0.22, s > 0 ? 0.4 : 0.56, -0.12),
                          ],
                          [0.045, 0.04, 0.045],
                          6,
                        );
                    },
                    matt,
                  );
                  m.part(
                    'oak',
                    (t) => {
                      rod(t, v(-0.24, 1.35, -0.1), v(-0.3, -0.36, -0.2), 0.02, 6);
                      board(
                        t,
                        [p(-0.36, -0.42), p(-0.22, -0.42), p(-0.25, 0.06), p(-0.33, 0.06)],
                        -0.22,
                        0.02,
                        0.005,
                      );
                    },
                    satin,
                  );
                });
              }),
            ),
        );
      }),
    );
  },
});

/** Moored to the coat stand. So far the coat stand has won. */
export const pole = piece({
  id: 'in_r123_2_pole',
  name: 'Striped pole',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    h: size('Height', 2.1, 1, 3.4, 0.05),
    a: skin(RED),
    coats: yes('Coats and a rope', false),
    lamp: yes('Lamp on top', false),
  },
  build(o, m) {
    const h = o.h;
    m.solidRound(0, 0, 0.16, h);
    barber(m, 0, 0, 0, h, 0.085, 'snow', o.a);
    m.part(
      'gold',
      (t) => {
        lathe(t, [p(0.1, h), p(0.13, h + 0.05), p(0.05, h + 0.1), p(0, h + 0.1)], 11);
        if (!o.lamp) ball(t, 0, h + 0.17, 0, 0.1, 1, 10, 6);
      },
      shiny,
    );
    if (o.lamp)
      lamp(
        m,
        {
          name: 'pole lamp',
          at: [0, h + 0.1, -0.4],
          c: 'amber',
          power: 1.5,
          reach: 5.2,
          says: ['Click. Low tide.', 'Buona sera.'],
        },
        () =>
          m.part(
            'rose',
            (t) => {
              lathe(
                t,
                [
                  p(0, h + 0.08),
                  p(0.13, h + 0.12),
                  p(0.19, h + 0.28),
                  p(0.14, h + 0.46),
                  p(0.05, h + 0.52),
                  p(0, h + 0.6),
                ],
                12,
              );
            },
            { glow: 0.8, casts: false },
          ),
      );
    if (o.coats) {
      m.part(
        'gold',
        (t) => {
          for (let i = 0; i < 4; i++) {
            const a = i * 1.57 + 0.4;
            pipe(
              t,
              [
                v(cos(a) * 0.07, h - 0.3, sin(a) * 0.07),
                v(cos(a) * 0.26, h - 0.3, sin(a) * 0.26),
                v(cos(a) * 0.3, h - 0.2, sin(a) * 0.3),
              ],
              0.018,
              5,
            );
          }
        },
        shiny,
      );
      m.part(
        'verdigris',
        (t) =>
          lathe(
            t,
            [p(0, h - 0.24), p(0.07, h - 0.28), p(0.15, h - 0.62), p(0.2, h - 1.1), p(0, h - 1.08)],
            11,
            0.26,
            0.12,
          ),
        matt,
      );
      m.part(
        'plum',
        (t) => {
          lathe(
            t,
            [p(0, h - 0.14), p(0.13, h - 0.16), p(0.24, h - 0.22), p(0.24, h - 0.24), p(0, h - 0.24)],
            12,
            -0.27,
            -0.12,
          );
        },
        matt,
      );
      m.part(
        'bread',
        (t) => {
          for (let i = 0; i < 3; i++)
            pipe(
              t,
              Array.from({ length: 13 }, (_, k) =>
                v(cos((k * TAU) / 12) * 0.11, 0.62 + i * 0.05, sin((k * TAU) / 12) * 0.11),
              ),
              0.026,
              5,
            );
        },
        matt,
      );
    }
  },
});

/** Planks from the front door to the dry part. One lifts. It's always the one with the post on it. */
export const jetty = piece({
  id: 'in_r123_2_jetty',
  name: 'Jetty',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { l: size('Length', 2.2, 1, 4, 0.05), w: size('Width', 1.4, 0.8, 2.4, 0.05) },
  build(o, m) {
    const [l, w] = [o.l / 2, o.w / 2];
    const n = Math.round(o.l / 0.2);
    for (const [c, k] of [
      ['larch', 0],
      ['oak', 1],
      ['crust', 2],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = k; i < n; i += 3) {
            const z = -l + (i * o.l) / n;
            soft(
              t,
              -w - ((i * 7) % 3) * 0.03,
              w + ((i * 5) % 3) * 0.03,
              0.03,
              0.085,
              z + 0.01,
              z + o.l / n - 0.01,
              0.008,
            );
          }
        },
        matt,
      );
    for (const s of [-1, 1]) barber(m, s * (w + 0.1), l - 0.35, 0, 0.75, 0.055, 'snow', 'blue');
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * (w + 0.1), 0.79, l - 0.35, 0.07, 1, 8, 5);
      },
      shiny,
    );
  },
});

/** They're for February. One of them can't wait. */
export const masks = piece({
  id: 'in_r123_2_masks',
  name: 'Masks',
  shelf: 'walls',
  zero: 'wall',
  params: {},
  build(_o, m) {
    const face = (x: number, y: number, k: number, c: string, d: string, of: number) =>
      m.at({ at: [x, y, 0], scale: k }, () => {
        const outline =
          of === 1
            ? [
                p(-0.3, 0.12),
                p(-0.2, 0.2),
                p(0, 0.14),
                p(0.2, 0.2),
                p(0.3, 0.12),
                p(0.26, -0.08),
                p(0.1, -0.13),
                p(0, -0.04),
                p(-0.1, -0.13),
                p(-0.26, -0.08),
              ]
            : Array.from({ length: 20 }, (_, i) => {
                const a = (i * TAU) / 20;
                return p(cos(a) * 0.2, sin(a) * 0.27 - 0.02);
              });
        m.part(
          c,
          (t) => {
            board(t, outline, -0.07, 0.06, 0.012);
            if (of === 2)
              pipe(t, [v(0, 0.02, -0.07), v(0, -0.05, -0.3), v(0, -0.16, -0.48)], [0.08, 0.055, 0.012], 8);
          },
          { gloss: 0.7 },
        );
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1])
              if (of !== 3 || s < 0)
                board(t, round(10, 0.05, s * (of === 1 ? 0.15 : 0.085), 0.045, 0.62), -0.08, 0.02);
          },
          flat,
        );
        m.part(
          d,
          (t) => {
            if (of === 1) {
              for (let i = 0; i < 7; i++) {
                const u = (i - 3) / 3;
                pipe(
                  t,
                  [
                    v(u * 0.17, 0.16, -0.05),
                    v(u * 0.3, 0.42, -0.07),
                    v(u * 0.42, 0.56 - Math.abs(u) * 0.1, -0.09),
                  ],
                  [0.02, 0.05, 0.012],
                  5,
                );
              }
            } else {
              for (const s of [-1, 1])
                board(
                  t,
                  [p(s * 0.085 - 0.05, -0.05), p(s * 0.085 + 0.05, -0.05), p(s * 0.085, -0.18)],
                  -0.082,
                  0.014,
                );
              board(t, round(9, 0.05, 0, -0.17, 0.55), -0.085, 0.02);
              pipe(
                t,
                Array.from({ length: 11 }, (_, i) => {
                  const a = 0.25 + (i * (Math.PI - 0.5)) / 10;
                  return v(cos(a) * 0.215, sin(a) * 0.285 - 0.02, -0.05);
                }),
                0.028,
                5,
              );
            }
          },
          satin,
        );
        if (of === 3)
          m.toy(
            {
              name: 'winking mask',
              kind: 'once',
              secs: 1.6,
              sound: 'chime',
              says: [
                '…Did you see that?',
                'It’s a MASK. It’s only a mask.',
                'Psst. It’s him in the boat. He ate the other fish.',
              ],
            },
            () =>
              m.move({ k: 'open', axis: [1, 0, 0], at: [0.085, 0.045, -0.085], by: 1.35, time: 0.18 }, () =>
                m.part('ink', (t) => board(t, round(10, 0.05, 0.085, 0.045, 0.62), -0.09, 0.02), flat),
              ),
          );
      });
    face(-0.62, 0.05, 1, 'gold', 'plum', 2);
    face(0, 0.12, 1.25, RED, 'verdigris', 1);
    face(0.66, 0.02, 1.05, 'snow', 'gold', 3);
  },
});

/** Pointed, twisted, and full of holes: that's how you know it's expensive. */
export const lace = piece({
  id: 'in_r123_2_lace',
  name: 'Lace-stone windows',
  shelf: 'walls',
  zero: 'wall',
  params: {
    n: count('Lights', 4, 2, 7),
    w: size('Width of each', 0.72, 0.5, 1.2, 0.02),
    h: size('Up to the point', 1.35, 0.8, 2.4, 0.05),
    skin: skin('snow'),
  },
  build(o, m) {
    const { n, w, h } = o;
    const full = n * w;
    const og = (x: number, r: number, k: number): P2[] => [
      p(x - r, h),
      p(x - r * 0.96, h + r * 0.45),
      p(x - r * 0.62, h + r * 0.98),
      p(x - r * 0.22, h + r * 1.3),
      p(x, h + r * 1.9 * k),
      p(x + r * 0.22, h + r * 1.3),
      p(x + r * 0.62, h + r * 0.98),
      p(x + r * 0.96, h + r * 0.45),
      p(x + r, h),
    ];
    m.part(
      o.skin,
      (t) => {
        soft(t, -full / 2 - 0.16, full / 2 + 0.16, -0.12, 0.02, -0.24, 0, 0.02);
        for (let i = 0; i <= n; i++) {
          const x = (i - n / 2) * w;
          drum(t, x, -0.09, 0.02, h, 0.045, 9);
          lathe(t, [p(0.045, h - 0.1), p(0.09, h - 0.02), p(0.09, h + 0.02), p(0, h + 0.02)], 9, x, -0.09);
        }
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * w;
          const [a, b] = [og(x, w / 2 - 0.05, 1), og(x, w / 2 + 0.01, 1.02)];
          for (let k = 0; k + 1 < a.length; k++) board(t, [a[k]!, b[k]!, b[k + 1]!, a[k + 1]!], -0.13, 0.1);
        }
        for (let i = 1; i < n; i++) {
          const x = (i - n / 2) * w;
          const y = h + w * 0.86;
          for (let k = 0; k < 4; k++) {
            const a = k * 1.5708 + 0.785;
            pipe(
              t,
              Array.from({ length: 9 }, (_, q) =>
                v(
                  x + cos(a) * 0.085 + cos((q * TAU) / 8) * 0.075,
                  y + sin(a) * 0.085 + sin((q * TAU) / 8) * 0.075,
                  -0.09,
                ),
              ),
              0.02,
              5,
            );
          }
          pipe(
            t,
            Array.from({ length: 17 }, (_, q) =>
              v(x + cos((q * TAU) / 16) * 0.2, y + sin((q * TAU) / 16) * 0.2, -0.09),
            ),
            0.026,
            5,
          );
        }
        soft(t, -full / 2 - 0.12, full / 2 + 0.12, h + w * 1.18, h + w * 1.3, -0.18, 0, 0.02);
      },
      { gloss: 0.4 },
    );
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < n; i++)
          ball(t, (i - (n - 1) / 2) * w, h + (w / 2 - 0.05) * 1.94, -0.12, 0.05, 1.2, 7, 4);
      },
      shiny,
    );
  },
});

/** A chandelier made of sweets, or it might be glass. Uncle has tried one. It's glass. */
export const glass = piece({
  id: 'in_r123_2_glass',
  name: 'Coloured-glass chandelier',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 1.0, 0.5, 2, 0.05), r: size('How big', 0.62, 0.4, 1.2, 0.02) },
  build(o, m) {
    const { drop, r } = o;
    const cs = ['flamingo', 'pool', 'butter', 'mintice', 'lavender', 'salmon'] as const;
    m.part(
      'gold',
      (t) => {
        rod(t, v(0, 0, 0), v(0, -drop + 0.3, 0), 0.012, 4);
      },
      shiny,
    );
    m.part(
      'rose',
      (t) =>
        lathe(
          t,
          [
            p(0, -drop - 0.2),
            p(0.06, -drop - 0.16),
            p(0.13, -drop - 0.02),
            p(0.06, -drop + 0.1),
            p(0.1, -drop + 0.2),
            p(0.02, -drop + 0.34),
            p(0, -drop + 0.34),
          ],
          12,
        ),
      { gloss: 1 },
    );
    cs.forEach((c, i) =>
      m.part(
        c,
        (t) => {
          const a = (i * TAU) / 6;
          const [x, z] = [cos(a), sin(a)];
          pipe(
            t,
            bend(
              [x * 0.08, -drop, z * 0.08],
              [x * r * 0.6, -drop - 0.34, z * r * 0.6],
              [x * r, -drop + 0.06, z * r],
              6,
            ),
            0.024,
            6,
          );
          lathe(
            t,
            [p(0.02, -drop + 0.05), p(0.1, -drop + 0.1), p(0.12, -drop + 0.13), p(0, -drop + 0.1)],
            9,
            x * r,
            z * r,
          );
          pipe(
            t,
            bend(
              [x * 0.05, -drop + 0.2, z * 0.05],
              [x * r * 0.4, -drop + 0.66, z * r * 0.4],
              [x * r * 0.62, -drop + 0.3, z * r * 0.62],
              5,
            ),
            [0.03, 0.026, 0.022, 0.016, 0.012, 0.03],
            5,
          );
          ball(t, x * r, -drop - 0.03, z * r, 0.035, 1.6, 6, 4);
        },
        { gloss: 1, glow: 0.12 },
      ),
    );
    lamp(
      m,
      {
        name: 'chandelier',
        at: [0, -drop - 0.3, -0.1],
        c: 'bulb',
        power: 1.6,
        reach: 6,
        says: ['Tinkle. Don’t sneeze.', 'It’s all glass. Nobody’s allowed a ball in here.'],
      },
      () =>
        m.part(
          'flame',
          (t) => {
            for (let i = 0; i < 6; i++) {
              const a = (i * TAU) / 6;
              lathe(
                t,
                [p(0, -drop + 0.12), p(0.035, -drop + 0.18), p(0, -drop + 0.3)],
                7,
                cos(a) * r,
                sin(a) * r,
              );
            }
          },
          lit,
        ),
    );
  },
});

/** In gold, for parties. */
export const wellies = piece({
  id: 'in_r123_2_wellies',
  name: 'Gold wellingtons',
  shelf: 'storage',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    const pair = (x: number, k: number, c: string) =>
      m.at({ at: [x, 0, 0], scale: k }, () => {
        for (const s of [-1, 1]) {
          m.part(
            c,
            (t) => {
              pipe(t, [v(s * 0.11, 0.05, -0.18), v(s * 0.11, 0.06, 0)], [0.07, 0.08], 9);
              lathe(
                t,
                [
                  p(0.085, 0.0),
                  p(0.08, 0.2),
                  p(0.1, 0.42),
                  p(0.112, 0.42),
                  p(0.112, 0.46),
                  p(0.085, 0.46),
                  p(0.07, 0.3),
                ],
                11,
                s * 0.11,
                0.02,
              );
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              disc(t, s * 0.11, 0.33, 0.02, 0.088, 10);
              soft(t, s * 0.11 - 0.08, s * 0.11 + 0.08, 0, 0.025, -0.25, 0.1, 0.01);
            },
            flat,
          );
        }
      });
    pair(-0.3, 1, 'gold');
    pair(0.16, 0.75, 'gold');
    pair(0.5, 0.5, RED);
    m.toy(
      {
        name: 'fish in a wellington',
        kind: 'once',
        secs: 2.4,
        sound: 'splash',
        then: [['splash', 1.2]],
        says: [
          'Flop! Wrong boot. Flop!',
          'It was a very high tide.',
          'That’s the good pair. That’s also the aquarium.',
        ],
      },
      () =>
        // Over to the smallest boot, which she doesn't fit; and home.
        m.move({ k: 'bob', way: [0.95, 0, 0], every: 2.4 }, () =>
          m.move({ k: 'bob', way: [0, 0.85, 0], every: 1.2 }, () =>
            m.at({ at: [-0.41, 0.42, 0.02], lean: 80, scale: 2.4 }, () => {
              m.part(
                'marigold',
                (t) => {
                  pipe(t, [v(0, 0, -0.1), v(0, 0, 0), v(0, 0, 0.09)], [0.02, 0.05, 0.015], 7);
                  for (const s of [-1, 1])
                    sheet(t, [v(0, 0, 0.08), v(0, s * 0.06, 0.16), v(0, s * 0.02, 0.14)]);
                },
                shiny,
              );
            }),
          ),
        ),
    );
  },
});

/** The Venetian flats. The hall's a bit wet. The hall's always a bit wet. */
const room: RoomRecipe = {
  v: 1,
  id: 'R123-2',
  name: 'Venetian flats',
  w: 9.4,
  d: 6.6,
  h: 3.6,
  floor: 'tiles',
  dim: 0.42,
  paint: { floor: 'cream2', floor2: 'biscuit', wood: 'mahogany', trim: 'snow', wall: 'rose' },
  openings: [
    { kind: 'door', wall: 'front', along: -1.7, w: 1.6, h: 2.5, top: 'round', c: 'pine' },
    { kind: 'window', wall: 'back', along: 0.2, w: 2.86, h: 2.0, up: 1.0, bars: 'none' },
    { kind: 'window', wall: 'left', along: 0.6, w: 1.0, h: 1.7, up: 1.05, top: 'arch' },
  ],
  pieces: [
    { p: 'in_r123_2_lace', wall: ['back', 0.2, 1.0], o: { n: 4, w: 0.72, h: 1.3 } },
    { p: 'in_r123_2_masks', wall: ['back', -2.9, 2.35] },
    { p: 'in_r123_2_canal', at: [-0.95, 0, -1.85], o: { w: 6.9, d: 1.8 } },
    { p: 'in_r123_2_gondola', at: [0.8, 0, -1.8], deg: 3 },
    { p: 'in_r123_2_jetty', at: [-1.7, 0, -2.05], o: { l: 2.4, w: 1.4 } },
    { p: 'in_r123_2_pole', at: [0.95, 0, -0.62], o: { h: 1.9, coats: true } },
    { p: 'in_r123_2_pole', at: [-3.1, 0, -0.62], o: { h: 1.7, a: 'blue', lamp: true } },
    { p: 'in_r123_2_glass', at: [0.55, 0, 1.75], o: { drop: 1.0 } },
    { p: 'in_sofa', at: [0.3, 0, 2.35], deg: 0, o: { w: 1.9, skin: 'plum', pillow: 'gold' } },
    { p: 'in_rug', at: [0.3, 0, 1.1], o: { w: 2.3, d: 1.2, kind: 'border', a: 'plum', b: 'gold' } },
    { p: 'in_r123_2_pole', at: [-1.55, 0, 2.7], o: { h: 1.75, lamp: true } },
    { p: 'in_r123_2_wellies', at: [3.5, 0, -2.75], deg: 180 },
    { p: 'in_counter', wall: ['left', 0.9], o: { w: 2, skin: 'verdigris', has: 'both', top: 'snow' } },
    { p: 'in_terrace_sconce', wall: ['left', -1.0, 1.85], o: { kind: 'candles', arm: 'gold' } },
    { nook: 'pet', at: [2.3, 0, 1.75], deg: 20 },
    { nook: 'table', at: [2.55, 0, 0.1] },
    {
      p: 'in_bed',
      at: [-3.7, 0, 2.4],
      deg: -90,
      o: { w: 1.5, l: 1.9, quilt: 'plum', pattern: 'stripes', head: 'round', skin: 'gold' },
    },
    { nook: 'bed', wall: ['right', -0.15] },
    { p: 'in_doormat', at: [-1.7, 0.085, -2.9], o: { skin: 'tomato' } },
  ],
};
export default room;
