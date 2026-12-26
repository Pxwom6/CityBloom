import { piece, size, skin, yes } from '../../../../inside/furniture';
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
  soft,
  star,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { TAU, around, bx, egg, facing2, flat, folk, matt, mouse, rod, satin, shiny, tillOn } from './_tall';

/** The shopping-bag shop. You are in the bag, with everything else. */

/** The top edge of the bag, pinked, and the folds down its sides. */
export const fold = piece({
  id: 'in_c222_4_fold',
  name: 'Paper bag, from the inside',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('How wide', 9.8, 2, 14, 0.1), h: size('How high', 3.9, 2, 6, 0.1), skin: skin('rose') },
  build(o, m) {
    const [k, n] = [o.w / 2, Math.round(o.w / 0.3)];
    // (Zero is at the top of the wall.)
    m.part(
      `${o.skin}-`,
      (t) => {
        facing(
          t,
          [v(-k, -0.34, -0.012), v(k, -0.34, -0.012), v(k, -0.4, -0.012), v(-k, -0.4, -0.012)],
          [0, 0, -1],
        );
        for (const x of [-k * 0.62, k * 0.18, k * 0.7])
          facing(
            t,
            [
              v(x - 0.02, -0.4, -0.013),
              v(x + 0.02, -0.4, -0.013),
              v(x + 0.05, -o.h + 0.05, -0.013),
              v(x - 0.05, -o.h + 0.05, -0.013),
            ],
            [0, 0, -1],
          );
        for (const [x, s] of [
          [-k * 0.62, 1],
          [k * 0.7, -1],
        ] as const)
          facing(
            t,
            [
              v(x, -o.h * 0.55, -0.014),
              v(x + s * 1.1, -o.h + 0.05, -0.014),
              v(x + s * 1.02, -o.h + 0.05, -0.014),
            ],
            [0, 0, -1],
          );
      },
      flat,
    );
    m.part(
      `${o.skin}+`,
      (t) => {
        for (let i = 0; i < n; i++) {
          const x = -k + (i * o.w) / n;
          const d = o.w / n;
          facing2(t, [v(x, -0.12, -0.02), v(x + d, -0.12, -0.02), v(x + d / 2, 0.06, -0.05)]);
        }
        facing(
          t,
          [v(-k, -0.34, -0.02), v(k, -0.34, -0.02), v(k, -0.12, -0.02), v(-k, -0.12, -0.02)],
          [0, 0, -1],
        );
      },
      matt,
    );
  },
});

/** Tissue paper, which is the sky in here. It rustles. */
export const tissue = piece({
  id: 'in_c222_4_tissue',
  name: 'Tissue-paper clouds',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('How wide', 3, 1, 6, 0.1), skin: skin('snow'), two: skin('blush') },
  build(o, m) {
    m.toy(
      {
        name: 'tissue paper',
        kind: 'once',
        secs: 1.4,
        sound: 'scratch',
        says: [
          'Rustle rustle rustle.',
          'It’s mostly tissue paper. It’s always mostly tissue paper.',
          'Something moved. It was more tissue paper.',
        ],
      },
      () => {
        const n = Math.max(3, Math.round(o.w / 0.55));
        for (const q of [0, 1])
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, 0], by: 0.09, every: 0.35, phase: q * 0.4 }, () =>
            m.part(
              q ? o.two : o.skin,
              (t) => {
                for (let i = 0; i < n; i++) {
                  if (i % 2 !== q) continue;
                  const x = -o.w / 2 + ((i + 0.5) * o.w) / n;
                  // A sheet pinched at the wall and thrown out in points.
                  const from: V3 = [x, -0.15, -0.02];
                  const rim = Array.from({ length: 9 }, (_, j): V3 => {
                    const a = (j / 8) * Math.PI * 1.16 - 0.25;
                    const r = (0.52 + (j % 2) * 0.24 + ((i * 7 + j * 3) % 5) * 0.04) * 0.95;
                    return [
                      x + cos(a) * r,
                      0.05 + sin(a) * r * 0.62 - (j % 2 ? 0.12 : 0),
                      -0.42 - ((i * 3 + j * 5) % 4) * 0.09 - (j % 2) * 0.12,
                    ];
                  });
                  for (let j = 0; j + 1 < rim.length; j++) facing2(t, [from, rim[j]!, rim[j + 1]!]);
                }
              },
              { gloss: 0.1, crease: 0 },
            ),
          );
      },
    );
  },
});

/** One of the bag's two handles, and what the mice do with it. */
export const handle = piece({
  id: 'in_c222_4_handle',
  name: 'Bag handle for a swing',
  shelf: 'fun',
  zero: 'wall',
  params: {
    w: size('How wide', 2.4, 1.4, 4, 0.1),
    drop: size('How far down', 1.5, 0.8, 2.6, 0.1),
    skin: skin('navy'),
  },
  build(o, m) {
    const k = o.w / 2;
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) drum2(t, s * k, 0, -0.05, 0.16);
      },
      shiny,
    );
    m.toy(
      {
        name: 'handle',
        sound: 'squeak',
        says: [
          'Wheeee!',
          'If anybody picks us up, hold on.',
          'There’s another handle outside. The view’s better. You can’t stop, though.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, -0.1], by: 0.42, every: 1.7 }, () => {
          const way = bend([-k, 0, -0.1], [0, -o.drop * 2, -0.3], [k, 0, -0.1], 16);
          m.part(o.skin, (t) => pipe(t, way, 0.075, 7), matt);
          m.part(
            `${o.skin}+`,
            (t) => {
              for (let i = 0; i < 16; i++) {
                const [a, b] = [way[i]!, way[i + 1]!];
                rod(t, v(a[0], a[1] + 0.03, a[2] - 0.062), v(b[0], b[1] - 0.03, b[2] - 0.062), 0.026, 4);
              }
            },
            matt,
          );
          for (const [x, c, s] of [
            [-0.24, 'mist', 1.9],
            [0.2, 'biscuit', 1.55],
          ] as const)
            m.at({ at: [x, -o.drop + 0.02, -0.22], scale: s }, () => mouse(m, c));
        }),
    );
  },
});
/** A brass eyelet flat on the wall. */
function drum2(t: Tris, x: number, y: number, z: number, r: number): void {
  const ring = Array.from({ length: 13 }, (_, i) =>
    v(x + cos((i / 12) * TAU) * r, y + sin((i / 12) * TAU) * r, z),
  );
  pipe(t, ring, 0.05, 6);
}

/** The receipt. It goes round the room. It is for one pair of socks. */
export const receipt = piece({
  id: 'in_c222_4_receipt',
  name: 'Very long receipt',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('How long', 8.6, 1, 12, 0.1),
    h: size('How wide', 0.42, 0.2, 0.8, 0.02),
    torn: yes('Torn off at the end', false),
  },
  build(o, m) {
    const [k, n] = [o.w / 2, Math.round(o.w / 0.22)];
    const z = (x: number): number => -0.06 - 0.035 * (1 + sin(x * 3.1));
    m.toy(
      {
        name: 'receipt',
        sound: 'type',
        says: [
          'One pair of socks. Thank you. Two for one on… socks.',
          'It’s got a sequel.',
          'Keep it safe, in case the socks don’t fit.',
          'You saved nothing today!',
        ],
      },
      () => {
        m.part(
          'paper',
          (t) => {
            for (let i = 0; i < n; i++) {
              const [a, b] = [-k + (i * o.w) / n, -k + ((i + 1) * o.w) / n];
              facing2(t, [v(a, 0, z(a)), v(b, 0, z(b)), v(b, o.h, z(b)), v(a, o.h, z(a))]);
            }
            if (o.torn)
              for (let i = 0; i < 4; i++) {
                const [a, b] = [(i * o.h) / 4, ((i + 1) * o.h) / 4];
                facing2(t, [v(k, a, z(k)), v(k, b, z(k)), v(k + 0.09, (a + b) / 2, z(k))]);
              }
          },
          { gloss: 0, crease: 60 },
        );
        // Its lines go by while it is being printed.
        const mark = (t: Tris, x: number, w: number, y: number) =>
          facing(
            t,
            [v(x, y, -0.137), v(x + w, y, -0.137), v(x + w, y + 0.03, -0.137), v(x, y + 0.03, -0.137)],
            [0, 0, -1],
          );
        m.move({ k: 'bob', way: [0.24, 0, 0], every: 0.5 }, () =>
          m.part(
            'slate',
            (t) => {
              for (let i = 0; i < Math.floor(o.w / 0.5) - 1; i++)
                for (let j = 0; j < 3; j++)
                  mark(t, -k + 0.14 + i * 0.5, 0.14 + ((i * 3 + j * 5) % 4) * 0.06, 0.07 + j * 0.115);
            },
            { ...flat, gloss: 0 },
          ),
        );
        m.part(
          'tomato',
          (t) => {
            for (let i = 1; i < o.w / 2; i++) board(t, heart(0.15, -k + i * 2, o.h * 0.52), -0.145, 0.01);
          },
          flat,
        );
      },
    );
    m.part(
      'sunflower',
      (t) => {
        for (let i = 0; i <= Math.round(o.w / 1.6); i++)
          bx(
            t,
            -k + 0.1 + (i * (o.w - 0.2)) / Math.round(o.w / 1.6),
            o.h - 0.1,
            -0.13,
            0.06,
            0.2,
            0.1,
            0.015,
          );
      },
      satin,
    );
  },
});

/** The bottom of the bag: a loaf, two leeks and a carrot, as they were put in. */
export const greens = piece({
  id: 'in_c222_4_groceries',
  name: 'The big shop',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('How tall', 3, 1.6, 4, 0.1) },
  build(o, m) {
    // A French loaf, taller than the shop's own ladder.
    m.at({ at: [0.55, 0, 0.1], tip: -11, lean: 7 }, () => {
      m.part(
        'crust',
        (t) =>
          lathe(
            t,
            [
              p(0, 0),
              p(0.2, 0.03),
              p(0.33, 0.3),
              p(0.35, o.h * 0.5),
              p(0.3, o.h * 0.87),
              p(0.16, o.h * 0.97),
              p(0, o.h),
            ],
            13,
          ),
        matt,
      );
      m.part(
        'bread+',
        (t) => {
          for (let i = 0; i < 6; i++) {
            const y = 0.5 + (i * (o.h - 1)) / 5.4;
            pipe(
              t,
              [v(-0.17, y, -0.28), v(0, y + 0.14, -0.335), v(0.17, y + 0.25, -0.28)],
              [0.02, 0.05, 0.02],
              6,
            );
          }
        },
        matt,
      );
      m.part(
        'snow',
        (t) =>
          lathe(
            t,
            [p(0.345, o.h * 0.17), p(0.375, o.h * 0.2), p(0.375, o.h * 0.42), p(0.36, o.h * 0.45)],
            13,
          ),
        matt,
      );
      m.part('tomato', (t) => lathe(t, [p(0.38, o.h * 0.29), p(0.38, o.h * 0.33)], 13), satin);
    });
    // The leeks.
    for (const [x, z, a, s] of [
      [-0.24, 0.16, 5, 1],
      [-0.62, 0.05, 15, 0.85],
    ] as const)
      m.at({ at: [x, 0, z], tip: a, lean: 6, scale: s }, () => {
        const h = o.h * 0.6;
        m.part('snow', (t) => lathe(t, [p(0, 0), p(0.14, 0.02), p(0.17, 0.14), p(0.15, h * 0.5)], 11), satin);
        m.part('lettuce', (t) => lathe(t, [p(0.15, h * 0.5), p(0.165, h * 0.8), p(0.19, h)], 11), satin);
        for (const c of [0, 1])
          m.part(
            c ? 'leaf' : 'meadow-',
            (t) => {
              for (let i = c; i < 6; i += 2) {
                const a0 = (i / 6) * TAU;
                const w = 0.13;
                const q = bend(
                  [cos(a0) * 0.08, h * 0.85, sin(a0) * 0.08],
                  [cos(a0) * 0.2, h * 1.5, sin(a0) * 0.2],
                  [cos(a0) * 0.62, h * (1.45 + 0.08 * (i % 3)), sin(a0) * 0.45],
                  4,
                );
                for (let j = 0; j + 1 < q.length; j++) {
                  const [k0, k1] = [w * (1 - j / 5), w * (1 - (j + 1) / 4.4)];
                  const [sx, sz] = [-sin(a0), cos(a0)];
                  facing2(t, [
                    v(q[j]![0] - sx * k0, q[j]![1], q[j]![2] - sz * k0),
                    v(q[j]![0] + sx * k0, q[j]![1], q[j]![2] + sz * k0),
                    v(q[j + 1]![0] + sx * k1, q[j + 1]![1], q[j + 1]![2] + sz * k1),
                    v(q[j + 1]![0] - sx * k1, q[j + 1]![1], q[j + 1]![2] - sz * k1),
                  ]);
                }
              }
            },
            satin,
          );
      });
    // The carrot, which is a slide if you are a mouse.
    m.toy(
      {
        name: 'carrot',
        kind: 'once',
        secs: 1.6,
        sound: 'pop',
        says: ['Crunch. Somebody’s had a bit.', 'Best before Thursday. Best on a Wednesday.'],
      },
      () => {
        m.at({ at: [-0.1, 0.2, -0.5], tip: 78, deg: -8 }, () => {
          m.part(
            'marigold',
            (t) =>
              lathe(
                t,
                [p(0, -0.72), p(0.06, -0.64), p(0.15, -0.1), p(0.21, 0.42), p(0.16, 0.54), p(0, 0.55)],
                12,
              ),
            satin,
          );
          m.part(
            'coral',
            (t) => {
              for (const [y, r] of [
                [-0.3, 0.115],
                [0.02, 0.165],
                [0.28, 0.195],
              ] as const)
                lathe(t, [p(r, y), p(r + 0.012, y + 0.02), p(r + 0.004, y + 0.04)], 12);
            },
            matt,
          );
          m.part(
            'leaf',
            (t) => {
              for (const [x, z] of [
                [-0.12, -0.05],
                [0, 0.08],
                [0.13, -0.02],
              ] as const)
                pipe(t, [v(0, 0.52, 0), v(x, 0.78, z), v(x * 1.9, 0.98, z)], [0.03, 0.05, 0.02], 5);
            },
            matt,
          );
        });
        m.move({ k: 'bob', way: [0, 0.32, 0], every: 0.8 }, () =>
          m.at({ at: [-0.32, 0.4, -0.5], scale: 1.4 }, () => mouse(m, 'mist')),
        );
      },
    );
    m.solid(-1.1, 1.1, -0.75, 0.5, 2);
  },
});

/** Nobody remembers buying it. */
export const canoe = piece({
  id: 'in_c222_4_canoe',
  name: 'Canoe nobody remembers buying',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How long', 3.5, 2, 4.4, 0.1), skin: skin('tomato') },
  build(o, m) {
    const [N, k] = [14, o.w / 2];
    const at = (i: number, s: number, j: number): V3 => {
      const u = (i / N) * 2 - 1;
      const w = 0.5 * Math.sqrt(Math.max(0, 1 - u * u));
      const y = 0.52 + 0.42 * u * u * u * u;
      return [u * k * (j ? 1 : 0.9), [0.06 + 0.12 * u * u * u * u, 0.24, y][j]!, s * w * [0.32, 0.86, 1][j]!];
    };
    const side = (c: string, j: number, off = 0) =>
      m.part(
        c,
        (t) => {
          for (let i = 0; i < N; i++)
            for (const s of [-1, 1])
              facing2(
                t,
                [at(i, s, j), at(i + 1, s, j), at(i + 1, s, j + 1), at(i, s, j + 1)].map(
                  (q) => [q[0], q[1], q[2] + off * s] as V3,
                ),
              );
          if (!j)
            for (let i = 0; i < N; i++)
              facing2(t, [at(i, -1, 0), at(i, 1, 0), at(i + 1, 1, 0), at(i + 1, -1, 0)]);
        },
        { gloss: 0.7, crease: 50 },
      );
    m.toy(
      {
        name: 'canoe',
        sound: 'splash',
        says: [
          'We’ve asked. Nobody’s bought it. It’s on the receipt.',
          '“Row!” says the frog. He came with it.',
          'It was next to the milk.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.1, 0], by: 0.07, every: 1.3 }, () => {
          side(o.skin, 0);
          side('snow', 1);
          m.part(
            'larch',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  Array.from({ length: N + 1 }, (_, i) => at(i, s, 2)),
                  0.035,
                  6,
                );
              for (const x of [-0.75, 0.62]) soft(t, x - 0.12, x + 0.12, 0.4, 0.45, -0.42, 0.42, 0.015);
            },
            satin,
          );
          // A band of shapes along its side, and what it cost.
          m.part(
            'navy',
            (t) => {
              for (let i = 2; i < N - 2; i++) {
                const [a, b] = [at(i, -1, 2), at(i, -1, 1)];
                const [cx, cy, cz] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - 0.02];
                facing(
                  t,
                  [
                    v(cx - 0.09, cy, cz),
                    v(cx, cy + 0.09, cz - 0.02),
                    v(cx + 0.09, cy, cz),
                    v(cx, cy - 0.09, cz + 0.01),
                  ],
                  [0, 0, -1],
                );
              }
            },
            flat,
          );
          m.at({ at: [0.55, 0.36, 0], deg: 90, scale: 1.15 }, () =>
            folk(m, {
              c: 'meadow',
              belly: 'lettuce+',
              ear: 'none',
              nose: 'leaf',
              arms: 'front',
              sit: true,
              head: () => {
                m.part(
                  'meadow',
                  (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.11, 0.18, -0.06, 0.085, 1, 9, 6);
                  },
                  satin,
                );
                m.part(
                  'snow',
                  (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.11, 0.2, -0.12, 0.055, 1, 8, 5);
                  },
                  shiny,
                );
                m.part(
                  'ink',
                  (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.11, 0.2, -0.165, 0.026, 1.1, 7, 4);
                    pipe(t, [v(-0.12, -0.05, -0.17), v(0, -0.1, -0.205), v(0.12, -0.05, -0.17)], 0.009, 4);
                  },
                  shiny,
                );
              },
              body: () =>
                m.part(
                  'marigold',
                  (t) => lathe(t, [p(0.225, 0.14), p(0.24, 0.2), p(0.225, 0.36), p(0.15, 0.46)], 12),
                  satin,
                ),
            }),
          );
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0.2, 0.72, 0], by: 0.5, every: 1.3 }, () => {
            m.part('birch', (t) => rod(t, v(0.12, 1.25, 0.35), v(0.2, 0.25, -0.72), 0.026, 6), satin);
            m.part('lagoon', (t) => egg(t, 0.21, 0.16, -0.8, 0.03, 0.17, 0.12, 8, 6), satin);
          });
        });
      },
    );
    // The price, on a tag as long as your arm.
    m.move({ k: 'swing', axis: [0, 0, 1], at: [-k + 0.18, 0.92, -0.05], by: 0.16, every: 2.2 }, () => {
      m.part('birch', (t) => rod(t, v(-k + 0.18, 0.92, -0.05), v(-k + 0.12, 0.72, -0.2), 0.01, 4));
      m.part('sunflower', (t) => board(t, star(9, 0.3, 0.23, -k + 0.1, 0.45), -0.24, 0.03, 0.008), satin);
      m.part(
        'tomato',
        (t) => {
          for (const s of [-1, 1])
            board(
              t,
              Array.from({ length: 8 }, (_, i) =>
                p(
                  -k + 0.1 + s * 0.08 + cos((i / 8) * TAU) * 0.045,
                  0.45 + s * 0.07 + sin((i / 8) * TAU) * 0.045,
                ),
              ),
              -0.25,
              0.012,
            );
          rod(t, v(-k + 0.2, 0.34, -0.25), v(-k, 0.56, -0.25), 0.016, 4);
        },
        flat,
      );
    });
    m.solid(-k, k, -0.48, 0.48, 1);
  },
});

/** A bag for the bag for the bag. */
export const bags = piece({
  id: 'in_c222_4_bags',
  name: 'Bag of bags',
  shelf: 'shop',
  zero: 'middle',
  solid: 'own',
  params: { s: size('Size', 1.15, 0.6, 1.6, 0.05) },
  build(o, m) {
    const one = (w: number, h: number, c: string, d: string) => {
      m.part(
        c,
        (t) => {
          const q = (s: number, z: number, y: number): V3 => [
            s * (w / 2) * (y ? 1.05 : 1),
            y,
            z * (w / 3.2) * (y ? 1.05 : 1),
          ];
          facing2(t, [q(-1, -1, 0), q(1, -1, 0), q(1, -1, h), q(-1, -1, h)]);
          facing2(t, [q(-1, 1, 0), q(1, 1, 0), q(1, 1, h), q(-1, 1, h)]);
          for (const s of [-1, 1]) {
            facing2(t, [q(s, -1, 0), q(s, 1, 0), v(s * w * 0.46, h, 0), q(s, -1, h)]);
            facing2(t, [q(s, 1, 0), q(s, 1, h), v(s * w * 0.46, h, 0)]);
          }
        },
        { gloss: 0.2, crease: 0 },
      );
      m.part(
        d,
        (t) => {
          for (const z of [-1, 1])
            pipe(
              t,
              bend(
                [-w * 0.24, h * 0.86, z * (w / 3.2 + 0.02)],
                [0, h * 1.75, z * (w / 3.4)],
                [w * 0.24, h * 0.86, z * (w / 3.2 + 0.02)],
                7,
              ),
              0.02 + w * 0.012,
              5,
            );
          board(t, heart(w * 0.34, 0, h * 0.5), -w / 3.2 - 0.03, 0.02);
        },
        satin,
      );
    };
    m.toy(
      {
        name: 'bags',
        sound: 'pop',
        says: [
          'Do you need a bag for that bag?',
          'It’s bags all the way down.',
          'The last one’s for keeping bags in.',
        ],
      },
      () => {
        const s = o.s;
        const cs = [
          ['navy', 'tomato'],
          ['lagoon', 'snow'],
          ['sunflower', 'tomato'],
          ['snow', 'navy'],
          ['tomato', 'snow'],
        ] as const;
        const next = (i: number): void => {
          const w = s * (0.92 - i * 0.17);
          one(w, w * 1.05, cs[i]![0], cs[i]![1]);
          if (i < 4)
            m.at({ at: [0, 0.03, 0] }, () =>
              m.move({ k: 'open', way: [0, s * (0.66 - i * 0.1), 0] }, () => next(i + 1)),
            );
        };
        next(0);
      },
    );
    m.solid(-0.48 * o.s, 0.48 * o.s, -0.32 * o.s, 0.32 * o.s, 1.2);
  },
});

/** The counter is a shoe box. The shoes are on order. */
export const counter = piece({
  id: 'in_c222_4_counter',
  name: 'Shoe-box counter',
  shelf: 'shop',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How long', 2.3, 1.4, 3.4, 0.1), skin: skin('lagoon') },
  build(o, m) {
    const k = o.w / 2;
    m.part(o.skin, (t) => bx(t, 0, 0, 0, o.w, 0.76, 0.66, 0.02), matt);
    m.part(
      'snow',
      (t) => {
        bx(t, 0, 0.72, 0, o.w + 0.1, 0.2, 0.76, 0.02);
        // The label on the end, and the shoe on the front.
        board(
          t,
          [
            p(-0.42, 0.52),
            p(-0.42, 0.24),
            p(0.4, 0.24),
            p(0.44, 0.32),
            p(0.1, 0.4),
            p(-0.06, 0.55),
            p(-0.2, 0.5),
          ],
          -0.35,
          0.02,
        );
      },
      satin,
    );
    m.part(
      'tomato',
      (t) => {
        board(
          t,
          [p(-0.44, 0.24), p(-0.44, 0.18), p(-0.24, 0.18), p(-0.2, 0.21), p(0.42, 0.19), p(0.42, 0.24)],
          -0.36,
          0.02,
        );
        board(t, heart(0.13, -0.3, 0.38), -0.365, 0.012);
      },
      satin,
    );
    m.at({ at: [-k + 0.4, 0.92, 0] }, () =>
      tillOn(
        m,
        'tomato',
        ['Ker-ching. The receipt will be with you on Friday.', 'Would you like a bag? You’re in one.'],
        1.2,
      ),
    );
    // Parcels, tied up.
    for (const [x, y, w, h, c, r] of [
      [k - 0.45, 0.92, 0.5, 0.24, 'flamingo', 'snow'],
      [k - 0.42, 1.16, 0.36, 0.2, 'navy', 'sunflower'],
    ] as const) {
      m.part(c, (t) => bx(t, x, y, 0.02, w, h, w * 0.8, 0.012), matt);
      m.part(
        r,
        (t) => {
          bx(t, x, y - 0.002, 0.02, 0.06, h + 0.012, w * 0.8 + 0.014, 0.004);
          bx(t, x, y - 0.002, 0.02, w + 0.014, h + 0.012, 0.06, 0.004);
          for (const s of [-1, 1]) egg(t, x + s * 0.07, y + h + 0.04, 0.02, 0.075, 0.04, 0.035, 7, 4);
        },
        satin,
      );
    }
    m.solid(-k - 0.05, k + 0.05, -0.38, 0.38, 0.95);
    m.place([0.1, 0, 0.72], 'serve', 'serve', 0);
    m.place([-0.1, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** A tin of something, to sit on. */
export const tin = piece({
  id: 'in_c222_4_tin',
  name: 'Tin to sit on',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('leaf'), of: skin('sunflower') },
  build(o, m) {
    m.part(
      'chrome',
      (t) => {
        drum(t, 0, 0, 0, 0.46, 0.27, 18, 0.02);
        lathe(t, [p(0.2, 0.46), p(0.22, 0.475), p(0.24, 0.46)], 16);
      },
      shiny,
    );
    m.part(o.skin, (t) => lathe(t, [p(0.276, 0.06), p(0.276, 0.4)], 18), satin);
    m.part(
      'snow',
      (t) => around(6, (c, s) => egg(t, c * 0.272, 0.23, s * 0.272, 0.085, 0.085, 0.085, 8, 5)),
      matt,
    );
    m.part(o.of, (t) => around(6, (c, s) => ball(t, c * 0.32, 0.23, s * 0.32, 0.05, 1, 7, 4)), satin);
    m.place([0, 0, 0], 'rest', 'sit');
  },
});

/** Hearts on strings, which light up. */
export const hearts = piece({
  id: 'in_c222_4_hearts',
  name: 'Heart lamp',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: {
    drop: size('How far down', 0.8, 0.3, 2.6, 0.1),
    s: size('Size', 0.44, 0.2, 0.9, 0.02),
    skin: skin('tomato'),
  },
  build(o, m) {
    const y = -o.drop - o.s * 0.5;
    m.part('birch', (t) => rod(t, v(0, 0, 0), v(0, y + o.s * 0.3, 0), 0.012, 4), { casts: false });
    m.toy(
      { name: 'heart lamp', sound: 'pop', dusk: true, says: ['Pop. It’s love.', 'It was on offer.'] },
      () => {
        m.part(o.skin, (t) => board(t, heart(o.s, 0, y), -0.09, 0.18, 0.05), {
          glow: 0.75,
          casts: false,
          gloss: 1,
        });
        m.lamp([0, y - 0.1, -0.1], 'coral+', 1.5, 4.6);
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C222-4',
  name: 'Shopping-bag store',
  w: 10.4,
  d: 7,
  h: 4,
  floor: 'carpet',
  paper: 'plain',
  paint: {
    floor: 'blush',
    floor2: 'blush',
    wall: 'rose',
    wall2: 'rose',
    trim: 'rose',
    one: 'navy',
    two: 'tomato',
    three: 'sunflower',
    metal: 'gold',
  },
  dim: 0.22,
  says: [
    'I only came in for socks.',
    'Heavy things at the bottom. Hello.',
    'Was that thunder? No. Somebody’s put a melon in.',
    'If it tips, hold on to the leek.',
    'Aisle nine? It’s all aisle nine. It’s a bag.',
    'Do you think we’re being carried? I think we’re being carried.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.9, h: 2.5, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 3.2, w: 2, h: 1.9, up: 0.6 },
    { kind: 'window', wall: 'front', along: -3.2, w: 2, h: 1.9, up: 0.6 },
    { kind: 'window', wall: 'right', along: -0.4, w: 1.6, h: 1.5, up: 1.5 },
  ],
  pieces: [
    { p: 'in_c222_4_fold', wall: ['back', 0, 3.96], o: { w: 10.3 } },
    { p: 'in_c222_4_fold', wall: ['left', 0, 3.96], o: { w: 6.9 } },
    { p: 'in_c222_4_fold', wall: ['right', 0, 3.96], o: { w: 6.9, h: 0.8 } },
    { p: 'in_c222_4_tissue', wall: ['back', 2.7, 3.6], o: { w: 2.6 } },
    { p: 'in_c222_4_tissue', wall: ['back', -3.4, 3.6], o: { w: 2.2, skin: 'ice', two: 'snow' } },
    { p: 'in_c222_4_tissue', wall: ['left', -0.2, 3.6], o: { w: 3.4, skin: 'snow', two: 'ice' } },
    { p: 'in_c222_4_handle', wall: ['back', -0.3, 3.35] },
    { p: 'in_c222_4_receipt', wall: ['back', 0, 1.2], o: { w: 10 } },
    { p: 'in_c222_4_receipt', wall: ['left', 0.4, 1.2], o: { w: 5.9 } },
    { p: 'in_c222_4_groceries', at: [3.7, 0, 2.55] },
    { p: 'in_c222_4_canoe', at: [1.7, 0, -0.55], deg: -13 },
    { p: 'in_c222_4_counter', at: [-3.2, 0, 1.0], deg: 14 },
    { p: 'in_c222_4_bags', at: [-0.45, 0, 2.6], deg: 6 },
    { p: 'in_c222_4_tin', at: [-3.5, 0, -1.9] },
    { p: 'in_c222_4_tin', at: [-4.35, 0, -1.3], o: { skin: 'tomato', of: 'leaf' } },
    { p: 'in_c222_4_hearts', at: [-3.0, 0, -0.1], o: { drop: 0.9 } },
    { p: 'in_c222_4_hearts', at: [0.7, 0, 0.2], o: { drop: 1.1, s: 0.36 } },
    { p: 'in_c222_4_hearts', at: [3.9, 0, -1.4], o: { drop: 0.7 } },
    { p: 'in_trolley', at: [3.9, 0, -2.2], deg: 62, o: { skin: 'navy' } },
    { p: 'in_doormat', at: [0, 0, -3.0], o: { w: 1.6, skin: 'navy' } },
  ],
};
export default room;
