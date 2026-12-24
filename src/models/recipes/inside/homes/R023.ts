import type { RoomRecipe } from '../../../../inside/recipe';
import { count, piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  cos,
  facing,
  heart,
  hoop,
  lathe,
  pipe,
  p,
  round,
  sin,
  soft,
  star,
  v,
  prismX,
  prismZ,
  type P2,
} from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import { steam, dog } from '../../../kit/shelves/insideHome';
import { shiny, flat, show, cloth } from './_small';

/** Thrones, for a family: his, hers, the heir's, and the spare's, which has a booster seat. */
export const thrones = piece({
  id: 'in_r023_thrones',
  name: 'Four thrones',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { carpet: skin('tomato', 'Carpet') },
  build(o, m) {
    m.part(
      'stone',
      (t) => {
        soft(t, -2.05, 2.05, 0, 0.16, -1.75, 0, 0.025);
        soft(t, -1.9, 1.9, 0.16, 0.32, -1.35, 0, 0.025);
      },
      { gloss: 0.2 },
    );
    m.step(-2.05, 2.05, -1.75, 0, 0.16);
    m.step(-1.9, 1.9, -1.35, 0, 0.32);
    // The carpet comes down off it and across the hall.
    m.part(
      o.carpet,
      (t) => {
        const line: P2[] = [
          p(0, 0.33),
          p(-1.36, 0.33),
          p(-1.365, 0.17),
          p(-1.76, 0.17),
          p(-1.765, 0.012),
          p(-3.7, 0.012),
        ];
        for (let i = 0; i + 1 < line.length; i++) {
          const [a, b] = [line[i]!, line[i + 1]!];
          facing(
            t,
            [v(-0.5, a[1], a[0]), v(0.5, a[1], a[0]), v(0.5, b[1], b[0]), v(-0.5, b[1], b[0])],
            [0, 1, -0.6],
          );
        }
      },
      { gloss: 0, casts: false },
    );
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) {
          box(t, s * 0.44 - 0.025, s * 0.44 + 0.025, 0.012, 0.016, -3.7, -1.77, ['y-']);
          box(t, s * 0.44 - 0.025, s * 0.44 + 0.025, 0.33, 0.334, -1.35, 0, ['y-']);
        }
      },
      flat,
    );
    const one = (x: number, s: number, c: string, top: 'crown' | 'heart' | 'star' | 'duck') =>
      m.at({ at: [x, 0.32, -0.5], scale: s }, () => {
        m.part(
          'gold',
          (t) => {
            for (const e of [-1, 1]) {
              soft(t, e * 0.32 - 0.045, e * 0.32 + 0.045, 0, 1.55, 0.24, 0.33, 0.02);
              soft(t, e * 0.32 - 0.045, e * 0.32 + 0.045, 0, 0.7, -0.3, -0.21, 0.02);
              soft(t, e * 0.32 - 0.05, e * 0.32 + 0.05, 0.66, 0.74, -0.33, 0.28, 0.02);
              ball(t, e * 0.32, 1.61, 0.285, 0.065, 1, 9, 5);
              ball(t, e * 0.32, 0.7, -0.33, 0.055, 1, 8, 5);
            }
            soft(t, -0.32, 0.32, 0.3, 0.4, -0.3, 0.3, 0.02);
            prismZ(
              t,
              [
                p(-0.32, 1.4),
                p(0.32, 1.4),
                p(0.32, 1.52),
                p(0.16, 1.66),
                p(0, 1.72),
                p(-0.16, 1.66),
                p(-0.32, 1.52),
              ],
              0.25,
              0.32,
            );
            if (top === 'crown')
              board(
                t,
                [
                  p(-0.14, 1.74),
                  p(0.14, 1.74),
                  p(0.17, 1.94),
                  p(0.07, 1.84),
                  p(0, 1.97),
                  p(-0.07, 1.84),
                  p(-0.17, 1.94),
                ],
                0.25,
                0.07,
              );
            if (top === 'heart') board(t, heart(0.3, 0, 1.85), 0.25, 0.07);
            if (top === 'star') board(t, star(5, 0.17, 0.075, 0, 1.86), 0.25, 0.07);
          },
          shiny,
        );
        if (top === 'duck') m.at({ at: [0, 1.72, 0.27], scale: 2.6 }, () => good(m, 'ducks', 0));
        m.part(
          c,
          (t) => {
            soft(t, -0.27, 0.27, 0.5, 1.42, 0.17, 0.27, 0.05);
            soft(t, -0.28, 0.28, 0.38, 0.52, -0.3, 0.22, 0.05);
          },
          { gloss: 0.1 },
        );
        if (s < 0.75)
          m.part('butter', (t) => soft(t, -0.23, 0.23, 0.52, 0.68, -0.24, 0.16, 0.06), { gloss: 0 });
        m.place([0, s < 0.75 ? 0.68 : 0.52, -0.06], 'rest', 'sit');
      });
    one(0.52, 1.02, 'plum', 'crown');
    one(-0.42, 0.95, 'tomato', 'heart');
    one(-1.25, 0.72, 'teal', 'star');
    one(1.4, 0.58, 'lagoon', 'duck');
    m.solid(-1.55, 1.8, -0.82, -0.1, 1.9, 0.32);
  },
});

/** A suit of armour. There's nobody in it. There is definitely nobody in it. */
export const armour = piece({
  id: 'in_r023_armour',
  name: 'Suit of armour',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { plume: skin('tomato', 'Feather') },
  build(o, m) {
    m.part('stone', (t) => soft(t, -0.36, 0.36, 0, 0.14, -0.34, 0.34, 0.02), { gloss: 0.2 });
    m.part(
      'steel',
      (t) => {
        for (const s of [-1, 1]) {
          pipe(
            t,
            [v(s * 0.12, 0.8, 0.01), v(s * 0.135, 0.5, 0), v(s * 0.135, 0.2, 0.01)],
            [0.095, 0.075, 0.07],
            10,
          );
          ball(t, s * 0.135, 0.5, -0.03, 0.085, 0.9, 9, 5);
          soft(t, s * 0.135 - 0.07, s * 0.135 + 0.07, 0.14, 0.23, -0.2, 0.08, 0.035);
          ball(t, s * 0.27, 1.36, 0, 0.12, 0.85, 10, 5);
        }
        lathe(
          t,
          [
            p(0.0, 0.74),
            p(0.24, 0.72),
            p(0.2, 0.92),
            p(0.24, 1.15),
            p(0.25, 1.32),
            p(0.14, 1.45),
            p(0, 1.46),
          ],
          14,
        );
      },
      shiny,
    );
    m.part(
      'steel-',
      (t) => {
        for (const y of [0.78, 0.86]) lathe(t, [p(0.235, y), p(0.245, y + 0.03), p(0.21, y + 0.06)], 14);
        // The halberd, in its left hand.
        pipe(t, [v(0.4, 0.14, -0.14), v(0.4, 2.1, -0.14)], 0.018, 6);
      },
      shiny,
    );
    m.part(
      'steel',
      (t) => {
        prismZ(t, [p(0.41, 1.7), p(0.62, 1.62), p(0.66, 1.82), p(0.6, 2.0), p(0.41, 1.9)], -0.15, -0.13);
        lathe(t, [p(0.03, 2.08), p(0, 2.32)], 6, 0.4, -0.14);
        pipe(t, [v(0.28, 1.34, 0), v(0.38, 1.12, -0.02), v(0.4, 1.02, -0.14)], [0.075, 0.065, 0.055], 9);
        ball(t, 0.4, 1.02, -0.14, 0.065, 1, 8, 5);
      },
      shiny,
    );
    m.toy(
      {
        name: 'suit of armour',
        kind: 'once',
        secs: 3.4,
        sound: 'clunk',
        says: [
          'Hello! I mean: clank.',
          'There’s nobody in there.',
          'It waves at everyone. It’s very good for morale.',
          'Clang. Sorry. Itch.',
        ],
      },
      () => {
        m.move({ k: 'open', axis: [0, 0, 1], at: [-0.28, 1.36, 0], by: -2.35, time: 0.35 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.28, 1.36, 0], by: 0.3, every: 0.55 }, () =>
            m.part(
              'steel',
              (t) => {
                pipe(
                  t,
                  [v(-0.28, 1.34, 0), v(-0.33, 1.12, -0.01), v(-0.34, 0.86, -0.04)],
                  [0.075, 0.066, 0.055],
                  9,
                );
                ball(t, -0.34, 0.8, -0.05, 0.068, 1.1, 8, 5);
              },
              shiny,
            ),
          ),
        );
        m.move({ k: 'open', axis: [0, 1, 0], at: [0, 0, 0], by: -0.35, time: 0.3 }, () => {
          m.part(
            'steel',
            (t) => {
              lathe(
                t,
                [p(0.1, 1.43), p(0.15, 1.5), p(0.165, 1.62), p(0.15, 1.76), p(0.08, 1.85), p(0, 1.87)],
                14,
              );
            },
            shiny,
          );
          m.part('ink', (t) => box(t, -0.115, 0.115, 1.645, 1.675, -0.172, -0.1), flat);
          show(m, [0, 1.66, -0.17], () =>
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.05, 1.66, -0.17, 0.017, 1, 7, 4);
              },
              { glow: 0.8 },
            ),
          );
          m.part(
            'steel-',
            (t) => {
              prismZ(t, [p(-0.02, 1.5), p(0.02, 1.5), p(0.02, 1.64), p(-0.02, 1.64)], -0.19, -0.1);
              for (let i = 0; i < 3; i++)
                for (const s of [-1, 1])
                  box(t, s * 0.07 - 0.02, s * 0.07 + 0.02, 1.54 + i * 0.03, 1.55 + i * 0.03, -0.168, -0.13);
            },
            shiny,
          );
          m.part(
            o.plume,
            (t) =>
              pipe(
                t,
                bend([0, 1.85, 0], [0, 2.22, 0], [0, 2.02, 0.34], 7),
                [0.03, 0.05, 0.075, 0.085, 0.08, 0.06, 0.035, 0.01],
                8,
              ),
            { gloss: 0 },
          );
        });
      },
    );
  },
});

/** The family arms: a slipper, a teapot and a goldfish. They were asked to choose quickly. */
export const shields = piece({
  id: 'in_r023_shields',
  name: 'Family shields',
  shelf: 'walls',
  zero: 'wall',
  solid: 'none',
  params: {
    n: count('Which first', 0, 0, 2),
    of: count('How many', 3, 1, 3),
    apart: size('How far apart', 0.85, 0.6, 2, 0.05),
  },
  build(o, m) {
    const shape = (k: number): P2[] => [
      p(-0.3 * k, 0.34 * k),
      p(0.3 * k, 0.34 * k),
      p(0.31 * k, 0.05 * k),
      p(0.22 * k, -0.2 * k),
      p(0, -0.42 * k),
      p(-0.22 * k, -0.2 * k),
      p(-0.31 * k, 0.05 * k),
    ];
    const cs = [
      ['tomato', 'cream2'],
      ['lagoon', 'snow'],
      ['plum', 'sunflower'],
    ] as const;
    for (let j = 0; j < o.of; j++) {
      const i = (j + o.n) % 3;
      m.at({ at: [(j - (o.of - 1) / 2) * o.apart, 0, 0] }, () =>
        m.toy(
          {
            name: ['slipper shield', 'teapot shield', 'goldfish shield'][i]!,
            kind: 'once',
            secs: 1.6,
            sound: 'gong',
            says: [
              [
                '“Semper Tepidus.” Always warm.',
                'The Order of the Slipper. There were two. One’s under the sofa.',
              ],
              ['“In Hot Water, Brave.”', 'Knights of the Round Table, four sugars.'],
              ['“Forget Nothing.” It’s a joke. He forgot.', 'Sir Bubbles. Six battles, one bowl.'],
            ][i]!,
          },
          () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.3, 0], by: 0.12, every: 0.35 }, () => {
              m.part('gold', (t) => board(t, shape(1.1), -0.05, 0.05, 0.015), shiny);
              m.part(cs[i]![0], (t) => board(t, shape(1), -0.07, 0.03, 0.01), { gloss: 0.7 });
              m.part(
                cs[i]![1],
                (t) => board(t, [p(-0.3, 0.12), p(-0.3, -0.03), p(0.3, 0.03), p(0.3, 0.18)], -0.076, 0.008),
                flat,
              );
              if (i === 0) {
                m.part('denim', (t) => {
                  board(
                    t,
                    [
                      p(-0.19, -0.05),
                      p(0.17, -0.05),
                      p(0.19, 0.0),
                      p(0.1, 0.07),
                      p(0.0, 0.17),
                      p(-0.1, 0.17),
                      p(-0.19, 0.08),
                    ],
                    -0.1,
                    0.025,
                    0.008,
                  );
                });
                m.part('snow', (t) => {
                  board(
                    t,
                    [
                      p(-0.2, 0.08),
                      p(-0.1, 0.17),
                      p(0.0, 0.17),
                      p(0.0, 0.21),
                      p(-0.12, 0.215),
                      p(-0.22, 0.12),
                    ],
                    -0.108,
                    0.03,
                    0.01,
                  );
                  ball(t, 0.09, 0.1, -0.11, 0.04, 1, 8, 5);
                });
              } else if (i === 1) {
                m.part(
                  'tomato',
                  (t) => {
                    board(t, round(14, 0.13, 0, 0.04, 0.88), -0.1, 0.025, 0.008);
                    pipe(
                      t,
                      [v(0.1, 0.03, -0.09), v(0.17, 0.07, -0.09), v(0.2, 0.15, -0.09)],
                      [0.035, 0.026, 0.02],
                      6,
                    );
                    pipe(
                      t,
                      bend([-0.1, 0.09, -0.09], [-0.25, 0.08, -0.09], [-0.1, -0.03, -0.09], 6),
                      0.016,
                      5,
                    );
                    ball(t, 0, 0.175, -0.09, 0.025, 1, 7, 4);
                  },
                  shiny,
                );
              } else {
                m.part(
                  'marigold',
                  (t) => {
                    board(t, round(14, 0.13, -0.03, 0.06, 0.66), -0.1, 0.025, 0.008);
                    board(t, [p(0.07, 0.06), p(0.21, 0.16), p(0.17, 0.06), p(0.21, -0.04)], -0.096, 0.02);
                  },
                  shiny,
                );
                m.part('ink', (t) => board(t, round(7, 0.016, -0.1, 0.085), -0.108, 0.008), flat);
                m.part(
                  'gold',
                  (t) =>
                    board(
                      t,
                      [
                        p(-0.13, 0.15),
                        p(-0.01, 0.17),
                        p(-0.02, 0.26),
                        p(-0.06, 0.21),
                        p(-0.09, 0.26),
                        p(-0.11, 0.2),
                        p(-0.16, 0.23),
                      ],
                      -0.104,
                      0.015,
                    ),
                  shiny,
                );
              }
            }),
        ),
      );
    }
  },
});

/** The dog's castle. It has a moat, for he once had visitors. */
export const moat = piece({
  id: 'in_r023_moat',
  name: 'Dog with a moat',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.solidRound(0, 0, 0.82, 0.3);
    m.part(
      'stone',
      (t) => {
        lathe(t, [p(0.84, 0), p(0.84, 0.13), p(0.74, 0.13), p(0.74, 0.03)], 24);
        lathe(t, [p(0.46, 0.03), p(0.46, 0.13), p(0, 0.13)], 20);
        for (let i = 0; i < 12; i++) {
          const a = i * 0.5236 + 0.26;
          if (i === 8) continue;
          ball(t, cos(a) * 0.79, 0.17, sin(a) * 0.79, 0.075, 0.8, 5, 3);
        }
      },
      { gloss: 0.2 },
    );
    m.part(
      'lagoon',
      (t) => {
        const at = (r: number, i: number) =>
          v(cos((i / 24) * 6.28319) * r, 0.085, sin((i / 24) * 6.28319) * r);
        for (let i = 0; i < 24; i++)
          facing(t, [at(0.45, i), at(0.45, i + 1), at(0.75, i + 1), at(0.75, i)], [0, 1, 0]);
      },
      { gloss: 1, casts: false },
    );
    m.toy(
      {
        name: 'small drawbridge',
        kind: 'once',
        secs: 3.6,
        sound: 'creak',
        says: [
          'Who goes there? Is it a biscuit?',
          'Lower the drawbridge! He’s seen the postman.',
          'Friend or sausage?',
        ],
      },
      () => {
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.14, -0.44], by: -1.45, time: 0.6 }, () => {
          m.part('walnut', (t) => soft(t, -0.16, 0.16, 0.14, 0.56, -0.47, -0.435, 0.008), { gloss: 0.3 });
          m.part('iron', (t) => {
            for (const y of [0.24, 0.45]) box(t, -0.165, 0.165, y - 0.015, y + 0.015, -0.476, -0.43);
          });
        });
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.12 }, () =>
          m.at({ at: [0.6, 0.07, 0], deg: 0, scale: 1.4 }, () => good(m, 'ducks', 0)),
        );
      },
    );
    m.part(
      'plum',
      (t) => {
        lathe(t, [p(0.4, 0.13), p(0.42, 0.18), p(0.38, 0.24), p(0.3, 0.2), p(0, 0.2)], 18);
      },
      { gloss: 0 },
    );
    m.at({ at: [0, 0.2, 0.04], deg: -12, scale: 1.15 }, () =>
      dog.build({ skin: 'crema', spots: false, pose: 'sitting', basket: false }, m),
    );
    m.at({ at: [0, 0.93, 0.03], deg: -12, scale: 0.42 }, () =>
      m.part(
        'gold',
        (t) => {
          lathe(t, [p(0.15, 0), p(0.16, 0.1), p(0.14, 0.1), p(0.13, 0.0)], 12);
          for (let i = 0; i < 5; i++)
            ball(t, cos(i * 1.257) * 0.15, 0.17, sin(i * 1.257) * 0.15, 0.045, 1.5, 7, 4);
        },
        shiny,
      ),
    );
  },
});

/** The winch for the drawbridge. It is by the sofa, so that one needn't get up. */
export const winch = piece({
  id: 'in_r023_winch',
  name: 'Winch by the sofa',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.solid(-0.42, 0.42, -0.24, 0.24, 1.1);
    m.part(
      'walnut',
      (t) => {
        for (const s of [-1, 1]) {
          prismX(
            t,
            [p(-0.24, 0), p(-0.15, 0), p(0.02, 0.8), p(0.15, 0), p(0.24, 0), p(0.07, 0.92), p(-0.07, 0.92)],
            s * 0.36 - 0.035,
            s * 0.36 + 0.035,
          );
        }
        soft(t, -0.36, 0.36, 0.08, 0.16, -0.05, 0.05, 0.01);
      },
      { gloss: 0.3 },
    );
    m.toy(
      {
        name: 'winch',
        kind: 'once',
        secs: 3.4,
        sound: 'whirr',
        says: [
          'Clank clank clank. Bridge up. No salesmen.',
          'Bridge down. Pizza’s here.',
          'Remote control, 1380.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [1, 0, 0], at: [0, 0.78, 0], rate: 0.6 }, () => {
          m.part('larch', (t) => pipe(t, [v(-0.33, 0.78, 0), v(0.33, 0.78, 0)], 0.13, 14), { gloss: 0.3 });
          m.part(
            'iron',
            (t) => {
              for (const s of [-1, 1]) {
                const x = s * 0.45;
                pipe(t, [v(s * 0.33, 0.78, 0), v(x, 0.78, 0)], 0.03, 7);
                for (let i = 0; i < 4; i++)
                  pipe(
                    t,
                    [v(x, 0.78, 0), v(x, 0.78 + cos(i * 1.571) * 0.33, sin(i * 1.571) * 0.33)],
                    0.018,
                    5,
                  );
              }
            },
            shiny,
          );
          m.part(
            'steel-',
            (t) => {
              for (let i = 0; i < 26; i++) {
                const a = i * 1.05;
                ball(t, -0.2 + i * 0.016, 0.78 + cos(a) * 0.15, sin(a) * 0.15, 0.03, 0.8, 6, 3);
              }
            },
            shiny,
          );
        });
      },
    );
    m.part(
      'steel-',
      (t) => {
        for (let i = 0; i < 12; i++)
          ball(t, 0.0 + (i % 2) * 0.012, 0.62 - i * 0.045, 0.14 + i * 0.004, 0.027, 1.1, 6, 3);
        hoop(t, 0, 0.03, 0.2, 0.09, 0.025, 12, 5);
      },
      shiny,
    );
  },
});

/** The central heating. He came with the castle, and sleeps on the job. */
export const dragon = piece({
  id: 'in_r023_dragon',
  name: 'Dragon, asleep, being the boiler',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('verdigris', 'Scales'), belly: skin('butter', 'Belly') },
  build(o, m) {
    m.solidRound(0, 0, 0.85, 0.8);
    m.toy(
      {
        name: 'dragon',
        on: true,
        sound: 'roar',
        says: [
          'He does the heating. And the toast. And one unlucky curtain.',
          'Zzz. Hhhot.',
          'Set him to 21 and tickle.',
          'Don’t wake him: he’ll want his own room.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.03, 0], every: 3.4 }, () => {
          m.part(
            o.skin,
            (t) => {
              ball(t, 0.1, 0.38, 0.12, 0.46, 0.84, 16, 8);
              // Round himself: his neck one way, his tail the other.
              pipe(
                t,
                [v(0.36, 0.46, 0.02), v(0.72, 0.4, -0.22), v(0.6, 0.26, -0.6), v(0.2, 0.2, -0.72)],
                [0.24, 0.19, 0.16, 0.14],
                11,
              );
              pipe(
                t,
                [
                  v(-0.2, 0.26, 0.3),
                  v(-0.62, 0.18, 0.24),
                  v(-0.86, 0.12, -0.2),
                  v(-0.66, 0.09, -0.62),
                  v(-0.34, 0.07, -0.78),
                ],
                [0.24, 0.17, 0.12, 0.07, 0.025],
                9,
              );
              pipe(
                t,
                [v(0.22, 0.24, -0.72), v(0.02, 0.23, -0.74), v(-0.2, 0.17, -0.74)],
                [0.155, 0.17, 0.1],
                11,
              );
              for (const [x, z] of [
                [-0.12, -0.3],
                [0.38, -0.28],
              ] as const)
                soft(t, x - 0.1, x + 0.1, 0, 0.13, z - 0.14, z + 0.1, 0.05);
            },
            { gloss: 0.5 },
          );
          m.part(
            o.belly,
            (t) => {
              for (let i = 0; i < 9; i++) {
                const k = i / 8;
                const [x, y, z] = [0.46 + 0.26 * sin(k * 2.2) - k * 0.34, 0.68 - k * 0.3, 0.02 - k * 0.62];
                lathe(t, [p(0.06, y), p(0, y + 0.16 - k * 0.05)], 5, x, z);
              }
              for (let i = 0; i < 5; i++)
                lathe(
                  t,
                  [p(0.06 - i * 0.007, 0.36 - i * 0.055), p(0, 0.5 - i * 0.06)],
                  5,
                  -0.42 - i * 0.1,
                  0.27 - i * i * 0.035,
                );
              for (const s of [-1, 1])
                pipe(t, [v(0.12, 0.36, -0.7 + s * 0.09), v(0.26, 0.5, -0.7 + s * 0.13)], [0.035, 0.008], 6);
            },
            { gloss: 0.5 },
          );
          // A wing for a blanket.
          m.part(
            'coral',
            (t) =>
              cloth(t, [
                [v(-0.34, 0.5, -0.12), v(-0.12, 0.72, -0.22), v(0.16, 0.78, -0.16), v(0.4, 0.66, -0.02)],
                [v(-0.44, 0.44, 0.14), v(-0.16, 0.78, 0.1), v(0.12, 0.84, 0.12), v(0.4, 0.72, 0.18)],
                [v(-0.36, 0.36, 0.48), v(-0.1, 0.62, 0.46), v(0.14, 0.66, 0.46), v(0.36, 0.56, 0.42)],
              ]),
            { gloss: 0.3 },
          );
          m.part(
            o.skin,
            (t) => {
              for (const [a, b] of [
                [v(-0.44, 0.45, 0.14), v(0.42, 0.74, 0.18)],
                [v(-0.34, 0.51, -0.12), v(0.42, 0.68, -0.02)],
              ] as const)
                pipe(t, [a, v((a[0] + b[0]) / 2 - 0.04, 0.83, (a[2] + b[2]) / 2), b], 0.026, 6);
            },
            { gloss: 0.5 },
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  bend(
                    [0.04, 0.29, -0.74 + s * 0.145],
                    [0.0, 0.25, -0.74 + s * 0.17],
                    [-0.05, 0.28, -0.74 + s * 0.13],
                    4,
                  ),
                  0.011,
                  4,
                );
              for (const s of [-1, 1]) ball(t, -0.265, 0.21, -0.74 + s * 0.045, 0.018, 1, 6, 3);
            },
            shiny,
          );
        });
        m.move({ k: 'flicker', at: [-0.28, 0.2, -0.76], by: 0.5, rate: 0.55 }, () =>
          m.part(
            'flame',
            (t) =>
              pipe(
                t,
                [v(-0.28, 0.2, -0.76), v(-0.4, 0.22, -0.77), v(-0.56, 0.27, -0.78)],
                [0.03, 0.06, 0.004],
                7,
              ),
            { glow: 1, casts: false },
          ),
        );
        steam(m, -0.42, 0.28, -0.76, 3, 'snow', 1.5);
        m.lamp([-0.5, 0.45, -0.9], 'flame', 1.1, 4);
      },
    );
  },
});

/** A cartwheel of candles. */
export const chandelier = piece({
  id: 'in_r023_chandelier',
  name: 'Cartwheel of candles',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { r: size('How wide', 0.75, 0.4, 1.5, 0.05), drop: size('How far down', 0.75, 0.3, 2, 0.05) },
  build(o, m) {
    const y = -o.drop;
    m.part(
      'walnut',
      (t) => {
        hoop(t, 0, y, 0, o.r, 0.045, 22, 6);
        for (let i = 0; i < 3; i++)
          pipe(
            t,
            [
              v(cos(i * 1.047) * o.r, y, sin(i * 1.047) * o.r),
              v(-cos(i * 1.047) * o.r, y, -sin(i * 1.047) * o.r),
            ],
            0.024,
            5,
          );
      },
      { gloss: 0.3 },
    );
    m.part('iron', (t) => {
      for (let i = 0; i < 3; i++)
        pipe(t, [v(0, y + 0.55, 0), v(cos(i * 2.094) * o.r, y, sin(i * 2.094) * o.r)], 0.01, 4);
      pipe(t, [v(0, 0, 0), v(0, y + 0.55, 0)], 0.014, 4);
    });
    m.part('cream2', (t) => {
      for (let i = 0; i < 6; i++)
        pipe(
          t,
          [
            v(cos(i * 1.047 + 0.5) * o.r, y + 0.03, sin(i * 1.047 + 0.5) * o.r),
            v(cos(i * 1.047 + 0.5) * o.r, y + 0.19, sin(i * 1.047 + 0.5) * o.r),
          ],
          0.032,
          7,
        );
    });
    m.toy(
      {
        name: 'candles',
        dusk: true,
        sound: 'match',
        says: ['One for each night of the week, and Sunday in the dark.', 'Drip. That was your soup.'],
      },
      () => {
        for (let i = 0; i < 6; i++) {
          const [x, z, Y] = [cos(i * 1.047 + 0.5) * o.r, sin(i * 1.047 + 0.5) * o.r, y + 0.19];
          m.move({ k: 'flicker', at: [x, Y, z], by: 0.2, rate: 1 + i * 0.1 }, () =>
            m.part('flame', (t) => lathe(t, [p(0, Y), p(0.026, Y + 0.035), p(0, Y + 0.12)], 6, x, z), {
              glow: 1,
              casts: false,
            }),
          );
        }
        m.lamp([0, y - 0.1, 0], 'bulb', 1.4, 6.5);
      },
    );
  },
});

/** Torches, for storming one's own kitchen. */
export const torch = piece({
  id: 'in_r023_torch',
  name: 'Torch on the wall',
  shelf: 'lights',
  zero: 'wall',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.part(
      'iron',
      (t) => {
        soft(t, -0.06, 0.06, -0.2, 0.12, -0.03, 0, 0.01);
        pipe(t, [v(0, -0.1, -0.02), v(0, -0.12, -0.16)], 0.018, 5);
        hoop(t, 0, 0.03, -0.17, 0.06, 0.014, 10, 4);
      },
      shiny,
    );
    m.part('walnut', (t) => pipe(t, [v(0, -0.32, -0.12), v(0, 0.16, -0.2)], [0.03, 0.052], 8), {
      gloss: 0.3,
    });
    m.toy(
      {
        name: 'torch',
        dusk: true,
        sound: 'match',
        says: [
          'For storming castles. Mostly it’s for finding slippers.',
          'Do not pull. It opens the airing cupboard.',
        ],
      },
      () => {
        for (const [x, s, r, c] of [
          [0, 1.2, 1, 'flame'],
          [0.03, 0.75, 1.5, 'lemon'],
        ] as const)
          m.move({ k: 'flicker', at: [x, 0.15, -0.21], by: 0.2, rate: r }, () =>
            m.part(
              c,
              (t) =>
                lathe(
                  t,
                  [p(0, 0.14), p(0.07 * s, 0.23), p(0.04 * s, 0.14 + 0.2 * s), p(0, 0.14 + 0.32 * s)],
                  9,
                  x,
                  -0.21 - (c === 'lemon' ? 0.04 : 0),
                ),
              { glow: 1, casts: false },
            ),
          );
        m.lamp([0, 0.45, -0.35], 'flame', 1.3, 4.6);
      },
    );
  },
});

/** The pocket castle: all the trimmings, and it's bin day. */
const room: RoomRecipe = {
  v: 1,
  id: 'R023',
  name: 'Pocket castle',
  w: 9.4,
  d: 6.6,
  h: 3.4,
  dim: 0.35,
  floor: 'stone',
  paper: 'brick',
  paint: { floor: 'mauve', floor2: 'lilac', wood: 'walnut', wall: 'stone', trim: 'cream2' },
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 2, h: 2.8, top: 'round', c: 'walnut' },
    { kind: 'window', wall: 'front', along: 3, w: 1, h: 1.6, up: 1, top: 'round' },
    { kind: 'window', wall: 'front', along: -3, w: 1, h: 1.6, up: 1, top: 'round' },
    { kind: 'window', wall: 'left', along: -1.5, w: 1.1, h: 1.5, up: 1.1, top: 'arch' },
    { kind: 'window', wall: 'left', along: 1.6, w: 1.1, h: 1.5, up: 1.1, top: 'arch' },
    { kind: 'window', wall: 'back', along: 3.4, w: 1.1, h: 1.5, up: 1.1, top: 'arch' },
  ],
  pieces: [
    { p: 'in_r023_thrones', wall: ['back', 0], o: { carpet: 'tomato' } },
    { p: 'in_r023_shields', wall: ['back', -0.05, 2.75], o: { of: 3, apart: 0.95 } },
    { p: 'in_r023_chandelier', at: [-2.95, 0, -1.2], o: { r: 0.6, drop: 0.45 } },
    { p: 'in_r023_torch', wall: ['back', -1.95, 2.35] },
    { p: 'in_r023_torch', wall: ['back', 1.85, 2.35] },
    { p: 'in_r023_armour', at: [2.55, 0, 2.6], deg: 12, o: { plume: 'tomato' } },
    { p: 'in_r023_dragon', at: [3.65, 0, 1.75], deg: 30 },
    { p: 'in_counter', wall: ['left', -1.5], o: { w: 2, skin: 'one', has: 'both' } },
    { nook: 'table', at: [2.05, 0, -1.55] },
    {
      p: 'in_sofa',
      at: [-1.95, 0, 0.55],
      deg: -12,
      o: { w: 1.7, skin: 'two', pillow: 'three', throw: true },
    },
    { p: 'in_r023_winch', at: [-0.95, 0, -0.25], deg: 10 },
    { p: 'in_r023_moat', at: [-1.7, 0, -1.9], deg: 15 },
    {
      p: 'in_bed',
      wall: ['back', 3.55],
      o: { w: 1.7, l: 1.9, quilt: 'plum', pattern: 'patch', head: 'round', skin: 'wood' },
    },
    { nook: 'bed', wall: ['right', 2.1] },
    { nook: 'fond', at: [-3.75, 0, -0.35], deg: -90 },
  ],
};
export default room;
