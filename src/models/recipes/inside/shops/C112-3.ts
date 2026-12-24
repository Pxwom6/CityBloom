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
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  star,
  v,
} from '../../../../inside/shapes';
import { blot, flat, patch, scribble, shiny, someone, TAU } from './_highstreet';

/** The loggia: solicitors, since for ever. Everything is tied up in red tape, one client included. */

/** A curled wig, `s` across, on whatever is under it (its brow at y 0). */
function wig(m: RoomMaker, s: number): void {
  m.part(
    'snow',
    (t) => {
      ball(t, 0, s * 0.12, s * 0.06, s * 0.52, 0.74, 11, 6);
      for (const k of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const [x, y, z] = [k * s * (0.5 - i * 0.0), s * (0.02 - i * 0.2), s * (0.02 + i * 0.03)];
          pipe(t, [v(x - k * s * 0.02, y, z - s * 0.2), v(x + k * s * 0.03, y, z + s * 0.22)], s * 0.115, 7);
        }
    },
    { gloss: 0.05 },
  );
  m.part(
    'mist',
    (t) => {
      for (const k of [-0.24, 0, 0.24])
        pipe(
          t,
          [v(k * s, s * 0.44, -s * 0.22), v(k * s * 1.1, s * 0.5, s * 0.06), v(k * s, s * 0.34, s * 0.4)],
          s * 0.035,
          4,
        );
    },
    flat,
  );
}

/** The deed, and the pen that writes it. It has had a good deal of practice. */
export const deed = piece({
  id: 'in_c112_3_deed',
  name: 'Desk where the pen writes by itself',
  shelf: 'work',
  zero: 'middle',
  params: { w: size('Width', 2.6, 1.6, 3.6, 0.1), skin: skin('mahogany') },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1])
          soft(t, s * (x - 0.36) - 0.3, s * (x - 0.36) + 0.3, 0, 0.78, -0.5, 0.5, 0.03, true);
        soft(t, -x, x, 0.76, 0.86, -0.6, 0.6, 0.03);
        soft(t, -x + 0.5, x - 0.5, 0.2, 0.76, -0.1, -0.04, 0.01);
      },
      { gloss: 0.6 },
    );
    m.part('leaf-', (t) => box(t, -x + 0.12, x - 0.12, 0.86, 0.866, -0.5, 0.5, ['y-']), flat);
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1])
          for (const y of [0.24, 0.52]) ball(t, s * (x - 0.36), y, -0.52, 0.035, 1, 7, 4);
      },
      shiny,
    );
    // The paper goes on: over the edge, down to the floor, and off.
    m.part(
      'ivory',
      (t) => {
        soft(t, -0.36, 0.36, 0.866, 0.88, -0.61, 0.42, 0.004);
        soft(t, -0.36, 0.36, 0.03, 0.88, -0.63, -0.61, 0.004);
        soft(t, -0.36, 0.36, 0.004, 0.02, -2.1, -0.61, 0.004);
        pipe(t, [v(-0.38, 0.95, 0.4), v(0.38, 0.95, 0.4)], 0.09, 9);
        pipe(t, [v(-0.38, 0.1, -2.12), v(0.38, 0.1, -2.12)], 0.09, 9);
      },
      { gloss: 0.05 },
    );
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 5; i++)
          scribble(t, -0.28, i % 3 === 2 ? 0.1 : 0.28, 0.28 - i * 0.13, 0.884, 0.018, i);
        for (let i = 0; i < 9; i++)
          scribble(t, -0.28, i % 4 === 3 ? 0 : 0.28, -0.78 - i * 0.14, 0.024, 0.018, i + 3);
      },
      flat,
    );
    m.at({ at: [x - 0.42, 0.866, -0.2] }, () => {
      m.part(
        'navy',
        (t) => lathe(t, [p(0, 0), p(0.1, 0), p(0.12, 0.08), p(0.06, 0.13), p(0.075, 0.16), p(0, 0.16)], 11),
        shiny,
      );
    });
    m.toy(
      {
        name: 'pen',
        on: true,
        sound: 'scratch',
        says: [
          'It writes by itself. It’s on clause nine hundred.',
          'Herewith, whereas, notwithstanding. Then a drawing of a duck.',
          'It only stops for lunch. Nobody’s told it what lunch is.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0.42, 0, 0], every: 1.9 }, () =>
          m.move({ k: 'swing', axis: [1, 0, 0], at: [-0.24, 0.885, -0.36], by: 0.16, every: 0.22 }, () => {
            m.part(
              'ink',
              (t) => pipe(t, [v(-0.24, 0.885, -0.36), v(-0.2, 1.0, -0.33)], [0.005, 0.02], 5),
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                pipe(
                  t,
                  [v(-0.2, 1.0, -0.33), v(-0.1, 1.35, -0.27), v(0.08, 1.72, -0.24)],
                  [0.02, 0.018, 0.006],
                  5,
                );
              },
              { gloss: 0.2 },
            );
            m.at({ at: [-0.18, 1.08, -0.32], tip: -22 }, () => {
              m.part(
                'snow',
                (t) =>
                  board(
                    t,
                    [
                      p(0, 0),
                      p(0.13, 0.12),
                      p(0.17, 0.36),
                      p(0.1, 0.62),
                      p(0, 0.76),
                      p(-0.05, 0.6),
                      p(-0.12, 0.36),
                      p(-0.09, 0.14),
                    ],
                    -0.008,
                    0.016,
                  ),
                { gloss: 0.2 },
              );
              m.part(
                'tomato',
                (t) => {
                  for (let i = 0; i < 4; i++)
                    board(
                      t,
                      [
                        p(0.01, 0.16 + i * 0.13),
                        p(0.12, 0.24 + i * 0.12),
                        p(0.12, 0.28 + i * 0.12),
                        p(0.01, 0.2 + i * 0.13),
                      ],
                      -0.013,
                      0.026,
                    );
                },
                flat,
              );
            });
          }),
        ),
    );
    m.place([0.1, 0, 1.05], 'desk', 'work');
    m.place([1.0, 0, -1.2], 'shop', 'stand', 160);
  },
});

/** The seal of approval. He won't do it without a fish. */
export const seal = piece({
  id: 'in_c112_3_seal',
  name: 'Seal of approval',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.35, 0.7, 2, 0.05), skin: skin('gunmetal') },
  build(o, m) {
    m.part(
      'ivory',
      (t) => {
        drum(t, 0, 0, 0, 0.12, 0.62, 22, 0.03);
        drum(t, 0, 0, 0.12, 0.5, 0.5, 22, 0.03);
        drum(t, 0, 0, 0.5, 0.58, 0.56, 22, 0.03);
      },
      { gloss: 0.5 },
    );
    m.part('gold', (t) => hoop(t, 0, 0.31, 0, 0.505, 0.03, 22, 5), shiny);
    m.at({ at: [0, 0.58, 0], scale: o.s }, () => {
      m.part(
        o.skin,
        (t) => {
          pipe(
            t,
            bend([0, 0.13, 0.28], [0, 0.12, -0.12], [0, 0.5, -0.08], 6),
            [0.09, 0.15, 0.18, 0.18, 0.16, 0.14, 0.12],
            11,
          );
          for (const s of [-1, 1]) {
            pipe(t, [v(0, 0.12, 0.26), v(s * 0.12, 0.08, 0.42)], [0.06, 0.03], 6);
            pipe(t, [v(s * 0.13, 0.2, -0.06), v(s * 0.26, 0.03, -0.14)], [0.055, 0.035], 6);
          }
        },
        { gloss: 0.9 },
      );
      m.toy(
        {
          name: 'seal',
          kind: 'once',
          secs: 2.4,
          sound: 'thump',
          says: [
            'Approved. That’ll be one herring.',
            'The seal of approval. Not a stamp. A seal.',
            'He doesn’t read them. Between us, nor do we.',
          ],
        },
        () => {
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.4, 0], by: 0.3, every: 0.8 }, () => {
            m.part(
              o.skin,
              (t) => {
                ball(t, 0, 0.56, -0.12, 0.135, 0.95, 12, 7);
                ball(t, 0, 0.52, -0.23, 0.075, 0.8, 9, 5);
              },
              { gloss: 0.9 },
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) {
                  ball(t, s * 0.06, 0.6, -0.225, 0.022, 1.2, 7, 4);
                  for (const k of [-1, 1])
                    pipe(
                      t,
                      [v(s * 0.05, 0.51 + k * 0.01, -0.27), v(s * 0.15, 0.51 + k * 0.035, -0.28)],
                      0.004,
                      3,
                    );
                }
                ball(t, 0, 0.55, -0.3, 0.025, 0.8, 7, 4);
              },
              shiny,
            );
            m.at({ at: [0, 0.66, -0.1], lean: -8 }, () => wig(m, 0.25));
            // On his nose: the stamp.
            m.part(
              'gold',
              (t) => {
                pipe(t, [v(0, 0.57, -0.33), v(0, 0.63, -0.36)], 0.07, 10);
                ball(t, 0, 0.78, -0.4, 0.05, 1, 9, 6);
              },
              shiny,
            );
            m.part(
              'mahogany',
              (t) => pipe(t, [v(0, 0.63, -0.36), v(0, 0.76, -0.395)], [0.022, 0.035], 7),
              shiny,
            );
          });
        },
      );
    });
    // What he has approved so far.
    m.part(
      'tomato',
      (t) => {
        drum(t, 0.42, -0.62, 0.004, 0.02, 0.1, 12, 0.005);
        patch(t, blot(0.13, 0.42, -0.62, 3, 14), 0.012);
      },
      shiny,
    );
    m.part(
      'gold',
      (t) => {
        const q = star(5, 0.05, 0.022, 0.42, -0.62);
        patch(t, q, 0.024);
      },
      shiny,
    );
  },
});

/** The ball, and where the end of it has got to. */
export const tape = piece({
  id: 'in_c112_3_tape',
  name: 'Red tape',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.62, 0.3, 1.2, 0.02), skin: skin('red') },
  build(o, m) {
    const { r } = o;
    const wrap =
      (n: number, y: number, R: number, thick: number, k = 0) =>
      (t: number[]) => {
        for (let i = 0; i < n; i++) {
          const [a, b] = [i * 2.4 + k, i * 1.7 + k];
          const [ux, uy, uz] = [cos(a), 0, sin(a)];
          const [wx, wy, wz] = [-sin(a) * cos(b), sin(b), cos(a) * cos(b)];
          const q = Array.from({ length: 17 }, (_, j) => {
            const c = (j / 16) * TAU;
            return v(
              (ux * cos(c) + wx * sin(c)) * R,
              y + (uy * cos(c) + wy * sin(c)) * R,
              (uz * cos(c) + wz * sin(c)) * R,
            );
          });
          pipe(t, q, thick, 4);
        }
      };
    m.toy(
      {
        name: 'ball of red tape',
        kind: 'once',
        secs: 2.2,
        sound: 'swish',
        says: ['It’s all one piece. We checked. It took a year.', 'If you find the end, please tell nobody.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.12, every: 1 }, () => {
          m.part(`${o.skin}-`, (t) => ball(t, 0, r, 0, r * 0.95, 1, 14, 9), { gloss: 0.4 });
          m.part(o.skin, wrap(9, r, r * 0.99, r * 0.055), { gloss: 0.7 });
        }),
    );
    m.solidRound(0, 0, r, r * 1.8);
    // The client. He only came in to ask the time.
    const cx = -1.75;
    m.part(
      o.skin,
      (t) => {
        pipe(
          t,
          [
            v(-r * 0.6, 0.03, -r * 0.5),
            v(-0.75, 0.02, -0.75),
            v(-1.1, 0.02, -0.45),
            v(-1.25, 0.02, 0.1),
            v(-1.45, 0.05, -0.2),
            v(cx + 0.24, 0.3, -0.2),
          ],
          0.028,
          5,
        );
      },
      { gloss: 0.7 },
    );
    m.at({ at: [cx, 0, 0] }, () => {
      m.toy(
        {
          name: 'client',
          kind: 'once',
          secs: 2,
          sound: 'boing',
          says: [
            'I only came in to ask the time.',
            'They say it’ll be sorted by spring. They didn’t say which.',
            'It’s quite warm, actually.',
          ],
        },
        () => {
          m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.5 }, () => {
            someone(
              m,
              { face: { skin: 1, hair: 3, cut: 1, hat: 0, shirt: 4, glasses: true }, age: 40, wear: 'none' },
              { armL: [0, -2], armR: [0, 2] },
              true,
            );
            m.part(
              o.skin,
              (t) => {
                for (let i = 0; i < 9; i++)
                  hoop(
                    t,
                    (i % 2) * 0.012,
                    0.2 + i * 0.085,
                    0,
                    0.255 - (i > 6 ? 0.012 * (i - 6) : 0) - (i < 3 ? 0.03 * (3 - i) : 0),
                    0.034,
                    14,
                    5,
                  );
                for (const s of [-1, 1])
                  pipe(
                    t,
                    [
                      v(0, 0.88, -0.26),
                      v(s * 0.14, 0.98, -0.3),
                      v(s * 0.18, 0.88, -0.29),
                      v(0, 0.88, -0.26),
                      v(s * 0.1, 0.72, -0.3),
                    ],
                    0.024,
                    4,
                  );
              },
              { gloss: 0.7 },
            );
          });
        },
      );
      m.solidRound(0, 0, 0.3, 1.3);
    });
  },
});

/** Law, to the ceiling, and a ladder on a rail for the law that's further up. */
export const library = piece({
  id: 'in_c112_3_library',
  name: 'Law books to the ceiling',
  shelf: 'storage',
  zero: 'back',
  params: {
    w: size('Width', 5, 2, 9, 0.1),
    h: size('Height', 3.5, 2, 5, 0.1),
    n: count('Shelves', 6, 3, 9),
    skin: skin('pine'),
  },
  build(o, m) {
    const x = o.w / 2;
    const each = (o.h - 0.24) / o.n;
    const bays = Math.max(1, Math.round(o.w / 1.6));
    m.part(
      o.skin,
      (t) => {
        box(t, -x, x, 0, o.h, -0.03, 0);
        for (let i = 0; i <= bays; i++)
          soft(t, -x + (i * o.w) / bays - 0.045, -x + (i * o.w) / bays + 0.045, 0, o.h, -0.4, 0, 0.012);
        for (let i = 0; i <= o.n; i++) box(t, -x, x, 0.1 + i * each - 0.025, 0.1 + i * each + 0.02, -0.38, 0);
        soft(t, -x - 0.08, x + 0.08, o.h - 0.06, o.h + 0.1, -0.46, 0, 0.03);
        soft(t, -x, x, 0, 0.1, -0.42, 0, 0.01);
      },
      { gloss: 0.4 },
    );
    // Books by the yard: runs of one colour, as law comes, with gold across.
    const cs = ['wine', 'navy', 'leaf', 'brickred', 'mahogany', 'plum', 'teal'];
    for (let i = 0; i < o.n; i++)
      for (let b = 0; b < bays; b++) {
        const [a, z] = [-x + (b * o.w) / bays + 0.07, -x + ((b + 1) * o.w) / bays - 0.07];
        const parts = 2 + ((i + b * 2) % 2);
        let at = a;
        for (let k = 0; k < parts; k++) {
          const end =
            k === parts - 1
              ? z - ((i * 3 + b) % 3) * 0.12
              : at + (z - a) * (0.3 + ((i * 5 + b * 3 + k) % 3) * 0.08);
          const c = cs[(i * 3 + b * 2 + k * 5) % 7]!;
          const tall = each * (0.68 + ((i + k * 2 + b) % 3) * 0.09);
          const y = 0.12 + i * each;
          m.part(
            c,
            (t) => {
              const n = Math.max(1, Math.round((end - at) / 0.13));
              for (let q = 0; q < n; q++)
                box(
                  t,
                  at + ((end - at) * q) / n + 0.006,
                  at + ((end - at) * (q + 1)) / n - 0.006,
                  y,
                  y + tall - (q % 4 === 3 ? 0.02 : 0),
                  -0.34 - (q % 2) * 0.012,
                  -0.06,
                  ['y-', 'z+'],
                );
            },
            { gloss: 0.35 },
          );
          m.part(
            'gold',
            (t) => {
              box(t, at + 0.01, end - 0.01, y + tall * 0.72, y + tall * 0.78, -0.356, -0.35, [
                'z+',
                'y-',
                'y+',
                'x-',
                'x+',
              ]);
              box(t, at + 0.01, end - 0.01, y + tall * 0.2, y + tall * 0.24, -0.356, -0.35, [
                'z+',
                'y-',
                'y+',
                'x-',
                'x+',
              ]);
            },
            { gloss: 0.8 },
          );
          at = end + 0.02;
        }
      }
    m.part('gold', (t) => pipe(t, [v(-x, o.h * 0.78, -0.5), v(x, o.h * 0.78, -0.5)], 0.03, 6), shiny);
    m.toy(
      {
        name: 'ladder',
        kind: 'once',
        secs: 3.2,
        sound: 'slide',
        says: [
          'The answer’s on the top shelf. It always was.',
          'Wheee — ahem. Page four hundred and six.',
          'We’ve read them all. The butler did it.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [-o.w * 0.5, 0, 0], every: 3.2 }, () => {
          const lx = x * 0.55;
          m.part(
            'birch',
            (t) => {
              for (const s of [-1, 1])
                pipe(t, [v(lx + s * 0.24, 0.06, -1.15), v(lx + s * 0.24, o.h * 0.8, -0.52)], 0.035, 6);
              for (let i = 1; i < 9; i++) {
                const k = i / 9.5;
                pipe(
                  t,
                  [
                    v(lx - 0.24, 0.06 + k * o.h * 0.77, -1.15 + k * 0.63),
                    v(lx + 0.24, 0.06 + k * o.h * 0.77, -1.15 + k * 0.63),
                  ],
                  0.026,
                  5,
                );
              }
            },
            { gloss: 0.4 },
          );
          m.part(
            'gold',
            (t) => {
              for (const s of [-1, 1]) {
                hoop(t, lx + s * 0.24, o.h * 0.78, -0.5, 0.05, 0.02, 8, 4);
                ball(t, lx + s * 0.24, 0.06, -1.15, 0.06, 1, 8, 5);
              }
            },
            shiny,
          );
          // The junior partner goes with it.
          m.at({ at: [lx, 1.35, -0.92], deg: 180 }, () =>
            someone(
              m,
              { face: { skin: 3, hair: 0, cut: 2, hat: 0, shirt: 1, glasses: false }, age: 24, wear: 'none' },
              { armL: [-130, -8], armR: [-60, 12] },
              true,
            ),
          );
        }),
    );
    m.place([-x * 0.5, 0, -1.05], 'shop', 'stand', 180);
  },
});

/** Balance: on this side the law; on that side, a feather. It's a very good feather. */
export const balance = piece({
  id: 'in_c112_3_balance',
  name: 'Scales',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 2.5, 1.4, 4, 0.1) },
  build(o, m) {
    const y = o.h - 0.2;
    m.part(
      'gold',
      (t) => {
        lathe(
          t,
          [
            p(0, 0),
            p(0.42, 0),
            p(0.42, 0.1),
            p(0.2, 0.2),
            p(0.07, 0.4),
            p(0.06, y - 0.1),
            p(0.1, y - 0.04),
            p(0, y - 0.02),
          ],
          14,
        );
        ball(t, 0, y + 0.12, 0, 0.1, 1, 10, 6);
      },
      shiny,
    );
    m.toy(
      {
        name: 'scales',
        kind: 'once',
        secs: 4,
        sound: 'creak',
        says: [
          'On the one hand, seven books. On the other, a feather.',
          'It comes out even. It always does. We don’t touch it.',
          'The feather has a very good lawyer.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, y, 0], by: 0.2, every: 2 }, () => {
          m.part(
            'gold',
            (t) => {
              pipe(
                t,
                [
                  v(-0.9, y - 0.02, 0),
                  v(-0.4, y + 0.07, 0),
                  v(0, y, 0),
                  v(0.4, y + 0.07, 0),
                  v(0.9, y - 0.02, 0),
                ],
                0.04,
                7,
              );
              for (const s of [-1, 1]) {
                for (let i = 0; i < 3; i++)
                  pipe(
                    t,
                    [
                      v(s * 0.9, y - 0.02, 0),
                      v(s * 0.9 + cos(i * 2.09) * 0.36, y - 1.08, sin(i * 2.09) * 0.36),
                    ],
                    0.009,
                    3,
                  );
                lathe(
                  t,
                  [
                    p(0, y - 1.2),
                    p(0.22, y - 1.18),
                    p(0.4, y - 1.07),
                    p(0.38, y - 1.07),
                    p(0.2, y - 1.15),
                    p(0, y - 1.16),
                  ],
                  16,
                  s * 0.9,
                  0,
                );
              }
            },
            shiny,
          );
          const cs = ['navy', 'wine', 'leaf', 'sunflower', 'plum', 'teal', 'tomato'];
          for (let i = 0; i < 7; i++)
            m.at({ at: [-0.9, y - 1.13 + i * 0.09, 0], deg: (i * 31) % 40 }, () => {
              m.part(cs[i]!, (t) => soft(t, -0.21, 0.21, 0, 0.085, -0.15, 0.15, 0.01), { gloss: 0.4 });
            });
          m.at({ at: [0.85, y - 1.08, 0], tip: -52, deg: 20 }, () => {
            m.part(
              'snow',
              (t) =>
                board(
                  t,
                  [
                    p(0, 0),
                    p(0.08, 0.1),
                    p(0.1, 0.26),
                    p(0.05, 0.44),
                    p(0, 0.5),
                    p(-0.05, 0.4),
                    p(-0.08, 0.24),
                    p(-0.05, 0.08),
                  ],
                  -0.01,
                  0.02,
                ),
              { gloss: 0.2 },
            );
            m.part('mist', (t) => pipe(t, [v(0, -0.08, -0.012), v(0, 0.48, -0.012)], 0.008, 4));
          });
        }),
    );
  },
});

/** The senior partner's dog. He has a wig; it was cheaper to get two. */
export const dog = piece({
  id: 'in_c112_3_dog',
  name: 'Dog in a wig',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 1.5, 0.8, 2.4, 0.1), skin: skin('waffle') },
  build(o, m) {
    m.toy(
      {
        name: 'dog in a wig',
        kind: 'once',
        secs: 2,
        sound: 'woof',
        says: ['Objection!', 'He’s never lost a case. He’s buried a few.', 'Woof, m’lud.'],
      },
      () =>
        m.at({ scale: o.s }, () => {
          m.part('wine', (t) => drum(t, 0, 0.02, 0, 0.1, 0.36, 18, 0.05), { gloss: 0.1 });
          m.part(
            o.skin,
            (t) => {
              pipe(t, [v(0, 0.2, 0.12), v(0, 0.46, -0.02)], [0.17, 0.12], 10);
              for (const s of [-1, 1]) {
                pipe(t, [v(s * 0.08, 0.36, -0.08), v(s * 0.09, 0.12, -0.14)], [0.055, 0.045], 7);
                ball(t, s * 0.09, 0.12, -0.18, 0.055, 0.7, 7, 4);
                ball(t, s * 0.15, 0.16, 0.08, 0.1, 0.9, 8, 5);
              }
            },
            { gloss: 0.2 },
          );
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0.14, 0.24], by: 0.7, every: 0.3 }, () =>
            m.part(o.skin, (t) => pipe(t, [v(0, 0.14, 0.24), v(0.05, 0.24, 0.38)], [0.04, 0.02], 6)),
          );
          m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.4 }, () => {
            m.part(
              o.skin,
              (t) => {
                ball(t, 0, 0.62, -0.06, 0.14, 0.95, 11, 7);
                ball(t, 0, 0.57, -0.19, 0.08, 0.75, 9, 5);
              },
              { gloss: 0.2 },
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.055, 0.65, -0.178, 0.02, 1, 6, 4);
                ball(t, 0, 0.6, -0.26, 0.028, 0.8, 7, 4);
              },
              shiny,
            );
            m.at({ at: [0, 0.69, -0.03] }, () => wig(m, 0.27));
          });
        }),
    );
  },
});

/** Somebody's other wig. */
export const stand = piece({
  id: 'in_c112_3_stand',
  name: 'Hat stand with a wig',
  shelf: 'storage',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('mahogany') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < 4; i++)
          pipe(t, [v(0, 0.22, 0), v(cos(i * 1.57 + 0.78) * 0.3, 0.03, sin(i * 1.57 + 0.78) * 0.3)], 0.03, 5);
        pipe(t, [v(0, 0.2, 0), v(0, 1.75, 0)], [0.045, 0.03], 8);
        for (let i = 0; i < 4; i++)
          pipe(
            t,
            [
              v(0, 1.5, 0),
              v(cos(i * 1.57) * 0.2, 1.52, sin(i * 1.57) * 0.2),
              v(cos(i * 1.57) * 0.26, 1.66, sin(i * 1.57) * 0.26),
            ],
            0.02,
            5,
          );
      },
      { gloss: 0.6 },
    );
    m.at({ at: [0, 1.76, 0] }, () => wig(m, 0.42));
    m.part(
      'ink',
      (t) => {
        lathe(t, [p(0.2, 0.72), p(0.14, 1.3), p(0.07, 1.52)], 9, 0.17, -0.12);
      },
      { gloss: 0.1 },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C112-3',
  name: 'Loggia palazzo',
  w: 10.8,
  d: 7,
  h: 4.2,
  floor: 'check',
  paper: 'plain',
  paint: {
    floor: 'terracotta',
    floor2: 'peach',
    wall: 'apricot',
    trim: 'cream',
    wood: 'mahogany',
    one: 'green',
    two: 'red',
    three: 'gold',
  },
  says: [
    'Hereby. I do love a hereby.',
    'It’s quite simple. There are only nine hundred clauses.',
    'Sign here, here, here, and on the dog.',
    'Without prejudice, would you like a biscuit?',
    'We’ll be in touch. In writing. In time.',
    'Don’t pull that. That’s holding up the building.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.4, w: 1.6, h: 2.6, top: 'arch', glass: true, c: 'pine' },
    { kind: 'window', wall: 'back', along: -3.2, w: 1.3, h: 2.6, up: 0.4, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 'back', along: -1.05, w: 1.3, h: 2.6, up: 0.4, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 'back', along: 1.1, w: 1.3, h: 2.6, up: 0.4, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 'back', along: 3.25, w: 1.3, h: 2.6, up: 0.4, top: 'arch', bars: 'middle' },
  ],
  pieces: [
    {
      p: 'in_hs_arches',
      at: [-0.05, 0, 2.35],
      o: { n: 4, w: 1.55, h: 3.5, pier: 0.6, deep: 0.3, skin: 'cream', band: 'terracotta' },
    },
    { p: 'in_c112_3_library', wall: ['left', -0.6], o: { w: 5.2, h: 3.5, n: 6 } },
    { p: 'in_c112_3_deed', at: [0.4, 0, 0.6], o: { w: 2.6 } },
    { p: 'in_c112_3_seal', at: [2.75, 0, -1.2], deg: -20 },
    { p: 'in_c112_3_tape', at: [-2.0, 0, -1.9], o: { r: 0.62 } },
    { p: 'in_c112_3_balance', at: [-3.7, 0, 0.75], deg: -12 },
    { p: 'in_c112_3_dog', at: [-1.65, 0, 1.0], deg: 12 },
    { p: 'in_c112_3_stand', at: [2.55, 0, 1.75] },
    { p: 'in_tree', at: [1.07, 0, 3.08], o: { kind: 'round', h: 1.5, skin: 'terracotta' } },
    { p: 'in_tree', at: [-3.25, 0, 3.08], o: { kind: 'round', h: 1.5, skin: 'terracotta' } },
    { p: 'in_pendant', at: [0.4, 0, 0.2], o: { kind: 'cone', drop: 1, skin: 'green', power: 1.3 } },
    { p: 'in_pendant', at: [-3, 0, -0.5], o: { kind: 'cone', drop: 1, skin: 'green', power: 1.2 } },
  ],
};
export default room;
