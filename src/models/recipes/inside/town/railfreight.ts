import { catSitting, cup } from '../../../kit/shelves/insideHome';
import { good } from '../../../kit/shelves/insideGoods';
import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  sin,
  v,
  type P2,
} from '../../../../inside/shapes';
import { TAU, bx, chip, egg, face, flat, half, hands, lit, rod, shiny } from './_town';

/** The magnet yard: the signal box. Seven levers, seven signals, and one very small train that obeys them. */

/** The magnet, come in by the skylight, with the signalman's tea tray. It isn't giving it back. */
export const magnet = piece({
  id: 'in_railfreight_magnet',
  name: 'Magnet, with the tea tray',
  shelf: 'show',
  zero: 'ceiling',
  solid: 'none',
  params: { s: size('How big', 1, 0.6, 1.5, 0.05), drop: size('How far down', 0.75, 0.3, 2, 0.05) },
  build(o, m) {
    const k = o.s;
    const y = -o.drop;
    m.part(
      'gunmetal',
      (t) => {
        bx(t, 0, -0.1, 0, 0.8 * k, 0.1, 0.6 * k, 0.03);
        bx(t, 0, -0.26, 0, 0.44 * k, 0.18, 0.36 * k, 0.04);
      },
      half,
    );
    m.toy(
      {
        name: 'magnet',
        kind: 'once',
        secs: 4,
        sound: 'hum',
        says: [
          'It’s had the tray since Tuesday. Two sugars.',
          'Don’t wear your good belt in here.',
          'Down a bit… down a bit… and it’s gone up again.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, -0.95, 0], every: 4 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.4, 0], by: 0.05, every: 2 }, () => {
            m.part(
              'gunmetal',
              (t) => {
                rod(t, v(0, -0.2, 0), v(0, y - 0.05, 0), 0.02, 5);
                rod(t, v(0, 0.85, 0), v(0, -0.2, 0), 0.02, 5);
              },
              half,
            );
            // A horseshoe, upside down: red, with silver toes.
            m.part(
              'poppy',
              (t) =>
                pipe(
                  t,
                  [
                    v(-0.42 * k, y - 0.62 * k, 0),
                    v(-0.44 * k, y - 0.36 * k, 0),
                    ...Array.from({ length: 9 }, (_, i) =>
                      v(
                        -cos((i / 8) * Math.PI) * 0.44 * k,
                        y - 0.36 * k + sin((i / 8) * Math.PI) * 0.36 * k,
                        0,
                      ),
                    ),
                    v(0.44 * k, y - 0.36 * k, 0),
                    v(0.42 * k, y - 0.62 * k, 0),
                  ],
                  0.15 * k,
                  9,
                ),
              shiny,
            );
            m.part(
              'chrome',
              (t) => {
                for (const s of [-1, 1])
                  drum(t, s * 0.42 * k, 0, y - 0.84 * k, y - 0.6 * k, 0.155 * k, 14, 0.02);
              },
              shiny,
            );
            // The tray, stuck fast by its rim, and not one drop spilt.
            const ty = y - 0.89 * k;
            m.part(
              'steel',
              (t) => {
                for (const e of [-1, 1]) drum(t, e * 0.42 * k, 0, ty - 0.03, ty, 0.18 * k, 14, 0.01);
              },
              shiny,
            );
            m.part(
              'gunmetal',
              (t) => {
                for (const [x, z] of [
                  [-0.5, 0.0],
                  [0.5, 0],
                ] as const)
                  rod(t, v(x * 0.84 * k, ty, z), v(x * 1.2 * k, ty - 0.46, z), 0.014, 4);
              },
              shiny,
            );
            const low = ty - 0.48;
            m.part(
              'sunflower',
              (t) => {
                lathe(
                  t,
                  [
                    p(0, low),
                    p(0.6 * k, low),
                    p(0.66 * k, low + 0.06),
                    p(0.63 * k, low + 0.065),
                    p(0.58 * k, low + 0.02),
                    p(0, low + 0.02),
                  ],
                  24,
                );
              },
              shiny,
            );
            m.at({ at: [0, low + 0.02, 0], scale: 2.4 }, () => good(m, 'teapots', 0));
            cup(m, -0.33 * k, low + 0.02, -0.18, 'pool', 'coffee');
            cup(m, 0.36 * k, low + 0.02, -0.14, 'tomato', 'coffee');
            m.at({ at: [0.12, low + 0.02, -0.34], scale: 1.4 }, () => good(m, 'biscuits', 0));
            for (const s of [-1, 1])
              m.move({ k: 'flicker', at: [s * 0.42 * k, y - 0.98 * k, 0], by: 0.1, rate: 2.2 }, () =>
                m.part(
                  'neonyellow',
                  (t) =>
                    board(
                      t,
                      [
                        p(0, 0.12),
                        p(0.07, 0.12),
                        p(0.03, 0.02),
                        p(0.08, 0.02),
                        p(-0.03, -0.13),
                        p(0.005, -0.03),
                        p(-0.05, -0.03),
                      ].map(([a, b]) => p(a + s * 0.74 * k, b + y - 0.62 * k)),
                      0,
                      0.02,
                    ),
                  lit,
                ),
              );
          }),
        ),
    );
  },
});

/** The lever frame. Each pulls its own signal up, and lights its lamp green. */
export const levers = piece({
  id: 'in_railfreight_levers',
  name: 'Lever frame',
  shelf: 'work',
  zero: 'back',
  solid: 'own',
  params: { n: count('Levers', 7, 3, 9), apart: size('How far apart', 0.44, 0.34, 0.6, 0.02) },
  build(o, m) {
    const w = o.n * o.apart + 0.3;
    const cs = [
      'poppy',
      'marigold',
      'sunflower',
      'leaf',
      'pool',
      'periwinkle',
      'plum',
      'flamingo',
      'verdigris',
    ];
    const notes = [0, 2, 4, 5, 7, 9, 11, 12, 14];
    m.part(
      'gunmetal',
      (t) => {
        bx(t, 0, 0, -0.75, w, 0.28, 0.6, 0.05);
        for (const s of [-1, 1])
          rod(t, v(s * (w / 2 - 0.04), 0, -0.1), v(s * (w / 2 - 0.04), 2.02, -0.1), 0.04, 7);
      },
      half,
    );
    m.part('oak', (t) => bx(t, 0, 1.32, -0.1, w + 0.1, 0.08, 0.26, 0.02), half);
    m.part(
      'brass',
      (t) => {
        for (let i = 0; i < o.n; i++)
          bx(t, ((o.n - 1) / 2 - i) * o.apart, 0.27, -0.75, 0.13, 0.03, 0.5, 0.01);
      },
      shiny,
    );
    for (let i = 0; i < o.n; i++) {
      const x = ((o.n - 1) / 2 - i) * o.apart;
      const c = cs[i % 9]!;
      m.toy(
        {
          name: `lever ${i + 1}`,
          on: i === 2,
          sound: 'clunk',
          note: notes[i]!,
          says:
            [
              ['One’s the main line.'],
              ['Two’s the other main line.'],
              ['Three’s the kettle.'],
              ['Four’s for show.'],
              ['Five opens the biscuit tin.'],
              ['Six is the cat flap.'],
              ['Seven. We don’t pull seven. …Oh. It’s fine.'],
            ][i] ?? [],
        },
        () => {
          m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.2, -0.75], by: -0.62 }, () =>
            m.at({ at: [x, 0.2, -0.75], lean: 16 }, () => {
              m.part(c, (t) => rod(t, v(0, 0, 0), v(0, 0.76, 0), 0.036, 7), half);
              m.part(
                'chrome',
                (t) => {
                  rod(t, v(0, 0.74, 0), v(0, 1.0, 0), 0.028, 7);
                  ball(t, 0, 1.02, 0, 0.042, 1, 8, 5);
                },
                shiny,
              );
            }),
          );
          // Its signal: a post on the shelf, an arm that goes up, a lamp.
          m.move({ k: 'open', axis: [0, 0, 1], at: [x, 1.86, 0], by: 0.8 }, () => {
            m.part(
              c,
              (t) =>
                board(
                  t,
                  [
                    p(x + 0.03, 1.82),
                    p(x + 0.03, 1.9),
                    p(x - 0.27, 1.92),
                    p(x - 0.23, 1.86),
                    p(x - 0.27, 1.8),
                  ],
                  -0.16,
                  0.025,
                  0.006,
                ),
              half,
            );
            m.part(
              'snow',
              (t) =>
                board(
                  t,
                  [p(x - 0.17, 1.812), p(x - 0.17, 1.908), p(x - 0.21, 1.911), p(x - 0.21, 1.808)],
                  -0.166,
                  0.008,
                ),
              flat,
            );
          });
          m.part('neongreen', (t) => ball(t, x + 0.02, 1.7, -0.17, 0.05, 1, 9, 6), lit);
        },
      );
      m.part(
        'snow',
        (t) => {
          rod(t, v(x + 0.02, 1.4, -0.12), v(x + 0.02, 1.98, -0.12), 0.024, 6);
          ball(t, x + 0.02, 2.0, -0.12, 0.036, 1, 7, 4);
        },
        half,
      );
      m.part('tomato', (t) => ball(t, x + 0.02, 1.7, -0.165, 0.046, 1, 9, 6), { glow: 0.25, gloss: 1 });
    }
    m.solid(-w / 2, w / 2, -1.05, 0, 1.3);
    m.place([w * 0.24, 0, -1.55], 'work', 'work', 180);
  },
});

/** A shipping box, with a side let down, and somebody's life in it. */
export const crate = piece({
  id: 'in_railfreight_crate',
  name: 'A box to live in',
  shelf: 'beds',
  zero: 'back',
  solid: 'own',
  params: {
    w: size('Width', 2.4, 1.6, 3.4, 0.1),
    h: size('Height', 1.5, 1, 2.2, 0.1),
    skin: skin('two'),
    of: pick('Inside', ['sofa', 'bed', 'shop'], 'sofa'),
    y: size('Stood how high', 0, 0, 2.2, 0.1),
  },
  build(o, m) {
    const [w, h, y] = [o.w, o.h, o.y];
    const d = 0.95;
    m.at({ at: [0, y, 0] }, () => {
      m.part(
        o.skin,
        (t) => {
          bx(t, 0, 0, -d / 2, w, 0.1, d, 0.02);
          bx(t, 0, h - 0.08, -d / 2, w, 0.1, d, 0.02);
          for (const s of [-1, 1]) bx(t, s * (w / 2 - 0.03), 0, -d / 2, 0.08, h, d, 0.02);
          // Ribs.
          const n = Math.round(w / 0.22);
          for (let i = 0; i < n; i++)
            bx(t, -w / 2 + ((i + 0.5) * w) / n, 0.06, -0.05, (w / n) * 0.55, h - 0.1, 0.07, 0.012);
          const q = Math.round(d / 0.22);
          for (let i = 0; i < q; i++)
            for (const s of [-1, 1])
              bx(t, s * (w / 2 + 0.005), 0.06, -((i + 0.5) * d) / q, 0.04, h - 0.12, (d / q) * 0.55, 0.01);
        },
        half,
      );
      m.part(`${o.skin}-`, (t) => bx(t, 0, 0.06, -0.02, w - 0.08, h - 0.1, 0.03, 0.005), flat);
      m.part(
        'gunmetal',
        (t) => {
          for (const x of [-1, 1])
            for (const yy of [0, h])
              bx(t, x * (w / 2 - 0.05), yy - (yy ? 0.1 : 0.02), -d + 0.03, 0.16, 0.13, 0.12, 0.02);
        },
        half,
      );
      if (o.of === 'sofa') {
        m.part(
          'cream2',
          (t) => {
            bx(t, 0, 0.1, -0.48, w - 0.24, 0.32, 0.72, 0.08);
            bx(t, 0, 0.38, -0.2, w - 0.26, 0.46, 0.2, 0.08);
          },
          { gloss: 0 },
        );
        m.part('sunflower', (t) => bx(t, w * 0.28, 0.42, -0.42, 0.36, 0.34, 0.14, 0.06), { gloss: 0 });
        m.place([-w * 0.16, 0.44, -0.55], 'rest', 'sit');
      } else if (o.of === 'bed') {
        m.part(
          'snow',
          (t) => {
            bx(t, 0, 0.1, -0.5, w - 0.22, 0.2, 0.76, 0.06);
            bx(t, w / 2 - 0.36, 0.28, -0.5, 0.42, 0.14, 0.56, 0.06);
          },
          { gloss: 0 },
        );
        m.toy(
          {
            name: 'sleepy box',
            kind: 'once',
            secs: 2.4,
            sound: 'meow',
            says: ['She came in a box from Penzance. She’s never been back in a hurry.'],
          },
          () =>
            m.move({ k: 'bob', way: [0, 0.03, 0], every: 1.2 }, () => {
              m.part('lagoon', (t) => egg(t, -w * 0.1, 0.32, -0.5, w * 0.34, 0.13, 0.36, 16, 7), {
                gloss: 0,
              });
              m.at({ at: [w / 2 - 0.42, 0.38, -0.5], scale: 0.9 }, () => catSitting(m, 'ginger'));
            }),
        );
      } else {
        for (const yy of [0.1, h * 0.5])
          for (let i = 0; i < 4; i++)
            m.at({ at: [((i - 1.5) * (w - 0.3)) / 4, yy, -0.5], scale: 1.6 }, () =>
              good(m, ['parcels', 'balls', 'gifts', 'robots'][i]!, i),
            );
        m.part(o.skin, (t) => bx(t, 0, h * 0.5 - 0.05, -0.45, w - 0.1, 0.05, 0.74, 0.01), half);
      }
    });
    m.solid(-w / 2, w / 2, -d, 0, y + h, y);
  },
});

/** Washing, on a line from one box to another. All of it striped. It is a railway. */
export const line = piece({
  id: 'in_railfreight_washing',
  name: 'Washing out',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Length', 3, 1.4, 6, 0.1) },
  build(o, m) {
    const w = o.w;
    m.part('snow', (t) => pipe(t, bend([-w / 2, 0, 0], [0, -0.34, 0], [w / 2, 0, 0], 9), 0.01, 4), flat);
    m.toy(
      {
        name: 'washing',
        kind: 'once',
        secs: 2.4,
        sound: 'swish',
        says: ['Someone sent a pair of pants to Doncaster. By mistake. First class.'],
      },
      () => {
        const cs = ['tomato', 'pool', 'sunflower', 'snow', 'leaf'];
        for (let i = 0; i < 5; i++) {
          const u = (i + 0.7) / 5.4;
          const [x, y] = [-w / 2 + u * w, -0.68 * u * (1 - u)];
          m.move({ k: 'swing', axis: [1, 0, 0], at: [x, y, 0], by: 0.3, every: 1.2, phase: i * 0.17 }, () => {
            const k = Math.min(1, w / 3);
            m.part(
              cs[i]!,
              (t) => {
                const sock: P2[] = [
                  p(-0.06, 0),
                  p(0.06, 0),
                  p(0.06, -0.24),
                  p(0.17, -0.3),
                  p(0.17, -0.38),
                  p(-0.03, -0.38),
                  p(-0.06, -0.3),
                ];
                const vest: P2[] = [
                  p(-0.17, 0),
                  p(-0.09, 0),
                  p(-0.05, -0.1),
                  p(0.05, -0.1),
                  p(0.09, 0),
                  p(0.17, 0),
                  p(0.16, -0.42),
                  p(-0.16, -0.42),
                ];
                const pants: P2[] = [
                  p(-0.17, 0),
                  p(0.17, 0),
                  p(0.18, -0.16),
                  p(0.06, -0.2),
                  p(0, -0.27),
                  p(-0.06, -0.2),
                  p(-0.18, -0.16),
                ];
                const q = [vest, sock, pants, sock, vest][i]!;
                board(
                  t,
                  q.map(([a, b]) => p(x + a * k, y + b * k)),
                  -0.008,
                  0.016,
                );
              },
              { gloss: 0 },
            );
            if (i !== 3)
              m.part(
                'navy',
                (t) => {
                  const half2 = [0.14, 0.055, 0.155, 0, 0.14][i]!;
                  for (let j = 0; j < 2; j++)
                    chip(t, x, y - (0.16 + j * 0.1 - (i === 2 ? 0.1 : 0)) * k, -0.012, half2 * 2 * k, 0.035);
                },
                flat,
              );
          });
        }
      },
    );
  },
});

/** A very small train, on a line that goes right round the signalman. It stops if you ask it. */
export const train = piece({
  id: 'in_railfreight_train',
  name: 'A very small train',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: {
    r: size('How far round', 1.3, 0.8, 2.4, 0.05),
    cars: count('Wagons', 5, 2, 8),
    s: size('How big', 1, 0.8, 2, 0.05),
  },
  build(o, m) {
    const R = o.r;
    const g = 0.08 * o.s;
    m.part(
      'oat',
      (t) => {
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * TAU;
          const [c, s] = [cos(a), sin(a)];
          facing(
            t,
            [
              v(c * (R - g * 1.9) - s * 0.035, 0.014, s * (R - g * 1.9) + c * 0.035),
              v(c * (R + g * 1.9) - s * 0.035, 0.014, s * (R + g * 1.9) + c * 0.035),
              v(c * (R + g * 1.9) + s * 0.035, 0.014, s * (R + g * 1.9) - c * 0.035),
              v(c * (R - g * 1.9) + s * 0.035, 0.014, s * (R - g * 1.9) - c * 0.035),
            ],
            [0, 1, 0],
          );
        }
      },
      flat,
    );
    m.part(
      'steel',
      (t) => {
        for (const q of [R - g, R + g])
          pipe(
            t,
            Array.from({ length: 41 }, (_, i) => v(cos((i / 40) * TAU) * q, 0.03, sin((i / 40) * TAU) * q)),
            0.013,
            4,
          );
      },
      shiny,
    );
    const cs = ['tomato', 'sunflower', 'pool', 'leaf', 'plum', 'coral', 'marigold'];
    m.toy(
      {
        name: 'small train',
        on: true,
        sound: 'toot',
        says: [
          'The 4:15. It’s always the 4:15.',
          'Carries one biscuit at a time. Very safely.',
          'Next stop: here. Then here. Then here again.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.09 }, () => {
          for (let i = 0; i <= o.cars; i++) {
            const a = -1 + (i ? (0.36 + (i - 1) * 0.32) * (o.s / R) : 0);
            m.at(
              { at: [cos(a) * R, 0.03, sin(a) * R], deg: 180 - (a * 180) / Math.PI, scale: 1.1 * o.s },
              () => {
                m.part(
                  'ink',
                  (t) => {
                    for (const s of [-1, 1])
                      for (const z of [-0.08, 0.08])
                        pipe(t, [v(s * 0.06, 0.035, z), v(s * 0.095, 0.035, z)], 0.036, 8);
                  },
                  half,
                );
                if (!i) {
                  // (The front of the engine faces along the line.)
                  m.at({ deg: 180 }, () => {
                    m.part(
                      'verdigris',
                      (t) => {
                        pipe(t, [v(0, 0.13, -0.17), v(0, 0.13, 0.05)], 0.075, 11);
                        bx(t, 0, 0.05, 0.1, 0.17, 0.2, 0.13, 0.015);
                        bx(t, 0, 0.045, -0.03, 0.15, 0.03, 0.3, 0.01);
                      },
                      shiny,
                    );
                    m.part(
                      'poppy',
                      (t) => {
                        bx(t, 0, 0.245, 0.1, 0.2, 0.03, 0.17, 0.012);
                        bx(t, 0, 0.03, -0.19, 0.17, 0.035, 0.03, 0.01);
                      },
                      half,
                    );
                    m.part(
                      'gold',
                      (t) => {
                        lathe(t, [p(0.024, 0.19), p(0.03, 0.26), p(0.042, 0.28), p(0, 0.28)], 9, 0, -0.12);
                        ball(t, 0, 0.21, -0.02, 0.026, 1, 7, 4);
                      },
                      shiny,
                    );
                  });
                } else {
                  m.part(
                    cs[(i - 1) % 7]!,
                    (t) => bx(t, 0, 0.05, 0, 0.17, 0.05 + (i % 2) * 0.1, 0.25, 0.012),
                    half,
                  );
                  if (i % 2 === 0)
                    m.at({ at: [0, 0.1, 0], scale: i % 4 ? 0.95 : 0.8 }, () =>
                      good(m, i % 4 ? 'biscuits' : 'ducks', i),
                    );
                }
              },
            );
          }
        }),
    );
    // A hill, with a tunnel through it, and a sheep on top who has seen this train before.
    const a = 2.5;
    m.at({ at: [cos(a) * R, 0, sin(a) * R], deg: 90 - (a * 180) / Math.PI, scale: o.s }, () => {
      m.part('leaf', (t) => egg(t, 0, 0, 0, 0.42, 0.46, 0.3, 16, 8));
      m.part(
        'stone',
        (t) => {
          for (const q of [-1, 1])
            pipe(t, bend([q * 0.36, 0.0, -0.15], [q * 0.36, 0.52, 0], [q * 0.36, 0.0, 0.15], 8), 0.035, 6);
        },
        { gloss: 0.1 },
      );
      m.part(
        'ink',
        (t) => {
          for (const q of [-1, 1]) {
            const ring = [0, 1, 2, 3, 4, 5, 6].map((l) => {
              const b = (l / 6) * 3.1416;
              return v(q * 0.385, sin(b) * 0.27, cos(b) * 0.14);
            });
            facing(t, ring, [q, 0, 0]);
          }
        },
        flat,
      );
      m.toy(
        {
          name: 'sheep',
          kind: 'once',
          secs: 1.2,
          sound: 'moo',
          says: [
            'She’s a sheep. She learned it from a cow.',
            'Four hundred and twelve trains. All the same one.',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.6 }, () => {
            m.part(
              'snow',
              (t) => {
                egg(t, 0, 0.54, 0, 0.105, 0.075, 0.075, 9, 6);
                for (const q of [-1, 1]) egg(t, q * 0.05, 0.58, 0.01, 0.055, 0.045, 0.06, 7, 4);
              },
              { gloss: 0 },
            );
            m.part('ink', (t) => {
              egg(t, 0.02, 0.57, -0.085, 0.038, 0.045, 0.04, 8, 5);
              for (const q of [-1, 1]) rod(t, v(q * 0.05, 0.5, 0), v(q * 0.05, 0.43, 0), 0.012, 4);
            });
            m.part(
              'milk',
              (t) => {
                for (const q of [-1, 1]) ball(t, 0.02 + q * 0.016, 0.58, -0.122, 0.009, 1, 5, 3);
              },
              half,
            );
          }),
      );
    });
    // The station. Population: one duck, with a ticket.
    const b = -0.25;
    m.at(
      { at: [cos(b) * (R + g * 4.6), 0, sin(b) * (R + g * 4.6)], deg: 90 - (b * 180) / Math.PI, scale: o.s },
      () => {
        m.part('stone', (t) => bx(t, 0, 0, 0, 0.62, 0.07, 0.26, 0.015), { gloss: 0.1 });
        m.part(
          'poppy',
          (t) => {
            for (const q of [-1, 1]) rod(t, v(q * 0.26, 0.06, 0.09), v(q * 0.26, 0.4, 0.09), 0.012, 5);
            bx(t, 0, 0.4, 0.09, 0.66, 0.025, 0.16, 0.008);
          },
          half,
        );
        m.part('snow', (t) => bx(t, 0, 0.27, 0.095, 0.3, 0.08, 0.015, 0.004), flat);
        m.at({ at: [0.14, 0.07, -0.05], scale: 1.1 }, () => good(m, 'ducks', 0));
      },
    );
  },
});

/** The clock that is always right, which is more than the trains are. */
export const clock = piece({
  id: 'in_railfreight_clock',
  name: 'Station clock',
  shelf: 'walls',
  zero: 'ceiling',
  solid: 'none',
  params: { r: size('Size', 0.36, 0.24, 0.6, 0.02), drop: size('How far down', 0.35, 0.1, 1.5, 0.05) },
  build(o, m) {
    const y = -o.drop - o.r;
    m.part(
      'gunmetal',
      (t) => {
        for (const s of [-1, 1]) rod(t, v(s * o.r * 0.5, 0, 0), v(s * o.r * 0.5, y + o.r * 0.8, 0), 0.02, 5);
      },
      half,
    );
    m.toy(
      {
        name: 'station clock',
        kind: 'once',
        secs: 1.4,
        sound: 'bell',
        says: ['Dead on time. It’s everybody else who’s late.'],
      },
      () => {
        face(m, 0, y, 0, o.r, 'navy');
        hands(m, 0, y, -0.085, o.r, 'ink');
      },
    );
    m.part('navy', (t) => bx(t, 0, y - o.r * 1.12, 0.02, 0.05, o.r * 2.24, 0.02, 0.005), half);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'railfreight',
  name: 'Magnet yard',
  w: 11,
  d: 7,
  h: 3.8,
  floor: 'boards',
  paper: 'half',
  paint: {
    floor: 'larch',
    floor2: 'crust',
    wall: 'ivory',
    wall2: 'blue',
    trim: 'snow',
    one: 'blue',
    two: 'poppy',
    three: 'sunflower',
    wood: 'oak',
    metal: 'gunmetal',
  },
  says: [
    'It’s a very small train. But it’s a very big responsibility.',
    'Mind your keys near the magnet. Mind your teeth, if they’re that sort.',
    'We post people, sometimes. They like it. It’s roomy.',
    'Green means go. Red means tea.',
    'If a box purrs, it’s hers.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.4, w: 1.2, h: 2.3, c: 'leaf' },
    { kind: 'window', wall: 'back', along: -2.9, w: 1.9, h: 1.3, up: 2.05, bars: 'none' },
    { kind: 'window', wall: 'back', along: -0.9, w: 1.9, h: 1.3, up: 2.05, bars: 'none' },
    { kind: 'window', wall: 'left', along: 1.7, w: 2.2, h: 1.7, up: 1.3, bars: 'none' },
    { kind: 'window', wall: 'left', along: -0.9, w: 2.2, h: 1.7, up: 1.3, bars: 'none' },
    { kind: 'window', wall: 'front', along: 3, w: 2.2, h: 1.7, up: 0.9, bars: 'none' },
    { kind: 'window', wall: 'front', along: -3.6, w: 2.2, h: 1.7, up: 0.9, bars: 'none' },
  ],
  pieces: [
    { p: 'in_railfreight_levers', wall: ['back', -1.9], o: { n: 7, apart: 0.46 } },
    { p: 'in_railfreight_magnet', at: [0.2, 0, -0.55], o: { s: 1.15, drop: 0.35 } },
    // Home, in two boxes, one on the other.
    { p: 'in_railfreight_crate', wall: ['back', 3.75], o: { w: 2.6, h: 1.55, of: 'sofa', skin: 'two' } },
    {
      p: 'in_railfreight_crate',
      wall: ['back', 3.65],
      o: { w: 2.4, h: 1.25, of: 'bed', skin: 'one', y: 1.56 },
    },
    { p: 'in_railfreight_crate', wall: ['right', 1.0], o: { w: 2.3, h: 1.5, of: 'shop', skin: 'three' } },
    { p: 'in_railfreight_washing', at: [-3.7, 2.75, 1.3], deg: 6, o: { w: 2.7 } },
    { p: 'in_railfreight_train', at: [0.3, 0, -0.95], o: { r: 1.95, cars: 5, s: 1.6 } },
    { p: 'in_armchair', at: [3.6, 0, -0.9], deg: 60, o: { skin: 'leaf', pillow: 'sunflower' } },
    { p: 'in_side_table', at: [4.4, 0, 0.2], o: { on: 'lamp' } },
    { p: 'in_railfreight_clock', at: [4.7, 0, 1.9], o: { r: 0.34, drop: 0.25 } },
    { p: 'in_flag', wall: ['left', 0.4, 3.35], o: { w: 5, kind: 'bunting' } },
    { p: 'in_pendant', at: [-2.9, 0, -2.4], o: { skin: 'one', drop: 0.7, power: 1.4 } },
  ],
};
export default room;
