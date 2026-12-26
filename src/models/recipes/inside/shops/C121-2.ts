import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  cos,
  dome,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  rad,
  sin,
  soft,
  v,
} from '../../../../inside/shapes';
import { appears, gores, shiny, someone, TAU } from './_highstreet';

/** The bow-fronted tea room: everything in it goes round in a curve, politely, and nobody will take the last one. */

const curve = (deg: number, r: number) => v(sin(rad(deg)) * r, 0, cos(rad(deg)) * r);

/** One long seat, bent like the front of the house, buttoned all the way. */
export const crescent = piece({
  id: 'in_c121_2_crescent',
  name: 'Crescent seat',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('Bend', 3.7, 1.6, 6, 0.1),
    turn: size('How far round', 126, 30, 200, 2),
    n: count('Places', 5, 1, 9),
    skin: skin('teal'),
    trim: skin('gold', 'Trim'),
  },
  build(o, m) {
    const { r } = o;
    const n = Math.max(6, Math.round(o.turn / 9));
    const at = (i: number) => -o.turn / 2 + (o.turn * i) / n;
    const around =
      (r0: number, y0: number, r1: number, y1: number, out: 1 | -1 | 0, up = 0) =>
      (t: number[]) => {
        for (let i = 0; i < n; i++) {
          const [a, b] = [at(i), at(i + 1)];
          const c = (a + b) / 2;
          const f = (d: number, q: number, y: number) => {
            const [x, , z] = curve(d, q);
            return v(x, y, z);
          };
          const nn = curve(c, 1);
          facing(t, [f(a, r0, y0), f(b, r0, y0), f(b, r1, y1), f(a, r1, y1)], [nn[0] * out, up, nn[2] * out]);
        }
      };
    m.part(
      o.skin,
      (t) => {
        around(r - 0.62, 0.12, r - 0.64, 0.4, -1)(t);
        around(r - 0.64, 0.4, r - 0.58, 0.47, -1, 1)(t);
        around(r - 0.58, 0.47, r - 0.14, 0.45, 0, 1)(t);
        around(r - 0.14, 0.45, r - 0.02, 1.06, -1, 0.2)(t);
        around(r - 0.02, 1.06, r + 0.1, 1.06, 0, 1)(t);
        around(r + 0.1, 0.12, r + 0.1, 1.06, 1)(t);
        for (const s of [0, n]) {
          const [x, , z] = curve(at(s), r - 0.28);
          ball(t, x, 0.42, z, 0.34, 0.9, 11, 7);
        }
      },
      { gloss: 0.12, crease: 50 },
    );
    m.part(
      o.trim,
      (t) => {
        const line = (q: number, y: number) =>
          Array.from({ length: n + 1 }, (_, i) => {
            const [x, , z] = curve(at(i), q);
            return v(x, y, z);
          });
        pipe(t, line(r + 0.04, 1.08), 0.045, 6);
        pipe(t, line(r - 0.63, 0.12), 0.035, 5);
      },
      shiny,
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        for (let i = 0; i < n; i++)
          for (const k of [0, 1]) {
            const [x, , z] = curve(at(i + 0.5 * (k + 1)), r - 0.1 + k * 0.05);
            ball(t, x, 0.68 + k * 0.2, z, 0.028, 1, 6, 3);
          }
      },
      { gloss: 0.4 },
    );
    for (let i = 0; i < n; i += 2) {
      const c = (at(i) + at(Math.min(n, i + 2))) / 2;
      const [x, , z] = curve(c, r - 0.26);
      const half = rad(o.turn / n) * r * 0.98;
      m.at({ at: [x, 0, z], deg: c }, () => m.solid(-half, half, -0.3, 0.34, 1));
    }
    for (let i = 0; i < o.n; i++) {
      const d = -o.turn / 2 + (o.turn * (i + 0.5)) / o.n;
      const [x, , z] = curve(d, r - 0.4);
      m.place([x, 0.46, z], i % 2 ? 'eat' : 'rest', 'sit', d);
    }
  },
});

/** The stand. Three floors of cake, and on the top, by itself, the last one. */
export const stand = piece({
  id: 'in_c121_2_stand',
  name: 'Cake stand, and the last one',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 1.1, 0.6, 2, 0.05), h: size('Height', 2.5, 1.4, 4, 0.1), skin: skin('snow') },
  build(o, m) {
    const { r, h } = o;
    m.part(
      'gold',
      (t) => {
        lathe(
          t,
          [p(0, 0), p(r * 0.62, 0), p(r * 0.6, 0.08), p(r * 0.2, 0.2), p(0.07, 0.4), p(0.06, h), p(0, h)],
          18,
        );
      },
      shiny,
    );
    const tiers = [
      [0.62, 1],
      [0.62 + (h - 0.62) * 0.42, 0.72],
      [0.62 + (h - 0.62) * 0.8, 0.44],
    ] as const;
    m.toy(
      {
        name: 'cake stand',
        on: true,
        sound: 'musicbox',
        says: [
          'It comes round again. So will you.',
          'Choose from the bottom. Then regret, upwards.',
          'It’s all homemade. Not our home.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.035 }, () => {
          for (const [y, k] of tiers) {
            m.part(
              o.skin,
              (t) =>
                lathe(
                  t,
                  [
                    p(0, y - 0.05),
                    p(r * k * 0.86, y - 0.04),
                    p(r * k, y + 0.05),
                    p(r * k * 0.96, y + 0.05),
                    p(r * k * 0.84, y),
                    p(0, y),
                  ],
                  26,
                ),
              { gloss: 0.8 },
            );
            m.part('gold', (t) => hoop(t, 0, y + 0.05, 0, r * k * 0.98, 0.018, 26, 4), shiny);
          }
          // Below: whole cakes with a slice out, tarts, buns with cherries.
          const [y0, k0] = tiers[0];
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU;
            m.at({ at: [cos(a) * r * k0 * 0.64, y0, sin(a) * r * k0 * 0.64] }, () => {
              if (i % 2 === 0) {
                m.part(['icing', 'choc', 'butter'][i / 2]!, (t) => drum(t, 0, 0, 0, 0.26, 0.25, 16, 0.05), {
                  gloss: 0.4,
                });
                m.part(
                  'snow',
                  (t) => {
                    hoop(t, 0, 0.25, 0, 0.19, 0.035, 12, 5);
                  },
                  { gloss: 0.3 },
                );
                m.part(
                  'tomato2',
                  (t) => {
                    for (let q = 0; q < 5; q++)
                      ball(t, cos(q * 1.26) * 0.19, 0.3, sin(q * 1.26) * 0.19, 0.04, 1, 6, 4);
                  },
                  shiny,
                );
              } else {
                m.part('waffle', (t) => lathe(t, [p(0, 0), p(0.13, 0), p(0.19, 0.16), p(0, 0.16)], 12), {
                  gloss: 0.1,
                });
                m.part(
                  i === 3 ? 'mintice' : 'icing',
                  (t) => {
                    ball(t, 0, 0.19, 0, 0.18, 0.65, 10, 5);
                    ball(t, 0, 0.3, 0, 0.1, 0.8, 8, 4);
                  },
                  { gloss: 0.4 },
                );
                m.part('tomato2', (t) => ball(t, 0, 0.41, 0, 0.055, 1, 8, 5), shiny);
              }
            });
          }
          const [y1, k1] = tiers[1];
          const cs = ['icing', 'mintice', 'butter', 'lilac', 'salmon', 'powder', 'choc'];
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * TAU;
            m.at({ at: [cos(a) * r * k1 * 0.66, y1, sin(a) * r * k1 * 0.66] }, () => {
              m.part(
                cs[i]!,
                (t) => {
                  drum(t, 0, 0, 0, 0.08, 0.13, 12, 0.035);
                  drum(t, 0, 0, 0.115, 0.195, 0.13, 12, 0.035);
                },
                { gloss: 0.3 },
              );
              m.part('snow', (t) => drum(t, 0, 0, 0.07, 0.125, 0.12, 12, 0));
            });
          }
        });
        // Nobody's looking at it. Everybody's looking at it.
        const y2 = tiers[2][0];
        m.part('snow', (t) => {
          const q = Array.from({ length: 25 }, (_, i) =>
            v(
              cos((i / 24) * TAU) * (i % 2 ? 0.2 : 0.24),
              y2 + 0.012,
              sin((i / 24) * TAU) * (i % 2 ? 0.2 : 0.24),
            ),
          );
          pipe(t, q, 0.02, 4);
        });
      },
    );
    const y = tiers[2][0];
    m.toy(
      {
        name: 'last one',
        kind: 'once',
        secs: 2.6,
        sound: 'chime',
        says: [
          'No, you have it. No, you. No, I couldn’t.',
          'The last one. It’s been there since Monday.',
          'We could halve it. — We could, but then there’d be the last half.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.16, 0], every: 1.3 }, () => {
          m.part(
            'waffle',
            (t) => lathe(t, [p(0, y + 0.02), p(0.1, y + 0.02), p(0.15, y + 0.14), p(0, y + 0.14)], 12),
            { gloss: 0.1 },
          );
          m.part(
            'icing',
            (t) => {
              ball(t, 0, y + 0.17, 0, 0.145, 0.65, 11, 5);
              ball(t, 0, y + 0.26, 0, 0.085, 0.85, 9, 5);
            },
            { gloss: 0.4 },
          );
          m.part('tomato2', (t) => ball(t, 0, y + 0.36, 0, 0.05, 1, 8, 5), shiny);
        });
        m.lamp([0, y + 0.8, -0.5], 'bulb', 0.9, 2.2);
      },
    );
    m.solidRound(0, 0, r * 0.9, h);
  },
});

/** The trolley, which goes round to everybody by itself, and never fast enough. */
export const trolley = piece({
  id: 'in_c121_2_trolley',
  name: 'Trolley that follows the curve',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { r: size('Its curve', 1.95, 1, 4, 0.05), skin: skin('snow') },
  build(o, m) {
    // Two gold lines in the floor to keep to.
    m.part(
      'gold',
      (t) => {
        for (const k of [-0.22, 0.22]) {
          const q = Array.from({ length: 23 }, (_, i) => {
            const [x, , z] = curve(-100 + (i / 22) * 200, o.r + k);
            return v(x, 0.012, z);
          });
          pipe(t, q, 0.016, 4);
        }
      },
      { gloss: 0.7, casts: false },
    );
    m.toy(
      {
        name: 'trolley',
        on: true,
        sound: 'squeak',
        says: [
          'Tea? Tea? Tea? … Tea?',
          'It stops for nobody. Hold out your cup.',
          'One wheel wants to be somewhere else.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 1.35, every: 15 }, () => {
          const [x, , z] = curve(0, o.r);
          m.at({ at: [x, 0, z] }, () => {
            m.part(
              'gold',
              (t) => {
                for (const a of [-1, 1])
                  for (const b of [-1, 1]) {
                    pipe(t, [v(a * 0.36, 0.1, b * 0.22), v(a * 0.36, 0.88, b * 0.22)], 0.018, 5);
                    ball(t, a * 0.36, 0.06, b * 0.22, 0.06, 1, 7, 5);
                  }
                pipe(t, bend([0.36, 0.86, -0.22], [0.56, 0.98, 0], [0.36, 0.86, 0.22], 5), 0.022, 5);
              },
              shiny,
            );
            m.part(
              o.skin,
              (t) => {
                for (const y of [0.28, 0.78]) soft(t, -0.42, 0.42, y, y + 0.04, -0.27, 0.27, 0.015);
              },
              { gloss: 0.7 },
            );
            m.part(
              'flamingo',
              (t) => {
                ball(t, 0.1, 0.96, 0, 0.17, 0.88, 13, 8);
                pipe(t, [v(-0.04, 0.92, 0), v(-0.17, 0.98, 0), v(-0.22, 1.1, 0)], [0.05, 0.035, 0.025], 6);
                pipe(t, bend([0.25, 1.04, 0], [0.44, 0.98, 0], [0.24, 0.87, 0], 5), 0.024, 5);
              },
              shiny,
            );
            m.part(
              'gold',
              (t) => {
                drum(t, 0.1, 0, 1.09, 1.12, 0.09, 11, 0.01);
                ball(t, 0.1, 1.15, 0, 0.035, 1, 7, 4);
              },
              shiny,
            );
            for (let i = 0; i < 3; i++)
              m.move({ k: 'flicker', at: [-0.24, 1.14, 0], by: 0.2, rate: 0.7 + i * 0.1, rise: 0.5 }, () =>
                m.part('snow', (t) => ball(t, -0.24 + i * 0.03, 1.18, 0, 0.055, 1, 7, 4), { casts: false }),
              );
            m.part(
              'powder',
              (t) => {
                for (const [a, b] of [
                  [-0.3, -0.14],
                  [-0.28, 0.15],
                ] as const)
                  lathe(t, [p(0, 0.82), p(0.035, 0.82), p(0.065, 0.92), p(0, 0.9)], 9, a, b);
                for (let i = 0; i < 4; i++)
                  drum(t, 0.05, 0, 0.32 + i * 0.035, 0.345 + i * 0.035, 0.15, 12, 0.006);
              },
              shiny,
            );
          });
        }),
    );
  },
});

/** A cup to sit in. Hold the handle; no, the other handle. */
export const cup = piece({
  id: 'in_c121_2_cup',
  name: 'Teacup to sit in',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('icing'), band: skin('red', 'Band') },
  build(o, m) {
    m.part(
      'snow',
      (t) => lathe(t, [p(0, 0), p(0.35, 0.0), p(0.66, 0.08), p(0.66, 0.11), p(0.34, 0.05), p(0, 0.05)], 24),
      { gloss: 0.8 },
    );
    m.part('gold', (t) => hoop(t, 0, 0.1, 0, 0.655, 0.018, 24, 4), shiny);
    m.toy(
      {
        name: 'teacup',
        kind: 'once',
        secs: 3,
        sound: 'whee',
        says: ['Stirred, not asked.', 'Clockwise for milk.', 'Wheee — manners! — eee.'],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.67 }, () => {
          m.part(
            o.skin,
            (t) => {
              lathe(
                t,
                [
                  p(0, 0.05),
                  p(0.2, 0.05),
                  p(0.2, 0.1),
                  p(0.4, 0.26),
                  p(0.5, 0.52),
                  p(0.54, 0.82),
                  p(0.49, 0.82),
                  p(0.45, 0.52),
                  p(0.34, 0.36),
                  p(0, 0.36),
                ],
                24,
              );
              pipe(t, bend([0.5, 0.72, 0], [0.98, 0.7, 0], [0.44, 0.32, 0], 7), 0.05, 7);
            },
            shiny,
          );
          m.part(
            o.band,
            (t) => {
              for (let i = 0; i < 9; i++)
                ball(t, cos((i / 9) * TAU) * 0.505, 0.58, sin((i / 9) * TAU) * 0.505, 0.06, 1, 7, 4);
              hoop(t, 0, 0.82, 0, 0.515, 0.026, 24, 4);
            },
            { gloss: 0.8 },
          );
          m.part('coffee', (t) => drum(t, 0, 0, 0.34, 0.4, 0.38, 18, 0.02), { gloss: 0.1 });
        }),
    );
    m.place([0, 0.4, 0.02], 'rest', 'sit');
  },
});

/** Hooks for hats: hands, each with its little finger out, as one does here. */
export const hooks = piece({
  id: 'in_c121_2_hooks',
  name: 'Little-finger hooks',
  shelf: 'walls',
  zero: 'wall',
  params: { n: count('Hooks', 5, 1, 9), gap: size('Apart', 0.62, 0.4, 1, 0.02) },
  build(o, m) {
    const w = o.n * o.gap;
    m.part('snow', (t) => soft(t, -w / 2 - 0.08, w / 2 + 0.08, -0.13, 0.13, -0.05, 0, 0.03), { gloss: 0.4 });
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1])
          pipe(t, [v(-w / 2 - 0.08, s * 0.13, -0.04), v(w / 2 + 0.08, s * 0.13, -0.04)], 0.016, 5);
      },
      shiny,
    );
    const tones = ['#f3c9a5', '#8a5a3c', '#e0a981', '#5f3b28', '#f7d9bd'];
    const hats = ['teal', '', 'sunflower', 'tomato', ''];
    m.toy(
      {
        name: 'little fingers',
        kind: 'once',
        secs: 2,
        sound: 'tap',
        says: [
          'Little fingers out at four o’clock. They know.',
          'It’s the only finger that’s invited.',
          'Hats on the finger. Umbrellas in the hand.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = (i - (o.n - 1) / 2) * o.gap;
          m.move(
            { k: 'swing', axis: [1, 0, 0], at: [x, 0, -0.05], by: 0.2, every: 0.5 + (i % 3) * 0.06 },
            () => {
              m.part(
                tones[i % 5]!,
                (t) => {
                  ball(t, x, 0, -0.2, 0.095, 0.85, 9, 6);
                  for (let k = 0; k < 3; k++) ball(t, x + 0.06 - k * 0.05, 0.02, -0.28, 0.034, 1, 6, 4);
                  pipe(
                    t,
                    [v(x - 0.075, 0.02, -0.24), v(x - 0.12, 0.06, -0.34), v(x - 0.13, 0.17, -0.38)],
                    [0.034, 0.03, 0.026],
                    6,
                  );
                },
                { gloss: 0.25 },
              );
              m.at({ at: [x, 0, -0.1], lean: -90 }, () =>
                m.part('snow', (t) => drum(t, 0, 0, -0.06, 0.05, 0.085, 10, 0.015), { gloss: 0.2 }),
              );
              const c = hats[i % 5];
              if (c)
                m.at({ at: [x - 0.12, 0.08, -0.36], lean: 62 }, () => {
                  m.part(
                    c,
                    (t) => {
                      drum(t, 0, 0, -0.02, 0.015, 0.24, 16, 0.01);
                      dome(t, 0, 0, 0, 0.13, 0.15, 12, 4);
                    },
                    { gloss: 0.1 },
                  );
                  m.part('snow', (t) => hoop(t, 0, 0.03, 0, 0.13, 0.022, 12, 4));
                });
            },
          );
        }
      },
    );
  },
});

/** The harp, and a harpist who has seen what people do to éclairs. */
export const harp = piece({
  id: 'in_c121_2_harp',
  name: 'Harp and harpist',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 2.3, 1.4, 3.2, 0.1), skin: skin('gold') },
  build(o, m) {
    const { h } = o;
    const top = (k: number) => h * (0.98 - 0.42 * k + 0.32 * k * k);
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.72, 0.62, 0, 0.12, -0.24, 0.24, 0.04);
        pipe(t, [v(-0.58, 0.1, 0), v(-0.6, h * 0.98, 0)], [0.07, 0.055], 9);
        pipe(
          t,
          Array.from({ length: 9 }, (_, i) => v(-0.6 + (i / 8) * 1.12, top(i / 8), 0)),
          [0.09, 0.075, 0.065, 0.06, 0.06, 0.065, 0.07, 0.08, 0.09],
          8,
        );
        ball(t, -0.6, h, 0, 0.12, 1, 10, 6);
      },
      shiny,
    );
    m.part('crust', (t) => pipe(t, [v(0.52, top(1), 0), v(-0.3, 0.14, 0)], [0.07, 0.17], 9), { gloss: 0.8 });
    m.toy(
      {
        name: 'harp',
        kind: 'once',
        secs: 3.6,
        sound: 'musicbox',
        says: [
          'Plinkle. That was for the lady with two éclairs.',
          'She only plays when somebody reaches for the last one.',
          'Forty-seven strings. She knows them all by name.',
        ],
      },
      () => {
        for (let i = 0; i < 9; i++) {
          const k = (i + 1) / 10;
          const x = -0.6 + k * 1.12;
          const y0 = 0.14 + ((x + 0.3) / 0.82) * (top(1) - 0.14);
          m.move({ k: 'bob', way: [0.012 * (i % 2 ? 1 : -1), 0, 0], every: 0.12 + i * 0.01 }, () =>
            m.part(
              i % 4 === 1 ? 'tomato' : 'snow',
              (t) => pipe(t, [v(x, Math.max(0.14, y0), 0), v(x, top(k), 0)], 0.008, 3),
              { casts: false },
            ),
          );
        }
        m.at({ at: [0.98, 0.1, 0.02], deg: 90 }, () => {
          someone(
            m,
            { face: { skin: 2, hair: 1, cut: 3, hat: 0, shirt: 5, glasses: false }, age: 44, wear: 'none' },
            { armL: [-78, 0], armR: [-62, 0] },
          );
          m.part(
            'periwinkle',
            (t) => {
              lathe(t, [p(0.42, 0.0), p(0.33, 0.3), p(0.21, 0.6)], 14);
              pipe(t, [v(0, 0.42, -0.04), v(0, 0.36, -0.24)], [0.2, 0.2], 9);
            },
            { gloss: 0.3 },
          );
        });
        for (let i = 0; i < 5; i++)
          m.move({ k: 'ride', way: [((i % 3) - 1) * 0.5, 1.1, -0.2], every: 1.8, phase: i * 0.2 }, () =>
            appears(m, [0, h * 0.7, -0.1], () =>
              m.part(
                ['tomato', 'teal', 'sunflower', 'plum', 'pool'][i]!,
                (t) => {
                  ball(t, -0.05, h * 0.7, -0.1, 0.065, 0.75, 8, 5);
                  pipe(
                    t,
                    [v(0.01, h * 0.7, -0.1), v(0.01, h * 0.7 + 0.26, -0.1), v(0.1, h * 0.7 + 0.2, -0.1)],
                    0.015,
                    4,
                  );
                },
                { casts: false },
              ),
            ),
          );
      },
    );
    m.solid(-0.75, 1.3, -0.35, 0.35, 1.4);
  },
});

/** A parasol of a lamp: pink silk and a fringe. */
export const shade = piece({
  id: 'in_c121_2_shade',
  name: 'Silk lampshade',
  shelf: 'lights',
  zero: 'ceiling',
  params: {
    r: size('How big', 0.62, 0.3, 1.2, 0.02),
    drop: size('How far down', 0.8, 0.2, 2.4, 0.1),
    a: skin('icing'),
    b: skin('snow', 'And'),
  },
  build(o, m) {
    const y = -o.drop - o.r * 0.7;
    m.part('gold', (t) => pipe(t, [v(0, 0, 0), v(0, y + o.r * 0.7, 0)], 0.012, 4), { casts: false });
    m.toy(
      {
        name: 'lamp',
        on: true,
        dusk: true,
        sound: 'click',
        says: ['Kinder than daylight. That’s what you pay for.'],
      },
      () => {
        const line = [
          p(o.r, y),
          p(o.r * 0.72, y + o.r * 0.36),
          p(o.r * 0.3, y + o.r * 0.6),
          p(o.r * 0.12, y + o.r * 0.72),
        ];
        for (const odd of [0, 1])
          m.part(odd ? o.b : o.a, (t) => gores(t, line, 12, odd), { glow: 0.45, casts: false });
        m.part(
          'gold',
          (t) => {
            for (let i = 0; i < 16; i++)
              ball(t, cos((i / 16) * TAU) * o.r, y - 0.035, sin((i / 16) * TAU) * o.r, 0.032, 1.3, 5, 3);
          },
          { gloss: 0.8, casts: false },
        );
        m.lamp([0, y - 0.15, 0], 'bulb', 1.2, 5);
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C121-2',
  name: 'Bow-fronted crescent',
  w: 11.2,
  d: 7.6,
  h: 4,
  shape: 'cut',
  floor: 'parquet',
  paper: 'dado',
  paint: {
    floor: 'birch',
    floor2: 'pinewood',
    wall: 'blush',
    wall2: 'cream',
    trim: 'snow',
    wood: 'birch',
    one: 'teal',
    two: 'icing',
    three: 'gold',
  },
  says: [
    'Milk in first? We don’t discuss it.',
    'One lump, or are you having a day?',
    'It’s four o’clock. It’s always four o’clock.',
    'Please don’t dunk near the harp.',
    'There’s one left. I only mention it.',
    'Little finger, sir. The other little finger.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.6, h: 2.6, top: 'arch', glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 2.2, w: 1.6, h: 1.9, up: 0.7, bars: 'cross' },
    { kind: 'window', wall: 'front', along: -2.2, w: 1.6, h: 1.9, up: 0.7, bars: 'cross' },
    { kind: 'window', wall: 'back', along: -1.5, w: 1.5, h: 1.8, up: 1.4, top: 'arch', bars: 'cross' },
    { kind: 'window', wall: 'back', along: 1.5, w: 1.5, h: 1.8, up: 1.4, top: 'arch', bars: 'cross' },
  ],
  pieces: [
    {
      p: 'in_rug',
      at: [0, 0, -0.35],
      o: { w: 5.2, d: 5.2, round: true, kind: 'rings', a: 'teal', b: 'blush' },
    },
    { p: 'in_c121_2_stand', at: [0, 0, -0.35], o: { r: 1.05, h: 2.15 } },
    { p: 'in_c121_2_trolley', at: [0, 0, -0.35], o: { r: 1.75 } },
    { p: 'in_c121_2_crescent', at: [0, 0, -0.55], o: { r: 3.95, turn: 116, n: 5 } },
    {
      p: 'in_table',
      at: [0, 0, 2.15],
      o: { w: 0.9, d: 0.9, round: true, laid: 'tea', places: 2, cloth: true, skin: 'teal' },
    },
    {
      p: 'in_table',
      at: [1.95, 0, 1.45],
      o: { w: 0.9, d: 0.9, round: true, laid: 'tea', places: 2, cloth: true, skin: 'teal' },
    },
    {
      p: 'in_table',
      at: [-1.95, 0, 1.45],
      o: { w: 0.9, d: 0.9, round: true, laid: 'tea', places: 2, cloth: true, skin: 'teal' },
    },
    { p: 'in_c121_2_harp', at: [4.05, 0, 0.2], deg: 24 },
    { p: 'in_c121_2_hooks', wall: ['left', -1.0, 1.55], o: { n: 4 } },
    { p: 'in_c121_2_cup', at: [3.35, 0, -2.0], deg: -30, o: { skin: 'icing', band: 'red' } },
    { p: 'in_c121_2_cup', at: [-2.35, 0, -2.55], deg: 200, o: { skin: 'powder', band: 'navy' } },
    { p: 'in_till', at: [-4.2, 0, -0.55], deg: -66, o: { w: 1.6, skin: 'teal', front: 'dots' } },
    { p: 'in_c121_2_shade', at: [2.4, 0, 0.6], o: { r: 0.6, drop: 0.6 } },
    { p: 'in_c121_2_shade', at: [-2.4, 0, 0.6], o: { r: 0.6, drop: 0.6 } },
  ],
};
export default room;
