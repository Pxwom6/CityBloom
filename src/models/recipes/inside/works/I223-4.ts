import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
import {
  outward,
  ball,
  bend,
  board,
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
  star,
  v,
  type P2,
  type Tris,
} from '../../../../inside/shapes';
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  glass,
  TAU,
  SIDES,
  egg,
  rod,
  plate,
  loop,
  mat,
  patch,
  appears,
  around,
  disc,
  eyes,
  facing2,
  mouse,
} from './_works-three';

/** The moon base: nobody weighs much, the kettle has a house of its own, and somebody has left the bathroom light on. */

const dust = { gloss: 0 };

/** A ring in the dust, with a dip in it. */
export const crater = piece({
  id: 'in_i223_4_crater',
  name: 'Crater',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    r: size('How big', 0.8, 0.2, 2, 0.05),
    rim: skin('mist', 'The edge'),
    dip: skin('gunmetal', 'The dip'),
  },
  build(o, m) {
    const r = o.r;
    m.part(
      o.rim,
      (t) => lathe(t, [p(r * 1.28, 0.005), p(r * 1.1, r * 0.09), p(r, r * 0.12), p(r * 0.86, 0.02)], 26),
      dust,
    );
    m.part(o.dip, (t) => disc(t, 0, 0.022, 0, r * 0.9, 26), dust);
    m.part(`${o.dip}-`, (t) => patch(t, round(20, r * 0.6, r * 0.1, r * 0.12, 0.85), 0.034), dust);
  },
});

/** Home, out of the big window. Tap it, and somebody waves. */
export const home = piece({
  id: 'in_i223_4_home',
  name: 'Home, from here',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('The window', 1.25, 0.7, 1.7, 0.05) },
  build(o, m) {
    const r = o.r;
    m.part('ink', (t) => plate(t, 0, 0, -0.01, r, 0.03, 34), { gloss: 0.3, glow: 0.2, casts: false });
    m.part('snow', (t) => loop(t, 0, 0, -0.06, r, 0.11, 34, 7), shiny);
    m.part('chrome', (t) => around(10, (c, s) => plate(t, c * r, s * r, -0.165, 0.035, 0.015, 8)), shiny);
    m.part(
      'paper',
      (t) => {
        for (let i = 0; i < 16; i++) {
          const a = i * 2.4;
          const k = Math.sqrt((i + 0.5) / 16) * r * 0.86;
          board(t, star(4, 0.035 + (i % 3) * 0.012, 0.012, cos(a) * k, sin(a) * k), -0.05, 0.006);
        }
      },
      lit,
    );
    const [ex, ey, R] = [r * 0.08, -r * 0.02, r * 0.56];
    m.toy(
      {
        name: 'home',
        sound: 'pop',
        says: [
          'That’s your house. Somebody’s left the bathroom light on.',
          'Hello! …They’ll get that on Thursday.',
          'Wave. Everybody’s down there except us.',
          'It looks so small. The bills still come.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [ex, ey, 0], rate: 0.006 }, () => {
          m.part('blue', (t) => plate(t, ex, ey, -0.05, R, 0.05, 30), { glow: 0.65, casts: false });
          m.part(
            'neongreen',
            (t) => {
              for (const [x, y, k, seed] of [
                [-0.3, 0.3, 0.42, 2],
                [0.35, 0.12, 0.36, 4],
                [-0.1, -0.45, 0.34, 7],
                [0.45, -0.42, 0.2, 1],
              ] as const) {
                const q: P2[] = [];
                for (let i = 0; i < 11; i++) {
                  const a = (i / 11) * TAU;
                  const e = R * k * (0.72 + speck(i, seed) * 0.5);
                  q.push(p(ex + x * R + cos(a) * e, ey + y * R + sin(a) * e * 0.8));
                }
                board(t, q, -0.108, 0.01);
              }
            },
            { glow: 0.55, casts: false },
          );
          m.part(
            'paper',
            (t) => {
              for (const [x, y, w] of [
                [-0.35, 0.68, 0.4],
                [0.4, 0.48, 0.34],
                [-0.55, -0.12, 0.3],
                [0.25, -0.7, 0.36],
              ] as const)
                board(t, round(12, R * w * 0.6, ex + x * R, ey + y * R, 0.3), -0.12, 0.008);
            },
            lit,
          );
        });
        // One lit window; and an arm out of it.
        appears(m, [ex - R * 0.1, ey + R * 0.15, -0.14], () => {
          m.part(
            'neonyellow',
            (t) => soft(t, ex - R * 0.22, ex + R * 0.02, ey + R * 0.02, ey + R * 0.26, -0.15, -0.12, 0.01),
            lit,
          );
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [ex - R * 0.1, ey + R * 0.2, 0], by: 0.45, every: 0.7 },
            () => {
              m.part(
                'tomato',
                (t) =>
                  pipe(
                    t,
                    [v(ex - R * 0.1, ey + R * 0.18, -0.16), v(ex - R * 0.1, ey + R * 0.56, -0.2)],
                    0.04,
                    7,
                  ),
                matt,
              );
              m.part(
                'peach',
                (t) => {
                  ball(t, ex - R * 0.1, ey + R * 0.66, -0.2, 0.062, 1, 9, 6);
                  for (const k of [-0.05, 0, 0.05])
                    rod(
                      t,
                      v(ex - R * 0.1 + k * 0.6, ey + R * 0.68, -0.2),
                      v(ex - R * 0.1 + k * 1.3, ey + R * 0.68 + 0.1, -0.2),
                      0.018,
                      5,
                    );
                },
                matt,
              );
            },
          );
        });
        m.lamp([0, -0.1, -0.9], 'screen', 1.4, 4);
      },
    );
  },
});

/** The first one up here. There is some argument about it. */
export const first = piece({
  id: 'in_i223_4_first',
  name: 'Who was first',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.15, 0.7, 1.6, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'chrome',
        (t) => {
          rod(t, v(0.55, 0, 0.1), v(0.55, 1.95, 0.1), 0.03, 7);
          rod(t, v(0.55, 1.9, 0.1), v(-0.32, 1.9, 0.1), 0.018, 5);
        },
        shiny,
      );
      m.solidRound(0.55, 0.1, 0.12, 2);
      m.place([-0.95, 0, -0.6], 'watch', 'float', 130);
      m.toy(
        {
          name: 'the first one up here',
          kind: 'once',
          secs: 2.4,
          sound: 'quack',
          says: [
            'Quack. (One small step.)',
            'We got here in July. He was already here. With a flag.',
            'He won’t say how. He just looks at you.',
            'Technically it’s all his.',
          ],
        },
        () => {
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0.55, 0, 0.1], by: 0.12, every: 1.2 }, () => {
            m.part(
              'pool',
              (t) => {
                for (let i = 0; i < 6; i++) {
                  const z = (k: number) => 0.1 + sin(k * 1.2) * 0.04;
                  facing2(t, [
                    v(0.52 - i * 0.14, 1.88, z(i)),
                    v(0.52 - (i + 1) * 0.14, 1.88, z(i + 1)),
                    v(0.52 - (i + 1) * 0.14, 1.32, z(i + 1)),
                    v(0.52 - i * 0.14, 1.32, z(i)),
                  ]);
                }
              },
              { gloss: 0.1, crease: 60 },
            );
            // Himself, on it.
            m.part(
              'sunflower',
              (t) => {
                board(t, round(14, 0.16, 0.12, 1.53, 0.72), 0.035, 0.012);
                board(t, round(12, 0.09, -0.02, 1.7), 0.03, 0.012);
                board(t, [p(0.24, 1.55), p(0.33, 1.67), p(0.2, 1.62)], 0.035, 0.012);
              },
              flat,
            );
            m.part(
              'marigold',
              (t) => board(t, [p(-0.1, 1.72), p(-0.19, 1.69), p(-0.1, 1.66)].reverse(), 0.03, 0.012),
              flat,
            );
          });
          m.move({ k: 'bob', way: [0, 0.42, 0], every: 2.4 }, () =>
            m.at({ at: [-0.1, 0, -0.15], deg: 8 }, () => {
              m.part(
                'snow',
                (t) => {
                  egg(t, 0, 0.32, 0.05, 0.31, 0.29, 0.38, 14, 8);
                  pipe(t, [v(0, 0.42, 0.32), v(0, 0.56, 0.48)], [0.13, 0.04], 7);
                  for (const s of SIDES)
                    pipe(t, [v(s * 0.27, 0.42, 0.02), v(s * 0.36, 0.26, 0)], [0.1, 0.085], 7);
                  hoop(t, 0, 0.56, -0.08, 0.2, 0.045, 18, 6);
                },
                satin,
              );
              m.part(
                'sunflower',
                (t) => {
                  ball(t, 0, 0.74, -0.1, 0.2, 1, 13, 8);
                },
                { gloss: 0.5 },
              );
              m.part(
                'marigold',
                (t) => {
                  egg(t, 0, 0.7, -0.3, 0.1, 0.034, 0.1, 9, 4);
                  for (const s of SIDES) egg(t, s * 0.13, 0.03, -0.08, 0.1, 0.035, 0.15, 8, 4);
                },
                satin,
              );
              eyes(m, 0, 0.81, -0.25, 0.08, 0.046);
              m.part('ice', (t) => ball(t, 0, 0.78, -0.12, 0.33, 0.98, 18, 11), glass);
              m.part(
                'tomato',
                (t) => {
                  soft(t, -0.1, 0.1, 0.36, 0.46, -0.3, -0.24, 0.015);
                },
                shiny,
              );
            }),
          );
        },
      );
    });
  },
});

/** A cat on a line, which is the only way anybody has found. */
export const floating = piece({
  id: 'in_i223_4_floating',
  name: 'Cat, on a line',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { up: size('How high', 2.2, 1, 3, 0.05), skin: skin('ginger') },
  build(o, m) {
    const c = o.skin;
    m.part(
      'gunmetal',
      (t) => {
        drum(t, 0, 0, 0, 0.1, 0.24, 16, 0.03);
        loop(t, 0, 0.14, 0, 0.07, 0.022, 12, 5);
      },
      satin,
    );
    m.toy(
      {
        name: 'cat, floating',
        on: true,
        sound: 'meow',
        says: [
          'Meow. (Slowly.)',
          'She always lands on her feet. We’re still waiting.',
          'She’s chasing a fish. The fish is ahead.',
          'She can’t knock anything off anything. She’s furious.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0.12, 0.22, 0], every: 6.5 }, () => {
          m.part(
            'tomato',
            (t) =>
              pipe(
                t,
                [
                  v(0, 0.14, 0),
                  v(0.35, 0.7, 0.05),
                  v(-0.15, 1.25, 0),
                  v(0.05, o.up - 0.35, 0),
                  v(0.02, o.up - 0.1, 0.1),
                ],
                0.018,
                5,
              ),
            satin,
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, o.up, 0], by: 0.35, every: 8 }, () =>
            m.at({ at: [0, o.up, 0], deg: 58, lean: -14 }, () => {
              m.part(
                c,
                (t) => {
                  egg(t, 0, 0, 0.12, 0.23, 0.22, 0.38, 13, 8);
                  pipe(
                    t,
                    bend([0, 0.08, 0.45], [0, 0.4, 0.66], [0.14, 0.42, 0.95], 6),
                    [0.06, 0.055, 0.05, 0.045, 0.04, 0.035, 0.025],
                    6,
                  );
                  for (const s of SIDES) {
                    pipe(t, [v(s * 0.13, -0.12, -0.12), v(s * 0.24, -0.28, -0.34)], [0.075, 0.062], 7);
                    pipe(t, [v(s * 0.13, -0.1, 0.32), v(s * 0.26, -0.26, 0.54)], [0.08, 0.065], 7);
                  }
                  ball(t, 0, 0.16, -0.32, 0.2, 0.95, 13, 8);
                  for (const s of SIDES) lathe(t, [p(0.07, 0.28), p(0, 0.44)], 6, s * 0.11, -0.3);
                },
                matt,
              );
              m.part(
                'cream2',
                (t) => {
                  egg(t, 0, -0.06, 0.08, 0.17, 0.17, 0.3, 11, 6);
                  egg(t, 0, 0.1, -0.47, 0.09, 0.06, 0.06, 9, 5);
                },
                matt,
              );
              m.part('icing', (t) => ball(t, 0, 0.13, -0.53, 0.022, 0.8, 6, 4), satin);
              eyes(m, 0, 0.21, -0.485, 0.08, 0.05);
              m.part('ice', (t) => ball(t, 0, 0.18, -0.32, 0.33, 1, 18, 11), glass);
              m.part(
                'snow',
                (t) => {
                  const q: Tris = [];
                  hoop(q, 0, 0, 0, 0.21, 0.04, 16, 5);
                  outward(t, (r) => {
                    for (let i = 0; i < q.length; i += 3)
                      r.push(q[i]!, 0.09 + q[i + 2]! * 0.95, -0.12 + q[i + 1]!);
                  });
                  soft(t, -0.17, 0.17, 0.12, 0.34, 0.0, 0.32, 0.05);
                },
                satin,
              );
              m.part(
                'tomato',
                (t) => {
                  for (const s of SIDES) plate(t, s * 0.08, 0.24, 0.0, 0.03, 0.02, 8);
                },
                shiny,
              );
            }),
          );
          // The fish: dried, and always just ahead.
          m.at({ at: [-0.95, o.up + 0.1, -0.52], deg: 30, tip: 20 }, () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.3, every: 4 }, () => {
              m.part(
                'pool',
                (t) => {
                  egg(t, 0, 0, 0, 0.17, 0.09, 0.06, 11, 6);
                  board(
                    t,
                    [p(0.14, 0), p(0.28, 0.1), p(0.24, 0), p(0.28, -0.1)].reverse(),
                    -0.02,
                    0.04,
                    0.008,
                  );
                },
                shiny,
              );
              m.part('ink', (t) => ball(t, -0.1, 0.02, -0.05, 0.016, 1, 5, 3), flat);
            }),
          );
        }),
    );
    m.place([0.9, 0, -0.75], 'watch', 'float', 140);
  },
});

/** The kettle has a dome of its own. It is the only thing up here with two of everything. */
export const tea = piece({
  id: 'in_i223_4_tea',
  name: 'The kettle’s own dome',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.75, 0.5, 1.1, 0.05), power: size('How bright', 1.6, 0.3, 3, 0.1) },
  build(o, m) {
    const r = o.r;
    m.part('snow', (t) => drum(t, 0, 0, 0, 0.62, r, 26, 0.06, r * 0.9), satin);
    m.part('tomato', (t) => lathe(t, [p(r * 0.985, 0.2), p(r * 0.985, 0.3)], 26), flat);
    m.part('chrome', (t) => lathe(t, [p(r * 0.92, 0.62), p(r * 0.92, 0.68), p(r * 0.8, 0.68)], 26), shiny);
    m.solidRound(0, 0, r, 1.6);
    m.toy(
      {
        name: 'kettle',
        dusk: true,
        sound: 'steam',
        says: [
          'It’s the most important room on the moon.',
          'Biscuits float. Tea floats. It’s all about timing.',
          'We’ve one airlock. It’s for the kettle.',
          'Boiling. It takes ages. So does everything.',
        ],
      },
      () => {
        m.at({ at: [0, 0.68, 0], scale: r / 0.75 }, () => {
          m.part(
            'teal',
            (t) => {
              egg(t, 0, 0.2, 0, 0.25, 0.2, 0.25, 15, 9);
              pipe(t, [v(-0.2, 0.18, 0), v(-0.33, 0.24, 0), v(-0.4, 0.35, 0)], [0.065, 0.05, 0.04], 7);
              pipe(t, bend([-0.12, 0.36, 0], [0, 0.66, 0], [0.12, 0.36, 0], 7), 0.026, 6);
              ball(t, 0, 0.42, 0, 0.04, 1, 7, 4);
            },
            shiny,
          );
          // Tea, by the ball, as it comes here.
          for (let i = 0; i < 3; i++)
            m.move({ k: 'bob', way: [0.05, 0.09, 0], every: 3 + i * 0.7, phase: i / 3 }, () =>
              m.part(
                'coffee',
                (t) =>
                  ball(
                    t,
                    -0.42 + i * 0.13,
                    0.5 + i * 0.05,
                    -0.1 + i * 0.06,
                    0.045 + (i % 2) * 0.015,
                    1,
                    8,
                    5,
                  ),
                { ...shiny, casts: false },
              ),
            );
        });
        m.part('bulb', (t) => lathe(t, [p(r * 0.86, 0.685), p(r * 0.86, 0.72), p(r * 0.8, 0.72)], 26), lit);
        m.lamp([0, 1.55, -0.55], 'bulb', o.power, 5);
      },
    );
    m.part(
      'ice',
      (t) => {
        const q: Tris = [];
        dome(q, 0, 0, 0, r * 0.88, r * 0.98, 22, 7);
        for (let i = 0; i < q.length; i += 3) t.push(q[i]!, 0.68 + q[i + 1]!, q[i + 2]!);
      },
      glass,
    );
    m.part('paper', (t) => egg(t, r * 0.42, 0.68 + r * 0.66, -r * 0.46, 0.07, 0.1, 0.03, 7, 4), lit);
    m.place([-r - 0.55, 0, -0.35], 'eat', 'float', 90);
  },
});

/** It IS cheese. It is not very good cheese. She has written to somebody. */
export const cheese = piece({
  id: 'in_i223_4_cheese',
  name: 'The tasting',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.7, 1.6, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'cheese',
        (t) => {
          egg(t, 0, 0.1, 0.12, 0.85, 0.45, 0.6, 18, 8);
        },
        { gloss: 0.4 },
      );
      m.part(
        'mist',
        (t) => {
          // Dust on it, everywhere but where she has been.
          egg(t, 0.1, 0.13, 0.2, 0.84, 0.46, 0.58, 18, 8);
        },
        dust,
      );
      m.part(
        'marigold',
        (t) => {
          for (const [x, y, z, r] of [
            [-0.42, 0.36, -0.3, 0.11],
            [-0.18, 0.2, -0.46, 0.08],
            [-0.62, 0.14, -0.24, 0.09],
          ] as const)
            egg(t, x, y, z, r, r * 0.8, r * 0.5, 9, 5);
        },
        dust,
      );
      m.solidRound(0, 0.1, 0.75, 0.6);
      m.toy(
        {
          name: 'mouse, tasting',
          kind: 'once',
          secs: 2,
          sound: 'squeak',
          says: [
            'It IS cheese. It’s not very GOOD cheese.',
            'Two out of ten. Dusty.',
            'Notes of… moon.',
            'She’s come a long way for this. She’s writing a letter.',
          ],
        },
        () =>
          m.at({ at: [-0.7, 0, -0.72], deg: 150, scale: 1.7 }, () => {
            m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, 0], by: 0.14, every: 1 }, () => {
              mouse(m, 'snow');
              m.part('ice', (t) => ball(t, 0, 0.24, -0.04, 0.16, 1, 14, 9), glass);
              m.part(
                'chrome',
                (t) => {
                  rod(t, v(0.1, 0.14, -0.08), v(0.12, 0.38, -0.16), 0.01, 4);
                  for (const k of [-0.02, 0, 0.02])
                    rod(t, v(0.12 + k, 0.37, -0.157), v(0.125 + k, 0.45, -0.18), 0.006, 3);
                },
                shiny,
              );
              m.part('cheese', (t) => ball(t, 0.125, 0.45, -0.18, 0.035, 0.9, 6, 4), satin);
            });
          }),
      );
    });
  },
});

/** The car. It has done eleven miles and it has never been anywhere. */
export const buggy = piece({
  id: 'in_i223_4_buggy',
  name: 'Moon buggy',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1.1, 0.7, 1.5, 0.05), skin: skin('sunflower') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.toy(
        {
          name: 'moon buggy',
          kind: 'once',
          secs: 2.4,
          sound: 'horn',
          says: [
            'Parp. (Nobody heard that. There’s no air.)',
            'It got a parking ticket. We don’t know who from.',
            'Nought to six in a fortnight.',
            'Boing, it goes. It goes boing, and then it comes down.',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.36, 0], every: 2.4 }, () => {
            for (const x of SIDES)
              for (const z of SIDES)
                m.move({ k: 'spin', axis: [1, 0, 0], at: [x * 0.55, 0.3, z * 0.62], rate: 0.8333 }, () => {
                  m.part(
                    'gunmetal',
                    (t) => {
                      pipe(t, [v(x * 0.45, 0.3, z * 0.62), v(x * 0.66, 0.3, z * 0.62)], 0.3, 14);
                      for (let i = 0; i < 8; i++) {
                        const a = (i / 8) * TAU;
                        rod(
                          t,
                          v(x * 0.45, 0.3 + cos(a) * 0.3, z * 0.62 + sin(a) * 0.3),
                          v(x * 0.66, 0.3 + cos(a) * 0.3, z * 0.62 + sin(a) * 0.3),
                          0.03,
                          4,
                        );
                      }
                    },
                    matt,
                  );
                  m.part(
                    'snow',
                    (t) => pipe(t, [v(x * 0.66, 0.3, z * 0.62), v(x * 0.69, 0.3, z * 0.62)], 0.15, 10),
                    shiny,
                  );
                });
            m.part(
              o.skin,
              (t) => {
                soft(t, -0.42, 0.42, 0.34, 0.5, -0.95, 0.9, 0.06);
                soft(t, -0.36, 0.36, 0.46, 0.74, -0.95, -0.5, 0.09);
                for (const s of SIDES)
                  for (const z of SIDES)
                    soft(
                      t,
                      s * 0.56 - 0.16,
                      s * 0.56 + 0.16,
                      0.62,
                      0.68,
                      z * 0.62 - 0.34,
                      z * 0.62 + 0.34,
                      0.025,
                    );
              },
              shiny,
            );
            m.part(
              'tomato',
              (t) => {
                for (const s of SIDES) {
                  soft(t, s * 0.2 - 0.17, s * 0.2 + 0.17, 0.5, 0.62, -0.1, 0.28, 0.04);
                  soft(t, s * 0.2 - 0.17, s * 0.2 + 0.17, 0.6, 1.02, 0.22, 0.34, 0.04);
                }
              },
              matt,
            );
            m.part(
              'chrome',
              (t) => {
                for (const s of SIDES)
                  pipe(t, bend([s * 0.4, 0.5, 0.55], [s * 0.36, 1.75, 0.45], [0, 1.45, 0.45], 6), 0.028, 6);
                rod(t, v(0.2, 0.7, -0.5), v(0.2, 0.9, -0.32), 0.02, 5);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                const q: Tris = [];
                hoop(q, 0, 0, 0, 0.13, 0.022, 14, 5);
                for (let i = 0; i < q.length; i += 3)
                  t.push(0.2 + q[i]!, 0.92 + q[i + 1]! + q[i + 2]! * 0.6, -0.3 + q[i + 2]! * 0.8);
              },
              satin,
            );
            m.part(
              'bulb',
              (t) => {
                for (const s of SIDES) plate(t, s * 0.2, 0.61, -0.945, 0.085, 0.03, 12);
              },
              lit,
            );
            m.part('leaf', (t) => ball(t, 0, 1.52, 0.45, 0.08, 1, 9, 6), lit);
          }),
      );
      m.solid(-0.75, 0.75, -1, 0.95, 1.3);
      m.place([-1.25, 0, 0.1], 'work', 'float', 90);
    });
  },
});

/** Prints: two of boots, all the way across; and one of a bare foot. */
export const prints = piece({
  id: 'in_i223_4_prints',
  name: 'Prints, and one of them bare',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    n: count('How many', 7, 2, 14),
    apart: size('How far apart', 0.6, 0.3, 1.4, 0.05),
    bare: count('Which one is bare', 4, 0, 14),
    skin: skin('gunmetal'),
  },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const s = i % 2 ? 1 : -1;
          const [x, z] = [s * 0.17, -i * o.apart];
          if (i === o.bare) {
            patch(t, round(12, 0.12, x, z + 0.02, 1.6), 0.02);
            for (let k = 0; k < 5; k++)
              patch(t, round(7, 0.04 - k * 0.004, x - s * (0.1 - k * 0.05), z - 0.24 + k * k * 0.008), 0.02);
          } else {
            for (let k = 0; k < 3; k++) mat(t, x - 0.1, x + 0.1, z - 0.2 + k * 0.1, z - 0.14 + k * 0.1, 0.02);
            mat(t, x - 0.09, x + 0.09, z + 0.12, z + 0.22, 0.02);
          }
        }
      },
      flat,
    );
  },
});

/** Lamps like small moons, which is showing off. */
export const moons = piece({
  id: 'in_i223_4_moons',
  name: 'Small moon lamp',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: {
    drop: size('How far down', 0.5, 0.2, 2, 0.05),
    r: size('How big', 0.26, 0.15, 0.6, 0.02),
    power: size('How bright', 1.7, 0.3, 3, 0.1),
  },
  build(o, m) {
    m.toy(
      {
        name: 'small moon',
        sound: 'click',
        dusk: true,
        says: ['A small one, for reading by.', 'It’s got a dark side. It’s where the switch is.'],
      },
      () => {
        m.part('ink', (t) => rod(t, v(0, 0, 0), v(0, -o.drop, 0), 0.012, 4));
        m.part('butter', (t) => ball(t, 0, -o.drop - o.r, 0, o.r, 1, 16, 10), lit);
        m.part(
          'honey',
          (t) => {
            for (const [a, y, k] of [
              [4.3, 0.2, 0.24],
              [5.2, -0.3, 0.3],
              [4.8, 0.55, 0.16],
              [3.7, -0.1, 0.2],
            ] as const) {
              const q = Math.sqrt(1 - y * y);
              egg(
                t,
                cos(a) * q * o.r * 0.93,
                -o.drop - o.r + y * o.r * 0.93,
                sin(a) * q * o.r * 0.93,
                o.r * k,
                o.r * k,
                o.r * 0.12,
                8,
                4,
              );
            }
          },
          { ...lit, glow: 0.8 },
        );
        m.lamp([0, -o.drop - o.r * 2 - 0.15, 0], 'bulb', o.power, 5.5);
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I223-4',
  name: 'Moon base',
  w: 11.6,
  d: 9,
  h: 4,
  shape: 'round',
  dim: 0.35,
  floor: 'carpet',
  paper: 'dots',
  paint: { wall: 'navy', wall2: 'periwinkle', trim: 'snow', floor: 'steel', floor2: 'mist', wood: 'walnut' },
  says: [
    'I jumped this morning. I’m still coming down.',
    'It’s very quiet. You can hear the biscuits.',
    'No, it’s not made of cheese. Well. That bit is.',
    'I’ve lost four kilos. Everybody has. It’s the moon.',
    'Shut the door! Were you born in a crater?',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.5, h: 2.3, c: 'tomato', top: 'round' },
    { kind: 'window', wall: 5, along: 0, w: 1, h: 1, up: 1.9, top: 'round', bars: 'none' },
    { kind: 'window', wall: 9, along: 0, w: 1, h: 1, up: 1.9, top: 'round', bars: 'none' },
    { kind: 'window', wall: 1, along: 0, w: 1.2, h: 1.2, up: 1.2, top: 'round', bars: 'none' },
    { kind: 'window', wall: 13, along: 0, w: 1.2, h: 1.2, up: 1.2, top: 'round', bars: 'none' },
  ],
  pieces: [
    { p: 'in_i223_4_home', wall: ['back', 0, 2.05], o: { r: 1.2 } },
    { p: 'in_i223_4_crater', at: [0.9, 0, 0.6], o: { r: 1.05 } },
    { p: 'in_i223_4_crater', at: [-3.6, 0, -1.9], o: { r: 0.55 } },
    { p: 'in_i223_4_crater', at: [3.7, 0, -2.0], o: { r: 0.42 } },
    { p: 'in_i223_4_crater', at: [-0.9, 0, 3.1], o: { r: 0.4 } },
    { p: 'in_i223_4_first', at: [2.7, 0, 2.5], deg: -6, o: { s: 1.25 } },
    { p: 'in_i223_4_floating', at: [-2.4, 0, 2.1], o: { up: 2.35 } },
    { p: 'in_i223_4_buggy', at: [3.7, 0, 0.1], deg: 38, o: { s: 1.1 } },
    { p: 'in_i223_4_tea', at: [-4.2, 0, 0.7], o: { r: 0.8 } },
    { p: 'in_i223_4_cheese', at: [-0.9, 0, -0.5], deg: 8, o: { s: 1.05 } },
    { p: 'in_i223_4_prints', at: [2.3, 0, -0.9], deg: 24, o: { n: 7, apart: 0.55, bare: 4 } },
    { p: 'in_i223_4_moons', at: [0.3, 0, -2.0], o: { drop: 0.15, r: 0.26 } },
    { p: 'in_i223_4_moons', at: [-3.5, 0, -1.6], o: { drop: 0.15, r: 0.24, power: 1.6 } },
    { p: 'in_i223_4_moons', at: [4.2, 0, -1.1], o: { drop: 0.25, r: 0.2, power: 1.5 } },
    { p: 'in_doormat', at: [0, 0, -4.05], o: { w: 1.4 } },
  ],
};
export default room;
