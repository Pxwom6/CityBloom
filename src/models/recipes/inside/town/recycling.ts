import { catSitting } from '../../../kit/shelves/insideHome';
import { good } from '../../../kit/shelves/insideGoods';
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
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  v,
} from '../../../../inside/shapes';
import { TAU, around, bx, egg, eyes, flat, half, lit, mat, plate, rod, shiny } from './_town';

/** The recycling works: three bins as tall as a house, knocked into one room. Everything in it used to be something. */

/** A bottle standing up: `k` its size. */
function bottle(t: number[], x: number, y: number, z: number, k: number, n = 9): void {
  lathe(
    t,
    [
      p(0, y),
      p(0.05 * k, y),
      p(0.054 * k, y + 0.02 * k),
      p(0.054 * k, y + 0.16 * k),
      p(0.022 * k, y + 0.23 * k),
      p(0.02 * k, y + 0.3 * k),
      p(0.026 * k, y + 0.305 * k),
      p(0, y + 0.31 * k),
    ],
    n,
    x,
    z,
  );
}

/** A tin, with its label on. */
function tin(m: RoomMaker, x: number, y: number, z: number, r: number, h: number, c: string): void {
  m.part(
    'chrome',
    (t) => {
      drum(t, x, z, y, y + h, r, 12, 0.008);
    },
    shiny,
  );
  m.part(c, (t) => lathe(t, [p(r * 1.012, y + h * 0.16), p(r * 1.012, y + h * 0.84)], 12, x, z), half);
}

/** The insides of the three bins: green, blue, yellow, each with its hole up high and what has come through it. */
export const bins = piece({
  id: 'in_recycling_bins',
  name: 'Inside the three bins',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 10.6, 6, 14, 0.1), h: size('Height', 3.7, 2.6, 5, 0.1) },
  build(o, m) {
    const w = o.w / 3;
    const h = o.h;
    const y = h * 0.66;
    const cs = ['leaf', 'pool', 'sunflower'];
    for (const [i, c] of cs.entries()) {
      const x = (1 - i) * w;
      m.part(
        c,
        (t) => {
          // A wall with a hole in it: eight pieces round it.
          const r = i === 1 ? [0.72, 0.13] : [0.42, 0.42];
          const [rx, ry] = [r[0]!, r[1]!];
          const hole = (a: number): [number, number] => {
            if (i !== 1) return [x + cos(a) * rx, y + sin(a) * ry];
            const [u, q] = [cos(a), sin(a)];
            const k = 1 / Math.max(Math.abs(u) / rx, Math.abs(q) / ry);
            return [x + u * k, y + q * k];
          };
          const out = (a: number): [number, number] => {
            const [u, q] = [cos(a), sin(a)];
            const k = Math.min(
              w / 2 / Math.max(1e-3, Math.abs(u)),
              (q > 0 ? h - y : y) / Math.max(1e-3, Math.abs(q)),
            );
            return [x + u * k, y + q * k];
          };
          const as = [...Array.from({ length: 32 }, (_, k) => (k / 32) * TAU)];
          for (const [sx, sy] of [
            [1, 1],
            [-1, 1],
            [-1, -1],
            [1, -1],
          ] as const) {
            const [ax, ay] = [(sx * w) / 2, sy > 0 ? h - y : -y];
            // (The corner's own angle, so that the panel keeps its corners.)
            let a = 0;
            for (let k = 0; k < 720; k++) {
              const q = (k / 720) * TAU;
              if (
                Math.abs(cos(q) * ay - sin(q) * ax) < 0.02 * Math.max(Math.abs(ax), Math.abs(ay)) &&
                cos(q) * ax > 0
              )
                a = q;
            }
            as.push(a);
          }
          as.sort((p1, q1) => p1 - q1);
          for (let k = 0; k < as.length; k++) {
            const [a, b] = [as[k]!, as[(k + 1) % as.length]!];
            const [h0, h1, o1, o0] = [hole(a), hole(b), out(b), out(a)];
            facing(
              t,
              [
                v(h0[0], h0[1], -0.14),
                v(h1[0], h1[1], -0.14),
                v(o1[0], o1[1], -0.14),
                v(o0[0], o0[1], -0.14),
              ],
              [0, 0, -1],
            );
          }
          facing(
            t,
            [v(x - w / 2, h, -0.14), v(x + w / 2, h, -0.14), v(x + w / 2, h, 0), v(x - w / 2, h, 0)],
            [0, 1, 0],
          );
        },
        { gloss: 0.5, crease: 0 },
      );
      m.part('ice', (t) => bx(t, x, y - 0.6, -0.02, w * 0.7, 1.2, 0.02, 0.005), { glow: 0.35, casts: false });
      m.part(
        'rubber',
        (t) => {
          if (i === 1) {
            for (const s of [-1, 1]) {
              rod(t, v(x - 0.74, y + s * 0.15, -0.16), v(x + 0.74, y + s * 0.15, -0.16), 0.055, 7);
              rod(t, v(x + s * 0.74, y - 0.15, -0.16), v(x + s * 0.74, y + 0.15, -0.16), 0.055, 7);
            }
          } else
            pipe(
              t,
              Array.from({ length: 25 }, (_, k) =>
                v(x + cos((k / 24) * TAU) * 0.44, y + sin((k / 24) * TAU) * 0.44, -0.16),
              ),
              0.07,
              7,
            );
        },
        half,
      );
      // What it is for, in case.
      m.part('snow', (t) => plate(t, x, y - 1.02, -0.14, 0.3, 0.03, 22), half);
      m.part(
        c,
        (t) => {
          if (i === 0) {
            board(
              t,
              [
                p(-0.07, -0.18),
                p(0.07, -0.18),
                p(0.07, 0.05),
                p(0.03, 0.1),
                p(0.03, 0.2),
                p(-0.03, 0.2),
                p(-0.03, 0.1),
                p(-0.07, 0.05),
              ].map(([a, b]) => p(a + x, b + y - 1.03)),
              -0.175,
              0.012,
            );
          } else if (i === 1)
            for (let k = 0; k < 3; k++)
              board(
                t,
                [p(-0.12, -0.14), p(0.08, -0.14), p(0.08, 0.1), p(-0.12, 0.1)].map(([a, b]) =>
                  p(a + x + k * 0.025, b + y - 1.03 + k * 0.03),
                ),
                -0.175 - k * 0.012,
                0.006,
              );
          else {
            bx(t, x, y - 1.18, -0.18, 0.2, 0.28, 0.012, 0.02);
          }
        },
        flat,
      );
    }
    // What has come through. Tap a hole, and more does.
    const heap = (
      x: number,
      seed: number,
      make: (x: number, y: number, z: number, i: number) => void,
    ): void => {
      for (let i = 0; i < 15; i++) {
        const [a, q] = [speck(i, seed) * 3.1416, speck(i, seed + 1)];
        make(x + cos(a) * q * 0.85, 0.02 + (1 - q) * 0.32, -0.32 - sin(a) * q * 0.55, i);
      }
    };
    m.toy(
      {
        name: 'bottle hole',
        kind: 'once',
        secs: 1.6,
        sound: 'chime',
        says: ['Tinkle, clink, clonk. That’s a Tuesday.'],
      },
      () => {
        m.move({ k: 'ride', way: [0, -y + 0.4, -0.3], every: 0.8, phase: 0 }, () =>
          m.part('pine', (t) => bottle(t, w, y - 0.1, -0.3, 1.2), shiny),
        );
        m.part(
          'gunmetal',
          (t) =>
            pipe(
              t,
              Array.from({ length: 25 }, (_, k) =>
                v(w + cos((k / 24) * TAU) * 0.44, y + sin((k / 24) * TAU) * 0.44, -0.235),
              ),
              0.02,
              4,
            ),
          shiny,
        );
      },
    );
    for (const [k, c] of ['pine', 'marigold', 'ice'].entries())
      m.part(
        c,
        (t) =>
          heap(w, 11, (x, yy, z, i) => {
            if (i % 3 !== k) return;
            m2(t, x, yy, z, 1.15, i);
          }),
        { gloss: 1, glow: 0.12 },
      );
    m.toy(
      {
        name: 'paper slot',
        kind: 'once',
        secs: 1.6,
        sound: 'swish',
        says: ['Yesterday’s news. We’ve got all the yesterdays.'],
      },
      () => {
        m.move({ k: 'ride', way: [0.2, -y + 0.4, -0.4], every: 0.8, phase: 0 }, () =>
          m.part('paper', (t) => bx(t, -0.1, y - 0.02, -0.4, 0.42, 0.04, 0.3, 0.008), flat),
        );
        m.part(
          'gunmetal',
          (t) => rod(t, v(-0.74, y + 0.15, -0.225), v(0.74, y + 0.15, -0.225), 0.018, 4),
          shiny,
        );
      },
    );
    for (const [k, c] of ['paper', 'cream2', 'crust'].entries())
      m.part(
        c,
        (t) =>
          heap(0, 23, (x, yy, z, i) => {
            if (i % 3 !== k) return;
            const a = speck(i, 9) * 3;
            const [dx, dz] = [cos(a) * 0.2, sin(a) * 0.2];
            facing(
              t,
              [
                v(x - dx - dz * 0.7, yy + 0.05, z - dz + dx * 0.7),
                v(x + dx - dz * 0.7, yy + 0.09, z + dz + dx * 0.7),
                v(x + dx + dz * 0.7, yy + 0.05, z + dz - dx * 0.7),
                v(x - dx + dz * 0.7, yy + 0.09, z - dz - dx * 0.7),
              ],
              [0, 1, 0],
            );
            egg(t, x + 0.12, yy + 0.07, z - 0.1, 0.1, 0.08, 0.09, 6, 4);
          }),
        { gloss: 0, crease: 0 },
      );
    m.toy(
      { name: 'tin hole', kind: 'once', secs: 1.6, sound: 'gong', says: ['Beans, beans, peaches, beans.'] },
      () => {
        m.move({ k: 'ride', way: [0, -y + 0.4, -0.3], every: 0.8, phase: 0 }, () =>
          tin(m, -w, y - 0.1, -0.3, 0.11, 0.24, 'tomato'),
        );
        m.part(
          'gunmetal',
          (t) =>
            pipe(
              t,
              Array.from({ length: 25 }, (_, k) =>
                v(-w + cos((k / 24) * TAU) * 0.44, y + sin((k / 24) * TAU) * 0.44, -0.235),
              ),
              0.02,
              4,
            ),
          shiny,
        );
      },
    );
    m.part(
      'chrome',
      (t) =>
        heap(-w, 31, (x, yy, z, i) => {
          if (i % 3) drum(t, x, z, yy, yy + 0.2, 0.09, 9, 0.008);
          else pipe(t, [v(x - 0.1, yy + 0.09, z), v(x + 0.1, yy + 0.09, z + 0.05)], 0.09, 9);
        }),
      shiny,
    );
    for (const [k, c] of ['tomato', 'verdigris', 'coral'].entries())
      m.part(
        c,
        (t) =>
          heap(-w, 31, (x, yy, z, i) => {
            if (i % 3 && i % 9 > k * 3 - 1 && i % 9 <= k * 3 + 2)
              lathe(t, [p(0.0915, yy + 0.04), p(0.0915, yy + 0.16)], 9, x, z);
          }),
        half,
      );
    for (const s of [-1, 0, 1]) m.solid(s * w - 0.8, s * w + 0.8, -0.85, 0, 0.6);
  },
});
/** A bottle lying however it fell. */
function m2(t: number[], x: number, y: number, z: number, k: number, i: number): void {
  const a = speck(i, 9) * TAU;
  const [dx, dz] = [cos(a), sin(a)];
  pipe(
    t,
    [
      v(x, y + 0.06, z),
      v(x + dx * 0.16 * k, y + 0.07, z + dz * 0.16 * k),
      v(x + dx * 0.23 * k, y + 0.075, z + dz * 0.23 * k),
      v(x + dx * 0.31 * k, y + 0.08, z + dz * 0.31 * k),
    ],
    [0.056 * k, 0.056 * k, 0.024 * k, 0.022 * k],
    8,
  );
}

/** Tinsley. Tins from top to toe, and very honest about it. */
export const robot = piece({
  id: 'in_recycling_robot',
  name: 'Tinsley, sorting himself',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.7, 1.4, 0.05) },
  build(o, m) {
    m.at({ at: [0, 0, 0], scale: o.s }, () => {
      // His own bin, with a good deal of him in it already.
      m.part(
        'sunflower',
        (t) =>
          lathe(
            t,
            [p(0, 0), p(0.3, 0), p(0.36, 0.6), p(0.39, 0.62), p(0.35, 0.62), p(0.32, 0.4)],
            18,
            0.85,
            -0.15,
          ),
        half,
      );
      m.part('gunmetal', (t) => plate(t, 0.85, 0.34, -0.47, 0.12, 0.02, 14), half);
      tin(m, 0.78, 0.46, -0.2, 0.09, 0.22, 'tomato');
      tin(m, 0.95, 0.42, -0.08, 0.1, 0.2, 'pool');
      m.part(
        'chrome',
        (t) => {
          pipe(t, [v(0.86, 0.5, 0.02), v(0.9, 0.86, 0.1)], 0.05, 8);
          ball(t, 0.9, 0.9, 0.11, 0.075, 1, 8, 5);
        },
        shiny,
      );
      // Legs of soup, a body of paint, a head of biscuits.
      for (const s of [-1, 1]) {
        tin(m, s * 0.16, 0.08, 0, 0.1, 0.24, 'leaf');
        tin(m, s * 0.16, 0.34, 0, 0.1, 0.24, 'coral');
        m.part('gunmetal', (t) => bx(t, s * 0.16, 0, -0.05, 0.2, 0.09, 0.32, 0.03), half);
      }
      tin(m, 0, 0.6, 0, 0.31, 0.56, 'pool');
      m.part('cream2', (t) => board(t, round(16, 0.15, 0, 0.88), -0.335, 0.03, 0.008), half);
      m.part(
        'tomato',
        (t) =>
          board(
            t,
            [
              p(0, 0.79),
              p(0.09, 0.89),
              p(0.075, 0.95),
              p(0.035, 0.96),
              p(0, 0.93),
              p(-0.035, 0.96),
              p(-0.075, 0.95),
              p(-0.09, 0.89),
            ],
            -0.35,
            0.02,
          ),
        half,
      );
      m.toy(
        {
          name: 'Tinsley',
          kind: 'once',
          secs: 4,
          sound: 'clunk',
          says: [
            'Tin. Tin. Tin. …Elbow. Hmm. Tin.',
            'He’s been through the works four times. He’s never been fitter.',
            'He puts himself out on Thursdays.',
          ],
        },
        () => {
          // Off comes the head, for a look inside it.
          m.move({ k: 'bob', way: [0, 0.42, 0], every: 2 }, () =>
            m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.45, every: 4 }, () => {
              tin(m, 0, 1.2, 0, 0.22, 0.36, 'sunflower');
              m.part(
                'gunmetal',
                (t) => {
                  rod(t, v(0, 1.56, 0), v(0, 1.74, 0), 0.014, 5);
                  for (const s of [-1, 1]) drum(t, s * 0.235, 0, 1.33, 1.43, 0.05, 8, 0.01);
                },
                half,
              );
              m.part('poppy', (t) => ball(t, 0, 1.77, 0, 0.045, 1, 9, 6), { glow: 0.5, gloss: 1 });
              m.part(
                'milk',
                (t) => {
                  for (const s of [-1, 1]) board(t, round(14, 0.066, s * 0.085, 1.43), -0.235, 0.035, 0.008);
                },
                shiny,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) board(t, round(10, 0.03, s * 0.085 - 0.012, 1.425), -0.246, 0.012);
                  pipe(t, bend([-0.09, 1.32, -0.215], [0, 1.26, -0.24], [0.09, 1.32, -0.215], 6), 0.012, 4);
                },
                half,
              );
            }),
          );
          // One arm throws the other away.
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0.33, 1.04, 0], by: 0.7, every: 2 }, () => {
            m.part(
              'chrome',
              (t) =>
                pipe(
                  t,
                  [v(0.33, 1.04, 0), v(0.58, 1.0, -0.08), v(0.78, 1.14, -0.12)],
                  [0.06, 0.055, 0.05],
                  8,
                ),
              shiny,
            );
            m.part('coral', (t) => ball(t, 0.8, 1.17, -0.13, 0.08, 1, 9, 6), half);
          });
          m.move({ k: 'swing', axis: [1, 0, 0], at: [-0.33, 1.04, 0], by: 0.4, every: 1 }, () => {
            m.part(
              'chrome',
              (t) =>
                pipe(
                  t,
                  [v(-0.33, 1.04, 0), v(-0.5, 0.86, -0.02), v(-0.48, 0.66, -0.12)],
                  [0.06, 0.055, 0.05],
                  8,
                ),
              shiny,
            );
            m.part('coral', (t) => ball(t, -0.48, 0.61, -0.14, 0.08, 1, 9, 6), half);
          });
        },
      );
    });
    m.solid(-0.45 * o.s, 1.2 * o.s, -0.5 * o.s, 0.35 * o.s, 1.2);
  },
});

/** The good chandelier. Lemonade, mostly. */
export const chandelier = piece({
  id: 'in_recycling_chandelier',
  name: 'Chandelier of bottles',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { r: size('Size', 0.8, 0.4, 1.3, 0.05), drop: size('How far down', 0.6, 0.3, 1.6, 0.05) },
  build(o, m) {
    const y = -o.drop;
    m.part(
      'gunmetal',
      (t) => {
        rod(t, v(0, 0, 0), v(0, y, 0), 0.02, 5);
        for (const q of [1, 0.55]) hoop(t, 0, y - (q < 1 ? -0.16 : 0), 0, o.r * q, 0.022, 26, 5);
        for (let i = 0; i < 4; i++)
          rod(t, v(0, y + 0.24, 0), v(cos(i * 1.571) * o.r, y, sin(i * 1.571) * o.r), 0.01, 4);
      },
      half,
    );
    m.toy(
      {
        name: 'chandelier',
        dusk: true,
        sound: 'chime',
        says: ['Lemonade, limeade, and one that was a genie. He’s moved out.'],
      },
      () => {
        m.part('bulb', (t) => around(4, o.r * 0.5, (x, z) => ball(t, x, y + 0.02, z, 0.06, 1.1, 8, 5)), lit);
        m.lamp([0, y - 0.1, 0], 'bulb', 1.6, 6.5);
      },
    );
    for (const [k, c] of ['pine', 'marigold', 'pool', 'ice'].entries())
      m.part(
        c,
        (t) => {
          around(16, o.r, (x, z, _a, i) => {
            if (i % 4 === k)
              lathe(
                t,
                [
                  p(0.058, y - 0.44),
                  p(0.06, y - 0.42),
                  p(0.06, y - 0.22),
                  p(0.024, y - 0.12),
                  p(0.022, y - 0.01),
                ],
                9,
                x,
                z,
              );
          });
          around(8, o.r * 0.55, (x, z, _a, i) => {
            if (i % 4 === k)
              lathe(
                t,
                [
                  p(0.058, y - 0.3),
                  p(0.06, y - 0.28),
                  p(0.06, y - 0.08),
                  p(0.024, y + 0.03),
                  p(0.022, y + 0.15),
                ],
                9,
                x,
                z,
              );
          });
        },
        { clear: true, gloss: 1, glow: 0.3 },
      );
  },
});

/** A sofa of newspapers, tied with string. You can read the arms. */
export const papers = piece({
  id: 'in_recycling_sofa',
  name: 'Newspaper sofa',
  shelf: 'seats',
  zero: 'back',
  params: { w: size('Width', 2.2, 1.6, 3.2, 0.1) },
  build(o, m) {
    const w = o.w;
    const n = Math.max(2, Math.round((w - 0.5) / 0.6));
    const bw = (w - 0.56) / n;
    const pack = (x: number, y: number, z: number, a: number, h: number, d: number): void => {
      m.part(
        'paper',
        (t) => {
          const q = Math.max(2, Math.round(h / 0.075));
          for (let i = 0; i < q; i++)
            bx(
              t,
              x + (speck(i, a * 9) - 0.5) * 0.02,
              y + (i * h) / q,
              z,
              a - 0.02,
              h / q - 0.012,
              d - (i % 2) * 0.015,
              0.012,
            );
        },
        { gloss: 0 },
      );
      m.part(
        'tomato',
        (t) => {
          bx(t, x, y - 0.002, z, 0.022, h + 0.004, d + 0.012, 0.004);
          bx(t, x, y - 0.002, z, a + 0.004, h + 0.005, 0.022, 0.004);
        },
        half,
      );
    };
    for (let i = 0; i < n; i++) {
      const x = ((n - 1) / 2 - i) * bw;
      pack(x, 0, -0.44, bw, 0.42, 0.8);
      pack(x, 0.42, -0.15, bw, 0.46, 0.26);
    }
    for (const s of [-1, 1]) pack(s * (w / 2 - 0.14), 0, -0.44, 0.28, 0.62, 0.78);
    // Headlines.
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < n; i++) {
          const x = ((n - 1) / 2 - i) * bw;
          for (let j = 0; j < 3; j++)
            facing(
              t,
              [
                v(x - bw * 0.36, 0.424, -0.74 + j * 0.09),
                v(x - bw * 0.36 + bw * (j ? 0.62 : 0.72), 0.424, -0.74 + j * 0.09),
                v(x - bw * 0.36 + bw * (j ? 0.62 : 0.72), 0.424, -0.74 + j * 0.09 + (j ? 0.015 : 0.05)),
                v(x - bw * 0.36, 0.424, -0.74 + j * 0.09 + (j ? 0.015 : 0.05)),
              ],
              [0, 1, 0],
            );
        }
      },
      flat,
    );
    m.toy(
      {
        name: 'headline',
        kind: 'once',
        secs: 1.6,
        sound: 'swish',
        says: ['LOCAL MAN SITS ON NEWS.', 'GOOSE AT LARGE. GOOSE QUITE LARGE.', 'WEATHER: YES.'],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.8 }, () => {
          m.part('cream2', (t) => bx(t, w * 0.23, 0.5, -0.4, 0.4, 0.36, 0.13, 0.05), { gloss: 0 });
          m.part(
            'ink',
            (t) => {
              for (let j = 0; j < 3; j++)
                bx(t, w * 0.23, 0.76 - j * 0.075, -0.47, j ? 0.26 : 0.3, j ? 0.018 : 0.045, 0.012, 0.003);
            },
            flat,
          );
        });
      },
    );
    for (let i = 0; i < 2; i++) m.place([(i ? -1 : 0.4) * w * 0.17, 0.44, -0.52], i ? 'work' : 'rest', 'sit');
    m.solid(-w / 2, w / 2, -0.85, 0, 0.8);
  },
});

/** Eight bottles with a bit of water in each. It is a piano, if you are thirsty. */
export const xylophone = piece({
  id: 'in_recycling_xylophone',
  name: 'Bottle xylophone',
  shelf: 'fun',
  zero: 'middle',
  params: { n: count('Bottles', 8, 5, 10) },
  build(o, m) {
    const w = o.n * 0.24 + 0.2;
    m.part(
      'crust',
      (t) => {
        bx(t, 0, 0.66, 0, w, 0.06, 0.4, 0.015);
        for (const s of [-1, 1]) {
          bx(t, s * (w / 2 - 0.08), 0, 0, 0.1, 0.68, 0.34, 0.02);
          rod(t, v(s * (w / 2 - 0.05), 0.7, 0.12), v(s * (w / 2 - 0.05), 1.62, 0.12), 0.03, 6);
        }
        rod(t, v(-w / 2, 1.6, 0.12), v(w / 2, 1.6, 0.12), 0.034, 7);
      },
      half,
    );
    const notes = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];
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
      'coral',
    ];
    for (let i = 0; i < o.n; i++) {
      const x = ((o.n - 1) / 2 - i) * 0.24;
      const fill = 0.3 - i * 0.024;
      m.toy(
        {
          name: 'bottle',
          kind: 'once',
          secs: 0.8,
          sound: 'chime',
          note: notes[i]!,
          says: i ? [] : ['Do. As in “do not drink the xylophone”.'],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 1.6, 0], by: 0.14, every: 0.4 }, () => {
            m.part('gunmetal', (t) => rod(t, v(x, 1.6, 0.1), v(x, 1.4, 0), 0.008, 3), flat);
            m.part(cs[i]!, (t) => drum(t, x, 0, 0.94, 0.94 + fill, 0.082, 11, 0.01), { gloss: 1, glow: 0.2 });
            m.part(
              'ice',
              (t) =>
                lathe(
                  t,
                  [
                    p(0, 0.92),
                    p(0.088, 0.92),
                    p(0.092, 0.95),
                    p(0.092, 1.24),
                    p(0.036, 1.34),
                    p(0.034, 1.42),
                    p(0.045, 1.43),
                  ],
                  11,
                  x,
                  0,
                ),
              { clear: true, gloss: 1 },
            );
          }),
      );
    }
    for (const s of [-1, 1])
      m.part(
        'birch',
        (t) => {
          rod(t, v(s * 0.2 - 0.18, 0.735, -0.1), v(s * 0.2 + 0.18, 0.735, -0.14), 0.013, 5);
          egg(t, s * 0.2 + s * 0.2, 0.745, -0.12, 0.05, 0.03, 0.03, 8, 5);
        },
        half,
      );
    m.place([0, 0, -0.8], 'work', 'work', 180);
    m.solid(-w / 2, w / 2, -0.2, 0.2, 1);
  },
});

/** A tyre on a rope. It goes wheee. */
export const swing = piece({
  id: 'in_recycling_swing',
  name: 'Tyre swing',
  shelf: 'fun',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 2.9, 1.5, 4, 0.1), r: size('Size', 0.46, 0.3, 0.7, 0.02) },
  build(o, m) {
    const y = -o.drop + o.r + 0.06;
    m.toy(
      {
        name: 'tyre swing',
        kind: 'once',
        secs: 4.8,
        sound: 'whee',
        says: [
          'Did two hundred thousand miles. Retired. Loves it.',
          'Higher! It’s only recycling if you go WHEEE.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, 0], by: 0.26, every: 2.4 }, () => {
          m.part(
            'oat',
            (t) => {
              rod(t, v(0, 0, 0), v(0, y + o.r * 0.95, 0), 0.028, 6);
              hoop(t, 0, y + o.r * 1.0, 0, 0.06, 0.035, 10, 6);
            },
            { gloss: 0 },
          );
          m.part(
            'rubber',
            (t) => {
              pipe(
                t,
                Array.from({ length: 27 }, (_, i) =>
                  v(cos((i / 26) * TAU) * o.r * 0.78, y + sin((i / 26) * TAU) * o.r * 0.78, 0),
                ),
                o.r * 0.24,
                9,
              );
              for (let i = 0; i < 20; i++) {
                const a = (i / 20) * TAU;
                rod(
                  t,
                  v(cos(a) * o.r * 1.0, y + sin(a) * o.r * 1.0, -o.r * 0.14),
                  v(cos(a) * o.r * 1.0, y + sin(a) * o.r * 1.0, o.r * 0.14),
                  0.024,
                  4,
                );
              }
            },
            { gloss: 0.3 },
          );
          m.part(
            'snow',
            (t) =>
              pipe(
                t,
                Array.from({ length: 27 }, (_, i) =>
                  v(cos((i / 26) * TAU) * o.r * 0.74, y + sin((i / 26) * TAU) * o.r * 0.74, -o.r * 0.2),
                ),
                0.022,
                4,
              ),
            half,
          );
        }),
    );
  },
});

/** A table that was a cable reel, a stool that was a drum, a cat that was in the box when it came. */
export const reel = piece({
  id: 'in_recycling_reel',
  name: 'Cable-reel table',
  shelf: 'tables',
  zero: 'middle',
  solid: 'round',
  params: { r: size('Size', 0.6, 0.4, 0.9, 0.05) },
  build(o, m) {
    const r = o.r;
    m.part(
      'crust',
      (t) => {
        drum(t, 0, 0, 0, 0.07, r * 0.9, 20, 0.015);
        drum(t, 0, 0, 0.52, 0.59, r, 22, 0.015);
      },
      half,
    );
    m.part(
      'verdigris',
      (t) => {
        drum(t, 0, 0, 0.06, 0.53, r * 0.46, 16, 0);
        for (let i = 0; i < 6; i++) hoop(t, 0, 0.1 + i * 0.075, 0, r * 0.47, 0.036, 18, 5);
      },
      half,
    );
    m.part(
      'crust-',
      (t) => {
        for (let i = 0; i < 6; i++)
          drum(t, cos(i * 1.047) * r * 0.7, sin(i * 1.047) * r * 0.7, 0.588, 0.596, 0.03, 7, 0);
      },
      flat,
    );
    m.at({ at: [0.18, 0.59, 0.1], scale: 1.6 }, () => good(m, 'cups', 1));
    m.at({ at: [-0.22, 0.59, -0.05], scale: 1.6 }, () => good(m, 'biscuits', 0));
    m.at({ at: [0.02, 0.59, -0.26] }, () => {
      tin(m, 0, 0, 0, 0.065, 0.15, 'tomato');
      m.part('leaf', (t) =>
        around(4, 0.05, (x, z) =>
          pipe(t, [v(0, 0.14, 0), v(x, 0.25, z), v(x * 2, 0.28, z * 2)], [0.014, 0.012, 0.006], 4),
        ),
      );
      m.part('sunflower', (t) => ball(t, 0.0, 0.33, 0, 0.05, 0.6, 8, 4), half);
    });
  },
});

/** A cardboard box. It was going in the blue one. There was a cat in it. There is always a cat in it. */
export const box = piece({
  id: 'in_recycling_box',
  name: 'Occupied box',
  shelf: 'pets',
  zero: 'middle',
  params: { s: size('How big', 1, 0.6, 2, 0.1), c: skin('tabby') },
  build(o, m) {
    const k = o.s;
    m.part(
      'crust',
      (t) => {
        for (const s of [-1, 1]) {
          bx(t, s * 0.34 * k, 0, 0, 0.03 * k, 0.4 * k, 0.56 * k, 0.005);
          bx(t, 0, 0, s * 0.27 * k, 0.7 * k, 0.4 * k, 0.03 * k, 0.005);
          // Flaps.
          facing(
            t,
            [
              v(s * 0.35 * k, 0.4 * k, -0.27 * k),
              v(s * 0.35 * k, 0.4 * k, 0.27 * k),
              v(s * 0.55 * k, 0.32 * k, 0.27 * k),
              v(s * 0.55 * k, 0.32 * k, -0.27 * k),
            ],
            [s * 0.4, 1, 0],
          );
          facing(
            t,
            [
              v(s * 0.35 * k, 0.39 * k, -0.27 * k),
              v(s * 0.35 * k, 0.39 * k, 0.27 * k),
              v(s * 0.55 * k, 0.31 * k, 0.27 * k),
              v(s * 0.55 * k, 0.31 * k, -0.27 * k),
            ],
            [-s * 0.4, -1, 0],
          );
        }
        bx(t, 0, 0, 0, 0.66 * k, 0.03 * k, 0.52 * k, 0.005);
        facing(
          t,
          [
            v(-0.33 * k, 0.4 * k, -0.285 * k),
            v(0.33 * k, 0.4 * k, -0.285 * k),
            v(0.33 * k, 0.24 * k, -0.4 * k),
            v(-0.33 * k, 0.24 * k, -0.4 * k),
          ],
          [0, 0.6, -1],
        );
      },
      { gloss: 0, crease: 0 },
    );
    m.toy(
      {
        name: 'occupied box',
        kind: 'once',
        secs: 1.6,
        sound: 'meow',
        says: [
          'It can’t go out. It’s occupied.',
          'We’ve recycled nineteen boxes from under her. She’s very quick.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.12 * k, 0], every: 0.8 }, () =>
          m.at({ at: [0, 0.06 * k, 0.04 * k], scale: 1.35 * k }, () => catSitting(m, o.c)),
        ),
    );
  },
});

/** A hippo, of papier-mâché, on pram wheels. She is made of last week. */
export const hippo = piece({
  id: 'in_recycling_hippo',
  name: 'Paper hippo on wheels',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.6, 1.6, 0.05) },
  build(o, m) {
    m.at({ at: [0, 0, 0], scale: o.s }, () => {
      m.part('crust', (t) => bx(t, 0, 0.2, 0.05, 0.62, 0.07, 1.2, 0.02), half);
      m.part(
        'poppy',
        (t) => {
          for (const x of [-1, 1])
            for (const z of [-0.36, 0.46]) pipe(t, [v(x * 0.33, 0.16, z), v(x * 0.41, 0.16, z)], 0.16, 14);
        },
        half,
      );
      m.part(
        'snow',
        (t) => {
          for (const x of [-1, 1])
            for (const z of [-0.36, 0.46]) pipe(t, [v(x * 0.4, 0.16, z), v(x * 0.425, 0.16, z)], 0.06, 9);
        },
        half,
      );
      m.toy(
        {
          name: 'paper hippo',
          kind: 'once',
          secs: 2.4,
          sound: 'squeak',
          says: [
            'She’s made of last week. She’s very well read.',
            'Don’t leave her in the rain. She turns back into the news.',
            'Hop on! She only goes round and round. It’s that sort of place.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.3, 0], by: 0.08, every: 0.8 }, () => {
            m.part(
              'paper',
              (t) => {
                egg(t, 0, 0.68, 0.18, 0.4, 0.38, 0.56, 14, 8);
                egg(t, 0, 0.92, -0.44, 0.27, 0.26, 0.28, 13, 7);
                egg(t, 0, 0.8, -0.72, 0.29, 0.2, 0.22, 13, 7);
                for (const x of [-1, 1]) {
                  for (const z of [-0.12, 0.46])
                    pipe(t, [v(x * 0.23, 0.5, z), v(x * 0.23, 0.26, z)], 0.13, 9);
                  egg(t, x * 0.2, 1.16, -0.36, 0.06, 0.08, 0.04, 8, 5);
                }
              },
              { gloss: 0.1 },
            );
            // Columns, with pictures, and one good headline.
            m.part(
              'ink',
              (t) => {
                for (const x of [-1, 1])
                  for (let i = 0; i < 3; i++)
                    for (let j = 0; j < 5; j++) {
                      const [y, z] = [0.86 - j * 0.075, -0.06 + i * 0.22];
                      const [e, f] = [(y - 0.68) / 0.38, (z - 0.18) / 0.56];
                      const q = 1 - e * e - f * f;
                      bx(
                        t,
                        x * 0.4 * Math.sqrt(Math.max(0, q)),
                        y,
                        z,
                        0.014,
                        j ? 0.018 : 0.045,
                        j % 2 ? 0.13 : 0.16,
                        0.002,
                      );
                    }
                for (const x of [-1, 1]) egg(t, x * 0.09, 0.9, -0.91, 0.03, 0.024, 0.02, 7, 4);
              },
              flat,
            );
            m.part(
              'poppy',
              (t) => {
                for (const x of [-1, 1]) egg(t, x * 0.2, 1.165, -0.385, 0.036, 0.05, 0.03, 7, 4);
                pipe(t, bend([-0.18, 0.76, -0.88], [0, 0.66, -0.95], [0.18, 0.76, -0.88], 6), 0.014, 4);
              },
              flat,
            );
            eyes(m, 1.06, -0.65, 0.12, 0.038);
            // A saddle.
            m.part('pool', (t) => egg(t, 0, 1.0, 0.22, 0.26, 0.09, 0.26, 12, 5), half);
          }),
      );
      m.part(
        'oat',
        (t) =>
          pipe(
            t,
            [v(0, 0.23, -0.54), v(0.08, 0.05, -0.76), v(0.3, 0.02, -0.98), v(0.5, 0.02, -0.92)],
            0.016,
            5,
          ),
        flat,
      );
    });
    m.solid(-0.42 * o.s, 0.42 * o.s, -0.85 * o.s, 0.72 * o.s, 1.1 * o.s);
  },
});

/** The floor: green for bottles, blue for paper, yellow for tins. Please walk in the right one. */
export const thirds = piece({
  id: 'in_recycling_floor',
  name: 'Floor in three',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 10.6, 6, 14, 0.1), d: size('Depth', 6, 3, 9, 0.1) },
  build(o, m) {
    for (const [i, c] of ['pistachio', 'sky', 'butter'].entries()) {
      const x = ((1 - i) * o.w) / 3;
      m.part(c, (t) => mat(t, x - o.w / 6 + 0.07, x + o.w / 6 - 0.07, -o.d / 2, o.d / 2, 0.008), flat);
    }
    // The arrows, chasing one another round in the middle.
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 3; i++) {
          const at = (a: number, r: number) => v(cos(a) * r, 0.014, sin(a) * r);
          const a0 = i * 2.094;
          for (let j = 0; j < 6; j++)
            facing(
              t,
              [
                at(a0 + j * 0.24, 0.62),
                at(a0 + (j + 1) * 0.24, 0.62),
                at(a0 + (j + 1) * 0.24, 0.9),
                at(a0 + j * 0.24, 0.9),
              ],
              [0, 1, 0],
            );
          facing(t, [at(a0 + 1.44, 0.48), at(a0 + 1.44, 1.04), at(a0 + 1.88, 0.76)], [0, 1, 0]);
        }
      },
      flat,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'recycling',
  name: 'Three giant bins',
  w: 11.2,
  d: 7.2,
  h: 3.9,
  floor: 'concrete',
  paper: 'plain',
  paint: {
    floor: 'ivory',
    floor2: 'linen',
    wall: 'ivory',
    wall2: 'verdigris',
    trim: 'snow',
    one: 'leaf',
    two: 'pool',
    three: 'sunflower',
    wood: 'crust',
    metal: 'gunmetal',
  },
  says: [
    'I used to be a lawnmower. Best decision I ever made.',
    'Put the lid in with it. No, the other with it.',
    'Rinse it first! Were you born in a skip? …Oh. Sorry, love.',
    'It all comes round again. That mug’s been a mug six times.',
    'Which bin does a trombone go in? Asking for a goose.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.9, h: 2.5, c: 'leaf' },
    { kind: 'window', wall: 'left', along: 0.9, w: 1.5, h: 1.5, up: 1.4, top: 'round', c: 'leaf' },
    { kind: 'window', wall: 'left', along: -1.5, w: 1.5, h: 1.5, up: 1.4, top: 'round', c: 'pool' },
    { kind: 'window', wall: 'front', along: 3.7, w: 1.7, h: 1.4, up: 1.1 },
    { kind: 'window', wall: 'front', along: -3.7, w: 1.7, h: 1.4, up: 1.1 },
  ],
  pieces: [
    { p: 'in_recycling_bins', wall: ['back', 0], o: { w: 11.1, h: 3.88 } },
    { p: 'in_recycling_floor', at: [0, 0, -0.3], o: { w: 11.1, d: 6.5 } },
    { p: 'in_recycling_robot', at: [-3.3, 0, 0.9], deg: -16, o: { s: 1.15 } },
    { p: 'in_recycling_chandelier', at: [0, 0, 0.2], o: { r: 0.85, drop: 0.4 } },
    { p: 'in_recycling_sofa', wall: ['right', 1.55], o: { w: 2.2 } },
    { p: 'in_recycling_reel', at: [-3.6, 0, -1.6], o: { r: 0.6 } },
    { p: 'in_recycling_xylophone', at: [3.5, 0, 0.7], deg: 12, o: { n: 8 } },
    { p: 'in_recycling_swing', at: [1.45, 0, -1.3], o: { drop: 3.3, r: 0.5 } },
    { p: 'in_recycling_box', at: [4.4, 0, -1.9], deg: 30, o: { s: 1.15 } },
    { p: 'in_pegs', wall: ['right', -1.1, 1.6], o: { n: 3, of: 'aprons', boots: false } },
    { p: 'in_pendant', at: [4.1, 0, -0.9], o: { skin: 'leaf', drop: 0.7, power: 1.4 } },
    { p: 'in_pendant', at: [-4.5, 0, -0.3], o: { skin: 'sunflower', drop: 0.7, power: 1.4 } },
    { p: 'in_recycling_hippo', at: [-0.9, 0, -1.9], deg: -40, o: { s: 1.05 } },
  ],
};
export default room;
