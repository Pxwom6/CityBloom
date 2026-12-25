import { fire } from '../../../kit/shelves/insideHome';
import { good } from '../../../kit/shelves/insideGoods';
import { count, piece, size, skin } from '../../../../inside/furniture';
import { speck } from '../../../../inside/shell';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, board, cos, drum, facing, lathe, p, pipe, sin, v } from '../../../../inside/shapes';
import { TAU, around, bx, chip, egg, flat, gull, half, lit, plate, rod, shiny } from './_town';

/** The landfill: the hut on top of the heap. Everything in it was thrown away, and it is the best sitting room in town. */

/** Eleven televisions, no two alike. Ten of them have the football on. One has a fish. */
export const tellies = piece({
  id: 'in_landfill_tellies',
  name: 'Eleven televisions',
  shelf: 'fun',
  zero: 'back',
  params: { s: size('Size', 1, 0.7, 1.4, 0.05) },
  build(o, m) {
    const k = o.s;
    const sets: [number, number, number, number, string][] = [
      [1.32, 0.5, 0.84, 0.66, 'walnut'],
      [0.48, 0.5, 0.72, 0.58, 'tomato'],
      [-0.42, 0.5, 0.96, 0.74, 'oak'],
      [-1.32, 0.5, 0.74, 0.62, 'verdigris'],
      [1.18, 1.17, 0.76, 0.62, 'sunflower'],
      [0.42, 1.09, 0.68, 0.54, 'gunmetal'],
      [-0.4, 1.25, 0.8, 0.62, 'periwinkle'],
      [-1.24, 1.13, 0.8, 0.66, 'mahogany'],
      [0.98, 1.8, 0.7, 0.56, 'coral'],
      [0.18, 1.88, 0.66, 0.54, 'snow'],
      [-0.72, 1.88, 0.84, 0.64, 'larch'],
    ];
    // They stand on a door, on two suitcases.
    m.part('lagoon', (t) => bx(t, 0, 0.4, -0.32, 3.7 * k, 0.09, 0.62, 0.02), half);
    m.part('brass', (t) => ball(t, 1.62 * k, 0.45, -0.66, 0.05, 1, 8, 5), shiny);
    m.part(
      'lagoon-',
      (t) => {
        for (const x of [-0.9, 0.5]) bx(t, x * k, 0.42, -0.625, 1.2, 0.045, 0.02, 0.006);
      },
      half,
    );
    for (const [x, i] of [
      [1.3, 1],
      [-1.3, 3],
    ] as const)
      m.at({ at: [x * k, 0, -0.32], scale: 1.75 }, () => good(m, 'suitcases', i));
    const c2 = [
      'walnut',
      'tomato',
      'oak',
      'verdigris',
      'sunflower',
      'gunmetal',
      'periwinkle',
      'mahogany',
      'coral',
      'snow',
      'larch',
    ];
    for (const c of c2)
      m.part(
        c,
        (t) => {
          for (const [x, y, w, h, q] of sets)
            if (q === c) bx(t, x * k, y * k + 0.0, -0.3, w * k, h * k, 0.48, 0.05);
        },
        half,
      );
    m.part(
      'ink',
      (t) => {
        for (const [x, y, w, h] of sets)
          bx(t, (x + w * 0.09) * k, (y + h * 0.13) * k, -0.53, w * 0.7 * k, h * 0.74 * k, 0.05, 0.04);
      },
      shiny,
    );
    m.part(
      'chrome',
      (t) => {
        for (const [x, y, w, h] of sets)
          for (const u of [0.35, 0.62])
            plate(t, (x - w * 0.38) * k, (y + h * u) * k, -0.54, 0.036 * k, 0.03, 8);
        for (const i of [8, 9, 5]) {
          const [x, y, , h] = sets[i]!;
          for (const s of [-1, 1])
            rod(t, v(x * k, (y + h) * k, -0.3), v((x + s * 0.17) * k, (y + h + 0.32) * k, -0.3), 0.01, 4);
        }
      },
      shiny,
    );
    const show = (i: number, make: (x: number, y: number, w: number, h: number) => void): void => {
      const [x, y, w, h] = sets[i]!;
      make((x + w * 0.09) * k, (y + h * 0.5) * k, w * 0.6 * k, h * 0.6 * k);
    };
    m.toy(
      {
        name: 'televisions',
        on: true,
        sound: 'click',
        says: [
          'Eleven tellies, one remote, and it’s for the garage.',
          'Goal! …Goal! …Goal! They’re not quite together.',
          'That one’s a fish tank. It’s the best thing on.',
        ],
      },
      () => {
        for (let i = 0; i < 11; i++) {
          if (i === 6) continue;
          show(i, (x, y, w, h) => {
            const kind = i % 4;
            m.part(
              ['leaf', 'neonblue', 'neonpink', 'cream2'][kind]!,
              (t) => chip(t, x, y - h / 2, -0.562, w, h),
              { glow: 0.75, casts: false, crease: 0 },
            );
            if (kind === 0) {
              m.part(
                'snow',
                (t) => {
                  chip(t, x, y - h / 2, -0.566, 0.012, h);
                  plate(t, x, y, -0.564, h * 0.16, 0.003, 12);
                },
                { glow: 0.6, casts: false, crease: 0 },
              );
              m.move({ k: 'ride', way: [-w * 0.8, 0, 0], every: 1.9 + i * 0.13, phase: 0 }, () =>
                m.part('bulb', (t) => plate(t, x + w * 0.4, y - h * 0.18, -0.566, h * 0.07, 0.004, 8), lit),
              );
            } else if (kind === 1)
              m.move({ k: 'bob', way: [0, h * 0.3, 0], every: 1.2 + i * 0.1 }, () =>
                m.part('sunflower', (t) => plate(t, x, y - h * 0.2, -0.566, h * 0.2, 0.004, 14), lit),
              );
            else if (kind === 2) {
              m.move({ k: 'swing', axis: [0, 0, 1], at: [x, y, 0], by: 0.3, every: 1.1 }, () =>
                m.part(
                  'snow',
                  (t) => {
                    plate(t, x, y + h * 0.1, -0.566, h * 0.2, 0.004, 14);
                    chip(t, x, y - h * 0.4, -0.567, h * 0.34, h * 0.34);
                  },
                  { glow: 0.8, casts: false, crease: 0 },
                ),
              );
            } else
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1])
                    plate(t, x + s * h * 0.17, y + h * 0.1, -0.566, h * 0.055, 0.003, 8);
                  pipe(
                    t,
                    bend(
                      [x - h * 0.2, y - h * 0.12, -0.568],
                      [x, y - h * 0.32, -0.568],
                      [x + h * 0.2, y - h * 0.12, -0.568],
                      5,
                    ),
                    0.011,
                    4,
                  );
                },
                { casts: false },
              );
          });
        }
        m.lamp([0, 1.2 * k, -0.4], 'neonblue', 1.2, 4.5);
      },
    );
    // The one with a fish in.
    show(6, (x, y, w, h) => {
      m.part('pool', (t) => chip(t, x, y - h / 2, -0.558, w, h), { glow: 0.5, casts: false, crease: 0 });
      m.part('sand', (t) => chip(t, x, y - h / 2, -0.561, w, h * 0.16), { casts: false, crease: 0 });
      m.part(
        'leaf',
        (t) => {
          for (const q of [-0.3, 0.34])
            pipe(
              t,
              bend(
                [x + q * w, y - h * 0.4, -0.565],
                [x + q * w + 0.06, y - h * 0.1, -0.565],
                [x + q * w - 0.02, y + h * 0.15, -0.565],
                4,
              ),
              0.014,
              4,
            );
        },
        { casts: false },
      );
      m.move({ k: 'swing', axis: [0, 1, 0], at: [x, 0, 1.1], by: 0.075, every: 4 }, () => {
        m.part(
          'marigold',
          (t) => {
            egg(t, x, y, -0.59, 0.085, 0.06, 0.025, 10, 5);
            board(t, [p(x + 0.07, y), p(x + 0.14, y + 0.055), p(x + 0.14, y - 0.055)], -0.6, 0.02);
          },
          shiny,
        );
        m.part('ink', (t) => ball(t, x - 0.045, y + 0.012, -0.612, 0.012, 1, 6, 4), shiny);
      });
    });
    m.solid(-1.85 * k, 1.85 * k, -0.64, 0, 2);
  },
});

/** The chandelier: forks, bottles, a bicycle wheel, and the good teaspoons. */
export const chandelier = piece({
  id: 'in_landfill_chandelier',
  name: 'Chandelier of forks and bottles',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { r: size('Size', 0.75, 0.4, 1.2, 0.05), drop: size('How far down', 0.8, 0.4, 1.6, 0.05) },
  build(o, m) {
    const [r, y] = [o.r, -o.drop];
    m.toy(
      {
        name: 'chandelier',
        dusk: true,
        sound: 'chime',
        says: ['Forty forks, a bike and a birthday.', 'It tinkles when a lorry goes by. It’s nearly a tune.'],
      },
      () => {
        m.part('bulb', (t) => around(6, r * 0.98, (x, z) => ball(t, x, y - 0.13, z, 0.055, 1.2, 8, 5)), lit);
        m.lamp([0, y - 0.3, 0], 'bulb', 1.5, 6);
      },
    );
    m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.25, every: 9 }, () => {
      m.part(
        'chrome',
        (t) => {
          rod(t, v(0, 0, 0), v(0, y, 0), 0.018, 5);
          pipe(
            t,
            Array.from({ length: 25 }, (_, i) => v(cos((i / 24) * TAU) * r, y, sin((i / 24) * TAU) * r)),
            0.026,
            6,
          );
          around(12, r, (x, z) => rod(t, v(0, y + 0.03, 0), v(x, y, z), 0.007, 3));
          drum(t, 0, 0, y - 0.05, y + 0.08, 0.055, 10, 0.012);
          // Forks and spoons, turn about.
          around(
            18,
            r * 0.84,
            (x, z, _a, i) => {
              const low = y - 0.2 - (i % 3) * 0.05;
              rod(t, v(x, y, z), v(x, low, z), 0.009, 4);
              if (i % 2) egg(t, x, low - 0.05, z, 0.034, 0.055, 0.012, 7, 4);
              else {
                bx(t, x, low - 0.04, z, 0.07, 0.03, 0.012, 0.004);
                for (const q of [-0.028, 0, 0.028])
                  rod(t, v(x + q, low - 0.03, z), v(x + q, low - 0.1, z), 0.0065, 3);
              }
            },
            0.1,
          );
        },
        shiny,
      );
      for (const [k, c] of ['pine', 'marigold', 'pool'].entries())
        m.part(
          c,
          (t) =>
            around(6, r * 0.98, (x, z, _a, i) => {
              if (i % 3 === k)
                lathe(
                  t,
                  [p(0.09, y - 0.3), p(0.095, y - 0.12), p(0.035, y - 0.02), p(0.035, y + 0.06)],
                  10,
                  x,
                  z,
                );
            }),
          { clear: true, gloss: 1, glow: 0.2 },
        );
    });
  },
});

/** The throne from a play that closed. It has a cushion now, and a leg made of books. */
export const throne = piece({
  id: 'in_landfill_throne',
  name: 'Throne, one leg books',
  shelf: 'seats',
  zero: 'middle',
  params: { skin: skin('tomato') },
  build(o, m) {
    m.part(
      'gold',
      (t) => {
        board(
          t,
          [
            p(-0.42, 0.42),
            p(0.42, 0.42),
            p(0.42, 1.62),
            p(0.3, 1.5),
            p(0.2, 1.78),
            p(0.1, 1.56),
            p(0, 1.92),
            p(-0.1, 1.56),
            p(-0.2, 1.78),
            p(-0.3, 1.5),
            p(-0.42, 1.62),
          ],
          0.24,
          0.1,
          0.025,
        );
        for (const s of [-1, 1]) {
          bx(t, s * 0.42, 0.72, 0, 0.12, 0.08, 0.6, 0.03);
          rod(t, v(s * 0.42, 0.4, -0.24), v(s * 0.42, 0.74, -0.24), 0.04, 7);
          ball(t, s * 0.42, 0.78, -0.3, 0.075, 1, 10, 6);
        }
        bx(t, 0, 0.36, 0, 0.9, 0.12, 0.66, 0.03);
        for (const [x, z] of [
          [0.36, -0.25],
          [0.36, 0.27],
          [-0.36, 0.27],
        ] as const)
          lathe(t, [p(0, 0), p(0.06, 0), p(0.04, 0.12), p(0.06, 0.36), p(0, 0.36)], 9, x, z);
      },
      shiny,
    );
    m.part(
      o.skin,
      (t) => {
        board(
          t,
          [p(-0.3, 0.55), p(0.3, 0.55), p(0.3, 1.36), p(0.2, 1.42), p(-0.2, 1.42), p(-0.3, 1.36)],
          0.17,
          0.09,
          0.035,
        );
        bx(t, 0, 0.46, -0.03, 0.74, 0.12, 0.6, 0.05);
      },
      { gloss: 0.1 },
    );
    for (const [i, c] of ['lagoon', 'marigold', 'plum', 'leaf', 'cream2'].entries())
      m.part(c, (t) => bx(t, -0.34 + (i % 2) * 0.02, i * 0.072, -0.22, 0.26, 0.07, 0.2, 0.01), half);
    m.place([0, 0.57, -0.06], 'rest', 'sit');
    m.solid(-0.48, 0.48, -0.34, 0.34, 0.9);
  },
});

/** Half a bath, with cushions, and taps at the arm for when you want to think. */
export const bath = piece({
  id: 'in_landfill_bath',
  name: 'Bath sofa',
  shelf: 'seats',
  zero: 'back',
  params: {
    w: size('Width', 2.1, 1.6, 2.8, 0.1),
    skin: skin('snow'),
    a: skin('marigold'),
    b: skin('lagoon'),
  },
  build(o, m) {
    const w = o.w;
    // The bath, front cut away: a trough bent round three sides.
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0.14, -0.46, w, 0.2, 0.86, 0.08);
        bx(t, 0, 0.2, -0.1, w, 0.62, 0.14, 0.06);
        for (const s of [-1, 1]) bx(t, s * (w / 2 - 0.05), 0.2, -0.42, 0.14, 0.52, 0.78, 0.06);
        pipe(
          t,
          [
            v(-w / 2 + 0.03, 0.74, -0.8),
            v(-w / 2 + 0.03, 0.76, -0.22),
            v(-w / 2 + 0.12, 0.83, -0.09),
            v(w / 2 - 0.12, 0.83, -0.09),
            v(w / 2 - 0.03, 0.76, -0.22),
            v(w / 2 - 0.03, 0.74, -0.8),
          ],
          0.065,
          8,
        );
      },
      shiny,
    );
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1])
          for (const z of [-0.8, -0.14]) {
            egg(t, s * (w / 2 - 0.16), 0.07, z, 0.075, 0.07, 0.09, 8, 5);
            rod(t, v(s * (w / 2 - 0.16), 0.08, z), v(s * (w / 2 - 0.2), 0.2, z), 0.045, 6);
          }
      },
      shiny,
    );
    m.toy(
      {
        name: 'bath tap',
        kind: 'once',
        secs: 1.8,
        sound: 'squeak',
        says: [
          'Hot for the reading light, cold for the wireless.',
          'Best sofa we ever had. You never lose a biscuit, it goes down the plug.',
        ],
      },
      () => {
        for (const s of [-1, 1])
          m.move({ k: 'spin', axis: [0, 1, 0], at: [w / 2 - 0.05, 0, -0.55 + s * 0.12], rate: 0.55 }, () =>
            m.part(
              'gold',
              (t) => {
                rod(
                  t,
                  v(w / 2 - 0.05, 0.74, -0.55 + s * 0.12),
                  v(w / 2 - 0.05, 0.94, -0.55 + s * 0.12),
                  0.026,
                  6,
                );
                for (let i = 0; i < 2; i++)
                  rod(
                    t,
                    v(w / 2 - 0.05 - cos(i * 1.57) * 0.08, 0.94, -0.55 + s * 0.12 - sin(i * 1.57) * 0.08),
                    v(w / 2 - 0.05 + cos(i * 1.57) * 0.08, 0.94, -0.55 + s * 0.12 + sin(i * 1.57) * 0.08),
                    0.02,
                    5,
                  );
              },
              shiny,
            ),
          );
      },
    );
    for (const [i, c] of [o.a, o.b, 'coral'].entries()) {
      const x = (1 - i) * (w - 0.3) * 0.33;
      m.part(
        c,
        (t) => {
          bx(t, x, 0.32, -0.5, (w - 0.32) / 3, 0.16, 0.66, 0.06);
          bx(t, x, 0.44, -0.2, (w - 0.36) / 3, 0.44, 0.15, 0.06);
        },
        { gloss: 0 },
      );
      m.place([x, 0.48, -0.5], i === 1 ? 'work' : 'rest', 'sit');
    }
    m.solid(-w / 2, w / 2, -0.88, 0, 0.8);
  },
});

/** A gull in a lampshade, who thinks it is a hat, and is right. */
export const gullLamp = piece({
  id: 'in_landfill_gull',
  name: 'Gull in a lampshade',
  shelf: 'pets',
  zero: 'middle',
  params: { s: size('How big', 1.7, 1, 3, 0.1), skin: skin('coral') },
  build(o, m) {
    // The hat stand is a hat stand. Everything else is not what it was.
    m.part(
      'walnut',
      (t) => {
        for (let i = 0; i < 3; i++)
          pipe(
            t,
            [
              v(0, 0.16, 0),
              v(cos(i * 2.094) * 0.2, 0.12, sin(i * 2.094) * 0.2),
              v(cos(i * 2.094) * 0.3, 0, sin(i * 2.094) * 0.3),
            ],
            0.03,
            6,
          );
        rod(t, v(0, 0.12, 0), v(0, 0.92, 0), 0.034, 7);
        drum(t, 0, 0, 0.9, 0.95, 0.24, 16, 0.015);
      },
      half,
    );
    m.toy(
      {
        name: 'gull',
        kind: 'once',
        secs: 1.8,
        sound: 'quack',
        says: [
          'He came with the lampshade.',
          'It’s a hat. Don’t tell him. It’s a hat.',
          'Mine. Mine. Mine. He means the biscuits.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.35, every: 1.8 }, () =>
          m.at({ at: [0, 0.95, 0], scale: o.s, deg: 12 }, () => {
            gull(m);
            m.part(
              o.skin,
              (t) =>
                lathe(
                  t,
                  [p(0.15, 0.385), p(0.148, 0.392), p(0.07, 0.54), p(0.066, 0.54), p(0.142, 0.385)],
                  14,
                  0,
                  -0.075,
                ),
              { gloss: 0.1 },
            );
            m.part(
              'sunflower',
              (t) => around(12, 0.147, (x, z) => ball(t, x, 0.375, z - 0.075, 0.012, 1.5, 5, 3)),
              half,
            );
          }),
        ),
    );
  },
});

/** A gramophone, with a traffic cone for a horn. */
export const gramophone = piece({
  id: 'in_landfill_gramophone',
  name: 'Gramophone, with a cone',
  shelf: 'fun',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'poppy',
      (t) => {
        // It stands on a post box. There is still a letter in it.
        drum(t, 0, 0, 0.1, 0.92, 0.3, 18, 0.03);
        drum(t, 0, 0, 0.92, 1.0, 0.34, 18, 0.03);
      },
      shiny,
    );
    m.part(
      'ink',
      (t) => {
        drum(t, 0, 0, 0, 0.12, 0.32, 18, 0.02);
        bx(t, 0, 0.72, -0.3, 0.32, 0.06, 0.03, 0.01);
      },
      half,
    );
    m.part('oak', (t) => bx(t, 0, 1.0, 0, 0.5, 0.16, 0.46, 0.025), half);
    m.toy(
      {
        name: 'gramophone',
        kind: 'switch',
        sound: 'jukebox',
        says: ['It only plays the one song. It’s about bins.', 'The cone gives it a lovely tone. Orange.'],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.6 }, () => {
          m.part('ink', (t) => drum(t, 0, 0, 1.17, 1.185, 0.21, 20, 0.003), shiny);
          m.part(
            'sunflower',
            (t) => {
              drum(t, 0, 0, 1.185, 1.19, 0.07, 12, 0);
              chip(t, 0.03, 1.188, -0.06, 0.02, 0.003);
            },
            flat,
          );
        });
        for (let i = 0; i < 3; i++)
          m.move(
            { k: 'flicker', at: [-0.2 + i * 0.25, 2.1 + (i % 2) * 0.15, -0.5], by: 0, rate: 0.55, rise: 0.5 },
            () =>
              m.part(
                ['neonpink', 'neonyellow', 'neonblue'][i]!,
                (t) => {
                  const [x, y] = [-0.2 + i * 0.25, 2.1 + (i % 2) * 0.15];
                  egg(t, x, y, -0.5, 0.055, 0.042, 0.02, 8, 4);
                  rod(t, v(x - 0.045, y, -0.5), v(x - 0.045, y + 0.2, -0.5), 0.011, 4);
                  rod(t, v(x - 0.045, y + 0.2, -0.5), v(x - 0.12, y + 0.14, -0.5), 0.016, 4);
                },
                lit,
              ),
          );
      },
    );
    m.part(
      'brass',
      (t) => pipe(t, [v(0.19, 1.16, 0.17), v(0.2, 1.5, 0.2), v(0.08, 1.62, 0.1)], 0.024, 6),
      shiny,
    );
    m.at({ at: [0.1, 1.62, 0.12], lean: -118, tip: 0 }, () => {
      m.part(
        'marigold',
        (t) => lathe(t, [p(0.04, -0.02), p(0.05, 0), p(0.27, 0.62), p(0.255, 0.62), p(0.04, 0.02)], 16),
        half,
      );
      m.part(
        'snow',
        (t) => {
          lathe(t, [p(0.127, 0.2), p(0.176, 0.34)], 16);
          lathe(t, [p(0.208, 0.43), p(0.247, 0.54)], 16);
        },
        { gloss: 0.3, casts: false },
      );
    });
    m.solidRound(0, 0, 0.36, 1.2);
  },
});

/** Wallpaper: a bit of everybody's. */
export const patches = piece({
  id: 'in_landfill_patches',
  name: 'Everybody’s wallpaper',
  shelf: 'walls',
  zero: 'wall',
  solid: 'none',
  params: { w: size('Width', 4, 1, 12, 0.1), h: size('Height', 2.6, 1, 4, 0.1), n: count('Look', 0, 0, 9) },
  build(o, m) {
    const cs = ['blush', 'pistachio', 'butter', 'sky', 'peach', 'lilac'];
    const cols = Math.max(1, Math.round(o.w / 0.85));
    const at: [number, number, number, number, number][] = [];
    for (let i = 0; i < cols; i++) {
      const x = -o.w / 2 + ((i + 0.5) * o.w) / cols;
      const cut = 0.35 + speck(i, o.n + 3) * 0.3;
      at.push([x, -o.h / 2, o.w / cols, o.h * cut, Math.floor(speck(i, o.n + 7) * 6)]);
      at.push([x, -o.h / 2 + o.h * cut, o.w / cols, o.h * (1 - cut), Math.floor(speck(i, o.n + 11) * 6)]);
    }
    for (const [k, c] of cs.entries()) {
      m.part(
        c,
        (t) => {
          for (const [x, y, w, h, q] of at) if (q === k) chip(t, x, y, -0.012, w, h);
        },
        flat,
      );
      m.part(
        ['coral', 'leaf', 'marigold', 'blue', 'tomato', 'plum'][k]!,
        (t) => {
          for (const [x, y, w, h, q] of at)
            if (q === k) {
              const nx = 3;
              const ny = Math.max(2, Math.round(h / 0.32));
              for (let i = 0; i < nx; i++)
                for (let j = 0; j < ny; j++) {
                  const [a, b] = [x - w / 2 + ((i + 0.5) * w) / nx, y + ((j + 0.5) * h) / ny];
                  if (k % 3 === 0 && (i + j) % 2)
                    facing(
                      t,
                      [
                        v(a - 0.04, b, -0.016),
                        v(a, b - 0.05, -0.016),
                        v(a + 0.04, b, -0.016),
                        v(a, b + 0.05, -0.016),
                      ],
                      [0, 0, -1],
                    );
                  else if (k % 3 === 1 && j === 0) chip(t, a, y, -0.016, 0.05, h);
                  else if (k % 3 === 2 && i === 0) chip(t, x, b, -0.016, w, 0.05);
                }
            }
        },
        flat,
      );
    }
  },
});

/** A stove out of a washing machine: the fire goes round where the socks did. */
export const stove = piece({
  id: 'in_landfill_stove',
  name: 'Washing-machine stove',
  shelf: 'kitchen',
  zero: 'back',
  params: { skin: skin('snow') },
  build(o, m) {
    m.part(o.skin, (t) => bx(t, 0, 0.05, -0.4, 0.95, 1.05, 0.76, 0.05), shiny);
    m.part(
      'gunmetal',
      (t) => {
        for (const x of [-0.36, 0.36])
          for (const z of [-0.12, -0.68]) rod(t, v(x, 0, z), v(x, 0.08, z), 0.04, 6);
        pipe(t, [v(0, 1.05, -0.35), v(0, 1.7, -0.35), v(0.12, 1.9, -0.3), v(0.12, 3, -0.3)], 0.1, 10);
        plate(t, 0, 0.5, -0.775, 0.36, 0.04, 22);
      },
      half,
    );
    m.part('soot', (t) => plate(t, 0, 0.5, -0.81, 0.27, 0.012, 20), flat);
    m.at({ at: [0, 0.32, -0.8], scale: 0.62 }, () => fire(m, 0, 0, 0, true));
    m.part(
      'chrome',
      (t) =>
        pipe(
          t,
          Array.from({ length: 21 }, (_, i) =>
            v(cos((i / 20) * TAU) * 0.3, 0.5 + sin((i / 20) * TAU) * 0.3, -0.84),
          ),
          0.035,
          6,
        ),
      shiny,
    );
    m.part(
      'blue',
      (t) => {
        plate(t, 0.32, 0.95, -0.78, 0.06, 0.03, 10);
        bx(t, -0.16, 0.92, -0.785, 0.4, 0.07, 0.02, 0.008);
      },
      half,
    );
    m.toy(
      {
        name: 'kettle',
        kind: 'once',
        secs: 2,
        sound: 'steam',
        says: ['Forty degrees, delicates.', 'It still does a spin at the end. Hold your tea.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.25 }, () =>
          m.at({ at: [-0.2, 1.1, -0.42], scale: 2 }, () => good(m, 'teapots', 2)),
        ),
    );
    m.solid(-0.48, 0.48, -0.84, 0, 1.1);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'landfill',
  name: 'Mountain of rubbish',
  w: 9.6,
  d: 6.4,
  h: 3.4,
  floor: 'boards',
  paper: 'planks',
  paint: {
    floor: 'larch',
    floor2: 'verdigris',
    wall: 'crust',
    wall2: 'larch',
    trim: 'cocoa',
    one: 'tomato',
    two: 'lagoon',
    three: 'marigold',
    wood: 'walnut',
    metal: 'soot',
  },
  says: [
    'Somebody threw that out. That! Look at it. It’s only got the one hole.',
    'We don’t shop. We wait.',
    'Sit anywhere. It’ll hold. It’ll probably hold.',
    'Best view in town. Don’t breathe in.',
    'I’ve got your old bike if you want it back. No? It’s the ceiling now.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.8, w: 1.2, h: 2.2, c: 'leaf' },
    { kind: 'window', wall: 'left', along: 0.8, w: 1.5, h: 1.2, up: 1.3, c: 'tomato' },
    { kind: 'window', wall: 'left', along: -1.4, w: 0.9, h: 0.9, up: 1.5, top: 'round', c: 'sunflower' },
    { kind: 'window', wall: 'back', along: -3.75, w: 1.2, h: 1.2, up: 1.3, c: 'blue', bars: 'cross' },
    { kind: 'window', wall: 'front', along: -2.9, w: 1.6, h: 1.2, up: 1.1, c: 'marigold' },
  ],
  pieces: [
    { p: 'in_landfill_patches', wall: ['back', 0.9, 1.75], o: { w: 7.6, h: 3, n: 2 } },
    { p: 'in_landfill_tellies', wall: ['back', -0.3], o: { s: 1 } },
    { p: 'in_landfill_stove', wall: ['back', 2.6] },
    { p: 'in_landfill_chandelier', at: [2.3, 0, -1.1], o: { r: 0.72, drop: 0.55 } },
    { p: 'in_rug', at: [0.2, 0, 0.3], o: { w: 3.4, d: 2.6, kind: 'check', a: 'tomato', b: 'cream2' } },
    { p: 'in_landfill_bath', at: [0.3, 0, -1.75], deg: 180, o: { w: 2.3 } },
    { p: 'in_landfill_throne', at: [2.7, 0, 0.5], deg: 62 },
    { p: 'in_landfill_gramophone', at: [-2.35, 0, 0.55], deg: -30 },
    { p: 'in_landfill_gull', at: [3.7, 0, 2.05], deg: 30, o: { s: 1.8 } },
    {
      p: 'in_island',
      at: [0.35, 0, 0.55],
      o: { of: 'cups', and: 'biscuits', skin: 'crust', kind: 'crates', w: 1.2, d: 0.6 },
    },
    { p: 'in_pegs', wall: ['right', -1.2, 1.5], o: { n: 3, of: 'coats', boots: true } },
    { p: 'in_book_pile', at: [-3.95, 0, 1.5], deg: -30, o: { n: 14, s: 1.6 } },
    {
      p: 'in_dog',
      at: [-1.9, 0, -1.4],
      deg: -140,
      o: { skin: 'oak', spots: true, pose: 'asleep', basket: true },
    },
  ],
};
export default room;
