import { piece, skin } from '../../../../inside/furniture';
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
  star,
  v,
} from '../../../../inside/shapes';
import {
  appears,
  around,
  bx,
  disc,
  flat,
  lit,
  matt,
  rod,
  satin,
  shiny,
  SIDES,
  slab,
  TAU,
} from './_works-two';

/** The rocket works: five, four, three, tea. It has never got as far as two. */

/** The rocket, its button, and what the countdown is really for. */
export const rocket = piece({
  id: 'in_i123_2_rocket',
  name: 'Rocket, about to go',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('white'), fin: skin('tomato', 'Fins') },
  build(o, m) {
    const R = 0.98;
    // What it stands on.
    m.part('slate', (t) => drum(t, 0, 0, 0, 0.16, 1.85, 28, 0.04), satin);
    m.part(
      'sunflower',
      (t) => {
        for (let i = 0; i < 28; i += 2) {
          const [a, b] = [(i / 28) * TAU, ((i + 1) / 28) * TAU];
          facing(
            t,
            [
              v(cos(a) * 1.8, 0.166, sin(a) * 1.8),
              v(cos(b) * 1.8, 0.166, sin(b) * 1.8),
              v(cos(b) * 1.6, 0.166, sin(b) * 1.6),
              v(cos(a) * 1.6, 0.166, sin(a) * 1.6),
            ],
            [0, 1, 0],
          );
        }
      },
      flat,
    );
    for (const deg of [0, 45]) m.at({ deg }, () => m.step(-1.3, 1.3, -1.3, 1.3, 0.16));
    m.solidRound(0, 0, 1.05, 3);
    const at = 0.62;
    m.toy(
      {
        name: 'big red button',
        kind: 'once',
        secs: 10,
        sound: 'alarm',
        says: [
          'Five. Four. Three. Tea!',
          'All systems — oh, is that the kettle?',
          'We’ve never got as far as two.',
          'Mission control: milk and one, please.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.2, 0], by: 0.008, every: 0.12 }, () => {
          // The hull, in one line from tail to tip, with a door cut in the paint.
          m.part(
            o.skin,
            (t) =>
              lathe(
                t,
                [
                  p(0.55, at - 0.12),
                  p(0.72, at),
                  p(R * 0.94, at + 0.7),
                  p(R, at + 1.5),
                  p(R * 0.93, at + 2.4),
                  p(R * 0.74, at + 3.1),
                ],
                24,
              ),
            shiny,
          );
          m.part(
            o.fin,
            (t) =>
              lathe(
                t,
                [p(R * 0.745, at + 3.08), p(R * 0.5, at + 3.6), p(R * 0.2, at + 4.05), p(0, at + 4.2)],
                24,
              ),
            shiny,
          );
          m.part(
            'marigold',
            (t) => {
              hoop(t, 0, at + 3.08, 0, R * 0.745, 0.05, 24, 5);
              hoop(t, 0, at + 0.08, 0, R * 0.75, 0.05, 24, 5);
            },
            shiny,
          );
          m.part(
            o.fin,
            (t) => {
              around(
                4,
                (c, s) => {
                  const q = [
                    [0.72, at + 1.0],
                    [1.5, at + 0.1],
                    [1.62, 0.2],
                    [1.28, 0.2],
                    [0.66, at + 0.1],
                  ] as const;
                  for (const e of SIDES)
                    facing(
                      t,
                      q.map(([r, y]) => v(c * r - s * 0.055 * e, y, s * r + c * 0.055 * e)),
                      [-s * e, 0, c * e],
                    );
                  q.forEach(([r, y], i) => {
                    const [r2, y2] = q[(i + 1) % 5]!;
                    facing(
                      t,
                      [
                        v(c * r - s * 0.055, y, s * r + c * 0.055),
                        v(c * r + s * 0.055, y, s * r - c * 0.055),
                        v(c * r2 + s * 0.055, y2, s * r2 - c * 0.055),
                        v(c * r2 - s * 0.055, y2, s * r2 + c * 0.055),
                      ],
                      i < 2 ? [c, 0.5, s] : [0, -1, 0],
                    );
                  });
                },
                TAU / 8,
                TAU / 8 + TAU,
              );
            },
            shiny,
          );
          m.part('coal', (t) => lathe(t, [p(0.62, 0.24), p(0.42, at - 0.08), p(0, at - 0.08)], 16), satin);
          // The way in: a round door, folded down for a step, and two seats with a rug.
          m.part('navy', (t) => board(t, round(18, 0.47, 0, at + 0.98, 1.25), -R - 0.03, 0.12), matt);
          m.part(
            'marigold',
            (t) => {
              const q = Array.from({ length: 19 }, (_, i) =>
                v(cos((i / 18) * TAU) * 0.48, at + 0.98 + sin((i / 18) * TAU) * 0.6, -R - 0.03),
              );
              pipe(t, q, 0.05, 6);
            },
            shiny,
          );
          m.part(
            'coral',
            (t) => {
              soft(t, -0.3, 0.3, at + 0.52, at + 0.78, -R - 0.08, -R + 0.1, 0.06);
              soft(t, -0.3, 0.3, at + 0.7, at + 1.24, -R - 0.05, -R + 0.1, 0.06);
            },
            matt,
          );
          m.part('bulb', (t) => ball(t, 0, at + 1.42, -R - 0.02, 0.07, 1, 8, 5), lit);
          // The other window, with its box.
          m.part('screen', (t) => board(t, round(16, 0.27, 0, at + 2.28), -R - 0.02, 0.12), {
            glow: 0.35,
            gloss: 1,
          });
          m.part(
            'marigold',
            (t) =>
              pipe(
                t,
                Array.from({ length: 17 }, (_, i) =>
                  v(cos((i / 16) * TAU) * 0.28, at + 2.28 + sin((i / 16) * TAU) * 0.28, -R - 0.03),
                ),
                0.045,
                6,
              ),
            shiny,
          );
          m.part(
            'terracotta',
            (t) => soft(t, -0.42, 0.42, at + 1.8, at + 1.96, -R - 0.27, -R - 0.02, 0.03),
            satin,
          );
          m.part(
            'leaf',
            (t) => {
              for (let i = 0; i < 6; i++) ball(t, -0.32 + i * 0.13, at + 1.99, -R - 0.15, 0.08, 0.8, 6, 3);
            },
            matt,
          );
          (['poppy', 'sunflower', 'flamingo'] as const).forEach((c, k) =>
            m.part(c, (t) => {
              for (let i = k; i < 6; i += 3)
                ball(t, -0.33 + i * 0.13, at + 2.09 + (i % 2) * 0.04, -R - 0.17, 0.052, 1, 7, 4);
            }),
          );
        });
        // Steam at its feet; and out of the side, at last, the tray.
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + 0.3;
          m.move(
            { k: 'ride', way: [cos(a) * 1.0, 0.35, sin(a) * 1.0], every: 1.3, phase: (i * 0.37) % 1 },
            () =>
              appears(m, [cos(a) * 0.7, 0.3, sin(a) * 0.7], () =>
                m.part(
                  'snow',
                  (t) => {
                    ball(t, cos(a) * 0.75, 0.34, sin(a) * 0.75, 0.24, 0.8, 8, 5);
                    ball(t, cos(a + 0.3) * 0.95, 0.27, sin(a + 0.3) * 0.95, 0.16, 0.8, 7, 4);
                  },
                  { gloss: 0, casts: false },
                ),
              ),
          );
        }
        m.move({ k: 'bob', way: [0.72, 0, -0.62], every: 20 }, () => {
          m.at({ at: [0.42, at + 1.0, -0.38], deg: 48 }, () => {
            m.part('chrome', (t) => rod(t, v(0, 0.02, 0.5), v(0, 0.02, 0), 0.05, 6), shiny);
            m.part('chrome', (t) => drum(t, 0, 0, 0.0, 0.04, 0.33, 18, 0.01), shiny);
            m.part(
              'lagoon',
              (t) => {
                ball(t, -0.06, 0.17, 0.02, 0.15, 0.85, 12, 7);
                ball(t, -0.06, 0.32, 0.02, 0.035, 1, 6, 4);
                pipe(
                  t,
                  [v(0.06, 0.14, 0), v(0.15, 0.2, -0.02), v(0.19, 0.27, -0.03)],
                  [0.045, 0.03, 0.022],
                  6,
                );
                pipe(t, bend([-0.18, 0.25, 0.02], [-0.32, 0.2, 0.02], [-0.18, 0.1, 0.02], 4), 0.02, 5);
              },
              shiny,
            );
            m.part('snow', (t) => drum(t, 0.13, -0.18, 0.04, 0.14, 0.055, 10, 0.01, 0.07), shiny);
            m.part('snow', (t) => drum(t, 0.2, 0.14, 0.04, 0.14, 0.055, 10, 0.01, 0.07), shiny);
          });
        });
        // The board: five lights, going in one by one under the hood.
        m.at({ at: [2.35, 0, -1.55], deg: 26 }, () => {
          m.move({ k: 'ride', way: [-1.72, 0, 0], every: 8, phase: 0 }, () =>
            (['neongreen', 'neongreen', 'neonyellow', 'flame', 'poppy'] as const).forEach((c, i) =>
              m.part(c, (t) => ball(t, 0.62 - i * 0.3 - 0.0, 1.38, -0.16, 0.115, 1, 10, 6), {
                glow: 1,
                casts: false,
              }),
            ),
          );
          m.move({ k: 'open', way: [0, -0.07, 0.03] }, () =>
            m.part(
              'poppy',
              (t) => {
                m.at({}, () => pipe(t, [v(0, 0.84, -0.32), v(0, 0.96, -0.38)], [0.25, 0.21], 16));
              },
              shiny,
            ),
          );
          m.lamp([0, 1.7, -0.7], 'poppy', 1.4, 3.5);
        });
      },
    );
    m.at({ at: [2.35, 0, -1.55], deg: 26 }, () => {
      (['neongreen', 'neongreen', 'neonyellow', 'flame', 'poppy'] as const).forEach((c, i) =>
        m.part(`${c}-`, (t) => ball(t, 0.62 - i * 0.3, 1.38, -0.13, 0.07, 1, 7, 4), { gloss: 0.8 }),
      );
      m.part(
        'navy',
        (t) => {
          soft(t, -0.95, 0.95, 0, 0.78, -0.28, 0.28, 0.05, true);
          soft(t, -0.95, 0.95, 1.14, 1.62, -0.09, 0.14, 0.04);
          for (const s of SIDES) soft(t, s * 0.85 - 0.06, s * 0.85 + 0.06, 0.7, 1.2, 0.0, 0.12, 0.02);
          facing(
            t,
            [v(-0.95, 0.77, -0.28), v(0.95, 0.77, -0.28), v(0.95, 0.92, 0.1), v(-0.95, 0.92, 0.1)],
            [0, 1, -0.5],
          );
        },
        satin,
      );
      m.part(
        'marigold',
        (t) => {
          // (The hood, on the right: what goes under it has been counted.)
          soft(t, -1.02, -0.74, 1.16, 1.6, -0.36, -0.05, 0.05);
        },
        satin,
      );
      m.part(
        'snow',
        (t) => {
          hoop(t, 0, 0.86, -0.34, 0.3, 0.03, 18, 4);
          for (const x of [-0.6, 0.6])
            for (let k = 0; k < 3; k++) slab(t, x, 0.84 + k * 0.03, -0.16 + k * 0.1, 0.42, 0.03, 0.05);
        },
        satin,
      );
      m.solid(-0.98, 0.98, -0.34, 0.3, 1.6);
      m.place([0.1, 0, -0.95], 'work', 'work', 180);
    });
  },
});

/** The only one who wears it the right way round. */
export const goldfish = piece({
  id: 'in_i123_2_goldfish',
  name: 'Captain',
  shelf: 'pets',
  zero: 'middle',
  params: { skin: skin('snow') },
  build(o, m) {
    m.toy(
      {
        name: 'captain',
        kind: 'once',
        secs: 3,
        sound: 'bubbles',
        says: [
          '“Blup.” The captain says: hold on to your hats.',
          'Everyone else’s helmet keeps water out.',
          'He’s been up twice. He’s forgotten both.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            lathe(t, [p(0.2, 0.42), p(0.31, 0.5), p(0.32, 0.75), p(0.25, 1.0), p(0.2, 1.06)], 14);
            for (const s of SIDES) {
              pipe(t, [v(s * 0.14, 0.52, 0), v(s * 0.16, 0.12, 0)], [0.15, 0.13], 9);
              pipe(
                t,
                [v(s * 0.27, 0.92, 0), v(s * 0.43, 0.74, -0.03), v(s * 0.42, s > 0 ? 1.0 : 0.55, -0.22)],
                [0.11, 0.105, 0.09],
                8,
              );
            }
          },
          satin,
        );
        m.part(
          'marigold',
          (t) => {
            for (const s of SIDES) {
              hoop(t, s * 0.16, 0.2, 0, 0.135, 0.03, 12, 4);
              soft(t, s * 0.16 - 0.13, s * 0.16 + 0.13, 0, 0.13, -0.25, 0.13, 0.05, true);
              ball(t, s * 0.42, s > 0 ? 1.05 : 0.5, -0.25, 0.1, 1, 8, 5);
            }
            hoop(t, 0, 1.08, 0, 0.23, 0.055, 16, 6);
          },
          shiny,
        );
        m.part('navy', (t) => soft(t, -0.16, 0.16, 0.66, 0.88, -0.36, -0.26, 0.03), satin);
        m.part(
          'neongreen',
          (t) => {
            for (let i = 0; i < 3; i++) ball(t, -0.09 + i * 0.09, 0.8, -0.365, 0.025, 1, 6, 3);
          },
          lit,
        );
        m.part('pool', (t) => ball(t, 0, 1.42, 0, 0.35, 0.95, 16, 9), {
          clear: true,
          glow: 0.1,
          gloss: 1,
          casts: false,
        });
        m.part('ice', (t) => ball(t, 0, 1.42, 0, 0.39, 0.97, 18, 10), {
          clear: true,
          gloss: 1,
          casts: false,
        });
        m.move(
          { k: 'spin', axis: [0, 1, 0], at: [0, 1.4, 0], rate: 0.16 },
          () => {
            m.part(
              'flame',
              (t) => {
                pipe(
                  t,
                  [v(-0.12, 1.42, -0.12), v(-0.04, 1.43, -0.14), v(0.06, 1.42, -0.14), v(0.13, 1.42, -0.11)],
                  [0.05, 0.095, 0.075, 0.03],
                  9,
                );
                facing(
                  t,
                  [v(0.12, 1.42, -0.115), v(0.24, 1.54, -0.06), v(0.2, 1.42, -0.08), v(0.24, 1.3, -0.06)],
                  [0.4, 0, -1],
                );
                facing(
                  t,
                  [v(0.12, 1.42, -0.115), v(0.24, 1.54, -0.06), v(0.2, 1.42, -0.08), v(0.24, 1.3, -0.06)],
                  [-0.4, 0, 1],
                );
                facing(t, [v(-0.06, 1.51, -0.14), v(0.06, 1.6, -0.14), v(0.08, 1.49, -0.14)], [0, 0, -1]);
                facing(t, [v(-0.06, 1.51, -0.14), v(0.06, 1.6, -0.14), v(0.08, 1.49, -0.14)], [0, 0, 1]);
              },
              { gloss: 1, glow: 0.2 },
            );
            m.part(
              'ink',
              (t) => {
                for (const z of [-0.2, -0.05]) ball(t, -0.1, 1.45, z, 0.02, 1.1, 6, 4);
              },
              shiny,
            );
          },
          false,
        );
        for (let i = 0; i < 4; i++)
          m.move({ k: 'ride', way: [0, 0.4, 0], every: 1.1, phase: i / 4 }, () =>
            appears(m, [0.05, 1.3, 0], () =>
              m.part('snow', (t) => ball(t, -0.08 + i * 0.06, 1.3, -0.1 + (i % 2) * 0.1, 0.028, 1, 6, 4), {
                gloss: 1,
                casts: false,
              }),
            ),
          );
      },
    );
  },
});

/** Chief of everything, in her helmet. She isn't going. She likes the helmet. */
export const spaceDog = piece({
  id: 'in_i123_2_dog',
  name: 'Dog in a helmet',
  shelf: 'pets',
  zero: 'middle',
  params: { skin: skin('oak') },
  build(o, m) {
    m.part('navy', (t) => drum(t, 0, 0, 0, 0.13, 0.62, 20, 0.05), matt);
    m.part('sunflower', (t) => board(t, star(5, 0.0, 0.0, 0, 0), 0, 0.001));
    m.toy(
      {
        name: 'dog in a helmet',
        kind: 'once',
        secs: 2.6,
        sound: 'woof',
        says: [
          '(Woof, from a long way inside.)',
          'One small sniff for a dog.',
          'She can’t reach her biscuit. She’s thinking about it.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.45 }, () => {
          m.part(
            'snow',
            (t) => {
              pipe(t, [v(0, 0.28, 0.24), v(0, 0.42, 0.08), v(0, 0.62, -0.04)], [0.22, 0.23, 0.17], 11);
              for (const s of SIDES) {
                pipe(t, [v(s * 0.13, 0.52, -0.1), v(s * 0.14, 0.22, -0.2)], [0.085, 0.075], 7);
                ball(t, s * 0.21, 0.26, 0.12, 0.14, 0.75, 9, 5);
              }
            },
            satin,
          );
          m.part(
            'tomato',
            (t) => {
              for (const s of SIDES) ball(t, s * 0.14, 0.17, -0.25, 0.085, 0.7, 8, 4);
              hoop(t, 0, 0.68, -0.07, 0.2, 0.045, 14, 5);
            },
            shiny,
          );
          m.part(
            o.skin,
            (t) => {
              ball(t, 0, 0.93, -0.1, 0.2, 0.95, 12, 7);
            },
            { gloss: 0.1 },
          );
          m.part(`${o.skin}--`, (t) => {
            for (const s of SIDES)
              pipe(
                t,
                bend([s * 0.13, 1.07, -0.08], [s * 0.27, 1.02, -0.1], [s * 0.21, 0.8, -0.12], 4),
                [0.045, 0.06, 0.065, 0.06, 0.035],
                6,
              );
          });
          m.part('snow', (t) => ball(t, 0, 0.88, -0.25, 0.1, 0.8, 9, 5), { gloss: 0.1 });
          m.part(
            'ink',
            (t) => {
              for (const s of SIDES) ball(t, s * 0.075, 0.98, -0.27, 0.028, 1.3, 7, 4);
              ball(t, 0, 0.92, -0.35, 0.035, 0.8, 7, 4);
            },
            shiny,
          );
          m.part('coral', (t) => soft(t, -0.03, 0.03, 0.74, 0.84, -0.34, -0.3, 0.012), shiny);
          m.part('ice', (t) => ball(t, 0, 0.96, -0.12, 0.37, 0.98, 18, 10), {
            clear: true,
            gloss: 1,
            casts: false,
          });
          m.move(
            { k: 'swing', axis: [0, 1, 0], at: [0, 0.3, 0.42], by: 0.5, every: 0.4 },
            () =>
              m.part(o.skin, (t) =>
                pipe(t, bend([0, 0.3, 0.4], [0, 0.34, 0.6], [0, 0.56, 0.62], 4), [0.05, 0.045, 0.025], 6),
              ),
            false,
          );
        });
      },
    );
    m.part(
      'crust',
      (t) => {
        bx(t, 0.62, 0.005, -0.42, 0.24, 0.07, 0.09, 0.03);
        for (const s of SIDES)
          for (const k of SIDES) ball(t, 0.62 + s * 0.13, 0.04, -0.42 + k * 0.035, 0.045, 0.9, 7, 4);
      },
      matt,
    );
  },
});

/** The way to the rocket: seven worlds to hop on, near ones low and far ones high. */
export const hop = piece({
  id: 'in_i123_2_hop',
  name: 'Planets to hop on',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_, m) {
    const all = [
      ['steel', 0.24, 'Mercury. Hot. Hop off.'],
      ['honey', 0.31, 'Venus. Smells of eggs.'],
      ['pool', 0.34, 'Earth. There’s a bus.'],
      ['terracotta', 0.28, 'Mars. We’ve been. We left a wheelbarrow.'],
      ['waffle', 0.52, 'Jupiter. It’s all soup.'],
      ['amber', 0.44, 'Saturn. Mind the — ring.'],
      ['lagoon', 0.36, 'Neptune. Wrap up warm.'],
    ] as const;
    let x = 2.75;
    all.forEach(([c, r, say], i) => {
      x -= r + 0.07;
      const z = [0.1, -0.28, 0.16, -0.24, 0.08, -0.12, 0.2][i]!;
      const cx = x;
      x -= r + 0.02;
      m.toy(
        {
          name: 'planet',
          kind: 'once',
          secs: 1,
          tread: true,
          sound: 'chime',
          note: [0, 2, 4, 5, 7, 9, 12][i],
          says: [say],
        },
        () => {
          m.part(c, (t) => disc(t, cx, 0.022, z, r, 22), { ...flat, gloss: 0.6 });
          if (i === 2)
            m.part(
              'leaf',
              (t) => {
                disc(t, cx - 0.1, 0.027, z + 0.08, 0.13, 8);
                disc(t, cx + 0.13, 0.027, z - 0.12, 0.1, 7);
              },
              flat,
            );
          if (i === 4)
            m.part(
              'crust',
              (t) => {
                for (const q of [-0.2, 0.05, 0.27]) {
                  const w = Math.sqrt(r * r - q * q) - 0.02;
                  slab(t, cx, 0.022, z + q, w * 2, 0.005, 0.08);
                }
              },
              flat,
            );
          if (i === 4) m.part('tomato', (t) => disc(t, cx + 0.18, 0.03, z - 0.12, 0.09, 10, 0.6), flat);
          if (i === 5)
            m.part(
              'ivory',
              (t) => {
                for (let k = 0; k < 24; k++) {
                  const [a, b] = [(k / 24) * TAU, ((k + 1) / 24) * TAU];
                  const q = (g: number, e: number) => v(cx + cos(g) * e, 0.029, z + sin(g) * e * 0.42);
                  facing(t, [q(a, 0.58), q(b, 0.58), q(b, 0.48), q(a, 0.48)], [0, 1, 0]);
                }
              },
              flat,
            );
          appears(m, [cx, 0.05, z], () =>
            m.part('neonyellow', (t) => hoop(t, cx, 0.05, z, r + 0.03, 0.025, 22, 4), lit),
          );
        },
      );
    });
    m.part(
      'neonyellow',
      (t) => {
        for (let i = 0; i < 16; i++) {
          const q = [((i * 47) % 100) / 100 - 0.5, ((i * 29) % 100) / 100 - 0.5];
          disc(t, q[0]! * 6.4, 0.018, q[1]! * 1.9, 0.03 + (i % 3) * 0.012, 5);
        }
      },
      { glow: 0.5, casts: false },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I123-2',
  name: 'Rocket works',
  w: 11.8,
  d: 9.4,
  h: 4.2,
  shape: 'round',
  floor: 'carpet',
  paper: 'half',
  paint: {
    wall: 'periwinkle',
    wall2: 'white',
    trim: 'marigold',
    floor: 'navy',
    floor2: 'navy',
    one: 'marigold',
    two: 'tomato',
    three: 'sunflower',
  },
  dim: 0.22,
  says: [
    'It’s only rocket science. It’s the biscuits that are hard.',
    'Window or aisle? It’s all window.',
    'We have lift-off! Of the kettle.',
    'I pack everybody’s sandwiches. Cut in triangles. For speed.',
    'He says it goes to the moon. I’m getting off at Mars.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.6, h: 2.3, c: 'marigold' },
    { kind: 'window', wall: 5, along: 0, w: 1.6, h: 1.6, up: 1.9, top: 'round', bars: 'none' },
    { kind: 'window', wall: 9, along: 0, w: 1.6, h: 1.6, up: 1.9, top: 'round', bars: 'none' },
    { kind: 'window', wall: 11, along: 0, w: 1.5, h: 1.6, up: 1.9, top: 'round', bars: 'none' },
    { kind: 'window', wall: 3, along: 0, w: 1.5, h: 1.6, up: 1.9, top: 'round', bars: 'none' },
    { kind: 'window', wall: 1, along: 0, w: 1.3, h: 1.4, up: 1 },
    { kind: 'window', wall: 13, along: 0, w: 1.3, h: 1.4, up: 1 },
  ],
  pieces: [
    { p: 'in_i123_2_rocket', at: [0, 0, 1.95] },
    { p: 'in_i123_2_hop', at: [-0.4, 0, -2.45], deg: 0 },
    { p: 'in_i123_2_goldfish', at: [-2.6, 0, 0.0], deg: -20 },
    { p: 'in_i123_2_dog', at: [4.25, 0, -1.1], deg: 40 },
    { p: 'in_panel', at: [-3.95, 0, 1.75], deg: -58, o: { w: 1.7, kind: 'screens', skin: 'white' } },
    { p: 'in_easel', at: [3.7, 0, 1.6], deg: 38, o: { c: 'marigold', c2: 'tomato' } },
    {
      p: 'in_island',
      at: [-4.35, 0, -1.0],
      deg: 74,
      o: { w: 1.7, d: 0.8, of: 'rockets', and: 'none', kind: 'table', skin: 'marigold', big: 2 },
    },
    { p: 'in_pendant', at: [3.6, 0, 0.4], o: { kind: 'star', drop: 1.2, skin: 'neonyellow' } },
    { p: 'in_pendant', at: [-3.4, 0, 0.8], o: { kind: 'star', drop: 0.8, skin: 'neonyellow' } },
    { p: 'in_pendant', at: [-1.6, 0, -1.2], o: { kind: 'star', drop: 1.5, skin: 'neonyellow', power: 0.8 } },
    { p: 'in_pendant', at: [1.8, 0, -2.4], o: { kind: 'star', drop: 1.0, skin: 'neonyellow', power: 0.8 } },
    { p: 'in_doormat', at: [0, 0, -4.2], o: { w: 1.4 } },
  ],
};
export default room;
