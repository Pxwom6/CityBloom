import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  box,
  cos,
  drum,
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
import { appears, flat, shiny, someone, TAU } from './_highstreet';

/** The strongbox bank: oak, straps, a door as round as the moon, and everything in it guarded by somebody nice. */

const coin = (t: number[], x: number, y: number, z: number, r: number) =>
  drum(t, x, z, y, y + r * 0.22, r, 12, r * 0.04);

/** The box's own straps, on the inside, rivets and all. */
export const straps = piece({
  id: 'in_c122_2_straps',
  name: 'Straps and rivets',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 10, 2, 16, 0.1),
    h: size('Height', 4, 1, 6, 0.1),
    n: count('Straps', 5, 1, 10),
    skin: skin('sunflower'),
  },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const x = ((i + 0.5) / o.n - 0.5) * o.w;
          soft(t, x - 0.13, x + 0.13, 0, o.h, -0.05, 0, 0.02);
        }
        soft(t, -o.w / 2, o.w / 2, o.h - 0.2, o.h, -0.08, 0, 0.02);
        soft(t, -o.w / 2, o.w / 2, 0.55, 0.72, -0.07, 0, 0.02);
      },
      { gloss: 0.7 },
    );
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < o.n; i++)
          for (let k = 0; k < Math.floor(o.h / 0.55); k++)
            ball(t, ((i + 0.5) / o.n - 0.5) * o.w, 0.3 + k * 0.55, -0.06, 0.05, 0.9, 6, 3);
      },
      shiny,
    );
  },
});

/** The vault, its door, and who sleeps on the savings. */
export const vault = piece({
  id: 'in_c122_2_vault',
  name: 'Vault with a round door',
  shelf: 'show',
  zero: 'back',
  params: { r: size('How big', 1.3, 0.8, 2, 0.05), skin: skin('steel') },
  build(o, m) {
    const { r } = o;
    const y = r + 0.28;
    m.part('coal', (t) => board(t, round(30, r * 0.98, 0, y), -0.04, 0.03), { gloss: 0.1 });
    m.part(
      o.skin,
      (t) => {
        const q = Array.from({ length: 31 }, (_, i) =>
          v(cos((i / 30) * TAU) * (r + 0.1), y + sin((i / 30) * TAU) * (r + 0.1), -0.18),
        );
        pipe(t, q, 0.17, 7);
      },
      { gloss: 0.9 },
    );
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < 12; i++)
          ball(t, cos((i / 12) * TAU) * (r + 0.1), y + sin((i / 12) * TAU) * (r + 0.1), -0.35, 0.05, 1, 6, 4);
      },
      shiny,
    );
    m.toy(
      {
        name: 'vault door',
        sound: 'clunk',
        says: [
          'Shh. He’s only small, but he’s very good at it.',
          'Everybody’s savings. And a dragon. He came with the box.',
          'The combination? You push it.',
        ],
      },
      () => {
        m.lamp([0, y, -0.7], 'gold', 1.8, 3.5);
        m.move({ k: 'open', axis: [0, 1, 0], at: [r + 0.1, 0, -0.32], by: -1.75, time: 0.8 }, () => {
          m.part(
            o.skin,
            (t) => {
              board(t, round(30, r, 0, y), -0.5, 0.24, 0.03);
            },
            { gloss: 0.9 },
          );
          m.part(
            `${o.skin}-`,
            (t) => {
              const ring = (k: number, z: number, w: number) =>
                pipe(
                  t,
                  Array.from({ length: 27 }, (_, i) =>
                    v(cos((i / 26) * TAU) * r * k, y + sin((i / 26) * TAU) * r * k, z),
                  ),
                  w,
                  5,
                );
              ring(0.86, -0.51, 0.035);
              for (let i = 0; i < 8; i++)
                pipe(
                  t,
                  [
                    v(cos((i / 8) * TAU) * r * 0.62, y + sin((i / 8) * TAU) * r * 0.62, -0.51),
                    v(cos((i / 8) * TAU) * r * 0.94, y + sin((i / 8) * TAU) * r * 0.94, -0.51),
                  ],
                  0.05,
                  6,
                );
            },
            { gloss: 0.8 },
          );
          m.move({ k: 'open', axis: [0, 0, 1], at: [0, y, 0], by: 3.1, time: 0.5 }, () =>
            m.part(
              'gold',
              (t) => {
                const q = Array.from({ length: 21 }, (_, i) =>
                  v(cos((i / 20) * TAU) * r * 0.42, y + sin((i / 20) * TAU) * r * 0.42, -0.66),
                );
                pipe(t, q, 0.05, 7);
                for (let i = 0; i < 3; i++) {
                  const [c, s] = [cos(i * 1.047 + 0.5) * r * 0.55, sin(i * 1.047 + 0.5) * r * 0.55];
                  pipe(t, [v(-c, y - s, -0.66), v(c, y + s, -0.66)], 0.035, 6);
                  for (const k of [-1, 1]) ball(t, k * c, y + k * s, -0.66, 0.065, 1, 7, 4);
                }
                ball(t, 0, y, -0.66, 0.12, 1, 10, 6);
              },
              shiny,
            ),
          );
        });
        // The savings, and him.
        m.part(
          'gold',
          (t) => {
            const half = Array.from({ length: 15 }, (_, i) =>
              p(-cos((i / 14) * 3.14159) * r * 0.93, y - r * 0.18 - sin((i / 14) * 3.14159) * r * 0.75),
            );
            board(t, half, -0.12, 0.07);
            for (let i = 0; i < 12; i++)
              m.at(
                {
                  at: [((i * 7) % 12) * r * 0.14 - r * 0.77, y - r * 0.16 + ((i * 5) % 3) * 0.04, -0.17],
                  lean: 60 + ((i * 13) % 40),
                  tip: (i * 37) % 60,
                },
                () => m.part('gold', (q) => coin(q, 0, 0, 0, 0.12), shiny),
              );
          },
          shiny,
        );
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 1.6 }, () => {
          m.part(
            'leaf',
            (t) => {
              ball(t, 0.1, y + r * 0.08, -0.17, 0.3, 0.72, 12, 7);
              ball(t, -0.32, y + r * 0.12, -0.22, 0.2, 0.85, 11, 7);
              ball(t, -0.48, y + r * 0.05, -0.27, 0.13, 0.75, 9, 5);
              pipe(
                t,
                [
                  v(0.34, y, -0.17),
                  v(0.62, y - 0.02, -0.2),
                  v(0.72, y + 0.14, -0.2),
                  v(0.62, y + 0.24, -0.2),
                ],
                [0.13, 0.08, 0.05, 0.02],
                7,
              );
            },
            { gloss: 0.4 },
          );
          m.part(
            'sunflower',
            (t) => {
              for (let i = 0; i < 4; i++)
                board(
                  t,
                  [
                    p(-0.08 + i * 0.13, y + 0.3 - i * 0.025),
                    p(0.04 + i * 0.13, y + 0.29 - i * 0.025),
                    p(0.0 + i * 0.13, y + 0.42 - i * 0.03),
                  ],
                  -0.19,
                  0.04,
                );
              for (const s of [-1, 1])
                pipe(
                  t,
                  [v(-0.28, y + 0.28, -0.22 + s * 0.07), v(-0.24, y + 0.41, -0.22 + s * 0.09)],
                  [0.035, 0.006],
                  5,
                );
            },
            { gloss: 0.5 },
          );
          m.part(
            'ink',
            (t) => {
              box(t, -0.42, -0.34, y + r * 0.135, y + r * 0.145, -0.425, -0.4);
              for (const s of [-1, 1]) ball(t, -0.53 + s * 0.035, y + r * 0.07, -0.385, 0.014, 1, 5, 3);
            },
            flat,
          );
        });
        for (let i = 0; i < 3; i++)
          m.move({ k: 'flicker', at: [-0.55, y + 0.1, -0.4], by: 0.2, rate: 0.5 + i * 0.12, rise: 0.8 }, () =>
            appears(m, [-0.55, y + 0.1, -0.4], () =>
              m.part('mist', (t) => ball(t, -0.57 - i * 0.05, y + 0.16, -0.42, 0.07, 1, 7, 4), {
                casts: false,
              }),
            ),
          );
      },
    );
    m.solid(-r - 0.25, r + 0.25, -0.4, 0, 2);
    m.place([-0.6, 0, -1.5], 'watch', 'stand', 180);
  },
});

/** The bank. It's a pig. It always was. */
export const pig = piece({
  id: 'in_c122_2_pig',
  name: 'Pig on a throne',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.6, 1.8, 0.05), skin: skin('flamingo') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'ivory',
        (t) => {
          drum(t, 0, 0, 0, 0.16, 1.02, 28, 0.03);
          drum(t, 0, 0, 0.16, 0.32, 0.82, 26, 0.03);
        },
        { gloss: 0.6 },
      );
      m.part(
        'gold',
        (t) => {
          for (const [y, r] of [
            [0.15, 1.01],
            [0.31, 0.81],
          ] as const)
            hoop(t, 0, y, 0, r, 0.028, 28, 5);
          const back = [
            p(-0.55, 0.32),
            p(0.55, 0.32),
            p(0.62, 1.8),
            p(0.32, 1.98),
            p(0, 2.28),
            p(-0.32, 1.98),
            p(-0.62, 1.8),
          ];
          board(t, back, 0.46, 0.12, 0.02);
          for (const s of [-1, 1]) {
            ball(t, s * 0.62, 1.88, 0.52, 0.09, 1, 8, 5);
            soft(t, s * 0.62 - 0.08, s * 0.62 + 0.08, 0.78, 0.9, -0.3, 0.5, 0.03);
            pipe(t, [v(s * 0.62, 0.32, -0.2), v(s * 0.62, 0.82, -0.2)], 0.05, 7);
          }
          ball(t, 0, 2.34, 0.52, 0.09, 1, 8, 5);
        },
        shiny,
      );
      m.part(
        'wine',
        (t) => {
          board(t, [p(-0.42, 0.7), p(0.42, 0.7), p(0.48, 1.7), p(0, 2.05), p(-0.48, 1.7)], 0.42, 0.05, 0.01);
          soft(t, -0.55, 0.55, 0.32, 0.56, -0.42, 0.44, 0.08);
        },
        { gloss: 0.1 },
      );
      m.toy(
        {
          name: 'pig',
          kind: 'once',
          secs: 2.6,
          sound: 'till',
          says: [
            'Clink! Oink. In that order.',
            'He’s never been opened. He doesn’t know he can be.',
            'He pays four per cent. He keeps the other ninety-six.',
          ],
        },
        () => {
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.6, 0], by: 0.06, every: 0.5 }, () => {
            m.part(
              o.skin,
              (t) => {
                ball(t, 0, 1.06, 0.02, 0.5, 0.9, 18, 11);
                ball(t, 0, 1.12, -0.46, 0.18, 0.85, 12, 6);
                for (const s of [-1, 1]) {
                  for (const z of [-0.24, 0.22])
                    pipe(t, [v(s * 0.24, 0.8, z), v(s * 0.26, 0.56, z)], [0.13, 0.11], 9);
                  pipe(t, [v(s * 0.24, 1.42, -0.22), v(s * 0.34, 1.62, -0.3)], [0.12, 0.02], 7);
                }
              },
              { gloss: 0.95 },
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) {
                  ball(t, s * 0.2, 1.24, -0.4, 0.045, 1.2, 8, 5);
                  ball(t, s * 0.06, 1.13, -0.625, 0.026, 1.3, 6, 4);
                }
                box(t, -0.16, 0.16, 1.495, 1.512, -0.03, 0.03);
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                // (Flowers, painted on him, as on all of them.)
                for (const s of [-1, 1])
                  for (let i = 0; i < 5; i++)
                    ball(
                      t,
                      s * 0.475 + 0,
                      1.05 + cos(i * 1.26) * 0.09,
                      0.0 + sin(i * 1.26) * 0.09,
                      0.045,
                      1,
                      6,
                      4,
                    );
              },
              { gloss: 0.8 },
            );
            m.part(
              'tomato',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.31, 1.06, -0.36, 0.055, 0.8, 7, 4);
              },
              { gloss: 0.6 },
            );
          });
          // A coin comes down, goes in, and is not seen again.
          m.move({ k: 'ride', way: [0, -0.75, 0], every: 0.87, phase: 0 }, () =>
            appears(m, [0, 2.2, 0], () =>
              m.at({ at: [0, 2.2, 0], lean: 90 }, () => m.part('gold', (t) => coin(t, 0, 0, 0, 0.13), shiny)),
            ),
          );
        },
      );
    });
    m.place([0.35, 0, -1.55 * o.s], 'shop', 'stand', 175);
  },
});

/** Two windows, brass bars, and next please. */
export const tellers = piece({
  id: 'in_c122_2_tellers',
  name: 'Tellers’ windows',
  shelf: 'work',
  zero: 'middle',
  params: { n: count('Windows', 2, 1, 5), skin: skin('pine') },
  build(o, m) {
    const each = 1.35;
    const w = o.n * each + 0.2;
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, w / 2, 0, 0.98, -0.3, 0.3, 0.03, true);
        for (let i = 0; i < o.n; i++)
          soft(
            t,
            (i - (o.n - 1) / 2) * each - 0.5,
            (i - (o.n - 1) / 2) * each + 0.5,
            0.2,
            0.8,
            -0.325,
            -0.29,
            0.015,
          );
      },
      { gloss: 0.5 },
    );
    m.part('ivory', (t) => soft(t, -w / 2 - 0.06, w / 2 + 0.06, 0.98, 1.06, -0.4, 0.38, 0.02), {
      gloss: 0.8,
    });
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i <= o.n; i++) {
          const x = -w / 2 + 0.1 + i * each;
          pipe(t, [v(x, 1.05, 0), v(x, 1.95, 0)], 0.045, 7);
          ball(t, x, 2.0, 0, 0.075, 1, 8, 5);
        }
        for (let i = 0; i < o.n; i++) {
          const x = (i - (o.n - 1) / 2) * each;
          const q = Array.from({ length: 11 }, (_, k) =>
            v(x + cos((k / 10) * 3.14159) * each * 0.5, 1.75 + sin((k / 10) * 3.14159) * 0.36, 0),
          );
          pipe(t, q, 0.035, 6);
          for (let k = -3; k <= 3; k++) {
            const u = k * each * 0.13;
            pipe(
              t,
              [
                v(x + u, Math.abs(k) < 2 ? 1.42 : 1.06, 0),
                v(
                  x + u,
                  1.75 + Math.sqrt(Math.max(0, 1 - (u / (each * 0.5)) * (u / (each * 0.5)))) * 0.36,
                  0,
                ),
              ],
              0.014,
              4,
            );
          }
          pipe(t, [v(x - each * 0.2, 1.42, 0), v(x + each * 0.2, 1.42, 0)], 0.018, 5);
          for (let k = 0; k < 5; k++) coin(t, x + 0.38, 1.06 + k * 0.026, -0.22, 0.09);
        }
      },
      shiny,
    );
    m.toy(
      {
        name: 'counter bell',
        kind: 'once',
        secs: 1,
        sound: 'bell',
        says: [
          'Next! Oh, it’s you. Next.',
          'Position closed. Position open. Position closed.',
          'I’d like to take out four. — Four what? — Surprise me.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, -0.03, 0], every: 0.3 }, () =>
          m.part(
            'chrome',
            (t) => {
              lathe(t, [p(0.1, 1.07), p(0.08, 1.13), p(0, 1.15)], 11, -w / 2 + 0.35, -0.22);
              ball(t, -w / 2 + 0.35, 1.17, -0.22, 0.022, 1, 6, 4);
            },
            shiny,
          ),
        );
      },
    );
    for (let i = 0; i < o.n; i++) {
      const x = (i - (o.n - 1) / 2) * each;
      m.place([x, 0, 0.72], 'serve', 'serve');
      if (i === 0) m.place([x, 0, -0.85], 'shop', 'stand', 180);
    }
  },
});

/** A bag of it, to sit on. It's what most people do with it. */
export const bag = piece({
  id: 'in_c122_2_bag',
  name: 'Money bag to sit on',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.6, 1.6, 0.05), skin: skin('linen'), tie: skin('red', 'String') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        o.skin,
        (t) => {
          lathe(
            t,
            [p(0, 0), p(0.36, 0), p(0.48, 0.12), p(0.47, 0.28), p(0.34, 0.42), p(0.16, 0.46), p(0.08, 0.47)],
            14,
            0,
            0.0,
          );
          pipe(t, [v(0, 0.42, 0.28), v(0, 0.66, 0.4), v(0.02, 0.86, 0.46)], [0.14, 0.09, 0.19], 9);
        },
        { gloss: 0.05 },
      );
      m.part(o.tie, (t) => {
        const q = Array.from({ length: 11 }, (_, i) =>
          v(cos((i / 10) * TAU) * 0.1, 0.67 + sin((i / 10) * TAU) * 0.03, 0.41 + sin((i / 10) * TAU) * 0.1),
        );
        pipe(t, q, 0.03, 5);
      });
      m.at({ at: [0, 0.2, -0.47], lean: 6 }, () =>
        m.part('gold', (t) => board(t, star(5, 0.14, 0.06), -0.012, 0.02), shiny),
      );
    });
    m.place([0, 0.44 * o.s, -0.05], 'rest', 'sit');
  },
});

/** The bank's oldest coin, its cushion, its glass, and its guard, who has never blinked. */
export const guarded = piece({
  id: 'in_c122_2_guarded',
  name: 'Coin with its own guard',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('ivory') },
  build(o, m) {
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.32, 0),
            p(0.32, 0.08),
            p(0.21, 0.16),
            p(0.2, 0.78),
            p(0.31, 0.88),
            p(0.31, 0.95),
            p(0, 0.95),
          ],
          16,
        ),
      { gloss: 0.6 },
    );
    m.part('wine', (t) => soft(t, -0.22, 0.22, 0.94, 1.05, -0.22, 0.22, 0.05), { gloss: 0.1 });
    m.part('ice', (t) => lathe(t, [p(0.29, 0.95), p(0.29, 1.35), p(0.2, 1.52), p(0, 1.58)], 16), {
      clear: true,
      gloss: 1,
    });
    m.toy(
      {
        name: 'oldest coin',
        kind: 'once',
        secs: 2.4,
        sound: 'siren',
        says: [
          'It’s our oldest. It’s a button. We don’t mention it.',
          'Step back, please. A bit more. You’re in the road.',
          'It’s worth a fortune in sentiment.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.8 }, () =>
          m.at({ at: [0, 1.2, 0], lean: 90 }, () => {
            m.part('copper', (t) => drum(t, 0, 0, -0.02, 0.02, 0.13, 16, 0.008), shiny);
            m.part(
              'ink',
              (t) => {
                for (const a of [-1, 1])
                  for (const b of [-1, 1])
                    for (const y of [-0.026, 0.02]) drum(t, a * 0.035, b * 0.035, y, y + 0.006, 0.016, 6, 0);
              },
              flat,
            );
          }),
        );
        m.lamp([0, 1.9, -0.4], 'bulb', 1, 2.2);
        m.at({ at: [-0.75, 0, 0.1], deg: 12 }, () =>
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.7, every: 1.2 }, () => {
            someone(
              m,
              { face: { skin: 1, hair: 0, cut: 0, hat: 0, shirt: 0, glasses: false }, age: 50, wear: 'none' },
              { armL: [0, -8], armR: [-88, 0] },
              true,
            );
            m.part(
              'navy',
              (t) => {
                lathe(t, [p(0.245, 0.4), p(0.235, 0.6), p(0.21, 0.86), p(0.1, 0.94)], 12);
                drum(t, 0, 0.02, 1.38, 1.6, 0.25, 14, 0.03, 0.31);
                soft(t, -0.17, 0.17, 1.35, 1.385, -0.38, -0.18, 0.012);
              },
              { gloss: 0.3 },
            );
            m.part(
              'gold',
              (t) => {
                for (let i = 0; i < 4; i++) ball(t, 0, 0.48 + i * 0.11, -0.245 + i * 0.008, 0.022, 1, 6, 4);
                board(t, star(5, 0.08, 0.035, 0, 1.49), -0.31, 0.03);
              },
              shiny,
            );
          }),
        );
      },
    );
    m.solidRound(0, 0, 0.34, 1.6);
    m.solidRound(-0.75, 0.1, 0.28, 1.5);
  },
});

/** Savings, in piles, holding up the roof. */
export const tower = piece({
  id: 'in_c122_2_tower',
  name: 'Tower of coins',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 2.4, 0.5, 5, 0.1), r: size('How thick', 0.3, 0.15, 0.6, 0.02) },
  build(o, m) {
    const each = 0.115;
    const n = Math.floor(o.h / each);
    m.toy(
      {
        name: 'tower of coins',
        kind: 'once',
        secs: 2,
        sound: 'chime',
        says: ['Structural savings.', 'Don’t take that one. Or that one. Take a leaflet.'],
      },
      () => {
        for (const odd of [0, 1])
          m.part(
            odd ? 'gold' : 'brass',
            (t) => {
              for (let i = odd; i < n; i += 2)
                drum(
                  t,
                  sin(i * 1.7) * 0.025,
                  cos(i * 2.3) * 0.025,
                  i * each,
                  (i + 1) * each - 0.008,
                  o.r,
                  14,
                  0,
                );
            },
            shiny,
          );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, n * each, 0], by: 0.18, every: 0.4 }, () =>
          m.at({ at: [0.05, n * each, 0], tip: 9 }, () =>
            m.part(
              'gold',
              (t) => {
                drum(t, 0, 0, 0, each, o.r, 14, 0.015);
              },
              shiny,
            ),
          ),
        );
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C122-2',
  name: 'Strongbox bank',
  w: 10.8,
  d: 6.8,
  h: 4.1,
  floor: 'check',
  paper: 'planks',
  paint: {
    floor: 'leaf',
    floor2: 'cream',
    wall: 'mahogany',
    trim: 'sunflower',
    wood: 'pine',
    one: 'green',
    two: 'wine',
    three: 'gold',
  },
  says: [
    'Your money’s asleep. Come back at ten.',
    'Safe as houses. Safer. We’re a box.',
    'I’m not allowed to laugh at balances. Excuse me.',
    'The pig will see you now.',
    'Would you like that in coins or in dragon?',
    'We never lock it. He’d be lonely.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.4, w: 1.5, h: 2.5, top: 'round', glass: false, c: 'pine' },
    { kind: 'window', wall: 'left', along: -0.3, w: 1.3, h: 1.6, up: 1.5, top: 'arch', bars: 'grid' },
  ],
  pieces: [
    { p: 'in_c122_2_straps', wall: ['back', 0], o: { w: 10.8, h: 4.05, n: 4 } },
    { p: 'in_c122_2_straps', wall: ['left', 0], o: { w: 6.8, h: 4.05, n: 2 } },
    { p: 'in_c122_2_vault', wall: ['back', -2.7], o: { r: 1.22 } },
    { p: 'in_c122_2_pig', at: [-0.55, 0, 0.4], deg: -6, o: { s: 1.05 } },
    { p: 'in_c122_2_tellers', at: [-3.55, 0, 1.75], deg: -18, o: { n: 2, skin: 'pine' } },
    { p: 'in_c122_2_guarded', at: [2.75, 0, -1.2], deg: 12 },
    { p: 'in_c122_2_bag', at: [-3.1, 0, -1.6], deg: 150, o: { s: 1.15 } },
    { p: 'in_c122_2_bag', at: [-4.35, 0, -1.2], deg: 215, o: { s: 1, skin: 'waffle', tie: 'navy' } },
    { p: 'in_c122_2_tower', at: [4.65, 0, 2.6], o: { h: 2.9 } },
    { p: 'in_c122_2_tower', at: [4.75, 0, 1.85], o: { h: 1.6 } },
    { p: 'in_c122_2_tower', at: [4.8, 0, 1.15], o: { h: 0.8 } },
    { p: 'in_hs_rope', at: [-1.9, 0, -0.9], deg: 60 },
    { p: 'in_plant', at: [4.7, 0, -2.7], o: { h: 1.3, kind: 2 } },
    { p: 'in_pendant', at: [1.0, 0, -0.6], o: { kind: 'ball', drop: 0.5, skin: 'butter', power: 1.2 } },
    { p: 'in_pendant', at: [-2.3, 0, -0.4], o: { kind: 'ball', drop: 0.5, skin: 'butter', power: 1.2 } },
  ],
};
export default room;
