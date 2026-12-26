import { count, piece, pick, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
import {
  ball,
  bend,
  board,
  cos,
  dome,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { cord, knob } from '../../../kit/shelves/insidePull';
import { around, disc, eyes, facing2, flat, matt, mouse, satin, shiny, splat, tillOn } from './_folk';

/** The florist: under the glass, on the lawn, up to the knees in it and well over the head. */

type Bloom = 'sunflower' | 'tulip' | 'daisy' | 'poppy' | 'bell';
/** A flower’s head, about 0.5 across, looking up; its zero where the stalk ends. */
function head(m: RoomMaker, k: Bloom, c: string, s = 1): void {
  m.at({ scale: s }, () => {
    if (k === 'tulip') {
      m.part(
        c,
        (t) => {
          lathe(t, [p(0, -0.02), p(0.13, 0.03), p(0.2, 0.16), p(0.18, 0.3), p(0.13, 0.38)], 12);
          lathe(t, [p(0.11, 0.36), p(0.15, 0.24), p(0, 0.1)], 10);
          around(6, (a, b) =>
            facing2(t, [
              v(a * 0.17 - b * 0.1, 0.29, b * 0.17 + a * 0.1),
              v(a * 0.17 + b * 0.1, 0.29, b * 0.17 - a * 0.1),
              v(a * 0.15, 0.52, b * 0.15),
            ]),
          );
        },
        satin,
      );
    } else if (k === 'bell') {
      m.part(
        c,
        (t) => {
          lathe(t, [p(0.24, -0.3), p(0.15, -0.2), p(0.13, -0.06), p(0.05, 0.03), p(0, 0.04)], 12);
          lathe(t, [p(0, -0.05), p(0.11, -0.09), p(0.13, -0.2), p(0.23, -0.3)], 12);
        },
        satin,
      );
      m.part(
        'sunflower',
        (t) => {
          pipe(t, [v(0, -0.06, 0), v(0, -0.31, 0)], 0.018, 5);
          ball(t, 0, -0.32, 0, 0.045, 1, 7, 4);
        },
        shiny,
      );
    } else if (k === 'poppy') {
      m.part(
        c,
        (t) => {
          lathe(t, [p(0, -0.02), p(0.16, 0.05), p(0.33, 0.2)], 11);
          lathe(t, [p(0.33, 0.2), p(0.16, 0.08), p(0, 0.02)], 11);
        },
        { gloss: 0.4, crease: 0 },
      );
      m.part(
        'ink',
        (t) => {
          ball(t, 0, 0.08, 0, 0.07, 1, 8, 4);
          around(8, (a, b) => ball(t, a * 0.12, 0.13, b * 0.12, 0.018, 1, 4, 3));
        },
        matt,
      );
    } else {
      const n = k === 'sunflower' ? 13 : 9;
      m.part(
        c,
        (t) =>
          around(n, (a, b, i) => {
            const [r0, r1, w, y] = [
              0.13,
              0.42 - (i % 2) * 0.03,
              k === 'sunflower' ? 0.075 : 0.085,
              0.03 + (i % 2) * 0.012,
            ];
            facing2(t, [
              v(a * r0 - b * w * 0.7, y, b * r0 + a * w * 0.7),
              v(a * r0 + b * w * 0.7, y, b * r0 - a * w * 0.7),
              v(a * r1 * 0.78 + b * w, y + 0.03, b * r1 * 0.78 - a * w),
              v(a * r1, y + 0.02, b * r1),
              v(a * r1 * 0.78 - b * w, y + 0.03, b * r1 * 0.78 + a * w),
            ]);
          }),
        { gloss: 0.3, crease: 0 },
      );
      m.part(
        k === 'sunflower' ? 'cocoa' : 'sunflower',
        (t) => ball(t, 0, 0.035, 0, k === 'sunflower' ? 0.19 : 0.14, 0.36, 13, 5),
        matt,
      );
    }
  });
}
/** A leaf, from its stalk outward: `l` long, a fold down it. */
function leaf(t: Tris, at: V3, a: number, l: number, w: number, up = 0.35): void {
  const [c, s] = [cos(a), sin(a)];
  const q = (d: number, side: number, y: number) =>
    v(at[0] + c * d * l - s * side * w, at[1] + y * l, at[2] + s * d * l + c * side * w);
  for (const e of [-1, 1]) {
    facing2(t, [q(0, 0, 0), q(0.5, 0, up), q(0.45, e, up + 0.09)]);
    facing2(t, [q(0.45, e, up + 0.09), q(0.5, 0, up), q(1, 0, up * 0.7)]);
  }
}

/** A flower taller than the florist. */
export const giant = piece({
  id: 'in_c023_3_giant',
  name: 'Giant flower',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {
    kind: pick('Kind', ['sunflower', 'tulip', 'daisy', 'poppy', 'bell'], 'sunflower'),
    h: size('How tall', 2.8, 1.2, 4.5, 0.1),
    skin: skin('sunflower'),
    s: size('Head', 1.7, 0.8, 3, 0.1),
    lean: size('Leans', 0.25, -0.8, 0.8, 0.05),
    face: count('A face', 0, 0, 1),
  },
  build(o, m) {
    const { h, lean } = o;
    const kind = o.kind as Bloom;
    m.toy(
      {
        name: kind === 'bell' ? 'harebell' : kind,
        kind: 'once',
        secs: 2.4,
        sound: kind === 'bell' ? 'bell' : 'boing',
        says: [
          {
            sunflower: 'It turns to face the biscuits.',
            tulip: 'I only sneezed near it.',
            daisy: 'She loves me, she loves me, she loves me.',
            poppy: 'Don’t pick it. It’ll pick you back.',
            bell: 'Ding. That’s spring, that is.',
          }[kind]!,
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.07, every: 0.7 }, () => {
          const way = bend([0, 0, 0], [lean * 0.1, h * 0.6, 0.02], [lean, h, -0.12], 6);
          m.part(
            'leaf',
            (t) => {
              pipe(t, way, [0.085, 0.075, 0.066, 0.058, 0.052, 0.05, 0.046], 8);
            },
            satin,
          );
          m.part(
            'meadow',
            (t) => {
              for (let i = 0; i < 4; i++) {
                const k = way[1 + i]!;
                leaf(t, k, i * 2.4 + 0.5, h * (0.3 - i * 0.03), 0.17 - i * 0.015, 0.25);
              }
            },
            { gloss: 0.4, crease: 0 },
          );
          if (kind === 'bell')
            m.at({ at: [lean + 0.18, h - 0.03, -0.18], tip: -8 }, () => head(m, 'bell', o.skin, o.s));
          else
            m.at({ at: [lean, h, -0.12], lean: kind === 'tulip' ? 8 : 62 }, () => {
              head(m, kind, o.skin, o.s);
              if (o.face)
                m.at({ at: [0, 0.1 * o.s, 0], lean: -90 }, () => {
                  eyes(m, 0, 0.03 * o.s, 0.0, 0.055 * o.s, 0.035 * o.s);
                  m.part(
                    'snow',
                    (t) =>
                      pipe(
                        t,
                        bend(
                          [-0.07 * o.s, -0.055 * o.s, -0.01],
                          [0, -0.12 * o.s, -0.01],
                          [0.07 * o.s, -0.055 * o.s, -0.01],
                          5,
                        ),
                        0.014,
                        5,
                      ),
                    flat,
                  );
                });
            });
        }),
    );
    m.part('walnut', (t) => dome(t, 0, 0, 0, 0.26, 0.1, 12, 3), matt);
    m.solidRound(0, 0, 0.2, h);
  },
});

/** Three buckets: one for sorry, one for thank you, and one for Tuesday. */
export const buckets = piece({
  id: 'in_c023_3_buckets',
  name: 'Sorry, Thank you and Tuesday',
  shelf: 'shop',
  zero: 'middle',
  params: {},
  build(_o, m) {
    const three = [
      {
        x: -0.72,
        c: 'blue',
        f: ['bell', 'periwinkle'],
        toy: 'sorry',
        says: [
          'Sorry.',
          'Sorry about the fence. And the pond. And the fence again.',
          'That’s the big Sorry. What did you do?',
        ],
      },
      {
        x: 0,
        c: 'sunflower',
        f: ['daisy', 'snow'],
        toy: 'thank you',
        says: [
          'Thank you.',
          'Thank you for having me. Thank you for letting me go.',
          'It’s a very small thank you. For a very small favour.',
        ],
      },
      {
        x: 0.72,
        c: 'tomato',
        f: ['tulip', 'flamingo'],
        toy: 'Tuesday',
        says: ['Tuesday.', 'It’s for when it’s Tuesday.', 'You can’t have those. It’s not Tuesday.'],
      },
    ] as const;
    m.part(
      'larch',
      (t) => {
        soft(t, -1.12, 1.12, 0, 0.16, -0.38, 0.38, 0.03);
      },
      satin,
    );
    three.forEach((b, k) =>
      m.toy({ name: b.toy, kind: 'once', secs: 1.6, sound: 'pop', says: [...b.says] }, () => {
        m.at({ at: [b.x, 0.16, 0] }, () => {
          m.part(
            b.c,
            (t) => {
              lathe(t, [p(0.2, 0), p(0.3, 0.46), p(0.32, 0.48), p(0.28, 0.48), p(0.24, 0.3), p(0, 0.3)], 18);
            },
            shiny,
          );
          m.part(
            `${b.c}-`,
            (t) => {
              for (const y of [0.1, 0.4])
                lathe(
                  t,
                  [p(0.203 + y * 0.22, y - 0.015), p(0.215 + y * 0.22, y), p(0.206 + y * 0.22, y + 0.015)],
                  18,
                );
            },
            satin,
          );
          // Its label: a face that is sorry; one that is not; and a page off the calendar.
          m.part(
            'cream2',
            (t) => {
              if (k === 2)
                board(t, [p(-0.12, 0.13), p(0.12, 0.13), p(0.12, 0.36), p(-0.12, 0.36)], -0.33, 0.03, 0.006);
              else board(t, round(16, 0.13, 0, 0.245), -0.33, 0.03, 0.006);
            },
            satin,
          );
          m.part(
            'ink',
            (t) => {
              if (k === 2) {
                for (let i = 0; i < 7; i++)
                  soft(
                    t,
                    -0.09 + (i % 4) * 0.05,
                    -0.06 + (i % 4) * 0.05,
                    0.22 - Math.floor(i / 4) * 0.05,
                    0.25 - Math.floor(i / 4) * 0.05,
                    -0.338,
                    -0.326,
                    0.002,
                  );
              } else {
                for (const s of [-1, 1]) board(t, round(7, 0.018, s * 0.045, 0.275), -0.338, 0.01);
                const d = k === 0 ? 1 : -1;
                pipe(
                  t,
                  bend(
                    [-0.06, 0.2 - d * 0.015, -0.336],
                    [0, 0.2 + d * 0.045, -0.336],
                    [0.06, 0.2 - d * 0.015, -0.336],
                    5,
                  ),
                  0.009,
                  4,
                );
              }
            },
            flat,
          );
          if (k === 2)
            m.part(
              'red',
              (t) => {
                board(t, [p(-0.12, 0.3), p(0.12, 0.3), p(0.12, 0.36), p(-0.12, 0.36)], -0.336, 0.01);
                pipe(
                  t,
                  Array.from({ length: 9 }, (_, i) =>
                    v(-0.015 + cos(i * 0.785) * 0.035, 0.235 + sin(i * 0.785) * 0.035, -0.34),
                  ),
                  0.008,
                  4,
                );
              },
              flat,
            );
          m.move({ k: 'open', way: [0, 0.2, 0], time: 0.2 }, () => {
            const n = 5;
            for (let i = 0; i < n; i++) {
              const a = (i / n) * 6.283 + k;
              const q = i ? 0.17 : 0;
              const y = 0.72 + speck(i, k + 2) * 0.24;
              m.part(
                'leaf',
                (t) => {
                  pipe(
                    t,
                    [v(cos(a) * q * 0.4, 0.3, sin(a) * q * 0.4), v(cos(a) * q, y, sin(a) * q)],
                    0.018,
                    5,
                  );
                  leaf(t, v(cos(a) * q * 0.6, 0.46, sin(a) * q * 0.6), a, 0.2, 0.05, 0.4);
                },
                matt,
              );
              m.at(
                {
                  at: [cos(a) * q, y, sin(a) * q - 0.02],
                  lean: b.f[0] === 'daisy' ? 64 : 12,
                  tip: -cos(a) * 14,
                },
                () => head(m, b.f[0], b.f[1], b.f[0] === 'daisy' ? 0.52 : 0.5),
              );
            }
          });
        });
      }),
    );
    m.place([0.1, 0, -1.0], 'shop', 'stand', 180);
  },
});

/** The bee. It has an order book, and it is behind with it. */
export const bee = piece({
  id: 'in_c023_3_bee',
  name: 'Bee with an order book',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { h: size('How high', 1.55, 0.8, 3, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'bee',
        on: true,
        sound: 'buzz',
        says: [
          'Two dozen daisies, to go. Bzz. Everything’s to go.',
          'Is it collect or pollinate?',
          'Can you hold? I’ve six hands and they’re all busy.',
          'That’s bee as in B. For business.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0.1, 0.16, 0], every: 1.2 }, () =>
          m.at({ at: [0, o.h, 0] }, () => {
            m.part('sunflower', (t) => ball(t, 0, 0, 0.1, 0.27, 0.95, 16, 10), { gloss: 0.3 });
            m.part(
              'ink',
              (t) => {
                for (const z of [0.02, 0.18]) {
                  const r = Math.sqrt(0.0729 - (z - 0.1) * (z - 0.1));
                  for (const e of [0]) {
                    pipe(
                      t,
                      Array.from({ length: 19 }, (_, i) =>
                        v(
                          cos((i / 18) * 6.283) * (r + 0.004),
                          sin((i / 18) * 6.283) * (r + 0.004) * 0.95,
                          z + e,
                        ),
                      ),
                      0.034,
                      5,
                    );
                  }
                }
                pipe(t, [v(0, -0.02, 0.35), v(0, -0.05, 0.47)], [0.03, 0.004], 6);
                for (const s of [-1, 1]) {
                  pipe(
                    t,
                    bend([s * 0.06, 0.18, -0.22], [s * 0.1, 0.38, -0.24], [s * 0.17, 0.4, -0.32], 4),
                    0.012,
                    5,
                  );
                  ball(t, s * 0.17, 0.41, -0.33, 0.03, 1, 6, 4);
                }
              },
              satin,
            );
            m.part('sunflower', (t) => ball(t, 0, 0.05, -0.2, 0.18, 1, 13, 8), { gloss: 0.3 });
            eyes(m, 0, 0.09, -0.35, 0.075, 0.048);
            m.part(
              'ink',
              (t) =>
                pipe(t, bend([-0.05, -0.03, -0.36], [0, -0.07, -0.375], [0.05, -0.03, -0.36], 4), 0.01, 4),
              shiny,
            );
            m.part('coral', (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.125, 0.01, -0.33, 0.026, 0.7, 6, 3);
            });
            for (const s of [-1, 1])
              m.move({ k: 'swing', axis: [0, 0, 1], at: [s * 0.08, 0.22, 0.08], by: 0.5, every: 0.09 }, () =>
                m.part(
                  'snow',
                  (t) => {
                    ball(t, s * 0.28, 0.36, 0.08, 0.17, 0.35, 11, 5);
                    ball(t, s * 0.22, 0.3, 0.24, 0.11, 0.35, 9, 4);
                  },
                  { gloss: 1, glow: 0.15 },
                ),
              );
            // The book, the pencil, the sleeves.
            m.part(
              'ink',
              (t) => {
                pipe(t, bend([-0.13, -0.1, -0.2], [-0.26, -0.22, -0.32], [-0.1, -0.2, -0.46], 4), 0.02, 5);
                pipe(t, bend([0.13, -0.1, -0.2], [0.32, -0.16, -0.32], [0.14, -0.08, -0.5], 4), 0.02, 5);
              },
              satin,
            );
            m.at({ at: [-0.08, -0.22, -0.48], lean: 50, deg: 8 }, () => {
              m.part('teal', (t) => soft(t, -0.12, 0.12, -0.01, 0.0, -0.1, 0.1, 0.003), satin);
              m.part('snow', (t) => soft(t, -0.11, 0.11, 0, 0.02, -0.09, 0.09, 0.003), matt);
              m.part(
                'ink',
                (t) => {
                  for (let i = 0; i < 4; i++)
                    soft(
                      t,
                      -0.085,
                      0.085 - (i % 2) * 0.05,
                      0.02,
                      0.023,
                      -0.065 + i * 0.038,
                      -0.055 + i * 0.038,
                      0.001,
                    );
                },
                flat,
              );
            });
            m.move({ k: 'swing', axis: [0, 1, 0], at: [0.14, 0, -0.5], by: 0.4, every: 0.3 }, () =>
              m.part(
                'tomato',
                (t) =>
                  pipe(
                    t,
                    [v(0.02, -0.17, -0.5), v(0.05, -0.14, -0.51), v(0.2, 0.04, -0.52)],
                    [0.003, 0.018, 0.018],
                    6,
                  ),
                satin,
              ),
            );
          }),
        ),
    );
  },
});

/** The plant in dark glasses. Nobody has ever seen it eat. */
export const snapper = piece({
  id: 'in_c023_3_snapper',
  name: 'Plant in dark glasses',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part(
      'gunmetal',
      (t) => {
        lathe(
          t,
          [p(0.3, 0), p(0.42, 0.44), p(0.47, 0.46), p(0.47, 0.56), p(0.39, 0.56), p(0.36, 0.48), p(0, 0.48)],
          20,
        );
      },
      satin,
    );
    m.part('walnut', (t) => disc(t, 0, 0.5, 0, 0.38, 16), matt);
    m.part(
      'gold',
      (t) => {
        pipe(t, bend([-0.3, 0.42, -0.31], [0, 0.18, -0.52], [0.3, 0.42, -0.31], 7), 0.024, 5);
        board(t, round(10, 0.08, 0, 0.21), -0.47, 0.03, 0.008);
      },
      shiny,
    );
    m.toy(
      {
        name: 'plant in dark glasses',
        kind: 'once',
        secs: 2.6,
        sound: 'glug',
        says: [
          'Nice cat you had.',
          'I don’t bite. I swallow.',
          'Water me from there. That’s it. Lovely.',
          'Never seen the postman. Never. Burp.',
        ],
      },
      () => {
        m.part(
          'leaf',
          (t) => {
            pipe(
              t,
              bend([0, 0.48, 0.02], [0.2, 1.0, 0.18], [0, 1.42, 0.05], 6),
              [0.11, 0.1, 0.09, 0.085, 0.09, 0.1, 0.12],
              9,
            );
            for (let i = 0; i < 6; i++) leaf(t, v(0, 0.55, 0), i * 1.05 + 0.3, 0.62, 0.17, 0.5);
          },
          { gloss: 0.4 },
        );
        const jaw = (up: number) => (t: Tris) => {
          const r = 0.4;
          const N = 14;
          const ring = (y: number, q: number) =>
            Array.from({ length: N }, (_, i) =>
              v(cos((i / N) * 6.283) * r * q, y * up, -0.16 + sin((i / N) * 6.283) * r * q * 1.12),
            );
          const rs = [ring(0, 1), ring(0.13, 0.96), ring(0.25, 0.74), ring(0.31, 0.4)];
          for (let j = 0; j < 3; j++)
            for (let i = 0; i < N; i++) {
              const k = (i + 1) % N;
              const c = rs[j]![i]!;
              facing(
                t,
                [rs[j]![i]!, rs[j]![k]!, rs[j + 1]![k]!, rs[j + 1]![i]!],
                [c[0], up * 0.25, c[2] + 0.16],
              );
            }
          facing(t, rs[3]!, [0, up, 0]);
        };
        const inside = (up: number) => (t: Tris) =>
          facing(
            t,
            Array.from({ length: 14 }, (_, i) =>
              v(cos((i / 14) * 6.283) * 0.37, 0.015 * up, -0.16 + sin((i / 14) * 6.283) * 0.41),
            ),
            [0, -up, 0],
          );
        const teeth = (up: number) => (t: Tris) => {
          for (let i = 0; i < 8; i++) {
            const a = -2.75 + i * 0.345;
            const [x, z] = [cos(a) * 0.36, -0.16 + sin(a) * 0.4];
            pipe(t, [v(x, 0.02 * up, z), v(x * 1.02, -0.1 * up, z * 1.0)], [0.036, 0.005], 5);
          }
        };
        m.at({ at: [0, 1.5, 0], lean: -8 }, () => {
          m.at({ lean: 20 }, () => {
            m.part('tomato', jaw(-1), { gloss: 0.6 });
            m.part('wine', inside(-1), flat);
            m.part('snow', teeth(-1), shiny);
          });
          m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0, 0.26], by: 0.42, time: 0.18 }, () => {
            m.part('tomato', jaw(1), { gloss: 0.6 });
            m.part('wine', inside(1), flat);
            m.part('snow', teeth(1), shiny);
            m.part(
              'butter',
              (t) => {
                for (const [x, y, z, r] of [
                  [0.2, 0.25, 0.05, 0.06],
                  [-0.24, 0.22, 0.02, 0.05],
                  [0.02, 0.3, 0.12, 0.055],
                ] as const)
                  ball(t, x, y, z, r, 0.5, 8, 3);
              },
              satin,
            );
            // The glasses.
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1])
                  board(
                    t,
                    [
                      p(s * 0.04, 0.27),
                      p(s * 0.29, 0.29),
                      p(s * 0.27, 0.13),
                      p(s * 0.17, 0.08),
                      p(s * 0.06, 0.14),
                    ],
                    -0.585,
                    0.03,
                    0.008,
                  );
                soft(t, -0.32, 0.32, 0.25, 0.3, -0.6, -0.55, 0.01);
                for (const s of [-1, 1])
                  pipe(t, [v(s * 0.31, 0.27, -0.57), v(s * 0.38, 0.2, -0.1)], 0.018, 5);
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
                      p(s * 0.17 - 0.06, 0.24),
                      p(s * 0.17 - 0.03, 0.25),
                      p(s * 0.17 - 0.07, 0.17),
                      p(s * 0.17 - 0.09, 0.17),
                    ],
                    -0.59,
                    0.006,
                  );
              },
              { ...flat, glow: 0.4 },
            );
          });
        });
      },
    );
    // The rope, and somebody doing the watering, from where they are told.
    const posts: [number, number][] = [
      [-0.8, -0.55],
      [-0.42, -0.98],
      [0.42, -0.98],
      [0.8, -0.55],
    ];
    m.part(
      'gold',
      (t) => {
        for (const [x, z] of posts) {
          lathe(t, [p(0, 0), p(0.11, 0), p(0.09, 0.03), p(0.022, 0.05), p(0.022, 0.62), p(0, 0.62)], 9, x, z);
          ball(t, x, 0.66, z, 0.045, 1, 7, 4);
        }
      },
      shiny,
    );
    m.part(
      'red',
      (t) => {
        for (let i = 0; i < 3; i++) {
          const [a, b] = [posts[i]!, posts[i + 1]!];
          pipe(
            t,
            bend([a[0], 0.6, a[1]], [(a[0] + b[0]) / 2, 0.36, (a[1] + b[1]) / 2], [b[0], 0.6, b[1]], 5),
            0.028,
            5,
          );
        }
      },
      satin,
    );
    m.at({ at: [0.98, 0, -1.12], deg: 138 }, () => {
      m.part(
        'stone',
        (t) => {
          lathe(t, [p(0.2, 0), p(0.24, 0.1), p(0.2, 0.18), p(0, 0.18)], 11);
        },
        matt,
      );
      m.at({ at: [0, 0.18, 0], scale: 1.75 }, () => mouse(m, 'crema', 1));
      m.part(
        'teal',
        (t) => {
          lathe(t, [p(0.11, 0.42), p(0.12, 0.62), p(0.09, 0.63), p(0, 0.6)], 12, 0, -0.24);
          pipe(
            t,
            bend([0, 0.46, -0.34], [0, 0.62, -0.7], [0, 0.98, -0.92], 5),
            [0.03, 0.026, 0.024, 0.022, 0.02, 0.03],
            6,
          );
          pipe(t, bend([0, 0.44, -0.15], [0, 0.66, -0.02], [0, 0.62, -0.18], 4), 0.016, 5);
        },
        shiny,
      );
    });
    m.solidRound(0, 0, 0.47, 1.9);
    for (const [x, z] of posts) m.solidRound(x, z, 0.1, 0.7);
    m.solidRound(0.98, -1.12, 0.24, 0.8);
    m.place([-0.85, 0, -1.3], 'shop', 'stand', -145);
  },
});

/** A cloud, on a hook, for the ferns. */
export const cloud = piece({
  id: 'in_c023_3_cloud',
  name: 'Cloud on a hook',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How low', 1.2, 0.4, 3, 0.1), h: size('Ceiling', 4.2, 2.5, 6, 0.1) },
  build(o, m) {
    const y = -o.drop;
    m.part(
      'chrome',
      (t) => {
        pipe(t, [v(0, 0, 0), v(0, y + 0.42, 0)], 0.012, 5);
        pipe(t, bend([0, y + 0.42, 0], [0.12, y + 0.3, 0], [0, y + 0.24, 0], 4), 0.018, 5);
      },
      shiny,
    );
    // (Its string: a hand's height over the floor, beside the bed.)
    cord(m, 0.72, -0.42, y - 0.05, 1.5 - o.h);
    m.toy(
      {
        name: 'cloud',
        on: true,
        sound: 'water',
        says: [
          'Scattered showers, over the ferns.',
          'It’s house-trained. Mostly.',
          'We had a bigger one. It went to sea.',
          'Do NOT upset it.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 2.4 }, () => {
          m.part(
            'sky',
            (t) => {
              for (const [x, q, z, r] of [
                [0, 0.06, 0, 0.3],
                [-0.34, 0, 0.02, 0.22],
                [0.35, 0, 0, 0.24],
                [0.14, 0.02, -0.16, 0.22],
                [-0.16, 0, -0.14, 0.22],
                [0.58, -0.05, 0, 0.14],
                [-0.55, -0.05, 0, 0.13],
              ] as const)
                ball(t, x, y + q, z, r, 0.85, 11, 7);
            },
            { gloss: 0.2 },
          );
        });
        knob(m, 0.72, -0.42, 1.5 - o.h);
        for (let i = 0; i < 14; i++) {
          const [x, z] = [(speck(i, 2) - 0.5) * 1.0, (speck(i, 5) - 0.5) * 0.5];
          m.move({ k: 'ride', way: [0, -(o.h - o.drop - 0.75), 0], every: 0.9, phase: speck(i, 8) }, () =>
            m.part(
              'pool',
              (t) =>
                lathe(t, [p(0, y - 0.27), p(0.022, y - 0.24), p(0.012, y - 0.19), p(0, y - 0.14)], 5, x, z),
              { gloss: 1, casts: false },
            ),
          );
        }
      },
    );
  },
});

/** A bed of ferns and small flowers, with a frog in it who is having a wonderful time. */
export const bed = piece({
  id: 'in_c023_3_bed',
  name: 'Flower bed',
  shelf: 'show',
  zero: 'middle',
  params: {
    w: size('Width', 1.9, 0.8, 4, 0.1),
    d: size('Depth', 0.9, 0.5, 2, 0.1),
    seed: count('Whose', 1, 1, 20),
    frog: count('A frog', 1, 0, 1),
  },
  build(o, m) {
    const { w, d } = o;
    m.part(
      'snow',
      (t) => {
        soft(t, -w / 2, w / 2, 0, 0.34, -d / 2, -d / 2 + 0.07, 0.02);
        soft(t, -w / 2, w / 2, 0, 0.34, d / 2 - 0.07, d / 2, 0.02);
        soft(t, -w / 2, -w / 2 + 0.07, 0, 0.34, -d / 2, d / 2, 0.02);
        soft(t, w / 2 - 0.07, w / 2, 0, 0.34, -d / 2, d / 2, 0.02);
      },
      satin,
    );
    m.part(
      'walnut',
      (t) =>
        facing(
          t,
          [v(-w / 2, 0.28, -d / 2), v(w / 2, 0.28, -d / 2), v(w / 2, 0.28, d / 2), v(-w / 2, 0.28, d / 2)],
          [0, 1, 0],
        ),
      matt,
    );
    const n = Math.round(w * d * 7);
    const at = (i: number): [number, number] => [
      (speck(i, o.seed) - 0.5) * (w - 0.3),
      (speck(i, o.seed + 6) - 0.5) * (d - 0.3),
    ];
    m.part(
      'leaf',
      (t) => {
        for (let i = 0; i < n; i += 2) {
          const [x, z] = at(i);
          for (let k = 0; k < 6; k++) leaf(t, v(x, 0.28, z), k * 1.05 + i, 0.34, 0.06, 0.8);
        }
      },
      { gloss: 0.3, crease: 0 },
    );
    m.part(
      'meadow',
      (t) => {
        for (let i = 1; i < n; i += 2) {
          const [x, z] = at(i);
          pipe(t, [v(x, 0.28, z), v(x + 0.02, 0.62 + (i % 3) * 0.09, z)], 0.014, 4);
          leaf(t, v(x, 0.28, z), i, 0.24, 0.05, 0.6);
          leaf(t, v(x, 0.28, z), i + 3, 0.24, 0.05, 0.6);
        }
      },
      { gloss: 0.3, crease: 0 },
    );
    for (let i = 1; i < n; i += 2) {
      const [x, z] = at(i);
      m.at({ at: [x + 0.02, 0.62 + (i % 3) * 0.09, z], lean: 38 }, () =>
        head(
          m,
          i % 4 === 1 ? 'daisy' : 'poppy',
          ['flamingo', 'snow', 'tomato', 'lilac', 'marigold'][i % 5]!,
          0.36,
        ),
      );
    }
    if (o.frog)
      m.toy(
        {
          name: 'frog',
          kind: 'once',
          secs: 2.2,
          sound: 'boing',
          says: [
            'Ribbit. Is it always this nice in here?',
            'He came in for a lily. He’s stayed for the weather.',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.22, 0], every: 0.7 }, () =>
            m.at({ at: [w * 0.16, 0.36, -d / 2 + 0.06] }, () => {
              m.part(
                'slime',
                (t) => {
                  ball(t, 0, 0.09, 0.02, 0.15, 0.75, 11, 6);
                  ball(t, 0, 0.18, -0.05, 0.12, 0.8, 10, 6);
                  for (const s of [-1, 1]) {
                    ball(t, s * 0.075, 0.27, -0.06, 0.05, 1, 8, 5);
                    ball(t, s * 0.14, 0.04, 0.02, 0.075, 0.7, 8, 4);
                    soft(t, s * 0.11 - 0.05, s * 0.11 + 0.05, 0, 0.03, -0.16, -0.04, 0.012);
                  }
                },
                shiny,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.075, 0.28, -0.1, 0.02, 1, 6, 4);
                  pipe(t, bend([-0.08, 0.17, -0.155], [0, 0.13, -0.185], [0.08, 0.17, -0.155], 5), 0.008, 4);
                },
                shiny,
              );
            }),
          ),
      );
  },
});

/** The counter: an upturned trough, with paper on a roll and string in a flowerpot. */
export const counter = piece({
  id: 'in_c023_3_counter',
  name: 'Potting-bench counter',
  shelf: 'shop',
  zero: 'middle',
  params: { w: size('Width', 2.2, 1.6, 3, 0.1) },
  build(o, m) {
    const w2 = o.w / 2;
    m.part(
      'snow',
      (t) => {
        soft(t, -w2, w2, 0.12, 0.86, -0.3, 0.32, 0.02);
        for (const x of [-1, 1])
          for (const z of [-0.24, 0.26])
            soft(t, x * (w2 - 0.08) - 0.05, x * (w2 - 0.08) + 0.05, 0, 0.14, z - 0.05, z + 0.05, 0.01);
      },
      satin,
    );
    m.part(
      'teal',
      (t) => {
        soft(t, -w2 - 0.06, w2 + 0.06, 0.86, 0.94, -0.38, 0.38, 0.025);
      },
      shiny,
    );
    m.part(
      'lettuce',
      (t) => {
        const n = Math.round(o.w / 0.2);
        for (let i = 0; i < n; i++)
          if (i % 2 === 0)
            soft(
              t,
              (i - n / 2) * (o.w / n) + 0.01,
              (i + 1 - n / 2) * (o.w / n) - 0.01,
              0.17,
              0.82,
              -0.312,
              -0.29,
              0.004,
            );
      },
      satin,
    );
    m.at({ at: [w2 - 0.36, 0.94, 0.02] }, () =>
      tillOn(m, 'coral', [
        'Ker-ching. Say it with flowers. I said it with money.',
        'That’s six daisies and a penny of soil.',
      ]),
    );
    // Brown paper on a roll, and a bunch half wrapped in it.
    m.part(
      'crust',
      (t) => {
        pipe(t, [v(-w2 + 0.12, 1.06, 0.2), v(-w2 + 0.92, 1.06, 0.2)], 0.11, 14);
        facing(
          t,
          [
            v(-w2 + 0.14, 0.945, -0.36),
            v(-w2 + 0.9, 0.945, -0.36),
            v(-w2 + 0.9, 0.945, 0.2),
            v(-w2 + 0.14, 0.945, 0.2),
          ],
          [0, 1, 0],
        );
      },
      matt,
    );
    m.toy(
      {
        name: 'bunch',
        kind: 'once',
        secs: 1.8,
        sound: 'swish',
        says: [
          'For somebody special? For the bus driver. Lovely.',
          'Tissue, paper, ribbon, bow, string, and a stamp.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, 0.16, 0], time: 0.2 }, () =>
          m.at({ at: [-w2 + 0.56, 1.02, -0.12], tip: -78, deg: 12 }, () => {
            m.part(
              'flamingo',
              (t) => {
                lathe(t, [p(0.03, -0.3), p(0.05, -0.12), p(0.17, 0.14), p(0.13, 0.12), p(0, 0)], 10);
              },
              { gloss: 0.4, crease: 0 },
            );
            for (let i = 0; i < 5; i++) {
              const a = i * 1.256;
              m.at(
                {
                  at: [cos(a) * (i ? 0.09 : 0), 0.18, sin(a) * (i ? 0.09 : 0)],
                  tip: -cos(a) * 20,
                  lean: -sin(a) * 20,
                },
                () =>
                  head(
                    m,
                    i % 2 ? 'daisy' : 'tulip',
                    ['tomato', 'snow', 'sunflower', 'lilac', 'coral'][i]!,
                    0.3,
                  ),
              );
            }
          }),
        ),
    );
    m.part(
      'tomato',
      (t) =>
        lathe(
          t,
          [p(0.07, 0.94), p(0.095, 1.08), p(0.11, 1.08), p(0.11, 1.12), p(0.08, 1.12), p(0, 1.1)],
          13,
          0.12,
          0.05,
        ),
      satin,
    );
    m.part(
      'snow',
      (t) => {
        ball(t, 0.12, 1.14, 0.05, 0.075, 0.9, 9, 5);
        pipe(t, bend([0.16, 1.14, 0], [0.3, 1.06, -0.2], [0.34, 0.95, -0.3], 5), 0.008, 4);
      },
      matt,
    );
    m.solid(-w2 - 0.06, w2 + 0.06, -0.38, 0.38, 0.94);
    m.place([0.05, 0, 0.84], 'serve', 'serve', 0);
    m.place([0.3, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** Toadstools, to sit on. */
export const toadstools = piece({
  id: 'in_c023_3_toadstools',
  name: 'Toadstools for sitting on',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('red') },
  build(o, m) {
    const put = (x: number, z: number, r: number, h: number, k: number) => {
      m.part(
        'cream2',
        (t) => lathe(t, [p(r * 0.5, 0), p(r * 0.36, h * 0.4), p(r * 0.42, h * 0.8)], 12, x, z),
        matt,
      );
      m.part('butter', (t) => lathe(t, [p(r * 0.3, h * 0.82), p(r * 1.0, h * 0.72)], 16, x, z), flat);
      m.part(
        o.skin,
        (t) => {
          lathe(
            t,
            [
              p(r * 0.98, h * 0.7),
              p(r * 1.05, h * 0.78),
              p(r * 0.92, h * 0.98),
              p(r * 0.55, h * 1.12),
              p(0, h * 1.16),
            ],
            18,
            x,
            z,
          );
        },
        shiny,
      );
      m.part(
        'snow',
        (t) =>
          around(
            6,
            (c, s, i) => {
              const q = i % 2 ? 0.82 : 0.5;
              ball(t, x + c * r * q, h * (i % 2 ? 1.02 : 1.12), z + s * r * q, r * 0.14, 0.4, 8, 3);
            },
            k,
            k + 6.283,
          ),
        satin,
      );
      m.solidRound(x, z, r, h);
    };
    put(0, 0, 0.42, 0.46, 0.4);
    put(0.72, 0.22, 0.3, 0.3, 1.2);
    put(-0.42, 0.52, 0.2, 0.26, 2);
    m.place([0, 0.54, 0], 'rest', 'sit', 0);
  },
});

/** Stepping stones, across the lawn. */
export const stones = piece({
  id: 'in_c023_3_stones',
  name: 'Stepping stones',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    l: size('How far', 3.4, 1, 8, 0.1),
    bends: size('Wanders', 0.4, 0, 1.5, 0.1),
    tufts: count('Tufts', 26, 0, 60),
    w: size('Lawn’s width', 7, 2, 12, 0.1),
  },
  build(o, m) {
    const n = Math.round(o.l / 0.62);
    m.part(
      'stone',
      (t) => {
        for (let i = 0; i < n; i++)
          splat(t, sin(i * 0.9) * o.bends, 0.02, (i / (n - 1) - 0.5) * o.l, 0.36, i * 3 + 1, 11);
      },
      { ...matt, casts: false },
    );
    m.part(
      'meadow',
      (t) => {
        for (let i = 0; i < o.tufts; i++) {
          const [x, z] = [(speck(i, 21) - 0.5) * o.w, (speck(i, 22) - 0.42) * o.l * 1.2];
          for (let k = 0; k < 3; k++) {
            const a = k * 2.1 + i;
            facing2(t, [v(x - 0.02, 0, z), v(x + 0.02, 0, z), v(x + cos(a) * 0.05, 0.12, z + sin(a) * 0.05)]);
          }
        }
      },
      { ...matt, casts: false, crease: 0 },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < o.tufts; i += 3) {
          const [x, z] = [(speck(i, 21) - 0.5) * o.w + 0.1, (speck(i, 22) - 0.42) * o.l * 1.2];
          for (let k = 0; k < 5; k++)
            disc(t, x + cos(k * 1.257) * 0.04, 0.03, z + sin(k * 1.257) * 0.04, 0.026, 6);
        }
      },
      { ...matt, casts: false },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C023-3',
  name: 'Florist',
  w: 8.2,
  d: 6.6,
  h: 4.2,
  yaw: -0.2,
  floor: 'carpet',
  paper: 'half',
  paint: {
    floor: 'leaf',
    floor2: 'leaf',
    wall: 'pistachio',
    wall2: 'snow',
    trim: 'snow',
    one: 'teal',
    two: 'coral',
    three: 'sunflower',
    wood: 'larch',
    metal: 'gold',
  },
  says: [
    'I asked for a small bunch. I can’t see over it.',
    'Mind the bees. Mind the florist. She’s under the tulips.',
    'Is it real grass? It’s real enough to need cutting.',
    'They’re for my wife. She’s the one behind them.',
    'It followed me home. It’s a fern.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.6, h: 2.6, glass: true, c: 'teal' },
    { kind: 'window', wall: 'front', along: 2.5, w: 1.9, h: 2.1, up: 0.5 },
    { kind: 'window', wall: 'front', along: -2.5, w: 1.9, h: 2.1, up: 0.5 },
    { kind: 'window', wall: 'back', along: -2.55, w: 2.3, h: 3.2, up: 0.75, bars: 'grid', c: 'snow' },
    { kind: 'window', wall: 'back', along: 0, w: 2.3, h: 3.2, up: 0.75, bars: 'grid', c: 'snow' },
    { kind: 'window', wall: 'back', along: 2.55, w: 2.3, h: 3.2, up: 0.75, bars: 'grid', c: 'snow' },
    { kind: 'window', wall: 'left', along: 1.2, w: 2.2, h: 3.2, up: 0.75, bars: 'cross', c: 'snow' },
    { kind: 'window', wall: 'right', along: -1.2, w: 2.2, h: 3.2, up: 0.75, bars: 'cross', c: 'snow' },
  ],
  pieces: [
    { p: 'in_c023_3_stones', at: [0, 0, -1.25], o: { l: 3.2, bends: 0.35, tufts: 30, w: 7.6 } },
    {
      p: 'in_c023_3_giant',
      at: [3.3, 0, 2.3],
      o: { kind: 'sunflower', h: 2.9, skin: 'sunflower', s: 2.1, lean: -0.15, face: 1 },
    },
    {
      p: 'in_c023_3_giant',
      at: [2.45, 0, 2.75],
      o: { kind: 'tulip', h: 2.3, skin: 'flamingo', s: 1.7, lean: -0.1 },
    },
    {
      p: 'in_c023_3_giant',
      at: [0.35, 0, 2.75],
      o: { kind: 'daisy', h: 2.75, skin: 'snow', s: 1.7, lean: 0.15 },
    },
    {
      p: 'in_c023_3_giant',
      at: [-0.9, 0, 2.7],
      o: { kind: 'tulip', h: 2.05, skin: 'tomato', s: 1.6, lean: -0.1 },
    },
    {
      p: 'in_c023_3_giant',
      at: [-3.55, 0, 0.35],
      o: { kind: 'bell', h: 2.5, skin: 'periwinkle', s: 1.7, lean: 0.3 },
    },
    {
      p: 'in_c023_3_giant',
      at: [-3.5, 0, 2.6],
      o: { kind: 'poppy', h: 2.5, skin: 'red', s: 1.9, lean: 0.25 },
    },
    {
      p: 'in_c023_3_giant',
      at: [-3.55, 0, 1.5],
      o: { kind: 'daisy', h: 1.9, skin: 'butter', s: 1.4, lean: 0.2 },
    },
    {
      p: 'in_c023_3_giant',
      at: [1.5, 0, 2.85],
      o: { kind: 'poppy', h: 3.1, skin: 'marigold', s: 1.6, lean: -0.1 },
    },
    { p: 'in_c023_3_counter', at: [1.5, 0, 1.45], deg: -6, o: { w: 2.2 } },
    { p: 'in_c023_3_bee', at: [-0.55, 0, 0.45], deg: -18, o: { h: 1.5 } },
    { p: 'in_c023_3_snapper', at: [-2.6, 0, -0.75], deg: -24 },
    { p: 'in_c023_3_buckets', at: [2.55, 0, -1.35], deg: -14 },
    { p: 'in_c023_3_bed', at: [-2.3, 0, 2.1], deg: 4, o: { w: 1.8, d: 0.9, seed: 4, frog: 1 } },
    { p: 'in_c023_3_bed', at: [-3.4, 0, -2.45], deg: 86, o: { w: 1.4, d: 0.8, seed: 9, frog: 0 } },
    { p: 'in_c023_3_cloud', at: [-2.3, 0, 2.05], o: { drop: 1.35, h: 4.2 } },
    { p: 'in_c023_3_toadstools', at: [3.25, 0, 0.45], deg: -30 },
    { p: 'in_pendant', at: [1.4, 0, 0.4], o: { kind: 'paper', skin: 'butter', drop: 0.7, power: 1.2 } },
    { p: 'in_pendant', at: [-1.2, 0, -0.6], o: { kind: 'paper', skin: 'butter', drop: 0.6, power: 1 } },
  ],
};
export default room;
