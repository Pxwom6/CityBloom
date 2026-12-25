import { piece, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, cos, drum, facing, hoop, lathe, p, pipe, sin, soft, v } from '../../../../inside/shapes';
import {
  appears,
  around,
  bod,
  bx,
  glass,
  HAIRS,
  lit,
  matt,
  rod,
  satin,
  shiny,
  SIDES,
  SKINTONES,
  slab,
  TAU,
} from './_works-two';

/** The tuba works: they only make the one size, and the furniture has learnt to live with it. */

const BRASS = 'gold';

/** A rabbit as far as its waist, looking out of something. */
function lookout(m: RoomMaker, c: string, s = 1): void {
  m.at({ scale: s }, () => {
    m.part(
      c,
      (t) => {
        pipe(t, [v(0, -0.2, 0), v(0, 0.12, 0)], [0.17, 0.12], 9);
        ball(t, 0, 0.28, -0.02, 0.2, 0.95, 11, 6);
        for (const e of SIDES) {
          pipe(
            t,
            [v(e * 0.08, 0.42, 0), v(e * 0.11, 0.62, 0.01), v(e * 0.13, 0.84, 0.02)],
            [0.04, 0.065, 0.03],
            7,
          );
          ball(t, e * 0.16, 0.06, -0.14, 0.06, 1, 7, 4);
        }
      },
      { gloss: 0.15 },
    );
    m.part(
      'icing',
      (t) => {
        for (const e of SIDES)
          pipe(
            t,
            [v(e * 0.09, 0.48, -0.04), v(e * 0.112, 0.62, -0.05), v(e * 0.126, 0.76, -0.02)],
            [0.015, 0.035, 0.012],
            5,
          );
        ball(t, 0, 0.26, -0.215, 0.025, 0.8, 6, 3);
      },
      matt,
    );
    m.part(
      'ink',
      (t) => {
        for (const e of SIDES) ball(t, e * 0.075, 0.32, -0.19, 0.028, 1.25, 7, 4);
      },
      shiny,
    );
  });
}

/** It, him, and what it does to the chairs. */
export const tuba = piece({
  id: 'in_i203_2_tuba',
  name: 'Tuba',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { chair: skin('tomato', 'Armchair') },
  build(o, m) {
    const way: [number, number, number, number][] = [
      [1.5, 2.35, 0, 0.62],
      [1.5, 1.6, 0, 0.56],
      [1.28, 0.98, 0, 0.53],
      [0.7, 0.62, 0, 0.5],
      [-0.1, 0.56, 0, 0.47],
      [-0.95, 0.66, 0, 0.44],
      [-1.55, 1.12, 0, 0.41],
      [-1.72, 1.8, 0, 0.38],
      [-1.62, 2.5, 0, 0.35],
      [-1.2, 2.98, 0, 0.32],
      [-0.6, 3.06, 0, 0.29],
      [-0.12, 2.74, 0.05, 0.26],
      [0.02, 2.15, 0.08, 0.23],
      [-0.14, 1.66, 0.05, 0.2],
      [-0.5, 1.5, 0, 0.17],
      [-0.86, 1.72, -0.12, 0.15],
      [-0.9, 2.1, -0.3, 0.13],
      [-1.3, 2.25, -0.62, 0.1],
      [-1.95, 1.8, -0.95, 0.085],
      [-2.52, 1.27, -1.05, 0.07],
    ];
    m.part(
      'pine',
      (t) => {
        soft(t, -1.9, 1.95, 0, 0.12, -0.62, 0.62, 0.04);
        for (const x of [-0.9, 0.75])
          for (const s of SIDES) soft(t, x - 0.16, x + 0.16, 0.1, 0.42, s * 0.42 - 0.1, s * 0.42 + 0.1, 0.03);
      },
      satin,
    );
    m.solid(-2.1, 2.1, -0.62, 0.62, 3);
    m.toy(
      {
        name: 'tuba',
        kind: 'once',
        secs: 5,
        sound: 'brass',
        note: -12,
        says: [
          '(OOOOOOOOMPH.) The sofa’s in the kitchen now.',
          'He asked for something small, to start on.',
          'Low C. That’s for “sea”. That’s for “see you later, wardrobe”.',
          'The rabbits only came in for the winter.',
          '(…pah.)',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.12, 0], by: 0.022, every: 0.17 }, () => {
          m.part(
            BRASS,
            (t) =>
              pipe(
                t,
                way.map(([x, y, z]) => v(x, y, z)),
                way.map((q) => q[3]),
                16,
              ),
            shiny,
          );
          m.part(
            'brass',
            (t) => {
              // Rings where it joins, three fat valves, and the stays between.
              for (const i of [1, 5, 8, 12, 15]) {
                const [a, b] = [way[i]!, way[i + 1]!];
                pipe(
                  t,
                  [
                    v(a[0], a[1], a[2]),
                    v(a[0] + (b[0] - a[0]) * 0.18, a[1] + (b[1] - a[1]) * 0.18, a[2] + (b[2] - a[2]) * 0.18),
                  ],
                  a[3] + 0.035,
                  16,
                );
              }
              for (let i = 0; i < 3; i++) drum(t, 0.85 - i * 0.36, -0.42, 1.2, 2.0, 0.14, 12, 0.02);
              soft(t, -0.05, 1.0, 1.32, 1.42, -0.5, -0.1, 0.02);
              soft(t, -0.05, 1.0, 1.78, 1.88, -0.5, -0.1, 0.02);
            },
            shiny,
          );
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 3; i++) drum(t, 0.85 - i * 0.36, -0.42, 2.14, 2.2, 0.1, 11, 0.015);
            },
            shiny,
          );
          m.part(
            'steel',
            (t) => {
              for (let i = 0; i < 3; i++)
                rod(t, v(0.85 - i * 0.36, 1.98, -0.42), v(0.85 - i * 0.36, 2.15, -0.42), 0.03, 5);
            },
            shiny,
          );
          // The bell, tipped towards the room.
          m.at({ at: [1.5, 2.3, 0], lean: -32, tip: -6 }, () => {
            m.part(
              BRASS,
              (t) =>
                lathe(
                  t,
                  [p(0.6, -0.1), p(0.68, 0.35), p(0.86, 0.72), p(1.2, 1.0), p(1.46, 1.1), p(1.5, 1.14)],
                  28,
                ),
              shiny,
            );
            m.part(
              'honey',
              (t) =>
                lathe(
                  t,
                  [
                    p(1.5, 1.14),
                    p(1.42, 1.13),
                    p(1.16, 1.03),
                    p(0.82, 0.76),
                    p(0.64, 0.4),
                    p(0.58, 0.05),
                    p(0, 0.05),
                  ],
                  28,
                ),
              { gloss: 1 },
            );
            m.part('brass', (t) => hoop(t, 0, 1.13, 0, 1.49, 0.05, 30, 6), shiny);
          });
        });
        // The family: at home between notes, and rather higher during.
        m.at({ at: [1.5, 2.3, 0], lean: -32, tip: -6 }, () => {
          (
            [
              [0.32, 0.05, 'snow', 1.1],
              [-0.34, 0.02, 'oat', 1.0],
              [0.0, -0.4, 'icing', 0.72],
            ] as const
          ).forEach(([x, z, c, s], i) =>
            m.move({ k: 'bob', way: [x * 0.5, 0.95, 0], every: 0.8, phase: i * 0.17 }, () =>
              m.at({ at: [x, 0.78 - i * 0.04, z], lean: 26 }, () => lookout(m, c, s)),
            ),
          );
          for (let i = 0; i < 5; i++)
            m.move({ k: 'ride', way: [(i % 3) - 1, 2.0, -0.6], every: 1.7, phase: i / 5 }, () =>
              appears(m, [0, 1.0, 0], () =>
                m.part(
                  (['neonyellow', 'neonpink', 'neonblue'] as const)[i % 3]!,
                  (t) => {
                    ball(t, (i - 2) * 0.2, 1.0, 0, 0.17, 0.8, 9, 5);
                    rod(t, v((i - 2) * 0.2 + 0.14, 1.0, 0), v((i - 2) * 0.2 + 0.14, 1.62, 0), 0.03, 5);
                    if (i % 2) slab(t, (i - 2) * 0.2 + 0.26, 1.52, 0, 0.28, 0.1, 0.05);
                  },
                  lit,
                ),
              ),
            );
        });
        // The player. He has to stand on the book.
        m.at({ at: [-2.72, 0.42, -1.04], deg: -78, scale: 0.68 }, () =>
          bod(m, {
            shirt: 'navy',
            skin: SKINTONES[2],
            hair: HAIRS[2],
            cut: 'curls',
            trousers: 'slate',
            left: [84, -8],
            right: [84, -8],
            head: () => {
              m.move(
                { k: 'flicker', at: [0, -0.06, -0.18], by: 0.3, rate: 1 },
                () =>
                  m.part(
                    'icing',
                    (t) => {
                      for (const s of SIDES) ball(t, s * 0.17, -0.07, -0.17, 0.115, 0.95, 9, 5);
                    },
                    { gloss: 0.4 },
                  ),
                false,
              );
              m.part(
                'tomato',
                (t) => {
                  drum(t, 0, 0, 0.16, 0.3, 0.2, 14, 0.03);
                  drum(t, 0, 0, 0.14, 0.17, 0.27, 14, 0.01);
                },
                satin,
              );
            },
          }),
        );
        // And what does not stay where it was put.
        m.move({ k: 'bob', way: [0.55, 0, -0.5], every: 5 }, () =>
          m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.36 }, () => {
            m.at({ at: [2.75, 0, -1.55], deg: 24 }, () => {
              m.part(
                o.chair,
                (t) => {
                  soft(t, -0.5, 0.5, 0.12, 0.48, -0.42, 0.4, 0.08);
                  soft(t, -0.5, 0.5, 0.3, 1.1, 0.2, 0.46, 0.1);
                  for (const s of SIDES)
                    soft(t, s * 0.5 - 0.11, s * 0.5 + 0.11, 0.12, 0.72, -0.42, 0.42, 0.09);
                },
                matt,
              );
              m.part('larch', (t) => {
                for (const s of SIDES)
                  for (const z of SIDES) drum(t, s * 0.44, z * 0.32, 0, 0.13, 0.045, 7, 0);
              });
              m.part('sunflower', (t) => soft(t, -0.24, 0.24, 0.48, 0.9, 0.02, 0.2, 0.08), matt);
            });
          }),
        );
        m.move({ k: 'bob', way: [0.25, 0, -0.7], every: 5 }, () =>
          m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.31 }, () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [1.35, 0, -1.6], by: 0.09, every: 0.31 }, () => {
              m.part(
                'larch',
                (t) => {
                  drum(t, 1.35, -1.6, 0.52, 0.58, 0.34, 16, 0.02);
                  around(3, (c, s) =>
                    rod(
                      t,
                      v(1.35 + c * 0.1, 0.54, -1.6 + s * 0.1),
                      v(1.35 + c * 0.26, 0, -1.6 + s * 0.26),
                      0.028,
                      5,
                    ),
                  );
                },
                satin,
              );
              m.part(
                'snow',
                (t) => {
                  drum(t, 1.26, -1.66, 0.58, 0.7, 0.07, 10, 0.01);
                  drum(t, 1.5, -1.52, 0.58, 0.6, 0.12, 12, 0.005);
                },
                shiny,
              );
              m.part('icing', (t) => ball(t, 1.5, 0.63, -1.52, 0.07, 0.8, 8, 4), satin);
            }),
          ),
        );
      },
    );
    m.part('tomato', (t) => soft(t, -3.0, -2.44, 0, 0.16, -1.34, -0.74, 0.02), satin);
    m.part('lagoon', (t) => soft(t, -2.98, -2.48, 0.16, 0.3, -1.3, -0.78, 0.02), satin);
    m.part('sunflower', (t) => soft(t, -2.96, -2.5, 0.3, 0.42, -1.28, -0.8, 0.02), satin);
    m.solidRound(-2.72, -1.04, 0.36, 1.4);
    m.place([-0.7, 0, -1.5], 'watch', 'stand', 180);
    m.lamp([0.2, 2.7, -1.7], 'bulb', 2, 5.5);
  },
});

/** He's teething. */
export const pram = piece({
  id: 'in_i203_2_pram',
  name: 'Trumpet in a pram',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('lagoon') },
  build(o, m) {
    m.solid(-0.75, 0.6, -0.4, 0.4, 1);
    m.toy(
      {
        name: 'baby trumpet',
        kind: 'once',
        secs: 2.6,
        sound: 'toot',
        note: 12,
        says: [
          'WAAAAH! (In B flat.)',
          'He’s teething. He wants his valve oil.',
          'He’s got his father’s bell.',
          'Shhh, shhh. Mute. MUTE. Where’s his mute?',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.2, 0], by: 0.09, every: 0.65 }, () => {
          m.part(
            o.skin,
            (t) => {
              pipe(
                t,
                [v(-0.62, 0.62, 0), v(-0.4, 0.58, 0), v(0.1, 0.56, 0), v(0.5, 0.62, 0)],
                [0.2, 0.32, 0.34, 0.24],
                12,
              );
              for (let i = 0; i < 7; i++) {
                const [a, b] = [i * 0.24, (i + 1) * 0.24];
                const q = (g: number, z: number) => v(0.16 + sin(g) * 0.46, 0.7 + cos(g) * 0.46, z * 0.36);
                facing(
                  t,
                  [q(a - 0.1, -1), q(b - 0.1, -1), q(b - 0.1, 1), q(a - 0.1, 1)],
                  [sin(a), cos(a), 0],
                );
                facing(
                  t,
                  [q(a - 0.1, -1), q(b - 0.1, -1), q(b - 0.1, 1), q(a - 0.1, 1)],
                  [-sin(a), -cos(a), 0],
                );
              }
            },
            { gloss: 0.6 },
          );
          m.part(
            'snow',
            (t) => {
              soft(t, -0.56, 0.0, 0.76, 0.92, -0.3, 0.3, 0.07);
              for (let i = 0; i < 8; i++) ball(t, 0.13, 1.16, -0.35 + i * 0.1, 0.05, 1, 6, 3);
            },
            matt,
          );
          // Himself: his bell, a bonnet round it, and a dummy.
          m.part(
            'gold',
            (t) => {
              pipe(
                t,
                [v(0.36, 0.84, 0), v(0.14, 0.94, -0.05), v(-0.02, 1.0, -0.1), v(-0.12, 1.03, -0.13)],
                [0.05, 0.06, 0.12, 0.25],
                14,
              );
            },
            shiny,
          );
          m.part('ink', (t) => pipe(t, [v(-0.12, 1.032, -0.13), v(-0.125, 1.033, -0.132)], 0.15, 12), matt);
          m.part(
            'icing',
            (t) =>
              around(12, (c, s) =>
                ball(t, -0.12 - s * 0.05, 1.03 + c * 0.27, -0.13 + s * 0.27, 0.055, 1, 6, 3),
              ),
            matt,
          );
          m.part(
            'tomato',
            (t) => {
              for (const s of SIDES) ball(t, -0.18, 0.72, -0.12 + s * 0.09, 0.075, 0.7, 7, 4);
            },
            satin,
          );
        }),
    );
    m.part(
      'chrome',
      (t) => {
        for (const s of SIDES)
          for (const x of [-0.34, 0.36])
            pipe(
              t,
              Array.from({ length: 13 }, (_, i) =>
                v(x + cos((i / 12) * TAU) * 0.17, 0.18 + sin((i / 12) * TAU) * 0.17, s * 0.3),
              ),
              0.025,
              5,
            );
        for (const s of SIDES)
          for (const x of [-0.34, 0.36])
            for (let k = 0; k < 3; k++)
              rod(
                t,
                v(x + cos(k * 1.05) * 0.16, 0.18 + sin(k * 1.05) * 0.16, s * 0.3),
                v(x - cos(k * 1.05) * 0.16, 0.18 - sin(k * 1.05) * 0.16, s * 0.3),
                0.009,
                3,
              );
        for (const s of SIDES)
          pipe(t, bend([-0.34, 0.18, s * 0.28], [0, 0.42, s * 0.28], [0.36, 0.18, s * 0.28], 4), 0.02, 5);
        for (const s of SIDES)
          pipe(t, bend([0.44, 0.62, s * 0.24], [0.8, 0.7, s * 0.24], [0.94, 1.0, s * 0.24], 4), 0.02, 5);
        rod(t, v(0.94, 1.0, -0.26), v(0.94, 1.0, 0.26), 0.032, 6);
      },
      shiny,
    );
  },
});

/** Every one of these was inside one of ours. */
export const found = piece({
  id: 'in_i203_2_found',
  name: 'Things found in tubas',
  shelf: 'work',
  zero: 'back',
  params: { skin: skin('pine') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        for (const s of SIDES) soft(t, s * 1.15 - 0.05, s * 1.15 + 0.05, 0, 1.85, -0.5, 0, 0.02);
        for (const y of [0.1, 0.72, 1.32]) soft(t, -1.15, 1.15, y, y + 0.07, -0.5, 0, 0.015);
        soft(t, -1.15, 1.15, 0, 1.85, -0.03, 0, 0.01);
        soft(t, -1.22, 1.22, 1.82, 1.9, -0.54, 0, 0.02);
      },
      satin,
    );
    m.part(
      'snow',
      (t) => {
        for (const [x, y] of [
          [-0.7, 0.75],
          [0, 0.75],
          [0.7, 0.75],
          [-0.6, 1.35],
          [0.45, 1.35],
        ] as const)
          slab(t, x, y - 0.04, -0.505, 0.24, 0.09, 0.01);
      },
      matt,
    );
    m.toy(
      {
        name: 'things found in tubas',
        kind: 'once',
        secs: 2.4,
        sound: 'meow',
        says: [
          'Umbrella, football, the other shoe, Tuesday’s trumpet, a cat.',
          'The cat won’t say how long.',
          'If you’ve lost a ham, we may have your ham.',
        ],
      },
      () => {
        m.part('tomato', (t) => ball(t, 0.72, 0.99, -0.26, 0.2, 1, 12, 7), satin);
        m.part('snow', (t) => {
          for (const [a, b] of [
            [0, 0],
            [1.1, 0.5],
            [-1.1, 0.4],
            [0.4, 1.1],
          ] as const)
            ball(
              t,
              0.72 + sin(a) * cos(b) * 0.165,
              0.99 + sin(b) * 0.165,
              -0.26 - cos(a) * cos(b) * 0.165,
              0.055,
              1,
              6,
              4,
            );
        });
        m.part(
          'navy',
          (t) => {
            // An umbrella, leaning.
            pipe(t, [v(-0.98, 0.18, -0.36), v(-0.9, 0.62, -0.3)], [0.015, 0.075], 8);
          },
          satin,
        );
        m.part('oak', (t) => pipe(t, [v(-0.92, 0.5, -0.32), v(-0.86, 0.7, -0.3)], 0.016, 5));
        m.part(
          'coral',
          (t) => {
            // The ham. It has a bone and a label.
            pipe(
              t,
              [v(-0.82, 1.52, -0.25), v(-0.62, 1.53, -0.25), v(-0.42, 1.5, -0.25)],
              [0.11, 0.17, 0.07],
              11,
            );
          },
          shiny,
        );
        m.part('ivory', (t) => {
          rod(t, v(-0.42, 1.5, -0.25), v(-0.28, 1.49, -0.25), 0.03, 6);
          for (const s of SIDES) ball(t, -0.26, 1.49 + s * 0.035, -0.25, 0.042, 1, 6, 4);
        });
        m.part(
          'sunflower',
          (t) => {
            // A wellington, and a rubber duck that didn't come from the bath.
            pipe(t, [v(0.15, 0.79, -0.2), v(0.15, 1.1, -0.2)], [0.08, 0.1], 9);
            pipe(t, [v(0.15, 0.84, -0.2), v(0.15, 0.83, -0.38)], [0.08, 0.06], 8);
            ball(t, 0.5, 0.24, -0.28, 0.13, 0.75, 9, 5);
            ball(t, 0.4, 0.37, -0.28, 0.08, 1, 8, 5);
          },
          shiny,
        );
        m.part(
          'gold',
          (t) => {
            pipe(
              t,
              [v(-0.42, 0.88, -0.26), v(-0.1, 0.88, -0.26), v(0.0, 0.88, -0.26)],
              [0.03, 0.035, 0.1],
              10,
            );
            pipe(
              t,
              Array.from({ length: 11 }, (_, i) =>
                v(-0.25 + cos((i / 10) * TAU) * 0.11, 0.86 + sin((i / 10) * TAU) * 0.055, -0.26),
              ),
              0.02,
              5,
            );
          },
          shiny,
        );
        // The cat, who looks out when you ask.
        m.move({ k: 'bob', way: [0, 0.08, -0.08], every: 1.2 }, () => {
          m.part(
            'ginger',
            (t) => {
              ball(t, 0.5, 1.5, -0.24, 0.18, 0.75, 10, 6);
              ball(t, 0.36, 1.62, -0.34, 0.125, 0.92, 10, 6);
              for (const s of SIDES) {
                facing(
                  t,
                  [
                    v(0.36 + s * 0.03, 1.71, -0.36),
                    v(0.36 + s * 0.11, 1.69, -0.36),
                    v(0.36 + s * 0.085, 1.79, -0.35),
                  ],
                  [0, 0, -1],
                );
                facing(
                  t,
                  [
                    v(0.36 + s * 0.03, 1.71, -0.36),
                    v(0.36 + s * 0.11, 1.69, -0.36),
                    v(0.36 + s * 0.085, 1.79, -0.35),
                  ],
                  [0, 0, 1],
                );
              }
            },
            matt,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of SIDES) ball(t, 0.36 + s * 0.05, 1.64, -0.45, 0.018, 1.3, 6, 3);
            },
            shiny,
          );
        });
      },
    );
    m.solid(-1.2, 1.2, -0.54, 0, 1.9);
    m.place([-0.5, 0, -1.15], 'work', 'work', 180);
  },
});

/** Every new one is rinsed. Then it can't stop. */
export const bubbles = piece({
  id: 'in_i203_2_bubbles',
  name: 'Tuba in the bath',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato', 'Tub') },
  build(o, m) {
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [p(0.6, 0), p(0.66, 0.05), p(0.78, 0.5), p(0.84, 0.54), p(0.78, 0.55), p(0.72, 0.42), p(0, 0.42)],
          22,
        ),
      shiny,
    );
    m.solidRound(0, 0, 0.84, 1.2);
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 18; i++) {
          const a = i * 2.4;
          const r = 0.68 * Math.sqrt((i + 0.5) / 18);
          ball(t, cos(a) * r, 0.5 + (i % 3) * 0.03, sin(a) * r, 0.11 + (i % 4) * 0.02, 0.85, 7, 4);
        }
      },
      { gloss: 0.5 },
    );
    m.part(
      'gold',
      (t) => {
        pipe(
          t,
          [v(-0.3, 0.45, 0), v(-0.36, 0.9, 0), v(-0.1, 1.18, 0), v(0.2, 1.0, 0), v(0.24, 0.5, 0)],
          [0.09, 0.09, 0.1, 0.12, 0.14],
          11,
        );
        pipe(
          t,
          [v(0.1, 0.5, 0.1), v(0.16, 1.0, 0.08), v(0.22, 1.3, 0.04), v(0.3, 1.5, 0.0)],
          [0.13, 0.17, 0.26, 0.42],
          18,
        );
      },
      shiny,
    );
    m.part('ink', (t) => pipe(t, [v(0.3, 1.502, 0), v(0.302, 1.507, 0)], 0.34, 16), matt);
    m.toy(
      {
        name: 'tuba in the bath',
        kind: 'once',
        secs: 5,
        sound: 'bubbles',
        says: [
          'It’s a waltz. In bubbles. Pop pop pop, pop pop pop.',
          'Behind the ears. It’s ALL ears.',
          'We used the good shampoo. It sings higher.',
        ],
      },
      () => {
        for (let i = 0; i < 7; i++)
          m.move(
            {
              k: 'ride',
              way: [((i * 3) % 5) * 0.18 - 0.3, 1.9, -0.3 + (i % 3) * 0.2],
              every: 2.4,
              phase: i / 7,
            },
            () =>
              appears(m, [0.3, 1.55, 0], () => {
                m.part(
                  (['ice', 'icing', 'pool'] as const)[i % 3]!,
                  (t) => ball(t, 0.3 + (i % 2) * 0.1, 1.6, 0, 0.11 + (i % 3) * 0.04, 1, 10, 6),
                  glass,
                );
                m.part('snow', (t) => ball(t, 0.27 + (i % 2) * 0.1, 1.66, -0.08, 0.025, 1, 5, 3), {
                  gloss: 1,
                  casts: false,
                });
              }),
          );
        m.at({ at: [-1.05, 0, 0.05], deg: -86 }, () =>
          bod(m, {
            shirt: 'white',
            skin: SKINTONES[5],
            hair: HAIRS[1],
            cut: 'bun',
            wear: 'overalls',
            left: [74, 4],
            right: [86, -4],
            waves: { arm: 'right', by: 0.4, every: 0.5 },
            holds: {
              right: () => {
                m.part('larch', (t) => rod(t, v(0, 0.05, 0), v(0, -0.3, -0.02), 0.022, 5));
                m.part('snow', (t) => bx(t, 0, -0.36, -0.03, 0.09, 0.14, 0.08, 0.02), matt);
              },
            },
          }),
        );
      },
    );
    m.solidRound(-1.05, 0.05, 0.26, 1.6);
  },
});

/** It's the velvet. */
export const asleepIn = piece({
  id: 'in_i203_2_case',
  name: 'Tuba case, taken',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('navy') },
  build(o, m) {
    const line = (k: number, y: number) =>
      Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * TAU;
        const fat = 0.5 + 0.2 * cos(a);
        return v(cos(a) * 1.05 * k, y, sin(a) * fat * k);
      });
    m.part(
      o.skin,
      (t) => {
        const [a, b] = [line(1, 0), line(1, 0.34)];
        a.forEach((_, i) =>
          facing(t, [a[i]!, a[(i + 1) % 22]!, b[(i + 1) % 22]!, b[i]!], [a[i]![0], 0, a[i]![2]]),
        );
        const c = line(0.9, 0.34);
        b.forEach((_, i) => facing(t, [b[i]!, b[(i + 1) % 22]!, c[(i + 1) % 22]!, c[i]!], [0, 1, 0]));
      },
      { gloss: 0.4, crease: 50 },
    );
    m.part(
      'poppy',
      (t) => {
        facing(t, line(0.9, 0.16), [0, 1, 0]);
        const [a, b] = [line(0.9, 0.16), line(0.9, 0.34)];
        a.forEach((_, i) =>
          facing(t, [a[i]!, a[(i + 1) % 22]!, b[(i + 1) % 22]!, b[i]!], [-a[i]![0], 0, -a[i]![2]]),
        );
      },
      matt,
    );
    // The lid, up behind.
    m.at({ at: [0, 0.34, 0.5], lean: -80 }, () => {
      const lid = (y: number, k: number) => line(k, y).map(([x, , z]) => v(x, y, z + 0.52));
      m.part(
        o.skin,
        (t) => {
          facing(t, lid(-0.1, 1), [0, -1, 0]);
          const [a, b] = [lid(-0.1, 1), lid(0.04, 1)];
          a.forEach((_, i) =>
            facing(t, [a[i]!, a[(i + 1) % 22]!, b[(i + 1) % 22]!, b[i]!], [a[i]![0], 0, a[i]![2] - 0.52]),
          );
        },
        { gloss: 0.4, crease: 50 },
      );
      m.part('poppy', (t) => facing(t, lid(0.04, 0.99), [0, 1, 0]), matt);
    });
    m.solid(-1.05, 1.05, -0.62, 0.75, 1.2);
    m.toy(
      {
        name: 'somebody in a tuba case',
        kind: 'once',
        secs: 3,
        sound: 'hum',
        says: [
          'It’s the velvet. Try the velvet.',
          'He’s been posted twice. He came back rested.',
          '(Zzzz-oomph. Zzzz-pah.)',
        ],
      },
      () =>
        m.move(
          { k: 'flicker', at: [0, 0.2, 0], by: 0.05, rate: 0.35 },
          () =>
            m.at({ at: [-0.88, 0.33, 0], tip: -90 }, () =>
              m.at({ deg: -90 }, () =>
                bod(m, {
                  shirt: 'sunflower',
                  skin: SKINTONES[1],
                  hair: HAIRS[1],
                  cut: 'short',
                  trousers: 'lagoon',
                  left: [30, 6],
                  right: [30, 6],
                  asleep: true,
                }),
              ),
            ),
          false,
        ),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I203-2',
  name: 'Tuba works',
  w: 12.4,
  d: 8,
  h: 4.2,
  floor: 'boards',
  paper: 'brick',
  paint: {
    wall: 'redbrick',
    wall2: 'pine',
    trim: 'sunflower',
    floor: 'pine',
    floor2: 'pine',
    one: 'sunflower',
    two: 'tomato',
    three: 'lagoon',
    wood: 'larch',
  },
  dim: 0.12,
  says: [
    'PARDON?',
    'We used to make flutes. Nobody noticed.',
    'It’s not loud. It’s near.',
    'Where’s the table? Oh, it’s that note.',
    'He practises at home. He hasn’t got a home. He’s got a view.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.4, w: 1.6, h: 2.3, c: 'tomato' },
    { kind: 'window', wall: 'back', along: 4.5, w: 1.9, h: 1.7, up: 1.8, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'left', along: -0.2, w: 2.3, h: 1.7, up: 1.8, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'front', along: 4.2, w: 1.8, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'front', along: -4, w: 1.8, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i203_2_tuba', at: [0.6, 0, 2.6] },
    { p: 'in_i203_2_found', wall: ['left', 1.4] },
    { p: 'in_i203_2_pram', at: [-0.7, 0, -1.2], deg: -52 },
    { p: 'in_i203_2_bubbles', at: [-4.2, 0, -0.8], deg: -12 },
    { p: 'in_i203_2_case', at: [3.9, 0, -2.0], deg: 16 },
    { p: 'in_w2_lunch', at: [-1.9, 0, -3.0], deg: -16, o: { skin: 'two' } },
    { p: 'in_w2_lamp', at: [-3.6, 0, -0.9], o: { drop: 1.1, skin: 'sunflower' } },
    { p: 'in_w2_lamp', at: [3.2, 0, -1.6], o: { drop: 1.1, skin: 'sunflower' } },
    { p: 'in_doormat', at: [0.4, 0, -3.65], o: { w: 1.4 } },
  ],
};
export default room;
