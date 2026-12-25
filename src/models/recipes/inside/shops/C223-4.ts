import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, board, cos, drum, facing, lathe, p, pipe, sin, soft, v } from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import {
  TAU,
  appears,
  around,
  bx,
  egg,
  facing2,
  folk,
  lit,
  matt,
  plate,
  rod,
  satin,
  shell,
  shiny,
  splat,
} from './_tall';

/** The hourglass tower: it is always nearly time. The sand comes through the ceiling, and lunch is when it stops. */

/** A meerkat in office clothes. */
function meerkat(
  m: RoomMaker,
  o: { tie?: string; arms?: 'down' | 'front' | 'up'; hat?: boolean } = {},
): void {
  folk(m, {
    c: 'sand',
    belly: 'cream',
    ear: 'small',
    inner: 'cocoa',
    muzzle: 'cream',
    fat: 0.86,
    arms: o.arms ?? 'down',
    head: () => {
      m.part(
        'cocoa',
        (t) => {
          for (const s of [-1, 1]) egg(t, s * 0.085, 0.045, -0.13, 0.062, 0.062, 0.06, 8, 5);
        },
        matt,
      );
      m.part(
        'snow',
        (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.083, 0.058, -0.192, 0.016, 1, 6, 4);
        },
        shiny,
      );
      if (o.hat)
        m.part(
          'sunflower',
          (t) => {
            lathe(
              t,
              [p(0.12, 0.13), p(0.3, 0.14), p(0.31, 0.155), p(0.13, 0.18), p(0.12, 0.27), p(0, 0.3)],
              15,
            );
          },
          matt,
        );
    },
    body: () => {
      if (!o.tie) return;
      m.part('snow', (t) => lathe(t, [p(0.185, 0.2), p(0.178, 0.33), p(0.12, 0.49)], 12), matt);
      m.part('navy', (t) => lathe(t, [p(0.18, 0.09), p(0.19, 0.2)], 12), matt);
      m.part(
        o.tie,
        (t) =>
          board(
            t,
            [p(-0.022, 0.47), p(0.022, 0.47), p(0.045, 0.26), p(0, 0.2), p(-0.045, 0.26)],
            -0.215,
            0.02,
            0.005,
          ),
        satin,
      );
    },
  });
}

/** The great glass: its sand, its neck, and the heap you are standing by. Turn it, and everything goes back up. */
export const glass = piece({
  id: 'in_c223_4_glass',
  name: 'Great hourglass',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.75, 1, 2.4, 0.05), h: size('Up to the ceiling', 4.3, 3, 6, 0.1) },
  build(o, m) {
    const [r, h] = [o.r, o.h];
    const neck = h * 0.58;
    // The rim of the bottom glass, let into the floor.
    m.part(
      'gold',
      (t) => {
        lathe(t, [p(r + 0.22, 0), p(r + 0.24, 0.09), p(r + 0.12, 0.13), p(r + 0.06, 0.02)], 32);
        lathe(
          t,
          [p(0.12, neck - 0.13), p(0.25, neck - 0.08), p(0.25, neck + 0.08), p(0.12, neck + 0.13)],
          16,
        );
        lathe(t, [p(1.16, h - 0.24), p(1.28, h - 0.16), p(1.16, h - 0.08)], 24);
        around(
          3,
          (c, s) =>
            pipe(
              t,
              [
                v(c * 0.24, neck, s * 0.24),
                v(c * 0.75, neck + 0.55, s * 0.75),
                v(c * 1.2, h - 0.16, s * 1.2),
              ],
              0.035,
              6,
            ),
          0.52,
          0.52 + TAU,
        );
      },
      shiny,
    );
    // The top glass, and what is left in it.
    m.part(
      'ice',
      (t) =>
        shell(
          t,
          [
            p(0.13, neck + 0.06),
            p(0.34, neck + 0.28),
            p(0.8, neck + 0.7),
            p(1.08, h - 0.45),
            p(1.16, h - 0.16),
          ],
          24,
        ),
      { clear: true, gloss: 1, casts: false, crease: 80 },
    );
    m.part(
      'honey',
      (t) =>
        lathe(
          t,
          [
            p(0.02, neck - 0.1),
            p(0.11, neck + 0.06),
            p(0.32, neck + 0.28),
            p(0.72, neck + 0.65),
            p(0.6, neck + 0.66),
            p(0, neck + 0.42),
          ],
          20,
        ),
      { gloss: 0.1, casts: false },
    );
    m.toy(
      { name: 'collar lights', sound: 'click', dusk: true, says: ['So we can see how late it is.'] },
      () => {
        m.part(
          'bulb',
          (t) => around(9, (c, s) => ball(t, c * 0.27, neck - 0.02, s * 0.27, 0.05, 1, 7, 4)),
          lit,
        );
        m.lamp([0, neck - 0.15, -0.5], 'bulb', 1.9, 4.6);
      },
    );
    // Sand, always coming down.
    m.part('honey+', (t) => drum(t, 0, 0, 1.2, neck, 0.05, 8, 0.01), { gloss: 0.1, casts: false });
    for (let i = 0; i < 4; i++)
      m.move({ k: 'ride', way: [0, -(neck - 1.4), 0], every: 1.3, phase: i / 4 }, () =>
        m.part('honey', (t) => egg(t, (i % 2 ? 1 : -1) * 0.02, neck - 0.06, 0, 0.055, 0.12, 0.055, 7, 5), {
          gloss: 0.1,
          casts: false,
        }),
      );
    m.toy(
      {
        name: 'hourglass',
        kind: 'once',
        secs: 5,
        sound: 'whirr',
        says: [
          'And… turn! Everybody hold on to something. Not that.',
          'That’s an hour back. Same hour. Different sandwich.',
          'We’ve been doing Tuesday since breakfast.',
          'It’s only sand. It’s in everything, but it’s only sand.',
        ],
      },
      () => {
        // The heap goes down, and up the middle, thicker than it came.
        m.move({ k: 'open', way: [0, -0.86, 0] }, () => {
          m.part(
            'honey',
            (t) => {
              lathe(
                t,
                [
                  p(r, 0.012),
                  p(r * 0.88, 0.14),
                  p(r * 0.58, 0.66),
                  p(r * 0.3, 1.16),
                  p(r * 0.13, 1.4),
                  p(0, 1.46),
                ],
                26,
              );
              for (const [a, k, s] of [
                [0.4, 0.8, 0.3],
                [2.6, 0.84, 0.24],
                [4.4, 0.76, 0.34],
              ] as const)
                egg(t, cos(a) * r * k, 0.1, sin(a) * r * k, s, s * 0.55, s, 10, 5);
            },
            { gloss: 0.05, crease: 24 },
          );
          m.part(
            'honey-',
            (t) => {
              for (let i = 0; i < 9; i++) {
                const a = i * 0.7 + 3.4;
                egg(t, cos(a) * r * 0.62, 0.62, sin(a) * r * 0.62, 0.11, 0.02, 0.05, 6, 3);
              }
            },
            { gloss: 0, casts: false },
          );
        });
        appears(m, [0, 0.5, 0], () => {
          m.part(
            'honey',
            (t) => lathe(t, [p(0.5, 0.1), p(0.2, 0.55), p(0.12, 1.2), p(0.12, neck - 0.05)], 12),
            { gloss: 0.1, casts: false },
          );
        });
        for (let i = 0; i < 5; i++)
          m.move(
            {
              k: 'flicker',
              at: [cos(i * 1.3) * 0.13, 0.8, sin(i * 1.3) * 0.13],
              by: 0.1,
              rate: 0.7 + i * 0.09,
              rise: 1.4,
            },
            () =>
              m.part(
                'honey+',
                (t) => egg(t, cos(i * 1.3) * 0.13, 0.8, sin(i * 1.3) * 0.13, 0.09, 0.15, 0.09, 7, 5),
                { gloss: 0.1, casts: false },
              ),
          );
        // And the bucket, the spade and the castle.
        m.move({ k: 'open', way: [0.1, 1.45, 0] }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0.8, 0.8, -0.75], by: 0.5, every: 1.7 }, () => {
            m.at({ at: [0.72, 0.5, -0.8], tip: -14, lean: -8 }, () => {
              m.part(
                'tomato',
                (t) =>
                  lathe(
                    t,
                    [p(0, 0), p(0.13, 0), p(0.19, 0.27), p(0.205, 0.28), p(0.17, 0.27), p(0.12, 0.04)],
                    14,
                  ),
                shiny,
              );
              m.part(
                'sunflower',
                (t) =>
                  pipe(
                    t,
                    Array.from({ length: 9 }, (_, i) =>
                      v(cos((i / 8) * Math.PI) * 0.19, 0.27 + sin((i / 8) * Math.PI) * 0.17, 0),
                    ),
                    0.015,
                    5,
                  ),
                shiny,
              );
            });
          }),
        );
        m.move({ k: 'open', way: [-0.2, 1.2, 0] }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.35, 0.9, -0.85], by: 0.7, every: 1.3 }, () =>
            m.at({ at: [-0.35, 0.66, -0.8], tip: 16, lean: 10 }, () => {
              m.part(
                'lagoon',
                (t) => {
                  rod(t, v(0, 0.2, 0), v(0, 0.62, 0), 0.02, 6);
                  bx(t, 0, 0.6, 0, 0.17, 0.035, 0.035, 0.01);
                  soft(t, -0.09, 0.09, -0.06, 0.22, -0.012, 0.012, 0.01);
                },
                shiny,
              );
            }),
          ),
        );
        m.move({ k: 'open', way: [0, 1.7, 0.2] }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [-1.05, 0.4, -0.6], by: 0.35, every: 0.9 }, () =>
            m.at({ at: [-1.05, 0.42, -0.68], deg: 26 }, () => {
              // A crab, who had only just sat down.
              m.part(
                'coral',
                (t) => {
                  egg(t, 0, 0.08, 0, 0.15, 0.075, 0.1, 11, 6);
                  for (const s of [-1, 1]) {
                    for (const z of [-0.05, 0.02, 0.09])
                      pipe(
                        t,
                        [v(s * 0.11, 0.07, z), v(s * 0.2, 0.1, z), v(s * 0.24, 0.0, z * 1.4)],
                        0.016,
                        4,
                      );
                    pipe(
                      t,
                      [v(s * 0.11, 0.09, -0.05), v(s * 0.22, 0.13, -0.12), v(s * 0.17, 0.2, -0.16)],
                      [0.022, 0.025, 0.02],
                      5,
                    );
                    egg(t, s * 0.15, 0.25, -0.17, 0.05, 0.062, 0.03, 8, 5);
                    rod(t, v(s * 0.05, 0.13, -0.05), v(s * 0.05, 0.2, -0.06), 0.011, 4);
                  }
                },
                satin,
              );
              m.part(
                'snow',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.05, 0.215, -0.065, 0.026, 1, 7, 4);
                },
                shiny,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.05, 0.215, -0.087, 0.012, 1, 5, 3);
                },
                shiny,
              );
            }),
          ),
        );
      },
    );
    m.solidRound(0, 0, r * 0.8, 1);
    m.place([-0.55, 0, -r - 0.75], 'watch', 'stand', 168);
  },
});

/** Three of the staff, who come up to see who it is. */
export const staff = piece({
  id: 'in_c223_4_staff',
  name: 'Meerkats in a drift',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'accounts',
        kind: 'once',
        secs: 2.6,
        sound: 'pop',
        says: [
          'Meeting? Meeting! Meeting?',
          'That’s Accounts. They’re down there all day.',
          '“Is it five?” “No.” “Is it five now?”',
        ],
      },
      () => {
        for (const [x, z, e, h] of [
          [-0.5, 0.1, 0.9, 0],
          [0.08, 0.2, 0.75, 1],
          [0.58, 0.0, 1.05, 0],
        ] as const)
          m.move({ k: 'bob', way: [0, 0.62, 0], every: e }, () =>
            m.at({ at: [x, -0.4, z], deg: x * -26, scale: 1.1 }, () =>
              meerkat(m, { tie: ['tomato', 'lagoon', 'sunflower'][Math.round(x + 1)]!, hat: !!h }),
            ),
          );
      },
    );
    m.part(
      'honey',
      (t) => {
        lathe(t, [p(1.05, 0.01), p(0.86, 0.12), p(0.5, 0.25), p(0, 0.29)], 22);
        for (const x of [-0.5, 0.08, 0.58])
          lathe(t, [p(0.36, 0.14), p(0.27, 0.34), p(0.17, 0.36)], 13, x, 0.1);
      },
      { gloss: 0.05, crease: 70 },
    );
    m.solidRound(0, 0, 0.8, 0.4);
  },
});

/** The manager. His trousers are rolled up. He has a plan, and it is a moat. */
export const manager = piece({
  id: 'in_c223_4_manager',
  name: 'Manager with a sandcastle',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part('honey', (t) => splat(t, 0, 0.012, 0, 0.85, 4), { crease: 0, casts: false, gloss: 0 });
    m.toy(
      {
        name: 'manager',
        sound: 'thump',
        says: [
          'Pat pat. This is the new head office.',
          '“We’re moving in on Friday. If it doesn’t rain.”',
          '“The moat’s for people with quick questions.”',
        ],
      },
      () => {
        m.at({ at: [-0.42, 0, 0.1], deg: -50, scale: 1.35 }, () =>
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.1, 0], by: 0.17, every: 0.8 }, () => {
            meerkat(m, { tie: 'tomato', arms: 'front' });
            m.at({ at: [0, 0.3, -0.42], lean: 60 }, () => {
              m.part(
                'tomato',
                (t) => {
                  rod(t, v(0, 0, 0), v(0, 0.3, 0), 0.02, 5);
                  soft(t, -0.075, 0.075, -0.24, 0.02, -0.012, 0.012, 0.01);
                },
                shiny,
              );
            });
          }),
        );
        // The flag goes up while he works.
        m.move({ k: 'open', way: [0, 0.3, 0] }, () => {
          m.part('birch', (t) => rod(t, v(0.45, 0.6, -0.05), v(0.45, 1.05, -0.05), 0.012, 4), matt);
          m.part(
            'tomato',
            (t) => facing2(t, [v(0.45, 1.05, -0.05), v(0.72, 0.96, -0.05), v(0.45, 0.86, -0.05)]),
            matt,
          );
        });
      },
    );
    m.part(
      'honey+',
      (t) => {
        drum(t, 0.45, -0.05, 0, 0.42, 0.36, 18, 0.03, 0.31);
        drum(t, 0.45, -0.05, 0.4, 0.78, 0.17, 12, 0.02, 0.13);
        around(
          4,
          (c, s) => {
            drum(t, 0.45 + c * 0.32, -0.05 + s * 0.32, 0, 0.56, 0.13, 10, 0.02, 0.1);
            around(4, (a, b) =>
              bx(t, 0.45 + c * 0.32 + a * 0.075, 0.54, -0.05 + s * 0.32 + b * 0.075, 0.05, 0.06, 0.05, 0.008),
            );
          },
          0.78,
          0.78 + TAU,
        );
        around(5, (a, b) => bx(t, 0.45 + a * 0.1, 0.76, -0.05 + b * 0.1, 0.06, 0.07, 0.06, 0.008));
      },
      { gloss: 0.05 },
    );
    m.part(
      'cocoa',
      (t) => board(t, [p(0.37, 0), p(0.53, 0), p(0.53, 0.15), p(0.45, 0.24), p(0.37, 0.15)], -0.42, 0.03),
      matt,
    );
    m.part(
      'snow',
      (t) => {
        for (const [x, y] of [
          [0.26, 0.26],
          [0.64, 0.26],
          [0.45, 0.6],
        ] as const)
          egg(t, x, y, y > 0.5 ? -0.21 : -0.38, 0.04, 0.035, 0.02, 7, 4);
      },
      matt,
    );
    m.solidRound(-0.42, 0.1, 0.3, 1.2);
    m.solidRound(0.45, -0.05, 0.5, 0.8);
  },
});

/** A desk the sand has got as far as, with an umbrella, because you do get used to it. */
export const desk = piece({
  id: 'in_c223_4_desk',
  name: 'Desk on the beach',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('teal'), shade: skin('tomato') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0.68, 0, 1.6, 0.08, 0.78, 0.03);
        for (const s of [-1, 1]) bx(t, s * 0.62, 0, 0, 0.3, 0.7, 0.68, 0.03);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1])
          for (const y of [0.2, 0.42, 0.6]) bx(t, s * 0.62, y, -0.35, 0.12, 0.025, 0.02, 0.006);
      },
      shiny,
    );
    m.part(
      'honey',
      (t) => {
        egg(t, 0.75, 0, -0.1, 0.55, 0.36, 0.6, 13, 7);
        egg(t, 0.2, 0, 0.45, 0.4, 0.18, 0.35, 11, 5);
        egg(t, 0.5, 0.76, 0.12, 0.2, 0.07, 0.17, 10, 5);
      },
      { gloss: 0.05 },
    );
    m.at({ at: [-0.05, 0.76, 0.02], deg: 180, scale: 1.45 }, () => good(m, 'screens', 1));
    m.at({ at: [-0.6, 0.76, -0.1], scale: 1.6 }, () => good(m, 'hourglasses', 0));
    // The umbrella, stuck in the heap.
    m.at({ at: [0.92, 0.1, 0.22], tip: 10 }, () => {
      m.part('snow', (t) => rod(t, v(0, 0, 0), v(0, 2.0, 0), 0.028, 6), satin);
      for (const q of [0, 1])
        m.part(
          q ? 'snow' : o.shade,
          (t) => {
            for (let i = q; i < 10; i += 2) {
              const at = (j: number, k: number): [number, number, number] => {
                const a = (j / 10) * TAU;
                return [cos(a) * k * 0.92, 2.08 - k * k * 0.36, sin(a) * k * 0.92];
              };
              facing2(t, [at(i, 0), at(i, 0.55), at(i + 1, 0.55)]);
              facing2(t, [at(i, 0.55), at(i, 1), at(i + 1, 1), at(i + 1, 0.55)]);
            }
          },
          matt,
        );
    });
    m.part(
      'sunflower',
      (t) => {
        drum(t, -0.15, 0.78, 0.34, 0.45, 0.25, 14, 0.03);
        drum(t, -0.15, 0.78, 0, 0.36, 0.18, 12, 0.02, 0.1);
      },
      satin,
    );
    m.solid(-0.8, 0.85, -0.4, 0.42, 1);
    m.place([-0.15, 0, 0.78], 'desk', 'sit', 0);
  },
});

/** A deckchair in stripes. */
export const deck = piece({
  id: 'in_c223_4_deckchair',
  name: 'Deckchair',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('lagoon') },
  build(o, m) {
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * 0.33, 0.02, -0.42), v(s * 0.33, 1.02, 0.52), 0.026, 5);
          rod(t, v(s * 0.3, 0.02, 0.48), v(s * 0.3, 0.52, -0.42), 0.026, 5);
        }
        for (const [y, z] of [
          [1.02, 0.52],
          [0.52, -0.42],
          [0.04, 0.48],
        ] as const)
          rod(t, v(-0.35, y, z), v(0.35, y, z), 0.026, 5);
      },
      satin,
    );
    const line = [
      v(0, 1.02, 0.5),
      v(0, 0.72, 0.4),
      v(0, 0.46, 0.2),
      v(0, 0.38, -0.08),
      v(0, 0.44, -0.3),
      v(0, 0.52, -0.42),
    ];
    for (const q of [0, 1])
      m.part(
        q ? 'snow' : o.skin,
        (t) => {
          for (let k = q; k < 5; k += 2)
            for (let i = 0; i + 1 < line.length; i++) {
              const [a, b] = [line[i]!, line[i + 1]!];
              const [x0, x1] = [-0.29 + k * 0.116, -0.29 + (k + 1) * 0.116];
              facing2(t, [v(x0, a[1], a[2]), v(x1, a[1], a[2]), v(x1, b[1], b[2]), v(x0, b[1], b[2])]);
            }
        },
        { gloss: 0, crease: 60 },
      );
    m.solid(-0.35, 0.35, -0.42, 0.5, 0.9);
    m.place([0, 0, 0], 'rest', 'sit', 0);
  },
});

/** A gold egg timer on the wall with a lamp in each end. */
export const timer = piece({
  id: 'in_c223_4_timer',
  name: 'Hourglass lamp',
  shelf: 'lights',
  zero: 'wall',
  params: { s: size('Size', 1, 0.5, 1.8, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      const z = -0.24;
      m.part(
        'gold',
        (t) => {
          for (const y of [-0.42, 0.38]) drum(t, 0, z, y, y + 0.05, 0.2, 16, 0.012);
          for (const s of [-1, 1]) rod(t, v(s * 0.16, -0.38, z), v(s * 0.16, 0.4, z), 0.016, 5);
          bx(t, 0, -0.06, -0.11, 0.07, 0.12, 0.22, 0.02);
        },
        shiny,
      );
      m.toy(
        {
          name: 'hourglass lamp',
          sound: 'click',
          dusk: true,
          says: ['That one’s for eggs.', 'Three minutes. It’s been three minutes for years.'],
        },
        () => {
          m.part(
            'bulb',
            (t) =>
              lathe(
                t,
                [
                  p(0, -0.37),
                  p(0.13, -0.36),
                  p(0.14, -0.24),
                  p(0.025, 0),
                  p(0.14, 0.24),
                  p(0.13, 0.36),
                  p(0, 0.37),
                ],
                14,
                0,
                z,
              ),
            { glow: 0.85, casts: false },
          );
          m.lamp([0, 0, -0.6], 'bulb', 1.6, 4.6);
        },
      );
    });
  },
});

/** The clock. There is only one hand, and it says "sand". */
export const dial = piece({
  id: 'in_c223_4_dial',
  name: 'Clock without a clue',
  shelf: 'walls',
  zero: 'wall',
  params: {},
  build(_o, m) {
    m.part('gold', (t) => plate(t, 0, 0, 0, 0.62, 0.08, 28), shiny);
    m.part('ivory', (t) => plate(t, 0, 0, -0.07, 0.53, 0.02, 26), satin);
    m.part(
      'teal',
      (t) => {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          ball(t, cos(a) * 0.43, sin(a) * 0.43, -0.095, i % 3 ? 0.026 : 0.045, 1, 6, 4);
        }
      },
      satin,
    );
    m.toy(
      {
        name: 'clock',
        kind: 'once',
        secs: 3,
        sound: 'clunk',
        says: [
          'It says ten past sand.',
          'It’s right about twice a week.',
          'Is it lunch? It’s nearly nearly lunch.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: -0.8 }, () =>
          m.part(
            'tomato',
            (t) =>
              board(
                t,
                [p(-0.03, -0.1), p(0.03, -0.1), p(0.045, 0.24), p(0, 0.38), p(-0.045, 0.24)],
                -0.125,
                0.02,
                0.006,
              ),
            satin,
          ),
        );
      },
    );
    m.part('gold', (t) => plate(t, 0, 0, -0.12, 0.06, 0.03, 12), shiny);
    m.part(
      'bulb',
      (t) => facing(t, [v(0, 0, -0.001), v(0.001, 0, -0.001), v(0, 0.001, -0.001)], [0, 0, -1]),
      lit,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C223-4',
  name: 'Hourglass tower',
  w: 10.6,
  d: 9,
  h: 4.3,
  shape: 'round',
  floor: 'boards',
  paper: 'half',
  paint: {
    floor: 'birch',
    floor2: 'larch',
    wall: 'ivory',
    wall2: 'teal',
    trim: 'gold',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
    metal: 'gold',
    wood: 'larch',
  },
  dim: 0.24,
  says: [
    'I’ve got sand in my stapler.',
    'We break at half past sand.',
    'Shoes off. It’s that or carry it home.',
    'It’s a deadline. You can see it. It’s up to my knees.',
    'There’s a crab in the in-tray.',
    'Has anybody seen the photocopier? It was there on Monday.',
  ],
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.7, h: 2.6, top: 'arch', glass: true, c: 'teal' },
    { kind: 'window', wall: 9, along: 0, w: 1.3, h: 1.7, up: 1.4, top: 'arch' },
    { kind: 'window', wall: 11, along: 0, w: 1.3, h: 1.7, up: 1.4, top: 'arch' },
    { kind: 'window', wall: 5, along: 0, w: 1.3, h: 1.7, up: 1.4, top: 'arch' },
    { kind: 'window', wall: 3, along: 0, w: 1.3, h: 1.7, up: 1.4, top: 'arch' },
  ],
  pieces: [
    { p: 'in_c223_4_glass', at: [0.1, 0, 0.75] },
    { p: 'in_c223_4_staff', at: [2.95, 0, 1.75], deg: -30 },
    { p: 'in_c223_4_manager', at: [2.5, 0, -1.7], deg: -16 },
    { p: 'in_c223_4_desk', at: [-2.9, 0, -0.75], deg: 32 },
    { p: 'in_c223_4_deckchair', at: [-2.75, 0, 1.9], deg: 26 },
    { p: 'in_c223_4_deckchair', at: [-3.7, 0, 1.15], deg: 48, o: { skin: 'tomato' } },
    { p: 'in_c223_4_dial', wall: [7, 0, 3.1] },
    { p: 'in_c223_4_timer', wall: [8, 0.2, 2.2] },
    { p: 'in_c223_4_timer', wall: [6, -0.2, 2.2] },
    { p: 'in_c223_4_timer', wall: [10, 0, 2.2] },
    { p: 'in_c223_4_timer', wall: [4, 0, 2.2] },
    { p: 'in_doormat', at: [0, 0, -3.85], o: { w: 1.5, skin: 'teal' } },
  ],
};
export default room;
