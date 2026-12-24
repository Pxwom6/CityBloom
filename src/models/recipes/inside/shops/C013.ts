import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
import {
  ball,
  bend,
  board,
  box,
  cos,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type P2,
  type Tris,
} from '../../../../inside/shapes';
import { bow, disc, eyes, flat, folk, hat, matt, satin, shiny } from './_folk';

/** The cinema, once the lights are down: tonight, and every night, a film about this town, and a duck. */

const lit = (g: number) => ({ glow: g, casts: false, crease: 0 }) as const;

/** The screen, in its gold steps, between its curtains; and what is on. */
export const screen = piece({
  id: 'in_c013_screen',
  name: 'Big screen, with a film on',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 5.4, 3, 8, 0.1), h: size('Height', 2.7, 1.6, 4, 0.1) },
  build(o, m) {
    const { w, h } = o;
    const y0 = 0.85;
    // A stage, a gold surround in three steps.
    m.part('walnut', (t) => soft(t, -w / 2 - 0.9, w / 2 + 0.9, 0, 0.5, -0.85, 0, 0.04), satin);
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < 3; i++) {
          const e = 0.1 + i * 0.16;
          const top = y0 + h + 0.36 - i * 0.12;
          for (const s of [-1, 1])
            soft(t, s * (w / 2 + e) - 0.075, s * (w / 2 + e) + 0.075, 0.5, top, -0.16 + i * 0.03, 0, 0.012);
        }
        soft(t, -w / 2 - 0.12, w / 2 + 0.12, y0 + h, y0 + h + 0.3, -0.16, 0, 0.02);
        soft(t, -w * 0.3, w * 0.3, y0 + h + 0.28, y0 + h + 0.46, -0.13, 0, 0.02);
        soft(t, -w * 0.15, w * 0.15, y0 + h + 0.44, y0 + h + 0.6, -0.1, 0, 0.02);
        soft(t, -w / 2 - 0.9, w / 2 + 0.9, 0.46, 0.54, -0.9, -0.8, 0.02);
      },
      shiny,
    );
    m.toy(
      {
        name: 'film',
        on: true,
        sound: 'drum',
        says: [
          'THE DUCK. It’s back. It’s bigger. It’s still a duck.',
          'Look, that’s our street! That was our street.',
          'Spoiler: it wanted bread.',
          'Filmed here, last Tuesday. It was that Tuesday.',
        ],
      },
      () => {
        const [W, H] = [w - 0.04, h - 0.04];
        const at = (x: number, y: number): P2 => p(-x * W * 0.5, y0 + H * y + 0.02);
        const rect = (x0: number, x1: number, a: number, b: number): P2[] => [
          at(x0, a),
          at(x1, a),
          at(x1, b),
          at(x0, b),
        ];
        m.part('screen', (t) => board(t, rect(-1, 1, 0.3, 1), -0.04, 0.02), lit(1));
        m.part('butter', (t) => board(t, rect(-1, 1, 0.3, 0.52), -0.044, 0.01), lit(1));
        m.part(
          'snow',
          (t) => {
            for (const [x, y, r] of [
              [-0.7, 0.86, 0.14],
              [-0.6, 0.89, 0.18],
              [-0.5, 0.86, 0.13],
              [0.72, 0.8, 0.13],
              [0.8, 0.82, 0.16],
            ] as const)
              board(t, round(12, r, ...(at(x, y) as [number, number])), -0.05, 0.01);
          },
          lit(1),
        );
        m.part(
          'meadow',
          (t) => {
            for (const [x, k] of [
              [-0.6, 0.62],
              [0.35, 0.8],
            ] as const)
              board(
                t,
                Array.from({ length: 13 }, (_, i) =>
                  at(
                    Math.max(-1, Math.min(1, x + cos((i / 12) * 3.1416) * k)),
                    0.3 + sin((i / 12) * 3.1416) * 0.17,
                  ),
                ),
                -0.055,
                0.01,
              );
          },
          lit(0.9),
        );
        // The duck: as tall as the town hall was.
        m.move({ k: 'bob', way: [0, h * 0.1, 0], every: 1.9 }, () =>
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [-w * 0.09, y0 + 0.3 * h, 0], by: 0.05, every: 1.3 },
            () => {
              const [X, Y] = at(0.2, 0.66);
              const s = h * 0.22;
              m.part(
                'sunflower',
                (t) => {
                  board(t, round(20, s, X, Y), -0.07, 0.02, 0.01);
                  board(
                    t,
                    [
                      p(X - s * 1.7, Y - s * 0.9),
                      p(X - s * 1.5, Y - s * 1.6),
                      p(X + s * 1.3, Y - s * 1.6),
                      p(X + s * 1.2, Y - s * 0.6),
                      p(X + s * 0.6, Y - s * 0.5),
                      p(X - s * 0.8, Y - s * 0.7),
                    ],
                    -0.068,
                    0.02,
                    0.01,
                  );
                },
                lit(1),
              );
              m.part(
                'marigold',
                (t) =>
                  board(
                    t,
                    [
                      p(X + s * 0.75, Y + s * 0.18),
                      p(X + s * 1.65, Y + s * 0.16),
                      p(X + s * 1.6, Y - s * 0.08),
                      p(X + s * 1.2, Y - s * 0.16),
                      p(X + s * 1.55, Y - s * 0.3),
                      p(X + s * 0.8, Y - s * 0.36),
                    ],
                    -0.085,
                    0.02,
                  ),
                lit(1),
              );
              m.part(
                'snow',
                (t) => board(t, round(12, s * 0.26, X + s * 0.35, Y + s * 0.3), -0.082, 0.02),
                lit(1),
              );
              m.part(
                'ink',
                (t) => {
                  board(t, round(9, s * 0.13, X + s * 0.42, Y + s * 0.28), -0.095, 0.02);
                  board(
                    t,
                    [
                      p(X + s * 0.05, Y + s * 0.66),
                      p(X + s * 0.6, Y + s * 0.5),
                      p(X + s * 0.58, Y + s * 0.6),
                      p(X + s * 0.05, Y + s * 0.78),
                    ],
                    -0.095,
                    0.02,
                  );
                },
                lit(0.2),
              );
            },
          ),
        );
        // The town in front of it, and everybody leaving by bus.
        for (const [x, k, c, r] of [
          [-0.82, 0.3, 'coral', 'plum'],
          [-0.52, 0.4, 'powder', 'navy'],
          [-0.2, 0.27, 'flamingo', 'teal'],
          [0.12, 0.33, 'marigold', 'tomato'],
          [0.5, 0.3, 'lagoon', 'plum'],
          [0.82, 0.42, 'coral', 'navy'],
        ] as const) {
          m.part(c, (t) => board(t, rect(x - 0.13, x + 0.13, 0.12, 0.12 + k), -0.1, 0.02), lit(0.9));
          m.part(
            r,
            (t) => board(t, [at(x - 0.16, 0.12 + k), at(x + 0.16, 0.12 + k), at(x, 0.25 + k)], -0.105, 0.02),
            lit(0.8),
          );
          m.part(
            'butter',
            (t) => {
              for (const s of [-1, 1])
                board(
                  t,
                  rect(x + s * 0.06 - 0.03, x + s * 0.06 + 0.03, 0.2 + k * 0.3, 0.29 + k * 0.3),
                  -0.108,
                  0.02,
                );
            },
            lit(1),
          );
        }
        m.part('dusk', (t) => board(t, rect(-1, 1, 0, 0.13), -0.11, 0.02), lit(0.8));
        m.move({ k: 'ride', way: [-w * 0.82, 0, 0], every: 4.5, phase: 0.3 }, () => {
          const [x] = at(-0.82, 0);
          const y = y0 + 0.05 * h;
          m.part(
            'tomato',
            (t) =>
              board(
                t,
                [p(x - 0.33, y), p(x + 0.33, y), p(x + 0.33, y + 0.3), p(x - 0.33, y + 0.3)],
                -0.135,
                0.02,
                0.01,
              ),
            lit(1),
          );
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 4; i++)
                board(
                  t,
                  [
                    p(x - 0.28 + i * 0.145, y + 0.13),
                    p(x - 0.17 + i * 0.145, y + 0.13),
                    p(x - 0.17 + i * 0.145, y + 0.25),
                    p(x - 0.28 + i * 0.145, y + 0.25),
                  ],
                  -0.14,
                  0.02,
                );
            },
            lit(1),
          );
          m.part(
            'ink',
            (t) => {
              for (const q of [-0.2, 0.2]) board(t, round(10, 0.07, x + q, y), -0.145, 0.03);
            },
            lit(0.2),
          );
        });
        m.lamp([0, y0 + h * 0.55, -1.5], 'screen', 1.7, 7);
        m.lamp([0, y0 + h * 0.4, -3], 'butter', 0.7, 6);
      },
    );
    // The curtains, held back with rope.
    for (const s of [-1, 1]) {
      m.part(
        'red',
        (t) => {
          for (let i = 0; i < 6; i++) {
            const x = s * (w / 2 + 0.3 + i * 0.13);
            pipe(
              t,
              [
                v(x - s * (0.35 - i * 0.055), y0 + h + 0.55, -0.3 - (i % 2) * 0.07),
                v(x - s * (0.12 - i * 0.03), y0 + h * 0.62, -0.32 - (i % 2) * 0.07),
                v(s * (w / 2 + 0.55 + i * 0.05), 1.55, -0.32),
                v(x + s * 0.02, 0.52, -0.32 - (i % 2) * 0.07),
              ],
              [0.13, 0.12, 0.075, 0.12],
              7,
            );
          }
        },
        { gloss: 0.35 },
      );
      m.part(
        'gold',
        (t) => {
          pipe(
            t,
            bend(
              [s * (w / 2 + 0.42), 1.66, -0.38],
              [s * (w / 2 + 0.68), 1.36, -0.55],
              [s * (w / 2 + 0.98), 1.68, -0.3],
              6,
            ),
            0.04,
            6,
          );
          lathe(
            t,
            [p(0, 1.1), p(0.07, 1.12), p(0.045, 1.34), p(0.055, 1.42), p(0, 1.46)],
            8,
            s * (w / 2 + 0.66),
            -0.52,
          );
        },
        shiny,
      );
    }
    m.part(
      'red',
      (t) => {
        for (let i = 0; i < 7; i++) {
          const x = (i - 3) * (w / 6.4);
          pipe(
            t,
            bend(
              [x - w / 12.8, y0 + h + 0.56, -0.3],
              [x, y0 + h - 0.02, -0.42],
              [x + w / 12.8, y0 + h + 0.56, -0.3],
              6,
            ),
            0.11,
            7,
          );
        }
      },
      { gloss: 0.35 },
    );
    m.solid(-w / 2 - 0.9, w / 2 + 0.9, -0.85, 0, 4);
  },
});

/** He did ask for the back row. Tap him: he does his best. */
export const giraffe = piece({
  id: 'in_c013_giraffe',
  name: 'Giraffe in the way',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { tall: size('Neck', 1.35, 0.5, 2.5, 0.05) },
  build(o, m) {
    const h = o.tall;
    m.part(
      'sunflower',
      (t) => {
        ball(t, 0, 0.62, 0, 0.27, 1.15, 13, 8);
        for (const s of [-1, 1])
          pipe(t, [v(s * 0.13, 0.45, -0.05), v(s * 0.16, 0.42, -0.4), v(s * 0.16, 0.06, -0.44)], 0.075, 8);
      },
      satin,
    );
    m.part(
      'coffee',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.16, 0.05, -0.47, 0.09, 0.7, 8, 4);
      },
      satin,
    );
    m.toy(
      {
        name: 'giraffe',
        kind: 'once',
        secs: 4,
        sound: 'creak',
        says: [
          'Sorry. Sorry! Is that better?',
          'Can you see? I can see. It’s very good.',
          'It’s not a hat. I took the hat off.',
        ],
      },
      () => {
        const spot = (t: Tris, y: number, a: number, r: number) =>
          ball(t, sin(a) * 0.075, y, cos(a) * 0.075, r, 1.15, 7, 4);
        m.part('sunflower', (t) => pipe(t, [v(0, 0.8, 0), v(0, 0.95, 0.01)], [0.16, 0.12], 10), satin);
        m.move({ k: 'open', way: [0, -h * 0.62, 0], time: 0.8 }, () => {
          m.part(
            'sunflower',
            (t) => {
              pipe(
                t,
                [v(0, 0.75, 0.01), v(0, 0.9 + h * 0.6, 0.02), v(0, 1 + h, -0.02)],
                [0.115, 0.1, 0.095],
                10,
              );
              pipe(t, [v(0, 1.08 + h, 0.05), v(0, 1.0 + h, -0.3)], [0.155, 0.1], 11);
              for (const s of [-1, 1]) {
                pipe(t, [v(s * 0.06, 1.18 + h, 0.05), v(s * 0.075, 1.36 + h, 0.05)], 0.024, 6);
                pipe(t, [v(s * 0.13, 1.12 + h, 0.07), v(s * 0.29, 1.16 + h, 0.08)], [0.05, 0.02], 7);
              }
            },
            satin,
          );
          m.part(
            'coffee',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.077, 1.38 + h, 0.05, 0.045, 1, 7, 4);
              for (let i = 0; i < 9; i++) spot(t, 1.0 + (i / 9) * h * 0.95, i * 2.2, 0.045);
            },
            matt,
          );
          m.part(
            'rust',
            (t) => {
              for (let i = 0; i < 8; i++) ball(t, 0, 0.95 + (i / 7) * h, 0.11, 0.045, 1.5, 6, 3);
            },
            matt,
          );
          for (const s of [-1, 1]) {
            m.part('snow', (t) => ball(t, s * 0.12, 1.12 + h, -0.09, 0.042, 1, 8, 5), shiny);
            m.part('ink', (t) => ball(t, s * 0.145, 1.12 + h, -0.11, 0.026, 1, 7, 4), shiny);
          }
        });
      },
    );
    m.part(
      'coffee',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4;
          ball(t, sin(a) * 0.21, 0.45 + (i / 9) * 0.38, cos(a) * 0.21, 0.07, 1, 7, 4);
        }
      },
      matt,
    );
  },
});

/** One seat along: a hat, with somebody under it. */
export const madam = piece({
  id: 'in_c013_madam',
  name: 'Hat in the way',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.at({ at: [0, 0.42, 0], scale: 1.1 }, () =>
      m.toy(
        {
          name: 'hat',
          kind: 'once',
          secs: 2.6,
          sound: 'tweet',
          says: [
            'It’s the only one I’ve got. It’s the only one anybody’s got.',
            'The bird has a ticket.',
            'Shhhh! says the hat.',
          ],
        },
        () =>
          folk(m, {
            c: 'icing',
            ear: 'none',
            muzzle: 'shell',
            sit: true,
            arms: 'front',
            belly: 'plum',
            head: () => {
              hat(m, 'plum', 'sunflower', 0.12, 0.52, 0.26, 0.2);
              m.part(
                'leaf',
                (t) => {
                  for (let i = 0; i < 6; i++)
                    ball(t, cos(i * 1.05) * 0.24, 0.19, sin(i * 1.05) * 0.24, 0.07, 0.6, 7, 4);
                },
                matt,
              );
              ['tomato', 'flamingo', 'marigold'].forEach((c, k) =>
                m.part(
                  c,
                  (t) => {
                    for (let i = 0; i < 3; i++)
                      ball(
                        t,
                        cos(i * 2.094 + k * 0.7) * 0.27,
                        0.22,
                        sin(i * 2.094 + k * 0.7) * 0.27,
                        0.07,
                        0.85,
                        8,
                        4,
                      );
                  },
                  matt,
                ),
              );
              m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.35 }, () => {
                m.part(
                  'blue',
                  (t) => {
                    ball(t, 0, 0.46, 0, 0.1, 0.95, 10, 5);
                    ball(t, 0, 0.58, -0.05, 0.07, 1, 9, 5);
                    pipe(t, [v(0, 0.47, 0.06), v(0, 0.56, 0.22)], [0.045, 0.02], 6);
                  },
                  satin,
                );
                m.at({ at: [0, 0.57, -0.11], lean: -90 }, () =>
                  m.part('marigold', (t) => lathe(t, [p(0.025, 0), p(0, 0.07)], 6), satin),
                );
              });
            },
          }),
      ),
    );
  },
});

/** One seat a time, all the way along: red, with room for the popcorn. */
export const row = piece({
  id: 'in_c013_row',
  name: 'Row of red seats',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: {
    n: count('Seats', 7, 1, 12),
    taken: count('Taken by somebody large (from the left)', 0, 0, 12),
    skin: skin('red'),
  },
  build(o, m) {
    const W = 0.78;
    for (let i = 0; i < o.n; i++) {
      const x = (i + 0.5 - o.n / 2) * W;
      m.part(
        o.skin,
        (t) => {
          soft(t, x - 0.3, x + 0.3, 0.32, 0.47, -0.3, 0.2, 0.06);
          soft(t, x - 0.3, x + 0.3, 0.42, 1.02, 0.17, 0.32, 0.07);
          soft(t, x - 0.2, x + 0.2, 0.98, 1.1, 0.18, 0.31, 0.05);
        },
        { gloss: 0.25 },
      );
    }
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i <= o.n; i++) {
          const x = (i - o.n / 2) * W;
          soft(t, x - 0.045, x + 0.045, 0.6, 0.68, -0.28, 0.24, 0.025);
          soft(t, x - 0.035, x + 0.035, 0, 0.62, -0.06, 0.2, 0.015);
        }
      },
      satin,
    );
    m.solid((-o.n / 2) * W - 0.05, (o.n / 2) * W + 0.05, -0.1, 0.32, 0.9);
    for (let i = 0; i < o.n; i++)
      if (i + 1 !== o.taken && (i * 5 + o.n) % 3 !== 1)
        m.place([(i + 0.5 - o.n / 2) * W, 0.46, -0.06], 'watch', 'sit', 0);
  },
});

/** Popcorn. It was switched off on Friday. */
export const popcorn = piece({
  id: 'in_c013_popcorn',
  name: 'Popcorn that keeps coming',
  shelf: 'shop',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    const corn = (t: Tris, x: number, y: number, z: number, i: number, r = 0.055) => {
      ball(t, x, y, z, r, 0.9, 6, 3);
      ball(t, x + (speck(i, 1) - 0.5) * 0.09, y + r * 0.5, z + (speck(i, 2) - 0.5) * 0.09, r * 0.8, 1, 5, 3);
    };
    m.part(
      'tomato',
      (t) => {
        soft(t, -0.55, 0.55, 0.22, 1.0, -0.38, 0.38, 0.03);
        soft(t, -0.6, 0.6, 2.0, 2.12, -0.43, 0.43, 0.03);
        board(t, [p(-0.55, 2.1), p(0.55, 2.1), p(0.3, 2.42), p(-0.3, 2.42)], -0.36, 0.72, 0.02);
      },
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 4; i++)
          box(t, -0.47 + i * 0.27, -0.36 + i * 0.27, 0.25, 0.97, -0.387, -0.37, ['z+']);
        board(t, star(5, 0.13, 0.06, 0, 2.25), -0.39, 0.03);
      },
      { ...satin, crease: 0 },
    );
    m.part(
      'gold',
      (t) => {
        for (const x of [-0.54, 0.54])
          for (const z of [-0.37, 0.37]) pipe(t, [v(x, 0.98, z), v(x, 2.02, z)], 0.028, 6);
      },
      shiny,
    );
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) pipe(t, [v(s * 0.58, 0.24, 0.1), v(s * 0.66, 0.24, 0.1)], 0.24, 16);
      },
      satin,
    );
    m.part(
      'sunflower',
      (t) => {
        for (const s of [-1, 1]) pipe(t, [v(s * 0.65, 0.24, 0.1), v(s * 0.68, 0.24, 0.1)], 0.15, 12);
      },
      shiny,
    );
    m.toy(
      {
        name: 'popcorn',
        on: true,
        sound: 'pop',
        says: [
          'It won’t stop. We’ve tried being firm.',
          'Small, medium, or avalanche?',
          'Pop. Pop pop. Pop. POP.',
        ],
      },
      () => {
        m.part('bulb', (t) => soft(t, -0.4, 0.4, 1.96, 2.0, -0.3, 0.3, 0.01), { glow: 1 });
        m.lamp([0, 1.5, -0.6], 'bulb', 1.1, 3.4);
        for (let i = 0; i < 6; i++)
          m.move({ k: 'ride', way: [0, -0.62, 0], every: 1.1, phase: i / 6 }, () =>
            m.part('cream2', (t) => corn(t, -0.3 + (i % 3) * 0.3, 1.85, -0.18 + (i % 2) * 0.3, i), {
              gloss: 0.1,
            }),
          );
        for (let i = 0; i < 5; i++)
          m.move({ k: 'ride', way: [0.05 * (i - 2), -0.85, -0.12], every: 0.9, phase: i / 5 }, () =>
            m.part('cream2', (t) => corn(t, 0.1 * (i - 2), 1.0, -0.5, i + 9), { gloss: 0.1 }),
          );
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.75, 0], by: 0.25, every: 0.7 }, () =>
          m.part(
            'chrome',
            (t) => {
              lathe(t, [p(0, 1.55), p(0.17, 1.56), p(0.2, 1.74), p(0.17, 1.76), p(0, 1.76)], 12);
              pipe(t, [v(0, 1.76, 0), v(0, 1.98, 0)], 0.02, 5);
            },
            shiny,
          ),
        );
      },
    );
    m.part(
      'cream2',
      (t) => {
        for (let i = 0; i < 34; i++)
          corn(t, (speck(i, 3) - 0.5) * 0.92, 1.03 + speck(i, 5) * 0.2, (speck(i, 7) - 0.5) * 0.6, i, 0.062);
        // Out of the hatch, down the front, and off across the carpet.
        for (let i = 0; i < 60; i++) {
          const a = speck(i, 11) * 3.1416;
          const q = speck(i, 13);
          const r = q * 0.95;
          corn(t, cos(a) * r * 0.95, 0.06 + (1 - q) * 0.36, -0.42 - sin(a) * r * 0.75, i + 40, 0.062);
        }
        for (let i = 0; i < 9; i++)
          corn(t, (speck(i, 21) - 0.5) * 2.6, 0.05, -1.2 - speck(i, 23) * 0.7, i, 0.055);
      },
      { gloss: 0.1 },
    );
    m.solid(-0.62, 0.62, -0.7, 0.42, 1.4);
    m.place([-0.25, 0, 0.85], 'serve', 'serve', 0);
    m.place([-1.05, 0, -0.85], 'shop', 'stand', -140);
  },
});

/** The usher: a torch and a bow tie. Very professional. */
export const usher = piece({
  id: 'in_c013_usher',
  name: 'Usher',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) {
          pipe(t, [v(s * 0.1, 0.05, 0), v(s * 0.08, 0.34, 0)], 0.038, 6);
          ball(t, s * 0.11, 0.045, -0.04, 0.075, 0.6, 8, 4);
        }
      },
      shiny,
    );
    m.toy(
      {
        name: 'usher',
        kind: 'switch',
        on: true,
        sound: 'click',
        says: [
          'This way. Mind the bag. Mind the leg. That’s you, there.',
          'No talking. No phones. No giraffes. Oh, well.',
          'He was a bicycle lamp. He worked his way up.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.45, every: 3.4 }, () => {
          m.part(
            'navy',
            (t) => {
              lathe(t, [p(0, 0.3), p(0.15, 0.31), p(0.16, 0.36), p(0.15, 0.95), p(0, 0.96)], 16);
            },
            shiny,
          );
          m.part(
            'gold',
            (t) => {
              for (const y of [0.42, 0.5])
                lathe(t, [p(0.158, y), p(0.168, y + 0.015), p(0.158, y + 0.03)], 16);
              for (let i = 0; i < 2; i++) ball(t, 0, 0.6 + i * 0.1, -0.155, 0.02, 1, 7, 4);
            },
            shiny,
          );
          m.at({ at: [0, 0.8, -0.15] }, () => bow(m, 'tomato', 0.34, 0));
          m.at({ at: [0, 1.0, 0], lean: -62 }, () => {
            m.part(
              'navy',
              (t) =>
                lathe(t, [p(0.15, -0.14), p(0.16, 0.04), p(0.27, 0.22), p(0.28, 0.32), p(0.25, 0.33)], 18),
              shiny,
            );
            m.part('bulb', (t) => disc(t, 0, 0.3, 0, 0.25, 18), { glow: 1, casts: false });
            eyes(m, 0, 0.18, -0.24, 0.1, 0.06);
            m.part(
              'tomato',
              (t) => {
                lathe(t, [p(0.13, -0.16), p(0.13, -0.28), p(0, -0.28)], 12);
              },
              satin,
            );
          });
          m.lamp([0, 0.9, -1.1], 'bulb', 1.3, 3);
        });
      },
    );
    m.part(
      'navy',
      (t) => {
        for (const s of [-1, 1])
          pipe(t, bend([s * 0.15, 0.72, 0], [s * 0.32, 0.6, 0], [s * 0.27, 0.42, -0.08], 4), 0.032, 6);
      },
      satin,
    );
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.27, 0.4, -0.09, 0.055, 1, 8, 4);
      },
      matt,
    );
  },
});

/** Gold fans on the wall, with a light behind each. */
export const fan = piece({
  id: 'in_c013_fan',
  name: 'Fan lamp',
  shelf: 'lights',
  zero: 'wall',
  params: { s: size('How big', 0.75, 0.3, 1.4, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'fan lamp',
        on: true,
        sound: 'click',
        says: ['Dimmed, for the kissing bits.', 'Up a bit. Down a bit. Shh.'],
      },
      () =>
        m.at({ scale: o.s }, () => {
          for (let i = 0; i < 7; i++) {
            const a = 0.35 + (i / 6) * 2.44;
            const d = 0.2;
            m.part(
              i % 2 ? 'gold' : 'bulb',
              (t) =>
                board(
                  t,
                  [
                    p(cos(a) * 0.12, sin(a) * 0.12),
                    p(cos(a - d) * 0.75, sin(a - d) * 0.75),
                    p(cos(a) * 0.86, sin(a) * 0.86),
                    p(cos(a + d) * 0.75, sin(a + d) * 0.75),
                  ],
                  -0.1 - (i % 2) * 0.03,
                  0.06,
                  0.01,
                ),
              i % 2 ? shiny : { glow: 0.9 },
            );
          }
          m.part(
            'gold',
            (t) => {
              ball(t, 0, 0.05, -0.08, 0.14, 1, 10, 6);
              lathe(t, [p(0, -0.3), p(0.06, -0.1), p(0.1, 0.02)], 8, 0, -0.08);
            },
            shiny,
          );
          m.lamp([0, 0.6, -0.5], 'bulb', 0.75, 3);
        }),
    );
  },
});

/** Stars in the carpet, and a red way down the middle. */
export const carpet = piece({
  id: 'in_c013_carpet',
  name: 'Starry carpet',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 10, 2, 14, 0.5), d: size('Depth', 6, 2, 10, 0.5) },
  build(o, m) {
    ['gold', 'coral'].forEach((c, k) =>
      m.part(
        c,
        (t) => {
          for (let i = k; i < 34; i += 2) {
            const [x, z] = [(speck(i, 31) - 0.5) * o.w, (speck(i, 37) - 0.5) * o.d];
            const q = star(4, 0.17, 0.055, 0, 0, speck(i, 41));
            for (let j = 0; j < q.length; j++) {
              const [a, b] = [q[j]!, q[(j + 1) % q.length]!];
              facing(
                t,
                [v(x, 0.007, z), v(x + a[0], 0.007, z + a[1]), v(x + b[0], 0.007, z + b[1])],
                [0, 1, 0],
              );
            }
          }
        },
        flat,
      ),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C013',
  name: 'Cinema',
  w: 10.4,
  d: 7.4,
  h: 4.5,
  dim: 0.8,
  floor: 'carpet',
  paper: 'stripes',
  paint: {
    floor: 'plum',
    floor2: 'plum',
    wall: 'wine',
    wall2: 'plum',
    trim: 'gold',
    one: 'red',
    two: 'red',
    three: 'sunflower',
    wood: 'walnut',
  },
  says: [
    'Shh. It’s starting. It started. Shh.',
    'Don’t tell me how it ends. Is it the duck?',
    'I came for the film. I stayed for the popcorn. I can’t get out.',
    'Two and a giraffe, please.',
    'They filmed it here! Look, I’m running. That’s me, running.',
  ],
  openings: [{ kind: 'door', wall: 'front', along: 0, w: 2.2, h: 2.6, glass: true, c: 'plum' }],
  pieces: [
    { p: 'in_c013_carpet', at: [0, 0, -0.6], o: { w: 10, d: 6 } },
    { p: 'in_c013_screen', wall: ['back', 0], o: { w: 5.6, h: 2.7 } },
    { p: 'in_c013_row', at: [-0.4, 0, 0.6], deg: 180, o: { n: 8, taken: 7 } },
    { p: 'in_c013_row', at: [-0.4, 0, -1.0], deg: 180, o: { n: 8, taken: 6 } },
    { p: 'in_c013_giraffe', at: [-1.18, 0, 0.65], deg: 180 },
    { p: 'in_c013_madam', at: [1.16, 0, -0.93], deg: 180 },
    { p: 'in_c013_popcorn', at: [4, 0, -1.55], deg: -16 },
    { p: 'in_c013_usher', at: [-4.1, 0, -2.2], deg: 25 },
    { p: 'in_c013_fan', wall: ['left', 0.4, 2.5], o: { s: 0.85 } },
    { p: 'in_c013_fan', wall: ['left', -2.4, 2.5], o: { s: 0.85 } },
  ],
};
export default room;
