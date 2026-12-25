import { good } from '../../../kit/shelves/insideGoods';
import { penguin } from '../../../kit/shelves/insideShop';
import { count, piece, size, skin } from '../../../../inside/furniture';
import { speck } from '../../../../inside/shell';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  heart,
  lathe,
  p,
  pipe,
  sin,
  v,
} from '../../../../inside/shapes';
import { TAU, bx, egg, eyes, flat, half, mat, plate, rod, shiny } from './_town';

/** The parcel hub, inside one of its own parcels. Everything is weighed, stamped and hugged. */

/** A parcel, with its tape or its ribbon on. */
function parcel(
  m: RoomMaker,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  tape: string,
  bow = false,
): void {
  m.part('crust', (t) => bx(t, x, y, z, w, h, d, 0.015), { gloss: 0.1 });
  m.part(
    tape,
    (t) => {
      bx(t, x, y - 0.002, z, w * 0.16, h + 0.006, d + 0.008, 0.004);
      if (bow) {
        bx(t, x, y - 0.002, z, w + 0.008, h + 0.007, d * 0.16, 0.004);
        for (const s of [-1, 1]) egg(t, x + s * w * 0.13, y + h + 0.03, z, w * 0.13, 0.035, d * 0.09, 8, 4);
      }
    },
    half,
  );
  if (!bow)
    m.part(
      'paper',
      (t) => bx(t, x + w * 0.27, y + h * 0.4, z - d / 2 - 0.003, w * 0.32, h * 0.36, 0.008, 0.002),
      flat,
    );
}

/** The walls are cardboard, so: tape, an address, which way is up, and a lid that won't quite shut. */
export const wrapping = piece({
  id: 'in_freighthub_wrapping',
  name: 'Tape, labels and a lid',
  shelf: 'walls',
  zero: 'back',
  solid: 'none',
  params: { w: size('Width', 11.8, 5, 16, 0.1), h: size('Height', 3.8, 2.6, 5, 0.1) },
  build(o, m) {
    const [w, h] = [o.w, o.h];
    m.part('poppy', (t) => bx(t, w * 0.02, 0, -0.012, 0.62, h - 0.02, 0.024, 0.004), half);
    m.part('blue', (t) => bx(t, 0, h * 0.62, -0.02, w, 0.42, 0.02, 0.004), half);
    // The corrugations, where the board has been cut.
    m.part(
      'oat',
      (t) => {
        const n = Math.round(w / 0.16);
        for (let i = 0; i < n; i++) bx(t, (0.5 - (i + 0.5) / n) * w, h - 0.05, -0.05, 0.05, 0.07, 0.1, 0.01);
      },
      { gloss: 0 },
    );
    // The lid: two flaps, one of them propped with a spoon.
    m.part(
      'larch',
      (t) => {
        for (const [x0, x1, y1] of [
          [-w / 2 + 0.05, -0.06, h - 0.42],
          [0.06, w / 2 - 0.05, h - 0.12],
        ] as const) {
          const ring = [v(x0, h, -0.02), v(x1, h, -0.02), v(x1, y1, -0.82), v(x0, y1, -0.82)];
          facing(t, ring, [0, 1, -0.4]);
          facing(
            t,
            ring.map(([a, b, c]) => v(a, b - 0.04, c)),
            [0, -1, 0.4],
          );
          facing(
            t,
            [v(x0, y1, -0.82), v(x1, y1, -0.82), v(x1, y1 - 0.04, -0.82), v(x0, y1 - 0.04, -0.82)],
            [0, 0, -1],
          );
        }
      },
      { gloss: 0, crease: 0 },
    );
    // The address. It has got here, so it must be right.
    m.at({ at: [-w * 0.33, h * 0.4, -0.03], flip: false }, () => {
      m.part('paper', (t) => bx(t, 0, -0.42, 0, 1.7, 0.98, 0.03, 0.01), flat);
      m.part(
        'navy',
        (t) => {
          for (let i = 0; i < 4; i++)
            bx(
              t,
              0.68 - [0.45, 0.6, 0.38, 0.52][i]! / 2 - 0.02,
              0.36 - i * 0.18,
              -0.02,
              [0.45, 0.6, 0.38, 0.52][i]!,
              0.055,
              0.012,
              0.003,
            );
        },
        flat,
      );
      // The stamp: a goose, in profile, like a queen.
      m.part('leaf', (t) => bx(t, -0.56, 0.1, -0.02, 0.36, 0.4, 0.014, 0.004), flat);
      m.part(
        'snow',
        (t) => {
          board(
            t,
            [
              p(-0.5, 0.13),
              p(-0.62, 0.13),
              p(-0.6, 0.27),
              p(-0.585, 0.36),
              p(-0.55, 0.42),
              p(-0.5, 0.41),
              p(-0.49, 0.36),
              p(-0.52, 0.32),
              p(-0.5, 0.24),
            ],
            -0.034,
            0.008,
          );
        },
        flat,
      );
      m.part(
        'marigold',
        (t) => board(t, [p(-0.5, 0.4), p(-0.42, 0.365), p(-0.49, 0.35)], -0.034, 0.008),
        flat,
      );
      m.part(
        'ink',
        (t) => {
          for (let k = 0; k < 3; k++)
            pipe(
              t,
              bend(
                [-0.2, 0.44 - k * 0.09, -0.03],
                [-0.36, 0.5 - k * 0.09, -0.04],
                [-0.5, 0.4 - k * 0.09, -0.04],
                5,
              ),
              0.008,
              3,
            );
        },
        flat,
      );
    });
    // This way up. So far, so good.
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1])
          board(
            t,
            [
              p(-0.06, 0),
              p(0.06, 0),
              p(0.06, 0.34),
              p(0.16, 0.34),
              p(0, 0.56),
              p(-0.16, 0.34),
              p(-0.06, 0.34),
            ].map(([a, b]) => p(a + w * 0.2 + s * 0.2, b + h * 0.3)),
            -0.02,
            0.012,
          );
        bx(t, w * 0.2, h * 0.3 - 0.12, -0.014, 0.8, 0.05, 0.012, 0.003);
      },
      flat,
    );
  },
});

/** The hugging machine. Big hug, small hug, and one for the parcel that shakes a bit. */
export const hugger = piece({
  id: 'in_freighthub_hugger',
  name: 'The hugging machine',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Belt', 4.8, 3, 8, 0.1),
    n: count('Parcels', 5, 3, 8),
    secs: size('Seconds a hug', 3, 1.5, 6, 0.5),
    skin: skin('flamingo'),
  },
  build(o, m) {
    const w = o.w;
    const h = 0.7;
    m.part(
      'verdigris',
      (t) => {
        for (const s of [-1, 1]) bx(t, 0, h - 0.16, s * 0.36, w, 0.2, 0.07, 0.025);
        for (let i = 0; i < 4; i++)
          for (const s of [-1, 1])
            rod(
              t,
              v((i / 3 - 0.5) * (w - 0.5), 0, s * 0.34),
              v((i / 3 - 0.5) * (w - 0.5), h - 0.1, s * 0.34),
              0.04,
              6,
            );
      },
      half,
    );
    m.part(
      'rubber',
      (t) => {
        bx(t, 0, h - 0.06, 0, w - 0.1, 0.07, 0.62, 0.02);
        for (const s of [-1, 1])
          pipe(t, [v(s * (w / 2 - 0.05), h - 0.07, -0.31), v(s * (w / 2 - 0.05), h - 0.07, 0.31)], 0.08, 9);
      },
      { gloss: 0.3 },
    );
    const tapes = ['poppy', 'blue', 'sunflower', 'leaf', 'plum'];
    for (let i = 0; i < o.n; i++)
      m.move({ k: 'ride', way: [-w + 0.3, 0, 0], every: o.secs * o.n, phase: i / o.n }, () => {
        const q = [0.44, 0.3, 0.38, 0.5, 0.34][i % 5]!;
        const at = (): void =>
          parcel(
            m,
            w / 2 - 0.15,
            h + 0.01,
            0,
            q,
            q * [0.8, 0.9, 1.1, 0.6, 1][i % 5]!,
            0.4,
            tapes[i % 5]!,
            i % 2 === 1,
          );
        if (i % 5 === 2)
          m.move({ k: 'swing', axis: [0, 0, 1], at: [w / 2 - 0.15, h, 0], by: 0.09, every: 0.25 }, at);
        else at();
      });
    // Itself: quilted, buttoned, and very pleased to see you.
    m.toy(
      {
        name: 'hugging machine',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: [
          'That was a medium. It says you looked like a medium.',
          'It learned from somebody’s nan.',
          'Big. Small. This one shakes a bit. It gets two.',
        ],
      },
      () => {
        m.move(
          { k: 'bob', way: [0, 0.035, 0], every: o.secs, phase: 0.75 },
          () => {
            m.part(
              o.skin,
              (t) => {
                const pr = [p(0, 0)];
                for (let i = 0; i < 6; i++) {
                  const r = 0.62 - Math.abs(i - 1.6) * 0.045;
                  const y = i * 0.33;
                  pr.push(p(r - 0.07, y + 0.02), p(r, y + 0.1), p(r, y + 0.23), p(r - 0.07, y + 0.31));
                }
                pr.push(p(0.24, 2.06), p(0, 2.1));
                lathe(t, pr, 20, 0, 0.92);
              },
              { gloss: 0.35 },
            );
            m.part(
              'sunflower',
              (t) => {
                for (let i = 0; i < 2; i++) plate(t, 0.27 - i * 0.54, 1.02, 0.35, 0.05, 0.03, 10);
                ball(t, 0, 2.17, 0.92, 0.14, 1, 12, 7);
              },
              half,
            );
            eyes(m, 1.66, 0.4, 0.36, 0.115);
            m.part(
              'coral',
              (t) => {
                for (const s of [-1, 1]) egg(t, s * 0.36, 1.45, 0.44, 0.09, 0.05, 0.03, 9, 4);
              },
              flat,
            );
            m.part(
              'ink',
              (t) => pipe(t, bend([-0.16, 1.47, 0.36], [0, 1.33, 0.32], [0.16, 1.47, 0.36], 8), 0.022, 5),
              half,
            );
            // How much it liked that one.
            m.part('snow', (t) => plate(t, 0, 1.06, 0.33, 0.2, 0.04, 20), half);
            m.part('poppy', (t) => board(t, heart(0.1 * 2, 0, 1.06), 0.275, 0.02, 0.006), half);
            m.move(
              { k: 'swing', axis: [0, 0, 1], at: [0, 1.0, 0.27], by: 1, every: o.secs, phase: 0.75 },
              () =>
                m.part(
                  'ink',
                  (t) => board(t, [p(-0.012, 0.98), p(0.012, 0.98), p(0, 1.22)], 0.255, 0.012),
                  half,
                ),
              false,
            );
          },
          false,
        );
        for (const s of [-1, 1])
          m.move(
            {
              k: 'swing',
              axis: [0, 1, 0],
              at: [s * 0.55, 1.3, 0.72],
              by: s * 0.36,
              every: o.secs,
              phase: 0.75,
            },
            () => {
              m.part(
                o.skin,
                (t) =>
                  pipe(
                    t,
                    [
                      v(s * 0.5, 1.32, 0.78),
                      v(s * 0.8, 1.26, 0.5),
                      v(s * 0.82, 1.08, 0.12),
                      v(s * 0.55, 0.96, -0.1),
                    ],
                    [0.17, 0.165, 0.155, 0.14],
                    10,
                  ),
                { gloss: 0.35 },
              );
              m.part(
                'sunflower',
                (t) => {
                  pipe(t, [v(s * 0.6, 0.98, -0.07), v(s * 0.5, 0.95, -0.13)], 0.165, 10);
                },
                half,
              );
              m.part(
                'snow',
                (t) => {
                  egg(t, s * 0.38, 0.94, -0.17, 0.15, 0.12, 0.08, 10, 6);
                  egg(t, s * 0.44, 1.06, -0.15, 0.05, 0.08, 0.05, 8, 5);
                },
                half,
              );
            },
            false,
          );
        // It shows, when it is happy.
        for (let i = 0; i < 3; i++)
          m.move({ k: 'flicker', at: [0, 2.3, 0.6], by: 0, rate: 0.5 }, () =>
            m.move({ k: 'ride', way: [(i - 1) * 0.3, 0.8, 0], every: 1.5, phase: i / 3 }, () =>
              m.part('poppy', (t) => board(t, heart(0.12 * 2, (i - 1) * 0.2, 2.25), 0.6, 0.04, 0.006), shiny),
            ),
          );
      },
    );
    m.solid(-w / 2, w / 2, -0.42, 0.42, 1.1);
    m.solidRound(0, 0.92, 0.62, 2);
    m.place([w * 0.32, 0, -0.95], 'work', 'work', 180);
  },
});

/** A chute that can't decide, and the three bins it can't decide between. */
export const bins = piece({
  id: 'in_freighthub_bins',
  name: 'Big, small, and shakes a bit',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How far', 1.75, 1.4, 2.4, 0.05) },
  build(o, m) {
    m.part(
      'gunmetal',
      (t) => {
        drum(t, 0, 0, 0, 0.06, 0.26, 14, 0.02);
        rod(t, v(0, 0.05, 0), v(0, 0.5, 0), 0.07, 9);
      },
      half,
    );
    m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.68, every: 9 }, () => {
      m.part(
        'sunflower',
        (t) => {
          const a = v(0.2, 0.58, 0);
          for (const s of [-1, 1]) {
            facing(
              t,
              [
                v(0.2, 0.58, s * 0.3),
                v(-0.9, 0.36 + 0.5, s * 0.26),
                v(-0.9, 0.36 + 0.66, s * 0.3),
                v(0.2, 0.8, s * 0.34),
              ],
              [0, 0, s],
            );
            facing(
              t,
              [
                v(0.2, 0.58, s * 0.3 - s * 0.03),
                v(-0.9, 0.86, s * 0.23),
                v(-0.9, 1.02, s * 0.27),
                v(0.2, 0.8, s * 0.31),
              ],
              [0, 0, -s],
            );
          }
          facing(
            t,
            [v(a[0], a[1], -0.3), v(-0.9, 0.86, -0.26), v(-0.9, 0.86, 0.26), v(a[0], a[1], 0.3)],
            [0, 1, 0],
          );
          facing(
            t,
            [
              v(a[0], a[1] - 0.03, -0.3),
              v(-0.9, 0.83, -0.26),
              v(-0.9, 0.83, 0.26),
              v(a[0], a[1] - 0.03, 0.3),
            ],
            [0, -1, 0],
          );
        },
        { gloss: 0.5, crease: 0 },
      );
    });
    const kinds: [string, number, string][] = [
      ['poppy', 0.56, 'big'],
      ['blue', 0.4, 'small'],
      ['leaf', 0.48, 'shaky'],
    ];
    for (const [i, [c, r, what]] of kinds.entries()) {
      const a = Math.PI + (i - 1) * 0.72;
      const [x, z] = [cos(a) * o.r, -sin(a) * o.r];
      const bin = (): void => {
        m.part(
          c,
          (t) => {
            for (const s of [-1, 1]) {
              bx(t, x + s * r, 0.05, z, 0.05, r * 1.35, r * 2, 0.012);
              bx(t, x, 0.05, z + s * r * 0.98, r * 2, r * 1.35, 0.05, 0.012);
            }
            bx(t, x, 0.05, z, r * 2, 0.04, r * 2, 0.01);
          },
          half,
        );
        const n = what === 'big' ? 3 : 4;
        for (let k = 0; k < n; k++) {
          const q = r * (what === 'big' ? 0.75 : 0.6);
          parcel(
            m,
            x + (k % 2 ? 1 : -1) * r * 0.45,
            0.1 + (k > 1 ? r * 0.7 : r * 0.35),
            z + (k > 1 ? 0.45 : -0.42) * r,
            q,
            q * 0.9,
            q,
            ['blue', 'sunflower', 'poppy', 'leaf'][(k + i) % 4]!,
            k % 2 === 0,
          );
        }
        // What it is for, on the front of it.
        m.part('snow', (t) => plate(t, x, r * 0.75, z - r - 0.005, r * 0.42, 0.02, 18), half);
        m.part(
          'poppy',
          (t) => {
            if (what === 'shaky') {
              for (const s of [-1, 1])
                pipe(
                  t,
                  bend(
                    [x + s * r * 0.3, r * 0.6, z - r - 0.03],
                    [x + s * r * 0.4, r * 0.75, z - r - 0.03],
                    [x + s * r * 0.3, r * 0.92, z - r - 0.03],
                    4,
                  ),
                  0.014,
                  4,
                );
            }
            board(
              t,
              heart(r * (what === 'big' ? 0.6 : what === 'small' ? 0.28 : 0.42), x, r * 0.75),
              z - r - 0.045,
              0.02,
              0.005,
            );
          },
          half,
        );
      };
      if (what === 'shaky') {
        m.toy(
          {
            name: 'the shaky bin',
            kind: 'once',
            secs: 2,
            sound: 'boing',
            says: [
              'We don’t open those. We just tell them it’s all right.',
              'It’s either a clock, a jelly or a puppy. It’s fine either way.',
            ],
          },
          () =>
            m.move(
              { k: 'swing', axis: [0, 0, 1], at: [x, 0, z], by: 0.03, every: 0.25 },
              () => m.move({ k: 'bob', way: [0, 0.08, 0], every: 0.4 }, bin),
              false,
            ),
        );
      } else bin();
      m.solid(x - r, x + r, z - r, z + r, r * 1.4);
    }
    m.solidRound(0, 0, 0.3, 0.9);
  },
});

/** A penguin, by post, to the ice-cream kiosk. Return address: "South". */
export const post = piece({
  id: 'in_freighthub_penguin',
  name: 'Parcel for the ice-cream kiosk',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 0.95, 0.6, 1.4, 0.05) },
  build(o, m) {
    const s = o.s;
    m.part(
      'crust',
      (t) => {
        for (const k of [-1, 1]) {
          bx(t, k * s * 0.5, 0, 0, 0.05, s * 0.78, s, 0.01);
          bx(t, 0, 0, k * s * 0.48, s, s * 0.78, 0.05, 0.01);
        }
      },
      { gloss: 0.1 },
    );
    m.part('pool', (t) => bx(t, 0, 0, -s * 0.485, 0.16 * s, s * 0.785, 0.06, 0.004), half);
    // The label is a picture, so that nobody gets it wrong.
    m.part('paper', (t) => bx(t, -s * 0.28, s * 0.2, -s * 0.51, s * 0.34, s * 0.42, 0.02, 0.004), flat);
    m.part(
      'honey',
      (t) =>
        board(
          t,
          [p(-s * 0.36, s * 0.43), p(-s * 0.2, s * 0.43), p(-s * 0.28, s * 0.24)],
          -s * 0.53,
          0.014,
          0.003,
        ),
      half,
    );
    m.part(
      'flamingo',
      (t) =>
        board(
          t,
          Array.from({ length: 9 }, (_, i) =>
            p(-s * 0.28 + cos((i / 8) * 3.1416) * s * 0.09, s * 0.43 + sin((i / 8) * 3.1416) * s * 0.11),
          ),
          -s * 0.53,
          0.018,
          0.004,
        ),
      half,
    );
    m.part(
      'snow',
      (t) => {
        bx(t, 0, s * 0.56, 0, s * 0.92, 0.05, s * 0.9, 0.02);
        for (let i = 0; i < 9; i++)
          ball(
            t,
            (speck(i, 1) - 0.5) * s * 0.78,
            s * 0.61,
            (speck(i, 2) - 0.5) * s * 0.74,
            s * (0.09 + speck(i, 3) * 0.05),
            0.55,
            8,
            4,
          );
      },
      { gloss: 0.4 },
    );
    m.toy(
      {
        name: 'parcel',
        kind: 'once',
        secs: 4,
        sound: 'chime',
        says: [
          'First class. He insisted.',
          'To: the ice-cream kiosk. Contents: one (1) member of staff.',
          'He’s got a cone in his flipper already. Keen.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, s * 0.34, 0], every: 2 }, () =>
          m.at({ at: [0, s * 0.56, -s * 0.05], scale: s * 2.3 }, () => {
            penguin(m);
            m.part(
              'milk',
              (t) => {
                for (const k of [-1, 1]) egg(t, k * 0.045, 0.302, -0.088, 0.036, 0.038, 0.03, 9, 6);
              },
              half,
            );
            eyes(m, 0.303, -0.124, 0.045, 0.018);
            m.part(
              'poppy',
              (t) => {
                pipe(
                  t,
                  Array.from({ length: 13 }, (_, i) =>
                    v(cos((i / 12) * TAU) * 0.135, 0.2, sin((i / 12) * TAU) * 0.135),
                  ),
                  0.028,
                  6,
                );
                pipe(t, [v(0.05, 0.2, -0.13), v(0.09, 0.07, -0.16)], [0.026, 0.03], 5);
              },
              { gloss: 0.1 },
            );
          }),
        );
        // The lid, on his head, where lids go.
        m.move({ k: 'bob', way: [0, s * 0.5, 0], every: 2 }, () =>
          m.at({ at: [0, s * 1.4, s * 0.2], lean: 16, tip: 7 }, () => {
            m.part('crust', (t) => bx(t, 0, 0, 0, s * 1.08, 0.05, s * 1.04, 0.012), { gloss: 0.1 });
            m.part(
              'pool',
              (t) => {
                bx(t, 0, -0.002, 0, 0.16 * s, 0.056, s * 1.046, 0.004);
                for (const k of [-1, 1]) egg(t, k * s * 0.12, 0.09, 0, s * 0.12, 0.05, s * 0.07, 9, 5);
              },
              half,
            );
          }),
        );
      },
    );
    m.solid(-s * 0.54, s * 0.54, -s * 0.54, s * 0.54, s * 1.3);
  },
});

/** Bubble wrap, for walking on. Allow ten minutes. */
export const bubbles = piece({
  id: 'in_freighthub_bubbles',
  name: 'Bubble wrap to walk on',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { nx: count('Across', 5, 2, 7), nz: count('Deep', 3, 2, 4) },
  build(o, m) {
    const q = 0.52;
    const [w, d] = [o.nx * q + 0.14, o.nz * q + 0.14];
    m.part('ice', (t) => bx(t, 0, 0.002, 0, w, 0.016, d, 0.004), { gloss: 1, casts: false });
    m.part(
      'pool',
      (t) => {
        for (const s of [-1, 1])
          mat(t, s * (w / 2) - (s > 0 ? 0.05 : 0), s * (w / 2) + (s > 0 ? 0 : 0.05), -d / 2, d / 2, 0.021);
      },
      flat,
    );
    const tune = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24];
    for (let j = 0; j < o.nz; j++)
      for (let i = 0; i < o.nx; i++) {
        const [x, z] = [((o.nx - 1) / 2 - i) * q, (j - (o.nz - 1) / 2) * q];
        const k = j * o.nx + i;
        m.toy(
          {
            name: 'bubble',
            kind: 'once',
            secs: 0.5,
            sound: 'pop',
            tread: true,
            note: tune[k % 15]!,
            says: k ? [] : ['Just one. …Just one more. …Is it dark already?'],
          },
          () =>
            m.move({ k: 'bob', way: [0, -0.09, 0], every: 1 }, () => {
              m.part(k % 2 ? 'ice' : 'sky', (t) => egg(t, x, 0.02, z, 0.22, 0.11, 0.22, 14, 6), { gloss: 1 });
              m.part('snow', (t) => egg(t, x + 0.07, 0.1, z - 0.07, 0.05, 0.02, 0.035, 7, 3), {
                gloss: 1,
                casts: false,
              });
            }),
        );
      }
  },
});

/** The tape. It has eaten two of these machines and most of a Tuesday. */
export const tape = piece({
  id: 'in_freighthub_tape',
  name: 'Giant tape dispenser',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { s: size('Size', 1, 0.6, 1.5, 0.05), skin: skin('blue'), tape: skin('poppy') },
  build(o, m) {
    m.at({ at: [0, 0, 0], scale: o.s }, () => {
      m.part(
        o.skin,
        (t) => {
          const side = [
            p(0.95, 0),
            p(-0.95, 0),
            p(-0.98, 0.42),
            p(-0.8, 0.5),
            p(-0.5, 0.34),
            p(-0.2, 0.42),
            p(0.1, 0.8),
            p(0.5, 0.9),
            p(0.85, 0.6),
          ];
          for (const s of [-1, 1]) board(t, side, s * 0.3 - 0.05, 0.1, 0.025);
          bx(t, 0, 0, 0, 1.86, 0.22, 0.56, 0.02);
        },
        half,
      );
      m.part(
        'chrome',
        (t) => {
          for (let i = 0; i < 9; i++)
            facing(
              t,
              [
                v(-0.9, 0.46, -0.27 + i * 0.06),
                v(-0.9, 0.46, -0.21 + i * 0.06),
                v(-1.0, 0.56, -0.24 + i * 0.06),
              ],
              [-0.6, 1, 0],
            );
          pipe(t, [v(0.42, 0.72, -0.38), v(0.42, 0.72, 0.38)], 0.08, 10);
        },
        shiny,
      );
      m.toy(
        {
          name: 'tape',
          kind: 'once',
          secs: 2,
          sound: 'scratch',
          says: [
            'Fffffrrrrrp. Best noise in the world.',
            'The end’s been lost since March. We just look busy near it.',
          ],
        },
        () => {
          m.move({ k: 'spin', axis: [0, 0, 1], at: [0.42, 0.72, 0], rate: 0.5 }, () => {
            m.part(
              o.tape,
              (t) => {
                pipe(t, [v(0.42, 0.72, -0.2), v(0.42, 0.72, 0.2)], 0.52, 26);
              },
              { gloss: 0.9 },
            );
            m.part(
              'cream2',
              (t) => {
                for (const s of [-1, 1]) plate(t, 0.42, 0.72, s * 0.2 + (s > 0 ? 0.03 : 0), 0.3, 0.03, 20);
              },
              half,
            );
            m.part(
              o.skin,
              (t) => {
                for (const s of [-1, 1])
                  for (let i = 0; i < 3; i++)
                    plate(
                      t,
                      0.42 + cos(i * 2.094) * 0.18,
                      0.72 + sin(i * 2.094) * 0.18,
                      s * 0.21 + (s > 0 ? 0.035 : 0),
                      0.055,
                      0.03,
                      9,
                    );
              },
              half,
            );
          });
        },
      );
      // The end of it, stuck to the floor, and to a duck.
      m.part(
        o.tape,
        (t) => {
          const strip = [
            v(0.1, 1.12, 0),
            v(-0.92, 0.55, 0),
            v(-1.02, 0.4, 0),
            v(-1.1, 0.02, 0),
            v(-1.75, 0.02, 0),
          ];
          for (let i = 0; i < strip.length - 1; i++) {
            const [a, b] = [strip[i]!, strip[i + 1]!];
            const n: [number, number, number] = [-(b[1] - a[1]) * -1, (b[0] - a[0]) * -1, 0];
            for (const f of [1, -1])
              facing(
                t,
                [v(a[0], a[1], -0.19), v(b[0], b[1], -0.19), v(b[0], b[1], 0.19), v(a[0], a[1], 0.19)],
                [n[0] * f, n[1] * f, 0],
              );
          }
        },
        { gloss: 0.9, crease: 0 },
      );
      m.at({ at: [-1.62, 0.02, 0], scale: 2.4, deg: 60 }, () => good(m, 'ducks', 0));
    });
    m.solid(-0.98 * o.s, 0.95 * o.s, -0.38 * o.s, 0.38 * o.s, 1.2 * o.s);
  },
});

/** The back of a lorry, reversed right up to the wall and a little way through it. */
export const lorry = piece({
  id: 'in_freighthub_lorry',
  name: 'Lorry, reversed in',
  shelf: 'work',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 2.2, 1.6, 3, 0.1), skin: skin('blue') },
  build(o, m) {
    const w = o.w;
    m.part('ink', (t) => bx(t, 0, 0.55, -0.03, w - 0.1, 1.75, 0.04, 0.01), flat);
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) bx(t, s * (w / 2), 0.42, -0.24, 0.12, 2.0, 0.48, 0.03);
        bx(t, 0, 2.3, -0.24, w + 0.12, 0.14, 0.48, 0.03);
        bx(t, 0, 0.36, -0.28, w + 0.12, 0.2, 0.56, 0.03);
      },
      shiny,
    );
    m.part(
      'rubber',
      (t) => {
        for (const s of [-1, 1])
          pipe(t, [v(s * w * 0.42, 0.24, -0.4), v(s * w * 0.22, 0.24, -0.4)], 0.24, 14);
      },
      { gloss: 0.2 },
    );
    m.part(
      'snow',
      (t) => {
        bx(t, 0, 0.4, -0.575, 0.56, 0.12, 0.02, 0.004);
        for (const s of [-1, 1])
          for (let i = 0; i < 3; i++)
            bx(t, s * (w / 2 - 0.3) + i * 0.09 - 0.09, 0.43, -0.572, 0.045, 0.07, 0.012, 0.002);
      },
      half,
    );
    m.part(
      'ink',
      (t) => {
        for (const x of [-0.17, -0.09, -0.02, 0.07, 0.16]) bx(t, x, 0.43, -0.59, 0.035, 0.06, 0.008, 0.002);
      },
      flat,
    );
    m.toy(
      {
        name: 'lorry',
        kind: 'once',
        secs: 3,
        sound: 'horn',
        says: ['Beep. Beep. Beep. Crunch. …Beep.', 'He says he was only checking the wall was there.'],
      },
      () => {
        for (const s of [-1, 1])
          m.move({ k: 'flicker', at: [s * (w / 2), 0.7, -0.5], by: 0.1, rate: 2 }, () =>
            m.part('poppy', (t) => plate(t, s * (w / 2), 0.72, -0.48, 0.075, 0.04, 12), {
              glow: 0.7,
              gloss: 1,
            }),
          );
      },
    );
    // What it has brought.
    const tapes = ['poppy', 'blue', 'sunflower', 'leaf'];
    let k = 0;
    for (const [y, n, q] of [
      [0.57, 3, 0.62],
      [1.12, 4, 0.46],
      [1.55, 3, 0.52],
    ] as const)
      for (let i = 0; i < n; i++, k++) {
        const x = ((n - 1) / 2 - i) * ((w - 0.24) / n);
        parcel(
          m,
          x + (speck(k, 1) - 0.5) * 0.06,
          y,
          -0.24 - speck(k, 2) * 0.06,
          q * 0.92,
          q * (0.72 + speck(k, 3) * 0.16),
          0.36,
          tapes[k % 4]!,
          k % 3 === 0,
        );
      }
    m.solid(-w / 2 - 0.06, w / 2 + 0.06, -0.62, 0, 2.4);
  },
});

/** String. There is a lot of it. Somebody's grandad started it. */
export const string = piece({
  id: 'in_freighthub_string',
  name: 'The ball of string',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { r: size('Size', 0.55, 0.3, 0.9, 0.05) },
  build(o, m) {
    const r = o.r;
    m.toy(
      {
        name: 'ball of string',
        kind: 'once',
        secs: 2,
        sound: 'whee',
        says: ['Forty miles. We only need a foot. We daren’t cut it.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.16, every: 1 }, () => {
          m.part('sunflower', (t) => ball(t, 0, r, 0, r * 0.95, 1, 18, 11), { gloss: 0 });
          m.part(
            'apricot',
            (t) => {
              for (let j = 0; j < 9; j++) {
                const [a, b] = [speck(j, 1) * 3.1, speck(j, 2) * 3.1];
                pipe(
                  t,
                  Array.from({ length: 21 }, (_, i) => {
                    const q = (i / 20) * TAU;
                    const [x, y, z] = [cos(q), sin(q) * cos(a), sin(q) * sin(a)];
                    return v(
                      (x * cos(b) + z * sin(b)) * r * 0.95,
                      r + y * r * 0.95,
                      (z * cos(b) - x * sin(b)) * r * 0.95,
                    );
                  }),
                  0.03,
                  4,
                );
              }
            },
            { gloss: 0 },
          );
        }),
    );
    m.part(
      'sunflower',
      (t) =>
        pipe(
          t,
          [
            v(-r * 0.4, 0.03, -r * 0.6),
            v(-r * 1.3, 0.025, -r * 0.9),
            v(-r * 1.9, 0.025, -r * 0.3),
            v(-r * 2.5, 0.025, -r * 0.8),
            v(-r * 3, 0.025, -r * 0.5),
          ],
          0.024,
          5,
        ),
      { gloss: 0 },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'freighthub',
  name: 'Parcel hub',
  w: 12,
  d: 7.4,
  h: 3.8,
  floor: 'concrete',
  paper: 'plain',
  paint: {
    floor: 'oat',
    floor2: 'linen',
    wall: 'crust',
    wall2: 'larch',
    trim: 'oat',
    one: 'blue',
    two: 'poppy',
    three: 'sunflower',
    wood: 'larch',
    metal: 'gunmetal',
  },
  says: [
    'Big hug. Small hug. Ooh, this one shakes. Come here, you.',
    'Which way up is it? …Which way up are WE?',
    'It says FRAGILE. So am I, love. We manage.',
    'Out for delivery means out for delivery. It’s nice out.',
    'If you wave at the machine it counts you as a small.',
  ],
  openings: [
    { kind: 'gap', wall: 'front', along: 0, w: 2.6, h: 2.6, c: 'oat' },
    { kind: 'window', wall: 'left', along: 0.2, w: 2, h: 0.9, up: 2.0, top: 'round' },
    { kind: 'window', wall: 'right', along: -0.2, w: 2, h: 0.9, up: 2.0, top: 'round' },
    { kind: 'window', wall: 'front', along: 4, w: 1.8, h: 1.3, up: 1.1 },
    { kind: 'window', wall: 'front', along: -4, w: 1.8, h: 1.3, up: 1.1 },
  ],
  pieces: [
    { p: 'in_freighthub_wrapping', wall: ['back', 0], o: { w: 11.9, h: 3.78 } },
    { p: 'in_freighthub_lorry', wall: ['back', -4.4], o: { w: 2.2, skin: 'blue' } },
    { p: 'in_freighthub_hugger', at: [0.9, 0, 1.35], o: { w: 4.6, n: 5, secs: 3 } },
    { p: 'in_freighthub_bins', at: [-1.85, 0, 1.35], o: { r: 1.8 } },
    { p: 'in_freighthub_penguin', at: [3.9, 0, -1.3], deg: 22, o: { s: 0.95 } },
    { p: 'in_freighthub_bubbles', at: [0.6, 0, -1.5], o: { nx: 5, nz: 3 } },
    { p: 'in_freighthub_tape', at: [-3.2, 0, -1.7], deg: -14, o: { s: 0.95, skin: 'blue', tape: 'poppy' } },
    { p: 'in_freighthub_string', at: [5.0, 0, 0.4], o: { r: 0.5 } },
    { p: 'in_pendant', at: [2.6, 0, -0.4], o: { skin: 'two', drop: 0.7, power: 1.5 } },
    { p: 'in_pendant', at: [-1.6, 0, -0.4], o: { skin: 'one', drop: 0.7, power: 1.5 } },
  ],
};
export default room;
