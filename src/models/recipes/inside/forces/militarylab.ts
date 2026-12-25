import { count, piece, size, skin, yes } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  dome,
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
import {
  TAU,
  appears,
  badge,
  bx,
  chip,
  critter,
  disc,
  egg,
  eyes,
  flat,
  glass,
  half,
  matt,
  rod,
  shiny,
  warp,
} from './_toys';

/** Boxing gloves on springs are tested here, one after another, and the clipboards have learned to wear pillows. */

/** A row of doors; tap, and out they come: boing, boing, boing. */
export const gloves = piece({
  id: 'in_militarylab_gloves',
  name: 'Gloves on springs',
  shelf: 'fun',
  zero: 'back',
  solid: 'box',
  params: { n: count('How many', 5, 2, 8), skin: skin('snow'), a: skin('poppy', 'Gloves') },
  build(o, m) {
    const step = 0.92;
    const w = o.n * step;
    m.part(o.skin, (t) => bx(t, 0, 0, -0.32, w + 0.16, 1.62, 0.62, 0.05), half);
    m.part('mint', (t) => bx(t, 0, 0.0, -0.34, w + 0.2, 0.34, 0.66, 0.04), half);
    m.part(
      'gunmetal',
      (t) => {
        for (let i = 0; i < o.n; i++)
          board(t, round(22, 0.33, (i - (o.n - 1) / 2) * step, 1.02), -0.65, 0.03, 0);
      },
      flat,
    );
    m.part(
      'sunflower',
      (t) => {
        for (let i = 0; i < o.n; i++)
          warp(
            t,
            (q) => hoop(q, 0, 0, 0, 0.35, 0.035, 22, 5),
            (a, b, c) => [(i - (o.n - 1) / 2) * step + a, 1.02 + c, -0.65 + b],
          );
      },
      shiny,
    );
    m.toy(
      {
        name: 'gloves on springs',
        kind: 'once',
        secs: 4,
        sound: 'boing',
        says: [
          'Boing. …Boing. …Boing. Pass.',
          'Number four’s the shy one.',
          'All five work. We checked with a cake.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = (i - (o.n - 1) / 2) * step;
          const c = [o.a, 'blue', 'sunflower', 'leaf', 'flamingo', 'marigold', 'plum', 'teal'][i % 8]!;
          m.move({ k: 'bob', way: [0, 0, -0.62], every: 2, phase: i / o.n }, () => {
            m.part(
              'chrome',
              (t) => {
                const way = Array.from({ length: 34 }, (_, q) =>
                  v(x + cos(q * 0.98) * 0.13, 1.02 + sin(q * 0.98) * 0.13, -0.05 - q * 0.0215),
                );
                pipe(t, way, 0.022, 4);
              },
              shiny,
            );
            m.at({ at: [x, 1.02, -0.86] }, () => {
              m.part(
                c,
                (t) => {
                  egg(t, [0, 0.02, -0.12], 0.21, 0.2, 0.2, 12, 7);
                  egg(t, [0.17, 0.05, -0.05], 0.085, 0.13, 0.13, 8, 5);
                  warp(
                    t,
                    (q) => drum(q, 0, 0, 0, 0.16, 0.13, 14, 0.03),
                    (a, b, z) => [a, z, b],
                  );
                },
                { gloss: 0.9 },
              );
              m.part(
                'snow',
                (t) =>
                  warp(
                    t,
                    (q) => drum(q, 0, 0, 0.08, 0.16, 0.14, 14, 0.02),
                    (a, b, z) => [a, z, b],
                  ),
                half,
              );
            });
          });
        }
      },
    );
    m.solid(-w / 2 - 0.1, w / 2 + 0.1, -0.68, 0, 1.6);
    m.solid(-w / 2, w / 2, -1.15, -0.66, 1.4, 0.7);
  },
});

/** One who stands in front of the gloves for a living, wearing two pillows and a saucepan. */
export const ready = piece({
  id: 'in_militarylab_ready',
  name: 'Ready for it',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { c: skin('waffle'), pan: yes('A saucepan on', true) },
  build(o, m) {
    m.toy(
      {
        name: 'clipboard bear',
        kind: 'once',
        secs: 2,
        sound: 'boing',
        says: [
          '“Again,” he said, and wrote it down.',
          'Two pillows and a saucepan. That’s science.',
          '“Didn’t feel a thing.” He’s stuffed.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.05, 0], by: 0.2, every: 0.67 }, () =>
          m.at({ scale: 1.3 }, () => {
            critter(m, {
              c: o.c,
              belly: 'butter',
              muzzle: 'butter',
              arms: 'front',
              fat: 1.1,
              body: () => {
                m.part(
                  'icing',
                  (t) => {
                    for (const s of [-1, 1])
                      warp(
                        t,
                        (q) => soft(q, -0.27, 0.27, -0.24, 0.24, -0.07, 0.07, 0.07),
                        (x, y, z) => {
                          const k = (1 - (x / 0.3) * (x / 0.3) * 0.5) * (1 - (y / 0.27) * (y / 0.27) * 0.5);
                          return [x, 0.3 + y, s * 0.24 + z * (0.6 + k)];
                        },
                      );
                  },
                  matt,
                );
                m.part(
                  'poppy',
                  (t) => {
                    hoop(t, 0, 0.32, 0, 0.315, 0.02, 22, 4);
                  },
                  half,
                );
              },
              head: () => {
                if (o.pan) {
                  m.part(
                    'steel',
                    (t) => {
                      drum(t, 0, 0, 0.1, 0.3, 0.215, 16, 0.015);
                    },
                    shiny,
                  );
                  m.part('ink', (t) => rod(t, v(0.2, 0.24, 0), v(0.5, 0.27, 0.02), 0.024, 6), half);
                }
              },
            });
            m.at({ at: [0, 0.36, -0.36], lean: 22 }, () => {
              m.part('crust', (t) => bx(t, 0, 0, 0, 0.26, 0.32, 0.02, 0.006));
              m.part('snow', (t) => chip(t, 0, 0.02, -0.013, 0.22, 0.25), flat);
              m.part(
                'leaf',
                (t) => {
                  for (let i = 0; i < 3; i++) {
                    rod(t, v(-0.06, 0.08 + i * 0.07, -0.018), v(-0.035, 0.06 + i * 0.07, -0.018), 0.008, 3);
                    rod(t, v(-0.035, 0.06 + i * 0.07, -0.018), v(0.02, 0.11 + i * 0.07, -0.018), 0.008, 3);
                  }
                },
                flat,
              );
            });
          }),
        ),
    );
  },
});

/** Helmets on a stair: the sensible one, the colander, the goldfish's, and the one with soup in. */
export const helmets = piece({
  id: 'in_militarylab_helmets',
  name: 'Helmets for every occasion',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('teal') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0, 0.3, 2.7, 0.92, 0.55, 0.03);
        bx(t, 0, 0, -0.25, 2.7, 0.5, 0.6, 0.03);
      },
      half,
    );
    m.part(
      'snow',
      (t) => {
        bx(t, 0, 0.9, 0.3, 2.78, 0.05, 0.6, 0.02);
        bx(t, 0, 0.48, -0.25, 2.78, 0.05, 0.64, 0.02);
      },
      half,
    );
    const on = (x: number, back: boolean, make: () => void) =>
      m.at({ at: [x, back ? 0.95 : 0.53, back ? 0.3 : -0.27] }, make);
    const bowl = (c: string, r = 0.24) =>
      m.part(
        c,
        (t) => {
          dome(t, 0, 0.04, 0, r, r * 1.0, 16, 6);
          drum(t, 0, 0, 0, 0.05, r * 1.2, 18, 0.015);
        },
        { gloss: 0.8 },
      );
    on(-0.9, true, () => {
      bowl('sunflower');
      m.part('snow', (t) => board(t, round(12, 0.07, 0, 0.16), -0.26, 0.04), half);
    });
    on(0, true, () => {
      bowl('leaf');
      m.part(
        'poppy',
        (t) => {
          rod(t, v(0, 0.26, 0), v(0, 0.44, 0), 0.015, 5);
        },
        half,
      );
      m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.8 }, () =>
        m.part(
          'poppy',
          (t) => {
            for (const s of [-1, 1]) bx(t, s * 0.14, 0.44, 0, 0.26, 0.02, 0.07, 0.008);
          },
          shiny,
        ),
      );
    });
    // The colander. There is always a colander.
    on(0.9, true, () => {
      m.part(
        'chrome',
        (t) => {
          dome(t, 0, 0.04, 0, 0.25, 0.23, 16, 6);
          hoop(t, 0, 0.04, 0, 0.26, 0.02, 18, 5);
          for (const s of [-1, 1])
            pipe(t, bend([s * 0.25, 0.05, -0.08], [s * 0.38, 0.06, 0], [s * 0.25, 0.05, 0.08], 4), 0.016, 4);
        },
        shiny,
      );
      m.part(
        'ink',
        (t) => {
          for (let k = 0; k < 2; k++)
            for (let i = 0; i < 9; i++) {
              const a = (i / 9) * TAU + k * 0.3;
              const [r, y] = [k ? 0.175 : 0.236, k ? 0.2 : 0.115];
              ball(t, cos(a) * r, y, sin(a) * r, 0.018, 1, 5, 3);
            }
        },
        flat,
      );
    });
    // For the goldfish: water on the inside.
    on(-0.9, false, () => {
      m.part(
        'sunflower',
        (t) => {
          hoop(t, 0, 0.05, 0, 0.2, 0.045, 18, 6);
        },
        shiny,
      );
      m.part('glass', (t) => ball(t, 0, 0.26, 0, 0.25, 1, 14, 8), glass);
      m.toy(
        {
          name: 'goldfish in a helmet',
          kind: 'once',
          secs: 2,
          sound: 'bubbles',
          says: ['“One small flop for a fish…”', 'She’s the test pilot.'],
        },
        () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.5 }, () =>
            m.at({ at: [0, 0.27, 0.09], deg: 90 }, () => {
              m.part(
                'marigold',
                (t) => {
                  egg(t, [0, 0, 0], 0.05, 0.065, 0.1, 9, 6);
                  facing(t, [v(0, 0, 0.08), v(0, 0.08, 0.17), v(0, -0.08, 0.17)], [1, 0, 0]);
                  facing(t, [v(0, 0, 0.08), v(0, 0.08, 0.17), v(0, -0.08, 0.17)], [-1, 0, 0]);
                },
                shiny,
              );
              eyes(m, 0.02, -0.07, 0.035, 0.014);
            }),
          ),
      );
    });
    // For soup. The spoon is standard issue.
    on(0, false, () => {
      m.part(
        'navy',
        (t) => {
          lathe(
            t,
            [
              p(0.12, 0),
              p(0.24, 0.1),
              p(0.26, 0.24),
              p(0.3, 0.25),
              p(0.3, 0.28),
              p(0.24, 0.27),
              p(0.2, 0.2),
              p(0, 0.2),
            ],
            18,
          );
        },
        shiny,
      );
      m.part('marigold', (t) => disc(t, 0, 0.235, 0, 0.22, 18), { ...flat, gloss: 1 });
      m.part(
        'leaf',
        (t) => {
          for (const [a, b] of [
            [0.06, 0.04],
            [-0.08, 0.07],
            [-0.01, -0.1],
          ] as const)
            ball(t, a, 0.24, b, 0.024, 0.5, 6, 3);
        },
        half,
      );
      m.part('chrome', (t) => rod(t, v(0.08, 0.22, 0.02), v(0.3, 0.44, 0.1), 0.014, 5), shiny);
      m.toy(
        {
          name: 'soup helmet',
          kind: 'once',
          secs: 2,
          sound: 'steam',
          says: ['Tomato. You wear it the other way up. Once.', 'Meals are provided.'],
        },
        () => {
          for (const s of [-1, 1])
            m.move(
              { k: 'flicker', at: [s * 0.07, 0.3, 0], by: 0.3, rate: 0.9, rise: 0.3 },
              () => m.part('snow', (t) => ball(t, s * 0.07, 0.36, 0, 0.045, 1.4, 7, 4), { casts: false }),
              false,
            );
        },
      );
    });
    on(0.9, false, () => {
      bowl('flamingo');
      m.part(
        'butter',
        (t) => {
          for (const s of [-1, 1])
            pipe(t, [v(s * 0.2, 0.14, 0), v(s * 0.34, 0.2, 0), v(s * 0.38, 0.36, 0)], [0.06, 0.05, 0.012], 8);
        },
        shiny,
      );
    });
    m.solid(-1.4, 1.4, -0.58, 0.6, 1.2);
    m.place([-1.85, 0, -0.3], 'watch', 'stand', -90);
  },
});

/** A crank, and a box. Everybody knows. Everybody jumps. */
export const jack = piece({
  id: 'in_militarylab_jack',
  name: 'Jack in the box',
  shelf: 'fun',
  zero: 'middle',
  params: { a: skin('blue'), b: skin('sunflower', 'And') },
  build(o, m) {
    m.part(o.a, (t) => bx(t, 0, 0, 0, 0.86, 0.8, 0.86, 0.05), half);
    m.part(
      o.b,
      (t) => {
        for (const y of [0.0, 0.72]) bx(t, 0, y, 0, 0.92, 0.09, 0.92, 0.03);
        badge(t, 0, 0.42, -0.44, 0.5, 0.02);
      },
      shiny,
    );
    m.part('ink', (t) => disc(t, 0, 0.815, 0, 0.3, 14), flat);
    m.toy(
      {
        name: 'jack in the box',
        kind: 'once',
        secs: 3,
        sound: 'boing',
        says: [
          'Pop! …You knew. You still jumped.',
          'We test it every day. We jump every day.',
          'He’s asked to be a jack in the garden.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [1, 0, 0], at: [0.46, 0.42, 0], rate: 1.33 }, () => {
          m.part(
            'chrome',
            (t) => {
              rod(t, v(0.42, 0.42, 0), v(0.58, 0.42, 0), 0.026, 6);
              rod(t, v(0.58, 0.42, 0), v(0.58, 0.64, 0), 0.026, 6);
            },
            shiny,
          );
          m.part('poppy', (t) => ball(t, 0.62, 0.64, 0, 0.055, 1, 8, 5), shiny);
        });
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.82, 0.42], by: 1.9, time: 0.15 }, () =>
          m.part(o.b, (t) => bx(t, 0, 0.8, 0, 0.88, 0.06, 0.88, 0.025), shiny),
        );
        appears(m, [0, 0.8, 0], () =>
          m.move({ k: 'bob', way: [0, 0.18, 0], every: 0.5 }, () => {
            m.part(
              'chrome',
              (t) => {
                const way = Array.from({ length: 34 }, (_, q) =>
                  v(cos(q * 0.98) * 0.17, 0.8 + q * 0.02, sin(q * 0.98) * 0.17),
                );
                pipe(t, way, 0.024, 4);
              },
              shiny,
            );
            m.at({ at: [0, 1.62, 0], scale: 1.25 }, () => {
              m.part('butter', (t) => ball(t, 0, 0, 0, 0.2, 1, 14, 8), half);
              eyes(m, 0.05, -0.18, 0.075, 0.03);
              m.part(
                'poppy',
                (t) => {
                  ball(t, 0, -0.02, -0.2, 0.045, 1, 8, 5);
                  for (const s of [-1, 1]) {
                    pipe(
                      t,
                      bend([0, 0.14, 0], [s * 0.16, 0.42, 0], [s * 0.36, 0.2, 0], 5),
                      [0.13, 0.1, 0.075, 0.05, 0.03, 0.015],
                      8,
                    );
                  }
                },
                half,
              );
              m.part(
                'gold',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.37, 0.18, 0, 0.04, 1, 7, 4);
                },
                shiny,
              );
              m.part(
                'ink',
                (t) =>
                  pipe(t, bend([-0.07, -0.08, -0.18], [0, -0.13, -0.2], [0.07, -0.08, -0.18], 4), 0.01, 4),
                flat,
              );
            });
          }),
        );
      },
    );
  },
});

/** The chart: how far, against how funny. It goes up. */
export const chart = piece({
  id: 'in_militarylab_chart',
  name: 'Chart of boings',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2, 1, 4, 0.1) },
  build(o, m) {
    const x = o.w / 2;
    m.part('snow', (t) => board(t, [p(-x, -0.6), p(x, -0.6), p(x, 0.6), p(-x, 0.6)], -0.04, 0.04, 0.012), {
      gloss: 0.4,
    });
    m.part(
      'gunmetal',
      (t) => {
        chip(t, -x + 0.14, -0.46, -0.045, 0.025, 0.94);
        chip(t, 0, -0.48, -0.045, o.w - 0.24, 0.025);
      },
      flat,
    );
    m.part(
      'poppy',
      (t) => {
        const n = 7;
        const at = (i: number) =>
          v(
            x - 0.22 - (i / (n - 1)) * (o.w - 0.5),
            -0.34 + [0, 0.14, 0.08, 0.3, 0.34, 0.6, 0.78][i]!,
            -0.055,
          );
        pipe(
          t,
          Array.from({ length: n }, (_, i) => at(i)),
          0.02,
          5,
        );
        for (let i = 0; i < n; i++) ball(t, ...at(i), 0.042, 1, 7, 4);
      },
      half,
    );
  },
});

/** The trampoline. What goes up must come down. It doesn't say in what order. */
export const tramp = piece({
  id: 'in_militarylab_tramp',
  name: 'Trampoline, with a pig',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('blue'), r: size('How wide', 1.05, 0.8, 1.5, 0.05) },
  build(o, m) {
    m.part(o.skin, (t) => hoop(t, 0, 0.42, 0, o.r, 0.08, 26, 7), shiny);
    m.part(
      'ink',
      (t) => {
        const n = 24;
        facing(
          t,
          Array.from({ length: n }, (_, i) => v(cos((i / n) * TAU) * o.r, 0.41, sin((i / n) * TAU) * o.r)),
          [0, 1, 0],
        );
      },
      half,
    );
    m.part(
      'chrome',
      (t) => {
        for (let i = 0; i < 6; i++) {
          const [c, q] = [cos((i / 6) * TAU) * o.r, sin((i / 6) * TAU) * o.r];
          rod(t, v(c, 0.4, q), v(c * 1.05, 0, q * 1.05), 0.04, 6);
        }
      },
      shiny,
    );
    m.solidRound(0, 0, o.r + 0.05, 0.5);
    // Round, both of them, which helps.
    const beast = (c: string, belly: string, pig: boolean) => {
      m.part(
        c,
        (t) => {
          ball(t, 0, 0.42, 0, 0.36, 1, 14, 9);
          for (const q of [-1, 1]) {
            ball(t, q * 0.16, 0.08, -0.04, 0.09, 0.9, 7, 4);
            pipe(t, [v(q * 0.3, 0.5, -0.05), v(q * 0.5, 0.74, -0.08)], [0.075, 0.06], 6);
            lathe(t, [p(0.1, 0.7), p(0, pig ? 0.88 : 0.96)], 6, q * 0.19, -0.02);
          }
          if (!pig)
            pipe(
              t,
              bend([0, 0.3, 0.32], [0.1, 0.3, 0.7], [0.05, 0.75, 0.6], 5),
              [0.05, 0.05, 0.045, 0.04, 0.035, 0.02],
              5,
            );
        },
        { gloss: 0.15 },
      );
      m.part(
        belly,
        (t) => {
          if (pig) pipe(t, [v(0, 0.46, -0.3), v(0, 0.46, -0.45)], 0.1, 12);
          else ball(t, 0, 0.38, -0.27, 0.13, 0.8, 9, 5);
        },
        { gloss: 0.2 },
      );
      m.part(
        'ink',
        (t) => {
          for (const q of [-1, 1]) {
            ball(t, q * 0.12, 0.58, -0.31, 0.034, 1.2, 6, 4);
            if (pig) ball(t, q * 0.036, 0.46, -0.455, 0.017, 1.3, 5, 3);
            else hoop(t, q * 0.12, 0.58, -0.35, 0.085, 0.015, 12, 4);
          }
          if (!pig) ball(t, 0, 0.45, -0.4, 0.026, 0.8, 5, 3);
        },
        shiny,
      );
    };
    const oink = () => beast('blush', 'rose', true);
    const cat = () => beast('ginger', 'cream', false);
    const y = 0.42;
    // Three goes, each higher than the last; and then nobody for a bit.
    const GOES = [
      [0.1, 0.7, 0.9],
      [0.8, 0.95, 1.7],
      [1.75, 1.2, 2.6],
    ] as const;
    const gone = 3.0;
    const back = 6.1;
    m.toy(
      {
        name: 'pig on a trampoline',
        kind: 'once',
        secs: 11.6,
        sound: 'boing',
        then: [
          ['oink', 0.3, 2],
          ['boing', 0.8, 2],
          ['boing', 1.75, 4],
          ['boing', gone, 9],
          ['whee', gone + 0.1],
          ['whee', back - 0.9, -5],
          ['boing', back, -2],
          ['meow', back + 0.4],
          ['whee', back + 1.5, -3],
          ['thump', back + 2.4],
          ['oink', back + 2.9, -2],
        ],
        says: [
          'Higher! HIGHER! …Not that high.',
          'He’ll be down in a minute. …Whose cat is that?',
          'We don’t know where the cat goes. The cat won’t say.',
          'Result: boing. Tick.',
        ],
      },
      () => {
        m.vanish([0, y, 0], () => m.at({ at: [0, y, 0] }, oink), {
          after: 0.1,
          lasts: back + 2.4 + 0.02 - 0.1,
          flat: true,
        });
        m.far(() => {
          for (const [after, lasts, up] of GOES)
            m.passes([0, 0, 0], () => m.at({ at: [0, y, 0] }, oink), { after, lasts, up });
          m.passes([0, 7, 0], () => m.at({ at: [0, y, 0] }, oink), { after: gone, lasts: 0.55 });
          // A shadow, getting bigger. Everybody has seen this film.
          for (const [q, r] of [0.3, 0.5, 0.75].entries())
            m.appear(
              [0, 0.425 + q * 0.004, 0],
              () => m.part('slate', (t) => disc(t, 0, 0.425 + q * 0.004, 0, r, 18), flat),
              {
                after: back - 1.2 + q * 0.4,
                lasts: 1.2 - q * 0.4,
                flat: true,
              },
            );
          m.passes([0, -7, 0], () => m.at({ at: [0, y + 7, 0] }, cat), {
            after: back - 0.5,
            lasts: 0.5,
          });
          m.passes([1.75, -y, 0.1], () => m.at({ at: [0, y, 0] }, cat), {
            after: back,
            lasts: 0.9,
            up: 1.5,
          });
          m.appear([1.75, 0, 0.1], () => m.at({ at: [1.75, 0, 0.1], deg: -20 }, cat), {
            after: back + 0.88,
            flat: true,
          });
          m.passes([0, -7, 0], () => m.at({ at: [0, y + 7, 0] }, oink), { after: back + 1.85, lasts: 0.55 });
        });
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'militarylab',
  name: 'Laboratory of the boing',
  w: 12.4,
  d: 7.8,
  h: 3.2,
  floor: 'check',
  paper: 'half',
  paint: { wall: 'mint', wall2: 'snow', floor: 'coral', floor2: 'peach', trim: 'teal', wood: 'larch' },
  says: [
    'Test forty-one. Boing. Test forty-two…',
    'Stand on the cross, please. Lovely. Now don’t.',
    'It’s perfectly safe. I’ve got a pillow on each side.',
    'Today’s helmet is tomato.',
    'We’re very close to a bigger boing.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 3.2, w: 1.5, h: 2.3, c: 'teal' },
    { kind: 'window', wall: 'left', along: 0.9, w: 2, h: 1.4, up: 1.2, bars: 'cross' },
    { kind: 'window', wall: 'back', along: 4.7, w: 1.6, h: 1.2, up: 1.4, bars: 'cross' },
  ],
  pieces: [
    { p: 'in_militarylab_gloves', wall: ['back', -2.1], o: { n: 5 } },
    { p: 'in_militarylab_ready', at: [2.5, 0, 0.75], deg: 125 },
    { p: 'in_militarylab_chart', wall: ['back', -1.0, 2.45], o: { w: 2.6 } },
    { p: 'in_militarylab_helmets', at: [-3.2, 0, 0.7], deg: 12 },
    { p: 'in_militarylab_jack', at: [-0.9, 0, -1.2], deg: 14 },
    { p: 'in_militarylab_tramp', at: [0.75, 0, -1.75], deg: 8 },
    { p: 'in_beanbag', at: [4.9, 0, -0.9], o: { skin: 'sunflower' } },
    { p: 'in_beanbag', at: [4.6, 0, 0.6], o: { skin: 'blue' } },
    { p: 'in_toys_lantern', at: [2.2, 0, 1.2], o: { drop: 0, skin: 'teal', power: 2.1, s: 1.5 } },
    { p: 'in_toys_lantern', at: [-2.4, 0, -0.4], o: { drop: 0, skin: 'teal', power: 2.1, s: 1.5 } },
    { p: 'in_doormat', at: [3.2, 0, -3.5], o: { w: 1.2, skin: 'teal' } },
  ],
};
export default room;
