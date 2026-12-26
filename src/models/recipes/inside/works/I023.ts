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
  type P2,
  pipe,
  round,
  sin,
  soft,
  star,
  type Tris,
  v,
} from '../../../../inside/shapes';
import {
  appears,
  around,
  bx,
  disc,
  egg,
  eyes,
  facing2,
  fish,
  flat,
  loop,
  matt,
  patch,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  slab,
  smile,
  TAU,
  warp,
} from './_shed';

/** The submarine yard: we are on the bridge, it's all in working order, and there's somebody at the hatch. */

const wallRound = (t: Tris, r: number, x: number, y: number, z: number, n = 26): void =>
  facing(
    t,
    round(n, r, x, y).map(([a, b]) => v(a, b, z)),
    [0, 0, -1],
  );

/** A big round window on the deep. */
export const port = piece({
  id: 'in_i023_port',
  name: 'Porthole',
  shelf: 'walls',
  zero: 'wall',
  params: {
    r: size('How big', 0.9, 0.3, 1.6, 0.05),
    who: pick('Who goes by', ['fish', 'whale', 'jelly', 'nobody'], 'fish'),
  },
  build(o, m) {
    const r = o.r;
    m.part('blue', (t) => wallRound(t, r, 0, 0, -0.02), { gloss: 1, glow: 0.3, casts: false });
    m.part(
      'pool',
      (t) =>
        facing(
          t,
          Array.from({ length: 15 }, (_, i) =>
            v(cos((i / 14) * (TAU / 2)) * r * 0.99, sin((i / 14) * (TAU / 2)) * r * 0.99, -0.024),
          ),
          [0, 0, -1],
        ),
      { gloss: 1, glow: 0.32, casts: false },
    );
    m.part('teal', (t) => {
      for (const [x, h] of [
        [-0.55, 0.7],
        [-0.4, 0.45],
        [0.5, 0.6],
        [0.64, 0.35],
      ] as const)
        pipe(
          t,
          bend(
            [x * r, -r * 0.75, -0.03],
            [x * r + 0.12 * r, -r * 0.75 + h * r * 0.5, -0.04],
            [x * r, -r * 0.75 + h * r, -0.03],
            4,
          ),
          [0.05 * r, 0.05 * r, 0.035 * r, 0.01],
          4,
        );
    });
    for (let i = 0; i < 3; i++)
      m.move({ k: 'ride', way: [0, r * 1.2, 0], every: 3 + i, phase: i / 3 }, () =>
        m.part('ice', (t) => ball(t, (i - 1) * r * 0.4, -r * 0.6, -0.04, r * 0.05, 1, 6, 4), {
          gloss: 1,
          casts: false,
        }),
      );
    const names = { fish: 'fish', whale: 'whale', jelly: 'jellyfish', nobody: '' } as const;
    const says: Record<string, string[]> = {
      fish: ['He’s reading the sign. It says DON’T KNOCK.', 'Same fish. That’s nine times round.'],
      whale: ['Big fella. He only wants a look at the jam.', 'Mooooo. (That’s whale for hello.)'],
      jelly: ['Wibble.', 'She came with a spoon once. Bit dark.'],
    };
    if (o.who !== 'nobody')
      m.toy(
        {
          name: names[o.who as 'fish'],
          kind: 'once',
          secs: 3,
          sound: o.who === 'whale' ? 'horn' : 'bubbles',
          says: says[o.who]!,
        },
        () => {
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, -r * 2, 0], by: 0.16, every: 1.4 }, () => {
            if (o.who === 'fish')
              m.at({ at: [0, r * 0.1, -0.1], scale: 1 }, () =>
                fish(m, 'marigold', 'butter', r * 0.85, r * 0.42, 'snow'),
              );
            else if (o.who === 'whale') {
              m.part(
                'dusk',
                (t) => {
                  egg(t, 0, -r * 0.05, -0.04, r * 0.7, r * 0.5, 0.08, 18, 8);
                },
                satin,
              );
              m.part('powder', (t) => egg(t, 0, -r * 0.32, -0.075, r * 0.52, r * 0.24, 0.05, 14, 5), satin);
              eyes(m, 0, r * 0.08, -0.11, r * 0.34, r * 0.1);
              smile(m, 0, -r * 0.13, -0.13, r * 0.5, 0.018);
            } else {
              m.part(
                'flamingo',
                (t) =>
                  lathe(
                    t,
                    [p(r * 0.4, 0), p(r * 0.38, r * 0.2), p(r * 0.22, r * 0.4), p(0, r * 0.46)],
                    14,
                    0,
                    -0.02,
                  ),
                { gloss: 1 },
              );
              eyes(m, 0, r * 0.14, -r * 0.42, r * 0.13, r * 0.07);
            }
          });
        },
      );
    m.part(
      'sunflower',
      (t) => {
        loop(t, 0, 0, -0.07, r * 1.08, r * 0.12, 30, 8);
      },
      shiny,
    );
    m.part(
      'gold',
      (t) => around(10, (c, s) => ball(t, c * r * 1.09, s * r * 1.09, -0.07 - r * 0.11, r * 0.05, 0.8, 7, 4)),
      shiny,
    );
  },
});

/** The hatch, and the delivery. */
export const hatch = piece({
  id: 'in_i023_hatch',
  name: 'Hatch, somebody knocking',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('How big', 0.78, 0.5, 1.2, 0.02) },
  build(o, m) {
    const r = o.r;
    m.part(
      'steel',
      (t) => {
        loop(t, 0, r * 1.15, -0.06, r * 1.14, 0.13, 26, 6);
        around(12, (c, s) => ball(t, c * r * 1.15, r * 1.15 + s * r * 1.15, -0.19, 0.045, 0.8, 5, 3));
      },
      shiny,
    );
    m.part('blue', (t) => wallRound(t, r * 1.05, 0, r * 1.15, -0.02), { gloss: 1, glow: 0.25, casts: false });
    m.toy(
      {
        name: 'hatch',
        kind: 'once',
        secs: 4.4,
        sound: 'thump',
        says: [
          'Knock knock knock knock knock knock knock knock.',
          '“Parcel. Sign here, here, here, here, here, here, here and here.”',
          'It’s a wetsuit. It arrived wet.',
          '“Is number nine in? They’re never in.”',
        ],
      },
      () => {
        appears(m, [0, r * 1.05, -0.1], () => {
          // Him: he fills the hole, and there are more arms than hole.
          m.at({ at: [0, r * 1.05, -0.12] }, () => {
            m.part(
              'coral',
              (t) => {
                egg(t, 0, r * 0.12, 0, r * 0.55, r * 0.72, 0.16, 14, 7);
              },
              { gloss: 0.8 },
            );
            eyes(m, 0, r * 0.2, -0.17, r * 0.2, r * 0.14);
            smile(m, 0, -r * 0.08, -0.175, r * 0.3, 0.017);
            m.part(
              'navy',
              (t) => {
                warp(
                  t,
                  (q) =>
                    lathe(
                      q,
                      [p(r * 0.33, r * 0.62), p(r * 0.36, r * 0.68), p(r * 0.4, r * 0.85), p(0, r * 0.92)],
                      16,
                      0,
                      0,
                    ),
                  (x, y, z) => v(x, y, z * 0.7 - 0.06),
                );
                egg(t, 0, r * 0.62, -0.24, r * 0.32, 0.02, 0.12, 11, 3);
              },
              satin,
            );
            m.part('gold', (t) => plate(t, 0, r * 0.76, -0.31, 0.055, 0.02, 9), shiny);
          });
          m.move({ k: 'open', way: [0, 0.08, -0.34], time: 0.5 }, () => {
            m.move({ k: 'swing', axis: [1, 0, 0], at: [0, r * 0.6, 0], by: 0.07, every: 0.6 }, () => {
              m.part(
                'coral',
                (t) => {
                  for (const s of SIDES) {
                    pipe(
                      t,
                      bend(
                        [s * r * 0.4, r * 0.7, -0.05],
                        [s * r * 1.2, r * 0.2, -0.35],
                        [s * r * 0.38, r * 0.42, -0.55],
                        7,
                      ),
                      [0.13, 0.12, 0.11, 0.09, 0.08, 0.065, 0.05],
                      8,
                    );
                    pipe(
                      t,
                      bend(
                        [s * r * 0.5, r * 1.3, -0.05],
                        [s * r * 1.35, r * 1.6, -0.3],
                        [s * r * 1.25, r * 2.1, -0.24],
                        7,
                      ),
                      [0.11, 0.1, 0.09, 0.08, 0.07, 0.055, 0.03],
                      8,
                    );
                  }
                },
                { gloss: 0.8 },
              );
              m.part('crust', (t) => bx(t, 0, r * 0.28, -0.52, r * 0.82, r * 0.55, 0.4, 0.02));
              m.part(
                'tomato',
                (t) => {
                  slab(t, 0, r * 0.28, -0.52, 0.09, r * 0.55 + 0.005, 0.405);
                  slab(t, 0, r * 0.5, -0.52, r * 0.82 + 0.005, 0.09, 0.405);
                  for (const s of SIDES) loop(t, s * 0.1, r * 0.83 + 0.07, -0.52, 0.085, 0.025, 12, 5);
                },
                satin,
              );
            });
          });
        });
        // The door.
        m.move({ k: 'open', axis: [0, 1, 0], at: [r * 1.1, 0, -0.16], by: -1.9, time: 0.4 }, () => {
          m.part('lagoon', (t) => board(t, round(26, r * 1.02, 0, r * 1.15), -0.27, 0.1, 0.03), satin);
          m.part('sunflower', (t) => loop(t, r * 0.12, r * 1.25, -0.3, r * 0.45, 0.055, 20, 5), shiny);
          m.part('blue', (t) => plate(t, r * 0.12, r * 1.25, -0.28, r * 0.43, 0.02, 20), {
            gloss: 1,
            glow: 0.25,
          });
          m.move({ k: 'bob', way: [r * 0.07, 0, 0], every: 1.7 }, () => {
            m.part('coral', (t) => egg(t, r * 0.12, r * 1.22, -0.29, r * 0.33, r * 0.3, 0.05, 14, 6), {
              gloss: 0.8,
            });
            eyes(m, r * 0.12, r * 1.3, -0.32, r * 0.13, r * 0.1);
          });
          m.part(
            'tomato',
            (t) => {
              rod(t, v(-r * 0.62, r * 1.15, -0.26), v(-r * 0.62, r * 1.15, -0.42), 0.05, 7);
              loop(t, -r * 0.62, r * 1.15, -0.42, r * 0.24, 0.04, 16, 5);
              rod(t, v(-r * 0.62, r * 0.92, -0.42), v(-r * 0.62, r * 1.38, -0.42), 0.028, 5);
              rod(t, v(-r * 0.86, r * 1.15, -0.42), v(-r * 0.38, r * 1.15, -0.42), 0.028, 5);
            },
            shiny,
          );
        });
      },
    );
  },
});

/** The periscope: it comes down, you look, and something looks back. */
export const periscope = piece({
  id: 'in_i023_periscope',
  name: 'Periscope',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Goes up to', 3.7, 2, 5, 0.1) },
  build(o, m) {
    m.part(
      'steel',
      (t) => {
        drum(t, 0, 0, 0, 0.08, 0.95, 26, 0.03);
        drum(t, 0, 0, 0.07, 0.14, 0.7, 26, 0.02);
      },
      shiny,
    );
    m.part(
      'sunflower',
      (t) =>
        around(12, (c, s) => {
          patch(
            t,
            [
              p(c * 0.76 - s * 0.06, s * 0.76 + c * 0.06),
              p(c * 0.93 - s * 0.06, s * 0.93 + c * 0.06),
              p(c * 0.93 + s * 0.06, s * 0.93 - c * 0.06),
              p(c * 0.76 + s * 0.06, s * 0.76 - c * 0.06),
            ],
            0.084,
          );
        }),
      flat,
    );
    m.toy(
      {
        name: 'periscope',
        kind: 'once',
        secs: 4.6,
        sound: 'whirr',
        says: [
          'Up periscope! …It’s a duck.',
          'QUACK. She’s looking down it from the other end.',
          'Same duck as yesterday. She’s taking notes.',
          'Bearing two-four-duck.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.5, every: 2.2 }, () => {
          m.part('chrome', (t) => rod(t, v(0, 0.1, 0), v(0, o.h, 0), 0.13, 14), shiny);
          m.part(
            'navy',
            (t) => {
              drum(t, 0, 0, 1.12, 1.72, 0.24, 16, 0.05);
              bx(t, 0, 1.36, -0.27, 0.46, 0.2, 0.24, 0.05);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of SIDES) plate(t, s * 0.11, 1.46, -0.41, 0.08, 0.06, 12);
            },
            satin,
          );
          m.part(
            'tomato',
            (t) => {
              for (const s of SIDES) {
                rod(t, v(s * 0.2, 1.26, 0), v(s * 0.62, 1.2, 0), 0.035, 6);
                rod(t, v(s * 0.5, 1.21, 0), v(s * 0.68, 1.19, 0), 0.055, 7);
              }
            },
            shiny,
          );
        });
        // What you see.
        appears(m, [0.05, 2.45, -0.5], () => {
          const [x, y, z] = [0.05, 2.5, -0.5];
          m.part('ink', (t) => plate(t, x, y, z + 0.04, 0.68, 0.05, 28), satin);
          m.part('screen', (t) => plate(t, x, y, z, 0.6, 0.02, 28), { glow: 0.5, casts: false });
          m.part(
            'pool',
            (t) =>
              facing(
                t,
                Array.from({ length: 14 }, (_, i) =>
                  v(
                    x + cos(-(i / 13) * (TAU / 2)) * 0.59,
                    y - 0.12 + sin(-(i / 13) * (TAU / 2)) * 0.46,
                    z - 0.02,
                  ),
                ),
                [0, 0, -1],
              ),
            { glow: 0.4, casts: false },
          );
          m.part(
            'yellow',
            (t) => {
              egg(t, x, y - 0.2, z - 0.05, 0.3, 0.16, 0.05, 13, 6);
              ball(t, x, y + 0.13, z - 0.07, 0.25, 1, 14, 8);
            },
            { gloss: 0.4 },
          );
          m.part(
            'marigold',
            (t) => {
              egg(t, x, y + 0.06, z - 0.32, 0.13, 0.055, 0.1, 11, 5);
            },
            shiny,
          );
          eyes(m, x, y + 0.21, z - 0.28, 0.1, 0.06);
          m.part(
            'ink',
            (t) => {
              // (The cross-hairs. She doesn't mind.)
              for (const s of SIDES) {
                slab(t, x + s * 0.47, y - 0.008, z - 0.03, 0.22, 0.016, 0.01);
                slab(t, x, y + s * 0.47 - 0.11, z - 0.03, 0.016, 0.22, 0.01);
              }
            },
            flat,
          );
        });
      },
    );
    m.solidRound(0, 0, 0.3, 2);
    m.place([0, 0.14, -0.72], 'work', 'work', 180);
  },
});

/** The helm, and the helmsman. */
export const helm = piece({
  id: 'in_i023_helm',
  name: 'Lobster at the helm',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part(
      'navy',
      (t) => {
        bx(t, 0, 0, -0.25, 1.5, 0.85, 0.5, 0.06);
        facing2(t, [v(-0.75, 0.84, -0.5), v(0.75, 0.84, -0.5), v(0.75, 1.02, 0.0), v(-0.75, 1.02, 0.0)]);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        for (const x of [-0.5, 0.5]) loop(t, x, 0.55, -0.51, 0.16, 0.025, 14, 4);
      },
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        for (const x of [-0.5, 0.5]) plate(t, x, 0.55, -0.505, 0.15, 0.02, 16);
      },
      satin,
    );
    m.part('tomato', (t) => {
      for (const [x, a] of [
        [-0.5, 0.6],
        [0.5, 2.3],
      ] as const)
        rod(t, v(x, 0.55, -0.525), v(x + cos(a) * 0.12, 0.55 + sin(a) * 0.12, -0.525), 0.012, 4);
    });
    m.toy(
      {
        name: 'lobster',
        kind: 'once',
        secs: 3,
        sound: 'creak',
        says: [
          '“Left a bit. Left a bit. Left a bit.” He only does left.',
          '“Full speed sideways!”',
          'He came aboard as dinner. He interviewed very well.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.15, 0], by: 1.1, every: 1.3 }, () =>
          m.part(
            'larch',
            (t) => {
              loop(t, 0, 1.15, -0.56, 0.42, 0.045, 22, 5);
              for (let i = 0; i < 4; i++) {
                const a = (i / 4) * (TAU / 2);
                rod(
                  t,
                  v(-cos(a) * 0.6, 1.15 - sin(a) * 0.6, -0.56),
                  v(cos(a) * 0.6, 1.15 + sin(a) * 0.6, -0.56),
                  0.03,
                  5,
                );
                for (const s of SIDES)
                  ball(t, s * cos(a) * 0.62, 1.15 + s * sin(a) * 0.62, -0.56, 0.05, 1, 6, 3);
              }
            },
            satin,
          ),
        );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.6, 0.5], by: 0.08, every: 1.3 }, () => {
          m.part(
            'poppy',
            (t) => {
              for (let i = 0; i < 5; i++)
                egg(t, 0, 0.45 + i * 0.22, 0.45 - i * 0.02, 0.3 - Math.abs(i - 2) * 0.03, 0.17, 0.24, 11, 5);
              egg(t, 0, 1.62, 0.32, 0.27, 0.27, 0.25, 14, 8);
              for (const s of SIDES) {
                pipe(
                  t,
                  [v(s * 0.24, 1.32, 0.35), v(s * 0.58, 1.42, 0.12), v(s * 0.46, 1.36, -0.3)],
                  [0.075, 0.07, 0.06],
                  7,
                );
                egg(t, s * 0.45, 1.42, -0.42, 0.14, 0.2, 0.11, 10, 6);
                egg(t, s * 0.36, 1.58, -0.44, 0.06, 0.14, 0.07, 8, 5);
                for (let i = 0; i < 3; i++)
                  pipe(
                    t,
                    [
                      v(s * 0.24, 0.62 + i * 0.2, 0.4),
                      v(s * 0.44, 0.56 + i * 0.2, 0.3),
                      v(s * 0.46, 0.42 + i * 0.2, 0.22),
                    ],
                    0.03,
                    5,
                  );
                pipe(
                  t,
                  bend([s * 0.09, 1.85, 0.2], [s * 0.35, 2.35, 0.1], [s * 0.72, 2.2, 0.25], 6),
                  [0.025, 0.022, 0.02, 0.016, 0.012, 0.008],
                  4,
                );
              }
              for (const x of [-0.2, 0, 0.2]) egg(t, x, 0.16, 0.62, 0.13, 0.05, 0.2, 9, 4);
            },
            { gloss: 0.8 },
          );
          eyes(m, 0, 1.72, 0.09, 0.12, 0.075);
          smile(m, 0, 1.52, 0.065, 0.2, 0.017);
          m.part(
            'snow',
            (t) => {
              drum(t, 0, 0.34, 1.83, 1.98, 0.26, 16, 0.05);
            },
            matt,
          );
          m.part(
            'navy',
            (t) => {
              drum(t, 0, 0.34, 1.79, 1.86, 0.235, 16, 0.01);
              egg(t, 0, 1.81, 0.1, 0.19, 0.018, 0.13, 11, 3);
            },
            satin,
          );
          m.part('gold', (t) => board(t, star(5, 0.055, 0.025, 0, 1.9), 0.07, 0.02), shiny);
        });
      },
    );
    m.solid(-0.75, 0.75, -0.5, 0, 1.1);
    m.solidRound(0, 0.45, 0.35, 1.8);
  },
});

/** The diving suit. It's let. */
export const diver = piece({
  id: 'in_i023_diver',
  name: 'Diving suit, let to a goldfish',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { c: skin('tomato', 'Suit') },
  build(o, m) {
    m.part(
      o.c,
      (t) => {
        lathe(t, [p(0, 0.62), p(0.28, 0.6), p(0.36, 0.85), p(0.34, 1.15), p(0.24, 1.32), p(0, 1.34)], 16);
        for (const s of SIDES) {
          pipe(
            t,
            [v(s * 0.16, 0.7, 0), v(s * 0.2, 0.36, -0.02), v(s * 0.2, 0.12, -0.02)],
            [0.17, 0.16, 0.14],
            10,
          );
          pipe(
            t,
            bend([s * 0.28, 1.16, 0], [s * 0.6, 1.0, 0], [s * 0.46, 0.68, -0.14], 5),
            [0.13, 0.13, 0.12, 0.11, 0.1],
            9,
          );
        }
      },
      matt,
    );
    m.part(
      'gold',
      (t) => {
        for (const s of SIDES) {
          egg(t, s * 0.21, 0.1, -0.09, 0.17, 0.1, 0.27, 10, 5);
          ball(t, s * 0.45, 0.6, -0.17, 0.12, 1, 8, 5);
        }
        lathe(t, [p(0.36, 1.2), p(0.38, 1.26), p(0.26, 1.36), p(0.24, 1.42), p(0.2, 1.4)], 18);
        loop(t, 0, 1.68, -0.27, 0.23, 0.045, 22, 6);
        for (const s of SIDES) loop2(t, s * 0.33, 1.7, 0.02, 0.12, 0.03);
        drum(t, 0, 0.05, 1.98, 2.1, 0.09, 10, 0.02);
      },
      shiny,
    );
    m.part(
      'gold',
      (t) =>
        warp(
          t,
          (q) => ball(q, 0, 1.68, 0, 0.36, 0.98, 16, 9),
          (x, y, z) => v(x, y, z < -0.2 && x * x + (y - 1.68) * (y - 1.68) < 0.06 ? -0.2 : z),
        ),
      shiny,
    );
    m.part('pool', (t) => plate(t, 0, 1.68, -0.24, 0.23, 0.03, 20), { gloss: 1, glow: 0.45, casts: false });
    m.toy(
      {
        name: 'diving suit',
        kind: 'once',
        secs: 3.2,
        sound: 'bubbles',
        says: [
          'It’s let. He’s very quiet.',
          'One bedroom, sea views, no stairs.',
          'He put a little castle in. You can’t see it from here.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0.1, 0.02, 0], every: 1.1 }, () =>
          m.at({ at: [0, 1.67, -0.3] }, () => fish(m, 'marigold', 'butter', 0.23, 0.12)),
        );
        for (let i = 0; i < 4; i++)
          m.move({ k: 'ride', way: [0, 0.6, 0], every: 1.5, phase: i / 4 }, () =>
            m.part('ice', (t) => ball(t, (i - 1.5) * 0.06, 2.14, 0.05, 0.03 + (i % 2) * 0.015, 1, 7, 5), {
              gloss: 1,
              casts: false,
            }),
          );
      },
    );
    m.solidRound(0, 0, 0.45, 1.9);
  },
});
/** A ring facing sideways. */
function loop2(t: Tris, x: number, y: number, z: number, R: number, r: number): void {
  pipe(
    t,
    Array.from({ length: 13 }, (_, i) => v(x, y + sin((i / 12) * TAU) * R, z + cos((i / 12) * TAU) * R)),
    r,
    5,
  );
}

/** The escape submarine. It's a bath. */
export const escape = piece({
  id: 'in_i023_escape',
  name: 'Escape submarine',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { c: skin('sunflower', 'Outside') },
  build(o, m) {
    const tub =
      (list: P2[]) =>
      (t: Tris): void =>
        warp(
          t,
          (q) => lathe(q, list, 22),
          (x, y, z) => v(x * 1.75, y + (x > 0.3 ? (x - 0.3) * 0.25 : 0) * (y > 0.3 ? 1 : 0), z),
        );
    m.part(
      o.c,
      tub([p(0, 0.14), p(0.3, 0.16), p(0.42, 0.34), p(0.45, 0.62), p(0.5, 0.64), p(0.5, 0.7), p(0.42, 0.7)]),
      shiny,
    );
    m.part('snow', tub([p(0.43, 0.7), p(0.4, 0.62), p(0.38, 0.4), p(0, 0.4)]), shiny);
    m.part(
      'gold',
      (t) => {
        for (const s of SIDES)
          for (const z of SIDES)
            pipe(t, [v(s * 0.5, 0.22, z * 0.24), v(s * 0.62, 0.05, z * 0.32)], [0.06, 0.05], 6);
        // The tap; the funnel (it's a plunger).
        pipe(t, bend([-0.72, 0.68, 0], [-0.72, 1.02, 0], [-0.5, 0.9, 0], 5), 0.035, 7);
        for (const s of SIDES) ball(t, -0.74, 0.78, s * 0.15, 0.05, 1, 7, 4);
      },
      shiny,
    );
    m.part('pool', (t) => disc(t, 0, 0.6, 0, 0.39, 22, 1), { gloss: 1, casts: false });
    m.part(
      'snow',
      (t) => {
        for (const [x, z, r] of [
          [0.35, 0.1, 0.13],
          [0.5, -0.08, 0.1],
          [0.2, -0.15, 0.09],
          [-0.3, 0.14, 0.1],
        ] as const)
          ball(t, x, 0.62, z, r, 0.7, 9, 5);
      },
      matt,
    );
    m.toy(
      {
        name: 'escape submarine',
        kind: 'once',
        secs: 3.2,
        sound: 'splash',
        says: [
          'In an emergency, turn on the hot tap.',
          'It seats one. Two, if you’re friends.',
          'It’s been tested. In the bath. It IS the bath.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [1, 0, 0], at: [0, 0.42, 0], rate: 1.4 }, () =>
          m.part(
            'tomato',
            (t) => {
              for (let i = 0; i < 3; i++) {
                const [a, b] = [cos(i * 2.09), sin(i * 2.09)];
                egg(
                  t,
                  0.95,
                  0.42 + a * 0.15,
                  b * 0.15,
                  0.03,
                  0.05 + Math.abs(a) * 0.09,
                  0.05 + Math.abs(b) * 0.09,
                  8,
                  5,
                );
              }
              ball(t, 0.96, 0.42, 0, 0.06, 1, 7, 4);
            },
            shiny,
          ),
        );
        m.part('gold', (t) => rod(t, v(0.7, 0.42, 0), v(0.95, 0.42, 0), 0.03, 6), shiny);
        m.move({ k: 'swing', axis: [0, 1, 0], at: [-0.15, 0, 0.0], by: 0.7, every: 1.3 }, () => {
          m.part(
            'teal',
            (t) =>
              pipe(
                t,
                [v(-0.15, 0.5, 0), v(-0.15, 1.32, 0), v(-0.15, 1.42, -0.04), v(-0.15, 1.42, -0.2)],
                0.055,
                8,
              ),
            shiny,
          );
          m.part('ice', (t) => plate(t, -0.15, 1.42, -0.21, 0.045, 0.01, 9), { glow: 0.5, casts: false });
        });
        m.move({ k: 'bob', way: [0.05, 0.05, 0], every: 0.7 }, () => {
          m.part(
            'yellow',
            (t) => {
              egg(t, 0.12, 0.65, -0.02, 0.14, 0.09, 0.1, 9, 5);
              ball(t, 0.03, 0.78, -0.03, 0.075, 1, 9, 5);
            },
            shiny,
          );
          m.part('marigold', (t) => egg(t, 0.03, 0.77, -0.12, 0.035, 0.014, 0.04, 6, 3), shiny);
          eyes(m, 0.03, 0.805, -0.085, 0.033, 0.018);
        });
      },
    );
    m.solid(-0.85, 1, -0.5, 0.5, 0.75);
  },
});

/** Stores. It's jam. */
export const jam = piece({
  id: 'in_i023_jam',
  name: 'Stores: jam',
  shelf: 'storage',
  zero: 'back',
  params: { n: count('Across', 5, 2, 9), rows: count('Shelves', 3, 1, 4) },
  build(o, m) {
    const w = o.n * 0.34 + 0.12;
    m.part(
      'steel',
      (t) => {
        for (const s of SIDES) bx(t, (s * w) / 2, 0, -0.24, 0.06, o.rows * 0.52 + 0.1, 0.44, 0.015);
        for (let j = 0; j <= o.rows; j++) bx(t, 0, 0.04 + j * 0.52, -0.24, w, 0.05, 0.44, 0.01);
        for (let j = 0; j < o.rows; j++)
          rod(t, v(-w / 2, 0.26 + j * 0.52, -0.46), v(w / 2, 0.26 + j * 0.52, -0.46), 0.016, 4);
      },
      satin,
    );
    const cs = ['jam', 'marigold', 'plum', 'poppy', 'sunflower'];
    const lids = ['snow', 'tomato', 'pool'];
    cs.forEach((c, k) =>
      m.part(
        c,
        (t) => {
          for (let j = 0; j < o.rows; j++)
            for (let i = 0; i < o.n; i++)
              if ((i * 2 + j) % 5 === k)
                drum(t, -w / 2 + 0.23 + i * 0.34, -0.24, 0.09 + j * 0.52, 0.36 + j * 0.52, 0.13, 9, 0.02);
        },
        { gloss: 1, glow: 0.1 },
      ),
    );
    lids.forEach((c, k) =>
      m.part(
        c,
        (t) => {
          for (let j = 0; j < o.rows; j++)
            for (let i = 0; i < o.n; i++)
              if ((i + j) % 3 === k)
                drum(t, -w / 2 + 0.23 + i * 0.34, -0.24, 0.355 + j * 0.52, 0.42 + j * 0.52, 0.12, 9);
        },
        satin,
      ),
    );
    m.toy(
      {
        name: 'jam',
        kind: 'once',
        secs: 2.2,
        sound: 'pop',
        says: [
          'Six weeks of food. It’s jam. Six weeks of jam.',
          'Strawberry, plum, and one we don’t talk about.',
          'Who had the bread? Nobody had the bread.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, 0.12, -0.3], time: 0.3 }, () => {
          const [x, y] = [-w / 2 + 0.23 + Math.floor(o.n / 2) * 0.34, 0.1 + 0.52 * (o.rows - 1) + 0.52];
          m.part('jam', (t) => drum(t, x, -0.24, y, y + 0.3, 0.16, 13, 0.03), shiny);
          m.part('gold', (t) => drum(t, x, -0.24, y + 0.3, y + 0.37, 0.15, 13, 0.02), shiny);
          m.at({ at: [x, y + 0.15, -0.41] }, () => {
            eyes(m, 0, 0.03, 0, 0.05, 0.025);
            smile(m, 0, -0.045, 0.0, 0.07, 0.01);
          });
        }),
    );
  },
});

/** The button. It has a cover, so that nobody presses it by mistake. They press it on purpose. */
export const dive = piece({
  id: 'in_i023_dive',
  name: 'The big red button',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    x: size('The room’s middle from here', 0, -7, 7, 0.05),
    z: size('And its depth from here', 0, -6, 6, 0.05),
    w: size('The room’s width', 10, 4, 14, 0.1),
    d: size('Its depth', 6.1, 3, 10, 0.1),
  },
  build(o, m) {
    m.part(
      'sunflower',
      (t) => {
        drum(t, 0, 0, 0, 0.07, 0.3, 16, 0.02);
        drum(t, 0, 0, 0.07, 0.72, 0.1, 10);
        drum(t, 0, 0, 0.72, 0.86, 0.27, 18, 0.03);
      },
      satin,
    );
    m.part('ink', (t) => {
      for (let i = 0; i < 6; i++)
        bx(t, cos(i * 1.0472) * 0.2, 0.865, sin(i * 1.0472) * 0.2, 0.05, 0.008, 0.05, 0.002);
    });
    m.toy(
      {
        name: 'dive',
        kind: 'once',
        secs: 11,
        sound: 'clunk',
        hush: 0.95,
        then: [
          ['alarm', 0.4],
          ['bubbles', 1.8],
          ['alarm', 2.6],
          ['bubbles', 4.0],
          ['beep', 5.0],
          ['beep', 6.0],
          ['beep', 7.0, 5],
          ['thump', 8.2],
          ['parp', 9.4, -3],
        ],
        says: [
          'DIVE! DIVE! …Who’s got the kettle on?',
          'Down, down, down… and that’s the bottom of the yard.',
          'It only goes down as far as the car park.',
          'Ping. Ping. PING. It’s all right, it’s the fridge.',
        ],
      },
      () => {
        m.cue({ after: 0, lasts: 0.5 }, () =>
          m.move({ k: 'open', way: [0, -0.05, 0] }, () =>
            m.part('tomato', (t) => drum(t, 0, 0, 0.84, 0.95, 0.16, 18, 0.03), shiny),
          ),
        );
        // The lamp on its pole goes round.
        m.part('ink', (t) => rod(t, v(0, 0.8, 0.24), v(0, 1.45, 0.24), 0.02, 5));
        m.part('tomato', (t) => ball(t, 0, 1.52, 0.24, 0.1, 1, 12, 7), { ...shiny, glow: 1 });
        m.appear([0, 1.52, 0.24], () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0.24], rate: 0.75 }, () =>
            m.part(
              'tomato',
              (t) => {
                for (const s of SIDES)
                  facing2(t, [v(0, 1.52, 0.24), v(s * 1.5, 1.72, 0.0), v(s * 1.5, 1.32, 0.48)]);
              },
              { clear: true, glow: 0.8, casts: false },
            ),
          ),
        );
        m.lamp([0, 1.6, -0.5], 'tomato', 3, 8);
        m.far(() => {
          const [W, D] = [o.w / 2, o.d / 2];
          m.lamp([o.x - W * 0.6, 2.2, o.z + D * 0.4], 'tomato', 2.2, 6);
          m.lamp([o.x + W * 0.6, 2.2, o.z + D * 0.4], 'tomato', 2.2, 6);
          // Bubbles, everywhere, going up. So we must be going down.
          for (let i = 0; i < 24; i++) {
            const x = o.x - W + 0.4 + ((i * 0.618) % 1) * (2 * W - 0.8);
            const z = o.z - D + 0.5 + ((i * 0.381) % 1) * (2 * D - 0.9);
            m.passes(
              [0.25 * sin(i), 3.1, 0],
              () =>
                m.part('aqua', (t) => ball(t, x, 0.12, z, 0.06 + 0.04 * (i % 4), 1, 7, 4), {
                  gloss: 1,
                  glow: 0.55,
                  casts: false,
                }),
              { after: 1.2 + i * 0.22, lasts: 1.9 + 0.2 * (i % 4) },
            );
          }
          // Whoever pinged: it swims in at one side, has a look at everybody, and swims out at the other.
          m.passes(
            [-(2 * W - 2.4), 0, 0],
            () =>
              m.move({ k: 'bob', way: [0, 0.3, 0], every: 1.6 }, () =>
                m.move(
                  { k: 'swing', axis: [0, 1, 0], at: [o.x + W - 1.2, 1.9, o.z - 0.7], by: 0.22, every: 0.7 },
                  () =>
                    m.at({ at: [o.x + W - 1.2, 1.9, o.z - 0.7] }, () => {
                      m.part(
                        'marigold',
                        (t) => {
                          ball(t, 0, 0, 0, 0.42, 0.85, 14, 9);
                          facing2(t, [v(0.35, 0, 0), v(0.78, 0.32, 0.03), v(0.66, 0, 0.02)]);
                          facing2(t, [v(0.35, 0, 0), v(0.66, 0, 0.02), v(0.78, -0.32, 0.03)]);
                          facing2(t, [v(-0.12, 0.33, 0), v(0.28, 0.27, 0), v(0.2, 0.56, 0)]);
                        },
                        { gloss: 0.8, glow: 0.35 },
                      );
                      m.part(
                        'snow',
                        (t) => {
                          for (const s of SIDES) ball(t, -0.27, 0.1, s * 0.22, 0.12, 1, 9, 6);
                        },
                        { gloss: 1, glow: 0.3 },
                      );
                      m.part(
                        'ink',
                        (t) => {
                          for (const s of SIDES) ball(t, -0.35, 0.1, s * 0.25, 0.06, 1.1, 7, 5);
                          rod(t, v(-0.1, 0.34, 0), v(-0.34, 0.66, 0), 0.014, 4);
                          rod(t, v(-0.34, 0.66, 0), v(-0.62, 0.52, 0), 0.014, 4);
                          pipe(
                            t,
                            bend([-0.36, -0.12, -0.14], [-0.44, -0.2, 0], [-0.36, -0.12, 0.14], 5),
                            0.018,
                            5,
                          );
                        },
                        shiny,
                      );
                      m.part('bulb', (t) => ball(t, -0.66, 0.48, 0, 0.09, 1, 10, 6), {
                        glow: 1,
                        casts: false,
                      });
                    }),
                ),
              ),
            { after: 4.4, lasts: 5 },
          );
        });
      },
    );
    m.solidRound(0, 0, 0.3, 1.5);
  },
});

/** Pipes overhead, with a drip. */
export const drip = piece({
  id: 'in_i023_drip',
  name: 'Drip, and its bucket',
  shelf: 'work',
  zero: 'middle',
  solid: 'round',
  params: { h: size('From how high', 3.2, 1, 5, 0.1) },
  build(o, m) {
    m.part(
      'tomato',
      (t) => lathe(t, [p(0, 0), p(0.2, 0), p(0.28, 0.4), p(0.255, 0.4), p(0.24, 0.32), p(0, 0.32)], 15),
      shiny,
    );
    m.part('pool', (t) => disc(t, 0, 0.335, 0, 0.245, 14), shiny);
    m.move({ k: 'ride', way: [0, 0.4 - o.h, 0], every: 1.6, phase: 0.3 }, () =>
      m.part('pool', (t) => lathe(t, [p(0, o.h - 0.1), p(0.045, o.h - 0.02), p(0, o.h + 0.09)], 7), {
        gloss: 1,
        casts: false,
      }),
    );
    m.toy(
      {
        name: 'bucket',
        kind: 'once',
        secs: 2.4,
        sound: 'quack',
        says: [
          'It’s meant to do that. We hope.',
          'Plip. It’s a very small leak. In a very small sea.',
          'Quack? He came in with the drip.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.8 }, () => {
          m.part(
            'yellow',
            (t) => {
              egg(t, 0, 0.4, 0.02, 0.12, 0.09, 0.14, 9, 5);
              ball(t, 0, 0.53, -0.06, 0.08, 1, 9, 5);
            },
            shiny,
          );
          m.part('marigold', (t) => egg(t, 0, 0.52, -0.15, 0.035, 0.014, 0.04, 6, 3), shiny);
          eyes(m, 0, 0.555, -0.115, 0.035, 0.018);
        }),
    );
    m.solidRound(0, 0, 0.28, 0.4);
  },
});

/** Ribs of the hull, with rivets. */
export const ribs = piece({
  id: 'in_i023_ribs',
  name: 'Ribs of the hull',
  shelf: 'walls',
  zero: 'wall',
  params: {
    n: count('How many', 4, 1, 9),
    w: size('Across', 7, 1, 13, 0.1),
    h: size('Height', 3.5, 2, 6, 0.1),
  },
  build(o, m) {
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < o.n; i++)
          soft(
            t,
            -o.w / 2 + (i * o.w) / Math.max(1, o.n - 1) - 0.1,
            -o.w / 2 + (i * o.w) / Math.max(1, o.n - 1) + 0.1,
            0,
            o.h,
            -0.12,
            0,
            0.03,
          );
      },
      satin,
    );
    m.part(
      'steel',
      (t) => {
        for (let i = 0; i < o.n; i++)
          for (let j = 0; j < 7; j++)
            ball(
              t,
              -o.w / 2 + (i * o.w) / Math.max(1, o.n - 1),
              0.3 + (j * (o.h - 0.5)) / 6,
              -0.12,
              0.035,
              0.8,
              5,
              2,
            );
      },
      shiny,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I023',
  name: 'Submarine yard',
  w: 10.4,
  d: 6.5,
  h: 3.6,
  floor: 'boards',
  paper: 'half',
  dim: 0.4,
  paint: {
    floor: 'larch',
    floor2: 'honey',
    wall: 'lagoon',
    wall2: 'navy',
    trim: 'sunflower',
    wood: 'larch',
    one: 'navy',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'Don’t open that. …Who opened that?',
    'We’re not at sea. Don’t tell the lobster.',
    'Dive! Dive! Oh, it’s only the kettle.',
    'Jam or jam?',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -2.6, w: 2.2, h: 2.6, c: 'navy' },
    { kind: 'door', wall: 'front', along: 2.4, w: 1.4, h: 2.4, glass: true, c: 'navy' },
  ],
  pieces: [
    { p: 'in_i023_ribs', wall: ['back', 0], o: { n: 5, w: 10, h: 3.55 } },
    { p: 'in_i023_ribs', wall: ['left', 0], o: { n: 3, w: 6.1, h: 3.55 } },
    { p: 'in_i023_port', wall: ['back', -1.25, 2.1], o: { r: 0.85, who: 'whale' } },
    { p: 'in_i023_port', wall: ['back', 1.25, 2.1], o: { r: 0.85, who: 'fish' } },
    { p: 'in_i023_port', wall: ['left', -1.5, 1.75], o: { r: 0.55, who: 'nobody' } },
    { p: 'in_i023_hatch', wall: ['back', 3.7, 0.45], o: { r: 0.78 } },
    { p: 'in_i023_periscope', at: [-0.4, 0, -0.15], o: { h: 3.6 } },
    { p: 'in_i023_helm', at: [1.85, 0, 1.45], deg: 14 },
    { p: 'in_bunk', wall: ['left', 2.1], o: { skin: 'sunflower' } },
    { p: 'in_i023_jam', at: [-4.05, 0, -1.35], deg: -48, o: { n: 5, rows: 2 } },
    { p: 'in_i023_diver', at: [4.15, 0, -0.45], deg: 46, o: { c: 'tomato' } },
    { p: 'in_i023_escape', at: [-2.05, 0, -0.95], deg: -16, o: { c: 'sunflower' } },
    { p: 'in_i023_dive', at: [0.75, 0, -2.1], o: { x: -0.75, z: 2.1 } },
    { p: 'in_i023_drip', at: [2.75, 0, -1.0], o: { h: 3.3 } },
    { p: 'in_pendant', at: [3.3, 0, -0.9], o: { skin: 'tomato', drop: 0.8, kind: 'ball' } },
    { p: 'in_pendant', at: [-2.9, 0, -1.2], o: { skin: 'sunflower', drop: 0.9, kind: 'ball' } },
    { p: 'in_doormat', at: [-2.6, 0, -2.85], o: { w: 1.6 } },
  ],
};
export default room;
