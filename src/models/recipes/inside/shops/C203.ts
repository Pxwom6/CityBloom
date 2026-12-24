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
  round,
  sin,
  soft,
  star,
  v,
} from '../../../../inside/shapes';
import { around, during, flat, horse, offside, satin, shiny, smile, TAU } from './_towers';

/** The radio station: when the red lamp is on, nobody moves. Tap it and see. */

/** A penguin with a script, for the door noises. */
function penguin(m: RoomMaker): void {
  m.part(
    'slate',
    (t) => {
      lathe(t, [p(0, 0.04), p(0.2, 0.04), p(0.27, 0.22), p(0.24, 0.5), p(0.17, 0.72), p(0, 0.76)], 13);
      ball(t, 0, 0.86, 0, 0.18, 0.95, 12, 7);
    },
    { gloss: 0.5 },
  );
  m.part('snow', (t) => {
    ball(t, 0, 0.34, -0.08, 0.205, 1.25, 11, 7);
    for (const s of [-1, 1]) ball(t, s * 0.062, 0.87, -0.115, 0.075, 1.1, 8, 5);
  });
  m.part(
    'marigold',
    (t) => {
      pipe(t, [v(0, 0.82, -0.15), v(0, 0.8, -0.3)], [0.05, 0.012], 7);
      for (const s of [-1, 1]) ball(t, s * 0.11, 0.03, -0.1, 0.09, 0.4, 8, 4);
    },
    satin,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.062, 0.89, -0.182, 0.02, 1.2, 6, 4);
    },
    shiny,
  );
}
/** Headphones for a head `r` round, its middle at `y`. */
const cans = (m: RoomMaker, y: number, r: number, c = 'tomato'): void => {
  m.part('ink', (t) => pipe(t, bend([-r, y, 0], [0, y + r * 2.1, 0], [r, y, 0], 7), r * 0.13, 6), shiny);
  m.part(
    c,
    (t) => {
      for (const s of [-1, 1]) pipe(t, [v(s * r * 0.92, y, 0), v(s * r * 1.22, y, 0)], r * 0.42, 10);
    },
    shiny,
  );
};

/**
 * The effects department, and the lamp over it. While they rehearse, the horse claps his shells, the door goes, and the
 * thunder is shaken; the lamp comes on, and everybody stops in the middle of it.
 */
export const effects = piece({
  id: 'in_c203_effects',
  name: 'Effects department',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 4.6, 4, 6, 0.1), up: size('The lamp', 2.75, 2, 3.4, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'the red lamp',
        on: true,
        sound: 'buzz',
        says: [
          'ON AIR. Nobody breathe.',
          'And… off. You may all put your feet down.',
          'Shh. We’re live. Even the horse.',
          'Back to rehearsal. Mind the door.',
        ],
      },
      () => {
        // The lamp always burns; it is its cover that comes and goes.
        m.at({ at: [0, o.up, 0] }, () => {
          m.part(
            'gunmetal',
            (t) => {
              soft(t, -0.95, 0.95, -0.42, 0.02, -0.5, 0, 0.06);
            },
            satin,
          );
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1])
                for (let i = 0; i < 3; i++)
                  pipe(
                    t,
                    Array.from({ length: 6 }, (_, k) => {
                      const a = (k / 5 - 0.5) * 1.5;
                      return v(
                        s * (0.42 + cos(a) * (0.1 + i * 0.13)),
                        -0.2 + sin(a) * (0.1 + i * 0.13),
                        -0.505,
                      );
                    }),
                    0.02,
                    4,
                  );
            },
            { glow: 0, casts: false },
          );
          m.part(
            'red',
            (t) => {
              drum(t, 0, -0.25, 0.02, 0.08, 0.34, 16, 0.01);
              lathe(t, [p(0.29, 0.08), p(0.3, 0.3), p(0.2, 0.47), p(0, 0.54)], 16, 0, -0.25);
            },
            { gloss: 1 },
          );
          m.part(
            'gunmetal',
            (t) => {
              for (let i = 0; i < 4; i++) {
                const a = (i / 4) * 3.1416;
                pipe(
                  t,
                  bend(
                    [cos(a) * 0.35, 0.06, -0.25 + sin(a) * 0.35],
                    [0, 1.15, -0.25],
                    [-cos(a) * 0.35, 0.06, -0.25 - sin(a) * 0.35],
                    8,
                  ),
                  0.016,
                  4,
                );
              }
            },
            satin,
          );
        });
        offside(m, () => {
          // The horse, who does the horse.
          m.at({ at: [1.55, 0, -0.75], deg: -12 }, () => {
            m.toy(
              {
                name: 'the horse',
                kind: 'once',
                secs: 2,
                sound: 'type',
                says: [
                  'I do the horses. Yes. I know.',
                  'Coconuts. My own ones are too quiet.',
                  'Clip. Clop. And rest.',
                ],
              },
              () => horse(m, 'sienna', 'cocoa', 'teal', () => cans(m, 1.56, 0.17)),
            );
            for (const s of [-1, 1])
              m.move({ k: 'swing', axis: [0, 1, 0], at: [s * 0.22, 1.0, 0], by: s * 0.3, every: 0.5 }, () => {
                m.part(
                  'teal',
                  (t) =>
                    pipe(
                      t,
                      bend([s * 0.2, 1.02, 0], [s * 0.46, 0.92, -0.12], [s * 0.2, 0.96, -0.44], 4),
                      0.075,
                      7,
                    ),
                  { gloss: 0.1 },
                );
                m.part(
                  'walnut',
                  (t) =>
                    m.at({}, () => {
                      pipe(
                        t,
                        [v(s * 0.2, 0.96, -0.46), v(s * 0.12, 0.96, -0.5), v(s * 0.05, 0.96, -0.5)],
                        [0.05, 0.11, 0.135],
                        9,
                      );
                    }),
                  { gloss: 0.2 },
                );
                m.part(
                  'snow',
                  (t) => pipe(t, [v(s * 0.052, 0.96, -0.5), v(s * 0.045, 0.96, -0.5)], 0.105, 9),
                  satin,
                );
              });
          });
          // A door, for door noises, and the penguin who is always just coming in.
          m.at({ at: [0.05, 0, -0.95] }, () => {
            m.part(
              'oak',
              (t) => {
                for (const s of [-1, 1]) {
                  soft(t, s * 0.5 - 0.06, s * 0.5 + 0.06, 0, 2.0, -0.08, 0.08, 0.02);
                  soft(t, s * 0.5 - 0.1, s * 0.5 + 0.1, 0, 0.07, -0.4, 0.4, 0.02);
                }
                soft(t, -0.56, 0.56, 1.95, 2.07, -0.08, 0.08, 0.02);
              },
              { gloss: 0.4 },
            );
            m.toy(
              {
                name: 'the door',
                kind: 'once',
                secs: 2,
                sound: 'creak',
                says: [
                  'Creeeeak. Best door in radio.',
                  'It doesn’t go anywhere. It’s terribly good, though.',
                  'He’s been coming in for six years.',
                ],
              },
              () => {
                m.at({ at: [0.02, 0, 0.32] }, () =>
                  m.move(
                    { k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.09, every: 0.9 },
                    () => m.at({ scale: 1.15 }, () => penguin(m)),
                    false,
                  ),
                );
              },
            );
            m.move(
              { k: 'swing', axis: [0, 1, 0], at: [0.44, 0, 0], by: 0.62, every: 2.2, phase: 0.06 },
              () => {
                m.part(
                  'tomato',
                  (t) => {
                    soft(t, -0.43, 0.43, 0.03, 1.94, -0.035, 0.035, 0.015);
                  },
                  satin,
                );
                m.part(
                  'coral',
                  (t) => {
                    for (const [a, b] of [
                      [0.14, 0.86],
                      [1.02, 1.8],
                    ] as const)
                      soft(t, -0.31, 0.31, a, b, -0.05, -0.02, 0.02);
                  },
                  satin,
                );
                m.part('gold', (t) => ball(t, -0.33, 0.95, -0.08, 0.05, 1, 8, 5), shiny);
              },
            );
          });
          // A sheet of thunder.
          m.at({ at: [-1.45, 0, -0.75], deg: 10 }, () => {
            m.part(
              'gunmetal',
              (t) => {
                for (const s of [-1, 1]) {
                  pipe(t, [v(s * 0.72, 0.03, 0), v(s * 0.72, 2.0, 0)], 0.035, 6);
                  pipe(t, [v(s * 0.72, 0.03, -0.3), v(s * 0.72, 0.03, 0.3)], 0.035, 6);
                }
                pipe(t, [v(-0.72, 2.0, 0), v(0.72, 2.0, 0)], 0.035, 6);
              },
              satin,
            );
            m.toy(
              {
                name: 'the thunder',
                kind: 'once',
                secs: 1.6,
                sound: 'roar',
                says: ['BOOM. Rumble. Sorry. It’s only a tray.', 'That’s Tuesday’s storm. We keep it here.'],
              },
              () => {
                m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.95, 0], by: 0.13, every: 0.21 }, () =>
                  m.part(
                    'steel',
                    (t) => {
                      const n = 9;
                      const at = (i: number, x: number) =>
                        v(x, 1.85 - (i / n) * 1.45, sin((i / n) * 9) * 0.05);
                      for (let i = 0; i < n; i++)
                        facing(t, [at(i, -0.6), at(i, 0.6), at(i + 1, 0.6), at(i + 1, -0.6)], [0, 0, -1]);
                    },
                    { gloss: 1 },
                  ),
                );
                during(m, 0.05, 0.22, () =>
                  m.part(
                    'neonyellow',
                    (t) =>
                      board(
                        t,
                        [
                          p(0.1, 1.9),
                          p(-0.3, 1.1),
                          p(-0.02, 1.1),
                          p(-0.2, 0.45),
                          p(0.34, 1.32),
                          p(0.06, 1.32),
                          p(0.36, 1.9),
                        ],
                        -0.24,
                        0.05,
                      ),
                    { glow: 1, casts: false },
                  ),
                );
                during(m, 0.45, 0.62, () =>
                  m.part(
                    'neonyellow',
                    (t) =>
                      board(
                        t,
                        [
                          p(0.5, 1.8),
                          p(0.2, 1.05),
                          p(0.42, 1.05),
                          p(0.3, 0.6),
                          p(0.7, 1.2),
                          p(0.5, 1.2),
                          p(0.72, 1.8),
                        ],
                        -0.24,
                        0.05,
                      ),
                    { glow: 1, casts: false },
                  ),
                );
              },
            );
          });
          // The cover: down inside its box while they are on the air, up over the bulb when they aren't.
          m.move({ k: 'open', way: [0, 0.62, 0] }, () =>
            m.at({ at: [0, o.up - 0.62, 0] }, () =>
              m.part(
                'wine',
                (t) => {
                  lathe(t, [p(0.335, 0.03), p(0.335, 0.3), p(0.24, 0.5), p(0, 0.57)], 14, 0, -0.25);
                },
                { gloss: 0.7 },
              ),
            ),
          );
        });
      },
    );
    m.solidRound(1.55, -0.75, 0.34, 1.7);
    m.solid(-0.62, 0.62, -1.05, -0.4, 2);
    m.solid(-2.2, -0.7, -1.0, -0.5, 2);
  },
});

/** The microphone, which is bigger than anybody who speaks into it. */
export const mic = piece({
  id: 'in_c203_mic',
  name: 'The microphone',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 2.5, 1.4, 3.2, 0.05), skin: skin('tomato') },
  build(o, m) {
    const y = o.h - 0.5;
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0, 0.16, 0.62, 24, 0.05, 0.54);
      },
      shiny,
    );
    m.part(
      'chrome',
      (t) => {
        pipe(t, [v(0, 0.14, 0), v(0, y - 0.55, 0)], 0.07, 9);
        hoop(t, 0, 0.165, 0, 0.5, 0.025, 24, 5);
      },
      shiny,
    );
    m.toy(
      {
        name: 'the microphone',
        kind: 'once',
        secs: 3,
        sound: 'horn',
        says: [
          'TESTING. Testing. testing.',
          'You’re very close to it, dear. Step back. Further. Into the car park.',
          'Good evening. It’s four in the afternoon, but good evening.',
          'One, two. One, two. It doesn’t know any more.',
        ],
      },
      () => {
        m.at({ at: [0, y, 0], lean: -8 }, () => {
          m.part(
            'chrome',
            (t) => {
              // A cage of bands round a capsule, as they had in the days of hats.
              lathe(t, [p(0, -0.62), p(0.2, -0.6), p(0.36, -0.45), p(0.4, -0.32), p(0.4, -0.24)], 18);
              for (let i = 0; i < 8; i++) {
                const a = (i / 8) * TAU;
                pipe(
                  t,
                  [
                    v(cos(a) * 0.4, -0.28, sin(a) * 0.4),
                    v(cos(a) * 0.43, 0, sin(a) * 0.43),
                    v(cos(a) * 0.38, 0.28, sin(a) * 0.38),
                    v(cos(a) * 0.2, 0.46, sin(a) * 0.2),
                    v(0, 0.52, 0),
                  ],
                  0.036,
                  5,
                );
              }
              for (const [q, r] of [
                [-0.26, 0.41],
                [0.02, 0.43],
                [0.27, 0.385],
              ] as const)
                hoop(t, 0, q, 0, r, 0.032, 20, 5);
            },
            shiny,
          );
          m.part(
            'slate',
            (t) => {
              ball(t, 0, 0.02, 0, 0.36, 1.15, 14, 8);
            },
            { gloss: 0.3 },
          );
          m.part(
            o.skin,
            (t) => {
              soft(t, -0.24, 0.24, -0.1, 0.1, -0.49, -0.4, 0.04);
            },
            shiny,
          );
          m.part('snow', (t) => board(t, star(5, 0.075, 0.034), -0.505, 0.02), flat);
        });
        // What is said into it goes out in rings.
        for (let i = 0; i < 9; i++)
          for (const t0 of [0.1, 0.9, 1.7])
            during(m, t0 + i * 0.075, t0 + i * 0.075 + 0.16, () =>
              m.at({ at: [0, y, -0.1], lean: -90 }, () =>
                m.part(
                  i % 2 ? 'neonyellow' : 'neonpink',
                  (t) => hoop(t, 0, 0, 0, 0.5 + i * 0.17, 0.02 + i * 0.002, 22, 3),
                  { glow: 1, casts: false },
                ),
              ),
            );
      },
    );
    m.solidRound(0, 0, 0.6, 1.8);
    m.place([0, 0, -1.0], 'work', 'work', 180);
  },
});

/** The weatherman has a window. He doesn't use it. He is a frog; it runs in the family. */
export const weather = piece({
  id: 'in_c203_weather',
  name: 'Weatherman',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('meadow') },
  build(o, m) {
    // His desk, and the wheel the forecast comes from.
    m.part(
      'navy',
      (t) => {
        soft(t, -0.8, 0.8, 0.64, 0.74, -0.34, 0.34, 0.04);
        soft(t, -0.74, 0.74, 0, 0.66, -0.28, 0.2, 0.03);
      },
      satin,
    );
    m.part(
      'sunflower',
      (t) => {
        board(t, round(14, 0.17, 0, 0.36), -0.3, 0.03);
        around(8, (c, s) =>
          pipe(t, [v(c * 0.21, 0.36 + s * 0.21, -0.3), v(c * 0.28, 0.36 + s * 0.28, -0.3)], 0.022, 4),
        );
      },
      flat,
    );
    m.toy(
      {
        name: 'the forecast',
        kind: 'once',
        secs: 3.4,
        sound: 'pinball',
        says: [
          'It says: snow. In August. Take a coat, and shorts.',
          'There’ll be weather. Later on, more.',
          'Look out of the window? Where’s the skill in that?',
          'Sunny. Or a hat. It landed on the line.',
        ],
      },
      () => {
        m.at({ at: [0.55, 1.42, 0.12] }, () => {
          m.part('chrome', (t) => pipe(t, [v(0, -0.7, 0.03), v(0, 0, 0.03)], 0.035, 6), shiny);
          m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: 1.3 }, () => {
            ['pool', 'sunflower', 'slate', 'snow', 'lagoon', 'marigold'].forEach((c, i) =>
              m.part(
                c,
                (t) => {
                  const q = [p(0, 0)];
                  for (let k = 0; k <= 4; k++) {
                    const a = ((i + k / 4) / 6) * TAU;
                    q.push(p(cos(a) * 0.5, sin(a) * 0.5));
                  }
                  board(t, q, -0.06, 0.06);
                },
                { gloss: 0.7, crease: 20 },
              ),
            );
            m.part(
              'snow',
              (t) => {
                m.at({}, () => {
                  for (const [i, dx] of [
                    [0, 0],
                    [2, 0],
                  ] as const) {
                    const a = ((i + 0.5) / 6) * TAU;
                    board(t, round(8, 0.07, cos(a) * 0.32 + dx, sin(a) * 0.32), -0.075, 0.015);
                    board(t, round(8, 0.055, cos(a) * 0.32 + 0.08, sin(a) * 0.32 - 0.01), -0.075, 0.015);
                  }
                });
              },
              flat,
            );
            m.part(
              'navy',
              (t) => {
                const a = (3.5 / 6) * TAU;
                board(t, star(6, 0.1, 0.03, cos(a) * 0.32, sin(a) * 0.32), -0.075, 0.015);
              },
              flat,
            );
            m.part(
              'butter',
              (t) => {
                const a = (1.5 / 6) * TAU;
                board(t, star(8, 0.11, 0.06, cos(a) * 0.32, sin(a) * 0.32), -0.075, 0.015);
              },
              flat,
            );
          });
          m.part('tomato', (t) => board(t, [p(-0.07, 0.62), p(0.07, 0.62), p(0, 0.44)], -0.1, 0.04), shiny);
        });
      },
    );
    m.toy(
      {
        name: 'the weatherman',
        kind: 'once',
        secs: 2.2,
        sound: 'pop',
        says: [
          'Ribbit. That’s: ribbit, turning to showers.',
          'I feel it in my toes. I’ve got a lot of toes.',
          'Behind me? No, I’ve not looked.',
        ],
      },
      () => {
        m.at({ at: [-0.25, 0.02, 0.62] }, () => {
          m.move({ k: 'bob', way: [0, 0.22, 0], every: 0.55 }, () => {
            m.part(
              'snow',
              (t) =>
                lathe(
                  t,
                  [p(0, 0.3), p(0.25, 0.32), p(0.3, 0.52), p(0.26, 0.8), p(0.14, 0.98), p(0, 1.0)],
                  13,
                ),
              { gloss: 0.1 },
            );
            m.part(
              'navy',
              (t) => {
                for (const s of [-1, 1])
                  board(
                    t,
                    [
                      p(s * 0.06, 0.98),
                      p(s * 0.27, 0.8),
                      p(s * 0.29, 0.4),
                      p(s * 0.09, 0.4),
                      p(s * 0.12, 0.78),
                    ],
                    -0.29,
                    0.08,
                    0.03,
                  );
              },
              { gloss: 0.1 },
            );
            m.part(
              'tomato',
              (t) =>
                board(
                  t,
                  [p(-0.035, 0.94), p(0.035, 0.94), p(0.055, 0.6), p(0, 0.52), p(-0.055, 0.6)],
                  -0.32,
                  0.03,
                  0.008,
                ),
              satin,
            );
            m.part(
              o.skin,
              (t) => {
                ball(t, 0, 1.16, -0.02, 0.3, 0.72, 15, 8);
                for (const s of [-1, 1]) {
                  ball(t, s * 0.17, 1.37, -0.03, 0.105, 1, 10, 6);
                  pipe(
                    t,
                    bend([s * 0.24, 0.8, 0], [s * 0.42, 0.72, -0.16], [s * 0.26, 0.86, -0.36], 4),
                    0.055,
                    6,
                  );
                }
              },
              { gloss: 0.7 },
            );
            m.part(
              'butter',
              (t) => {
                ball(t, 0, 1.09, -0.1, 0.24, 0.55, 12, 6);
              },
              { gloss: 0.5 },
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.175, 1.39, -0.075, 0.078, 1, 9, 5);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.17, 1.39, -0.135, 0.036, 1.1, 7, 4);
                smile(t, 0, 1.13, -0.325, 0.34, 0.013, 0.24);
              },
              shiny,
            );
          });
          // His umbrella, up, in here, to be on the safe side.
          m.part('chrome', (t) => pipe(t, [v(-0.27, 0.84, -0.38), v(-0.4, 2.1, -0.1)], 0.016, 5), shiny);
          for (const k of [0, 1])
            m.at({ at: [-0.41, 2.1, -0.09], tip: 9 }, () =>
              m.part(
                k ? 'snow' : 'tomato',
                (t) => {
                  for (let i = k; i < 8; i += 2) {
                    const at = (q: number, r: number, y: number) =>
                      v(cos((q / 8) * TAU) * r, y, sin((q / 8) * TAU) * r);
                    facing(
                      t,
                      [
                        at(i, 0.55, -0.26),
                        at(i + 1, 0.55, -0.26),
                        at(i + 1, 0.32, -0.07),
                        at(i, 0.32, -0.07),
                      ],
                      [0, 1, 0],
                    );
                    facing(t, [at(i, 0.32, -0.07), at(i + 1, 0.32, -0.07), v(0, 0, 0)], [0, 1, 0]);
                  }
                },
                { gloss: 0.4, crease: 20 },
              ),
            );
        });
      },
    );
    m.solid(-0.8, 0.8, -0.34, 0.34, 0.75);
    m.solidRound(-0.25, 0.62, 0.3, 1.4);
    m.place([0.3, 0, -0.85], 'watch', 'stand', 180);
  },
});

/** The foot of the mast: it comes down through the roof, and is bolted to the carpet. */
export const mast = piece({
  id: 'in_c203_mast',
  name: 'Foot of the mast',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 3.8, 2.4, 5, 0.05), w: size('Width', 1.15, 0.6, 1.8, 0.05) },
  build(o, m) {
    const n = 6;
    const half = (k: number) => (o.w / 2) * (1 - 0.32 * k);
    const at = (a: number, b: number, k: number) => v(a * half(k), 0.05 + (o.h - 0.05) * k, b * half(k));
    const legs = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const;
    for (const q of [0, 1])
      m.part(
        q ? 'snow' : 'tomato',
        (t) => {
          for (let i = q; i < n; i += 2) {
            const [a, b] = [i / n, (i + 1) / n];
            legs.forEach(([x, z], j) => {
              const [x2, z2] = legs[(j + 1) % 4]!;
              pipe(t, [at(x, z, a), at(x, z, b)], 0.045, 6);
              pipe(t, [at(x, z, b), at(x2, z2, b)], 0.025, 4);
              pipe(t, [at(x, z, a), at(x2, z2, b)], 0.022, 4);
            });
          }
        },
        satin,
      );
    m.part(
      'gunmetal',
      (t) => {
        for (const [x, z] of legs) drum(t, x * half(0), z * half(0), 0, 0.09, 0.14, 10, 0.02);
      },
      satin,
    );
    m.toy(
      {
        name: 'the mast',
        kind: 'once',
        secs: 3.5,
        sound: 'zap',
        says: [
          'That’s us, going out over the hills.',
          'Don’t lick it. Somebody always has to be told.',
          'They can hear us on the Moon. They’ve complained.',
        ],
      },
      () => {
        for (let i = 0; i < n; i++)
          for (let k = 0; k < 5; k++)
            during(m, k * 0.62 + i * 0.09, k * 0.62 + i * 0.09 + 0.2, () =>
              m.part(
                i % 2 ? 'neonblue' : 'neonyellow',
                (t) => {
                  const c = (i + 0.5) / n;
                  for (const [j, [x, z]] of legs.entries()) {
                    const [x2, z2] = legs[(j + 1) % 4]!;
                    const [a, b] = [at(x, z, c), at(x2, z2, c)];
                    pipe(
                      t,
                      [
                        a,
                        v((a[0] * 2 + b[0]) / 3, a[1] + 0.1, (a[2] * 2 + b[2]) / 3),
                        v((a[0] + 2 * b[0]) / 3, a[1] - 0.1, (a[2] + 2 * b[2]) / 3),
                        b,
                      ],
                      0.03,
                      4,
                    );
                  }
                },
                { glow: 1, casts: false },
              ),
            );
        m.part('red', (t) => ball(t, 0, o.h * 0.66, 0, 0.1, 1, 9, 5), { glow: 1, casts: false });
      },
    );
    m.lamp([0, o.h * 0.66, -0.3], 'red', 0.7, 3.4);
    m.solid(-half(0) - 0.05, half(0) + 0.05, -half(0) - 0.05, half(0) + 0.05, 2.4);
  },
});

/** Egg-box walls: they stop the noise getting out, and the news getting in. */
export const foam = piece({
  id: 'in_c203_foam',
  name: 'Quiet walls',
  shelf: 'walls',
  zero: 'wall',
  params: {
    n: count('Across', 8, 2, 16),
    rows: count('Rows', 2, 1, 4),
    s: size('A tile', 0.62, 0.3, 1, 0.02),
    a: skin('tomato'),
    b: skin('coral'),
  },
  build(o, m) {
    for (const k of [0, 1])
      m.part(
        k ? o.b : o.a,
        (t) => {
          for (let i = 0; i < o.n; i++)
            for (let j = 0; j < o.rows; j++) {
              if ((i + j) % 2 !== k) continue;
              const [x, y, q] = [(i + 0.5 - o.n / 2) * o.s, (j + 0.5) * o.s, o.s / 2 - 0.02];
              const c = [
                v(x - q, y - q, -0.03),
                v(x + q, y - q, -0.03),
                v(x + q, y + q, -0.03),
                v(x - q, y + q, -0.03),
              ];
              const tip = v(x, y, -0.03 - o.s * 0.26);
              const d = [
                [0, -1],
                [1, 0],
                [0, 1],
                [-1, 0],
              ] as const;
              c.forEach((a, e) => facing(t, [a, c[(e + 1) % 4]!, tip], [d[e]![0], d[e]![1], -0.6]));
            }
        },
        { gloss: 0.05, crease: 5, casts: false },
      );
  },
});

/** The presenter's desk: two records, a lot of sliders, and a mug that says who is best. */
export const decks = piece({
  id: 'in_c203_decks',
  name: 'Decks',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('navy') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -1.15, 1.15, 0.72, 0.84, -0.42, 0.42, 0.04);
        for (const s of [-1, 1]) soft(t, s * 0.9 - 0.16, s * 0.9 + 0.16, 0, 0.74, -0.34, 0.34, 0.04);
        soft(t, -0.8, 0.8, 0.14, 0.74, -0.36, -0.28, 0.02);
      },
      satin,
    );
    m.part(
      'tomato',
      (t) => {
        for (let i = 0; i < 5; i++) {
          const h = 0.12 + ((i * 3) % 5) * 0.07;
          soft(t, -0.5 + i * 0.25 - 0.07, -0.5 + i * 0.25 + 0.07, 0.24, 0.24 + h, -0.385, -0.35, 0.01);
        }
      },
      { glow: 0.7, casts: false },
    );
    m.toy(
      {
        name: 'the decks',
        sound: 'jukebox',
        on: true,
        says: [
          'And that was “Rain on a Tin Tray”. It was a tin tray.',
          'Requests? Go on. No, not that one.',
          'This next one’s for Doreen. She knows why.',
        ],
      },
      () => {
        for (const s of [-1, 1]) {
          m.part(
            'steel',
            (t) => soft(t, s * 0.68 - 0.34, s * 0.68 + 0.34, 0.84, 0.9, -0.34, 0.34, 0.02),
            shiny,
          );
          m.move({ k: 'spin', axis: [0, 1, 0], at: [s * 0.68, 0, 0], rate: s * 0.5 }, () => {
            m.part(
              'ink',
              (t) => {
                drum(t, s * 0.68, 0, 0.9, 0.925, 0.29, 22, 0.006);
              },
              shiny,
            );
            m.part(
              s > 0 ? 'marigold' : 'lagoon',
              (t) => drum(t, s * 0.68, 0, 0.924, 0.93, 0.11, 14, 0),
              flat,
            );
            m.part(
              'snow',
              (t) => box(t, s * 0.68 + 0.02, s * 0.68 + 0.08, 0.929, 0.934, -0.015, 0.015, ['y-']),
              flat,
            );
          });
          m.part(
            'chrome',
            (t) =>
              pipe(
                t,
                [
                  v(s * 0.68 - 0.29, 0.98, 0.28),
                  v(s * 0.68 - 0.27, 0.98, 0),
                  v(s * 0.68 - 0.14, 0.94, -0.08),
                ],
                0.015,
                5,
              ),
            shiny,
          );
        }
        m.part(
          'neongreen',
          (t) => {
            for (let i = 0; i < 4; i++)
              box(
                t,
                -0.21 + i * 0.12,
                -0.15 + i * 0.12,
                0.841,
                0.86,
                -0.3 + ((i * 7) % 5) * 0.08,
                -0.22 + ((i * 7) % 5) * 0.08,
                ['y-'],
              );
          },
          { glow: 1, casts: false },
        );
      },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 4; i++)
          box(t, -0.185 + i * 0.12, -0.175 + i * 0.12, 0.84, 0.845, -0.34, 0.34, ['y-']);
      },
      flat,
    );
    m.solid(-1.15, 1.15, -0.42, 0.42, 0.84);
    m.place([0, 0, 0.82], 'serve', 'serve', 0);
    m.lamp([0, 1.35, -0.1], 'tomato', 0.55, 3);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C203',
  name: 'Radio-mast station',
  w: 11,
  d: 8,
  h: 3.9,
  dim: 0.3,
  floor: 'carpet',
  paper: 'plain',
  paint: {
    wall: 'sky',
    wall2: 'teal',
    floor: 'powder',
    floor2: 'powder',
    trim: 'tomato',
    wood: 'larch',
    one: 'tomato',
    two: 'navy',
    three: 'sunflower',
  },
  says: [
    'Coming up: more. After that: the end.',
    'Shh. Red light. Hold that sneeze.',
    'You’re the noise of a crowd. All of you. Go on.',
    'Our listener says hello.',
    'It’s two o’clock. It isn’t really, we recorded this at one.',
    'We can’t do the elephant. He wants a contract.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.5, glass: true, c: 'tomato' },
    { kind: 'window', wall: 'front', along: 3, w: 2.4, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'front', along: -3, w: 2.4, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -0.9, w: 2.3, h: 1.7, up: 1.05, bars: 'middle', c: 'tomato' },
  ],
  pieces: [
    {
      p: 'in_rug',
      at: [0.2, 0, -0.55],
      o: { w: 4.4, d: 4.4, round: true, kind: 'rings', a: 'tomato', b: 'snow' },
    },
    { p: 'in_c203_mic', at: [0.2, 0, 0.35], o: { h: 2.5 } },
    { p: 'in_c203_foam', wall: ['back', 0, 0.1], o: { n: 16, rows: 4, s: 0.66, a: 'teal', b: 'lagoon' } },
    { p: 'in_c203_effects', wall: ['back', 2.4], o: { up: 2.95 } },
    { p: 'in_c203_decks', at: [2.6, 0, 1.95], deg: 24, o: { skin: 'navy' } },
    {
      p: 'in_shelves',
      wall: ['back', -4.3],
      o: { w: 1.8, h: 2.1, of: 'records', skin: 'tomato', n: 3, big: 1.6 },
    },
    { p: 'in_c203_weather', at: [4.0, 0, -0.8], deg: 58 },
    { p: 'in_c203_mast', at: [-4.5, 0, 0.9], o: { h: 3.85, w: 1.1 } },
    { p: 'in_sofa', at: [-3.7, 0, -2.0], deg: 152, o: { w: 1.9, skin: 'sunflower', pillow: 'tomato' } },
    { p: 'in_tower_lamp', at: [2.4, 0, -2.9], o: { drop: 0.3, skin: 'tomato', power: 1.6 } },
    { p: 'in_tower_lamp', at: [-2.2, 0, -2.9], o: { drop: 0.3, skin: 'tomato', power: 1.6 } },
    { p: 'in_doormat', at: [0, 0, -3.6], o: { w: 1.4, skin: 'navy' } },
  ],
};
export default room;
