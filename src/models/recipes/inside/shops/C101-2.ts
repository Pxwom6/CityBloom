import { catSitting, steam } from '../../../kit/shelves/insideHome';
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
  round,
  sin,
  soft,
  star,
  v,
} from '../../../../inside/shapes';
import { appears, blot, flat, patch, shiny } from './_highstreet';

/** The verandah parade: a general store that has one of everything, a till you have to run at, and a dog in the doorway. */

/** The till: older than the shop and heavier. The keys are the size of doormats and need somebody to land on them. */
export const till = piece({
  id: 'in_c101_2_till',
  name: 'Till that needs a run-up',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('mahogany'), s: size('How big', 1, 0.6, 1.4, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'brass',
        (t) => {
          soft(t, -0.85, 0.85, 0.62, 1.3, -0.15, 0.6, 0.06);
          soft(t, -0.92, 0.92, 1.28, 1.42, -0.2, 0.62, 0.05);
          for (const s of [-1, 1]) {
            ball(t, s * 0.78, 1.5, 0.2, 0.1, 1, 9, 6);
          }
        },
        shiny,
      );
      m.part(o.skin, (t) => soft(t, -1, 1, 0, 0.62, -0.45, 0.62, 0.04, true), { gloss: 0.6 });
      m.part(
        'gold',
        (t) => {
          for (const s of [-1, 1]) board(t, star(6, 0.13, 0.06, s * 0.6, 1.02), -0.175, 0.03);
          pipe(t, [v(-0.85, 0.66, -0.17), v(0.85, 0.66, -0.17)], 0.03, 6);
        },
        shiny,
      );
      m.toy(
        {
          name: 'till',
          kind: 'once',
          secs: 3,
          sound: 'till',
          says: [
            'Stand back. I need a run at it.',
            'Ker-ching! That’ll be fourpence.',
            'It was cheaper than a bigger shopkeeper.',
          ],
        },
        () => {
          // The keys, in three rows of steps.
          const cs = ['snow', 'tomato', 'snow', 'lagoon', 'snow', 'sunflower'];
          for (let j = 0; j < 3; j++)
            for (let i = 0; i < 4; i++) {
              const [x, y, z] = [(i - 1.5) * 0.42, 0.72 + j * 0.17, -0.68 + j * 0.2];
              m.move({ k: 'open', way: [0, i === (j * 2) % 4 ? -0.1 : 0, 0], time: 0.1 }, () => {
                m.part(cs[(i + j * 2) % 6]!, (t) => drum(t, x, z, y, y + 0.06, 0.17, 14, 0.02), shiny);
                m.part('brass', (t) => pipe(t, [v(x, y, z), v(x, y - 0.2, z + 0.24)], 0.03, 5), shiny);
              });
            }
          // The drawer, which comes out like a tongue.
          m.move({ k: 'open', way: [0, 0, -0.62] }, () => {
            m.part(`${o.skin}+`, (t) => soft(t, -0.8, 0.8, 0.12, 0.5, -0.5, 0.4, 0.03), { gloss: 0.6 });
            m.part('brass', (t) => ball(t, 0, 0.31, -0.55, 0.07, 1, 9, 6), shiny);
            m.part(
              'gold',
              (t) => {
                for (let i = 0; i < 9; i++)
                  drum(
                    t,
                    -0.6 + (i % 5) * 0.3,
                    -0.3 + Math.floor(i / 5) * 0.3,
                    0.48,
                    0.55 + (i % 3) * 0.05,
                    0.1,
                    10,
                    0.01,
                  );
              },
              shiny,
            );
          });
          // And up goes the flag.
          m.move({ k: 'open', way: [0, 0.36, 0] }, () => {
            m.part('snow', (t) => board(t, round(4, 0.26, 0, 1.34, 0.8), 0.18, 0.04), { gloss: 0.6 });
            m.part('tomato', (t) => board(t, star(5, 0.12, 0.05, 0, 1.35), 0.165, 0.02), flat);
          });
        },
      );
      m.part(
        'brass',
        (t) => {
          pipe(t, [v(-0.9, 1.05, 0.2), v(-1.12, 1.05, 0.2), v(-1.12, 0.7, 0.05)], 0.035, 6);
          ball(t, -1.12, 0.68, 0.04, 0.075, 1, 8, 5);
        },
        shiny,
      );
      m.solid(-1, 1, -0.72, 0.62, 1.5);
      m.place([0, 0, -1.35], 'serve', 'work', 180);
    });
  },
});

/** The dog in the doorway. Everybody steps over it; the floor has worn round it. */
export const dog = piece({
  id: 'in_c101_2_dog',
  name: 'Dog in the doorway',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('oat'), s: size('How big', 1, 0.6, 1.6, 0.05) },
  build(o, m) {
    m.part('floor-', (t) => patch(t, blot(1.15 * o.s, 0, 0, 1.4, 20, 0.56), 0.006), flat);
    m.at({ scale: o.s }, () =>
      m.toy(
        {
          name: 'dog',
          kind: 'once',
          secs: 3,
          sound: 'woof',
          says: [
            'It opened one eye. That’s a lot, for a Tuesday.',
            'Step over, everybody does.',
            'The floor used to be flat there.',
          ],
        },
        () => {
          m.move(
            { k: 'bob', way: [0, 0.03, 0], every: 2.8 },
            () => {
              m.part(o.skin, (t) => {
                ball(t, 0.12, 0.17, 0, 0.36, 0.52, 13, 7);
                ball(t, 0.44, 0.17, 0.05, 0.27, 0.62, 12, 7);
                ball(t, -0.24, 0.17, -0.02, 0.24, 0.66, 11, 6);
              });
              m.part('tabby', (t) => {
                ball(t, 0.3, 0.27, 0.04, 0.25, 0.4, 10, 5);
                ball(t, -0.06, 0.27, -0.06, 0.14, 0.35, 8, 4);
              });
            },
            false,
          );
          m.part(o.skin, (t) => {
            ball(t, -0.62, 0.13, -0.1, 0.18, 0.72, 11, 6);
            soft(t, -0.92, -0.66, 0.02, 0.16, -0.2, -0.02, 0.06);
            for (const z of [-0.26, 0.2])
              pipe(t, [v(-0.2, 0.06, z), v(-0.56, 0.05, z - 0.06)], [0.075, 0.06], 7);
            pipe(t, [v(0.4, 0.07, -0.24), v(0.16, 0.05, -0.36)], [0.08, 0.06], 7);
          });
          m.part('tabby', (t) => {
            for (const s of [-1, 1]) ball(t, -0.55, 0.12, -0.1 + s * 0.17, 0.085, 0.62, 8, 5);
          });
          m.part(
            'ink',
            (t) => {
              ball(t, -0.93, 0.13, -0.11, 0.045, 0.85, 8, 5);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              pipe(t, bend([-0.74, 0.225, -0.2], [-0.72, 0.19, -0.23], [-0.66, 0.225, -0.215], 3), 0.012, 4);
            },
            flat,
          );
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0.68, 0.14, 0.08], by: 0.5, every: 0.5 }, () =>
            m.part(o.skin, (t) =>
              pipe(
                t,
                bend([0.66, 0.14, 0.08], [0.98, 0.12, 0.14], [1.05, 0.16, -0.12], 5),
                [0.07, 0.075, 0.07, 0.05, 0.03, 0.02],
                7,
              ),
            ),
          );
        },
      ),
    );
    // (Stepped over, by whoever walks here too.)
    m.step(-0.8 * o.s, 0.66 * o.s, -0.3 * o.s, 0.26 * o.s, 0.26 * o.s);
  },
});

/** Rope by the yard: drums of it on a rack; pull and one runs. */
export const ropes = piece({
  id: 'in_c101_2_ropes',
  name: 'Rope by the yard',
  shelf: 'shop',
  zero: 'back',
  params: { n: count('Drums', 4, 2, 6), w: size('Each', 0.52, 0.3, 0.9, 0.02) },
  build(o, m) {
    const W = o.n * o.w + 0.24;
    const r = 0.34;
    m.part(
      'oak',
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, s * (W / 2) - 0.05, s * (W / 2) + 0.05, 0, 1.75, -0.62, -0.5, 0.02);
          soft(t, s * (W / 2) - 0.05, s * (W / 2) + 0.05, 0, 1.75, -0.12, 0, 0.02);
          for (const y of [0.55, 1.35])
            soft(t, s * (W / 2) - 0.05, s * (W / 2) + 0.05, y - 0.06, y + 0.06, -0.6, -0.05, 0.02);
        }
      },
      { gloss: 0.3 },
    );
    m.toy(
      {
        name: 'rope',
        kind: 'once',
        secs: 3.4,
        sound: 'whirr',
        says: [
          'How long is a piece of string? We can tell you to the inch.',
          'Say when. … You didn’t say when.',
        ],
      },
      () => {
        const cs = ['crust', 'tomato', 'snow', 'teal', 'sunflower', 'crust'];
        for (const [j, y] of [0.55, 1.35].entries()) {
          m.part('iron', (t) => pipe(t, [v(-W / 2, y, -0.32), v(W / 2, y, -0.32)], 0.03, 6), shiny);
          for (let i = 0; i < o.n; i++) {
            const x = (i - (o.n - 1) / 2) * o.w;
            const c = cs[(i * 2 + j * 3) % 6]!;
            m.move({ k: 'spin', axis: [1, 0, 0], at: [x, y, -0.32], rate: (i + j) % 3 ? 0 : 0.7 }, () =>
              m.at({ at: [x, y, -0.32], tip: 90 }, () => {
                m.part(
                  'birch',
                  (t) => {
                    for (const s of [-1, 1])
                      drum(t, 0, 0, s * o.w * 0.42 - 0.02, s * o.w * 0.42 + 0.02, r, 14, 0.01);
                  },
                  { gloss: 0.3 },
                );
                m.part(c, (t) => {
                  for (let k = 0; k < 5; k++)
                    hoop(t, 0, (k - 2) * o.w * 0.15, 0, r * 0.68, o.w * 0.085, 12, 4);
                });
              }),
            );
            if ((i + j) % 3 === 0)
              m.part(c, (t) =>
                pipe(
                  t,
                  [
                    v(x, y - 0.1, -0.32 - r * 0.78),
                    v(x, 0.12, -0.66),
                    ...bend([x, 0.05, -0.7], [x + 0.1, 0.03, -1], [x + 0.26, 0.03, -0.8], 4),
                  ],
                  0.03,
                  6,
                ),
              );
          }
        }
      },
    );
    m.place([0, 0, -1.1], 'shop', 'stand', 180);
  },
});

/** Sherbet by the scoop, in jars you could keep a cat in. */
export const sherbet = piece({
  id: 'in_c101_2_sherbet',
  name: 'Sherbet jars',
  shelf: 'shop',
  zero: 'middle',
  solid: 'none',
  params: { n: count('Jars', 4, 1, 6), s: size('How big', 1, 0.6, 1.8, 0.1) },
  build(o, m) {
    // (They stand on a counter: their zero is its top.)
    const cs = ['icing', 'cheese', 'mintice', 'neonpink', 'pool', 'marigold'];
    m.toy(
      {
        name: 'sherbet',
        kind: 'once',
        secs: 3,
        sound: 'bubbles',
        says: ['Fzzzzzzz.', 'One scoop or two? Two makes your hat lift.', 'Please don’t sneeze near it.'],
      },
      () => {
        for (let i = 0; i < o.n; i++)
          m.at({ at: [(i - (o.n - 1) / 2) * 0.42 * o.s, 0, 0], scale: o.s }, () => {
            m.part(
              cs[i % 6]!,
              (t) =>
                lathe(
                  t,
                  [
                    p(0, 0.02),
                    p(0.145, 0.02),
                    p(0.16, 0.06),
                    p(0.16, 0.2 + (i % 3) * 0.07),
                    p(0.06, 0.27 + (i % 3) * 0.07),
                    p(0, 0.28 + (i % 3) * 0.07),
                  ],
                  12,
                ),
              { gloss: 0 },
            );
            m.part(
              'ice',
              (t) => lathe(t, [p(0.17, 0), p(0.18, 0.05), p(0.18, 0.42), p(0.13, 0.5), p(0.13, 0.53)], 12),
              { clear: true, gloss: 1 },
            );
            m.part(
              i % 2 ? 'tomato' : 'brass',
              (t) => {
                lathe(t, [p(0.145, 0.52), p(0.15, 0.58), p(0, 0.6)], 12);
                ball(t, 0, 0.63, 0, 0.035, 1, 7, 4);
              },
              shiny,
            );
            for (let k = 0; k < 3; k++)
              m.move(
                {
                  k: 'flicker',
                  at: [cos(k * 2.1) * 0.08, 0.6, sin(k * 2.1) * 0.08],
                  by: 0.4,
                  rate: 0.6 + k * 0.17,
                  rise: 0.5,
                },
                () =>
                  appears(m, [cos(k * 2.1) * 0.08, 0.62, sin(k * 2.1) * 0.08], () =>
                    m.part(
                      cs[i % 6]!,
                      (t) => ball(t, cos(k * 2.1) * 0.08, 0.66, sin(k * 2.1) * 0.08, 0.05, 1, 7, 4),
                      { casts: false },
                    ),
                  ),
              );
          });
      },
    );
  },
});

/** A pot-bellied stove with its pipe, and a kettle that lives on it. */
export const stove = piece({
  id: 'in_c101_2_stove',
  name: 'Pot-bellied stove',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'iron',
      (t) => {
        lathe(
          t,
          [
            p(0, 0.16),
            p(0.2, 0.16),
            p(0.24, 0.22),
            p(0.36, 0.42),
            p(0.36, 0.6),
            p(0.22, 0.86),
            p(0.25, 0.9),
            p(0.25, 0.95),
            p(0, 0.95),
          ],
          16,
        );
        for (let i = 0; i < 3; i++)
          pipe(
            t,
            [
              v(cos(i * 2.09) * 0.17, 0.2, sin(i * 2.09) * 0.17),
              v(cos(i * 2.09) * 0.3, 0, sin(i * 2.09) * 0.3),
            ],
            [0.05, 0.035],
            6,
          );
        pipe(t, [v(0.05, 0.9, 0.12), v(0.05, m.high - 0.05, 0.12)], 0.09, 10);
        hoop(t, 0.05, 1.9, 0.12, 0.1, 0.025, 12, 5);
      },
      { gloss: 0.7 },
    );
    m.toy(
      {
        name: 'stove',
        on: true,
        sound: 'fire',
        says: [
          'It has been lit since the shop opened. The shop opened in the snow.',
          'Kettle’s on. Kettle’s always on.',
        ],
      },
      () => {
        m.part(
          'flame',
          (t) => {
            for (let i = 0; i < 4; i++)
              box(t, -0.13 + i * 0.075, -0.09 + i * 0.075, 0.4, 0.62, -0.372, -0.34);
          },
          { glow: 1, casts: false },
        );
        m.lamp([0, 0.55, -0.7], 'flame', 1.1, 4);
        m.at({ at: [-0.03, 0.95, -0.04] }, () => {
          m.part(
            'lagoon',
            (t) => {
              lathe(t, [p(0, 0), p(0.13, 0), p(0.14, 0.05), p(0.1, 0.17), p(0, 0.19)], 12);
              pipe(t, [v(0.1, 0.07, 0), v(0.2, 0.17, 0)], [0.04, 0.022], 6);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => pipe(t, bend([-0.09, 0.15, 0], [0, 0.38, 0], [0.09, 0.15, 0], 5), 0.016, 5),
            shiny,
          );
        });
        steam(m, 0.2, 1.16, -0.04, 2, 'snow', 1.3);
      },
    );
  },
});

/** A game of draughts on a barrel, with whoever is thinking. */
export const draughts = piece({
  id: 'in_c101_2_draughts',
  name: 'Draughts on a barrel',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part('oak', (t) => lathe(t, [p(0, 0), p(0.25, 0), p(0.32, 0.32), p(0.26, 0.64), p(0, 0.64)], 14));
    m.part(
      'iron',
      (t) => {
        for (const [y, r] of [
          [0.13, 0.285],
          [0.51, 0.29],
        ] as const)
          lathe(t, [p(r + 0.005, y - 0.03), p(r + 0.016, y), p(r + 0.003, y + 0.03)], 14);
      },
      shiny,
    );
    m.part('butter', (t) => soft(t, -0.3, 0.3, 0.64, 0.69, -0.3, 0.3, 0.015), { gloss: 0.4 });
    m.part(
      'mahogany',
      (t) => {
        for (let i = 0; i < 6; i++)
          for (let j = 0; j < 6; j++)
            if ((i + j) % 2)
              box(t, -0.27 + i * 0.09, -0.18 + i * 0.09, 0.69, 0.692, -0.27 + j * 0.09, -0.18 + j * 0.09, [
                'y-',
              ]);
      },
      flat,
    );
    for (const [c, l] of [
      [
        'tomato',
        [
          [-2, -2],
          [0, -2],
          [2, 0],
          [-1, -1],
        ],
      ],
      [
        'ink',
        [
          [1, 1],
          [-1, 1],
          [2, 2],
          [0, 2],
          [-2, 2],
        ],
      ],
    ] as const)
      m.part(
        c,
        (t) => {
          for (const [i, j] of l) drum(t, i * 0.09 + 0.045, j * 0.09 + 0.045, 0.692, 0.725, 0.036, 9, 0.006);
        },
        shiny,
      );
    // Its other player, on a stool.
    m.at({ at: [0.62, 0, 0.12] }, () => {
      m.part(
        'wood',
        (t) => {
          drum(t, 0, 0, 0.42, 0.48, 0.2, 12, 0.02);
          for (let i = 0; i < 3; i++)
            pipe(
              t,
              [
                v(cos(i * 2.1) * 0.12, 0.43, sin(i * 2.1) * 0.12),
                v(cos(i * 2.1) * 0.19, 0, sin(i * 2.1) * 0.19),
              ],
              0.026,
              5,
            );
        },
        { gloss: 0.4 },
      );
      m.toy(
        {
          name: 'cat',
          kind: 'once',
          secs: 2,
          sound: 'meow',
          says: ['Its move. It has been its move since breakfast.', 'It’s winning. Nobody knows how.'],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.12, every: 1 }, () =>
            m.at({ at: [0, 0.48, 0], deg: 100, scale: 1.25 }, () => catSitting(m, 'black')),
          ),
      );
    });
    m.place([-0.72, 0.45, 0], 'rest', 'sit', -90);
    m.part(
      'wood',
      (t) => {
        drum(t, -0.72, 0, 0.38, 0.45, 0.2, 12, 0.02);
        for (let i = 0; i < 3; i++)
          pipe(
            t,
            [
              v(-0.72 + cos(i * 2.1) * 0.12, 0.4, sin(i * 2.1) * 0.12),
              v(-0.72 + cos(i * 2.1) * 0.19, 0, sin(i * 2.1) * 0.19),
            ],
            0.026,
            5,
          );
      },
      { gloss: 0.4 },
    );
  },
});

/** A beam with everything there wasn't room for hung from it. */
export const beam = piece({
  id: 'in_c101_2_beam',
  name: 'Beam with things on hooks',
  shelf: 'shop',
  zero: 'ceiling',
  params: { w: size('Long', 6, 2, 11, 0.1), skin: skin('walnut') },
  build(o, m) {
    m.part(o.skin, (t) => soft(t, -o.w / 2, o.w / 2, -0.2, 0, -0.1, 0.1, 0.02), { gloss: 0.2 });
    const n = Math.round(o.w / 0.72);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (o.w / n);
      const y = -0.34 - ((i * 5) % 3) * 0.06;
      m.part('iron', (t) => pipe(t, [v(x, -0.18, 0), v(x, y, 0)], 0.01, 4), { casts: false });
      m.at({ at: [x, y, 0], deg: (i * 47) % 60 }, () => {
        const k = i % 6;
        if (k === 0 || k === 3)
          m.part(
            k ? 'lagoon' : 'steel',
            (t) => {
              pipe(t, bend([-0.17, -0.14, 0], [0, 0.14, 0], [0.17, -0.14, 0], 5), 0.01, 4);
              lathe(
                t,
                [p(0, -0.42), p(0.12, -0.42), p(0.18, -0.14), p(0.17, -0.14), p(0.11, -0.4), p(0, -0.4)],
                12,
              );
            },
            shiny,
          );
        else if (k === 1) m.at({ at: [0, -0.36, 0], scale: 1.7 }, () => good(m, 'lamps', 1));
        else if (k === 2)
          m.part('waffle', (t) => {
            pipe(t, bend([-0.2, -0.2, 0], [0, 0.22, 0], [0.2, -0.2, 0], 5), 0.02, 5);
            lathe(
              t,
              [p(0, -0.42), p(0.17, -0.42), p(0.23, -0.2), p(0.2, -0.2), p(0.15, -0.38), p(0, -0.38)],
              12,
            );
          });
        else if (k === 4)
          m.part(
            'iron',
            (t) => {
              pipe(t, [v(0, 0, 0), v(0, -0.22, 0)], 0.024, 5);
              board(t, round(14, 0.17, 0, -0.36), -0.03, 0.05, 0.01);
            },
            shiny,
          );
        else
          for (const s of [-1, 1])
            m.part(
              'tomato',
              (t) => {
                soft(t, s * 0.1 - 0.06, s * 0.1 + 0.06, -0.42, -0.06, -0.06, 0.06, 0.03);
                soft(t, s * 0.1 - 0.06, s * 0.1 + 0.06, -0.46, -0.34, -0.17, 0.06, 0.04);
              },
              shiny,
            );
      });
    }
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C101-2',
  name: 'Verandah parade',
  w: 9.9,
  d: 6,
  h: 3.3,
  floor: 'boards',
  paper: 'planks',
  paint: {
    floor: 'birch',
    floor2: 'waffle',
    trim: 'cream',
    wood: 'oak',
    wall: 'mint',
    one: 'pine',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'If we haven’t got it, you don’t need it.',
    'Mind the dog. The dog won’t mind you.',
    'Rope’s by the yard, sherbet’s by the scoop, gossip’s free.',
    'I’ll ring it up. Give me some room.',
    'We’ve one left. We’ve always got one left.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.3, w: 1.5, h: 2.4, glass: true, c: 'teal' },
    { kind: 'window', wall: 'front', along: 3.6, w: 2, h: 1.4, up: 0.9 },
    { kind: 'window', wall: 'front', along: -3.6, w: 2, h: 1.4, up: 0.9 },
    { kind: 'window', wall: 'left', along: 1, w: 1.4, h: 1.4, up: 1, bars: 'cross' },
  ],
  pieces: [
    { p: 'in_c101_2_dog', at: [0.2, 0, -1.45], deg: -8, o: { s: 1.2 } },
    // The back wall, full to the top, under a bit of the verandah's own stripes.
    { p: 'in_hs_awning', wall: ['back', 0, 3.15], o: { w: 7.2, out: 0.45, a: 'marigold', b: 'snow' } },
    {
      p: 'in_shelves',
      wall: ['back', -2.35],
      o: { w: 2.3, h: 2.1, n: 3, of: 'boxes', and: 'tins', skin: 'one', big: 1.6 },
    },
    {
      p: 'in_shelves',
      wall: ['back', 0],
      o: { w: 2.3, h: 2.1, n: 3, of: 'bottles', and: 'lamps', skin: 'one', big: 1.6 },
    },
    {
      p: 'in_shelves',
      wall: ['back', 2.35],
      o: { w: 2.3, h: 2.1, n: 3, of: 'milk', and: 'hats', skin: 'one', big: 1.6 },
    },
    { p: 'in_hs_ladder', at: [1.7, 0, 2.8], o: { h: 2.3, run: -2.6, rail: 6.8 } },
    {
      p: 'in_till',
      at: [1.05, 0, 0.85],
      o: { w: 3.2, skin: 'one', kind: 'none', front: 'planks', top: 'crust' },
    },
    { p: 'in_c101_2_sherbet', at: [1.45, 0.98, 0.85], o: { n: 4, s: 1.15 } },
    { p: 'in_c101_2_till', at: [-2.75, 0, 1.55], deg: -14, o: { s: 1.1 } },
    { p: 'in_c101_2_ropes', wall: ['left', -1.4], o: { n: 3, w: 0.52 } },
    { p: 'in_c101_2_stove', at: [4.1, 0, 2.2] },
    { p: 'in_c101_2_draughts', at: [3.6, 0, 0.35], deg: 40 },
    { p: 'in_island', at: [-2.35, 0, -1.75], o: { kind: 'barrel', of: 'pumpkins' } },
    { p: 'in_island', at: [-3.15, 0, -1.5], o: { kind: 'barrel', of: 'melons' } },
    { p: 'in_pallet', at: [-4.2, 0, -0.7], deg: 90, o: { shape: 'sacks', n: 6, skin: 'waffle' } },
    { p: 'in_c101_2_beam', at: [0.4, 0, -0.35], o: { w: 6 } },
    { p: 'in_pendant', at: [-2.9, 0, 0.2], o: { kind: 'cone', drop: 0.35, skin: 'tomato' } },
    { p: 'in_pendant', at: [2.6, 0, 1.4], o: { kind: 'cone', drop: 0.6, skin: 'tomato' } },
  ],
};
export default room;
