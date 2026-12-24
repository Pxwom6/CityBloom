import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import {
  TAU,
  arc,
  around,
  bx,
  chip,
  egg,
  facing2,
  flat,
  lit,
  matt,
  mouse,
  patch,
  ring,
  rod,
  satin,
  shiny,
} from './_out';

/** The team's room. They are one-nil up. It has not started yet. */

/** A football, black and white as they should be. */
function football(m: Parameters<Parameters<typeof piece>[0]['build']>[1], r: number): void {
  m.part('snow', (t) => ball(t, 0, r, 0, r, 1, 13, 8), shiny);
  m.part(
    'ink',
    (t) => {
      for (const [a, b] of [
        [0, 0.5],
        [1.5, 0.25],
        [3, 0.55],
        [4.6, 0.2],
        [0.8, -0.6],
        [2.4, -0.5],
        [4.0, -0.6],
        [5.4, 0.8],
        [5.6, -0.3],
      ] as const) {
        const n: V3 = [cos(a) * cos(b), sin(b), sin(a) * cos(b)];
        egg(t, n[0] * r * 0.9, r + n[1] * r * 0.9, n[2] * r * 0.9, r * 0.24, r * 0.24, r * 0.24, 7, 5);
      }
    },
    shiny,
  );
}

/** The lockers: a peg and a shirt each, whoever you are and however much of you is neck. */
export const lockers = piece({
  id: 'in_stadium_lockers',
  name: 'Lockers with the shirts out',
  shelf: 'storage',
  zero: 'back',
  solid: 'own',
  params: { w: size('How long', 5.6, 2, 8, 0.1), skin: skin('blue') },
  build(o, m) {
    const n = Math.max(2, Math.round(o.w / 0.93));
    const w = o.w / n;
    const k = o.w / 2;
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0.42, -0.02, o.w, 1.9, 0.05, 0.01);
        for (let i = 0; i <= n; i++) bx(t, -k + i * w, 0, -0.27, 0.06, 2.3, 0.54, 0.015);
        bx(t, 0, 2.28, -0.28, o.w + 0.1, 0.07, 0.6, 0.02);
      },
      satin,
    );
    m.part(
      'larch',
      (t) => {
        soft(t, -k, k, 0.38, 0.46, -0.62, -0.02, 0.025);
        bx(t, 0, 1.96, -0.26, o.w, 0.045, 0.5, 0.01);
      },
      satin,
    );
    m.part(
      'ivory',
      (t) => {
        for (let i = 0; i < n; i++) board(t, round(12, 0.1, -k + (i + 0.5) * w, 2.12), -0.545, 0.03);
      },
      satin,
    );
    // Whose is whose: spots, one more each time.
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < n; i++)
          for (let j = 0; j <= i; j++) {
            const a = (j / (i + 1)) * TAU + 1.57;
            const r = i ? 0.052 : 0;
            board(t, round(6, 0.017, -k + (i + 0.5) * w + cos(a) * r, 2.12 + sin(a) * r), -0.553, 0.01);
          }
      },
      flat,
    );
    const shirt = (x: number, s: number, neck: number, wide: number, i: number) => {
      const y = 1.78 - neck;
      const q: P2[] = [
        p(0.085, 0),
        p(0.2 * wide, -0.03),
        p(0.36 * wide, -0.2),
        p(0.27 * wide, -0.3),
        p(0.2 * wide, -0.23),
        p(0.2 * wide, -0.68),
      ];
      const line = [...q, ...[...q].reverse().map(([a, b]) => p(-a, b))].map(([a, b]) =>
        p(x + a * s, y + b * s),
      );
      m.part('poppy', (t) => board(t, line, -0.2, 0.07, 0.02), matt);
      m.part(
        'snow',
        (t) => {
          for (const a of [-0.11, 0.11]) chip(t, x + a * wide * s, y - 0.67 * s, -0.206, 0.075 * s, 0.6 * s);
        },
        flat,
      );
      m.part(
        'sunflower',
        (t) => {
          // (The crown over the heart.)
          board(
            t,
            [
              p(-0.05, 0),
              p(0.05, 0),
              p(0.06, 0.07),
              p(0.027, 0.04),
              p(0, 0.085),
              p(-0.027, 0.04),
              p(-0.06, 0.07),
            ].map(([a, b]) => p(x + a * s * 1.3, y - 0.3 * s + b * s * 1.3)),
            -0.216,
            0.012,
          );
        },
        flat,
      );
      if (neck > 0.1) {
        // The giraffe's.
        m.part(
          'poppy',
          (t) =>
            board(
              t,
              [p(x - 0.09, y - 0.03), p(x + 0.09, y - 0.03), p(x + 0.075, 1.86), p(x - 0.075, 1.86)],
              -0.19,
              0.06,
              0.015,
            ),
          matt,
        );
        m.part(
          'snow',
          (t) => {
            for (let j = 0; j < 4; j++) chip(t, x, y + 0.08 + j * 0.13, -0.196, 0.15, 0.05);
          },
          flat,
        );
      }
      m.part('ink', (t) => rod(t, v(x, 1.88, -0.03), v(x, 1.86, -0.16), 0.015, 4), satin);
      void i;
    };
    for (let i = 0; i < n; i++)
      shirt(
        -k + (i + 0.5) * w,
        i === 4 ? 0.36 : i === 2 ? 0.92 : 0.98,
        i === 2 ? 0.55 : 0.02,
        i === 1 ? 1.12 : 1,
        i,
      );
    m.solid(-k, k, -0.62, 0, 2);
    m.place([-k + 1.5 * w, 0, -0.36], 'rest', 'sit', 0);
    m.place([k - 1.5 * w, 0, -0.36], 'rest', 'sit', 0);
  },
});

/** Boots, in a row, in the right order, and one flipper. */
export const boots = piece({
  id: 'in_stadium_boots',
  name: 'Boots, and one flipper',
  shelf: 'storage',
  zero: 'middle',
  solid: 'own',
  params: { n: { kind: 'count', name: 'Pairs', min: 2, max: 7, def: 5 } },
  build(o, m) {
    const w = o.n * 0.44 + 0.2;
    m.part(
      'larch',
      (t) => {
        bx(t, 0, 0.1, 0.08, w, 0.06, 0.16, 0.015);
        bx(t, 0, 0.16, 0.17, w, 0.06, 0.05, 0.01);
        for (const s of [-1, 1]) bx(t, s * (w / 2 - 0.06), 0, 0.05, 0.06, 0.12, 0.34, 0.01);
      },
      satin,
    );
    const boot = (x: number, c: string) => {
      m.part(
        c,
        (t) => {
          egg(t, x, 0.1, -0.08, 0.062, 0.06, 0.15, 9, 5);
          lathe(t, [p(0.06, 0.09), p(0.06, 0.2), p(0.055, 0.21), p(0.045, 0.17)], 10, x, 0.02);
        },
        satin,
      );
      m.part(
        'snow',
        (t) => {
          for (const z of [-0.12, -0.06, 0])
            rod(t, v(x - 0.045, 0.145 + z * 0.12, z), v(x + 0.045, 0.145 + z * 0.12, z), 0.01, 4);
          for (const z of [-0.17, -0.05, 0.05])
            for (const s of [-1, 1]) drum(t, x + s * 0.03, z, 0.01, 0.05, 0.013, 5, 0.002);
        },
        matt,
      );
    };
    const cs = ['ink', 'blue', 'poppy', 'ink', 'sunflower', 'plum', 'leaf'];
    for (let i = 0; i < o.n; i++) {
      const x = -w / 2 + 0.32 + i * 0.44;
      boot(x - 0.085, cs[i]!);
      if (i !== o.n - 2) boot(x + 0.085, cs[i]!);
    }
    // The odd one.
    m.toy(
      {
        name: 'flipper',
        kind: 'once',
        secs: 1.5,
        sound: 'boing',
        says: [
          'Fwap. Left wing. Very quick in the wet.',
          'He says it’s his lucky one.',
          'The other one’s in the bath.',
        ],
      },
      () => {
        const x = -w / 2 + 0.32 + (o.n - 2) * 0.44 + 0.13;
        m.move({ k: 'swing', axis: [1, 0, 0], at: [x, 0.05, 0.06], by: 0.35, every: 0.5 }, () => {
          m.part(
            'neongreen',
            (t) => {
              const q: P2[] = [
                p(-0.06, 0.06),
                p(0.06, 0.06),
                p(0.15, -0.42),
                p(0.07, -0.38),
                p(0.0, -0.44),
                p(-0.07, -0.38),
                p(-0.15, -0.42),
              ];
              facing(
                t,
                q.map(([a, b]) => v(x + a, 0.075, b)),
                [0, 1, 0],
              );
              facing(
                t,
                q.map(([a, b]) => v(x + a, 0.045, b)),
                [0, -1, 0],
              );
              egg(t, x, 0.1, 0.02, 0.07, 0.06, 0.12, 9, 5);
              for (const a of [-0.09, 0, 0.09])
                rod(t, v(x + a * 0.5, 0.08, 0), v(x + a, 0.08, -0.38), 0.012, 4);
            },
            satin,
          );
        });
      },
    );
    m.solid(-w / 2, w / 2, -0.25, 0.2, 0.25);
  },
});

/** The mascot, on a break, with its head off. It is another, smaller mascot. */
export const mascot = piece({
  id: 'in_stadium_mascot',
  name: 'Mascot with its head off',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('Size', 1.5, 1, 1.9, 0.05) },
  build(o, m) {
    const s = o.s;
    m.part(
      'larch',
      (t) => {
        soft(t, -1.3, 0.85, 0.36, 0.44, -0.26, 0.26, 0.02);
        for (const x of [-1.15, 0.7]) bx(t, x, 0, 0, 0.08, 0.37, 0.42, 0.015);
      },
      satin,
    );
    m.at({ at: [0.1, 0.42, 0], scale: s }, () => {
      // A lion, from the neck down.
      m.part(
        'sunflower',
        (t) => {
          lathe(t, [p(0, 0), p(0.24, 0.0), p(0.3, 0.16), p(0.27, 0.36), p(0.2, 0.5), p(0.17, 0.55)], 16);
          for (const k of [-1, 1]) {
            pipe(
              t,
              [v(k * 0.15, 0.08, -0.1), v(k * 0.19, 0.06, -0.38), v(k * 0.19, -0.14, -0.42)],
              [0.1, 0.09, 0.08],
              9,
            );
            egg(t, k * 0.19, -0.21, -0.49, 0.1, 0.07, 0.15, 10, 6);
          }
          pipe(t, [v(0.2, 0.44, 0), v(0.34, 0.26, -0.08), v(0.24, 0.12, -0.28)], [0.075, 0.075, 0.08], 8);
          pipe(t, [v(-0.2, 0.44, 0), v(-0.36, 0.34, -0.1), v(-0.27, 0.46, -0.28)], [0.075, 0.075, 0.08], 8);
        },
        matt,
      );
      m.part(
        'poppy',
        (t) => lathe(t, [p(0.303, 0.14), p(0.306, 0.18), p(0.277, 0.36), p(0.208, 0.5)], 16),
        matt,
      );
      m.part(
        'snow',
        (t) => {
          for (const k of [-1, 1])
            facing(
              t,
              [
                v(k * 0.1 - 0.035, 0.18, -0.297),
                v(k * 0.1 + 0.035, 0.18, -0.297),
                v(k * 0.08 + 0.03, 0.44, -0.235),
                v(k * 0.08 - 0.03, 0.44, -0.235),
              ],
              [0, 0.2, -1],
            );
        },
        flat,
      );
      m.part(
        'ink',
        (t) => lathe(t, [p(0.185, 0.545), p(0.2, 0.565), p(0.18, 0.585), p(0.12, 0.56)], 16),
        matt,
      );
      // Out of the neck: a chicken, with a cup of tea in the lion's paw. (That is also a costume.)
      m.toy(
        {
          name: 'mascot',
          kind: 'switch',
          sound: 'pop',
          says: [
            'Pop! …It’s a duck. In a chicken. In a lion.',
            '“Ooh, it’s warm in here,” says somebody.',
            'We’ve never got to the bottom of him.',
            'Nobody knows who’s driving.',
          ],
        },
        () => {
          m.part(
            'snow',
            (t) => lathe(t, [p(0.13, 0.5), p(0.15, 0.6), p(0.13, 0.72), p(0.11, 0.735)], 13),
            matt,
          );
          m.at({ at: [0, 0.76, 0], scale: 0.8 }, () => {
            m.part(
              'sunflower',
              (t) => {
                ball(t, 0, 0.0, 0, 0.085, 1, 10, 6);
                ball(t, 0, 0.1, -0.02, 0.07, 1, 10, 6);
              },
              satin,
            );
            m.part('marigold', (t) => egg(t, 0, 0.09, -0.1, 0.04, 0.014, 0.045, 8, 4), satin);
            m.part(
              'ink',
              (t) => {
                for (const k of [-1, 1]) ball(t, k * 0.032, 0.12, -0.08, 0.012, 1, 6, 4);
              },
              shiny,
            );
          });
          m.move({ k: 'open', way: [-0.3, 0.12, 0] }, () =>
            m.move({ k: 'open', axis: [0, 0, 1], at: [0, 0.85, 0], by: 0.5 }, () => {
              m.part(
                'snow',
                (t) => {
                  ball(t, 0, 0.9, 0, 0.19, 0.95, 14, 9);
                  lathe(t, [p(0.135, 0.7), p(0.16, 0.78)], 14);
                },
                matt,
              );
              m.part(
                'tomato',
                (t) => {
                  for (const [z, y] of [
                    [-0.09, 1.08],
                    [0, 1.12],
                    [0.09, 1.07],
                  ] as const)
                    egg(t, 0, y, z, 0.03, 0.06, 0.05, 8, 5);
                  egg(t, 0, 0.79, -0.19, 0.03, 0.05, 0.02, 7, 4);
                },
                satin,
              );
              m.part('marigold', (t) => lathe2(t, 0.87), satin);
              m.part(
                'ink',
                (t) => {
                  for (const k of [-1, 1]) ball(t, k * 0.075, 0.95, -0.165, 0.027, 1.1, 8, 5);
                },
                shiny,
              );
            }),
          );
        },
      );
      m.part(
        'snow',
        (t) => {
          lathe(
            t,
            [p(0, 0.46), p(0.05, 0.46), p(0.062, 0.57), p(0.05, 0.565), p(0.04, 0.48)],
            12,
            -0.27,
            -0.33,
          );
          pipe(t, [v(-0.33, 0.55, -0.33), v(-0.37, 0.52, -0.33), v(-0.33, 0.485, -0.33)], 0.01, 4);
        },
        shiny,
      );
      m.part('cocoa', (t) => drum(t, -0.27, -0.33, 0.54, 0.555, 0.05, 10, 0.002), shiny);
    });
    // The lion's head, on the bench beside him, smiling at nothing.
    m.at({ at: [-0.86, 0.44, 0.02], deg: 14, scale: s }, () => {
      m.part(
        'rust',
        (t) => around(13, (c, q) => ball(t, c * 0.2, 0.22 + q * 0.2, 0.04, 0.085, 1, 8, 5)),
        matt,
      );
      m.part(
        'sunflower',
        (t) => {
          ball(t, 0, 0.22, 0, 0.2, 1, 15, 9);
          for (const k of [-1, 1]) ball(t, k * 0.15, 0.4, -0.02, 0.06, 1, 8, 5);
        },
        matt,
      );
      m.part(
        'cream',
        (t) => {
          for (const k of [-1, 1]) ball(t, k * 0.05, 0.15, -0.165, 0.065, 0.85, 9, 6);
        },
        matt,
      );
      m.part(
        'ink',
        (t) => {
          ball(t, 0, 0.2, -0.22, 0.034, 0.8, 8, 5);
          for (const k of [-1, 1]) ball(t, k * 0.075, 0.275, -0.17, 0.026, 1.3, 8, 5);
          pipe(t, [v(-0.09, 0.11, -0.19), v(0, 0.07, -0.2), v(0.09, 0.11, -0.19)], 0.009, 4);
        },
        shiny,
      );
    });
    m.solid(-1.3, 0.85, -0.3, 0.3, 0.6);
    m.solidRound(0.1, 0, 0.45, 1.6);
  },
});
/** A beak. */
function lathe2(t: Tris, y: number): void {
  pipe(t, [v(0, y, -0.16), v(0, y - 0.01, -0.27)], [0.045, 0.006], 7);
}

/** The plan. It is mostly arrows. The duck was not in the plan. */
export const tactics = piece({
  id: 'in_stadium_tactics',
  name: 'Tactics board',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2.7, 1.6, 4, 0.1) },
  build(o, m) {
    m.at({ scale: o.w / 2.7 }, () => {
      m.part('larch', (t) => soft(t, -1.4, 1.4, -0.9, 0.9, -0.06, 0, 0.02), satin);
      m.part('green', (t) => chip(t, 0, -0.82, -0.065, 2.64, 1.64), { gloss: 0.2, crease: 0 });
      m.part(
        'snow',
        (t) => {
          const line = (x0: number, y0: number, x1: number, y1: number) =>
            rod(t, v(x0, y0, -0.066), v(x1, y1, -0.066), 0.011, 3);
          line(-1.24, -0.74, 1.24, -0.74);
          line(-1.24, 0.74, 1.24, 0.74);
          for (const s of [-1, 1]) {
            line(s * 1.24, -0.74, s * 1.24, 0.74);
            line(s * 0.92, -0.36, s * 0.92, 0.36);
            line(s * 0.92, 0.36, s * 1.24, 0.36);
            line(s * 0.92, -0.36, s * 1.24, -0.36);
          }
          line(0, -0.74, 0, 0.74);
          arc(t, 0, 0, -0.07, 0.24, 0.26, 0, TAU, 0.01, 24);
        },
        flat,
      );
      // Us, them, and where everybody is to run to.
      m.part(
        'sunflower',
        (t) => {
          for (const [x, y] of [
            [1.0, 0.0],
            [0.62, 0.42],
            [0.58, -0.4],
            [0.3, 0.1],
            [0.14, -0.5],
          ] as const)
            arc(t, x, y, -0.085, 0.05, 0.085, 0, TAU, 0.02, 14);
        },
        flat,
      );
      m.part(
        'poppy',
        (t) => {
          for (const [x, y] of [
            [-1.0, 0.05],
            [-0.62, 0.48],
            [-0.6, -0.42],
            [-0.32, -0.08],
            [-0.16, 0.5],
          ] as const)
            for (const s of [-1, 1])
              rod(t, v(x - 0.06, y - 0.06 * s, -0.08), v(x + 0.06, y + 0.06 * s, -0.08), 0.018, 4);
        },
        flat,
      );
      const arrow = (t: Tris, way: P2[]) => {
        pipe(
          t,
          way.map(([x, y]) => v(x, y, -0.085)),
          0.016,
          4,
        );
        const [a, b] = [way.at(-2)!, way.at(-1)!];
        const l = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]));
        const [dx, dy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
        board(
          t,
          [
            p(b[0] + dx * 0.09, b[1] + dy * 0.09),
            p(b[0] - dy * 0.055, b[1] + dx * 0.055),
            p(b[0] + dy * 0.055, b[1] - dx * 0.055),
          ],
          -0.095,
          0.02,
        );
      };
      m.part(
        'snow',
        (t) => {
          arrow(t, [p(0.52, 0.46), p(0.2, 0.62), p(-0.3, 0.6), p(-0.42, 0.3), p(-0.2, 0.16), p(-0.36, 0.05)]);
          arrow(t, [
            p(0.48, -0.42),
            p(0.3, -0.22),
            p(0.42, -0.02),
            p(0.6, 0.06),
            p(0.54, 0.24),
            p(0.3, 0.26),
            p(0.1, 0.02),
            p(-0.1, -0.2),
          ]);
          arrow(t, [p(0.04, -0.52), p(-0.3, -0.6), p(-0.8, -0.62), p(-1.05, -0.4), p(-1.08, -0.18)]);
          arrow(t, [p(0.9, 0.04), p(0.8, 0.16), p(0.88, 0.28), p(1.02, 0.24), p(1.05, 0.14)]);
        },
        flat,
      );
      m.toy(
        {
          name: 'tactics',
          kind: 'once',
          secs: 3.4,
          sound: 'quack',
          says: [
            'Quack. “…And that’s where it all goes wrong.”',
            'Who drew that? Nobody drew that.',
            'Give it to the duck. The duck’s unmarked.',
            'Any questions? Not you.',
          ],
        },
        () => {
          m.move({ k: 'bob', way: [-1.15, 0.1, 0], every: 3.4 }, () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0.76, -0.62, 0], by: 0.18, every: 0.42 }, () => {
              m.part(
                'marigold',
                (t) => {
                  board(t, round(14, 0.13, 0.76, -0.52, 0.75), -0.115, 0.04, 0.01);
                  board(t, round(12, 0.08, 0.68, -0.38), -0.125, 0.045, 0.01);
                  board(t, [p(0.86, -0.5), p(0.96, -0.42), p(0.88, -0.58)], -0.11, 0.03);
                },
                satin,
              );
              m.part(
                'coral',
                (t) => board(t, [p(0.62, -0.37), p(0.52, -0.395), p(0.62, -0.42)], -0.13, 0.04),
                satin,
              );
              m.part(
                'ink',
                (t) => {
                  board(t, round(7, 0.014, 0.66, -0.36), -0.14, 0.02);
                  for (const x of [0.72, 0.8]) rod(t, v(x, -0.6, -0.1), v(x - 0.02, -0.68, -0.1), 0.012, 4);
                },
                satin,
              );
            }),
          );
        },
      );
      m.part(
        'chrome',
        (t) => {
          for (const x of [-0.7, 0.7]) rod(t, v(x, 0.92, -0.04), v(x, 1.02, -0.3), 0.02, 5);
        },
        shiny,
      );
      m.toy(
        {
          name: 'board lamp',
          sound: 'click',
          dusk: true,
          says: ['Click. It doesn’t help. It’s still a duck.'],
        },
        () => {
          m.part('bulb', (t) => bx(t, 0, 0.98, -0.32, 1.7, 0.06, 0.08, 0.02), lit);
          m.lamp([0, 0.75, -0.7], 'bulb', 1.8, 4.6);
        },
      );
    });
  },
});

/** The cup. It is the right size, and it has got cornflakes in it. */
export const cup = piece({
  id: 'in_stadium_cup',
  name: 'Cup, with cornflakes',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('Size', 1, 0.6, 1.3, 0.05) },
  build(o, m) {
    m.part('blue', (t) => bx(t, 0, 0, 0, 1.0, 0.56, 0.8, 0.03), satin);
    m.part(
      'snow',
      (t) => {
        bx(t, 0, 0.56, 0, 1.1, 0.06, 0.9, 0.02);
        chip(t, 0, 0.14, -0.405, 0.6, 0.28);
      },
      satin,
    );
    m.part(
      'poppy',
      (t) =>
        board(
          t,
          [
            p(-0.13, 0.2),
            p(0.13, 0.2),
            p(0.17, 0.38),
            p(0.07, 0.3),
            p(0, 0.4),
            p(-0.07, 0.3),
            p(-0.17, 0.38),
          ],
          -0.42,
          0.02,
        ),
      satin,
    );
    m.at({ at: [0, 0.62, 0], scale: o.s }, () => {
      m.part('ink', (t) => drum(t, 0, 0, 0, 0.13, 0.25, 20, 0.02, 0.21), shiny);
      m.part(
        'gold',
        (t) => {
          lathe(
            t,
            [
              p(0.17, 0.13),
              p(0.06, 0.24),
              p(0.055, 0.34),
              p(0.1, 0.38),
              p(0.055, 0.42),
              p(0.2, 0.55),
              p(0.31, 0.75),
              p(0.34, 0.98),
              p(0.36, 1.0),
              p(0.33, 1.0),
              p(0.3, 0.9),
            ],
            24,
          );
          for (const s of [-1, 1])
            pipe(
              t,
              [
                v(s * 0.32, 0.92, 0),
                v(s * 0.52, 0.95, 0),
                v(s * 0.56, 0.78, 0),
                v(s * 0.42, 0.62, 0),
                v(s * 0.24, 0.6, 0),
              ],
              0.032,
              7,
            );
        },
        shiny,
      );
      m.part(
        'poppy',
        (t) => {
          for (const s of [-1, 1])
            pipe(
              t,
              [
                v(s * 0.52, 0.8, -0.02),
                v(s * 0.56, 0.6, -0.06),
                v(s * 0.5, 0.42, -0.05),
                v(s * 0.58, 0.26, -0.08),
              ],
              [0.03, 0.045, 0.04, 0.035],
              5,
            );
        },
        matt,
      );
      m.part('milk', (t) => ring(t, 0, 0.93, 0, 0, 0.32, 20), { gloss: 1, crease: 0 });
      m.toy(
        {
          name: 'the cup',
          kind: 'once',
          secs: 2.6,
          sound: 'cheer',
          says: [
            'Hooray! Is there any more milk?',
            'It’s the only bowl big enough for all eleven.',
            'We won it in 1974. We’ve been washing it up since.',
            'Crunch.',
          ],
        },
        () => {
          for (const [k, w] of [
            [0, 0.9],
            [1, 0.6],
          ] as const)
            m.move({ k: 'bob', way: [0, 0.05 + k * 0.22, 0], every: 0.65 + k * 0.2 }, () =>
              m.part(
                k ? 'marigold' : 'honey',
                (t) => {
                  for (let i = k; i < 26; i += 2) {
                    const a = i * 2.4;
                    const r = 0.28 * Math.sqrt((i + 0.5) / 26) * (k ? w + 0.35 : 1.1);
                    egg(t, cos(a) * r, 0.945 + (i % 3) * 0.012, sin(a) * r, 0.05, 0.016, 0.04, 6, 3);
                  }
                },
                matt,
              ),
            );
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0.9, 0], by: 0.35, every: 1.3 }, () =>
            m.part(
              'chrome',
              (t) => {
                pipe(
                  t,
                  [v(0.05, 0.92, 0.02), v(0.3, 1.14, 0.1), v(0.46, 1.36, 0.16)],
                  [0.02, 0.018, 0.03],
                  6,
                );
              },
              shiny,
            ),
          );
        },
      );
    });
    m.solid(-0.55, 0.55, -0.45, 0.45, 1.6);
    m.place([0.15, 0, -1.0], 'watch', 'stand', 175);
  },
});

/** The bath, big enough for eleven and a referee. The bubbles are nobody's fault. */
export const bath = piece({
  id: 'in_stadium_bath',
  name: 'Team bath',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 2.5, 1.6, 3.4, 0.1), d: size('Depth', 1.6, 1.1, 2.4, 0.1) },
  build(o, m) {
    const [k, q] = [o.w / 2, o.d / 2];
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, -k, k, 0, 0.56, s > 0 ? q - 0.14 : -q, s > 0 ? q : -q + 0.14, 0.05);
          soft(t, s > 0 ? k - 0.14 : -k, s > 0 ? k : -k + 0.14, 0, 0.56, -q, q, 0.05);
        }
      },
      shiny,
    );
    m.part(
      'blue',
      (t) => {
        const n = Math.round(o.w / 0.25);
        for (let i = 0; i < n; i++)
          for (const y of [0.1, 0.28])
            if ((i + (y > 0.2 ? 1 : 0)) % 2)
              chip(t, -k + (i + 0.5) * (o.w / n), y, -q - 0.006, o.w / n, 0.18);
      },
      flat,
    );
    m.part('pool', (t) => patch(t, -k + 0.12, k - 0.12, -q + 0.12, q - 0.12, 0.42), { gloss: 1, crease: 0 });
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 22; i++) {
          const [x, z] = [((i * 41) % 100) / 100 - 0.5, ((i * 67) % 100) / 100 - 0.5];
          ball(t, x * (o.w - 0.6), 0.42, z * (o.d - 0.5), 0.1 + (i % 4) * 0.04, 0.8, 8, 4);
        }
      },
      { gloss: 0.8 },
    );
    m.toy(
      {
        name: 'team bath',
        sound: 'bubbles',
        says: [
          'Blub blub. The captain’s down there with the soap.',
          'We don’t change the water. We change the team.',
          'That’s where the other flipper is.',
          'Referee’s in the deep end.',
        ],
      },
      () => {
        for (let i = 0; i < 6; i++) {
          const [x, z] = [((i * 53) % 10) / 10 - 0.45, ((i * 37) % 10) / 10 - 0.45];
          m.move(
            {
              k: 'flicker',
              at: [x * o.w * 0.8, 0.5, z * o.d * 0.7],
              by: 0.1,
              rate: 0.5 + i * 0.09,
              rise: 0.9,
            },
            () =>
              m.part(
                'ice',
                (t) => ball(t, x * o.w * 0.8, 0.5, z * o.d * 0.7, 0.1 + (i % 3) * 0.03, 1, 9, 6),
                { clear: true, gloss: 1, casts: false },
              ),
          );
        }
        // The snorkel goes along, and nobody asks.
        m.move({ k: 'bob', way: [-o.w * 0.4, 0, 0.1], every: 4 }, () => {
          m.part(
            'poppy',
            (t) =>
              pipe(
                t,
                [
                  v(k - 0.55, 0.4, 0.1),
                  v(k - 0.55, 0.78, 0.1),
                  v(k - 0.6, 0.86, 0.1),
                  v(k - 0.66, 0.84, 0.1),
                ],
                0.032,
                7,
              ),
            satin,
          );
          m.part(
            'neongreen',
            (t) => {
              for (const a of [0, 1])
                facing2(t, [
                  v(k - 0.2 + a * 0.02, 0.4, 0.02),
                  v(k - 0.12 + a * 0.02, 0.66, -0.04),
                  v(k - 0.02 + a * 0.02, 0.6, 0.1),
                  v(k - 0.12 + a * 0.02, 0.4, 0.12),
                ]);
            },
            satin,
          );
        });
      },
    );
    m.at({ at: [-k * 0.4, 0.44, -q * 0.3], deg: 40, scale: 1.4 }, () => {
      m.part(
        'sunflower',
        (t) => {
          egg(t, 0, 0.06, 0, 0.09, 0.065, 0.12, 10, 6);
          ball(t, 0, 0.16, -0.06, 0.06, 1, 9, 6);
        },
        satin,
      );
      m.part('coral', (t) => egg(t, 0, 0.155, -0.13, 0.03, 0.012, 0.035, 7, 4), satin);
      m.part(
        'ink',
        (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.025, 0.18, -0.11, 0.009, 1, 5, 3);
        },
        shiny,
      );
    });
    m.solid(-k, k, -q, q, 0.6);
  },
});

/** The way out to the pitch. If you open it, they cheer. They would cheer anybody. */
export const tunnel = piece({
  id: 'in_stadium_tunnel',
  name: 'Doors to the pitch',
  shelf: 'walls',
  zero: 'wall',
  solid: 'none',
  params: { w: size('Width', 1.7, 1.2, 2.6, 0.1), h: size('Height', 2.3, 1.9, 3, 0.1) },
  build(o, m) {
    const [k, h] = [o.w / 2, o.h];
    m.part(
      'sunflower',
      (t) => {
        for (const s of [-1, 1]) bx(t, s * (k + 0.08), 0, -0.06, 0.16, h + 0.1, 0.14, 0.02);
        bx(t, 0, h, -0.06, o.w + 0.34, 0.16, 0.16, 0.02);
        board(
          t,
          [
            p(-0.3, h + 0.16),
            p(0.3, h + 0.16),
            p(0.42, h + 0.55),
            p(0.17, h + 0.36),
            p(0, h + 0.62),
            p(-0.17, h + 0.36),
            p(-0.42, h + 0.55),
          ],
          -0.12,
          0.1,
          0.02,
        );
      },
      shiny,
    );
    m.toy(
      {
        name: 'pitch doors',
        sound: 'cheer',
        says: [
          'HOORAAAY! Oh. It’s you. HOORAAAY anyway!',
          'Forty thousand people, and one of them’s your nan.',
          'Not yet! They’re still doing the brass band.',
        ],
      },
      () => {
        m.part('neonyellow', (t) => chip(t, 0, 0.02, -0.012, o.w, h), { glow: 1, casts: false });
        m.part(
          'neongreen',
          (t) => {
            facing(
              t,
              [
                v(-k, 0.02, -0.018),
                v(k, 0.02, -0.018),
                v(k * 0.6, h * 0.42, -0.018),
                v(-k * 0.6, h * 0.42, -0.018),
              ],
              [0, 0, -1],
            );
          },
          { glow: 0.8, casts: false },
        );
        m.part(
          'snow',
          (t) => {
            for (const s of [-1, 1])
              rod(t, v(s * 0.26, h * 0.42, -0.024), v(s * 0.26, h * 0.62, -0.024), 0.012, 4);
            rod(t, v(-0.26, h * 0.62, -0.024), v(0.26, h * 0.62, -0.024), 0.012, 4);
          },
          lit,
        );
        m.lamp([0, h * 0.55, -0.7], 'neonyellow', 2.2, 5);
        for (const s of [-1, 1])
          m.move({ k: 'open', axis: [0, 1, 0], at: [s * k, 0, -0.05], by: s * 1.85 }, () => {
            m.part('blue', (t) => bx(t, s * (k / 2), 0.02, -0.06, k - 0.015, h - 0.02, 0.06, 0.012), satin);
            m.part(
              'snow',
              (t) => {
                board(t, round(16, k * 0.3, s * (k / 2), h * 0.68), -0.105, 0.02);
                for (const y of [0.3, 0.62]) chip(t, s * (k / 2), y, -0.095, k * 0.7, 0.05);
              },
              satin,
            );
            m.part(
              'gold',
              (t) => rod(t, v(s * 0.1, h * 0.36, -0.14), v(s * 0.1, h * 0.5, -0.14), 0.025, 6),
              shiny,
            );
          });
      },
    );
  },
});

/** The points of the stadium's own gold crown, along the top of the wall. */
export const crown = piece({
  id: 'in_stadium_crown',
  name: 'Points of the crown',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('How long', 5, 1, 12, 0.1), h: size('How high', 0.5, 0.2, 1, 0.05) },
  build(o, m) {
    const n = Math.max(1, Math.round(o.w / 0.85));
    const w = o.w / n;
    m.part(
      'gold',
      (t) => {
        const line: P2[] = [p(-o.w / 2, -o.h)];
        for (let i = 0; i < n; i++)
          line.push(p(-o.w / 2 + i * w + 0.01, -o.h * 0.55), p(-o.w / 2 + (i + 0.5) * w, -0.06));
        line.push(p(o.w / 2, -o.h * 0.55), p(o.w / 2, -o.h));
        for (let i = 0; i < n; i++) {
          const x = -o.w / 2 + i * w;
          board(
            t,
            [p(x, -o.h), p(x + w, -o.h), p(x + w, -o.h * 0.6), p(x + w / 2, -0.08), p(x, -o.h * 0.6)],
            -0.05,
            0.05,
            0.01,
          );
        }
      },
      shiny,
    );
    m.part(
      'poppy',
      (t) => {
        for (let i = 0; i < n; i++) ball(t, -o.w / 2 + (i + 0.5) * w, -o.h * 0.68, -0.06, 0.06, 1, 8, 5);
      },
      shiny,
    );
  },
});

/** Lines, on a floor that is grass. They practise in here when it rains. */
export const lines = piece({
  id: 'in_stadium_lines',
  name: 'Pitch markings',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 10, 3, 16, 0.1), d: size('Depth', 6, 2, 12, 0.1) },
  build(o, m) {
    const [k, q] = [o.w / 2, o.d / 2];
    m.part(
      'meadow+',
      (t) => {
        const n = 8;
        for (let i = 0; i < n; i += 2) patch(t, -k + (i * o.w) / n, -k + ((i + 1) * o.w) / n, -q, q, 0.004);
      },
      { crease: 0, casts: false, gloss: 0 },
    );
    m.part(
      'snow',
      (t) => {
        const w = 0.035;
        for (const s of [-1, 1]) {
          patch(t, -k, k, s * q - w, s * q + w, 0.01);
          patch(t, s * k - w, s * k + w, -q, q, 0.01);
        }
        patch(t, -w, w, -q, q, 0.01);
        ring(t, 0, 0.01, 0, 0.95, 1.02, 40);
        ring(t, 0, 0.012, 0, 0, 0.09, 12);
      },
      { crease: 0, casts: false, gloss: 0 },
    );
  },
});

/** A net of balls, and the one that got out. */
export const balls = piece({
  id: 'in_stadium_balls',
  name: 'Net of footballs',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.at({ at: [0, 0, 0] }, () => {
      for (const [x, y, z] of [
        [-0.19, 0, 0.1],
        [0.2, 0, 0.12],
        [0, 0, -0.2],
        [0.02, 0.3, 0.02],
      ] as const)
        m.at({ at: [x, y, z] }, () => football(m, 0.2));
      m.part(
        'birch',
        (t) =>
          around(9, (c, s) =>
            pipe(
              t,
              [
                v(c * 0.2, 0.0, s * 0.2),
                v(c * 0.45, 0.2, s * 0.45),
                v(c * 0.3, 0.6, s * 0.3),
                v(c * 0.03, 0.86, s * 0.03),
              ],
              0.012,
              3,
            ),
          ),
        matt,
      );
      m.part('poppy', (t) => ball(t, 0, 0.88, 0, 0.05, 1, 7, 4), matt);
    });
    m.toy(
      {
        name: 'football',
        kind: 'once',
        secs: 2.2,
        sound: 'thump',
        says: ['Boing! And it’s in! …the bath.', 'Not indoors! Oh, go on then.', 'The mouse is offside.'],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.9, 0], every: 0.72 }, () =>
          m.at({ at: [0.85, 0, -0.35] }, () =>
            m.move({ k: 'spin', axis: [1, 0, 0], at: [0, 0.2, 0], rate: 0.8 }, () => football(m, 0.2)),
          ),
        );
        m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.36 }, () =>
          m.at({ at: [1.25, 0, -0.55], deg: 60, scale: 1.3 }, () => mouse(m, 'mist')),
        );
      },
    );
    m.solidRound(0, 0, 0.45, 0.9);
  },
});

/** One of the floodlights, resting. */
export const flood = piece({
  id: 'in_stadium_flood',
  name: 'Small floodlight',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 2, 1, 3, 0.1) },
  build(o, m) {
    const h = o.h;
    m.part(
      'steel',
      (t) => {
        for (const [x, z] of [
          [-0.2, -0.16],
          [0.2, -0.16],
          [0, 0.2],
        ] as const)
          rod(t, v(x, 0, z), v(x * 0.4, h, z * 0.4), 0.026, 5);
        for (let i = 1; i < 5; i++) {
          const [a, b] = [1 - i * 0.13, 1 - (i + 1) * 0.13];
          rod(t, v(-0.2 * a, (h * i) / 5, -0.16 * a), v(0.2 * b, (h * (i + 1)) / 5, -0.16 * b), 0.014, 4);
          rod(t, v(0.2 * a, (h * i) / 5, -0.16 * a), v(0, (h * (i + 1)) / 5, 0.2 * b), 0.014, 4);
        }
      },
      satin,
    );
    m.at({ at: [0, h, 0], lean: -16 }, () => {
      m.part('blue', (t) => soft(t, -0.46, 0.46, 0, 0.56, -0.06, 0.06, 0.03), satin);
      m.toy(
        {
          name: 'floodlight',
          sound: 'clunk',
          dusk: true,
          says: [
            'Clunk. …Hummm. Every moth for miles.',
            'It’s for evening kick-offs, and finding contact lenses.',
          ],
        },
        () => {
          m.part(
            'bulb',
            (t) => {
              for (const x of [-0.3, 0, 0.3])
                for (const y of [0.15, 0.41]) board(t, round(12, 0.11, x, y), -0.1, 0.05, 0.015);
            },
            lit,
          );
          m.lamp([0, 0.1, -0.7], 'bulb', 2.2, 5.6);
        },
      );
    });
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'stadium',
  name: 'Team room',
  w: 12,
  d: 7.8,
  h: 3.7,
  floor: 'carpet',
  paper: 'half',
  paint: {
    floor: 'meadow',
    floor2: 'meadow',
    wall: 'ivory',
    wall2: 'blue',
    trim: 'snow',
    one: 'blue',
    two: 'poppy',
    three: 'sunflower',
    metal: 'gold',
    wood: 'larch',
  },
  dim: 0.26,
  says: [
    'It’s a game of two halves. And cake.',
    'Same again, but the ball goes in the other one.',
    'I’m in goal. I’m also the goal.',
    'Whose is the very long shirt? Oh. Hello up there.',
    'Remember: it’s only the final.',
    'The gaffer’s drawn a duck again.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 2, h: 2.5, c: 'blue' },
    { kind: 'window', wall: 'front', along: 3.8, w: 2, h: 0.8, up: 1.7 },
    { kind: 'window', wall: 'front', along: -3.8, w: 2, h: 0.8, up: 1.7 },
  ],
  pieces: [
    { p: 'in_stadium_lines', at: [0, 0, -0.35], o: { w: 11, d: 6.4 } },
    { p: 'in_stadium_lockers', wall: ['back', 1.9], o: { w: 5.6 } },
    { p: 'in_stadium_tunnel', wall: ['back', -3.2, 0], o: { w: 1.9 } },
    { p: 'in_stadium_tactics', wall: ['left', 0.6, 1.85], o: { w: 3 } },
    { p: 'in_stadium_crown', wall: ['back', 0, 3.66], o: { w: 11.9 } },
    { p: 'in_stadium_crown', wall: ['left', 0, 3.66], o: { w: 7.7 } },
    { p: 'in_stadium_boots', at: [-1.9, 0, 2.75], o: { n: 5 } },
    { p: 'in_stadium_mascot', at: [0.5, 0, 1.15], deg: 8 },
    { p: 'in_stadium_cup', at: [3.4, 0, 0.4], deg: -14 },
    { p: 'in_stadium_bath', at: [-4.2, 0, 0.35], deg: 0, o: { w: 2.4, d: 1.9 } },
    { p: 'in_stadium_balls', at: [-3.9, 0, -2.2] },
    { p: 'in_stadium_flood', at: [-5.35, 0, 2.95], deg: 40, o: { h: 1.9 } },
    { p: 'in_stadium_flood', at: [5.3, 0, -3.1], deg: 215, o: { h: 1.5 } },
    { p: 'in_doormat', at: [0, 0, -3.4], o: { w: 1.8, skin: 'blue' } },
  ],
};
export default room;
