import { good } from '../../../kit/shelves/insideGoods';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  rad,
  round,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import { flat, gores, shiny, TAU } from './_highstreet';

/** Two cupolas, two shops, one counter: a music shop and a tailor's who share everything, customers included. */

/** One of the cupolas from below: a lamp as big as an umbrella, green outside, gold in. */
export const cupola = piece({
  id: 'in_c111_cupola',
  name: 'Cupola',
  shelf: 'lights',
  zero: 'ceiling',
  params: {
    r: size('How big', 1.15, 0.5, 2, 0.05),
    drop: size('How far down', 0.1, 0, 2, 0.05),
    a: skin('verdigris'),
    b: skin('gold', 'And'),
  },
  build(o, m) {
    const { r } = o;
    const y = -o.drop - r * 1.05;
    const line: P2[] = [
      p(r, 0),
      p(r * 0.97, r * 0.26),
      p(r * 0.8, r * 0.58),
      p(r * 0.46, r * 0.84),
      p(r * 0.14, r * 0.95),
    ];
    for (const odd of [0, 1])
      m.part(odd ? o.a : `${o.a}+`, (t) => gores(t, line, 16, odd, y), { gloss: 0.4, casts: false });
    m.part(
      o.b,
      (t) => {
        hoop(t, 0, y, 0, r, 0.05, 28, 5);
        lathe(
          t,
          [p(0.13 * r, y + r * 0.93), p(0.1 * r, y + r * 1.05), p(0.16 * r, y + r * 1.1), p(0, y + r * 1.32)],
          10,
        );
      },
      { ...shiny, casts: false },
    );
    m.toy(
      {
        name: 'cupola',
        on: true,
        dusk: true,
        sound: 'click',
        says: ['One each. We drew lots for the left one.'],
      },
      () => {
        // (Seen from below only: the inside of it, all lit.)
        m.part(
          'butter',
          (t) => {
            const q = Array.from({ length: 17 }, (_, i) =>
              v(cos((-i / 16) * TAU) * r * 0.97, y + 0.02, sin((-i / 16) * TAU) * r * 0.97),
            );
            for (let i = 0; i < 16; i++) t.push(...q[i]!, ...q[i + 1]!, 0, y + r * 0.6, 0);
          },
          { glow: 0.7, casts: false },
        );
        m.part('bulb', (t) => ball(t, 0, y - 0.03, 0, 0.16, 1, 12, 7), { glow: 1.2, casts: false });
        m.lamp([0, y - 0.45, 0], 'bulb', 1.8, 6.5);
      },
    );
  },
});

/** Its body, in outline: a customer with a very good figure, mostly hips. */
const BODY: readonly P2[] = [
  [0.0, 0.62],
  [0.24, 0.64],
  [0.4, 0.76],
  [0.45, 0.95],
  [0.38, 1.12],
  [0.27, 1.24],
  [0.29, 1.38],
  [0.34, 1.52],
  [0.28, 1.68],
  [0.12, 1.77],
].map(([x, y]) => p(x!, y!));
const whole = [
  ...BODY,
  ...BODY.slice(1)
    .reverse()
    .map(([x, y]) => p(-x, y)),
];

/** The double bass, in for a fitting. Thirty-eight long. */
export const bass = piece({
  id: 'in_c111_bass',
  name: 'Double bass in for trousers',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    s: size('How big', 1.3, 0.6, 1.8, 0.02),
    skin: skin('mahogany'),
    cloth: skin('navy', 'Trousers'),
  },
  build(o, m) {
    m.part('ivory', (t) => drum(t, 0, 0, 0, 0.22, 0.86, 28, 0.03), { gloss: 0.5 });
    m.part('brick', (t) => hoop(t, 0, 0.2, 0, 0.86, 0.03, 28, 5), { gloss: 0.6 });
    m.toy(
      {
        name: 'double bass',
        kind: 'once',
        secs: 3,
        sound: 'piano',
        says: [
          'Thirty-eight long. And… ninety round.',
          'Which side do you dress, sir? He says: the low one.',
          'He’s got a concert on Friday. The last pair split on the high notes.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.22, 0], by: 0.05, every: 0.8 }, () =>
          m.at({ at: [0, 0.22, 0], scale: o.s, lean: 3 }, () => {
            m.part(o.skin, (t) => board(t, whole, -0.13, 0.28, 0.05), { gloss: 0.8, crease: 40 });
            m.part(
              'crust',
              (t) =>
                board(
                  t,
                  whole.map(([x, y]) => p(x * 0.9, 1.2 + (y - 1.2) * 0.92)),
                  -0.145,
                  0.02,
                ),
              { gloss: 0.9 },
            );
            m.part(
              'ink',
              (t) => {
                soft(t, -0.05, 0.05, 1.45, 2.62, -0.2, -0.15, 0.015);
                for (const s of [-1, 1]) {
                  pipe(
                    t,
                    [
                      v(s * 0.2, 1.32, -0.15),
                      v(s * 0.16, 1.24, -0.15),
                      v(s * 0.2, 1.06, -0.15),
                      v(s * 0.16, 0.98, -0.15),
                    ],
                    0.016,
                    4,
                  );
                }
                board(t, [p(-0.06, 0.86), p(0.06, 0.86), p(0.035, 1.06), p(-0.035, 1.06)], -0.19, 0.03);
              },
              shiny,
            );
            m.part('birch', (t) => soft(t, -0.12, 0.12, 1.12, 1.2, -0.21, -0.14, 0.012), { gloss: 0.4 });
            m.part(
              o.skin,
              (t) => {
                soft(t, -0.045, 0.045, 1.7, 2.66, -0.15, -0.06, 0.02);
                pipe(
                  t,
                  [v(0, 2.62, -0.1), v(0, 2.8, -0.12), v(0, 2.84, -0.24), v(0, 2.74, -0.28), v(0, 2.7, -0.2)],
                  [0.06, 0.055, 0.05, 0.045, 0.03],
                  7,
                );
                for (const s of [-1, 1])
                  for (const y of [2.5, 2.62])
                    pipe(t, [v(0, y, -0.11), v(s * 0.15, y + 0.02, -0.11)], 0.02, 5);
              },
              { gloss: 0.8 },
            );
            m.part(
              'chrome',
              (t) => {
                for (const x of [-0.03, -0.01, 0.01, 0.03])
                  pipe(t, [v(x * 1.3, 0.98, -0.2), v(x * 1.3, 1.2, -0.222), v(x, 2.64, -0.205)], 0.005, 3);
              },
              shiny,
            );
            // Trousers. One leg's done; the other is pinned.
            m.part(
              o.cloth,
              (t) => {
                const hip = [
                  p(0, 0.6),
                  p(0.22, 0.6),
                  p(0.415, 0.72),
                  p(0.475, 0.95),
                  p(-0.475, 0.95),
                  p(-0.415, 0.72),
                  p(-0.22, 0.6),
                ];
                board(t, hip, -0.165, 0.35, 0.03);
                pipe(t, [v(0.24, 0.76, 0), v(0.24, 0.13, 0)], [0.2, 0.16], 10);
                pipe(t, [v(-0.24, 0.76, 0), v(-0.24, 0.3, 0)], [0.2, 0.17], 10);
              },
              { gloss: 0.1 },
            );
            m.part(
              'powder',
              (t) => {
                for (const s of [-1, 1])
                  for (const k of [-0.1, 0, 0.1])
                    box(
                      t,
                      s * 0.24 + k - 0.007,
                      s * 0.24 + k + 0.007,
                      s < 0 ? 0.32 : 0.15,
                      0.78,
                      -0.2 + Math.abs(k) * 0.35,
                      -0.12,
                    );
              },
              flat,
            );
            m.part('birch', (t) => pipe(t, [v(-0.24, 0.32, 0), v(-0.24, 0.06, 0)], [0.05, 0.04], 7), {
              gloss: 0.4,
            });
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) {
                  ball(t, s * 0.24, 0.05, -0.08, 0.12, 0.6, 9, 5);
                }
              },
              shiny,
            );
            m.part(
              'gold',
              (t) => {
                ball(t, 0, 0.9, -0.19, 0.03, 1, 7, 4);
                for (let i = 0; i < 5; i++)
                  ball(t, -0.38 + i * 0.07, 0.32 + (i % 2) * 0.03, -0.17, 0.014, 1, 5, 3);
              },
              shiny,
            );
            // The tape: twice round, and some over.
            m.part(
              'sunflower',
              (t) => {
                const q = Array.from({ length: 13 }, (_, i) =>
                  v(cos((i / 12) * TAU) * 0.5, 1.02 + sin((i / 12) * TAU) * 0.03, sin((i / 12) * TAU) * 0.22),
                );
                pipe(t, q, 0.025, 4);
                pipe(
                  t,
                  [v(0.36, 1.02, -0.2), v(0.44, 0.7, -0.27), v(0.5, 0.35, -0.3), v(0.62, 0.05, -0.38)],
                  0.022,
                  4,
                );
              },
              { gloss: 0.4 },
            );
          }),
        ),
    );
    m.place([-0.95, 0, -0.75], 'work', 'work', 135);
    m.place([1.05, 0, -0.75], 'watch', 'stand', 215);
  },
});

/** A tailor's dummy who has always wanted to. */
export const dummy = piece({
  id: 'in_c111_dummy',
  name: 'Dummy with a trombone',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('red') },
  build(o, m) {
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < 3; i++)
          pipe(
            t,
            [v(0, 0.24, 0), v(cos(i * 2.09 + 1.57) * 0.32, 0.03, -sin(i * 2.09 + 1.57) * 0.32)],
            0.03,
            5,
          );
        pipe(t, [v(0, 0.2, 0), v(0, 0.85, 0)], 0.035, 7);
        ball(t, 0, 1.72, 0, 0.07, 1.2, 9, 5);
      },
      shiny,
    );
    m.toy(
      {
        name: 'dummy with a trombone',
        kind: 'once',
        secs: 2.6,
        sound: 'horn',
        says: [
          'No head for figures. No head at all. Lovely tone.',
          'He’s been practising. We found out how.',
          'He only knows the one song. It’s mostly slide.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.85, 0], by: 0.08, every: 0.65 }, () => {
          m.part(
            o.skin,
            (t) => {
              lathe(
                t,
                [
                  p(0.3, 0.72),
                  p(0.24, 0.98),
                  p(0.2, 1.1),
                  p(0.27, 1.36),
                  p(0.24, 1.52),
                  p(0.09, 1.62),
                  p(0.07, 1.68),
                  p(0, 1.69),
                ],
                14,
              );
              for (const [a, b, c] of [
                [v(0.25, 1.46, 0), v(0.36, 1.26, -0.2), v(0.1, 1.5, -0.38)],
                [v(-0.25, 1.46, 0), v(-0.36, 1.2, -0.16), v(-0.12, 1.42, -0.62)],
              ] as const)
                pipe(t, [a, b, c], [0.1, 0.095, 0.075], 8);
            },
            { gloss: 0.15 },
          );
          m.part(
            'snow',
            (t) => {
              board(t, [p(-0.1, 1.6), p(0.1, 1.6), p(0, 1.2)], -0.262, 0.03);
              for (const [x, y, z] of [
                [0.09, 1.51, -0.41],
                [-0.11, 1.43, -0.66],
              ] as const)
                ball(t, x, y, z, 0.06, 1, 8, 5);
            },
            { gloss: 0.3 },
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1])
                board(t, [p(0, 1.53), p(s * 0.11, 1.585), p(s * 0.11, 1.475)], -0.285, 0.03);
            },
            shiny,
          );
          m.part(
            'gold',
            (t) => {
              for (const y of [1.16, 1.04]) ball(t, 0, y, -0.25, 0.02, 1, 6, 4);
              // The trombone: a bell, and two lengths of it that never move.
              pipe(t, [v(0.05, 1.62, 0.16), v(0.05, 1.62, -0.72)], 0.018, 6);
              pipe(
                t,
                [v(0.05, 1.62, 0.16), v(0.05, 1.7, 0.24), v(0.05, 1.8, 0.16), v(0.05, 1.8, -0.45)],
                [0.018, 0.02, 0.024, 0.03],
                6,
              );
              const n = 14;
              const bell = [p(0.03, -0.45), p(0.05, -0.6), p(0.1, -0.7), p(0.19, -0.76)];
              for (let k = 0; k + 1 < bell.length; k++) {
                for (let i = 0; i < n; i++) {
                  const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
                  const [r0, z0] = bell[k]!;
                  const [r1, z1] = bell[k + 1]!;
                  const q = [
                    v(0.05 + cos(a) * r0, 1.8 + sin(a) * r0, z0),
                    v(0.05 + cos(b) * r0, 1.8 + sin(b) * r0, z0),
                    v(0.05 + cos(b) * r1, 1.8 + sin(b) * r1, z1),
                    v(0.05 + cos(a) * r1, 1.8 + sin(a) * r1, z1),
                  ];
                  t.push(
                    ...q[0]!,
                    ...q[1]!,
                    ...q[2]!,
                    ...q[0]!,
                    ...q[2]!,
                    ...q[3]!,
                    ...q[2]!,
                    ...q[1]!,
                    ...q[0]!,
                    ...q[3]!,
                    ...q[2]!,
                    ...q[0]!,
                  );
                }
              }
            },
            shiny,
          );
          m.move({ k: 'bob', way: [0, 0, -0.42], every: 0.65 }, () =>
            m.part(
              'brass',
              (t) =>
                pipe(
                  t,
                  [
                    v(0.02, 1.6, -0.3),
                    v(0.02, 1.6, -0.98),
                    v(0.02, 1.52, -1.03),
                    v(0.02, 1.44, -0.98),
                    v(0.02, 1.44, -0.3),
                  ],
                  0.02,
                  6,
                ),
              shiny,
            ),
          );
        }),
    );
    m.place([0.9, 0, -0.75], 'watch', 'stand', 230);
  },
});

/** Cloth on the roll, on end, all the way along. */
export const cloths = piece({
  id: 'in_c111_cloths',
  name: 'Rolls of cloth',
  shelf: 'shop',
  zero: 'back',
  params: {
    w: size('Width', 2.6, 1, 5, 0.1),
    n: count('Rolls', 9, 3, 18),
    h: size('Height', 1.7, 1, 2.4, 0.1),
  },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      'pine',
      (t) => {
        soft(t, -x, x, 0, 0.22, -0.5, 0, 0.02);
        soft(t, -x, x, o.h * 0.62, o.h * 0.68, -0.48, -0.42, 0.012);
        for (const s of [-1, 1]) soft(t, s * x - 0.04, s * x + 0.04, 0, o.h * 0.7, -0.5, 0, 0.015);
      },
      { gloss: 0.4 },
    );
    const cs = ['tomato', 'navy', 'butter', 'leaf', 'plum', 'pool', 'flamingo', 'teal', 'marigold'];
    const [step, r] = [(o.w - 0.16) / o.n, Math.min(0.13, ((o.w - 0.16) / o.n) * 0.47)];
    for (let i = 0; i < o.n; i++) {
      const cx = -x + 0.08 + (i + 0.5) * step;
      const h = o.h * (0.88 + ((i * 5) % 4) * 0.055);
      m.at({ at: [cx, 0.2, -0.22], lean: 5, tip: ((i * 7) % 3) - 1 }, () => {
        m.part(cs[i % 9]!, (t) => drum(t, 0, 0, 0, h - 0.2, r, 10, 0.012), { gloss: 0.1 });
        m.part(
          i % 3 === 1 ? 'snow' : `${cs[(i + 4) % 9]!}+`,
          (t) => {
            if (i % 3 === 0)
              for (let k = 1; k < 6; k++)
                drum(t, 0, 0, (k / 6) * h - 0.08, (k / 6) * h - 0.03, r + 0.006, 10, 0);
            else if (i % 3 === 1)
              for (let k = 1; k < 7; k++)
                for (const s of [-0.5, 0.5])
                  ball(t, s * r * 1.1, (k / 7) * h - 0.1 + s * 0.08, -r * 0.82, 0.024, 1, 5, 3);
          },
          flat,
        );
        m.part('waffle', (t) => drum(t, 0, 0, h - 0.2, h - 0.12, r * 0.35, 8, 0), flat);
      });
    }
    m.place([0, 0, -1.05], 'shop', 'stand', 180);
  },
});

/** The sewing machine, on its own legs, taking in a song. */
export const sewing = piece({
  id: 'in_c111_sewing',
  name: 'Sewing machine',
  shelf: 'work',
  zero: 'middle',
  params: { skin: skin('ink') },
  build(o, m) {
    m.part(
      'iron',
      (t) => {
        for (const s of [-1, 1]) {
          for (const z of [-0.24, 0.24])
            pipe(t, [v(s * 0.52, 0.02, z), v(s * 0.44, 0.4, z * 0.4), v(s * 0.52, 0.76, z)], 0.03, 5);
        }
        soft(t, -0.36, 0.36, 0.1, 0.14, -0.16, 0.16, 0.01);
      },
      { gloss: 0.6 },
    );
    m.part('pine', (t) => soft(t, -0.72, 0.72, 0.76, 0.83, -0.33, 0.33, 0.02), { gloss: 0.5 });
    m.toy(
      {
        name: 'sewing machine',
        kind: 'once',
        secs: 3.5,
        sound: 'type',
        says: [
          'We’re taking in a waltz.',
          'Those are the notes. Those are the buttons. Don’t mix them up. I have.',
          'A stitch in time. Four-four time.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            soft(t, -0.3, 0.34, 0.83, 0.9, -0.1, 0.1, 0.02);
            soft(t, 0.16, 0.32, 0.88, 1.28, -0.075, 0.075, 0.04);
            soft(t, -0.3, 0.32, 1.16, 1.32, -0.07, 0.07, 0.04);
            soft(t, -0.32, -0.18, 1.0, 1.3, -0.07, 0.07, 0.03);
          },
          shiny,
        );
        m.part(
          'gold',
          (t) => {
            pipe(t, bend([-0.12, 1.24, -0.075], [0.04, 1.18, -0.08], [0.2, 1.25, -0.075], 5), 0.012, 4);
            drum(t, 0.05, 0, 1.32, 1.36, 0.02, 6, 0);
          },
          shiny,
        );
        m.part('tomato', (t) => drum(t, 0.05, 0, 1.36, 1.48, 0.05, 9, 0.01), { gloss: 0.4 });
        m.move({ k: 'spin', axis: [1, 0, 0], at: [0.37, 1.18, 0], rate: 2 }, () =>
          m.part(
            'gold',
            (t) => {
              const q = Array.from({ length: 13 }, (_, i) =>
                v(0.37, 1.18 + sin((i / 12) * TAU) * 0.13, cos((i / 12) * TAU) * 0.13),
              );
              pipe(t, q, 0.022, 5);
              for (const a of [0, 1.57])
                pipe(
                  t,
                  [
                    v(0.37, 1.18 - sin(a) * 0.13, -cos(a) * 0.13),
                    v(0.37, 1.18 + sin(a) * 0.13, cos(a) * 0.13),
                  ],
                  0.012,
                  4,
                );
            },
            shiny,
          ),
        );
        m.move({ k: 'bob', way: [0, -0.06, 0], every: 0.12 }, () =>
          m.part('chrome', (t) => pipe(t, [v(-0.25, 1.02, 0), v(-0.25, 0.9, 0)], [0.02, 0.006], 5), shiny),
        );
        // The cloth that comes off it has five lines on it, and buttons for notes.
        m.part(
          'snow',
          (t) => {
            soft(t, -0.62, -0.02, 0.83, 0.85, -0.3, 0.3, 0.008);
            soft(t, -0.62, -0.02, 0.16, 0.845, -0.345, -0.325, 0.008);
            soft(t, -0.62, -0.02, 0.0, 0.02, -0.95, -0.33, 0.008);
            pipe(t, [v(-0.6, 0.12, -0.34), v(-0.04, 0.12, -0.34)], 0.04, 6);
          },
          { gloss: 0.05 },
        );
        m.part(
          'ink',
          (t) => {
            for (let i = 0; i < 5; i++) {
              const x = -0.52 + i * 0.1;
              box(t, x - 0.006, x + 0.006, 0.16, 0.85, -0.352, -0.345);
              box(t, x - 0.006, x + 0.006, 0.02, 0.026, -0.93, -0.36);
            }
          },
          flat,
        );
        m.part(
          'tomato',
          (t) => {
            for (const [x, y] of [
              [-0.47, 0.3],
              [-0.27, 0.42],
              [-0.17, 0.56],
              [-0.37, 0.68],
            ] as const)
              board(t, round(10, 0.05, x, y), -0.37, 0.02);
            for (const [x, z] of [
              [-0.42, -0.55],
              [-0.22, -0.7],
            ] as const)
              drum(t, x, z, 0.02, 0.045, 0.05, 10, 0);
          },
          { gloss: 0.6 },
        );
      },
    );
    m.place([-0.1, 0, 0.62], 'work', 'work');
  },
});

/** Tick, says the metronome. It means the trousers. */
export const metronome = piece({
  id: 'in_c111_metronome',
  name: 'Metronome',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 1.5, 0.4, 2.6, 0.1), skin: skin('brick') },
  build(o, m) {
    const k = o.h / 1.5;
    m.at({ scale: k }, () => {
      m.part(
        o.skin,
        (t) => {
          const four = (y0: number, r0: number, y1: number, r1: number) => {
            for (let i = 0; i < 4; i++) {
              const [a, b] = [rad(45 + i * 90), rad(135 + i * 90)];
              const q = [
                v(cos(a) * r0, y0, sin(a) * r0),
                v(cos(b) * r0, y0, sin(b) * r0),
                v(cos(b) * r1, y1, sin(b) * r1),
                v(cos(a) * r1, y1, sin(a) * r1),
              ];
              t.push(...q[2]!, ...q[1]!, ...q[0]!, ...q[3]!, ...q[2]!, ...q[0]!);
            }
          };
          four(0.08, 0.52, 1.42, 0.2);
          soft(t, -0.42, 0.42, 0, 0.1, -0.42, 0.42, 0.03);
          soft(t, -0.17, 0.17, 1.4, 1.5, -0.17, 0.17, 0.03);
        },
        { gloss: 0.7, crease: 20 },
      );
      m.at({ at: [0, 0.3, -0.325], lean: -10 }, () => {
        m.part('ivory', (t) => board(t, [p(-0.2, 0), p(0.2, 0), p(0.1, 0.95), p(-0.1, 0.95)], -0.02, 0.03), {
          gloss: 0.3,
        });
        m.part(
          'ink',
          (t) => {
            for (let i = 0; i < 6; i++) box(t, -0.05, 0.05, 0.2 + i * 0.12, 0.215 + i * 0.12, -0.028, -0.02);
          },
          flat,
        );
        m.toy(
          {
            name: 'metronome',
            sound: 'beep',
            says: ['Tick. Tock. Tuck. Pin.', 'We cut to it. The curtains came out as a tango.'],
          },
          () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.02, 0], by: 0.42, every: 1.1 }, () => {
              m.part('chrome', (t) => pipe(t, [v(0, 0.02, -0.06), v(0, 1.12, -0.06)], 0.014, 5), shiny);
              m.part(
                'gold',
                (t) => board(t, [p(-0.05, 0.66), p(0.05, 0.66), p(0.09, 0.82), p(-0.09, 0.82)], -0.09, 0.05),
                shiny,
              );
            }),
        );
      });
    });
  },
});

/** Instruments on the wall: every one of them in a waistcoat. */
export const fiddles = piece({
  id: 'in_c111_fiddles',
  name: 'Guitars in waistcoats',
  shelf: 'walls',
  zero: 'wall',
  params: {
    n: count('How many', 4, 1, 8),
    gap: size('Apart', 0.62, 0.4, 1.4, 0.02),
    s: size('How big', 1.9, 1, 3, 0.1),
  },
  build(o, m) {
    const cs = ['tomato', 'leaf', 'plum', 'pool'];
    for (let i = 0; i < o.n; i++) {
      const x = (i - (o.n - 1) / 2) * o.gap;
      m.at({ at: [x, -0.35 + (i % 2) * 0.12, -0.1], tip: i % 2 ? 5 : -5, scale: o.s }, () => {
        good(m, 'guitars', i);
        m.part(
          cs[i % 4]!,
          (t) => {
            for (const s of [-1, 1])
              board(
                t,
                [
                  p(s * 0.012, 0.03),
                  p(s * 0.12, 0.02),
                  p(s * 0.11, 0.16),
                  p(s * 0.075, 0.24),
                  p(s * 0.05, 0.24),
                ],
                -0.065,
                0.022,
              );
          },
          { gloss: 0.1 },
        );
        m.part(
          'gold',
          (t) => {
            for (const y of [0.06, 0.11]) ball(t, 0, y, -0.07, 0.011, 1, 5, 3);
          },
          shiny,
        );
      });
    }
  },
});

/** Scissors for a big job. */
export const scissors = piece({
  id: 'in_c111_scissors',
  name: 'Big scissors',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 1, 0.5, 2, 0.1), skin: skin('red') },
  build(o, m) {
    m.toy(
      {
        name: 'scissors',
        kind: 'once',
        secs: 1.4,
        sound: 'swish',
        says: ['Snip. That was only the air. Lovely piece of air.'],
      },
      () =>
        m.at({ scale: o.s }, () => {
          for (const s of [-1, 1])
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: s * 0.26, every: 0.45 }, () =>
              m.at({ tip: s * 20 }, () => {
                m.part(
                  'chrome',
                  (t) =>
                    board(
                      t,
                      [p(-0.05, -0.05), p(0.05, -0.05), p(0.045, 0.62), p(-0.01, 0.78)].map(([x, y]) =>
                        p(x * s, y),
                      ),
                      -0.09 - (s > 0 ? 0.03 : 0),
                      0.028,
                      0.004,
                    ),
                  shiny,
                );
                m.part(
                  o.skin,
                  (t) => {
                    pipe(t, [v(0, -0.02, -0.08), v(s * 0.02, -0.22, -0.08)], 0.04, 6);
                    const q = round(14, 0.16, s * 0.06, -0.38, 1.2).map(([x, y]) => v(x, y, -0.08));
                    pipe(t, [...q, q[0]!], 0.042, 6);
                  },
                  shiny,
                );
              }),
            );
          m.part('gold', (t) => board(t, round(10, 0.05), -0.14, 0.05), shiny);
        }),
    );
  },
});

/** A button to sit on. */
export const button = piece({
  id: 'in_c111_button',
  name: 'Button to sit on',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: {
    r: size('How big', 0.36, 0.25, 0.8, 0.02),
    h: size('Height', 0.44, 0.2, 0.7, 0.02),
    skin: skin('sunflower'),
  },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0, o.h - 0.03, o.r, 20, 0.04);
        hoop(t, 0, o.h - 0.02, 0, o.r - 0.05, 0.045, 20, 5);
      },
      { gloss: 0.8 },
    );
    m.part(
      'ink',
      (t) => {
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            drum(t, a * o.r * 0.24, b * o.r * 0.24, o.h - 0.03, o.h - 0.022, o.r * 0.12, 8, 0);
      },
      flat,
    );
    m.part('tomato', (t) => {
      for (const s of [-1, 1])
        pipe(
          t,
          [v(-o.r * 0.24, o.h - 0.015, -s * o.r * 0.24), v(o.r * 0.24, o.h - 0.015, s * o.r * 0.24)],
          0.02,
          5,
        );
    });
    m.place([0, o.h, 0], 'rest', 'sit');
  },
});

/** Three of you, from the sides you don't usually see. */
export const mirrors = piece({
  id: 'in_c111_mirrors',
  name: 'Three-sided mirror',
  shelf: 'shop',
  zero: 'back',
  params: { h: size('Height', 2, 1.4, 2.6, 0.1), skin: skin('gold') },
  build(o, m) {
    for (const s of [-1, 0, 1])
      m.at({ at: [s * 0.7, 0, s ? -0.34 : -0.12], deg: s * -38 }, () => {
        const w = 0.36;
        const q = [
          p(-w, 0.08),
          p(w, 0.08),
          p(w, o.h - 0.3),
          p(w * 0.7, o.h - 0.08),
          p(0, o.h),
          p(-w * 0.7, o.h - 0.08),
          p(-w, o.h - 0.3),
        ];
        m.part('powder', (t) => board(t, q, -0.03, 0.04), { gloss: 1, glow: 0.08 });
        m.part(
          o.skin,
          (t) =>
            pipe(
              t,
              [...q, q[0]!].map(([x, y]) => v(x, y, -0.03)),
              0.045,
              6,
            ),
          shiny,
        );
        m.part(
          'snow',
          (t) =>
            board(
              t,
              [
                p(w * 0.2, o.h * 0.42),
                p(w * 0.38, o.h * 0.42),
                p(-w * 0.3, o.h * 0.8),
                p(-w * 0.5, o.h * 0.8),
              ],
              -0.036,
              0.008,
            ),
          flat,
        );
      });
    m.place([0, 0, -1.25], 'shop', 'stand', 180);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C111',
  name: 'Twin-cupola high street',
  w: 11,
  d: 6.8,
  h: 4.4,
  floor: 'parquet',
  paper: 'dado',
  paint: {
    floor: 'birch',
    floor2: 'waffle',
    wall: 'pistachio',
    wall2: 'cream',
    trim: 'snow',
    wood: 'pine',
    one: 'red',
    two: 'navy',
    three: 'verdigris',
  },
  says: [
    'Music on the left, trousers on the right. Mind the middle.',
    'He tunes, I take up. Some days the other way round.',
    'That’s not a note, that’s a button. Play it anyway.',
    'It’s a lovely fit. It’s a semitone long in the leg.',
    'The violin’s in on Thursday, for a waistcoat.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.6, top: 'arch', glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 3.5, w: 2.4, h: 1.7, up: 0.8, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 'front', along: -3.5, w: 2.4, h: 1.7, up: 0.8, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 'back', along: 0, w: 1.7, h: 2.2, up: 1.3, top: 'arch', bars: 'grid' },
  ],
  pieces: [
    {
      p: 'in_rug',
      at: [3.35, 0, 0.5],
      o: { w: 3.4, d: 3.4, round: true, kind: 'rings', a: 'red', b: 'butter' },
    },
    {
      p: 'in_rug',
      at: [-3.35, 0, 0.5],
      o: { w: 3.4, d: 3.4, round: true, kind: 'rings', a: 'navy', b: 'powder' },
    },
    { p: 'in_c111_cupola', at: [2.95, 0, 1.9], o: { r: 1.1 } },
    { p: 'in_c111_cupola', at: [-2.95, 0, 1.9], o: { r: 1.1 } },
    // Between the two of them.
    { p: 'in_c111_bass', at: [0, 0, 0.75] },
    // Music.
    { p: 'in_piano', at: [3.3, 0, 0.8], deg: 28, o: { kind: 'grand', skin: 'red', s: 1.15 } },
    { p: 'in_c111_fiddles', wall: ['left', -0.4, 2.25], o: { n: 5, gap: 0.8, s: 2.3 } },
    {
      p: 'in_shelves',
      wall: ['back', -3.0],
      o: { w: 2.2, h: 1.6, n: 2, of: 'drums', and: 'bells', skin: 'pine', big: 1.9 },
    },
    { p: 'in_c111_metronome', at: [4.7, 0, -1.2], deg: 40, o: { h: 1.5 } },
    { p: 'in_giant', at: [4.75, 0, 2.4], deg: 40, o: { of: 'horns', s: 5, i: 0 } },
    // Trousers.
    { p: 'in_c111_cloths', wall: ['back', 2.6], o: { w: 2.6, n: 9 } },
    { p: 'in_c111_scissors', wall: ['back', 4.6, 1.9], o: { s: 1 } },
    { p: 'in_c111_sewing', at: [-3.0, 0, 0.7], deg: -18 },
    { p: 'in_c111_mirrors', wall: ['right', -1.4], o: { h: 1.9 } },
    { p: 'in_c111_dummy', at: [-2.0, 0, -1.6], deg: 28 },
    { p: 'in_c111_button', at: [-4.2, 0, -1.9], o: { skin: 'sunflower' } },
    { p: 'in_till', at: [2.2, 0, -1.9], deg: 24, o: { w: 1.6, skin: 'navy', front: 'dots' } },
  ],
};
export default room;
