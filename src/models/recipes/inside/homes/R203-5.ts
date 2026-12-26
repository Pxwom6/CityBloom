import { penguin } from '../../../kit/shelves/insideShop';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import {
  ball,
  bend,
  board,
  box,
  cos,
  dome,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
} from '../../../../inside/shapes';
import { around, bedding, disc, flat, matt, satin, shiny } from './_tower';

/** A dial on a panel at (x, y), its face towards −z. */
function dial(m: RoomMaker, x: number, y: number, r: number, c: string): void {
  m.part('brass', (t) => pipe(t, [v(x, y, 0.01), v(x, y, -0.035)], r * 1.15, 14), shiny);
  m.part('milk', (t) => board(t, round(14, r, x, y), -0.04, 0.008), flat);
  m.part(
    c,
    (t) => {
      for (let i = 0; i < 5; i++) {
        const a = 0.5 + i * 0.54;
        soft(
          t,
          x + cos(a) * r * 0.78 - r * 0.08,
          x + cos(a) * r * 0.78 + r * 0.08,
          y + sin(a) * r * 0.78 - r * 0.08,
          y + sin(a) * r * 0.78 + r * 0.08,
          -0.047,
          -0.038,
          0.002,
        );
      }
    },
    flat,
  );
}

/** The old control desk is the kitchen: a lever for toast, a dial for the bath, a red lamp for burnt. */
export const desk = piece({
  id: 'in_r203_5_desk',
  name: 'Control desk for toast',
  shelf: 'kitchen',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 2.7, 1.8, 3.6, 0.1), skin: skin('verdigris') },
  build(o, m) {
    const w = o.w / 2;
    m.solid(-w, w, -0.85, 0, 1.3);
    m.part(
      o.skin,
      (t) => {
        soft(t, -w, w, 0.1, 0.86, -0.72, -0.02, 0.04);
        soft(t, -w, w, 0.8, 1.62, -0.24, -0.02, 0.04);
      },
      satin,
    );
    m.part('gunmetal', (t) => soft(t, -w + 0.04, w - 0.04, 0, 0.12, -0.66, -0.04, 0.01), satin);
    m.part('steel', (t) => soft(t, -w - 0.03, w + 0.03, 0.84, 0.92, -0.8, -0.2, 0.03), shiny);
    m.part(
      `${o.skin}+`,
      (t) => {
        const n = Math.round(o.w / 0.6);
        for (let i = 0; i < n; i++)
          soft(
            t,
            -w + 0.06 + (i * (o.w - 0.06)) / n,
            -w + (o.w - 0.06) * ((i + 1) / n),
            0.2,
            0.76,
            -0.745,
            -0.7,
            0.02,
          );
      },
      satin,
    );
    // Rings to cook on, a sink.
    m.part(
      'ink',
      (t) => {
        for (const x of [w - 0.3, w - 0.72]) disc(t, x, 0.925, -0.52, 0.16, 14);
      },
      shiny,
    );
    m.part(
      'flame',
      (t) => {
        for (const x of [w - 0.3]) hoop(t, x, 0.93, -0.52, 0.11, 0.01, 12, 4);
      },
      { glow: 0.7, casts: false },
    );
    m.part(
      'tomato',
      (t) => {
        lathe(
          t,
          [p(0, 0.94), p(0.15, 0.94), p(0.165, 1.1), p(0.15, 1.1), p(0.13, 0.98), p(0, 0.98)],
          14,
          w - 0.3,
          -0.52,
        );
        pipe(t, [v(w - 0.3, 1.06, -0.66), v(w - 0.3, 1.09, -0.9)], 0.02, 5);
      },
      shiny,
    );
    m.part(
      'sunflower',
      (t) => {
        for (let i = 0; i < 5; i++)
          ball(t, w - 0.3 + cos(i * 2.4) * 0.07, 1.06, -0.52 + sin(i * 2.4) * 0.07, 0.035, 1, 6, 4);
      },
      matt,
    );
    m.at({ at: [0, 1.27, -0.245] }, () => {
      dial(m, w - 0.3, 0.05, 0.17, 'leaf');
      dial(m, w - 0.72, 0.05, 0.12, 'tomato');
      // Toast: a lever as long as your arm, and out it comes.
      m.part('gunmetal', (t) => soft(t, w - 1.42, w - 0.98, -0.3, 0.02, -0.16, 0.02, 0.03), satin);
      m.part(
        'ink',
        (t) => {
          for (const z of [-0.12, -0.05]) box(t, w - 1.38, w - 1.02, 0.018, 0.026, z - 0.018, z + 0.018);
        },
        flat,
      );
      m.toy(
        {
          name: 'toast',
          kind: 'once',
          secs: 2.6,
          sound: 'clunk',
          says: [
            'Toast at 60%. Toast at 80%. Toast.',
            'It used to run half the town. Now: crumpets.',
            'Stand well back. Butter ready.',
          ],
        },
        () => {
          m.move({ k: 'open', axis: [1, 0, 0], at: [0, -0.1, -0.03], by: 0.9 }, () => {
            m.part(
              'chrome',
              (t) => pipe(t, [v(w - 1.55, -0.1, -0.03), v(w - 1.55, 0.24, -0.09)], 0.022, 6),
              shiny,
            );
            m.part('tomato', (t) => ball(t, w - 1.55, 0.27, -0.095, 0.055, 1, 9, 6), shiny);
          });
          for (const [z, d] of [
            [-0.12, 0],
            [-0.05, 0.12],
          ] as const)
            m.move({ k: 'open', way: [0, 0.62 + d, 0] }, () => {
              m.part(
                'toast',
                (t) => soft(t, w - 1.36, w - 1.04, -0.28, 0.0, z - 0.025, z + 0.025, 0.02),
                matt,
              );
              m.part(
                'crema',
                (t) => soft(t, w - 1.33, w - 1.07, -0.25, -0.03, z - 0.03, z + 0.03, 0.015),
                matt,
              );
            });
        },
      );
      // The bath: hot, hotter, whoops.
      m.toy(
        {
          name: 'bath dial',
          kind: 'once',
          secs: 3,
          sound: 'glug',
          says: ['Bath: 38. Duck: aboard.', 'Lukewarm, hot, lobster.'],
        },
        () => {
          dial(m, w - 1.85, 0.05, 0.19, 'pool');
          m.move({ k: 'swing', axis: [0, 0, 1], at: [w - 1.85, 0.03, 0], by: 0.9, every: 1.5 }, () =>
            m.part(
              'tomato',
              (t) => pipe(t, [v(w - 1.85, 0.0, -0.055), v(w - 1.85, 0.18, -0.055)], [0.016, 0.005], 5),
              flat,
            ),
          );
        },
      );
      // Burnt.
      m.toy(
        {
          name: 'burnt lamp',
          kind: 'once',
          secs: 2.4,
          sound: 'beep',
          says: ['Burnt.', 'It’s not a warning. It’s an announcement.'],
        },
        () => {
          const x = Math.max(-w + 0.24, w - 2.4);
          m.part('gunmetal', (t) => drum(t, x, -0.1, 0.36, 0.42, 0.12, 12, 0.02), satin);
          m.part('tomato', (t) => dome(t, x, 0.42, -0.1, 0.1, 0.15, 12, 5), { glow: 1, gloss: 1 });
          m.lamp([x, 0.6, -0.3], 'red', 1.2, 3.4);
        },
      );
    });
    m.place([w - 0.5, 0, -1.15], 'cook', 'work', 180);
  },
});

/** The bed is the power house itself: brick, lit windows, a white chimney at each corner, and at night it snores smoke. */
export const house = piece({
  id: 'in_r203_5_bed',
  name: 'Bed with four chimneys',
  shelf: 'beds',
  zero: 'back',
  solid: 'own',
  params: { quilt: skin('two', 'Quilt') },
  build(o, m) {
    const [w, l] = [0.98, 2.2];
    m.solid(-w - 0.1, w + 0.1, -l, 0, 0.8);
    m.part('brickred', (t) => soft(t, -w, w, 0, 0.44, -l, -0.02, 0.03), matt);
    m.part('brickred', (t) => soft(t, -w, w, 0.4, 1.0, -0.16, -0.02, 0.03), matt);
    m.part(
      'cream',
      (t) => {
        soft(t, -w - 0.03, w + 0.03, 0.4, 0.46, -l - 0.03, -0.02, 0.02);
        soft(t, -w - 0.03, w + 0.03, 0.98, 1.05, -0.2, 0, 0.02);
      },
      satin,
    );
    m.at({ at: [0, 0, -0.16] }, () =>
      bedding(m, 1.56, l - 0.36, 0.44, o.quilt, { c2: 'cream', kind: 'stripes' }),
    );
    m.toy(
      {
        name: 'four chimneys',
        sound: 'steam',
        dusk: true,
        says: [
          'Somebody’s dreaming at full power.',
          'It’s only steam. And one snore.',
          'Night shift: two adults, one cat.',
        ],
      },
      () => {
        m.part(
          'bulb',
          (t) => {
            for (let i = 0; i < 6; i++) {
              const x = -0.7 + i * 0.28;
              soft(t, x - 0.07, x + 0.07, 0.1, 0.33, -l - 0.012, -l + 0.01, 0.01);
            }
            for (let i = 0; i < 6; i++) {
              const z = -l + 0.32 + i * 0.32;
              soft(t, -w - 0.012, -w + 0.01, 0.1, 0.33, z - 0.08, z + 0.08, 0.01);
            }
          },
          { glow: 0.95, casts: false },
        );
        m.lamp([-0.5, 0.35, -l - 0.55], 'bulb', 0.9, 3.6);
        for (const [i, x, z] of [
          [0, -w + 0.06, -l + 0.08],
          [1, w - 0.06, -l + 0.08],
          [2, -w + 0.06, -0.12],
          [3, w - 0.06, -0.12],
        ] as const)
          for (let k = 0; k < 2; k++)
            m.move({ k: 'flicker', at: [x, 1.95, z], by: 0, rate: 0.35, rise: 0.75 }, () =>
              m.part(
                'snow',
                (t) => {
                  ball(t, x, 1.95, z, 0.13, 0.85, 8, 5);
                  ball(t, x + 0.09, 1.98 + k * 0.05, z + 0.03 * i, 0.09, 0.9, 7, 4);
                },
                { gloss: 0, casts: false },
              ),
            );
      },
    );
    for (const x of [-w + 0.06, w - 0.06])
      for (const z of [-l + 0.08, -0.12]) {
        m.part(
          'snow',
          (t) =>
            lathe(
              t,
              [
                p(0.15, 0),
                p(0.13, 0.5),
                p(0.095, 1.7),
                p(0.11, 1.75),
                p(0.11, 1.82),
                p(0.07, 1.82),
                p(0.07, 1.6),
                p(0, 1.6),
              ],
              14,
              x,
              z,
            ),
          satin,
        );
        m.part(
          'verdigris',
          (t) => {
            lathe(t, [p(0.103, 1.52), p(0.1, 1.62), p(0.09, 1.62)], 14, x, z);
            lathe(t, [p(0.115, 1.74), p(0.122, 1.78), p(0.115, 1.83)], 14, x, z);
          },
          satin,
        );
      }
  },
});

/** Hard hats on the pegs: everybody's, and one for the baby. */
export const hats = piece({
  id: 'in_r203_5_hats',
  name: 'Hard hats on pegs',
  shelf: 'storage',
  zero: 'wall',
  params: { n: count('How many', 4, 2, 6) },
  build(o, m) {
    const W = o.n * 0.42;
    m.part('wood', (t) => soft(t, -W / 2, W / 2, -0.05, 0.05, -0.05, 0, 0.015), { gloss: 0.4 });
    const skins = ['sunflower', 'tomato', 'lagoon', 'leaf', 'coral', 'plum'];
    m.toy(
      {
        name: 'hard hats',
        kind: 'once',
        secs: 1.6,
        sound: 'thump',
        says: ['Hats on. It’s porridge.', 'The smallest one is for the baby. And the egg.'],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = W / 2 - 0.21 - i * 0.42;
          const k = i === o.n - 1 ? 0.55 : 1;
          m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 0.02, 0], by: 0.22, every: 0.5, phase: i / 5 }, () =>
            m.at({ at: [x, -0.1 * k, -0.13], lean: 62, scale: k }, () => {
              m.part(
                skins[i]!,
                (t) => {
                  dome(t, 0, 0, 0, 0.17, 0.16, 14, 5);
                  soft(t, -0.12, 0.12, -0.01, 0.015, -0.26, -0.08, 0.01);
                  pipe(t, bend([0, 0.02, -0.17], [0, 0.29, -0.02], [0, 0.02, 0.17], 6), 0.02, 5);
                  hoop(t, 0, 0.004, 0, 0.17, 0.014, 16, 4);
                },
                shiny,
              );
            }),
          );
        }
      },
    );
  },
});

/** The generator: a penguin, a bicycle, a bulb. He is paid in fish. */
export const generator = piece({
  id: 'in_r203_5_generator',
  name: 'Generator (a penguin)',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato', 'Bicycle'), s: size('How big', 1.3, 0.8, 1.6, 0.05) },
  build: (o, m) =>
    m.at({ scale: o.s }, () => {
      m.solid(-0.35, 0.35, -0.6, 0.6, 1.1);
      m.part(
        'gunmetal',
        (t) => {
          soft(t, -0.3, 0.3, 0, 0.06, -0.55, 0.55, 0.02);
          for (const s of [-1, 1]) pipe(t, [v(s * 0.2, 0.05, 0.36), v(0, 0.36, 0.36)], 0.03, 6);
        },
        satin,
      );
      m.part(
        o.skin,
        (t) => {
          pipe(t, [v(0, 0.36, 0.36), v(0, 0.46, 0), v(0, 0.86, -0.32)], 0.035, 7);
          pipe(t, [v(0, 0.46, 0), v(0, 0.72, 0.14)], 0.035, 7);
          pipe(t, [v(0, 0.05, -0.36), v(0, 0.98, -0.34), v(0, 1.02, -0.3)], 0.032, 7);
        },
        satin,
      );
      m.part(
        'ink',
        (t) => {
          pipe(t, [v(-0.2, 1.04, -0.28), v(0.2, 1.04, -0.28)], 0.03, 7);
          soft(t, -0.12, 0.12, 0.7, 0.77, 0.02, 0.26, 0.03);
        },
        satin,
      );
      m.toy(
        {
          name: 'generator',
          sound: 'whirr',
          dusk: true,
          says: [
            'He’s paid in fish.',
            'When he stops for tea, it goes dark. So: no tea.',
            'Four chimneys, one penguin.',
          ],
        },
        () => {
          m.move({ k: 'spin', axis: [1, 0, 0], at: [0, 0.36, 0.36], rate: -1.1 }, () => {
            m.part(
              'ink',
              (t) =>
                pipe(
                  t,
                  Array.from({ length: 19 }, (_, i) =>
                    v(0, 0.36 + cos(i * 0.349) * 0.27, 0.36 + sin(i * 0.349) * 0.27),
                  ),
                  0.03,
                  5,
                ),
              satin,
            );
            m.part(
              'chrome',
              (t) =>
                around(6, (c, s) =>
                  pipe(t, [v(0, 0.36, 0.36), v(0, 0.36 + c * 0.26, 0.36 + s * 0.26)], 0.008, 4),
                ),
              shiny,
            );
          });
          m.move({ k: 'spin', axis: [1, 0, 0], at: [0, 0.42, -0.02], rate: -0.8 }, () =>
            m.part(
              'chrome',
              (t) => {
                pipe(t, [v(-0.12, 0.54, -0.02), v(0.12, 0.54, -0.02)], 0.02, 5);
                pipe(t, [v(-0.12, 0.3, -0.02), v(0.12, 0.3, -0.02)], 0.02, 5);
                pipe(t, [v(0, 0.54, -0.02), v(0, 0.3, -0.02)], 0.02, 5);
              },
              shiny,
            ),
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.75, 0.1], by: 0.08, every: 0.6 }, () =>
            m.at({ at: [0, 0.76, 0.12], scale: 1.05 }, () => penguin(m)),
          );
          m.part(
            'bulb',
            (t) => {
              ball(t, 0, 1.98, 0.56, 0.21, 1.1, 14, 9);
            },
            { glow: 0.9, casts: false },
          );
          m.lamp([0, 1.95, 0.4], 'bulb', 1.5, 5.8);
        },
      );
      m.part(
        'brass',
        (t) => {
          pipe(t, [v(0, 0.05, 0.56), v(0, 1.66, 0.56)], 0.022, 6);
          drum(t, 0, 0.56, 1.62, 1.78, 0.1, 12, 0.02);
        },
        shiny,
      );
      // His lunch.
      m.at({ at: [0.42, 0, -0.35] }, () => {
        m.part(
          'steel',
          (t) => lathe(t, [p(0, 0), p(0.11, 0), p(0.14, 0.2), p(0.12, 0.2), p(0, 0.12)], 12),
          shiny,
        );
        m.part(
          'sky',
          (t) => {
            for (const [a, b] of [
              [0.04, 0.4],
              [-0.05, -0.3],
            ] as const) {
              pipe(t, [v(a, 0.1, 0), v(a + b * 0.05, 0.3, 0.02)], [0.035, 0.03], 6);
              board(t, [p(a - 0.05, 0.38), p(a + 0.06, 0.38), p(a + b * 0.04, 0.28)], -0.005, 0.02);
            }
          },
          shiny,
        );
      });
    }),
});

/** The turbine, under glass, for magazines. */
export const glass = piece({
  id: 'in_r203_5_table',
  name: 'Glass on a turbine',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { l: size('Length', 1.5, 1, 2.4, 0.1), skin: skin('two') },
  build(o, m) {
    const l = o.l / 2;
    m.solid(-l, l, -0.42, 0.42, 0.5);
    m.part(
      'steel',
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, s * (l - 0.12) - 0.05, s * (l - 0.12) + 0.05, 0, 0.3, -0.3, 0.3, 0.02);
        }
      },
      shiny,
    );
    m.toy(
      {
        name: 'turbine',
        kind: 'switch',
        on: true,
        sound: 'hum',
        says: ['It turns the pages for you.', 'Careful with the biscuits.'],
      },
      () =>
        m.move({ k: 'spin', axis: [1, 0, 0], at: [0, 0.27, 0], rate: 0.35 }, () => {
          m.part('gunmetal', (t) => pipe(t, [v(-l + 0.1, 0.27, 0), v(l - 0.1, 0.27, 0)], 0.05, 8), satin);
          for (let k = 0; k < 4; k++) {
            const x = -l + 0.28 + (k * (o.l - 0.56)) / 3;
            m.part(
              k % 2 ? o.skin : 'brass',
              (t) =>
                around(
                  8,
                  (c, s) => pipe(t, [v(x, 0.27, 0), v(x + 0.035, 0.27 + c * 0.2, s * 0.2)], [0.02, 0.045], 4),
                  k * 0.3,
                ),
              satin,
            );
          }
        }),
    );
    m.part('ice', (t) => soft(t, -l, l, 0.49, 0.53, -0.45, 0.45, 0.02), { clear: true, gloss: 1 });
    m.part('snow', (t) => soft(t, -0.42, -0.12, 0.53, 0.55, -0.2, 0.18, 0.005), matt);
    m.at({ at: [0.32, 0.53, 0.05] }, () => {
      m.part(
        'tomato',
        (t) => lathe(t, [p(0, 0), p(0.05, 0), p(0.06, 0.1), p(0.05, 0.1), p(0, 0.08)], 10),
        shiny,
      );
      m.part('coffee', (t) => disc(t, 0, 0.085, 0, 0.05, 8), shiny);
    });
  },
});

/** The copper tub at the end of the pipe. */
export const tub = piece({
  id: 'in_r203_5_tub',
  name: 'Boiler for a bath',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.62, 0.45, 0.9, 0.02) },
  build(o, m) {
    const r = o.r;
    m.part(
      'terracotta',
      (t) =>
        lathe(
          t,
          [
            p(0, 0.04),
            p(r * 0.86, 0.04),
            p(r, 0.2),
            p(r, 0.66),
            p(r + 0.05, 0.7),
            p(r, 0.74),
            p(r - 0.05, 0.7),
            p(r - 0.05, 0.5),
            p(0, 0.5),
          ],
          22,
        ),
      shiny,
    );
    m.part(
      'brass',
      (t) => {
        for (const y of [0.22, 0.6])
          around(16, (c, s) => ball(t, c * (r + 0.01), y, s * (r + 0.01), 0.022, 1, 5, 3));
      },
      shiny,
    );
    m.part('pool', (t) => disc(t, 0, 0.58, 0, r - 0.05, 18), shiny);
    m.toy(
      {
        name: 'bath',
        kind: 'once',
        secs: 3,
        sound: 'bubbles',
        says: ['38 degrees and one duck.', 'It was a boiler. It’s retired, and so is he.'],
      },
      () => {
        m.part(
          'snow',
          (t) =>
            around(8, (c, s, i) =>
              ball(t, c * r * 0.62, 0.6, s * r * 0.62, 0.11 + 0.02 * (i % 3), 0.7, 8, 4),
            ),
          matt,
        );
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 1.1 }, () =>
          m.at({ at: [0.05, 0.58, -0.05], deg: 30, scale: 1.5 }, () => {
            m.part(
              'sunflower',
              (t) => {
                ball(t, 0, 0.07, 0.01, 0.1, 0.75, 10, 5);
                ball(t, 0, 0.19, -0.06, 0.066, 1, 9, 5);
              },
              shiny,
            );
            m.part(
              'tomato',
              (t) => {
                dome(t, 0, 0.225, -0.055, 0.062, 0.055, 9, 3);
                pipe(t, [v(0, 0.18, -0.11), v(0, 0.175, -0.17)], [0.026, 0.012], 6);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.035, 0.205, -0.115, 0.012, 1, 5, 3);
              },
              shiny,
            );
          }),
        );
      },
    );
  },
});

/** Four white chimneys: it kept the town's lights on; now it keeps the crumpets warm. */
const room: RoomRecipe = {
  v: 1,
  id: 'R203-5',
  name: 'Four white chimneys',
  w: 9.6,
  d: 6.2,
  h: 3.7,
  floor: 'check',
  paper: 'brick',
  paint: {
    wall: 'salmon',
    floor: 'ivory',
    floor2: 'linen',
    trim: 'cream',
    wood: 'oak',
    one: 'verdigris',
    two: 'sunflower',
    three: 'tomato',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 0.3, w: 1.3, h: 2.4, c: 'verdigris' },
    { kind: 'window', wall: 'front', along: 3, w: 1.8, h: 1.3 },
    {
      kind: 'window',
      wall: 'back',
      along: -0.45,
      w: 0.85,
      h: 2.6,
      up: 0.75,
      top: 'arch',
      bars: 'grid',
      c: 'verdigris',
    },
    {
      kind: 'window',
      wall: 'back',
      along: 0.75,
      w: 0.85,
      h: 2.6,
      up: 0.75,
      top: 'arch',
      bars: 'grid',
      c: 'verdigris',
    },
    {
      kind: 'window',
      wall: 'back',
      along: 1.95,
      w: 0.85,
      h: 2.6,
      up: 0.75,
      top: 'arch',
      bars: 'grid',
      c: 'verdigris',
    },
  ],
  pieces: [
    { p: 'in_r203_5_bed', wall: ['back', 3.35], o: { quilt: 'sunflower' } },
    { p: 'in_r203_5_desk', wall: ['left', 0.35], o: { w: 2.8 } },
    { p: 'in_r203_5_tub', at: [2.95, 0, 2.3] },
    { p: 'in_pipes', wall: ['back', -2.0, 2.25], o: { w: 2.8, a: 'verdigris', b: 'tomato', cogs: false } },
    { p: 'in_sofa', at: [0.35, 0, 2.55], deg: 0, o: { w: 2, skin: 'lagoon', pillow: 'two' } },
    { p: 'in_r203_5_table', at: [0.35, 0, 0.75] },
    { p: 'in_r203_5_generator', at: [-1.35, 0, -0.1], deg: 72 },
    { p: 'in_r203_5_hats', wall: ['left', -2.05, 1.75], o: { n: 4 } },
    { nook: 'table', at: [2.55, 0, -1.6] },
    { p: 'in_pendant', at: [2.55, 0, -1.6], o: { kind: 'cone', drop: 1.5, skin: 'verdigris', power: 1.2 } },
    { nook: 'bed', wall: ['right', 1.95] },
    { nook: 'fond', at: [-3.6, 0, -0.3], deg: 15 },
    { nook: 'pet', at: [1.5, 0, 0.2], deg: 30 },
    { p: 'in_doormat', at: [0.3, 0, -2.7] },
    { nook: 'two', at: [-1.3, 0, -1.4] },
  ],
};
export default room;
