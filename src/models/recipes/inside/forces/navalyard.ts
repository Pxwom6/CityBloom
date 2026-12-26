import { piece, size, skin } from '../../../../inside/furniture';
import type { PartOptions } from '../../../../inside/maker';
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
  star,
  v,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { TAU, bx, disc, egg, eyes, flat, fowl, glass, half, matt, rod, shiny, warp } from './_toys';

/** Under an upturned boat: nets, a submarine having its bath, and the fish, who are on the side of the fish. */

/** A rib of the boat overhead: up one wall and over. Hangs on a wall, as high as the wall. */
export const rib = piece({
  id: 'in_navalyard_rib',
  name: 'Rib of the boat',
  shelf: 'walls',
  zero: 'wall',
  params: {
    h: size('Height', 3.4, 2, 5, 0.1),
    out: size('How far over', 0.9, 0.2, 2, 0.1),
    skin: skin('chestnut'),
  },
  build(o, m) {
    m.part(
      o.skin,
      (t) =>
        pipe(
          t,
          [
            v(0, 0, -0.06),
            v(0, o.h * 0.55, -0.07),
            v(0, o.h * 0.82, -0.2),
            v(0, o.h * 0.97, -o.out * 0.55),
            v(0, o.h + 0.06, -o.out),
          ],
          [0.13, 0.12, 0.11, 0.1, 0.08],
          7,
        ),
      { gloss: 0.5, crease: 30 },
    );
    m.part(
      'brass',
      (t) => {
        for (const y of [0.4, 1.1, 1.75]) ball(t, 0, y, -0.18, 0.035, 0.8, 6, 4);
      },
      shiny,
    );
  },
});

/** A small submarine in a very big bath, with a brush for its back. */
export const bath = piece({
  id: 'in_navalyard_bath',
  name: 'Submarine in the bath',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 3.6, 2, 5, 0.1), skin: skin('snow'), sub: skin('sunflower', 'Submarine') },
  build(o, m) {
    const k = o.w / 3.6;
    const oval = (line: readonly P2[], c: string, q: PartOptions) =>
      m.part(
        c,
        (t) =>
          warp(
            t,
            (u) => lathe(u, line, 34),
            (x, y, z) => [x * 1.8 * k, y, z * k],
          ),
        q,
      );
    oval(
      [
        p(0, 0.24),
        p(0.72, 0.24),
        p(0.88, 0.4),
        p(0.96, 0.92),
        p(1.02, 0.95),
        p(1.02, 1.0),
        p(0.92, 1.0),
        p(0.84, 0.6),
        p(0, 0.6),
      ],
      o.skin,
      { gloss: 1, crease: 45 },
    );
    m.part(
      'gold',
      (t) => {
        for (const a of [-1, 1])
          for (const b of [-1, 1]) {
            pipe(
              t,
              [
                v(a * 1.0 * k, 0.34, b * 0.5 * k),
                v(a * 1.15 * k, 0.2, b * 0.62 * k),
                v(a * 1.1 * k, 0.08, b * 0.66 * k),
              ],
              [0.1, 0.075, 0.06],
              7,
            );
            ball(t, a * 1.1 * k, 0.09, b * 0.7 * k, 0.1, 0.9, 9, 5);
          }
      },
      shiny,
    );
    m.part(
      'pool',
      (t) =>
        warp(
          t,
          (u) => disc(u, 0, 0, 0, 0.9, 32),
          (x, y, z) => [x * 1.8 * k, 0.84 + y, z * k],
        ),
      { ...flat, gloss: 1 },
    );
    // Suds along the edges.
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 22; i++) {
          const a = i * 0.9;
          const r = 0.76 + ((i * 7) % 5) * 0.02;
          ball(
            t,
            cos(a) * r * 1.8 * k,
            0.87 + (i % 3) * 0.035,
            sin(a) * r * k,
            0.09 + ((i * 5) % 4) * 0.022,
            0.8,
            7,
            4,
          );
        }
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'submarine',
        kind: 'once',
        secs: 4,
        sound: 'bubbles',
        says: [
          'Dive! Dive! …Mind the soap.',
          'Behind the periscope as well, please.',
          '“Five more minutes,” said the submarine.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, -0.2, 0], every: 2 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.9, 0], by: 0.05, every: 1.33 }, () =>
            m.at({ at: [0, 0.95, 0], scale: k }, () => {
              m.part(
                o.sub,
                (t) => {
                  warp(
                    t,
                    (u) => ball(u, 0, 0, 0, 1, 1, 18, 9),
                    (x, y, z) => [x * 1.12, y * 0.4, z * 0.42],
                  );
                  bx(t, 0.12, 0.3, 0, 0.62, 0.36, 0.4, 0.12);
                },
                shiny,
              );
              m.part(
                'poppy',
                (t) => {
                  warp(
                    t,
                    (u) => hoop(u, 0, 0, 0, 0.375, 0.035, 20, 5),
                    (x, y, z) => [y + 0.66, x, z * 1.05],
                  );
                  warp(
                    t,
                    (u) => hoop(u, 0, 0, 0, 0.375, 0.035, 20, 5),
                    (x, y, z) => [y - 0.66, x, z * 1.05],
                  );
                },
                shiny,
              );
              m.part(
                'brass',
                (t) => {
                  for (let i = 0; i < 3; i++)
                    warp(
                      t,
                      (u) => hoop(u, 0, 0, 0, 0.12, 0.03, 14, 5),
                      (x, y, z) => [0.42 - i * 0.42 + x, 0.08 + z, -0.405 + y],
                    );
                  pipe(
                    t,
                    [v(0.2, 0.62, 0), v(0.2, 1.02, 0), v(0.2, 1.08, -0.05), v(0.2, 1.08, -0.2)],
                    0.045,
                    8,
                  );
                },
                shiny,
              );
              m.part(
                'screen',
                (t) => {
                  for (let i = 0; i < 3; i++) board(t, round(12, 0.1, 0.42 - i * 0.42, 0.08), -0.415, 0.02);
                },
                shiny,
              );
              eyes(m, 0.12, -0.42, 0.42, 0.045, 0);
              // A flannel, folded, on its head.
              m.part(
                'flamingo',
                (t) => {
                  bx(t, -0.08, 0.65, 0, 0.26, 0.06, 0.34, 0.025);
                },
                matt,
              );
              m.move({ k: 'spin', axis: [1, 0, 0], at: [0, 0, 0], rate: 1 }, () =>
                m.part(
                  'poppy',
                  (t) => {
                    for (const s of [-1, 1]) {
                      bx(t, -1.18, s * 0.17 - 0.12, 0, 0.05, 0.24, 0.13, 0.02);
                      bx(t, -1.18, -0.06, s * 0.17, 0.05, 0.13, 0.24, 0.02);
                    }
                  },
                  shiny,
                ),
              );
            }),
          ),
        );
      },
    );
    // A tap at one end, and ducks on patrol at the other.
    m.part(
      'chrome',
      (t) => {
        pipe(
          t,
          [
            v(-1.62 * k, 0.98, 0.35 * k),
            v(-1.62 * k, 1.3, 0.35 * k),
            v(-1.45 * k, 1.38, 0.3 * k),
            v(-1.3 * k, 1.26, 0.26 * k),
          ],
          0.045,
          8,
        );
      },
      shiny,
    );
    for (const [i, [x, z, s]] of (
      [
        [1.25, -0.35, 0.8],
        [1.05, 0.42, 0.55],
        [0.72, -0.62, 0.55],
      ] as const
    ).entries())
      m.move(
        { k: 'bob', way: [0, 0.05, 0], every: 1.7, phase: i * 0.3 },
        () =>
          m.at({ at: [x * k, 0.76, z * k], deg: 90 - i * 20, scale: s }, () =>
            fowl(m, { c: 'butter', wing: 'sunflower', legs: 0.01 }),
          ),
        false,
      );
    m.solid(-o.w / 2, o.w / 2, -0.75 * k, 0.75 * k, 1.1);
    m.solid(-1.0 * k, 1.0 * k, -1.0 * k, 1.0 * k, 1.1);
    m.place([0.6, 0, 1.4 * k], 'work', 'work', 0);
  },
});

/** A very big hook. What it has caught is a boot. It is quite pleased. */
export const hook = piece({
  id: 'in_navalyard_hook',
  name: 'Very big hook',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 3.1, 2, 4.5, 0.1), skin: skin('poppy') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        rod(t, v(0.9, 0, 0.35), v(0.55, o.h, 0.1), 0.085, 7);
        rod(t, v(0.9, 0, -0.45), v(0.55, o.h, -0.1), 0.085, 7);
        rod(t, v(0.62, o.h - 0.05, 0), v(-0.75, o.h - 0.25, 0), 0.085, 8);
        rod(t, v(0.72, 1.7, 0), v(-0.2, o.h - 0.2, 0), 0.055, 6);
        for (const y of [0.55, 1.3])
          rod(t, v(0.9 - y * 0.11, y, 0.33 - y * 0.08), v(0.9 - y * 0.11, y, -0.43 + y * 0.1), 0.04, 5);
      },
      half,
    );
    m.part(
      'gunmetal',
      (t) => {
        warp(
          t,
          (q) => drum(q, 0, 0, -0.06, 0.06, 0.17, 16, 0.03),
          (x, y, z) => [x - 0.75, z + o.h - 0.25, y],
        );
        warp(
          t,
          (q) => drum(q, 0, 0, -0.14, 0.14, 0.2, 14, 0.03),
          (x, y, z) => [x + 0.8, z + 0.9, y - 0.03],
        );
      },
      half,
    );
    m.toy(
      {
        name: 'very big hook',
        kind: 'once',
        secs: 4,
        sound: 'creak',
        says: [
          'We’ve got something! …It’s the boot.',
          'Left foot. We caught the right one in June.',
          'Put it back, it’s only small.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.75, 0], every: 4 }, () => {
          m.part('larch', (t) => rod(t, v(-0.75, 1.52, 0), v(-0.75, o.h - 0.42, 0), 0.028, 5), matt);
          m.part(
            'chrome',
            (t) => {
              pipe(
                t,
                [
                  v(-0.75, 1.55, 0),
                  v(-0.75, 1.16, 0),
                  v(-0.72, 0.9, 0),
                  v(-0.56, 0.74, 0),
                  v(-0.36, 0.76, 0),
                  v(-0.26, 0.94, 0),
                  v(-0.29, 1.12, 0),
                ],
                [0.07, 0.075, 0.09, 0.1, 0.09, 0.06, 0.015],
                9,
              );
              hoop(t, -0.75, 1.58, 0, 0.09, 0.03, 12, 5);
            },
            shiny,
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.5, 0.86, 0], by: 0.22, every: 1.33 }, () => {
            m.part(
              'umber',
              (t) => {
                lathe(
                  t,
                  [p(0, 0.3), p(0.14, 0.3), p(0.13, 0.5), p(0.16, 0.86), p(0.13, 0.86), p(0, 0.6)],
                  12,
                  -0.48,
                  -0.02,
                );
                egg(t, [-0.48, 0.37, -0.2], 0.135, 0.1, 0.22, 10, 6);
              },
              { gloss: 0.6 },
            );
            m.part(
              'ink',
              (t) => {
                bx(t, -0.48, 0.24, -0.14, 0.29, 0.06, 0.54, 0.03);
              },
              half,
            );
            m.part(
              'sunflower',
              (t) => {
                for (let i = 0; i < 3; i++)
                  rod(t, v(-0.56, 0.5 + i * 0.09, -0.155), v(-0.4, 0.5 + i * 0.09, -0.155), 0.013, 4);
              },
              half,
            );
          });
        });
      },
    );
    m.solid(0.6, 1.05, -0.5, 0.45, 2);
    m.place([-1.5, 0, 0.1], 'work', 'work', -90);
  },
});

/** The fish have come to watch. They have brought their own tank, a flag, and popcorn. */
export const fish = piece({
  id: 'in_navalyard_fish',
  name: 'Fish, on the side of the fish',
  shelf: 'pets',
  zero: 'middle',
  params: { w: size('Width', 2.3, 1.4, 4, 0.1), skin: skin('teal') },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0, 0, o.w + 0.1, 0.42, 0.86, 0.04);
      },
      half,
    );
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1])
          for (const z of [-0.36, 0.36])
            rod(t, v(s * (x - 0.03), 0.4, z), v(s * (x - 0.03), 1.42, z), 0.03, 6);
        for (const z of [-0.36, 0.36]) rod(t, v(-x, 1.42, z), v(x, 1.42, z), 0.03, 6);
      },
      shiny,
    );
    m.part('sand', (t) => bx(t, 0, 0.41, 0, o.w - 0.08, 0.07, 0.7, 0.02), matt);
    m.part('glass', (t) => bx(t, 0, 0.44, 0, o.w - 0.04, 0.9, 0.72, 0.02), glass);
    m.toy(
      {
        name: 'fish',
        kind: 'once',
        secs: 3,
        sound: 'bubbles',
        says: [
          '“Up the fish!” They say it every time.',
          'They’ve never seen a net from this side.',
          '“Boo,” said the fish, at the hook. “Hooray,” at the boot.',
        ],
      },
      () => {
        const cs = ['marigold', 'poppy', 'sunflower', 'flamingo'];
        for (let i = 0; i < 4; i++)
          m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.75, phase: i / 4 }, () =>
            m.at(
              {
                at: [(i - 1.5) * (o.w * 0.22), 0.86 + (i % 2) * 0.16, (i % 2) * 0.12],
                deg: (i - 1.5) * 14,
                scale: 1.25,
              },
              () => {
                m.part(
                  cs[i]!,
                  (t) => {
                    egg(t, [0, 0, 0.02], 0.1, 0.125, 0.16, 11, 7);
                    for (const f of [-1, 1]) {
                      facing(t, [v(0, 0, 0.15), v(0, 0.13, 0.28), v(0, -0.13, 0.28)], [f, 0, 0]);
                      facing(t, [v(0, 0.1, -0.02), v(0, 0.1, 0.12), v(0, 0.2, 0.1)], [f, 0, 0]);
                    }
                    for (const s of [-1, 1]) egg(t, [s * 0.12, -0.02, -0.02], 0.05, 0.02, 0.035, 6, 3);
                  },
                  shiny,
                );
                eyes(m, 0.04, -0.115, 0.05, 0.024);
                m.part('ink', (t) => ball(t, 0, -0.035, -0.138, 0.018, 1, 6, 4), flat);
              },
            ),
          );
        // The flag is waved by the crab.
        m.at({ at: [x * 0.78, 0.5, -0.12], scale: 1.1 }, () => {
          m.part(
            'poppy',
            (t) => {
              egg(t, [0, 0.07, 0], 0.1, 0.07, 0.08, 9, 5);
              for (const s of [-1, 1])
                for (let k = 0; k < 2; k++)
                  rod(t, v(s * 0.07, 0.05, k * 0.05), v(s * 0.15, 0.0, k * 0.09 - 0.02), 0.012, 4);
            },
            half,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.035, 0.155, -0.05, 0.016, 1, 5, 3);
            },
            shiny,
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.08, 0.1, 0], by: 0.35, every: 0.75 }, () => {
            m.part('larch', (t) => rod(t, v(-0.08, 0.1, 0), v(-0.13, 0.62, 0), 0.012, 4), half);
            m.part(
              'snow',
              (t) => {
                for (const f of [-1, 1])
                  facing(
                    t,
                    [v(-0.13, 0.62, 0), v(-0.13, 0.4, 0), v(-0.44, 0.44, 0), v(-0.44, 0.64, 0)],
                    [0, 0, f],
                  );
              },
              flat,
            );
            m.part(
              'marigold',
              (t) => {
                for (const f of [-1, 1]) {
                  facing(
                    t,
                    round(9, 0.055, -0.27, 0.53).map(([a, b]) => v(a, b, f * 0.008)),
                    [0, 0, f],
                  );
                  facing(
                    t,
                    [v(-0.31, 0.53, f * 0.008), v(-0.38, 0.58, f * 0.008), v(-0.38, 0.48, f * 0.008)],
                    [0, 0, f],
                  );
                }
              },
              flat,
            );
          });
        });
        // Popcorn, on the ledge.
        m.at({ at: [-x * 0.8, 0.5, -0.1] }, () => {
          m.part('snow', (t) => drum(t, 0, 0, 0, 0.24, 0.085, 10, 0.004, 0.12), half);
          m.part(
            'butter',
            (t) => {
              for (let i = 0; i < 7; i++)
                ball(
                  t,
                  cos(i * 0.9) * 0.07 * (i ? 1 : 0),
                  0.26 + (i ? 0 : 0.05),
                  sin(i * 0.9) * 0.07 * (i ? 1 : 0),
                  0.045,
                  1,
                  6,
                  3,
                );
            },
            matt,
          );
        });
      },
    );
    m.lamp([0, 1.7, -0.4], 'neonblue', 1.3, 3.6);
    m.solid(-x - 0.06, x + 0.06, -0.45, 0.45, 1.4);
    m.place([0.1, 0, -1.1], 'watch', 'stand', 180);
  },
});

/** A net on the wall with floats in it, two starfish and somebody's tea towel. */
export const net = piece({
  id: 'in_navalyard_net',
  name: 'Net on the wall',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2.6, 1, 5, 0.1), h: size('Height', 1.4, 0.8, 2.5, 0.1), skin: skin('butter') },
  build(o, m) {
    const x = o.w / 2;
    const at = (a: number, b: number): V3 => {
      const u = a * 2 - 1;
      return v(u * x, -b * o.h * (1 - 0.32 * u * u) - (1 - u * u) * 0.12, -0.07);
    };
    m.part(
      o.skin,
      (t) => {
        const [n, k] = [Math.round(o.w / 0.36), Math.round(o.h / 0.32)];
        for (let i = 0; i <= n; i++)
          for (let j = 0; j < k; j++) rod(t, at(i / n, j / k), at(i / n, (j + 1) / k), 0.013, 3);
        for (let j = 0; j <= k; j++)
          for (let i = 0; i < n; i++) rod(t, at(i / n, j / k), at((i + 1) / n, j / k), 0.013, 3);
      },
      matt,
    );
    m.part(
      'poppy',
      (t) => {
        for (const a of [0.14, 0.5, 0.83]) {
          const q = at(a, 1);
          ball(t, q[0], q[1], -0.14, 0.13, 1, 11, 6);
        }
      },
      shiny,
    );
    m.part(
      'marigold',
      (t) => {
        for (const [a, b, s] of [
          [0.3, 0.45, 0.34],
          [0.72, 0.6, 0.26],
        ] as const) {
          const q = at(a, b);
          board(t, star(5, s / 2, s / 5, q[0], q[1]), -0.15, 0.05, 0.02);
        }
      },
      matt,
    );
  },
});

/** An octopus with a job in every hand. */
export const octopus = piece({
  id: 'in_navalyard_octopus',
  name: 'Octopus on the payroll',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('coral') },
  build(o, m) {
    m.part(
      'larch',
      (t) => {
        drum(t, 0, 0, 0, 0.5, 0.42, 16, 0.04, 0.46);
      },
      half,
    );
    m.part(
      'gunmetal',
      (t) => {
        for (const y of [0.08, 0.4]) hoop(t, 0, y, 0, 0.445, 0.02, 18, 4);
      },
      half,
    );
    m.toy(
      {
        name: 'octopus',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: [
          'Eight hands, one tea break. They argue.',
          'She clocks in eight times.',
          'Shake hands? How long have you got?',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 1 }, () => {
          m.part(
            o.skin,
            (t) => {
              egg(t, [0, 0.98, 0.04], 0.34, 0.42, 0.33, 16, 9);
              for (let i = 0; i < 8; i++) {
                const a = (i / 8) * TAU + 0.39;
                const up = i === 1 || i === 6 || i === 2;
                const [c, s] = [cos(a), sin(a)];
                pipe(
                  t,
                  up
                    ? [
                        v(c * 0.22, 0.68, s * 0.2),
                        v(c * 0.5, 0.62, s * 0.44),
                        v(c * 0.72, 0.86, s * 0.6),
                        v(c * 0.74, 1.18, s * 0.6),
                      ]
                    : [
                        v(c * 0.22, 0.68, s * 0.2),
                        v(c * 0.46, 0.6, s * 0.44),
                        v(c * 0.56, 0.36, s * 0.54),
                        v(c * 0.62, 0.14, s * 0.6),
                        v(c * 0.78, 0.1, s * 0.74),
                      ],
                  [0.12, 0.1, 0.075, 0.055, 0.03],
                  8,
                );
              }
            },
            { gloss: 0.6 },
          );
          eyes(m, 1.05, -0.27, 0.12, 0.05);
          m.part(
            'ink',
            (t) => pipe(t, bend([-0.07, 0.86, -0.27], [0, 0.8, -0.29], [0.07, 0.86, -0.27], 4), 0.012, 4),
            flat,
          );
          m.part(
            'navy',
            (t) => {
              drum(t, 0, 0.04, 1.34, 1.48, 0.2, 14, 0.02, 0.24);
            },
            half,
          );
          m.part('snow', (t) => drum(t, 0, 0.04, 1.46, 1.53, 0.25, 14, 0.03), half);
        }),
    );
    m.solidRound(0, 0, 0.7, 1.3);
  },
});

/** An anchor on a coil of rope, and a gull who has decided that it is a nest. */
export const anchor = piece({
  id: 'in_navalyard_anchor',
  name: 'Anchor, and a gull',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('blue') },
  build(o, m) {
    m.part(
      'butter',
      (t) => {
        for (let i = 0; i < 4; i++) hoop(t, (i % 2) * 0.03, 0.07 + i * 0.12, 0, 0.5 - i * 0.02, 0.075, 22, 6);
        pipe(t, bend([0.5, 0.07, 0], [0.8, 0.02, -0.5], [1.15, 0.05, -0.1], 5), 0.055, 6);
      },
      matt,
    );
    m.part(
      o.skin,
      (t) => {
        m.at({}, () => {
          rod(t, v(-0.55, 0.62, 0.1), v(0.5, 0.5, 0.0), 0.06, 8);
          pipe(
            t,
            [
              v(0.3, 0.52, -0.55),
              v(0.5, 0.48, -0.36),
              v(0.58, 0.48, 0.0),
              v(0.5, 0.48, 0.36),
              v(0.3, 0.52, 0.55),
            ],
            [0.03, 0.065, 0.075, 0.065, 0.03],
            7,
          );
          rod(t, v(-0.42, 0.6, -0.26), v(-0.42, 0.6, 0.42), 0.04, 6);
        });
      },
      shiny,
    );
    m.toy(
      {
        name: 'gull',
        kind: 'once',
        secs: 2,
        sound: 'honk',
        says: ['“Mine,” said the gull. It’s an anchor. “Mine.”', 'He’s laid a doughnut.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.5 }, () =>
          m.at({ at: [0.02, 0.52, 0.02], deg: -24, scale: 1.35 }, () =>
            fowl(m, { c: 'snow', wing: 'mist', beak: 'sunflower', legs: 0.03, neck: 0.04 }),
          ),
        ),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'navalyard',
  name: 'Under the boat',
  w: 13.2,
  d: 8.4,
  h: 3.6,
  shape: 'cut',
  floor: 'boards',
  paper: 'planks',
  paint: { wall: 'teal', floor: 'waffle', floor2: 'honey', trim: 'coral', wood: 'chestnut' },
  says: [
    'She floats. Mostly in the bath.',
    'It’s a boat. It’s just having a lie down.',
    'We’re after a big one. A big boot.',
    'Behind the ears, submarine.',
    'The fish have a flag now. I don’t like it.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.3, top: 'arch', c: 'coral' },
    {
      kind: 'window',
      wall: 'back',
      along: -1.7,
      w: 1.3,
      h: 1.3,
      up: 1.3,
      top: 'round',
      bars: 'none',
      c: 'brass',
    },
    {
      kind: 'window',
      wall: 'back',
      along: 1.7,
      w: 1.3,
      h: 1.3,
      up: 1.3,
      top: 'round',
      bars: 'none',
      c: 'brass',
    },
    {
      kind: 'window',
      wall: 'left',
      along: 0.3,
      w: 1.3,
      h: 1.3,
      up: 1.3,
      top: 'round',
      bars: 'none',
      c: 'brass',
    },
  ],
  pieces: [
    { p: 'in_navalyard_rib', wall: ['back', -3.3], o: { out: 1.2 } },
    { p: 'in_navalyard_rib', wall: ['back', 0], o: { out: 1.2 } },
    { p: 'in_navalyard_rib', wall: ['back', 3.3], o: { out: 1.2 } },
    { p: 'in_navalyard_rib', wall: ['left', -1.7], o: { out: 1 } },
    { p: 'in_navalyard_rib', wall: ['left', 2.1], o: { out: 1 } },
    { p: 'in_navalyard_net', wall: [4, 0, 2.5], o: { w: 2.0, h: 1.3 } },
    { p: 'in_navalyard_net', wall: [2, 0, 2.5], o: { w: 2.0, h: 1.3 } },
    { p: 'in_navalyard_bath', at: [1.7, 0, 0.75], deg: -5, o: { w: 3.8 } },
    { p: 'in_navalyard_hook', at: [-3.3, 0, 1.6], deg: 8 },
    { p: 'in_navalyard_fish', at: [-3.6, 0, -1.7], deg: 20 },
    { p: 'in_navalyard_octopus', at: [4.9, 0, -0.6], deg: -20 },
    { p: 'in_navalyard_anchor', at: [2.6, 0, -2.5], deg: 12 },
    { p: 'in_toys_lantern', at: [2.4, 0, -0.6], o: { drop: 0, skin: 'brass', power: 2.1, s: 1.7 } },
    { p: 'in_toys_lantern', at: [-1.7, 0, 0.6], o: { drop: 0.1, skin: 'brass', power: 2, s: 1.7 } },
    { p: 'in_doormat', at: [0, 0, -3.8], o: { w: 1.4, skin: 'coral' } },
  ],
};
export default room;
