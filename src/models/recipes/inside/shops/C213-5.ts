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
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import {
  appears,
  during,
  eyes,
  facing2,
  flat,
  folk,
  lit,
  matt,
  mouse,
  satin,
  shiny,
  smile,
  squiggle,
  TAU,
} from './_towers';

/** The chequered tower with the jewelled crown: a crown maker's, all sizes, egg to elephant. Please bow. */

const GEMS = ['ruby', 'neonblue', 'neongreen', 'neonpink'];
/** A crown standing at 0, `r` round and `h` high with `n` points, a gem in each and one on top. */
function crown(
  m: RoomMaker,
  r: number,
  h: number,
  n: number,
  gold = 'gold',
  cap: string | null = null,
  gem = 0,
): void {
  m.part(
    gold,
    (t) => {
      const k = n * 4;
      const low: V3[] = [];
      const top: V3[] = [];
      for (let i = 0; i <= k; i++) {
        const a = (i / k) * TAU;
        const up = [1, 0.62, 0.42, 0.62][i % 4]!;
        low.push(v(cos(a) * r, 0, sin(a) * r));
        top.push(v(cos(a) * r * (1 + up * 0.16), h * up, sin(a) * r * (1 + up * 0.16)));
      }
      for (let i = 0; i < k; i++) facing2(t, [low[i]!, low[i + 1]!, top[i + 1]!, top[i]!]);
      hoop(t, 0, h * 0.06, 0, r * 1.01, r * 0.09, Math.max(12, k), 5);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        ball(t, cos(a) * r * 1.17, h * 1.05, sin(a) * r * 1.17, r * 0.11, 1, 7, 4);
      }
    },
    { ...shiny, crease: 20 },
  );
  if (cap)
    m.part(
      cap,
      (t) =>
        lathe(
          t,
          [
            p(r * 0.97, h * 0.1),
            p(r * 1.0, h * 0.4),
            p(r * 0.8, h * 0.72),
            p(r * 0.3, h * 0.86),
            p(0, h * 0.84),
          ],
          16,
        ),
      matt,
    );
  GEMS.forEach((c, j) =>
    m.part(
      c === 'ruby' ? 'jam' : c,
      (t) => {
        for (let i = j; i < n * 2; i += 4) {
          const a = ((i + gem) / (n * 2)) * TAU;
          ball(t, cos(a) * r * 1.06, h * 0.24, sin(a) * r * 1.06, r * 0.105, 1.15, 6, 4);
        }
      },
      { gloss: 1, glow: 0.35 },
    ),
  );
}

/** From egg to elephant: six cushions in a row, each with a crown a size up. */
export const sizes = piece({
  id: 'in_c213_5_sizes',
  name: 'All sizes',
  shelf: 'shop',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 5.2, 3, 7, 0.1), skin: skin('plum') },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < 5; i++) {
          const a = x - (i * o.w) / 5;
          soft(t, a - o.w / 5 + 0.02, a - 0.02, 0, 1.02 - i * 0.14, -0.86, 0, 0.04);
        }
      },
      satin,
    );
    m.part(
      'sunflower',
      (t) => {
        for (let i = 0; i < 5; i++) {
          const a = x - (i * o.w) / 5;
          soft(t, a - o.w / 5 + 0.01, a - 0.01, 1.0 - i * 0.14, 1.05 - i * 0.14, -0.88, 0, 0.02);
        }
      },
      satin,
    );
    // A drawing on the front of each, of who it's for: an egg, a mouse, a cat, a king, a hippo.
    m.part(
      'butter',
      (t) => {
        for (let i = 0; i < 5; i++) {
          const a = x - ((i + 0.5) * o.w) / 5;
          const y = 0.52 - i * 0.07;
          const r = 0.13 + i * 0.018;
          board(
            t,
            Array.from({ length: 13 }, (_, k) =>
              p(
                a + cos((k / 13) * TAU) * r * (i === 0 ? 0.8 : 1),
                y + sin((k / 13) * TAU) * r * (i === 4 ? 0.8 : 1),
              ),
            ),
            -0.885,
            0.025,
          );
          if (i === 1 || i === 2)
            for (const s of [-1, 1])
              board(
                t,
                i === 1
                  ? Array.from({ length: 9 }, (_, k) =>
                      p(
                        a + s * r * 0.9 + cos((k / 9) * TAU) * 0.075,
                        y + r * 0.85 + sin((k / 9) * TAU) * 0.075,
                      ),
                    )
                  : [
                      p(a + s * r * 0.2, y + r * 0.8),
                      p(a + s * r, y + r * 0.45),
                      p(a + s * r * 0.85, y + r * 1.5),
                    ],
                -0.885,
                0.025,
              );
        }
      },
      flat,
    );
    m.part(
      'navy',
      (t) => {
        for (let i = 1; i < 5; i++) {
          const a = x - ((i + 0.5) * o.w) / 5;
          const y = 0.54 - i * 0.07;
          for (const s of [-1, 1]) ball(t, a + s * 0.05, y + 0.02, -0.912, 0.017, 1, 6, 3);
          squiggle(t, a - 0.05, a + 0.05, y - 0.05, -0.913, 0.02, i);
        }
      },
      flat,
    );
    const rs = [0.075, 0.13, 0.2, 0.28, 0.4];
    for (let i = 0; i < 5; i++) {
      const [a, y] = [x - ((i + 0.5) * o.w) / 5, 1.05 - i * 0.14];
      m.part(
        i % 2 ? 'teal' : 'tomato',
        (t) => {
          soft(t, a - 0.36, a + 0.36, y, y + 0.16, -0.76, -0.1, 0.07);
          for (const s of [-1, 1])
            for (const e of [0, 1]) ball(t, a + s * 0.36, y + 0.07, -0.74 + e * 0.62, 0.05, 1, 7, 4);
        },
        matt,
      );
      m.toy(
        {
          name: [
            'the egg’s crown',
            'the mouse’s crown',
            'the cat’s crown',
            'the king’s crown',
            'the hippo’s crown',
          ][i]!,
          kind: 'once',
          secs: 1.6,
          sound: 'chime',
          note: 9 - i * 3,
          says: [
            ['Fits a boiled egg. Soft-boiled only.', 'Do you do it in quail?'],
            ['A small mouse with big ideas.', 'He wanted it to say “KING”. There’s only room for the K.'],
            ['The cat didn’t ask. The cat never asks.', 'She already thinks she’s wearing it.'],
            ['He said medium. We said: large, Your Majesty.', 'Heavy is the head. Mostly the ears.'],
            ['For the hippo. Swimming’s off.', 'It’s a bit loose. Give her a week of buns.'],
          ][i]!,
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.3, 0], every: 1.6 }, () =>
            m.at({ at: [a, y + 0.15, -0.43], tip: i % 2 ? 6 : -5 }, () =>
              m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.6 }, () =>
                crown(
                  m,
                  rs[i]!,
                  rs[i]! * 1.25,
                  [5, 5, 6, 7, 8][i]!,
                  i === 1 ? 'copper' : 'gold',
                  i > 1 ? ['plum', 'tomato', 'teal'][i - 2]! : null,
                  i,
                ),
              ),
            ),
          ),
      );
    }
    m.lamp([0, 1.95, -1.35], 'amber', 1.7, 5);
    m.solid(-x, x, -0.88, 0, 1.2);
    m.place([x - 1.5, 0, -1.4], 'shop', 'stand', 180);
    m.place([-x + 1.2, 0, -1.5], 'shop', 'stand', 180);
  },
});

/** The elephant. He's come about the hat; the rest of him is waiting outside. */
export const elephant = piece({
  id: 'in_c213_5_elephant',
  name: 'Elephant, being measured',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { s: size('How big', 1, 0.7, 1.3, 0.05), skin: skin('mist') },
  build(o, m) {
    const s = o.s;
    m.at({ scale: s }, () => {
      // The hole he made, and the bricks. He's said sorry.
      m.part(
        'cocoa',
        (t) =>
          board(
            t,
            Array.from({ length: 18 }, (_, i) => {
              const a = (i / 18) * TAU;
              const r = i % 2 ? 1.18 : 1.36;
              return p(cos(a) * r * 1.02, 1.55 + sin(a) * r);
            }),
            -0.02,
            0.02,
          ),
        matt,
      );
      m.part(
        'coral',
        (t) => {
          for (const [a, b, d] of [
            [1.25, -0.5, 10],
            [1.05, -0.86, 60],
            [1.42, -0.95, 130],
            [-1.3, -0.62, 30],
            [-1.12, -0.98, 100],
          ] as const)
            m.at({}, () => {
              const c = cos(d) * 0.17;
              const e = sin(d) * 0.17;
              facing(
                t,
                [
                  v(a - c, 0.13, b - e),
                  v(a + e * 0.5, 0.13, b - c * 0.5),
                  v(a + c, 0.13, b + e),
                  v(a - e * 0.5, 0.13, b + c * 0.5),
                ],
                [0, 1, 0],
              );
              soft(t, a - 0.16, a + 0.16, 0, 0.12, b - 0.09, b + 0.09, 0.015);
            });
        },
        matt,
      );
      m.at({ at: [0, 0, -0.22] }, () => {
        m.toy(
          {
            name: 'the elephant',
            kind: 'once',
            secs: 4,
            sound: 'horn',
            says: [
              'Is it me? It’s me, isn’t it.',
              'He never forgets. He’s forgotten his money.',
              'Could he see it with the ears?',
              'It fits! Don’t nod. DON’T NOD.',
              'We’ll send the bill for the wall to his trunk.',
            ],
          },
          () => {
            const nod = (make: () => void) =>
              m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.3, 0.3], by: 0.05, every: 2 }, make);
            nod(() => {
              m.part(
                o.skin,
                (t) => {
                  ball(t, 0, 1.5, -0.45, 0.78, 1.02, 22, 14);
                  ball(t, 0, 1.95, -0.42, 0.55, 0.85, 18, 10);
                  for (const e of [-1, 1]) ball(t, e * 0.3, 1.22, -0.98, 0.3, 0.9, 13, 8);
                },
                { gloss: 0.15 },
              );
              eyes(m, 0, 1.68, -1.17, 0.27, 0.105, 'mist');
              m.part(
                'ink',
                (t) => {
                  for (const e of [-1, 1])
                    for (let i = 0; i < 3; i++)
                      pipe(
                        t,
                        [
                          v(e * (0.3 + i * 0.05), 1.79 - i * 0.015, -1.18 + i * 0.02),
                          v(e * (0.36 + i * 0.07), 1.88 - i * 0.03, -1.22 + i * 0.02),
                        ],
                        0.011,
                        3,
                      );
                  smile(t, 0.24, 1.02, -1.23, 0.24, 0.018);
                },
                flat,
              );
              m.part('coral', (t) => {
                for (const e of [-1, 1]) ball(t, e * 0.52, 1.38, -1.06, 0.1, 0.7, 8, 4);
              });
              m.part(
                'ivory',
                (t) => {
                  for (const e of [-1, 1])
                    pipe(
                      t,
                      bend([e * 0.36, 1.12, -1.15], [e * 0.44, 0.85, -1.4], [e * 0.4, 1.02, -1.68], 5),
                      [0.085, 0.08, 0.07, 0.055, 0.035, 0.01],
                      8,
                    );
                },
                shiny,
              );
              // The trunk: it holds up the small mirror, to see how he looks.
              m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 1.4, -1.1], by: 0.16, every: 2 }, () => {
                m.part(
                  o.skin,
                  (t) =>
                    pipe(
                      t,
                      [
                        v(0, 1.42, -1.05),
                        v(0, 1.18, -1.3),
                        v(-0.02, 0.86, -1.44),
                        v(-0.12, 0.62, -1.6),
                        v(-0.32, 0.56, -1.8),
                        v(-0.52, 0.72, -1.94),
                        v(-0.56, 0.95, -1.96),
                      ],
                      [0.24, 0.21, 0.175, 0.15, 0.13, 0.115, 0.12],
                      12,
                    ),
                  { gloss: 0.15 },
                );
                m.part(
                  `${o.skin}-`,
                  (t) => {
                    for (const [a, b, c, r] of [
                      [0, 1.02, -1.38, 0.195],
                      [-0.05, 0.74, -1.52, 0.165],
                      [-0.21, 0.57, -1.7, 0.142],
                    ] as const)
                      hoop(t, a, b, c, r, 0.014, 12, 4);
                  },
                  { gloss: 0.15 },
                );
                m.part(
                  'gold',
                  (t) => {
                    pipe(t, [v(-0.57, 0.9, -1.98), v(-0.58, 1.22, -2.0)], 0.035, 6);
                    pipe(
                      t,
                      Array.from({ length: 19 }, (_, i) =>
                        v(-0.58 + cos((i / 18) * TAU) * 0.2, 1.43 + sin((i / 18) * TAU) * 0.25, -2.0),
                      ),
                      0.035,
                      5,
                    );
                  },
                  shiny,
                );
                m.part(
                  'ice',
                  (t) => {
                    const q = Array.from({ length: 18 }, (_, i) =>
                      v(-0.58 + cos((i / 18) * TAU) * 0.19, 1.43 + sin((i / 18) * TAU) * 0.24, -2.0),
                    );
                    facing2(t, q);
                  },
                  { gloss: 1 },
                );
              });
              for (const e of [-1, 1])
                m.move(
                  { k: 'swing', axis: [0, 1, 0], at: [e * 0.6, 1.6, -0.42], by: e * 0.42, every: 1 },
                  () => {
                    const ear = Array.from({ length: 14 }, (_, i) => {
                      const a = (i / 14) * TAU;
                      return [cos(a) * 0.56 + 0.44 + (sin(a) < 0 ? -0.08 : 0.06), sin(a) * 0.66] as const;
                    });
                    m.part(
                      o.skin,
                      (t) => {
                        const q = ear.map(([a, b]) => v(e * (0.55 + a), 1.62 + b, -0.45 - a * 0.22));
                        facing(t, q, [0, 0, -1]);
                        facing(
                          t,
                          q.map(([a, b, c]) => v(a, b, c + 0.05)),
                          [0, 0, 1],
                        );
                        for (let i = 0; i < 14; i++) {
                          const [a, b] = [q[i]!, q[(i + 1) % 14]!];
                          facing2(t, [a, b, v(b[0], b[1], b[2] + 0.05), v(a[0], a[1], a[2] + 0.05)]);
                        }
                      },
                      { gloss: 0.15 },
                    );
                    m.part(
                      'flamingo',
                      (t) =>
                        facing(
                          t,
                          ear.map(([a, b]) =>
                            v(e * (0.55 + 0.1 + a * 0.76), 1.62 + b * 0.76, -0.462 - (0.1 + a * 0.76) * 0.22),
                          ),
                          [0, 0, -1],
                        ),
                      matt,
                    );
                  },
                );
              m.move({ k: 'bob', way: [0, 0.16, 0], every: 1 }, () =>
                m.at({ at: [0, 2.36, -0.42], tip: -5 }, () => crown(m, 0.44, 0.55, 8, 'gold', 'tomato', 2)),
              );
            });
          },
        );
        // The tailor of kings, up a ladder with the tape: a mouse.
        m.part(
          'larch',
          (t) => {
            for (const e of [-1, 1])
              pipe(t, [v(1.3 + e * 0.19, 0, -1.32), v(1.18 + e * 0.15, 2.0, -0.98)], 0.03, 5);
            for (let i = 1; i < 8; i++)
              pipe(
                t,
                [
                  v(1.3 - i * 0.015 - 0.18, i * 0.25, -1.32 + i * 0.042),
                  v(1.3 - i * 0.015 + 0.18, i * 0.25, -1.32 + i * 0.042),
                ],
                0.022,
                5,
              );
          },
          satin,
        );
        m.at({ at: [1.18, 1.98, -1.0], deg: -55, scale: 1.1 }, () => mouse(m, 'crema', 1));
        m.part(
          'sunflower',
          (t) => {
            const q = bend([1.1, 2.24, -1.1], [0.5, 2.55, -1.15], [-0.36, 2.3, -0.98], 9);
            for (let i = 0; i < 9; i++)
              facing2(t, [
                q[i]!,
                q[i + 1]!,
                v(q[i + 1]![0], q[i + 1]![1] - 0.075, q[i + 1]![2]),
                v(q[i]![0], q[i]![1] - 0.075, q[i]![2]),
              ]);
          },
          matt,
        );
      });
    });
    m.solid(-1.3 * s, 1.3 * s, -1.3 * s, 0, 2.6 * s);
    m.solid(1.0 * s, 1.55 * s, -1.5 * s, -0.85 * s, 1.2);
    m.place([-0.55 * s, 0, -2.6 * s], 'watch', 'stand', 180);
  },
});

/** The cushion that must not be sat on. Somebody very small is sitting on it. */
export const cushion = piece({
  id: 'in_c213_5_cushion',
  name: 'Do not sit',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato') },
  build(o, m) {
    m.part(
      'snow',
      (t) => {
        drum(t, 0, 0, 0, 0.14, 0.52, 24, 0.03);
        lathe(t, [p(0.4, 0.14), p(0.3, 0.24), p(0.27, 0.72), p(0.38, 0.86), p(0.48, 0.92), p(0, 0.92)], 20);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        hoop(t, 0, 0.24, 0, 0.31, 0.03, 20, 5);
        hoop(t, 0, 0.8, 0, 0.35, 0.025, 20, 5);
      },
      shiny,
    );
    m.toy(
      {
        name: 'the royal cushion',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: [
          'DO NOT SIT. …Oh. Your Majesty.',
          'She’s the queen of about this much.',
          'One is not amused. One is quite comfy, though.',
          'She’s ruled this cushion for nine years. No complaints.',
          'She’d like the hoover to be quieter. By royal decree.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            soft(t, -0.44, 0.44, 0.92, 1.17, -0.44, 0.44, 0.11);
          },
          matt,
        );
        m.part(
          'gold',
          (t) => {
            for (const a of [-1, 1])
              for (const b of [-1, 1]) {
                ball(t, a * 0.44, 1.04, b * 0.44, 0.055, 1, 8, 5);
                lathe(t, [p(0.02, 1.0), p(0.055, 0.86), p(0.03, 0.85)], 8, a * 0.48, b * 0.48);
              }
          },
          shiny,
        );
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.5 }, () => {
          // The queen: a snail, with a very small crown and the palace on her back.
          m.at({ at: [0, 1.16, 0], deg: 52, scale: 1.05 }, () => {
            m.part(
              'sunflower',
              (t) => {
                pipe(
                  t,
                  [
                    v(0, 0.045, 0.3),
                    v(0, 0.06, 0.05),
                    v(0, 0.07, -0.16),
                    v(0, 0.17, -0.25),
                    v(0, 0.3, -0.27),
                  ],
                  [0.015, 0.075, 0.085, 0.075, 0.08],
                  9,
                );
                for (const s of [-1, 1])
                  pipe(t, [v(s * 0.035, 0.34, -0.28), v(s * 0.075, 0.47, -0.31)], 0.014, 5);
              },
              { gloss: 0.6 },
            );
            m.part(
              'flamingo',
              (t) => {
                pipe(t, [v(-0.09, 0.25, 0.06), v(0.09, 0.25, 0.06)], [0.17, 0.17], 16);
              },
              shiny,
            );
            m.part(
              'plum',
              (t) => {
                for (const s of [-1, 1])
                  pipe(
                    t,
                    Array.from({ length: 16 }, (_, i) => {
                      const a = i * 0.72;
                      const r = 0.15 - i * 0.0088;
                      return v(s * 0.1, 0.25 + sin(a) * r, 0.06 + cos(a) * r);
                    }),
                    0.016,
                    4,
                  );
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.078, 0.49, -0.315, 0.042, 1, 8, 5);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.078, 0.488, -0.35, 0.02, 1, 6, 4);
                smile(t, 0, 0.275, -0.35, 0.06, 0.007);
              },
              shiny,
            );
            m.at({ at: [0, 0.37, -0.26], scale: 0.62 }, () => crown(m, 0.085, 0.11, 5));
          });
        });
        for (let i = 0; i < 3; i++)
          appears(m, [0, 2, 0], () =>
            m.part(
              'neonyellow',
              (t) => {
                const a = -0.7 + i * 0.7;
                pipe(
                  t,
                  [v(sin(a) * 0.5, 1.45 + cos(a) * 0.5, 0), v(sin(a) * 0.72, 1.45 + cos(a) * 0.72, 0)],
                  0.024,
                  5,
                );
              },
              lit,
            ),
          );
      },
    );
    // The sign: a chair, crossed out.
    m.at({ at: [0.86, 0, -0.3], deg: -8 }, () => {
      m.part(
        'gold',
        (t) => {
          drum(t, 0, 0, 0, 0.05, 0.2, 16, 0.015);
          pipe(t, [v(0, 0.05, 0), v(0, 0.75, 0)], 0.022, 6);
        },
        shiny,
      );
      m.part('snow', (t) => pipe(t, [v(0, 0.96, 0.02), v(0, 0.96, -0.02)], 0.23, 20), satin);
      m.part(
        'navy',
        (t) => {
          box(t, -0.08, 0.08, 0.94, 0.97, -0.035, -0.02, ['z+']);
          box(t, 0.05, 0.08, 0.95, 1.1, -0.035, -0.02, ['z+']);
          for (const a of [-0.08, 0.05]) box(t, a, a + 0.03, 0.84, 0.95, -0.035, -0.02, ['z+']);
        },
        flat,
      );
      m.part(
        'red',
        (t) => {
          pipe(
            t,
            Array.from({ length: 19 }, (_, i) =>
              v(cos((i / 18) * TAU) * 0.22, 0.96 + sin((i / 18) * TAU) * 0.22, -0.025),
            ),
            0.024,
            5,
          );
          pipe(t, [v(0.15, 1.11, -0.045), v(-0.15, 0.81, -0.045)], 0.02, 4);
        },
        shiny,
      );
    });
    m.solidRound(0, 0, 0.5, 1.6);
    m.place([-0.4, 0, -1.15], 'watch', 'stand', 170);
  },
});

/** The footman at the door. It bows; it's a very low bow, for a door. */
export const footman = piece({
  id: 'in_c213_5_footman',
  name: 'Footmen, bowing',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { gap: size('Apart', 3.2, 2, 5, 0.1), skin: skin('tomato') },
  build(o, m) {
    m.toy(
      {
        name: 'the footmen',
        kind: 'once',
        secs: 3.2,
        sound: 'horn',
        says: [
          'Presenting… sorry, who are you?',
          'Your Majesty! No? Your Mister?',
          'We bow to everybody. It’s our backs that mind.',
          'Mind the carpet, it’s royal. That bit’s jam.',
        ],
      },
      () => {
        for (const s of [-1, 1])
          m.at({ at: [(s * o.gap) / 2, 0, 0], deg: s * 78, scale: 1.35 }, () =>
            m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.14, 0], by: -0.42, every: 3.2 }, () =>
              folk(m, {
                c: 'snow',
                belly: 'snow',
                ear: 'none',
                arms: 'none',
                feet: 'sunflower',
                nose: 'sunflower',
                head: () => {
                  m.part(
                    'sunflower',
                    (t) => {
                      pipe(t, [v(0, -0.02, -0.17), v(0, -0.045, -0.32)], [0.07, 0.045], 8);
                      soft(t, -0.075, 0.075, -0.06, -0.025, -0.36, -0.16, 0.015);
                    },
                    satin,
                  );
                  m.part(
                    'snow',
                    (t) => {
                      for (const e of [-1, 1])
                        for (let i = 0; i < 3; i++)
                          pipe(
                            t,
                            [v(e * 0.2, 0.08 - i * 0.075, -0.05), v(e * 0.2, 0.08 - i * 0.075, 0.07)],
                            0.04,
                            7,
                          );
                      ball(t, 0, 0.15, 0.03, 0.18, 0.6, 12, 6);
                    },
                    matt,
                  );
                  m.part(
                    'navy',
                    (t) => {
                      board(
                        t,
                        [p(-0.24, 0.2), p(0.24, 0.2), p(0.12, 0.34), p(0, 0.38), p(-0.12, 0.34)],
                        -0.09,
                        0.14,
                        0.02,
                      );
                    },
                    satin,
                  );
                  m.part(
                    'gold',
                    (t) => pipe(t, [v(-0.24, 0.21, -0.1), v(0, 0.2, -0.12), v(0.24, 0.21, -0.1)], 0.014, 4),
                    shiny,
                  );
                },
                body: () => {
                  m.part(
                    o.skin,
                    (t) => {
                      lathe(t, [p(0.225, 0.08), p(0.22, 0.2), p(0.2, 0.36), p(0.13, 0.49)], 14);
                      for (const e of [-1, 1])
                        pipe(
                          t,
                          [v(e * 0.17, 0.42, 0), v(e * 0.25, 0.28, -0.03), v(e * 0.22, 0.16, -0.06)],
                          [0.055, 0.06, 0.05],
                          7,
                        );
                    },
                    satin,
                  );
                  m.part(
                    'gold',
                    (t) => {
                      for (let i = 0; i < 4; i++)
                        ball(t, 0, 0.14 + i * 0.09, -0.218 + i * 0.016, 0.02, 1, 6, 3);
                      for (const e of [-1, 1]) ball(t, e * 0.17, 0.46, 0, 0.06, 0.6, 8, 4);
                    },
                    shiny,
                  );
                },
              }),
            ),
          );
        // A paper trumpet's worth of trumpet: long, with its flag.
        for (const s of [-1, 1])
          during(m, 0.2, 2.9, () =>
            m.part(
              'gold',
              (t) => {
                pipe(
                  t,
                  [
                    v(s * (o.gap / 2 - 0.42), 1.35, -0.04),
                    v(s * (o.gap / 2 - 0.95), 1.6, -0.04),
                    v(s * (o.gap / 2 - 1.1), 1.68, -0.04),
                  ],
                  [0.025, 0.035, 0.12],
                  8,
                );
              },
              shiny,
            ),
          );
      },
    );
    for (const s of [-1, 1]) m.solidRound((s * o.gap) / 2, 0, 0.32, 1.7);
  },
});

/** A runner, with gold edges, up to where it matters. */
export const carpet = piece({
  id: 'in_c213_5_carpet',
  name: 'Royal carpet',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    l: size('Length', 4.4, 1, 9, 0.1),
    w: size('Width', 1.5, 0.8, 3, 0.1),
    skin: skin('tomato'),
    n: count('Crowns on it', 3, 0, 8),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.l / 2];
    m.part(o.skin, (t) => box(t, -x, x, 0, 0.014, -z, z, ['y-']), matt);
    m.part(
      'sunflower',
      (t) => {
        for (const s of [-1, 1])
          facing(
            t,
            [
              v(s * (x - 0.07), 0.017, -z),
              v(s * (x - 0.14), 0.017, -z),
              v(s * (x - 0.14), 0.017, z),
              v(s * (x - 0.07), 0.017, z),
            ],
            [0, 1, 0],
          );
        for (let i = 0; i < o.n; i++) {
          const c = -z + ((i + 0.5) * o.l) / o.n;
          for (const [a, b] of [
            [
              [-0.26, -0.14],
              [0.26, -0.14],
            ],
            [
              [0.26, -0.14],
              [0.3, 0.2],
            ],
            [
              [0.3, 0.2],
              [0.12, 0],
            ],
            [
              [0.12, 0],
              [0, 0.26],
            ],
            [
              [0, 0.26],
              [-0.12, 0],
            ],
            [
              [-0.12, 0],
              [-0.3, 0.2],
            ],
            [
              [-0.3, 0.2],
              [-0.26, -0.14],
            ],
          ] as const)
            facing(
              t,
              [
                v(-a![0]!, 0.018, c + a![1]!),
                v(-b![0]!, 0.018, c + b![1]!),
                v(-b![0]! * 0.82, 0.018, c + b![1]! * 0.8),
                v(-a![0]! * 0.82, 0.018, c + a![1]! * 0.8),
              ],
              [0, 1, 0],
            );
        }
      },
      flat,
    );
  },
});

/** Points and jewels along the top of a wall: the room wears one too. */
export const points = piece({
  id: 'in_c213_5_points',
  name: 'Crown along the wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 5, 1, 12, 0.1),
    h: size('Height', 0.75, 0.3, 1.4, 0.05),
    n: count('Points', 6, 2, 14),
    gem: count('First jewel', 0, 0, 3),
    skin: skin('sunflower'),
  },
  build(o, m) {
    const x = o.w / 2;
    // Its zero is the top; it hangs down in points, like the crown upside down… no: like bunting that has come into money.
    m.part(
      o.skin,
      (t) => {
        const q = [p(x, 0), p(-x, 0)];
        for (let i = 0; i <= o.n * 2; i++) q.push(p(-x + (i * o.w) / (o.n * 2), i % 2 ? -o.h : -o.h * 0.36));
        for (let i = 0; i < o.n * 2; i++) {
          const a = -x + (i * o.w) / (o.n * 2);
          const b = a + o.w / (o.n * 2);
          facing(
            t,
            [
              v(a, 0, -0.05),
              v(b, 0, -0.05),
              v(b, (i + 1) % 2 ? -o.h : -o.h * 0.36, -0.05),
              v(a, i % 2 ? -o.h : -o.h * 0.36, -0.05),
            ],
            [0, 0, -1],
          );
        }
      },
      shiny,
    );
    GEMS.forEach((c, j) =>
      m.part(
        c === 'ruby' ? 'jam' : c,
        (t) => {
          for (let i = 0; i < o.n; i++)
            if ((i + o.gem) % 4 === j) {
              const a = -x + ((i + 0.5) * o.w) / o.n;
              ball(t, a, -o.h * 0.34, -0.05, 0.1, 1.2, 9, 5);
              ball(t, a, -o.h - 0.05, -0.05, 0.05, 1, 7, 4);
            }
        },
        { gloss: 1, glow: 0.45 },
      ),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C213-5',
  name: 'Jewelled chequer tower',
  w: 11.4,
  d: 9,
  h: 4,
  shape: 'cut',
  dim: 0.35,
  floor: 'check',
  paper: 'half',
  paint: {
    wall: 'periwinkle',
    wall2: 'plum',
    floor: 'oat',
    floor2: 'periwinkle',
    trim: 'sunflower',
    wood: 'walnut',
    metal: 'gold',
    one: 'tomato',
    two: 'plum',
    three: 'sunflower',
  },
  says: [
    'Do you have anything in “slightly important”?',
    'I’m next. I’m a prince. Of a sort.',
    'It’s heavier than it looks. So’s he.',
    'I only wanted a hat.',
    'Try nodding. Not that hard.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.9, h: 2.7, glass: true, c: 'plum' },
    { kind: 'window', wall: 'front', along: 2.9, w: 1.9, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'front', along: -2.9, w: 1.9, h: 1.9, up: 0.6, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_c213_5_points', wall: ['back', 0, 3.95], o: { w: 6.9, n: 8, h: 0.7 } },
    { p: 'in_c213_5_elephant', wall: ['back', 2.05], o: { s: 1 } },
    { p: 'in_c213_5_sizes', wall: ['back', -1.5], o: { w: 3.9 } },
    { p: 'in_c213_5_carpet', at: [0, 0, -1.3], o: { l: 4.6, w: 1.6, n: 3 } },
    { p: 'in_c213_5_cushion', at: [0.2, 0, 1.75] },
    { p: 'in_c213_5_footman', at: [0, 0, -2.2], o: { gap: 3.4 } },
    { p: 'in_armchair', at: [4.1, 0, 0.2], deg: 60, o: { skin: 'plum', pillow: 'sunflower' } },
    { p: 'in_tower_lamp', at: [3.5, 0, -2.5], o: { drop: 0.4, skin: 'plum', power: 2 } },
    { p: 'in_tower_lamp', at: [-3.7, 0, -2.6], o: { drop: 0.4, skin: 'plum', power: 2 } },
    { p: 'in_doormat', at: [0, 0, -4.1], o: { w: 1.6, skin: 'plum' } },
  ],
};
export default room;
