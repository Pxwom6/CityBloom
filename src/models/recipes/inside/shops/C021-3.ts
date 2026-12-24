import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
import {
  ball,
  bend,
  board,
  box,
  cos,
  dome,
  drum,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
} from '../../../../inside/shapes';
import { around, bow, eyes, flat, folk, matt, satin, shiny, tillOn } from './_folk';

/** The hat shop: up inside the hat, satin all round, and a hat on every peg as far as the ladder goes. */

const HATS = 12;
/** One hat, 0.3 or so across, its brim at zero, crown up. */
function aHat(m: RoomMaker, k: number): void {
  const brim = (c: string, r: number, n = 11) =>
    m.part(
      c,
      (t) => {
        lathe(t, [p(0, -0.004), p(r, 0), p(r, 0.016), p(0.07, 0.02)], n);
      },
      satin,
    );
  switch (k % HATS) {
    case 0: // topper
      brim('ink', 0.17);
      m.part('ink', (t) => lathe(t, [p(0.1, 0.01), p(0.092, 0.12), p(0.108, 0.22), p(0, 0.225)], 9), satin);
      m.part('tomato', (t) => lathe(t, [p(0.103, 0.02), p(0.1, 0.065)], 9), satin);
      break;
    case 1: // straw, with a daisy
      brim('butter', 0.21);
      m.part('butter', (t) => lathe(t, [p(0.105, 0.01), p(0.1, 0.09), p(0.06, 0.115), p(0, 0.12)], 9), matt);
      m.part('teal', (t) => lathe(t, [p(0.108, 0.015), p(0.106, 0.05)], 9), satin);
      m.part(
        'snow',
        (t) => {
          for (let i = 0; i < 5; i++)
            ball(t, 0.06 + cos(i * 1.26) * 0.032, 0.04 + sin(i * 1.26) * 0.032, -0.105, 0.022, 1, 5, 3);
        },
        matt,
      );
      break;
    case 2: // bobble
      m.part(
        'tomato',
        (t) => {
          dome(t, 0, 0.02, 0, 0.115, 0.13, 9, 3);
        },
        matt,
      );
      m.part(
        'snow',
        (t) => {
          pipe(
            t,
            Array.from({ length: 13 }, (_, i) =>
              v(cos((i / 12) * 6.283) * 0.113, 0.02, sin((i / 12) * 6.283) * 0.113),
            ),
            0.026,
            6,
          );
          ball(t, 0, 0.18, 0, 0.05, 1, 8, 5);
        },
        matt,
      );
      break;
    case 3: // bowler
      m.part(
        'walnut',
        (t) => {
          lathe(
            t,
            [
              p(0, 0),
              p(0.15, 0.008),
              p(0.17, 0.035),
              p(0.15, 0.025),
              p(0.1, 0.02),
              p(0.108, 0.08),
              p(0.07, 0.135),
              p(0, 0.15),
            ],
            9,
          );
        },
        satin,
      );
      m.part('ink', (t) => lathe(t, [p(0.106, 0.02), p(0.11, 0.05)], 9));
      break;
    case 4: // cap, with a propeller
      m.part('sunflower', (t) => dome(t, 0, 0, 0, 0.115, 0.11, 9, 3), satin);
      m.part(
        'blue',
        (t) => {
          soft(t, -0.08, 0.08, 0, 0.015, -0.2, -0.08, 0.006);
          drum(t, 0, 0, 0.1, 0.15, 0.01, 5, 0.002);
        },
        satin,
      );
      m.part(
        'tomato',
        (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.06, 0.155, 0, 0.055, 0.25, 7, 3);
        },
        shiny,
      );
      break;
    case 5: // wide, with cherries
      brim('flamingo', 0.23, 12);
      m.part('flamingo', (t) => dome(t, 0, 0.01, 0, 0.11, 0.1, 9, 3), satin);
      m.part('plum', (t) => lathe(t, [p(0.114, 0.012), p(0.112, 0.045)], 9), satin);
      m.part(
        'red',
        (t) => {
          for (const x of [-0.09, -0.04]) ball(t, x, 0.05, -0.12, 0.03, 1, 7, 4);
        },
        shiny,
      );
      m.part('leaf', (t) => ball(t, -0.065, 0.085, -0.115, 0.03, 0.4, 6, 3), matt);
      break;
    case 6: // party
      m.part('teal', (t) => lathe(t, [p(0.1, 0), p(0, 0.26)], 9), satin);
      m.part(
        'sunflower',
        (t) => {
          for (let i = 0; i < 6; i++)
            ball(
              t,
              cos(i * 1.9) * (0.088 - i * 0.012),
              0.03 + i * 0.032,
              sin(i * 1.9) * (0.088 - i * 0.012),
              0.016,
              1,
              5,
              3,
            );
          around(6, (c, s) => ball(t, c * 0.02, 0.265, s * 0.02, 0.024, 1, 5, 3));
        },
        shiny,
      );
      break;
    case 7: // out west
      m.part(
        'crust',
        (t) => {
          for (const s of [-1, 1])
            facing(
              t,
              [
                v(0, 0.012, -0.17),
                v(s * 0.15, 0.02, -0.12),
                v(s * 0.2, 0.08, 0),
                v(s * 0.15, 0.02, 0.12),
                v(0, 0.012, 0.17),
              ],
              [0, 1, 0],
            );
          lathe(t, [p(0.1, 0.01), p(0.095, 0.12), p(0.05, 0.145), p(0, 0.12)], 11);
        },
        matt,
      );
      m.part('tomato', (t) => lathe(t, [p(0.103, 0.015), p(0.1, 0.045)], 11), satin);
      break;
    case 8: // captain
      m.part('snow', (t) => lathe(t, [p(0.1, 0.04), p(0.145, 0.11), p(0.1, 0.13), p(0, 0.13)], 9), satin);
      m.part(
        'navy',
        (t) => {
          lathe(t, [p(0.1, 0), p(0.102, 0.05)], 9);
          soft(t, -0.08, 0.08, -0.005, 0.01, -0.17, -0.08, 0.004);
        },
        shiny,
      );
      m.part('gold', (t) => ball(t, 0, 0.07, -0.115, 0.022, 1, 6, 4), shiny);
      break;
    case 9: // crown
      m.part(
        'gold',
        (t) => {
          lathe(t, [p(0.1, 0), p(0.105, 0.07)], 9);
          lathe(t, [p(0.103, 0.07), p(0.095, 0)], 9);
          around(7, (c, s) =>
            pipe(t, [v(c * 0.1, 0.06, s * 0.1), v(c * 0.118, 0.14, s * 0.118)], [0.03, 0.006], 5),
          );
        },
        shiny,
      );
      m.part(
        'red',
        (t) => {
          dome(t, 0, 0.02, 0, 0.09, 0.09, 9, 3);
        },
        matt,
      );
      break;
    case 10: // beret, with its stalk
      m.part(
        'blue',
        (t) => {
          lathe(t, [p(0.08, 0), p(0.165, 0.045), p(0.13, 0.085), p(0, 0.095)], 9);
          pipe(t, [v(0, 0.09, 0), v(0.01, 0.125, 0)], 0.012, 5);
        },
        matt,
      );
      break;
    default: // a pudding
      m.part('coffee', (t) => dome(t, 0, 0, 0, 0.115, 0.135, 9, 3), satin);
      m.part(
        'snow',
        (t) => {
          around(8, (c, s, i) => ball(t, c * 0.085, 0.085 - (i % 2) * 0.03, s * 0.085, 0.035, 0.9, 6, 3));
          dome(t, 0, 0.08, 0, 0.095, 0.065, 9, 3);
        },
        shiny,
      );
      m.part('red', (t) => ball(t, 0, 0.155, 0, 0.025, 1, 6, 4), shiny);
      m.part('leaf', (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.04, 0.15, 0, 0.026, 0.4, 6, 3);
      });
  }
}

/** Pegs, and a hat on each. One a wall says hello. */
export const pegs = piece({
  id: 'in_c021_3_pegs',
  name: 'Hats on pegs',
  shelf: 'shop',
  zero: 'wall',
  params: {
    n: count('Across', 3, 1, 6),
    rows: count('Up', 3, 1, 5),
    each: size('Apart', 0.74, 0.4, 1, 0.01),
    seed: count('Whose', 0, 0, 30),
  },
  build(o, m) {
    const S = o.each;
    m.part(
      'gold',
      (t) => {
        for (let j = 0; j < o.rows; j++)
          soft(t, (-o.n * S) / 2, (o.n * S) / 2, j * S * 0.86 - 0.02, j * S * 0.86 + 0.02, -0.03, 0, 0.008);
      },
      shiny,
    );
    for (let i = 0; i < o.n * o.rows; i++) {
      const [x, y] = [((i % o.n) + 0.5 - o.n / 2) * S, Math.floor(i / o.n) * S * 0.86];
      const k = (i * 7 + o.seed * 5) % HATS;
      const put = () =>
        m.at({ at: [x, y, -0.27], lean: 56, scale: 1.72 }, () =>
          m.at({ at: [0, -0.02, 0] }, () => aHat(m, k)),
        );
      if (i === (o.seed * 3) % (o.n * o.rows))
        m.toy(
          {
            name: 'hat',
            kind: 'once',
            secs: 1.4,
            sound: 'pop',
            says: [['Good day.', 'Charmed.', 'After you.', 'How d’you do.', 'Mind the brim.'][o.seed % 5]!],
          },
          () => m.move({ k: 'open', way: [0, 0.12, -0.14], time: 0.2 }, put),
        );
      else put();
    }
  },
});

/** Lift the hat: a rabbit. Lift the rabbit: a hat. */
export const trick = piece({
  id: 'in_c021_3_trick',
  name: 'Hat, rabbit, hat',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'sunflower',
      (t) => {
        drum(t, 0, 0, 0, 0.1, 0.72, 24, 0.03);
        for (let i = 0; i < 12; i++) {
          const a = i * 0.5236;
          ball(t, cos(a) * 0.71, 0.05, sin(a) * 0.71, 0.035, 1, 6, 4);
        }
      },
      satin,
    );
    m.part('red', (t) => drum(t, 0, 0, 0.1, 0.36, 0.6, 24, 0.03), satin);
    m.part(
      'gold',
      (t) => {
        around(
          8,
          (c, s, i) => {
            if (i % 2) return;
            const q = star(5, 0.09, 0.04);
            const [x, z] = [c * 0.605, s * 0.605];
            for (let j = 0; j < q.length; j++) {
              const [a, b] = [q[j]!, q[(j + 1) % q.length]!];
              facing(
                t,
                [
                  v(x, 0.23, z),
                  v(x - s * a[0], 0.23 + a[1], z + c * a[0]),
                  v(x - s * b[0], 0.23 + b[1], z + c * b[0]),
                ],
                [c, 0, s],
              );
            }
          },
          -1.5708,
          4.7124,
        );
      },
      shiny,
    );
    m.toy(
      {
        name: 'top hat',
        kind: 'switch',
        sound: 'cheer',
        says: [
          'Ta-daa! And… ta-daa!',
          'Lift the hat: a rabbit. Lift the rabbit: a hat.',
          'Nobody knows how it’s done. Least of all the rabbit.',
        ],
      },
      () => {
        // The small one, at the bottom of it all.
        m.at({ at: [0, 0.36, 0], scale: 2 }, () => aHat(m, 4));
        m.move({ k: 'open', way: [0, 0.72, 0], time: 0.9 }, () => {
          m.at({ at: [0, 0.37, 0], scale: 0.84 }, () =>
            folk(m, {
              c: 'snow',
              ear: 'rabbit',
              inner: 'flamingo',
              arms: 'wave',
              tail: 'puff',
              body: () => m.at({ at: [0, 0.52, -0.16] }, () => bow(m, 'tomato', 0.24, 0)),
            }),
          );
        });
        m.move({ k: 'open', way: [0, 2.0, 0], time: 0.7 }, () => {
          m.part(
            'ink',
            (t) => {
              lathe(
                t,
                [
                  p(0.44, 0.38),
                  p(0.42, 0.38),
                  p(0.62, 0.4),
                  p(0.72, 0.47),
                  p(0.73, 0.5),
                  p(0.6, 0.43),
                  p(0.43, 0.42),
                  p(0.4, 0.85),
                  p(0.46, 1.42),
                  p(0.44, 1.45),
                  p(0, 1.45),
                ],
                26,
              );
              lathe(t, [p(0, 1.4), p(0.42, 1.4), p(0.37, 0.85), p(0.41, 0.38)], 20);
            },
            { gloss: 0.8, crease: 40 },
          );
          m.part('tomato', (t) => lathe(t, [p(0.437, 0.43), p(0.424, 0.52), p(0.412, 0.64)], 26), satin);
          m.at({ at: [0, 0.54, -0.42] }, () => bow(m, 'tomato', 0.36, 0));
        });
      },
    );
    m.solidRound(0, 0, 0.72, 1.4);
    m.place([0.1, 0, -1.25], 'look', 'stand', 180);
  },
});

/** A cactus, trying a bowler; and the glass, which has never yet been rude. */
export const mirror = piece({
  id: 'in_c021_3_mirror',
  name: 'Flattering mirror',
  shelf: 'show',
  zero: 'back',
  params: {},
  build(_o, m) {
    m.part(
      'gold',
      (t) => {
        const q = [
          ...Array.from({ length: 13 }, (_, i) =>
            p(cos((i / 12) * 3.1416) * 0.72, 1.72 + sin((i / 12) * 3.1416) * 0.6),
          ),
          p(-0.72, 0.16),
          p(0.72, 0.16),
        ];
        board(t, q, -0.12, 0.12, 0.03);
        for (let i = 0; i < 7; i++)
          ball(t, cos((i / 6) * 3.1416) * 0.74, 1.74 + sin((i / 6) * 3.1416) * 0.62, -0.1, 0.07, 1, 8, 5);
      },
      shiny,
    );
    m.part(
      'screen',
      (t) =>
        board(
          t,
          [
            ...Array.from({ length: 13 }, (_, i) =>
              p(cos((i / 12) * 3.1416) * 0.61, 1.7 + sin((i / 12) * 3.1416) * 0.5),
            ),
            p(-0.61, 0.26),
            p(0.61, 0.26),
          ],
          -0.135,
          0.02,
        ),
      flat,
    );
    // What the mirror says he looks like.
    m.at({ at: [0, 0.3, -0.15] }, () => {
      m.part(
        'butter',
        (t) => {
          for (let i = 0; i < 9; i++) {
            const a = 0.2 + i * 0.342;
            board(
              t,
              [
                p(cos(a - 0.07) * 0.5, 0.86 + sin(a - 0.07) * 0.5),
                p(cos(a + 0.07) * 0.5, 0.86 + sin(a + 0.07) * 0.5),
                p(cos(a) * 0.74, 0.86 + sin(a) * 0.74),
              ],
              0.012,
              0.004,
            );
          }
        },
        flat,
      );
      m.part(
        'leaf',
        (t) => {
          board(
            t,
            [
              ...Array.from({ length: 9 }, (_, i) =>
                p(cos((i / 8) * 3.1416) * 0.21, 1.0 + sin((i / 8) * 3.1416) * 0.21),
              ),
              p(-0.26, 0.6),
              p(-0.14, 0.12),
              p(0.14, 0.12),
              p(0.26, 0.6),
            ],
            0,
            0.01,
          );
          for (const s of [-1, 1])
            pipe(
              t,
              bend([s * 0.2, 0.62, 0], [s * 0.52, 0.52, 0], [s * 0.42, 0.98, 0], 5),
              [0.07, 0.085, 0.09, 0.07, 0.06],
              6,
            );
        },
        flat,
      );
      m.part(
        'gold',
        (t) => {
          board(
            t,
            [
              p(-0.2, 1.13),
              p(0.2, 1.13),
              p(0.25, 1.4),
              p(0.12, 1.27),
              p(0, 1.44),
              p(-0.12, 1.27),
              p(-0.25, 1.4),
            ],
            -0.02,
            0.02,
          );
        },
        shiny,
      );
      m.part(
        'ink',
        (t) => {
          for (const s of [-1, 1]) board(t, round(10, 0.066, s * 0.088, 0.98), -0.012, 0.012);
          board(t, [p(-0.1, 1.0), p(0.1, 1.0), p(0.1, 1.02), p(-0.1, 1.02)], -0.012, 0.012);
          pipe(t, bend([-0.07, 0.83, -0.008], [0, 0.77, -0.008], [0.09, 0.86, -0.008], 5), 0.012, 4);
        },
        shiny,
      );
      m.part(
        'tomato',
        (t) => {
          board(t, [p(-0.13, 0.7), p(0.13, 0.62), p(0.13, 0.7), p(-0.13, 0.62)], -0.01, 0.01);
        },
        satin,
      );
      m.part('coral', (t) => {
        drum(t, 0, 0, 0, 0.17, 0.17, 10, 0.01);
      });
    });
    m.toy(
      {
        name: 'mirror',
        kind: 'once',
        secs: 3,
        sound: 'chime',
        says: [
          'Ravishing. It’s the hat. It’s also you.',
          'The mirror’s on commission.',
          'Have you lost weight? Have you lost a pot?',
        ],
      },
      () => {
        for (let i = 0; i < 3; i++)
          m.move(
            {
              k: 'flicker',
              at: [[-0.42, 0.45, 0.1][i]!, [1.75, 1.45, 2.05][i]!, -0.17],
              by: 0.4,
              rate: 2 + i,
            },
            () =>
              m.part(
                'snow',
                (t) =>
                  board(
                    t,
                    star(4, 0.13, 0.03, [-0.42, 0.45, 0.1][i]!, [1.75, 1.45, 2.05][i]!),
                    -0.175,
                    0.006,
                  ),
                { glow: 1 },
              ),
          );
        m.lamp([0, 1.9, -0.6], 'bulb', 0.9, 3);
      },
    );
    // The customer.
    m.at({ at: [0.42, 0, -1.05], deg: 150 }, () => {
      m.part(
        'coral',
        (t) =>
          lathe(
            t,
            [
              p(0, 0),
              p(0.19, 0),
              p(0.26, 0.34),
              p(0.28, 0.35),
              p(0.28, 0.42),
              p(0.23, 0.42),
              p(0.22, 0.36),
              p(0, 0.36),
            ],
            16,
          ),
        satin,
      );
      m.toy(
        {
          name: 'cactus',
          kind: 'once',
          secs: 2.6,
          sound: 'boing',
          says: [
            'Is it me? Be honest. Not that honest.',
            'It keeps getting stuck on.',
            'He doesn’t want a bag. He’ll burst it.',
          ],
        },
        () => {
          m.part(
            'leaf',
            (t) => {
              lathe(
                t,
                [p(0, 0.36), p(0.15, 0.37), p(0.19, 0.6), p(0.17, 0.9), p(0.09, 1.04), p(0, 1.06)],
                12,
              );
              pipe(t, bend([0.15, 0.6, 0], [0.4, 0.55, 0], [0.36, 0.8, 0], 4), [0.07, 0.08, 0.08, 0.06], 8);
              pipe(
                t,
                bend([-0.15, 0.52, 0], [-0.38, 0.5, 0], [-0.33, 0.7, 0], 4),
                [0.06, 0.07, 0.07, 0.055],
                8,
              );
            },
            { gloss: 0.3 },
          );
          m.part('snow', (t) => {
            for (let i = 0; i < 22; i++) {
              const a = i * 2.4;
              const y = 0.44 + (i / 22) * 0.44;
              const q = 0.185;
              pipe(
                t,
                [v(cos(a) * q, y, sin(a) * q), v(cos(a) * (q + 0.045), y + 0.015, sin(a) * (q + 0.045))],
                [0.009, 0.002],
                3,
              );
            }
          });
          eyes(m, 0, 0.84, -0.16, 0.07, 0.045);
          m.part('ink', (t) =>
            pipe(t, bend([-0.04, 0.72, -0.19], [0, 0.69, -0.2], [0.04, 0.72, -0.19], 4), 0.01, 4),
          );
          m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.6 }, () =>
            m.at({ at: [0, 0.98, 0], tip: 9, scale: 1.65 }, () => aHat(m, 3)),
          );
        },
      );
    });
    m.solidRound(0.42, -1.05, 0.3, 1.2);
    m.solid(-0.75, 0.75, -0.14, 0, 2.3);
  },
});

/** The counter: three hatboxes and a till. */
export const counter = piece({
  id: 'in_c021_3_counter',
  name: 'Hatbox counter',
  shelf: 'shop',
  zero: 'middle',
  params: {},
  build(_o, m) {
    for (const [x, c, d] of [
      [-0.68, 'teal', 'snow'],
      [0, 'sunflower', 'tomato'],
      [0.68, 'flamingo', 'snow'],
    ] as const) {
      m.part(c, (t) => drum(t, x, 0, 0, 0.74, 0.36, 22, 0.02), { gloss: 0.5 });
      m.part(
        d,
        (t) => {
          for (let i = 0; i < 11; i++) {
            const a = (i / 11) * 6.28318;
            const [c1, s1] = [cos(a), sin(a)];
            facing(
              t,
              [
                v(x + c1 * 0.364 - s1 * 0.045, 0.02, s1 * 0.364 + c1 * 0.045),
                v(x + c1 * 0.364 + s1 * 0.045, 0.02, s1 * 0.364 - c1 * 0.045),
                v(x + c1 * 0.364 + s1 * 0.045, 0.72, s1 * 0.364 - c1 * 0.045),
                v(x + c1 * 0.364 - s1 * 0.045, 0.72, s1 * 0.364 + c1 * 0.045),
              ],
              [c1, 0, s1],
            );
          }
          drum(t, x, 0, 0.7, 0.86, 0.385, 22, 0.02);
        },
        { gloss: 0.5 },
      );
    }
    m.part(
      'plum',
      (t) => {
        soft(t, -1.08, 1.08, 0.86, 0.93, -0.4, 0.38, 0.035);
      },
      shiny,
    );
    m.at({ at: [0.72, 0.93, 0] }, () =>
      tillOn(m, 'red', ['Ker-ching. We tip our hat to you.', 'Head first, then pay.']),
    );
    m.at({ at: [-0.62, 0.93, -0.02], scale: 1.5 }, () => aHat(m, 5));
    m.place([0.05, 0, 0.8], 'serve', 'serve', 0);
    m.place([0, 0, -0.98], 'shop', 'stand', 180);
  },
});

/** Hatboxes, and hatboxes. The top one is thinking about it. */
export const boxes = piece({
  id: 'in_c021_3_boxes',
  name: 'Tower of hatboxes',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { n: count('How many', 5, 2, 8), seed: count('Whose', 1, 1, 20) },
  build(o, m) {
    const cs = [
      ['teal', 'snow'],
      ['tomato', 'butter'],
      ['sunflower', 'plum'],
      ['flamingo', 'red'],
      ['blue', 'sunflower'],
      ['lagoon', 'coral'],
    ] as const;
    let y = 0;
    for (let i = 0; i < o.n; i++) {
      const r = 0.4 - i * 0.035;
      const h = 0.24 + speck(i, o.seed) * 0.14;
      const [c, d] = cs[(i + o.seed) % 6]!;
      const [x, z] = [
        (speck(i, o.seed + 2) - 0.5) * 0.14 * (i ? 1 : 0),
        (speck(i, o.seed + 5) - 0.5) * 0.1 * (i ? 1 : 0),
      ];
      const at = y;
      const put = () => {
        m.part(c, (t) => drum(t, x, z, at, at + h, r, 16, 0.015), { gloss: 0.5 });
        m.part(
          d,
          (t) => {
            drum(t, x, z, at + h - 0.1, at + h + 0.02, r + 0.02, 16, 0.015);
            for (let k = 0; k < 8; k++) {
              const a = k * 0.785 + i;
              ball(t, x + cos(a) * r, at + h * 0.34, z + sin(a) * r, 0.045, 1, 5, 3);
            }
          },
          { gloss: 0.5 },
        );
      };
      if (i === o.n - 1)
        m.toy(
          {
            name: 'hatbox',
            kind: 'once',
            secs: 2,
            sound: 'creak',
            says: ['Don’t breathe.', 'It’s all right. It does that.'],
          },
          () => m.move({ k: 'swing', axis: [0, 0, 1], at: [x - r, at, z], by: 0.16, every: 0.7 }, put),
        );
      else put();
      y += h + 0.02;
    }
  },
});

/** The one that got away. It goes round and round. */
export const flyer = piece({
  id: 'in_c021_3_flyer',
  name: 'Hat that got away',
  shelf: 'fun',
  zero: 'ceiling',
  solid: 'none',
  params: { r: size('How far round', 1.3, 0.4, 3, 0.1), drop: size('How low', 0.9, 0.4, 2, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'flying hat',
        on: true,
        sound: 'whirr',
        says: ['It’s the propeller. We only did it up tight.', 'It comes down for lunch.'],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.13 }, () =>
          m.move({ k: 'bob', way: [0, 0.18, 0], every: 2.2 }, () => {
            m.at({ at: [0, -o.drop, -o.r], tip: -12, deg: 90, scale: 1.9 }, () => {
              m.part(
                'sunflower',
                (t) => {
                  dome(t, 0, 0, 0, 0.115, 0.115, 14, 4);
                },
                satin,
              );
              m.part(
                'tomato',
                (t) => {
                  for (let i = 0; i < 3; i++) {
                    const a = i * 2.094;
                    for (let k = 0; k < 4; k++)
                      facing(
                        t,
                        [
                          v(
                            cos(a - 0.35) * 0.117 * cos(k * 0.38),
                            0.117 * sin(k * 0.38),
                            sin(a - 0.35) * 0.117 * cos(k * 0.38),
                          ),
                          v(
                            cos(a + 0.35) * 0.117 * cos(k * 0.38),
                            0.117 * sin(k * 0.38),
                            sin(a + 0.35) * 0.117 * cos(k * 0.38),
                          ),
                          v(
                            cos(a + 0.35) * 0.117 * cos(k * 0.38 + 0.38),
                            0.117 * sin(k * 0.38 + 0.38),
                            sin(a + 0.35) * 0.117 * cos(k * 0.38 + 0.38),
                          ),
                          v(
                            cos(a - 0.35) * 0.117 * cos(k * 0.38 + 0.38),
                            0.117 * sin(k * 0.38 + 0.38),
                            sin(a - 0.35) * 0.117 * cos(k * 0.38 + 0.38),
                          ),
                        ],
                        [cos(a), 0.6, sin(a)],
                      );
                  }
                },
                satin,
              );
              m.part(
                'blue',
                (t) => {
                  soft(t, -0.085, 0.085, 0, 0.016, -0.21, -0.08, 0.006);
                  drum(t, 0, 0, 0.105, 0.17, 0.011, 6, 0.002);
                },
                satin,
              );
              m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 3 }, () =>
                m.part(
                  'snow',
                  (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.075, 0.175, 0, 0.07, 0.2, 8, 3);
                  },
                  shiny,
                ),
              );
            });
          }),
        ),
    );
  },
});

/** The hat’s own band, seen from inside, with its bow. */
export const band = piece({
  id: 'in_c021_3_band',
  name: 'Hat band',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 1.7, 0.5, 6, 0.01),
    h: size('Height', 0.42, 0.1, 1, 0.02),
    tied: count('Bow', 0, 0, 1),
    skin: skin('red'),
  },
  build(o, m) {
    m.part(o.skin, (t) => box(t, -o.w / 2, o.w / 2, 0, o.h, -0.03, 0, ['z+']), { gloss: 0.8, crease: 0 });
    m.part(
      'gold',
      (t) => {
        for (const y of [0.03, o.h - 0.05]) box(t, -o.w / 2, o.w / 2, y, y + 0.02, -0.036, 0, ['z+']);
      },
      { ...flat, gloss: 1 },
    );
    if (o.tied) m.at({ at: [0, o.h / 2, -0.03] }, () => bow(m, o.skin, 1.15, 0));
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C021-3',
  name: 'Hat shop',
  w: 7.8,
  d: 7.2,
  h: 4.2,
  shape: 'round',
  floor: 'carpet',
  paper: 'stripes',
  paint: {
    floor: 'peach',
    floor2: 'peach',
    wall: 'mauve',
    wall2: 'lilac',
    trim: 'red',
    one: 'red',
    two: 'sunflower',
    three: 'teal',
    wood: 'walnut',
    metal: 'gold',
  },
  says: [
    'If the cap fits, there’s a queue.',
    'I came in for gloves. I’ve got nine hats.',
    'It’s a very good hat for not being recognised in. Hello, Susan.',
    'We’re in the hat. Try not to be pulled out by the ears.',
    'That’s not a hat, that’s pudding. It’s both.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.4, h: 2.6, glass: true, c: 'teal' },
    { kind: 'window', wall: 1, along: 0, w: 1.2, h: 1.8, up: 0.7, c: 'snow' },
    { kind: 'window', wall: 13, along: 0, w: 1.2, h: 1.8, up: 0.7, c: 'snow' },
    { kind: 'window', wall: 11, along: 0, w: 1.1, h: 1.8, up: 1.0, top: 'arch', c: 'gold' },
  ],
  pieces: [
    ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((k) => ({
      p: 'in_c021_3_band',
      wall: [k, 0, 3.55] as [number, number, number],
      o: { w: 1.67, tied: k === 6 ? 1 : 0 },
    })),
    ...[2, 3, 4, 6, 7, 8, 9, 10].map((k) => ({
      p: 'in_c021_3_pegs',
      wall: [k, 0, 1.55] as [number, number, number],
      o: { n: 2, rows: 3, seed: k, each: 0.76 },
    })),
    { p: 'in_c021_3_mirror', wall: [5, 0] },
    { p: 'in_c021_3_counter', at: [1.35, 0, 1.65], deg: -18 },
    {
      p: 'in_rug',
      at: [-0.2, 0, -0.55],
      o: { w: 4.2, d: 3.6, round: true, kind: 'rings', a: 'plum', b: 'sunflower' },
    },
    { p: 'in_c021_3_trick', at: [-0.2, 0, -0.55] },
    { p: 'in_c021_3_boxes', at: [2.75, 0, -0.55], o: { n: 6, seed: 3 } },
    { p: 'in_c021_3_boxes', at: [2.1, 0, -1.5], o: { n: 3, seed: 8 } },
    { p: 'in_armchair', at: [-2.45, 0, -0.95], deg: 48, o: { skin: 'red', pillow: 'sunflower' } },
    { p: 'in_c021_3_flyer', at: [-0.2, 0, -0.55], o: { r: 1.6, drop: 1.2 } },
    { p: 'in_pendant', at: [1.3, 0, 0.9], o: { kind: 'ball', skin: 'sunflower', drop: 1.1 } },
    { p: 'in_pendant', at: [-1.5, 0, 0.6], o: { kind: 'ball', skin: 'sunflower', drop: 1.2 } },
    { p: 'in_pendant', at: [-0.2, 0, -1.6], o: { kind: 'ball', skin: 'sunflower', drop: 0.9 } },
  ],
};
export default room;
