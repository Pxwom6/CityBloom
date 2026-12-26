import { wheel } from '../../../kit/shelves/insideCivic';
import { good } from '../../../kit/shelves/insideGoods';
import { count, piece, size, skin } from '../../../../inside/furniture';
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
  v,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { around, bx, chip, disc, flat, half, mat, plate, rod, shiny } from './_town';

/** The bus depot: a bus as big as a hall has put its nose through the wall, and is having its lunch. */

/** The giant bus's nose, chewing. Hoot, and it looks up. */
export const nose = piece({
  id: 'in_busdepot_nose',
  name: 'Nose of the giant bus',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 4.2, 3, 5.4, 0.1), h: size('Height', 3.1, 2.4, 3.8, 0.1), skin: skin('lemon') },
  build(o, m) {
    const [w, h] = [o.w, o.h];
    // Bricks it has pushed out of the wall on its way in.
    m.part(
      'brick',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const a = 0.15 + (i / 8) * 2.84;
          bx(t, cos(a) * (w / 2 + 0.16), sin(a) * (h - 0.1) + 0.12, -0.08, 0.36, 0.2, 0.2, 0.03);
        }
        for (const [x, z] of [
          [w / 2 + 0.3, -0.7],
          [-w / 2 - 0.25, -0.5],
          [w / 2 + 0.1, -1.15],
        ] as const)
          bx(t, x, 0, z, 0.3, 0.16, 0.18, 0.03);
      },
      { gloss: 0.1 },
    );
    m.part(o.skin, (t) => bx(t, 0, 0.62, -0.5, w, h - 0.62, 1.1, 0.24), shiny);
    m.part(
      'snow',
      (t) => {
        bx(t, 0, h - 0.24, -0.48, w - 0.12, 0.34, 1.02, 0.15);
        bx(t, 0, 1.36, -1.04, w - 0.02, 0.07, 0.06, 0.02);
      },
      half,
    );
    m.part('poppy', (t) => bx(t, 0, 1.43, -1.05, w + 0.01, 0.17, 0.05, 0.02), half);
    // Its windscreen is its eyes.
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) bx(t, s * w * 0.235, 1.72, -1.05, w * 0.43, h - 2.12, 0.07, 0.03);
      },
      half,
    );
    m.part(
      'glass-',
      (t) => {
        for (const s of [-1, 1]) bx(t, s * w * 0.235, 1.78, -1.075, w * 0.43 - 0.12, h - 2.24, 0.05, 0.02);
      },
      shiny,
    );
    m.toy(
      {
        name: 'giant bus',
        kind: 'once',
        secs: 2.4,
        sound: 'horn',
        says: [
          'HOOOOT.',
          'It likes traffic cones. It doesn’t like the number nine.',
          'We used to have a door there. Now we’ve got Gerald.',
        ],
      },
      () => {
        m.part(
          'milk',
          (t) => {
            for (const s of [-1, 1])
              board(t, round(18, 0.25, s * w * 0.225, 1.98 + (h - 3.1) * 0.5, 0.92), -1.13, 0.03, 0.01);
          },
          { gloss: 1, casts: false },
        );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, -4, 0], by: 0.018, every: 1.2 }, () =>
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1])
                board(t, round(14, 0.11, s * w * 0.225 + 0.05, 1.94 + (h - 3.1) * 0.5), -1.155, 0.02, 0.006);
            },
            shiny,
          ),
        );
        for (const s of [-1, 1]) {
          m.part('chrome', (t) => plate(t, s * (w / 2 - 0.48), 1.06, -1.04, 0.29, 0.07, 18), shiny);
          m.part('bulb', (t) => plate(t, s * (w / 2 - 0.48), 1.06, -1.1, 0.22, 0.04, 16), {
            glow: 0.95,
            casts: false,
            gloss: 1,
          });
          m.lamp([s * (w / 2 - 0.48), 1.0, -1.7], 'bulb', 1.1, 4);
        }
      },
    );
    for (const s of [-1, 1])
      m.part('cream2', (t) => plate(t, s * (w / 2 - 0.48), 1.06, -1.09, 0.2, 0.03, 16), shiny);
    // The mouth: a grille above, a bumper below that goes round and round, and a cone.
    m.part(
      'verdigris',
      (t) => {
        bx(t, 0, 0.86, -1.03, w - 1.75, 0.42, 0.07, 0.03);
      },
      half,
    );
    m.part(
      'verdigris--',
      (t) => {
        for (let i = 0; i < 5; i++) chip(t, 0, 0.91 + i * 0.075, -1.068, w - 1.95, 0.03);
      },
      flat,
    );
    m.move({ k: 'bob', way: [0, -0.16, 0], every: 1.5 }, () =>
      m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.55, 0], by: 0.03, every: 1.5 }, () => {
        m.part('coal', (t) => bx(t, 0, 0.42, -1.02, w + 0.1, 0.26, 0.42, 0.09), { gloss: 0.7 });
        m.part(
          'snow',
          (t) => {
            for (let i = 0; i < 6; i++) bx(t, (i - 2.5) * 0.34, 0.66, -1.14, 0.26, 0.13, 0.1, 0.035);
          },
          shiny,
        );
      }),
    );
    m.at({ at: [-0.35, 0.78, -1.26], tip: 78 }, () => {
      m.part(
        'marigold',
        (t) => {
          lathe(t, [p(0.17, 0), p(0.045, 0.52), p(0, 0.54)], 14);
          bx(t, 0, -0.04, 0, 0.42, 0.05, 0.42, 0.02);
        },
        half,
      );
      m.part(
        'snow',
        (t) => {
          lathe(t, [p(0.135, 0.13), p(0.105, 0.25)], 14);
          lathe(t, [p(0.083, 0.34), p(0.063, 0.42)], 14);
        },
        { gloss: 0.3, casts: false },
      );
    });
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) {
          pipe(t, [v(s * (w / 2 - 0.05), 2.2, -0.95), v(s * (w / 2 + 0.2), 2.3, -1.12)], 0.025, 5);
          bx(t, s * (w / 2 + 0.24), 2.05, -1.15, 0.18, 0.44, 0.06, 0.025);
        }
      },
      shiny,
    );
    m.solid(-w / 2 - 0.1, w / 2 + 0.1, -1.25, 0, h);
    m.place([0.9, 0, -2.0], 'work', 'work', 180);
  },
});

/** Where the drivers sit: the back seat of a bus, five across, taken out and brought indoors. */
export const backseat = piece({
  id: 'in_busdepot_backseat',
  name: 'The back seat',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { n: size('Seats', 5, 3, 6, 1), skin: skin('two') },
  build(o, m) {
    const w = o.n * 0.6;
    m.part('coal', (t) => bx(t, 0, 0, 0.02, w + 0.1, 0.26, 0.62, 0.04), half);
    for (let i = 0; i < o.n; i++) {
      const x = (i - (o.n - 1) / 2) * 0.6;
      m.part(
        i % 2 ? o.skin : `${o.skin}+`,
        (t) => {
          bx(t, x, 0.22, -0.04, 0.57, 0.24, 0.6, 0.08);
          bx(t, x, 0.4, 0.27, 0.57, 0.66, 0.17, 0.07);
        },
        { gloss: 0.15 },
      );
      m.part(
        'sunflower',
        (t) => {
          for (const [a, b] of [
            [-0.12, 0.62],
            [0.1, 0.8],
            [-0.02, 0.94],
          ] as const)
            plate(t, x + a, b, 0.187, 0.035, 0.01, 8);
        },
        flat,
      );
      m.place([x, 0.45, -0.02], i % 2 ? 'rest' : 'watch', 'sit');
    }
    m.part(
      'chrome',
      (t) => {
        for (const s of [-1, 1])
          pipe(
            t,
            [
              v(s * (w / 2 + 0.04), 0.2, -0.28),
              v(s * (w / 2 + 0.04), 0.66, -0.26),
              v(s * (w / 2 + 0.04), 0.66, 0.2),
            ],
            0.028,
            6,
          );
      },
      shiny,
    );
    m.toy(
      {
        name: 'bell push',
        kind: 'once',
        secs: 1,
        sound: 'ring',
        says: ['Ding! Everybody stands up. Force of habit.', 'Next stop, tea.'],
      },
      () => {
        m.part(
          'chrome',
          (t) => rod(t, v(w / 2 + 0.16, 0, 0.32), v(w / 2 + 0.16, 1.7, 0.32), 0.035, 8),
          shiny,
        );
        m.part('lemon', (t) => bx(t, w / 2 + 0.16, 1.05, 0.3, 0.14, 0.2, 0.14, 0.04), shiny);
        // Over it the sign that says so, wagging.
        m.move({ k: 'swing', axis: [0, 0, 1], at: [w / 2 + 0.16, 1.7, 0.3], by: 0.5, every: 0.33 }, () => {
          m.part('poppy', (t) => plate(t, w / 2 + 0.16, 1.92, 0.3, 0.24, 0.05, 16), {
            gloss: 0.6,
            glow: 0.9,
          });
          m.part('snow', (t) => plate(t, w / 2 + 0.16, 1.92, 0.268, 0.15, 0.02, 12), flat);
        });
        m.move({ k: 'open', way: [0, 0, 0.03] }, () =>
          m.part('poppy', (t) => plate(t, w / 2 + 0.16, 1.15, 0.23, 0.048, 0.04, 12), {
            gloss: 1,
            glow: 0.4,
          }),
        );
      },
    );
    m.solid(-w / 2, w / 2, -0.28, 0.35, 0.95);
  },
});

/** The coffee table: a steering wheel, which everybody turns without noticing. */
export const steer = piece({
  id: 'in_busdepot_wheel',
  name: 'Steering-wheel table',
  shelf: 'tables',
  zero: 'middle',
  solid: 'round',
  params: { r: size('Size', 0.7, 0.4, 1.1, 0.05) },
  build(o, m) {
    const r = o.r;
    m.part(
      'coal',
      (t) =>
        lathe(t, [p(0, 0), p(r * 0.62, 0), p(r * 0.62, 0.05), p(0.1, 0.12), p(0.08, 0.42), p(0, 0.42)], 18),
      half,
    );
    m.toy(
      {
        name: 'steering wheel',
        kind: 'once',
        secs: 2.4,
        sound: 'squeak',
        says: ['Left a bit. Right a bit. Lovely parking.', 'Mind the tea on the bends.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.8, every: 2.4 }, () => {
          m.part(
            'coal',
            (t) => {
              hoop(t, 0, 0.46, 0, r, 0.055, 26, 7);
              for (let i = 0; i < 3; i++)
                rod(t, v(0, 0.45, 0), v(cos(i * 2.094 + 0.5) * r, 0.46, sin(i * 2.094 + 0.5) * r), 0.045, 6);
            },
            { gloss: 0.8 },
          );
          m.part('lemon', (t) => drum(t, 0, 0, 0.42, 0.51, 0.19, 16, 0.03), shiny);
          m.at({ at: [r * 0.62, 0.5, 0.18], scale: 1.4 }, () => good(m, 'cups', 0));
          m.at({ at: [-r * 0.5, 0.5, 0.3], scale: 1.4 }, () => good(m, 'cups', 1));
          m.at({ at: [0, 0.51, 0], scale: 1.6 }, () => good(m, 'doughnuts', 1));
        }),
    );
    m.part('sky', (t) => drum(t, 0, 0, 0.49, 0.505, r * 0.96, 24, 0), { clear: true, gloss: 1 });
  },
});

/** Its pudding: cones on a plate, with a cherry on. */
export const cones = piece({
  id: 'in_busdepot_cones',
  name: 'A plate of cones',
  shelf: 'kitchen',
  zero: 'middle',
  solid: 'round',
  params: { r: size('Plate', 0.62, 0.4, 1, 0.05) },
  build(o, m) {
    const r = o.r;
    m.part(
      'snow',
      (t) =>
        lathe(t, [p(0, 0), p(r * 0.6, 0), p(r, 0.1), p(r * 0.97, 0.13), p(r * 0.6, 0.05), p(0, 0.05)], 24),
      shiny,
    );
    m.part('poppy', (t) => hoop(t, 0, 0.115, 0, r * 0.93, 0.016, 24, 5), half);
    m.toy(
      {
        name: 'cones',
        kind: 'once',
        secs: 1.8,
        sound: 'boing',
        says: ['Three cones and a cherry. Gerald’s pudding.', 'Don’t touch those. He’s counted them.'],
      },
      () => {
        for (const [x, z, y, k, ph] of [
          [-0.24, 0.1, 0.05, 1, 0],
          [0.25, 0.08, 0.05, 0.92, 0.3],
          [0.02, -0.2, 0.05, 1.12, 0.6],
        ] as const)
          m.move({ k: 'bob', way: [0, 0.2, 0], every: 0.6, phase: ph }, () =>
            m.at({ at: [x, y, z], scale: k, deg: x * 60 }, () => {
              m.part(
                'marigold',
                (t) => {
                  bx(t, 0, 0, 0, 0.36, 0.045, 0.36, 0.015);
                  lathe(t, [p(0.145, 0.04), p(0.035, 0.5), p(0, 0.515)], 14);
                },
                half,
              );
              m.part(
                'snow',
                (t) => {
                  lathe(t, [p(0.121, 0.16), p(0.093, 0.28)], 14);
                  lathe(t, [p(0.077, 0.35), p(0.057, 0.43)], 14);
                },
                { gloss: 0.3, casts: false },
              );
              if (z < 0) {
                m.part('icing', (t) => ball(t, 0, 0.53, 0, 0.085, 0.7, 11, 6), half);
                m.part('poppy', (t) => ball(t, 0, 0.61, 0, 0.06, 1, 10, 6), shiny);
              }
            }),
          );
      },
    );
  },
});

/** The bus wash, for the ones that fit: two great brushes and a small bus who loves it. */
export const wash = piece({
  id: 'in_busdepot_wash',
  name: 'Bus wash',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 2.4, 2, 3.2, 0.1), a: skin('blue'), b: skin('poppy') },
  build(o, m) {
    const w = o.w / 2;
    const h = 2.25;
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) bx(t, s * w, 0, 0.3, 0.16, h, 0.3, 0.04);
        bx(t, 0, h - 0.02, 0.3, o.w + 0.16, 0.24, 0.34, 0.05);
      },
      half,
    );
    m.toy(
      {
        name: 'bus wash',
        kind: 'once',
        secs: 4,
        sound: 'whirr',
        says: ['Behind the ears as well.', 'He comes in clean. He just likes the brushes.'],
      },
      () => {
        for (const s of [-1, 1])
          m.move({ k: 'spin', axis: [0, 1, 0], at: [s * (w - 0.36), 0, 0.3], rate: s * 0.7 }, () => {
            for (const [k, c] of [
              [0, o.a],
              [1, o.b],
            ] as const)
              m.part(
                c,
                (t) => {
                  for (let j = 0; j < 5; j++)
                    around(
                      5,
                      0.3,
                      (x, z) =>
                        pipe(
                          t,
                          [
                            v(s * (w - 0.36), 0.3 + j * 0.38 + k * 0.12, 0.3),
                            v(s * (w - 0.36) + x, 0.24 + j * 0.38 + k * 0.12, 0.3 + z),
                          ],
                          [0.05, 0.1],
                          5,
                        ),
                      j * 0.5 + k * 0.6,
                    );
                },
                { gloss: 0 },
              );
            m.part(
              'chrome',
              (t) => rod(t, v(s * (w - 0.36), 0, 0.3), v(s * (w - 0.36), h, 0.3), 0.045, 7),
              shiny,
            );
          });
        for (let i = 0; i < 8; i++)
          m.move(
            {
              k: 'flicker',
              at: [cos(i * 2.4) * 0.5, 0.6 + (i % 4) * 0.35, -0.2 + sin(i * 2.4) * 0.6],
              by: 0.1,
              rate: 0.5,
              rise: 0.6,
            },
            () =>
              m.part(
                'ice',
                (t) =>
                  ball(t, cos(i * 2.4) * 0.5, 0.6 + (i % 4) * 0.35, -0.2 + sin(i * 2.4) * 0.6, 0.12, 1, 8, 5),
                { clear: true, gloss: 1 },
              ),
          );
      },
    );
    // The small bus. Its eyes are shut.
    m.move(
      { k: 'swing', axis: [0, 0, 1], at: [0, 0.1, 0], by: 0.012, every: 0.7 },
      () => {
        m.part('sunflower', (t) => bx(t, 0, 0.24, 0.1, 0.86, 0.92, 1.9, 0.14), shiny);
        m.part(
          'snow',
          (t) => {
            bx(t, 0, 1.12, 0.1, 0.78, 0.09, 1.8, 0.04);
            for (const s of [-1, 1]) board(t, round(12, 0.06, s * 0.28, 0.45), -0.88, 0.04, 0.01);
          },
          half,
        );
        m.part(
          'glass-',
          (t) => {
            bx(t, 0, 0.7, -0.85, 0.72, 0.32, 0.03, 0.01);
            for (const s of [-1, 1])
              for (let i = 0; i < 3; i++) bx(t, s * 0.425, 0.68, -0.35 + i * 0.52, 0.03, 0.3, 0.4, 0.01);
          },
          shiny,
        );
        m.part(
          'milk',
          (t) => {
            for (const s of [-1, 1])
              pipe(
                t,
                bend(
                  [s * 0.17 - 0.09, 0.86, -0.875],
                  [s * 0.17, 0.76, -0.88],
                  [s * 0.17 + 0.09, 0.86, -0.875],
                  5,
                ),
                0.018,
                4,
              );
          },
          flat,
        );
        m.part(
          'coal',
          (t) => pipe(t, bend([-0.16, 0.42, -0.86], [0, 0.32, -0.9], [0.16, 0.42, -0.86], 5), 0.02, 5),
          half,
        );
      },
      false,
    );
    m.at({ at: [0, 0, 0.1] }, () => {
      for (const s of [-1, 1]) for (const z of [-0.55, 0.6]) wheel(m, s * 0.46, z, 0.19, 0.14, 'snow');
    });
    m.part('ice', (t) => disc(t, 0, 0.012, 0.1, w + 0.1, 24, 1), { crease: 0, casts: false, gloss: 1 });
    m.solid(-w - 0.08, w + 0.08, 0.1, 0.5, h);
    m.solid(-0.45, 0.45, -0.9, 1.05, 1.2);
    m.place([-w + 0.1, 0, -0.95], 'work', 'work', 200);
  },
});

/** The map of every route. The red one goes out, has a look round, and comes back to the biscuit. */
export const routes = piece({
  id: 'in_busdepot_map',
  name: 'Map of the routes',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2.6, 1.6, 4, 0.1) },
  build(o, m) {
    const w = o.w / 2;
    m.part('oak', (t) => bx(t, 0, -0.66, -0.03, o.w + 0.12, 1.32, 0.05, 0.02), half);
    m.part('cream2', (t) => bx(t, 0, -0.6, -0.055, o.w, 1.2, 0.02, 0.006), flat);
    m.part(
      'pool',
      (t) => pipe(t, bend([-w + 0.02, -0.3, -0.07], [0, 0.25, -0.07], [w - 0.02, -0.42, -0.07], 8), 0.06, 4),
      flat,
    );
    const lines: [string, V3[]][] = [
      [
        'tomato',
        [
          v(0.1, -0.05, 0),
          v(0.6 * w, -0.05, 0),
          v(0.75 * w, 0.2, 0),
          v(0.5 * w, 0.42, 0),
          v(-0.2 * w, 0.42, 0),
          v(-0.45 * w, 0.2, 0),
          v(-0.3 * w, -0.05, 0),
          v(0.1, -0.05, 0),
        ],
      ],
      ['leaf', [v(-0.85 * w, 0.4, 0), v(-0.6 * w, 0.05, 0), v(-0.6 * w, -0.42, 0), v(0.3 * w, -0.42, 0)]],
      ['plum', [v(0.85 * w, 0.42, 0), v(0.85 * w, -0.2, 0), v(0.4 * w, -0.25, 0), v(-0.8 * w, -0.25, 0)]],
    ];
    for (const [c, l] of lines) {
      m.part(
        c,
        (t) =>
          pipe(
            t,
            l.map(([x, y]) => v(x, y, -0.085)),
            0.024,
            4,
          ),
        { casts: false },
      );
      m.part(
        'snow',
        (t) => {
          for (const [x, y] of l) plate(t, x, y, -0.095, 0.045, 0.012, 9);
        },
        flat,
      );
    }
    m.at({ at: [0.1, -0.05, -0.1], lean: 82, scale: 1.15 }, () => good(m, 'biscuits', 0));
    m.toy(
      {
        name: 'route map',
        kind: 'once',
        secs: 4,
        sound: 'toot',
        says: ['The red one goes nowhere. It’s our best seller.', 'You are here. So’s the biscuit.'],
      },
      () =>
        m.move({ k: 'ride', way: [-1.1 * w, 0, 0], every: 4, phase: 0 }, () => {
          m.part('lemon', (t) => bx(t, 0.55 * w, 0.4, -0.13, 0.24, 0.13, 0.07, 0.03), shiny);
          m.part(
            'glass-',
            (t) => {
              for (let i = 0; i < 3; i++) chip(t, 0.55 * w - 0.07 + i * 0.07, 0.455, -0.168, 0.05, 0.045);
            },
            flat,
          );
        }),
    );
  },
});

/** Yellow lines and arrows on the floor, which people follow even when there is no bus. */
export const lines = piece({
  id: 'in_busdepot_lines',
  name: 'Lines on the floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 3, 1, 6, 0.1), d: size('Length', 5, 2, 8, 0.1) },
  build(o, m) {
    const [w, d] = [o.w / 2, o.d / 2];
    m.part(
      'sunflower',
      (t) => {
        for (const s of [-1, 1]) mat(t, s * w - 0.06, s * w + 0.06, -d, d, 0.01);
        for (let i = 0; i < 5; i++) {
          const x = -w + (i * o.w) / 5;
          facing(
            t,
            [
              v(x + 0.06, 0.01, d),
              v(x + 0.3, 0.01, d),
              v(x + 0.55, 0.01, d - 0.36),
              v(x + 0.31, 0.01, d - 0.36),
            ],
            [0, 1, 0],
          );
        }
      },
      flat,
    );
    m.part(
      'snow',
      (t) => {
        const q: P2[] = [
          [-0.12, -0.5],
          [0.12, -0.5],
          [0.12, 0.15],
          [-0.12, 0.15],
        ];
        for (const z of [-d + 0.75]) {
          facing(
            t,
            q.map(([a, b]) => v(a, 0.01, z + b)),
            [0, 1, 0],
          );
          facing(t, [v(-0.36, 0.01, z + 0.15), v(0.36, 0.01, z + 0.15), v(0, 0.01, z + 0.6)], [0, 1, 0]);
        }
      },
      flat,
    );
  },
});

/** A stop, indoors, and a duck who read the timetable, with all of hers in line behind her. */
export const stop = piece({
  id: 'in_busdepot_stop',
  name: 'Bus stop with a queue',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { n: count('Ducklings', 4, 1, 7), skin: skin('two') },
  build(o, m) {
    m.part(
      'gunmetal',
      (t) => {
        drum(t, 0, 0, 0, 0.07, 0.26, 16, 0.02);
        rod(t, v(0, 0.05, 0), v(0, 2.25, 0), 0.035, 7);
      },
      half,
    );
    // (It faces the door, whichever way the queue does.)
    m.at({ deg: 76 }, () => {
      m.part(o.skin, (t) => board(t, round(24, 0.34, 0, 2.05), -0.065, 0.05, 0.012), shiny);
      m.part('snow', (t) => board(t, round(22, 0.25, 0, 2.05), -0.085, 0.03, 0.008), half);
      // The bus on it, from in front.
      m.part(
        'blue',
        (t) => {
          bx(t, 0, 1.92, -0.095, 0.24, 0.24, 0.02, 0.03);
          for (const q of [-1, 1]) bx(t, q * 0.075, 1.885, -0.093, 0.05, 0.05, 0.016, 0.01);
        },
        half,
      );
      m.part('ice', (t) => bx(t, 0, 2.02, -0.108, 0.18, 0.09, 0.012, 0.012), half);
      m.part('cream2', (t) => bx(t, 0, 1.12, -0.05, 0.3, 0.42, 0.03, 0.01), half);
      m.part(
        'navy',
        (t) => {
          for (let i = 0; i < 5; i++)
            bx(t, i % 2 ? 0.03 : 0, 1.17 + i * 0.066, -0.07, i % 2 ? 0.16 : 0.22, 0.022, 0.01, 0.002);
        },
        flat,
      );
    });
    m.toy(
      {
        name: 'queue',
        kind: 'once',
        secs: 2.4,
        sound: 'quack',
        says: [
          'One and four halves to the pond, please.',
          'She’s been here since the last one. She thinks it’s her in the timetable.',
          'No pushing! They never push. It’s everybody else.',
        ],
      },
      () => {
        for (let i = 0; i <= o.n; i++) {
          const z = i ? 0.2 + i * 0.36 : -0.12;
          const k = i ? 1.5 : 3.6;
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [-0.5, 0, z], by: 0.2, every: 0.6, phase: i * 0.21 },
            () =>
              m.move({ k: 'bob', way: [0, 0.1, 0], every: 0.6, phase: i * 0.21 }, () => {
                m.at({ at: [-0.5, 0, z], scale: k }, () => good(m, 'ducks', 0));
                if (i) return;
                // Her hat, for town, and her bag.
                m.part(
                  'periwinkle',
                  (t) => {
                    drum(t, -0.5, z - 0.12, 0.56, 0.585, 0.15, 14, 0.008);
                    drum(t, -0.5, z - 0.12, 0.58, 0.66, 0.09, 12, 0.02);
                  },
                  { gloss: 0.1 },
                );
                m.part(
                  'poppy',
                  (t) => {
                    ball(t, -0.42, 0.65, z - 0.2, 0.035, 1, 7, 5);
                    bx(t, -0.78, 0.0, z - 0.1, 0.12, 0.17, 0.22, 0.03);
                    pipe(
                      t,
                      bend([-0.78, 0.16, z - 0.17], [-0.78, 0.3, z - 0.1], [-0.78, 0.16, z - 0.03], 5),
                      0.012,
                      4,
                    );
                  },
                  half,
                );
              }),
          );
        }
      },
    );
    m.solidRound(0, 0, 0.27, 2.2);
    m.solid(-0.8, -0.25, -0.4, 0.3 + o.n * 0.36, 0.4);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'busdepot',
  name: 'Giant-bus depot',
  w: 12.6,
  d: 7.4,
  h: 3.9,
  floor: 'concrete',
  paper: 'half',
  paint: {
    floor: 'mist',
    floor2: 'stone',
    wall: 'ivory',
    wall2: 'verdigris',
    one: 'verdigris',
    two: 'poppy',
    three: 'lemon',
    wood: 'oak',
  },
  says: [
    'Everybody wants the back seat. So now they’re all the back seat.',
    'You wait ages for a cup of tea, then three come at once.',
    'Don’t stand in front of Gerald when he’s hungry.',
    'Hold tight, please. It’s only a sofa, but hold tight.',
    'Is this the number nine? No. This is a kitchen.',
  ],
  openings: [
    { kind: 'gap', wall: 'front', along: 3.7, w: 3.6, h: 3.1 },
    { kind: 'door', wall: 'front', along: -1.4, w: 1.3, h: 2.3, c: 'verdigris' },
    { kind: 'window', wall: 'left', along: 1.6, w: 1.9, h: 1.4, up: 1.5 },
    { kind: 'window', wall: 'left', along: -1.2, w: 1.9, h: 1.4, up: 1.5 },
    { kind: 'window', wall: 'back', along: 5.05, w: 1.5, h: 1.4, up: 1.6 },
    { kind: 'window', wall: 'front', along: -4.6, w: 1.9, h: 1.4, up: 1.1 },
  ],
  pieces: [
    { p: 'in_busdepot_nose', wall: ['back', -0.6], o: { w: 4.2, h: 3.15 } },
    { p: 'in_busdepot_lines', at: [4.1, 0, -1.3], o: { w: 2.9, d: 4.6 } },
    { p: 'in_busdepot_wash', at: [4.6, 0, 1.75], o: { w: 2.5 } },
    { p: 'in_busdepot_map', wall: ['back', 3.05, 2.1], o: { w: 2 } },
    // The drivers’ lounge.
    { p: 'in_rug', at: [-3.7, 0, -0.35], o: { w: 4, d: 3.1, kind: 'stripes', a: 'verdigris', b: 'snow' } },
    { p: 'in_busdepot_backseat', at: [-3.7, 0, 0.95], o: { n: 5 } },
    { p: 'in_busdepot_backseat', at: [-5.6, 0, -1.2], deg: -90, o: { n: 3 } },
    { p: 'in_busdepot_wheel', at: [-3.5, 0, -0.85], o: { r: 0.72 } },
    { p: 'in_counter', wall: ['back', 4.4], o: { w: 2.2, skin: 'three', has: 'both' } },
    { p: 'in_busdepot_cones', at: [1.75, 0, 0.35] },
    { p: 'in_busdepot_stop', at: [1.55, 0, -1.75], deg: -90, o: { n: 4, skin: 'two' } },
    { p: 'in_clock', wall: ['back', 3.05, 3.2], o: { r: 0.3, kind: 'round', skin: 'two' } },
    { p: 'in_pendant', at: [-3.6, 0, -1.5], o: { skin: 'two', drop: 0.6, power: 1.4 } },
    { p: 'in_pendant', at: [0.9, 0, -2.2], o: { skin: 'two', drop: 0.5, power: 1.4 } },
    { p: 'in_pendant', at: [4.4, 0, -1.6], o: { skin: 'two', drop: 0.5, power: 1.4 } },
  ],
};
export default room;
