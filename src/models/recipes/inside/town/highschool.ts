import { good } from '../../../kit/shelves/insideGoods';
import { cog } from '../../../kit/shelves/insideWork';
import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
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
  v,
} from '../../../../inside/shapes';
import { TAU, bx, egg, flat, half, lit, plate, rod, shiny } from './_town';
import '../../../kit/shelves/insideHide';

/** The high school: a chemistry lesson behind the great clock, which has said five past twelve since lunch. */

/** The clock over the door, from behind: its face lit by the day, its hands the wrong way round, its works on show. */
export const clock = piece({
  id: 'in_highschool_clock',
  name: 'The great clock, from behind',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('Size', 1.15, 0.7, 1.5, 0.05) },
  build(o, m) {
    const r = o.r;
    m.part(
      'sunflower',
      (t) =>
        pipe(
          t,
          Array.from({ length: 29 }, (_, i) => v(cos((i / 28) * TAU) * r, sin((i / 28) * TAU) * r, -0.06)),
          0.085,
          8,
        ),
      shiny,
    );
    m.part('cream2', (t) => plate(t, 0, 0, 0, r * 0.97, 0.03, 30), { glow: 0.5, casts: false });
    m.part(
      'navy',
      (t) => {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          const k = i % 3 ? 0.045 : 0.08;
          board(t, round(4, r * k, cos(a) * r * 0.8, sin(a) * r * 0.8, i % 3 ? 1 : 1.3), -0.042, 0.008);
        }
        board(t, round(24, r * 0.6), -0.034, 0.002);
      },
      flat,
    );
    m.part('cream2', (t) => board(t, round(24, r * 0.57), -0.037, 0.002), {
      glow: 0.5,
      casts: false,
      crease: 0,
    });
    // The hands. Lunch was at twelve. It is still lunch.
    m.part('navy', (t) => soft(t, -r * 0.05, r * 0.05, -r * 0.12, r * 0.48, -0.1, -0.07, 0.01), half);
    m.toy(
      {
        name: 'great clock',
        kind: 'once',
        secs: 2.4,
        sound: 'clunk',
        says: [
          'Five past twelve. It’s been lunch since Monday.',
          'Tick. …No, sorry. That was a stomach.',
          'It’s right twice a day. Both times it’s lunch.',
        ],
      },
      () => {
        // (Seen from behind: five past is to the left.)
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.16, every: 0.8 }, () =>
          m.at({ tip: -30 }, () =>
            m.part(
              'navy',
              (t) => soft(t, -r * 0.035, r * 0.035, -r * 0.15, r * 0.74, -0.13, -0.105, 0.01),
              half,
            ),
          ),
        );
        for (const [x, y, c, k, n, s] of [
          [-r * 0.98, -r * 0.86, 'coral', 0.36, 11, 1],
          [-r * 1.42, -r * 0.42, 'lagoon', 0.25, 8, -1.45],
          [r * 1.02, -r * 0.84, 'marigold', 0.3, 9, 1.2],
        ] as const)
          m.move({ k: 'spin', axis: [0, 0, 1], at: [x, y, 0], rate: 0.1 * s }, () =>
            m.at({ at: [x, y, -0.13] }, () => cog(m, c, k, n)),
          );
      },
    );
    m.part('brass', (t) => plate(t, 0, 0, -0.1, r * 0.09, 0.06, 14), shiny);
    m.lamp([0, 0, 0.02], 'bulb', 0.9, 4);
  },
});

/** The teacher's bench, and what happens on it when a spoonful too much goes in. */
export const foam = piece({
  id: 'in_highschool_foam',
  name: 'Bench with foam',
  shelf: 'school',
  zero: 'middle',
  params: { w: size('Width', 2.6, 2, 3.6, 0.1), skin: skin('one') },
  build(o, m) {
    const w = o.w;
    m.part('oak', (t) => bx(t, 0, 0.06, 0, w - 0.12, 0.8, 0.72, 0.03), { gloss: 0.4 });
    m.part(
      'oak+',
      (t) => {
        for (let i = 0; i < 4; i++)
          bx(t, ((i - 1.5) * (w - 0.2)) / 4, 0.16, -0.365, (w - 0.2) / 4 - 0.08, 0.58, 0.03, 0.015);
      },
      { gloss: 0.4 },
    );
    m.part(o.skin, (t) => bx(t, 0, 0.86, 0, w, 0.08, 0.86, 0.025), { gloss: 0.8 });
    const x = 0.35;
    m.toy(
      {
        name: 'big flask',
        kind: 'once',
        secs: 5,
        sound: 'bubbles',
        says: [
          'One spoonful, it says. It doesn’t say how big a spoon.',
          'It’s only soap. Mostly soap. It smells of soap.',
          'And that, class, is why we open a window.',
        ],
      },
      () => {
        m.part(
          'neonpink',
          (t) => lathe(t, [p(0, 0.96), p(0.24, 0.96), p(0.255, 1.0), p(0.17, 1.2), p(0, 1.2)], 16, x, 0),
          { gloss: 1, glow: 0.35 },
        );
        const puffs: [number, number, number, number, string][] = [
          [0, 1.62, 0, 0.2, 'icing'],
          [0.14, 1.78, -0.04, 0.19, 'snow'],
          [-0.15, 1.84, 0.03, 0.2, 'icing'],
          [0.02, 2.02, -0.02, 0.22, 'snow'],
          [0.24, 1.5, -0.14, 0.15, 'snow'],
          [-0.24, 1.42, -0.14, 0.16, 'icing'],
          [0.3, 1.18, -0.24, 0.17, 'icing'],
          [-0.32, 1.1, -0.26, 0.18, 'snow'],
          [0.05, 1.12, -0.36, 0.2, 'icing'],
          [0.32, 0.74, -0.48, 0.16, 'snow'],
          [-0.2, 0.62, -0.5, 0.19, 'icing'],
          [0.1, 0.3, -0.56, 0.24, 'snow'],
          [-0.28, 0.16, -0.62, 0.2, 'icing'],
          [0.42, 0.13, -0.66, 0.17, 'icing'],
        ];
        for (const [dx, y, z, r, c] of puffs)
          m.move({ k: 'flicker', at: [x, 1.35, 0], by: 0.1, rate: 0.5 }, () =>
            m.part(c, (t) => ball(t, x + dx * 1.15, y, z, r * 1.25, 0.9, 9, 5), { gloss: 0.5, casts: false }),
          );
      },
    );
    m.part(
      'ice',
      (t) =>
        lathe(
          t,
          [
            p(0, 0.945),
            p(0.27, 0.945),
            p(0.29, 0.99),
            p(0.09, 1.36),
            p(0.085, 1.52),
            p(0.115, 1.55),
            p(0.07, 1.55),
          ],
          18,
          x,
          0,
        ),
      { clear: true, gloss: 1 },
    );
    // The rest of the lesson.
    m.at({ at: [-0.75, 0.94, -0.05], scale: 1.9 }, () => good(m, 'flasks', 1));
    m.at({ at: [-0.42, 0.94, 0.12], scale: 1.6 }, () => good(m, 'flasks', 3));
    m.at({ at: [w / 2 - 0.3, 0.94, 0.05], scale: 1.7 }, () => good(m, 'apples', 0));
    m.at({ at: [-w / 2 + 0.25, 0.94, 0.05], scale: 1.4 }, () => good(m, 'books', 1));
    m.place([-0.2, 0, 0.75], 'teach', 'work');
  },
});

/** Bones, who has been at this school longer than anybody and has the jumper to prove it. */
export const bones = piece({
  id: 'in_highschool_bones',
  name: 'Bones, in the school jumper',
  shelf: 'school',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('navy') },
  build(o, m) {
    const c = 'milk';
    m.part(
      'iron',
      (t) => {
        drum(t, 0, 0.1, 0, 0.05, 0.3, 16, 0.02);
        pipe(t, [v(0, 0, 0.16), v(0, 1.92, 0.16), v(0, 1.96, 0.08), v(0, 1.86, 0)], 0.022, 6);
      },
      half,
    );
    m.toy(
      {
        name: 'Bones',
        kind: 'once',
        secs: 3.2,
        sound: 'musicbox',
        says: [
          'Best attendance in the school.',
          'He’s thin because it’s been lunch for days and nobody’s let him go.',
          'Homework? A dog had it. And his left foot. He got the foot back.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.86, 0], by: 0.07, every: 1.6 }, () => {
          // A grin, two large eyes and a school cap.
          m.part(
            c,
            (t) => {
              egg(t, 0, 1.66, 0, 0.19, 0.18, 0.18, 13, 8);
              bx(t, 0, 1.42, -0.03, 0.2, 0.13, 0.2, 0.05);
              rod(t, v(0, 1.45, 0), v(0, 1.3, 0), 0.035, 7);
            },
            half,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) egg(t, s * 0.075, 1.66, -0.155, 0.05, 0.055, 0.03, 9, 5);
              egg(t, 0, 1.585, -0.178, 0.018, 0.022, 0.01, 6, 3);
              pipe(t, bend([-0.085, 1.51, -0.15], [0, 1.45, -0.18], [0.085, 1.51, -0.15], 5), 0.009, 4);
            },
            half,
          );
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.075 + 0.015, 1.675, -0.185, 0.016, 1, 6, 4);
            },
            flat,
          );
          m.part(
            o.skin,
            (t) => {
              lathe(t, [p(0.195, 1.735), p(0.17, 1.82), p(0.09, 1.875), p(0, 1.885)], 13);
              bx(t, 0, 1.728, -0.21, 0.26, 0.022, 0.16, 0.01);
            },
            { gloss: 0.1 },
          );
          m.part('sunflower', (t) => ball(t, 0, 1.895, 0, 0.024, 1, 7, 4));
          // The jumper, two sizes too big.
          m.part(
            o.skin,
            (t) => {
              lathe(
                t,
                [
                  p(0, 0.83),
                  p(0.215, 0.83),
                  p(0.235, 0.88),
                  p(0.225, 1.16),
                  p(0.15, 1.31),
                  p(0.08, 1.33),
                  p(0, 1.33),
                ],
                14,
              );
            },
            { gloss: 0 },
          );
          m.part(
            'sunflower',
            (t) => {
              lathe(t, [p(0.222, 0.835), p(0.24, 0.87), p(0.239, 0.905), p(0.2, 0.91)], 14);
              lathe(t, [p(0.12, 1.31), p(0.1, 1.345), p(0.07, 1.33)], 12);
            },
            { gloss: 0 },
          );
          m.part(
            'sunflower',
            (t) =>
              board(
                t,
                [p(-0.06, 1.0), p(0.06, 1.0), p(0.06, 1.1), p(0, 1.15), p(-0.06, 1.1)],
                -0.25,
                0.02,
                0.006,
              ),
            flat,
          );
          // Hips and legs.
          m.part(
            c,
            (t) => {
              egg(t, 0, 0.79, 0, 0.15, 0.07, 0.09, 10, 5);
              for (const s of [-1, 1]) {
                pipe(
                  t,
                  [v(s * 0.09, 0.78, 0), v(s * 0.1, 0.45, -0.02), v(s * 0.1, 0.12, 0)],
                  [0.036, 0.03, 0.032],
                  7,
                );
                ball(t, s * 0.1, 0.45, -0.02, 0.05, 1, 8, 5);
                egg(t, s * 0.1, 0.09, -0.05, 0.05, 0.035, 0.1, 8, 5);
              }
            },
            half,
          );
          for (const s of [-1, 1])
            m.move(
              {
                k: 'swing',
                axis: [0, 0, 1],
                at: [s * 0.2, 1.22, 0],
                by: 0.55,
                every: 0.8,
                phase: s > 0 ? 0 : 0.5,
              },
              () => {
                m.part(
                  o.skin,
                  (t) =>
                    pipe(
                      t,
                      [v(s * 0.17, 1.23, 0), v(s * 0.36, 1.06, -0.03), v(s * 0.4, s > 0 ? 1.22 : 0.9, -0.08)],
                      [0.075, 0.07, 0.066],
                      8,
                    ),
                  { gloss: 0 },
                );
                m.part(
                  'sunflower',
                  (t) => ball(t, s * 0.402, s > 0 ? 1.225 : 0.895, -0.08, 0.072, 0.6, 8, 4),
                  { gloss: 0 },
                );
                m.part(
                  c,
                  (t) => {
                    const y = s > 0 ? 1.32 : 0.8;
                    ball(t, s * 0.41, y, -0.09, 0.048, 1, 8, 5);
                    for (let i = -1; i <= 1; i++)
                      rod(
                        t,
                        v(s * 0.41 + i * 0.028, y, -0.09),
                        v(s * 0.42 + i * 0.05, y + (s > 0 ? 0.11 : -0.11), -0.1),
                        0.014,
                        5,
                      );
                  },
                  half,
                );
              },
            );
        });
      },
    );
  },
});

/** A bench for two: a flame, a flask, two stools. */
export const bench = piece({
  id: 'in_highschool_bench',
  name: 'Bench for two',
  shelf: 'school',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('two'), kind: pick('What is on it', ['flame', 'magnet', 'volcano'], 'flame') },
  build(o, m) {
    // (They sit on the street's side of it and look at the back wall.)
    m.part(
      'trim',
      (t) => {
        for (const x of [-0.76, 0.76]) bx(t, x, 0, 0, 0.08, 0.74, 0.5, 0.02);
        bx(t, 0, 0.2, 0.16, 1.46, 0.4, 0.04, 0.012);
      },
      half,
    );
    m.part('larch', (t) => bx(t, 0, 0.72, 0, 1.75, 0.07, 0.64, 0.025), half);
    for (const s of [-1, 1]) {
      m.part(o.skin, (t) => drum(t, s * 0.42, -0.62, 0.42, 0.5, 0.19, 14, 0.025), half);
      m.part(
        'iron',
        (t) => {
          rod(t, v(s * 0.42, 0, -0.62), v(s * 0.42, 0.43, -0.62), 0.028, 6);
          drum(t, s * 0.42, -0.62, 0, 0.035, 0.17, 12, 0.01);
        },
        half,
      );
      m.place([s * 0.42, 0.48, -0.62], 'learn', 'sit', 180);
      m.at({ at: [s * 0.5, 0.79, -0.16], deg: s * 8 }, () => {
        m.part('paper', (t) => bx(t, 0, 0, 0, 0.27, 0.012, 0.2, 0.004), flat);
        m.part(
          'navy',
          (t) => {
            for (let i = 0; i < 3; i++)
              facing(
                t,
                [
                  v(-0.1, 0.014, -0.06 + i * 0.05),
                  v(0.08, 0.014, -0.06 + i * 0.05),
                  v(0.08, 0.014, -0.045 + i * 0.05),
                  v(-0.1, 0.014, -0.045 + i * 0.05),
                ],
                [0, 1, 0],
              );
          },
          flat,
        );
      });
    }
    m.solid(-0.88, 0.88, -0.32, 0.32, 0.8);
    m.solid(-0.62, 0.62, -0.8, -0.44, 0.5);
    if (o.kind === 'flame')
      m.toy(
        { name: 'burner', on: true, sound: 'match', says: ['It’s boiling an egg. That counts as science.'] },
        () => {
          m.part(
            'gunmetal',
            (t) => {
              drum(t, 0, 0.12, 0.79, 0.82, 0.1, 12, 0.008);
              rod(t, v(0, 0.8, 0.12), v(0, 0.94, 0.12), 0.022, 7);
            },
            shiny,
          );
          m.move({ k: 'flicker', at: [0, 0.94, 0.12], by: 0.2, rate: 1.1 }, () =>
            m.part(
              'neonblue',
              (t) => lathe(t, [p(0, 0.94), p(0.035, 0.98), p(0.02, 1.06), p(0, 1.13)], 8, 0, 0.12),
              lit,
            ),
          );
          m.part(
            'chrome',
            (t) => {
              hoop(t, 0, 1.12, 0.12, 0.09, 0.012, 12, 5);
              rod(t, v(0.09, 1.12, 0.12), v(0.22, 1.12, 0.12), 0.01, 5);
              rod(t, v(0.22, 0.79, 0.12), v(0.22, 1.4, 0.12), 0.013, 5);
            },
            shiny,
          );
          m.part('ice', (t) => ball(t, 0, 1.24, 0.12, 0.13, 1, 12, 7), { clear: true, gloss: 1 });
          m.part(
            'pool',
            (t) => lathe(t, [p(0, 1.115), p(0.08, 1.145), p(0.117, 1.22), p(0, 1.22)], 12, 0, 0.12),
            shiny,
          );
          m.move({ k: 'bob', way: [0, 0.035, 0], every: 0.6 }, () =>
            m.part('shell', (t) => ball(t, 0, 1.225, 0.12, 0.048, 1.25, 8, 6), half),
          );
        },
      );
    else if (o.kind === 'magnet')
      m.toy(
        {
          name: 'magnet',
          kind: 'once',
          secs: 2.4,
          sound: 'zap',
          says: ['It’s got the ruler, three spoons and Mr Pell’s glasses.'],
        },
        () => {
          m.at({ at: [0, 1.02, 0.12], deg: 18, scale: 2.4 }, () =>
            m.at({ at: [0, 0, 0] }, () => good(m, 'magnets', 0)),
          );
          m.part('gunmetal', (t) => drum(t, 0, 0.12, 0.79, 1.03, 0.09, 12, 0.02), half);
          for (let i = 0; i < 4; i++) {
            const a = 0.6 + i * 1.6;
            m.move({ k: 'open', way: [cos(a) * -0.3, 0.32, sin(a) * -0.1] }, () =>
              m.part(
                'chrome',
                (t) => {
                  const [x, z] = [cos(a) * 0.36, 0.1 + sin(a) * 0.12];
                  egg(t, x, 0.8, z, 0.04, 0.012, 0.03, 7, 4);
                  rod(t, v(x + 0.03, 0.8, z), v(x + 0.14, 0.8, z), 0.008, 4);
                },
                shiny,
              ),
            );
          }
        },
      );
    else {
      m.at({ at: [0, 0.79, 0.08], scale: 2 }, () => good(m, 'flasks', 2));
      m.at({ at: [0.26, 0.79, 0.14], scale: 1.6 }, () => good(m, 'flasks', 4));
      m.at({ at: [-0.22, 0.79, 0.14], scale: 1.4 }, () => good(m, 'specs', 1));
    }
  },
});

/** A note, folded into a dart, going along the back row. It has been going along the back row since Tuesday. */
export const note = piece({
  id: 'in_highschool_note',
  name: 'A note going along the back row',
  shelf: 'school',
  zero: 'middle',
  solid: 'none',
  params: { l: size('How far', 4.6, 1, 9, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'note',
        kind: 'once',
        secs: 3,
        sound: 'swish',
        says: [
          'It says: “Pass it on.”',
          'It says: “Is it still lunch?”',
          'It says: “Look behind you.” There’s nobody behind you.',
        ],
      },
      () =>
        m.move({ k: 'ride', way: [-o.l, 0, 0], every: 3, phase: 0 }, () =>
          m.move({ k: 'bob', way: [0, 0.4, 0], every: 1.5 }, () =>
            m.at({ at: [o.l / 2, 1.25, 0], deg: 90, tip: 8, scale: 1.5 }, () => {
              m.part(
                'paper',
                (t) => {
                  facing(t, [v(0, 0.02, -0.17), v(0.12, 0.05, 0.12), v(0.01, 0.03, 0.12)], [0.1, 1, 0]);
                  facing(t, [v(0, 0.02, -0.17), v(-0.12, 0.05, 0.12), v(-0.01, 0.03, 0.12)], [-0.1, 1, 0]);
                  facing(t, [v(0, 0.02, -0.17), v(0.12, 0.049, 0.12), v(0.01, 0.029, 0.12)], [0.1, -1, 0]);
                  facing(t, [v(0, 0.02, -0.17), v(-0.12, 0.049, 0.12), v(-0.01, 0.029, 0.12)], [-0.1, -1, 0]);
                },
                { crease: 0, gloss: 0 },
              );
              m.part(
                'snow-',
                (t) => {
                  facing(t, [v(0.008, 0.03, 0.12), v(0, 0.02, -0.17), v(0, -0.04, 0.1)], [1, 0, 0]);
                  facing(t, [v(-0.008, 0.03, 0.12), v(0, 0.02, -0.17), v(0, -0.04, 0.1)], [-1, 0, 0]);
                },
                { crease: 0, gloss: 0 },
              );
            }),
          ),
        ),
    );
  },
});

/** Three sunflowers, watered with water, with milk, and with whatever was in the big flask. */
export const sunflowers = piece({
  id: 'in_highschool_sunflowers',
  name: 'Which grows best?',
  shelf: 'school',
  zero: 'middle',
  params: { n: count('How many', 3, 1, 4), h: size('The last one', 3, 1.5, 4, 0.1) },
  build(o, m) {
    m.part(
      'larch',
      (t) => {
        bx(t, 0, 0.36, 0, o.n * 0.52 + 0.1, 0.06, 0.46, 0.02);
        for (const s of [-1, 1]) bx(t, s * (o.n * 0.26 - 0.03), 0, 0, 0.06, 0.38, 0.4, 0.015);
      },
      half,
    );
    for (let i = 0; i < o.n; i++) {
      const x = ((o.n - 1) / 2 - i) * 0.52;
      const last = i === o.n - 1;
      const h = last ? o.h : 0.75 + i * 0.35;
      m.part(
        ['pool', 'milk', 'neonpink'][i % 3]!,
        (t) =>
          lathe(
            t,
            [p(0, 0.42), p(0.11, 0.42), p(0.155, 0.62), p(0.13, 0.62), p(0.12, 0.6), p(0, 0.6)],
            12,
            x,
            0,
          ),
        { gloss: 0.7 },
      );
      const top = last ? v(x - 0.5, h - 0.35, -0.5) : v(x, h, -0.04);
      const way = last
        ? bend([x, 0.6, 0], [x + 0.1, h * 1.25, 0.1], [top[0], top[1], top[2]], 7)
        : [v(x, 0.6, 0), top];
      m.part('leaf', (t) => {
        pipe(t, way, last ? 0.045 : 0.024, 6);
        for (let k = 1; k < (last ? 5 : 2); k++) {
          const q = way[Math.min(way.length - 1, k)]!;
          const s = k % 2 ? 1 : -1;
          egg(
            t,
            q[0] + s * 0.15,
            last ? q[1] : 0.6 + (h - 0.6) * 0.5,
            q[2],
            last ? 0.18 : 0.1,
            0.03,
            0.09,
            7,
            4,
          );
        }
      });
      const flower = () => {
        const k = last ? 0.3 : 0.12 + i * 0.03;
        m.at({ at: [top[0], top[1], top[2] - 0.03], lean: last ? 38 : 12 }, () => {
          m.part(
            'sunflower',
            (t) => {
              for (let q = 0; q < 12; q++) {
                const a = (q / 12) * TAU;
                m2(t, cos(a), sin(a), k);
              }
            },
            { gloss: 0.1 },
          );
          m.part('cocoa', (t) => egg(t, 0, 0, -0.03, k * 0.62, k * 0.62, 0.05, 14, 5), { gloss: 0.1 });
          if (last) {
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * k * 0.22, k * 0.12, -0.08, 0.02, 1.4, 6, 4);
                pipe(
                  t,
                  bend(
                    [-k * 0.25, -k * 0.12, -0.075],
                    [0, -k * 0.34, -0.09],
                    [k * 0.25, -k * 0.12, -0.075],
                    5,
                  ),
                  0.011,
                  4,
                );
              },
              shiny,
            );
          }
        });
      };
      if (last)
        m.toy(
          {
            name: 'biggest sunflower',
            kind: 'once',
            secs: 2.4,
            sound: 'creak',
            says: [
              'It isn’t in the book. It’s eaten the book.',
              'It wants to know if you’re going to finish that sandwich.',
            ],
          },
          () => m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 0.6, 0], by: 0.07, every: 1.2 }, flower),
        );
      else flower();
    }
  },
});
/** A petal. */
function m2(t: number[], c: number, s: number, k: number): void {
  facing(
    t,
    [
      v(c * k * 0.55 - s * k * 0.2, s * k * 0.55 + c * k * 0.2, 0),
      v(c * k * 0.55 + s * k * 0.2, s * k * 0.55 - c * k * 0.2, 0),
      v(c * k * 1.02 + s * k * 0.12, s * k * 1.02 - c * k * 0.12, -0.02),
      v(c * k * 1.15, s * k * 1.15, -0.01),
      v(c * k * 1.02 - s * k * 0.12, s * k * 1.02 + c * k * 0.12, -0.02),
    ],
    [0, 0, -1],
  );
}

/** The running track, which somebody has marked right through the classroom. */
export const track = piece({
  id: 'in_highschool_track',
  name: 'Running track, indoors',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Length', 10, 3, 14, 0.1), d: size('Width', 1.3, 0.6, 3, 0.1) },
  build(o, m) {
    m.part(
      'coral',
      (t) =>
        facing(
          t,
          [
            v(-o.w / 2, 0.01, -o.d / 2),
            v(o.w / 2, 0.01, -o.d / 2),
            v(o.w / 2, 0.01, o.d / 2),
            v(-o.w / 2, 0.01, o.d / 2),
          ],
          [0, 1, 0],
        ),
      flat,
    );
    m.part(
      'snow',
      (t) => {
        for (const k of [-0.48, 0, 0.48])
          facing(
            t,
            [
              v(-o.w / 2, 0.02, o.d * k - 0.03),
              v(o.w / 2, 0.02, o.d * k - 0.03),
              v(o.w / 2, 0.02, o.d * k + 0.03),
              v(-o.w / 2, 0.02, o.d * k + 0.03),
            ],
            [0, 1, 0],
          );
        for (let i = 0; i < 8; i++)
          for (const s of [0, 1])
            if ((i + s) % 2)
              facing(
                t,
                [
                  v(o.w * 0.3 + s * 0.12, 0.024, -o.d / 2 + (i * o.d) / 8),
                  v(o.w * 0.3 + s * 0.12 + 0.12, 0.024, -o.d / 2 + (i * o.d) / 8),
                  v(o.w * 0.3 + s * 0.12 + 0.12, 0.024, -o.d / 2 + ((i + 1) * o.d) / 8),
                  v(o.w * 0.3 + s * 0.12, 0.024, -o.d / 2 + ((i + 1) * o.d) / 8),
                ],
                [0, 1, 0],
              );
      },
      flat,
    );
  },
});
const room: RoomRecipe = {
  v: 1,
  id: 'highschool',
  name: 'Clock and running track',
  w: 11.2,
  d: 7.4,
  h: 4,
  floor: 'boards',
  paper: 'half',
  paint: {
    floor: 'larch',
    floor2: 'crust',
    wall: 'brickred',
    wall2: 'verdigris',
    trim: 'ivory',
    one: 'navy',
    two: 'sunflower',
    three: 'lagoon',
    wood: 'oak',
  },
  says: [
    'Goggles on. Not you, Bones. You’re fine.',
    'Who put the custard in the volcano?',
    'The bell’s at one. It’s always nearly one.',
    'That’s not foam, that’s an A.',
    'Walk, don’t run. Except on the bit marked for running.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -1.2, w: 1.7, h: 2.5, top: 'arch', c: 'navy' },
    { kind: 'window', wall: 'front', along: 2.8, w: 1.6, h: 1.6, up: 0.9 },
    { kind: 'window', wall: 'left', along: 2, w: 1.6, h: 1.9, up: 1.2, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -0.4, w: 1.6, h: 1.9, up: 1.2, bars: 'grid' },
    { kind: 'window', wall: 'back', along: -4.3, w: 1.5, h: 1.9, up: 1.2, bars: 'grid' },
  ],
  pieces: [
    { p: 'in_highschool_clock', wall: ['back', 0, 2.55], o: { r: 1.1 } },
    { p: 'in_highschool_foam', at: [0.1, 0, 2.3], o: { w: 2.6, skin: 'one' } },
    { p: 'in_highschool_bones', at: [2.75, 0, 2.75], deg: -14 },
    { p: 'in_blackboard', wall: ['back', 3.75, 2.1], o: { w: 2.5, h: 1.4, of: 'solar system' } },
    { p: 'in_highschool_sunflowers', at: [4.75, 0, 1.1], deg: 90, o: { n: 3, h: 3.2 } },
    // The class.
    { p: 'in_highschool_bench', at: [2.2, 0, 0.35], o: { kind: 'magnet', skin: 'two' } },
    { p: 'in_highschool_bench', at: [-1.6, 0, 0.35], o: { kind: 'flame', skin: 'tomato' } },
    { p: 'in_highschool_bench', at: [2.2, 0, -1.45], o: { kind: 'flame', skin: 'three' } },
    { p: 'in_highschool_bench', at: [-1.6, 0, -1.45], o: { kind: 'volcano', skin: 'two' } },
    { p: 'in_highschool_note', at: [0.3, 0, -2.0], o: { l: 5 } },
    { p: 'in_highschool_track', at: [0, 0, -3.02], o: { w: 11.1, d: 1.2 } },
    { p: 'in_lockers', wall: ['right', 0.2], o: { n: 6, high: 1.2, skin: 'three' } },
    { p: 'in_globe', at: [-4.7, 0, 2.7], o: { r: 0.4 } },
    // The physics project. It was meant to be for spectacles.
    { p: 'in_see_through', at: [-3.7, 0, 1.3], deg: 20, o: { of: 'dog', skin: 'violet' } },
    { p: 'in_giant', at: [4.7, 0, -2.2], o: { of: 'balls', s: 3, i: 2 } },
    { p: 'in_pendant', at: [2.9, 0, -0.9], o: { skin: 'one', drop: 0.5, power: 1.4 } },
    { p: 'in_pendant', at: [-2.6, 0, -0.9], o: { skin: 'one', drop: 0.5, power: 1.4 } },
  ],
};
export default room;
