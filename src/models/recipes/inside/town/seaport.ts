import { good } from '../../../kit/shelves/insideGoods';
import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import { speck } from '../../../../inside/shell';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, board, cos, drum, facing, lathe, p, pipe, sin, v } from '../../../../inside/shapes';
import { TAU, bx, crab, egg, flat, gull, half, lit, mat, parrot, plate, rod, shiny } from './_town';

/** The seaport: the fish market, inside the giant fish. */

/** A fish on its side, on the ice, looking up. */
function fish(m: RoomMaker, x: number, y: number, z: number, k: number, deg: number, c: string): void {
  m.at({ at: [x, y, z], deg, scale: k }, () => {
    m.part(
      c,
      (t) => {
        egg(t, 0, 0.035, 0, 0.17, 0.04, 0.075, 11, 5);
        facing(
          t,
          [v(-0.13, 0.05, 0), v(-0.26, 0.05, 0.09), v(-0.22, 0.05, 0), v(-0.26, 0.05, -0.09)],
          [0, 1, 0],
        );
        facing(t, [v(0.02, 0.07, 0.05), v(-0.07, 0.05, 0.12), v(-0.09, 0.05, 0.05)], [0, 1, 0]);
      },
      shiny,
    );
    m.part('milk', (t) => ball(t, 0.11, 0.065, 0.005, 0.02, 0.6, 7, 4), shiny);
    m.part('ink', (t) => ball(t, 0.113, 0.076, 0.005, 0.01, 0.6, 5, 3), shiny);
  });
}

/** The ribs of the fish, overhead, with its backbone. It was a very big fish and it was very happy to help. */
export const ribs = piece({
  id: 'in_seaport_ribs',
  name: 'Ribs of the giant fish',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Length', 11, 5, 16, 0.1),
    d: size('Width', 6.8, 3, 10, 0.1),
    h: size('Height', 3.7, 2.6, 5, 0.1),
    n: count('Ribs', 6, 3, 10),
  },
  build(o, m) {
    const [w, d, h] = [o.w, o.d, o.h];
    m.part(
      'ivory',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const x = ((o.n - 1) / 2 - i) * (w / o.n);
          // (Only the far half is built: the near half would be between you and the fish.)
          pipe(
            t,
            [
              v(x, 0.05, d / 2 - 0.1),
              v(x, h * 0.45, d / 2 - 0.14),
              v(x, h * 0.8, d / 2 - 0.45),
              v(x, h * 0.97, d / 2 - 1.3),
              v(x, h, d / 2 - 2.2),
            ],
            [0.13, 0.11, 0.095, 0.085, 0.075],
            7,
          );
          ball(t, x, h - 0.02, d / 2 - 2.25, 0.17, 0.75, 9, 5);
        }
        pipe(t, [v(-w / 2, h - 0.02, d / 2 - 2.25), v(w / 2, h - 0.02, d / 2 - 2.25)], 0.085, 8);
      },
      half,
    );
    // Bunting of small flags between, because it is market day. It is always market day.
    for (const [k, c] of ['poppy', 'sunflower', 'pool'].entries())
      m.part(
        c,
        (t) => {
          for (let i = 0; i < 22; i++)
            if (i % 3 === k) {
              const u = (i + 0.5) / 22;
              const x = (0.5 - u) * w * 0.94;
              const y = h * 0.74 - Math.abs(sin(u * Math.PI * (o.n - 1))) * 0.2;
              board(t, [p(x - 0.1, y), p(x + 0.1, y), p(x, y - 0.24)], d / 2 - 0.62, 0.012);
            }
        },
        { gloss: 0, casts: false },
      );
  },
});

/** A stall under a striped roof, with fish lying on ice. All of them were asked, and all of them said yes. */
export const stall = piece({
  id: 'in_seaport_stall',
  name: 'Fish stall',
  shelf: 'shop',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Width', 2.6, 1.8, 4, 0.1),
    a: skin('one'),
    of: pick('Sells', ['fish', 'shells', 'chips'], 'fish'),
  },
  build(o, m) {
    const w = o.w;
    m.part(
      'larch',
      (t) => {
        bx(t, 0, 0, 0.12, w, 0.72, 0.62, 0.03);
        for (const s of [-1, 1]) {
          rod(t, v(s * (w / 2 - 0.05), 0, 0.4), v(s * (w / 2 - 0.05), 2.35, 0.4), 0.04, 6);
          rod(t, v(s * (w / 2 - 0.05), 0, -0.38), v(s * (w / 2 - 0.05), 2.02, -0.38), 0.04, 6);
        }
      },
      half,
    );
    m.part(
      'larch-',
      (t) => {
        const n = Math.round(w / 0.3);
        for (let i = 1; i < n; i++) bx(t, -w / 2 + (i * w) / n, 0.05, -0.195, 0.022, 0.62, 0.012, 0.002);
      },
      flat,
    );
    // The roof, in stripes, with a scalloped edge.
    const n = Math.round(w / 0.26);
    for (const [k, c] of [o.a, 'snow'].entries())
      m.part(
        c,
        (t) => {
          for (let i = k; i < n; i += 2) {
            const [x0, x1] = [
              -w / 2 - 0.08 + (i * (w + 0.16)) / n,
              -w / 2 - 0.08 + ((i + 1) * (w + 0.16)) / n,
            ];
            facing(
              t,
              [v(x0, 2.42, 0.48), v(x1, 2.42, 0.48), v(x1, 2.02, -0.62), v(x0, 2.02, -0.62)],
              [0, 1, -0.36],
            );
            facing(
              t,
              [v(x0, 2.41, 0.48), v(x1, 2.41, 0.48), v(x1, 2.01, -0.62), v(x0, 2.01, -0.62)],
              [0, -1, 0.36],
            );
            const ring = [
              p(x0, 2.02),
              p(x1, 2.02),
              p(x1, 1.86),
              p(x0 * 0.2 + x1 * 0.8, 1.8),
              p((x0 + x1) / 2, 1.77),
              p(x0 * 0.8 + x1 * 0.2, 1.8),
              p(x0, 1.86),
            ];
            board(t, ring, -0.63, 0.02);
          }
        },
        { gloss: 0.1, crease: 0 },
      );
    // The slab, leaning, so that they can see you.
    m.at({ at: [0, 0.74, -0.1], lean: -14 }, () => {
      m.part('steel', (t) => bx(t, 0, 0, 0.12, w - 0.06, 0.07, 0.8, 0.02), shiny);
      if (o.of === 'chips') {
        for (let i = 0; i < 5; i++)
          m.at({ at: [((i - 2) * (w - 0.4)) / 5, 0.07, 0.06 + (i % 2) * 0.14], scale: 2.1 }, () =>
            good(m, 'chips', i),
          );
        return;
      }
      m.part(
        'ice',
        (t) => {
          bx(t, 0, 0.05, 0.12, w - 0.16, 0.06, 0.7, 0.02);
          for (let i = 0; i < 34; i++)
            bx(t, (speck(i, 1) - 0.5) * (w - 0.3), 0.09, -0.18 + speck(i, 2) * 0.6, 0.07, 0.05, 0.06, 0.01);
        },
        { gloss: 1, glow: 0.1 },
      );
      const q = Math.round((w - 0.3) / 0.5);
      if (o.of === 'fish') {
        const cs = ['pool', 'salmon', 'coral', 'sunflower', 'periwinkle', 'verdigris'];
        for (let i = 0; i < q * 2; i++)
          fish(
            m,
            (((i % q) - (q - 1) / 2) * (w - 0.3)) / q,
            0.13,
            i < q ? -0.05 : 0.3,
            1.15 + speck(i, 3) * 0.25,
            80 + (speck(i, 4) - 0.5) * 26,
            cs[(i * 5 + (i < q ? 0 : 2)) % 6]!,
          );
      } else {
        for (const [k, c] of ['shell', 'salmon', 'cream2'].entries())
          m.part(
            c,
            (t) => {
              for (let i = k; i < 16; i += 3) {
                const [x, z] = [(speck(i, 5) - 0.5) * (w - 0.5), -0.1 + speck(i, 6) * 0.45];
                for (let j = 0; j < 5; j++)
                  pipe(
                    t,
                    [
                      v(x, 0.12, z + 0.07),
                      v(x + (j - 2) * 0.05, 0.17, z - 0.02),
                      v(x + (j - 2) * 0.06, 0.13, z - 0.09),
                    ],
                    [0.012, 0.03, 0.018],
                    5,
                  );
              }
            },
            half,
          );
        m.at({ at: [w * 0.27, 0.12, 0.02], scale: 0.9, deg: -20 }, () => crab(m, 'coral'));
      }
    });
    m.solid(-w / 2, w / 2, -0.45, 0.44, 1);
    m.place([0, 0, 0.85], 'serve', 'serve');
    m.place([-w * 0.2, 0, -1.05], 'shop', 'stand', 180);
  },
});

/** A crab, doing the scales. One claw on, one claw off. It comes to about right. */
export const scales = piece({
  id: 'in_seaport_scales',
  name: 'Crab doing the scales',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.7, 1.5, 0.05) },
  build(o, m) {
    m.at({ at: [0, 0, 0], scale: o.s }, () => {
      m.part(
        'crust',
        (t) => {
          for (const y of [0, 0.28]) {
            for (const s of [-1, 1])
              for (let i = 0; i < 2; i++) bx(t, 0, y + i * 0.13 + 0.02, s * 0.3, 0.86, 0.1, 0.04, 0.01);
            for (const s of [-1, 1])
              for (let i = 0; i < 2; i++) bx(t, s * 0.41, y + i * 0.13 + 0.02, 0, 0.04, 0.1, 0.62, 0.01);
          }
          bx(t, 0, 0.55, 0, 0.92, 0.05, 0.7, 0.01);
        },
        { gloss: 0.2 },
      );
      // The dial, with a hand that can't make up its mind.
      m.part(
        'verdigris',
        (t) => {
          lathe(t, [p(0, 0.6), p(0.26, 0.6), p(0.2, 0.7), p(0.07, 0.78), p(0.06, 1.3), p(0, 1.3)], 16);
          plate(t, 0, 1.42, 0.05, 0.26, 0.12, 22);
        },
        shiny,
      );
      m.part('cream2', (t) => plate(t, 0, 1.42, -0.07, 0.21, 0.02, 22), half);
      m.part(
        'ink',
        (t) => {
          for (let i = 0; i < 9; i++) {
            const a = -0.6 + (i / 8) * 4.34;
            rod(
              t,
              v(cos(a) * 0.16, 1.42 + sin(a) * 0.16, -0.093),
              v(cos(a) * 0.19, 1.42 + sin(a) * 0.19, -0.093),
              0.007,
              3,
            );
          }
        },
        flat,
      );
      m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.42, 0], by: 1, every: 3.4 }, () =>
        m.part('poppy', (t) => board(t, [p(-0.016, 1.4), p(0.016, 1.4), p(0, 1.59)], -0.1, 0.012), half),
      );
      // The beam and its two pans.
      m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.72, 0], by: 0.13, every: 3.4 }, () => {
        m.part(
          'gold',
          (t) => {
            pipe(t, bend([-0.72, 1.72, 0], [0, 1.84, 0], [0.72, 1.72, 0], 7), 0.035, 6);
            ball(t, 0, 1.79, 0, 0.07, 1, 9, 6);
          },
          shiny,
        );
        for (const s of [-1, 1])
          m.move({ k: 'swing', axis: [0, 0, 1], at: [s * 0.72, 1.72, 0], by: -0.13, every: 3.4 }, () => {
            m.part(
              'gold',
              (t) => {
                for (let i = 0; i < 3; i++)
                  rod(
                    t,
                    v(s * 0.72, 1.72, 0),
                    v(s * 0.72 + cos(i * 2.094) * 0.24, 1.12, sin(i * 2.094) * 0.24),
                    0.008,
                    3,
                  );
                lathe(
                  t,
                  [p(0, 1.05), p(0.18, 1.07), p(0.27, 1.13), p(0.25, 1.13), p(0.17, 1.09), p(0, 1.075)],
                  16,
                  s * 0.72,
                  0,
                );
              },
              shiny,
            );
            if (s < 0) {
              fish(m, -0.72, 1.09, 0, 1.2, 30, 'salmon');
              fish(m, -0.7, 1.15, 0.03, 1, -20, 'pool');
            }
          });
      });
      m.part('gunmetal', (t) => rod(t, v(0, 1.3, 0.02), v(0, 1.8, 0.02), 0.04, 7), half);
      m.toy(
        {
          name: 'crab',
          kind: 'once',
          secs: 3.4,
          sound: 'click',
          says: [
            'One claw on. One claw off. Call it a pound.',
            'She’s very exact. She’s exactly that much out every time.',
            'Click. That’s “next, please”.',
          ],
        },
        () => {
          m.at({ at: [0.72, 1.16, 0], scale: 1.05 }, () => {
            crab(m, 'poppy');
          });
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0.6, 1.3, -0.05], by: 0.5, every: 1.7 }, () =>
            m.part(
              'poppy',
              (t) => {
                pipe(
                  t,
                  [v(0.62, 1.28, -0.1), v(0.45, 1.36, -0.14), v(0.38, 1.5, -0.12)],
                  [0.035, 0.035, 0.03],
                  6,
                );
                egg(t, 0.35, 1.58, -0.12, 0.075, 0.1, 0.05, 9, 6);
                lathe(t, [p(0.03, 0), p(0, 0.09)], 5, 0.31, -0.12);
              },
              shiny,
            ),
          );
        },
      );
    });
    m.solidRound(0, 0, 0.55 * o.s, 1.6);
  },
});

/** The harbour master, and his desk, his bell and his opinion of gulls. */
export const master = piece({
  id: 'in_seaport_master',
  name: 'Harbour master’s perch',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { c: skin('green'), s: size('How big', 2.3, 1.5, 3.5, 0.1) },
  build(o, m) {
    m.part(
      'mahogany',
      (t) => {
        bx(t, 0, 0, 0, 1.1, 0.98, 0.56, 0.04);
      },
      half,
    );
    m.at({ at: [0, 1.0, -0.02], lean: -14 }, () => {
      m.part('mahogany', (t) => bx(t, 0, 0, 0, 1.2, 0.05, 0.7, 0.02), half);
      m.part(
        'paper',
        (t) => {
          for (const s of [-1, 1]) bx(t, s * 0.16, 0.05, -0.05, 0.31, 0.02, 0.42, 0.008);
        },
        flat,
      );
      m.part(
        'navy',
        (t) => {
          for (const s of [-1, 1])
            for (let i = 0; i < 5; i++)
              mat(
                t,
                s * 0.16 - 0.12,
                s * 0.16 + (i % 3 ? 0.12 : 0.06),
                0.09 - i * 0.07,
                0.105 - i * 0.07,
                0.074,
              );
        },
        flat,
      );
    });
    m.part(
      'gold',
      (t) => {
        // An anchor, on the front.
        pipe(t, [v(0, 0.3, -0.3), v(0, 0.72, -0.3)], 0.026, 6);
        pipe(t, bend([-0.17, 0.44, -0.3], [0, 0.12, -0.3], [0.17, 0.44, -0.3], 7), 0.026, 6);
        rod(t, v(-0.11, 0.62, -0.3), v(0.11, 0.62, -0.3), 0.022, 5);
        pipe(
          t,
          Array.from({ length: 13 }, (_, i) =>
            v(cos((i / 12) * TAU) * 0.05, 0.78 + sin((i / 12) * TAU) * 0.05, -0.3),
          ),
          0.018,
          5,
        );
      },
      shiny,
    );
    m.part(
      'mahogany',
      (t) => {
        rod(t, v(0, 0.95, 0.42), v(0, 1.42, 0.42), 0.04, 6);
        rod(t, v(-0.3, 1.42, 0.42), v(0.3, 1.42, 0.42), 0.035, 6);
        rod(t, v(0, 0, 0.42), v(0, 1, 0.42), 0.045, 6);
      },
      half,
    );
    m.toy(
      {
        name: 'harbour master',
        kind: 'once',
        secs: 2,
        sound: 'boing',
        says: [
          '“Gulls! Thieves! Les mouettes! Des VOLEURS!”',
          '“I’ve put it in the book. In red. In three languages.”',
          '“Pretty Polly? It’s CAPTAIN Polly.”',
          '“That one there. With the fish. He knows what he did.”',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.4 }, () =>
          m.at({ at: [0, 1.45, 0.42], scale: o.s }, () => parrot(m, o.c)),
        ),
    );
    m.toy({ name: 'ship’s bell', kind: 'once', secs: 1, sound: 'bell', says: [] }, () =>
      m.move({ k: 'swing', axis: [0, 0, 1], at: [0.45, 1.6, -0.02], by: 0.5, every: 0.5 }, () =>
        m.part(
          'brass',
          (t) => {
            lathe(t, [p(0.115, 1.36), p(0.11, 1.4), p(0.07, 1.48), p(0.055, 1.56), p(0, 1.59)], 12, 0.45, 0);
            ball(t, 0.45, 1.355, 0, 0.03, 1, 6, 4);
          },
          shiny,
        ),
      ),
    );
    m.part(
      'mahogany',
      (t) => pipe(t, [v(0.62, 1.0, 0.1), v(0.62, 1.7, 0.1), v(0.45, 1.66, 0.02)], 0.028, 6),
      half,
    );
    m.solid(-0.6, 0.65, -0.35, 0.5, 1.2);
  },
});

/** The gull he means. He has a fish. He has a sack marked "not fish". */
export const thief = piece({
  id: 'in_seaport_thief',
  name: 'The gull he means',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.8, 1, 3, 0.1) },
  build(o, m) {
    const k = o.s;
    m.toy(
      {
        name: 'gull',
        kind: 'once',
        secs: 1.6,
        sound: 'quack',
        says: [
          'Innocent until proven fish.',
          'He says he’s holding it for a friend.',
          'He tiptoes. He thinks he tiptoes.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.12, every: 0.8 }, () =>
          m.at({ at: [0, 0, 0], scale: k }, () => {
            gull(m);
            fish(m, 0.06, 0.32, -0.2, 0.7, 10, 'salmon');
            // A mask. It isn't fooling anybody.
            m.part(
              'ink',
              (t) =>
                board(
                  t,
                  [p(-0.09, 0.345), p(0.09, 0.345), p(0.09, 0.392), p(-0.09, 0.392)],
                  -0.152,
                  0.02,
                  0.006,
                ),
              half,
            );
            m.part(
              'milk',
              (t) => {
                for (const s of [-1, 1]) plate(t, s * 0.036, 0.369, -0.152, 0.017, 0.006, 8);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) plate(t, s * 0.036 + 0.005, 0.367, -0.158, 0.008, 0.005, 6);
              },
              flat,
            );
          }),
        ),
    );
    m.part(
      'crust',
      (t) => {
        lathe(
          t,
          [p(0, 0), p(0.24, 0.01), p(0.27, 0.2), p(0.2, 0.42), p(0.07, 0.5), p(0.1, 0.58), p(0, 0.55)],
          12,
          0.55,
          0.15,
        );
      },
      { gloss: 0 },
    );
    fish(m, 0.55, 0.54, 0.12, 0.9, 70, 'pool');
    m.part('snow', (t) => bx(t, 0.53, 0.16, -0.115, 0.26, 0.14, 0.02, 0.005), flat);
    m.part(
      'ink',
      (t) => {
        bx(t, 0.53, 0.2, -0.128, 0.13, 0.05, 0.006, 0.02);
        rod(t, v(0.43, 0.175, -0.134), v(0.63, 0.285, -0.134), 0.009, 4);
      },
      flat,
    );
  },
});

/** An anchor nobody can lift, so it stayed. */
export const anchor = piece({
  id: 'in_seaport_anchor',
  name: 'Giant anchor',
  shelf: 'show',
  zero: 'wall',
  solid: 'none',
  params: { s: size('Size', 1, 0.6, 1.6, 0.05), skin: skin('one') },
  build(o, m) {
    const k = o.s;
    m.toy(
      {
        name: 'anchor',
        kind: 'once',
        secs: 1.4,
        sound: 'gong',
        says: ['It’s holding the building down. Or up. We don’t move it.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.8 * k, 0], by: 0.05, every: 0.7 }, () => {
          m.part(
            o.skin,
            (t) => {
              pipe(t, [v(0, -0.75 * k, -0.16), v(0, 0.62 * k, -0.16)], [0.11 * k, 0.075 * k], 9);
              pipe(
                t,
                bend([-0.68 * k, -0.18 * k, -0.16], [0, -1.32 * k, -0.16], [0.68 * k, -0.18 * k, -0.16], 11),
                [...Array.from({ length: 12 }, (_, i) => (0.05 + 0.065 * sin((i / 11) * Math.PI)) * k)],
                9,
              );
              for (const s of [-1, 1])
                board(
                  t,
                  [p(s * 0.5 * k, -0.2 * k), p(s * 0.86 * k, -0.28 * k), p(s * 0.72 * k, 0.12 * k)],
                  -0.21,
                  0.1,
                  0.02,
                );
              rod(t, v(-0.42 * k, 0.4 * k, -0.16), v(0.42 * k, 0.4 * k, -0.16), 0.06 * k, 8);
              for (const s of [-1, 1]) ball(t, s * 0.42 * k, 0.4 * k, -0.16, 0.085 * k, 1, 9, 6);
              pipe(
                t,
                Array.from({ length: 17 }, (_, i) =>
                  v(cos((i / 16) * TAU) * 0.15 * k, 0.76 * k + sin((i / 16) * TAU) * 0.15 * k, -0.16),
                ),
                0.045 * k,
                7,
              );
            },
            shiny,
          );
          m.part(
            'oat',
            (t) =>
              pipe(
                t,
                Array.from({ length: 26 }, (_, i) =>
                  v(sin(i * 0.8) * 0.15 * k, (0.6 - i * 0.045) * k, -0.16 - cos(i * 0.8) * 0.15 * k),
                ),
                0.035 * k,
                5,
              ),
            { gloss: 0 },
          );
        }),
    );
  },
});

/** A net, with floats, a starfish, and a boot that belongs to the river pump. */
export const net = piece({
  id: 'in_seaport_net',
  name: 'Net and floats',
  shelf: 'walls',
  zero: 'wall',
  solid: 'none',
  params: { w: size('Width', 2.4, 1, 5, 0.1), h: size('Height', 1.4, 0.6, 3, 0.1) },
  build(o, m) {
    const [w, h] = [o.w, o.h];
    const n = Math.round(w / 0.24);
    const q = Math.round(h / 0.24);
    const at = (i: number, j: number): [number, number, number] =>
      v(
        (0.5 - i / n) * w,
        h / 2 - (j / q) * h * (0.75 + 0.25 * cos((i / n) * TAU)),
        -0.05 - 0.04 * sin(i * 1.7 + j),
      );
    m.part(
      'oat',
      (t) => {
        for (let i = 0; i < n; i++)
          for (let j = 0; j < q; j++) {
            if ((i + j) % 2) rod(t, at(i, j), at(i + 1, j + 1), 0.008, 3);
            else rod(t, at(i + 1, j), at(i, j + 1), 0.008, 3);
          }
      },
      flat,
    );
    for (const [c, i, j] of [
      ['poppy', 1, 1],
      ['sunflower', n - 1, 2],
      ['pool', Math.floor(n / 2), q - 1],
      ['poppy', n - 2, q - 1],
    ] as const)
      m.part(
        c,
        (t) => {
          const [x, y, z] = at(i, j);
          ball(t, x, y, z - 0.07, 0.1, 1, 10, 7);
        },
        shiny,
      );
    m.part(
      'coral',
      (t) =>
        board(
          t,
          Array.from({ length: 10 }, (_, i) =>
            p(
              cos(0.2 + i * 0.628) * (i % 2 ? 0.06 : 0.15) + w * 0.12,
              sin(0.2 + i * 0.628) * (i % 2 ? 0.06 : 0.15) + h * 0.1,
            ),
          ),
          -0.13,
          0.05,
          0.015,
        ),
      half,
    );
  },
});

/** The lighthouse, a small one, for finding the door. */
export const light = piece({
  id: 'in_seaport_light',
  name: 'Small lighthouse',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 2.3, 1.2, 3.2, 0.1), a: skin('poppy') },
  build(o, m) {
    const h = o.h;
    const r = h * 0.17;
    for (const [k, c] of [o.a, 'snow'].entries())
      m.part(
        c,
        (t) => {
          for (let i = k; i < 6; i += 2)
            lathe(
              t,
              [
                p(r * (1.2 - i * 0.085), (i * h * 0.72) / 6),
                p(r * (1.2 - (i + 1) * 0.085), ((i + 1) * h * 0.72) / 6),
              ],
              18,
            );
        },
        half,
      );
    m.part(
      'gunmetal',
      (t) => {
        drum(t, 0, 0, h * 0.72, h * 0.75, r * 0.95, 18, 0.01);
        pipe(
          t,
          Array.from({ length: 19 }, (_, i) =>
            v(cos((i / 18) * TAU) * r * 0.9, h * 0.8, sin((i / 18) * TAU) * r * 0.9),
          ),
          0.012,
          4,
        );
      },
      half,
    );
    m.toy(
      { name: 'lighthouse', dusk: true, sound: 'click', says: ['It’s so the boats can find the chips.'] },
      () => {
        m.part('bulb', (t) => drum(t, 0, 0, h * 0.75, h * 0.9, r * 0.46, 14, 0.01), lit);
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.14 }, () => {
          m.part(
            'neonyellow',
            (t) => {
              for (const s of [-1, 1])
                pipe(t, [v(0, h * 0.83, 0), v(s * 1.3, h * 0.83, 0)], [0.05, 0.26], 10);
            },
            { glow: 0.6, clear: true, casts: false },
          );
        });
        m.lamp([0, h * 0.82, 0], 'bulb', 1.2, 5);
      },
    );
    m.part('ice', (t) => drum(t, 0, 0, h * 0.75, h * 0.9, r * 0.62, 14, 0.01), { clear: true, gloss: 1 });
    m.part(o.a, (t) => lathe(t, [p(r * 0.8, h * 0.9), p(r * 0.4, h * 0.98), p(0, h)], 16), half);
  },
});
const room: RoomRecipe = {
  v: 1,
  id: 'seaport',
  name: 'Fish-market port',
  w: 12,
  d: 7.4,
  h: 4,
  floor: 'boards',
  paper: 'half',
  paint: {
    floor: 'larch',
    floor2: 'crust',
    wall: 'coral',
    wall2: 'verdigris',
    trim: 'snow',
    one: 'blue',
    two: 'poppy',
    three: 'sunflower',
    wood: 'mahogany',
    metal: 'gunmetal',
  },
  says: [
    'Lovely fresh fish! That one’s only just stopped waving.',
    'Mind the ribs. She was a big girl.',
    'We don’t say the G-word in front of the parrot.',
    'Pound of chips, pound of fish, and a pound for the crab.',
    'Boat’s in! …Boat’s out. Boat’s in again.',
  ],
  openings: [
    { kind: 'gap', wall: 'front', along: 0, w: 3, h: 2.7, c: 'snow' },
    { kind: 'window', wall: 'left', along: 0.6, w: 1.5, h: 1.5, up: 1.3, top: 'round' },
    { kind: 'window', wall: 'left', along: -1.8, w: 1.5, h: 1.5, up: 1.3, top: 'round' },
    { kind: 'window', wall: 'front', along: 4.1, w: 1.5, h: 1.5, up: 1, top: 'round' },
    { kind: 'window', wall: 'front', along: -4.1, w: 1.5, h: 1.5, up: 1, top: 'round' },
  ],
  pieces: [
    { p: 'in_seaport_ribs', at: [0, 0, 0], o: { w: 11.8, d: 7.4, h: 3.85, n: 6 } },
    { p: 'in_seaport_stall', at: [3.7, 0, 1.6], o: { w: 2.7, a: 'one', of: 'fish' } },
    { p: 'in_seaport_stall', at: [0.4, 0, 1.6], o: { w: 2.7, a: 'two', of: 'shells' } },
    { p: 'in_seaport_scales', at: [-2.2, 0, 1.7], deg: -8, o: { s: 1.05 } },
    { p: 'in_seaport_master', at: [-4.2, 0, 0.9], deg: -30, o: { s: 2.4 } },
    { p: 'in_seaport_thief', at: [2.0, 0, -1.7], deg: 34, o: { s: 1.9 } },
    { p: 'in_seaport_light', at: [4.35, 0, -1.5], o: { h: 2.2 } },
    { p: 'in_seaport_anchor', wall: ['back', -4.6, 1.75], o: { s: 1.05, skin: 'one' } },
    { p: 'in_seaport_net', wall: ['back', 1.6, 2.9], o: { w: 3.4, h: 0.9 } },
    { p: 'in_pond', at: [-1.5, 0, -1.6], o: { w: 2, d: 1.3, who: 'seal', edge: 'verdigris' } },
    { p: 'in_pallet', at: [-4.7, 0, -1.7], deg: 20, o: { n: 4, of: 'fish', shape: 'boxes' } },
    { p: 'in_pendant', at: [-2.4, 0, -0.2], o: { skin: 'three', drop: 0.7, power: 1.5 } },
  ],
};
export default room;
