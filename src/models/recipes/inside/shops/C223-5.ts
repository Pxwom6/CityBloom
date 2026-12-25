import { piece, size, skin } from '../../../../inside/furniture';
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
  round,
  sin,
  soft,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import {
  TAU,
  appears,
  around,
  bx,
  chip,
  egg,
  flat,
  folk,
  lit,
  matt,
  mouse,
  rod,
  satin,
  shiny,
} from './_tall';

/** The pyramid's tomb, which is let as offices. The curse is mostly toner. */

/** The outline of somebody important, asleep, standing up: from the feet round to the feet again. */
const tomb = (s: number, y0 = 0): P2[] => {
  const half: P2[] = [
    [0.36, 0],
    [0.4, 0.12],
    [0.36, 0.5],
    [0.44, 1.0],
    [0.58, 1.42],
    [0.52, 1.62],
    [0.4, 1.7],
    [0.42, 1.98],
    [0.3, 2.22],
    [0.1, 2.32],
  ];
  return [
    ...half.map(([x, y]) => p(x * s, y0 + y * s)),
    ...[...half].reverse().map(([x, y]) => p(-x * s, y0 + y * s)),
  ];
};

/** Behold! The stationery. */
export const sarcophagus = piece({
  id: 'in_c223_5_sarcophagus',
  name: 'Sarcophagus of stationery',
  shelf: 'storage',
  zero: 'back',
  solid: 'own',
  params: { s: size('Size', 1.18, 0.8, 1.5, 0.02) },
  build(o, m) {
    const s = o.s;
    const y0 = 0.24;
    m.part(
      'sand',
      (t) => {
        bx(t, 0, 0, -0.55, 2.3, 0.12, 1.3, 0.02);
        bx(t, 0, 0.12, -0.48, 1.8, 0.12, 1.0, 0.02);
      },
      matt,
    );
    m.part('gold', (t) => board(t, tomb(s, y0), -0.62, 0.6, 0.04), shiny);
    m.part('navy', (t) => board(t, tomb(s * 0.9, y0 + 0.1), -0.63, 0.03), matt);
    m.toy(
      {
        name: 'sarcophagus',
        sound: 'creak',
        says: [
          'Behold! …The good pens.',
          'He who opens this must sign for it.',
          'Take one stapler, and be cursed. Mildly.',
          'Four thousand years, and still no blue biros.',
        ],
      },
      () => {
        // What is in it.
        m.part('bulb', (t) => board(t, tomb(s * 0.84, y0 + 0.17), -0.64, 0.012), {
          glow: 0.75,
          casts: false,
        });
        m.lamp([0, 1.6, -1.1], 'bulb', 1.7, 3.8);
        for (let i = 0; i < 4; i++) {
          const y = y0 + 0.34 + i * 0.47;
          m.part('walnut', (t) => bx(t, 0, y, -0.74, 0.76, 0.035, 0.24, 0.008), satin);
          const [a, b] = [
            ['papers', 'books'],
            ['pencils', 'papers'],
            ['books', 'pencils'],
            ['phones', 'pencils'],
          ][i]! as [string, string];
          for (const [x, g] of [
            [-0.2, a],
            [0.18, b],
          ] as const)
            m.at({ at: [x, y + 0.035, -0.75], scale: 1.05 }, () => good(m, g, i));
        }
        // The lid: his face, his stripes, and his hands crossed over a ruler and a pencil.
        m.move({ k: 'open', axis: [0, 1, 0], at: [0.58 * s, 0, -0.64], by: 1.95 }, () => {
          const z = -0.98;
          m.part('gold', (t) => board(t, tomb(s, y0), z, 0.12, 0.05), shiny);
          m.part(
            'teal',
            (t) => {
              board(t, tomb(s * 0.86, y0 + 0.16), z - 0.03, 0.05, 0.02);
            },
            satin,
          );
          // Stripes of his headdress.
          m.part(
            'gold',
            (t) => {
              const [cy] = [y0 + 1.86 * s];
              board(
                t,
                [
                  p(-0.4, cy - 0.32),
                  p(0.4, cy - 0.32),
                  p(0.36, cy + 0.16),
                  p(0.2, cy + 0.36),
                  p(-0.2, cy + 0.36),
                  p(-0.36, cy + 0.16),
                ],
                z - 0.09,
                0.07,
                0.02,
              );
              for (let i = 0; i < 6; i++)
                bx(t, 0, y0 + 0.3 + i * 0.17, z - 0.035, (0.58 - (i < 3 ? 0.05 : 0)) * s, 0.05, 0.03, 0.01);
            },
            shiny,
          );
          m.part(
            'navy',
            (t) => {
              const cy = y0 + 1.86 * s;
              for (let i = 0; i < 4; i++)
                for (const k of [-1, 1]) chip(t, k * 0.31, cy - 0.28 + i * 0.12, z - 0.093, 0.13, 0.055);
              for (const x of [-0.12, 0, 0.12]) chip(t, x, cy + 0.17, z - 0.093, 0.05, 0.15);
            },
            flat,
          );
          m.part(
            'biscuit',
            (t) => {
              const cy = y0 + 1.82 * s;
              board(t, round(18, 0.215, 0, cy, 1.08), z - 0.15, 0.08, 0.03);
              for (const k of [-1, 1]) {
                pipe(
                  t,
                  [
                    v(k * 0.4, y0 + 1.36 * s, z - 0.04),
                    v(k * 0.18, y0 + 1.2 * s, z - 0.09),
                    v(-k * 0.13, y0 + 1.31 * s, z - 0.1),
                  ],
                  [0.07, 0.065, 0.06],
                  7,
                );
                ball(t, -k * 0.15, y0 + 1.33 * s, z - 0.11, 0.08, 0.9, 8, 5);
              }
            },
            satin,
          );
          m.part(
            'ink',
            (t) => {
              const cy = y0 + 1.87 * s;
              for (const k of [-1, 1]) {
                board(
                  t,
                  [
                    p(k * 0.03, cy),
                    p(k * 0.085, cy + 0.045),
                    p(k * 0.15, cy + 0.01),
                    p(k * 0.21, cy + 0.02),
                    p(k * 0.15, cy - 0.02),
                    p(k * 0.08, cy - 0.03),
                  ],
                  z - 0.165,
                  0.016,
                );
                board(
                  t,
                  [
                    p(k * 0.03, cy + 0.08),
                    p(k * 0.15, cy + 0.09),
                    p(k * 0.15, cy + 0.07),
                    p(k * 0.03, cy + 0.055),
                  ],
                  z - 0.165,
                  0.016,
                );
              }
              pipe(
                t,
                [v(-0.06, cy - 0.15, z - 0.155), v(0, cy - 0.17, z - 0.158), v(0.06, cy - 0.15, z - 0.155)],
                0.01,
                4,
              );
              // The beard of office.
              bx(t, 0, cy - 0.42, z - 0.15, 0.07, 0.2, 0.05, 0.015);
            },
            satin,
          );
          // A pencil and a ruler, for the next world.
          m.part(
            'sunflower',
            (t) => rod(t, v(-0.14, y0 + 1.16 * s, z - 0.17), v(-0.27, y0 + 1.62 * s, z - 0.17), 0.028, 6),
            satin,
          );
          m.part(
            'coral',
            (t) => rod(t, v(-0.135, y0 + 1.14 * s, z - 0.17), v(-0.125, y0 + 1.11 * s, z - 0.17), 0.028, 6),
            satin,
          );
          m.at({ at: [0.2, y0 + 1.42 * s, z - 0.17], tip: -16 }, () => {
            m.part('snow', (t) => bx(t, 0, -0.32, 0, 0.075, 0.6, 0.016, 0.004), satin);
            m.part(
              'ink',
              (t) => {
                for (let i = 0; i < 8; i++)
                  chip(t, 0.018, -0.28 + i * 0.07, -0.01, i % 2 ? 0.024 : 0.038, 0.01);
              },
              flat,
            );
          });
        });
      },
    );
    m.solid(-0.75, 0.75, -1.05, 0, 2.4);
    m.solid(-1.15, 1.15, -1.2, 0, 0.14);
    m.place([0.35, 0, -1.65], 'work', 'stand', 180);
  },
});

/** Somebody flat, looking left, waiting. All [x, y] from between their feet. */
function flatman(t: { skin: Tris; cloth: Tris; dark: Tris }, x: number, s: number, i: number): void {
  const b = (to: Tris, q: P2[], z: number) =>
    board(
      to,
      q.map(([a, c]) => [x + a * s, c * s] as P2),
      z,
      0.02,
    );
  b(t.skin, round(12, 0.085, 0, 0.9), -0.05);
  b(t.skin, [p(0.06, 0.93), p(0.125, 0.885), p(0.06, 0.86)], -0.05);
  b(
    t.skin,
    [
      p(-0.035, 0.84),
      p(0.035, 0.84),
      p(0.05, 0.76),
      p(0.17, 0.72),
      p(0.06, 0.45),
      p(-0.06, 0.45),
      p(-0.17, 0.72),
      p(-0.05, 0.76),
    ],
    -0.045,
  );
  // One arm out in front, the other behind, both at right angles, as was the fashion.
  for (const q of [
    [
      [0.13, 0.74],
      [0.3, 0.6],
      [0.27, 0.56],
      [0.11, 0.66],
    ],
    [
      [0.27, 0.56],
      [0.31, 0.6],
      [0.32, 0.8],
      [0.275, 0.8],
    ],
    [
      [-0.13, 0.74],
      [-0.25, 0.55],
      [-0.21, 0.52],
      [-0.09, 0.66],
    ],
  ] as P2[][])
    b(t.skin, q, -0.055);
  for (const k of [0, 1])
    b(
      t.skin,
      [
        p(-0.06 + k * 0.13, 0.26),
        p(0.0 + k * 0.13, 0.26),
        p(0.0 + k * 0.13, 0.03),
        p(0.09 + k * 0.13, 0),
        p(-0.05 + k * 0.13, 0),
      ],
      -0.045,
    );
  b(t.cloth, [p(-0.075, 0.47), p(0.075, 0.47), p(0.17, 0.2), p(-0.12, 0.22)], -0.06);
  b(
    t.dark,
    [p(-0.1, 0.95), p(-0.06, 1.0), p(0.05, 1.0), p(0.08, 0.95), p(0.0, 0.93), p(-0.02, 0.8), p(-0.12, 0.79)],
    -0.06,
  );
  b(t.dark, [p(0.03, 0.915), p(0.07, 0.905), p(0.03, 0.895)], -0.07);
  if (i % 2) b(t.cloth, [p(0.25, 0.8), p(0.35, 0.8), p(0.34, 0.92), p(0.26, 0.92)], -0.06);
}

/** What it says on the wall. It says there is a queue for the copier, and there has been since the First Dynasty. */
export const mural = piece({
  id: 'in_c223_5_mural',
  name: 'Queue for the copier, in hieroglyphs',
  shelf: 'walls',
  zero: 'wall',
  params: {
    n: { kind: 'count', name: 'How many are waiting', min: 2, max: 7, def: 5 },
    s: size('Size', 1.15, 0.6, 1.8, 0.05),
  },
  build(o, m) {
    const s = o.s;
    const w = (o.n * 0.52 + 1.25) * s;
    const x0 = -w / 2;
    m.part('vanilla', (t) => chip(t, 0, -0.14 * s, -0.012, w, 1.5 * s), {
      crease: 0,
      gloss: 0,
      casts: false,
    });
    m.part(
      'teal',
      (t) => {
        for (const y of [-0.14, 1.3]) chip(t, 0, y * s, -0.02, w, 0.07 * s);
        for (let i = 0; i < Math.floor(w / 0.24); i++)
          facing(
            t,
            [
              v(x0 + i * 0.24 + 0.03, 1.21 * s, -0.022),
              v(x0 + i * 0.24 + 0.21, 1.21 * s, -0.022),
              v(x0 + i * 0.24 + 0.12, 1.29 * s, -0.022),
            ],
            [0, 0, -1],
          );
      },
      flat,
    );
    m.toy(
      {
        name: 'hieroglyphs',
        kind: 'once',
        secs: 2.6,
        sound: 'scratch',
        says: [
          '“And lo, the third man had two hundred pages. Double-sided.”',
          'That bit says “load tray two”.',
          'It took them twenty years to build. The queue, I mean.',
        ],
      },
      () => {
        const t0: { skin: Tris; cloth: Tris; dark: Tris } = { skin: [], cloth: [], dark: [] };
        for (let i = 0; i < o.n; i++)
          flatman(t0, x0 + (0.32 + i * 0.52) * s, s * (i === o.n - 2 ? 0.88 : 1), i);
        m.move({ k: 'bob', way: [0.12 * s, 0.05, 0], every: 0.65 }, () => {
          m.part('rust', (t) => void t.push(...t0.skin), flat);
          m.part('snow', (t) => void t.push(...t0.cloth), flat);
          m.part('ink', (t) => void t.push(...t0.dark), flat);
        });
        // The machine, with the sun going down behind it, or coming up.
        const cx = x0 + (o.n * 0.52 + 0.66) * s;
        m.part(
          'gold',
          (t) => {
            board(t, round(18, 0.36 * s, cx, 0.82 * s), -0.03, 0.02);
            for (let i = 0; i < 7; i++) {
              const a = 0.3 + (i / 6) * 2.54;
              rod(
                t,
                v(cx + cos(a) * 0.4 * s, (0.82 + sin(a) * 0.36) * s, -0.03),
                v(cx + cos(a) * 0.52 * s, (0.82 + sin(a) * 0.46) * s, -0.03),
                0.016 * s,
                4,
              );
            }
          },
          satin,
        );
        m.part(
          'lagoon',
          (t) => {
            board(
              t,
              [
                p(cx - 0.34 * s, 0),
                p(cx + 0.34 * s, 0),
                p(cx + 0.34 * s, 0.62 * s),
                p(cx - 0.34 * s, 0.62 * s),
              ],
              -0.06,
              0.03,
            );
            board(
              t,
              [
                p(cx - 0.38 * s, 0.62 * s),
                p(cx + 0.38 * s, 0.62 * s),
                p(cx + 0.36 * s, 0.74 * s),
                p(cx - 0.36 * s, 0.74 * s),
              ],
              -0.06,
              0.03,
            );
          },
          flat,
        );
        m.part(
          'navy',
          (t) => {
            for (const y of [0.1, 0.27, 0.44]) chip(t, cx, y * s, -0.065, 0.5 * s, 0.03 * s);
          },
          flat,
        );
        appears(m, [cx, 0.8 * s, -0.08], () =>
          m.part(
            'snow',
            (t) =>
              board(
                t,
                [
                  p(cx - 0.16 * s, 0.76 * s),
                  p(cx + 0.16 * s, 0.76 * s),
                  p(cx + 0.16 * s, 1.18 * s),
                  p(cx - 0.16 * s, 1.18 * s),
                ],
                -0.09,
                0.02,
              ),
            flat,
          ),
        );
      },
    );
  },
});

/** The copier, and the fellow it has got hold of. */
export const copier = piece({
  id: 'in_c223_5_copier',
  name: 'Mummy caught in the copier',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part(
      'snow',
      (t) => {
        bx(t, 0, 0, 0, 0.98, 0.66, 0.68, 0.04);
        bx(t, 0, 0.7, 0, 1.04, 0.14, 0.72, 0.04);
        bx(t, 0.62, 0.5, 0, 0.34, 0.03, 0.44, 0.01);
      },
      satin,
    );
    m.part(
      'teal',
      (t) => {
        for (const y of [0.1, 0.34]) bx(t, 0, y, -0.34, 0.82, 0.19, 0.03, 0.01);
        bx(t, -0.38, 0.84, -0.22, 0.24, 0.03, 0.2, 0.01);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        for (const y of [0.22, 0.46]) bx(t, 0, y, -0.37, 0.26, 0.025, 0.03, 0.008);
        board(t, round(12, 0.07, 0.36, 0.74), -0.37, 0.02);
      },
      shiny,
    );
    m.toy(
      {
        name: 'mummy',
        kind: 'once',
        secs: 3.4,
        sound: 'whirr',
        says: [
          '“It’s jammed.” “It’s not jammed. It’s me.”',
          'Forty copies of an elbow.',
          '“Could somebody press stop?” He’s been very good about it.',
          'He was twice as big this morning.',
        ],
      },
      () => {
        // The light goes over and back.
        m.part('ink', (t) => bx(t, 0.02, 0.665, -0.02, 0.9, 0.04, 0.7, 0.01), matt);
        m.move({ k: 'ride', way: [0.8, 0, 0], every: 1.1, phase: 0 }, () =>
          m.part('neongreen', (t) => bx(t, -0.38, 0.66, -0.35, 0.09, 0.05, 0.035, 0.008), lit),
        );
        // Him.
        m.at({ at: [-1.12, 0, 0.1], deg: -78, scale: 1.4 }, () =>
          m.move(
            { k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.9 },
            () =>
              folk(m, {
                c: 'linen',
                ear: 'none',
                nose: 'linen-',
                arms: 'wave',
                body: () =>
                  m.part(
                    'birch-',
                    (t) => {
                      for (let i = 0; i < 5; i++) {
                        const y = 0.1 + i * 0.09;
                        const r = [0.2, 0.216, 0.21, 0.19, 0.16][i]!;
                        pipe(
                          t,
                          Array.from({ length: 15 }, (_, j) =>
                            v(
                              cos((j / 14) * TAU) * r,
                              y + sin((j / 14) * TAU + i) * 0.025,
                              sin((j / 14) * TAU) * r,
                            ),
                          ),
                          0.008,
                          3,
                        );
                      }
                    },
                    matt,
                  ),
                head: () => {
                  m.part(
                    'birch-',
                    (t) => {
                      for (let i = 0; i < 4; i++) {
                        const y = -0.11 + i * 0.075 + (i > 1 ? 0.04 : 0);
                        const r = Math.sqrt(Math.max(0.001, 0.212 * 0.212 - y * y));
                        pipe(
                          t,
                          Array.from({ length: 15 }, (_, j) =>
                            v(
                              cos((j / 14) * TAU) * r,
                              y + sin((j / 14) * TAU + i * 2) * 0.02,
                              sin((j / 14) * TAU) * r,
                            ),
                          ),
                          0.008,
                          3,
                        );
                      }
                    },
                    matt,
                  );
                  m.part('ink', (t) => bx(t, 0, 0.012, -0.175, 0.27, 0.075, 0.045, 0.02), matt);
                  m.part(
                    'snow',
                    (t) => {
                      for (const s of [-1, 1]) ball(t, s * 0.075, 0.05, -0.198, 0.032, 1, 8, 5);
                    },
                    shiny,
                  );
                  m.part(
                    'ink',
                    (t) => {
                      for (const s of [-1, 1]) ball(t, s * 0.072, 0.05, -0.226, 0.014, 1, 6, 3);
                    },
                    shiny,
                  );
                },
              }),
            false,
          ),
        );
        // The end of his bandage, in at one side and out at the other.
        const ribbon = (way: V3[]) =>
          m.part(
            'linen+',
            (t) => {
              for (let i = 0; i + 1 < way.length; i++) {
                const [a, b] = [way[i]!, way[i + 1]!];
                for (const n of [1, -1] as const)
                  facing(
                    t,
                    [
                      v(a[0], a[1], a[2] - 0.05),
                      v(b[0], b[1], b[2] - 0.05),
                      v(b[0], b[1], b[2] + 0.05),
                      v(a[0], a[1], a[2] + 0.05),
                    ],
                    [0.01, n, 0],
                  );
              }
            },
            { gloss: 0, crease: 60 },
          );
        ribbon(bend([-0.95, 0.66, 0], [-0.75, 0.42, -0.05], [-0.46, 0.68, -0.05], 6));
        ribbon([
          v(0.46, 0.62, 0),
          v(0.66, 0.58, 0),
          v(0.8, 0.5, 0),
          v(0.84, 0.3, 0),
          v(0.86, 0.08, 0),
          v(0.98, 0.03, -0.02),
          v(1.12, 0.06, -0.05),
          v(1.24, 0.02, -0.12),
          v(1.36, 0.05, -0.2),
          v(1.5, 0.02, -0.26),
        ]);
        for (let i = 0; i < 2; i++)
          m.move({ k: 'ride', way: [0.32, -0.02, 0], every: 1.1, phase: i / 2 }, () =>
            m.part('paper', (t) => bx(t, 0.46, 0.56, 0, 0.24, 0.008, 0.32, 0.002), matt),
          );
      },
    );
    m.solid(-0.52, 0.8, -0.36, 0.36, 0.9);
    m.solidRound(-1.12, 0.1, 0.3, 1.4);
    m.place([0.1, 0, -0.85], 'watch', 'stand', 160);
  },
});

/** The cat, worshipped, as usual. The mice are at the back. */
export const cat = piece({
  id: 'in_c223_5_cat',
  name: 'Cat on a plinth',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('Size', 1, 0.7, 1.4, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      for (const [i, w] of [1.5, 1.12, 0.8].entries()) {
        m.part(
          i === 1 ? 'teal' : 'gold',
          (t) => bx(t, 0, i * 0.2, 0, w, 0.2, w, 0.02),
          i === 1 ? satin : shiny,
        );
      }
      m.toy(
        {
          name: 'cat',
          kind: 'once',
          secs: 2.6,
          sound: 'meow',
          says: [
            'She hears your prayer. She’s thinking about lunch.',
            '“Meow.” It is written.',
            'She came in for the radiator. That was four thousand years ago.',
            'Do you worship cats? You do. You’ve got one.',
          ],
        },
        () => {
          m.at({ at: [0, 0.6, 0.04], scale: 1.55 }, () => {
            m.part(
              'ink',
              (t) => {
                pipe(
                  t,
                  [v(0, 0.05, 0.05), v(0, 0.18, 0.03), v(0, 0.34, -0.02), v(0, 0.47, -0.06)],
                  [0.165, 0.155, 0.1, 0.07],
                  11,
                );
                for (const s of [-1, 1]) {
                  pipe(
                    t,
                    [v(s * 0.065, 0.34, -0.08), v(s * 0.068, 0.12, -0.14), v(s * 0.068, 0.03, -0.17)],
                    [0.05, 0.036, 0.042],
                    7,
                  );
                  egg(t, s * 0.13, 0.08, 0.03, 0.06, 0.09, 0.12, 8, 5);
                }
                pipe(
                  t,
                  bend([0.1, 0.03, 0.14], [0.3, 0.0, 0.1], [0.2, 0.03, -0.14], 5),
                  [0.03, 0.028, 0.026, 0.024, 0.02, 0.014],
                  6,
                );
              },
              { gloss: 0.9 },
            );
            m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0.5, -0.06], by: 0.3, every: 2.6 }, () => {
              m.part(
                'ink',
                (t) => {
                  egg(t, 0, 0.55, -0.09, 0.115, 0.105, 0.11, 12, 7);
                  egg(t, 0, 0.52, -0.18, 0.05, 0.04, 0.04, 8, 5);
                  for (const s of [-1, 1])
                    lathe(t, [p(0.052, 0.6), p(0.03, 0.72), p(0, 0.78)], 6, s * 0.066, -0.07);
                },
                { gloss: 0.9 },
              );
              m.part(
                'neonyellow',
                (t) => {
                  for (const s of [-1, 1]) egg(t, s * 0.05, 0.57, -0.187, 0.026, 0.021, 0.012, 8, 5);
                },
                { glow: 0.8, gloss: 1, casts: false },
              );
              m.part(
                'black',
                (t) => {
                  for (const s of [-1, 1]) egg(t, s * 0.05, 0.57, -0.199, 0.007, 0.018, 0.004, 5, 4);
                },
                matt,
              );
              m.part(
                'gold',
                (t) => {
                  pipe(
                    t,
                    Array.from({ length: 9 }, (_, i) =>
                      v(0.095 + cos((i / 8) * TAU) * 0.022, 0.64 + sin((i / 8) * TAU) * 0.026, -0.07),
                    ),
                    0.006,
                    4,
                  );
                  ball(t, 0, 0.535, -0.222, 0.01, 0.8, 5, 3);
                },
                shiny,
              );
            });
            m.part(
              'gold',
              (t) => {
                lathe(t, [p(0.085, 0.42), p(0.125, 0.355), p(0.13, 0.33), p(0.09, 0.36)], 16, 0, -0.045);
              },
              shiny,
            );
            m.part(
              'tomato',
              (t) => around(8, (c, s) => ball(t, c * 0.118, 0.355, -0.045 + s * 0.118, 0.013, 1, 5, 3)),
              shiny,
            );
          });
        },
      );
      // Fish, and a saucer.
      m.part(
        'snow',
        (t) =>
          lathe(t, [p(0, 0.41), p(0.1, 0.41), p(0.15, 0.45), p(0.13, 0.44), p(0, 0.425)], 12, -0.32, -0.44),
        shiny,
      );
      m.at({ at: [0.24, 0.4, -0.47], scale: 1.3 }, () => good(m, 'fish', 0));
    });
    // The faithful.
    m.toy(
      {
        name: 'mice',
        sound: 'squeak',
        on: true,
        says: [
          '“All hail!” “From here.” “Yes, from here.”',
          'They’re not brave. They’re careful.',
          '“O great one, please don’t.”',
        ],
      },
      () => {
        for (const [i, [x, z]] of (
          [
            [-0.72, -1.25],
            [-0.1, -1.45],
            [0.5, -1.3],
            [0.98, -0.98],
          ] as const
        ).entries())
          m.move({ k: 'swing', axis: [1, 0, 0], at: [x, 0, z], by: 0.42, every: 1.5, phase: i * 0.11 }, () =>
            m.at({ at: [x, 0, z], deg: 180 - x * 24, scale: 1.45 }, () =>
              mouse(m, ['mist', 'biscuit', 'snow', 'steel'][i]!),
            ),
          );
      },
    );
    m.solid(-0.75 * o.s, 0.75 * o.s, -0.75 * o.s, 0.75 * o.s, 1.6);
  },
});

/** The camel is on his break. He does a week at a time. */
export const camel = piece({
  id: 'in_c223_5_camel',
  name: 'Camel at the water cooler',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    // The cooler.
    m.at({ at: [-0.98, 0, -0.1] }, () => {
      m.part('snow', (t) => soft(t, -0.21, 0.21, 0, 0.94, -0.19, 0.19, 0.04), satin);
      m.part(
        'teal',
        (t) => {
          bx(t, 0, 0.62, -0.2, 0.28, 0.16, 0.03, 0.01);
          drum(t, 0, 0, 0.93, 0.99, 0.13, 12, 0.01);
        },
        satin,
      );
      m.part(
        'ice',
        (t) => lathe(t, [p(0.09, 0.98), p(0.19, 1.1), p(0.2, 1.42), p(0.15, 1.52), p(0, 1.53)], 16),
        { clear: true, gloss: 1, casts: false },
      );
    });
    m.toy(
      {
        name: 'camel',
        kind: 'once',
        secs: 3.2,
        sound: 'glug',
        says: [
          'Glug glug glug. That’s him till Thursday week.',
          'He doesn’t work here. Nobody’s liked to say.',
          '“Did you see the match?” says the camel. He did not see the match.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, -0.3, 0] }, () =>
          m.part(
            'pool',
            (t) =>
              lathe(
                t,
                [p(0, 1.0), p(0.1, 1.0), p(0.175, 1.12), p(0.185, 1.36), p(0, 1.365)],
                14,
                -0.98,
                -0.1,
              ),
            { gloss: 1 },
          ),
        );
        m.part(
          'biscuit',
          (t) => {
            egg(t, 0.25, 0.92, 0, 0.55, 0.32, 0.3, 14, 8);
            egg(t, 0.3, 1.24, 0, 0.27, 0.3, 0.2, 12, 7);
            for (const [x, z] of [
              [-0.12, -0.17],
              [-0.12, 0.17],
              [0.58, -0.17],
              [0.58, 0.17],
            ] as const) {
              pipe(t, [v(x, 0.85, z), v(x + 0.02, 0.45, z), v(x, 0.06, z)], [0.11, 0.065, 0.06], 8);
              egg(t, x - 0.03, 0.045, z, 0.1, 0.05, 0.085, 8, 4);
            }
            pipe(
              t,
              bend([-0.12, 0.98, 0], [-0.62, 0.72, 0], [-0.52, 1.5, 0], 6),
              [0.19, 0.16, 0.135, 0.12, 0.11, 0.105, 0.11],
              9,
            );
          },
          matt,
        );
        m.part(
          'crust',
          (t) => {
            egg(t, 0.3, 1.47, 0, 0.14, 0.1, 0.13, 9, 5);
            pipe(t, [v(0.78, 1.0, 0), v(0.88, 0.8, 0.02), v(0.87, 0.6, 0.02)], [0.03, 0.022, 0.05], 6);
            egg(t, -0.52, 1.72, 0, 0.09, 0.07, 0.09, 8, 5);
          },
          matt,
        );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.5, 1.55, 0], by: 0.12, every: 0.55 }, () => {
          m.part(
            'biscuit',
            (t) => {
              egg(t, -0.55, 1.58, 0, 0.19, 0.15, 0.14, 12, 7);
              egg(t, -0.73, 1.52, 0, 0.13, 0.1, 0.11, 10, 6);
              for (const s of [-1, 1]) egg(t, -0.44, 1.69, s * 0.13, 0.03, 0.055, 0.045, 7, 4);
            },
            matt,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) {
                // Half shut, with eyelashes.
                pipe(
                  t,
                  [v(-0.66, 1.635, s * 0.1), v(-0.62, 1.62, s * 0.135), v(-0.57, 1.63, s * 0.14)],
                  0.014,
                  4,
                );
                ball(t, -0.84, 1.55, s * 0.045, 0.013, 1, 5, 3);
              }
            },
            matt,
          );
        });
        m.part(
          'tomato',
          (t) =>
            pipe(
              t,
              [v(-0.84, 1.49, 0), v(-0.94, 1.6, -0.04), v(-0.98, 1.62, -0.1), v(-0.98, 1.4, -0.1)],
              0.018,
              5,
            ),
          satin,
        );
      },
    );
    // His lanyard, and a blanket with tassels.
    m.part(
      'tomato',
      (t) => {
        for (let i = 0; i < 10; i++) {
          const q = (j: number, x: number): V3 => {
            const a = -0.3 + (j / 10) * (Math.PI + 0.6);
            return [x, 0.93 + sin(a) * 0.35 + (Math.abs(j - 5) < 4 ? 0.02 : 0), cos(a) * 0.325];
          };
          for (const [x0, x1] of [
            [-0.12, 0.06],
            [0.56, 0.7],
          ] as const)
            facing(
              t,
              [q(i, x0), q(i, x1), q(i + 1, x1), q(i + 1, x0)],
              [0, sin(-0.3 + (i / 10) * 3.74), cos(-0.3 + (i / 10) * 3.74)],
            );
        }
      },
      matt,
    );
    m.part(
      'lagoon',
      (t) => pipe(t, [v(-0.6, 1.38, -0.09), v(-0.56, 1.1, -0.17), v(-0.52, 1.02, -0.18)], 0.016, 4),
      matt,
    );
    m.part('snow', (t) => bx(t, -0.52, 0.86, -0.19, 0.12, 0.16, 0.012, 0.004), satin);
    m.solid(-1.2, 0.75, -0.32, 0.3, 1.6);
    m.place([-1.55, 0, -0.75], 'rest', 'stand', -140);
  },
});

/** The front desk: seven courses of the best stone, and an in-tray. */
export const desk = piece({
  id: 'in_c223_5_desk',
  name: 'Desk of stone blocks',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How long', 2.3, 1.6, 3.4, 0.1), skin: skin('sand') },
  build(o, m) {
    const k = o.w / 2;
    for (let j = 0; j < 3; j++)
      m.part(
        j % 2 ? `${o.skin}-` : o.skin,
        (t) => {
          const n = 4 + (j % 2);
          const w = (o.w - j * 0.12) / n;
          for (let i = 0; i < n; i++)
            bx(t, -(w * n) / 2 + w * (i + 0.5), j * 0.27, 0, w - 0.012, 0.262, 0.72 - j * 0.06, 0.02);
        },
        matt,
      );
    m.part('gold', (t) => bx(t, 0, 0.81, 0, o.w - 0.1, 0.07, 0.74, 0.02), shiny);
    m.at({ at: [k - 0.45, 0.88, 0.04], deg: 172, scale: 1.4 }, () => good(m, 'screens', 2));
    // The in-tray, which is a pyramid; the pharaoh would have been proud.
    m.part(
      'paper',
      (t) => {
        for (let i = 0; i < 9; i++)
          bx(t, -k + 0.45, 0.88 + i * 0.045, 0, 0.56 - i * 0.056, 0.036, 0.52 - i * 0.052, 0.006);
      },
      matt,
    );
    m.toy(
      {
        name: 'desk bell',
        kind: 'once',
        secs: 0.9,
        sound: 'ring',
        says: [
          'Ding! “Name? Reason for visit? Any curses?”',
          'Take a seat. He’ll be with you in the next life.',
        ],
      },
      () => {
        m.part(
          'gold',
          (t) => lathe(t, [p(0.12, 0.89), p(0.1, 0.95), p(0.05, 0.985), p(0, 0.99)], 14, 0.05, -0.18),
          shiny,
        );
        m.move({ k: 'bob', way: [0, -0.02, 0], every: 0.3 }, () =>
          m.part('teal', (t) => ball(t, 0.05, 1.01, -0.18, 0.026, 1, 7, 4), shiny),
        );
      },
    );
    m.solid(-k, k, -0.38, 0.38, 0.95);
    m.place([0.15, 0, 0.72], 'desk', 'serve', 0);
    m.place([0.1, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** The scarab, and all of Monday's scrap paper. */
export const scarab = piece({
  id: 'in_c223_5_scarab',
  name: 'Scarab with a ball of paper',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { way: size('How far', 1.3, 0.3, 3, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'scarab',
        kind: 'once',
        secs: 3,
        sound: 'scratch',
        says: [
          'He does the recycling.',
          'It’s mostly memos. It’s all memos.',
          'He says one day it’ll be the sun.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [o.way, 0, 0], every: 3 }, () => {
          m.move({ k: 'spin', axis: [0, 0, 1], at: [0.38, 0.32, 0], rate: -0.55 }, () => {
            m.part(
              'paper',
              (t) => {
                ball(t, 0.38, 0.32, 0, 0.3, 1, 8, 6);
              },
              { gloss: 0, crease: 0 },
            );
            m.part(
              'mist',
              (t) => {
                for (let i = 0; i < 7; i++) {
                  const [a, b] = [i * 0.9, ((i * 5) % 7) * 0.2 - 0.6];
                  const [x, y, z] = [
                    0.38 + cos(a) * 0.29 * cos(b),
                    0.32 + sin(a) * 0.29 * cos(b),
                    sin(b) * 0.29,
                  ];
                  egg(t, x, y, z, 0.075, 0.05, 0.06, 5, 3);
                }
              },
              { gloss: 0, crease: 0 },
            );
          });
          m.at({ at: [-0.1, 0, 0], tip: 14 }, () => {
            m.part(
              'teal',
              (t) => {
                egg(t, 0, 0.14, 0, 0.2, 0.12, 0.15, 12, 7);
                egg(t, 0.17, 0.12, 0, 0.08, 0.08, 0.1, 9, 5);
              },
              shiny,
            );
            m.part(
              'gold',
              (t) => {
                pipe(t, [v(-0.19, 0.17, 0), v(-0.05, 0.262, 0), v(0.1, 0.24, 0)], 0.01, 4);
                for (const z of [-1, 1])
                  for (const x of [-0.1, 0.02, 0.13])
                    pipe(
                      t,
                      [v(x, 0.1, z * 0.12), v(x + 0.02, 0.13, z * 0.2), v(x + 0.04, 0.0, z * 0.23)],
                      0.012,
                      4,
                    );
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                for (const z of [-1, 1]) ball(t, 0.22, 0.17, z * 0.05, 0.026, 1, 6, 4);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const z of [-1, 1]) ball(t, 0.242, 0.172, z * 0.05, 0.012, 1, 5, 3);
              },
              shiny,
            );
          });
        }),
    );
    m.solid(-0.3, 0.7, -0.25, 0.25, 0.5);
  },
});

/** A torch in a bracket. */
export const torch = piece({
  id: 'in_c223_5_torch',
  name: 'Torch on the wall',
  shelf: 'lights',
  zero: 'wall',
  params: { power: size('How bright', 1.9, 0.5, 2.5, 0.1) },
  build(o, m) {
    m.part(
      'gold',
      (t) => {
        board(t, round(12, 0.11, 0, -0.1), -0.03, 0.03, 0.01);
        rod(t, v(0, -0.1, 0), v(0, -0.12, -0.2), 0.025, 6);
        lathe(
          t,
          [p(0, -0.36), p(0.03, -0.34), p(0.045, -0.05), p(0.11, 0.06), p(0.12, 0.1), p(0, 0.08)],
          11,
          0,
          -0.22,
        );
      },
      shiny,
    );
    m.toy(
      {
        name: 'torch',
        sound: 'fire',
        dusk: true,
        says: ['Whoomph. The fire officer’s having a lie down.', 'It’s on a timer.'],
      },
      () => {
        for (const [c, h, r, k] of [
          ['tomato', 0.58, 0.14, 1.6],
          ['marigold', 0.42, 0.11, 2.1],
          ['neonyellow', 0.26, 0.075, 2.7],
        ] as const)
          m.move({ k: 'flicker', at: [0, 0.08, -0.22], by: 0.2, rate: k }, () =>
            m.part(
              c,
              (t) =>
                lathe(
                  t,
                  [p(0, 0.05), p(r, 0.11), p(r * 0.86, 0.17), p(r * 0.35, 0.08 + h * 0.75), p(0, 0.08 + h)],
                  8,
                  0,
                  // (Each colour stands in front of the one it is inside.)
                  -0.22 - (0.14 - r) * 1.6,
                ),
              lit,
            ),
          );
        m.lamp([0, 0.3, -0.55], 'flame', o.power, 5);
      },
    );
  },
});

/** A bowl of fire on three legs, because the strip light went in the Middle Kingdom. */
export const brazier = piece({
  id: 'in_c223_5_brazier',
  name: 'Bowl of fire',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 0.95, 0.5, 1.6, 0.05) },
  build(o, m) {
    const h = o.h;
    m.part(
      'gold',
      (t) => {
        lathe(
          t,
          [p(0, h - 0.2), p(0.16, h - 0.17), p(0.3, h), p(0.32, h + 0.03), p(0.26, h), p(0, h - 0.06)],
          16,
        );
        around(3, (c, s) =>
          pipe(
            t,
            [v(c * 0.2, h - 0.12, s * 0.2), v(c * 0.14, h * 0.45, s * 0.14), v(c * 0.27, 0.02, s * 0.27)],
            0.028,
            6,
          ),
        );
      },
      shiny,
    );
    m.toy(
      {
        name: 'bowl of fire',
        sound: 'fire',
        dusk: true,
        says: ['Warm. It’s for the marshmallows.', 'Eternal flame. It goes out at six.'],
      },
      () => {
        for (const [c, k, r, q] of [
          ['tomato', 0.6, 0.24, 1.4],
          ['marigold', 0.46, 0.18, 1.9],
          ['neonyellow', 0.28, 0.11, 2.5],
        ] as const)
          m.move({ k: 'flicker', at: [0, h - 0.05, 0], by: 0.18, rate: q }, () =>
            m.part(
              c,
              (t) => {
                lathe(
                  t,
                  [p(0, h - 0.05), p(r, h), p(r * 0.85, h + k * 0.3), p(r * 0.3, h + k * 0.75), p(0, h + k)],
                  9,
                  0,
                  (r - 0.24) * 1.5,
                );
                for (const s of [-1, 1])
                  lathe(
                    t,
                    [p(r * 0.4, h), p(r * 0.35, h + k * 0.25), p(0, h + k * 0.62)],
                    6,
                    s * r * 0.55,
                    (r - 0.24) * 1.5 - 0.03,
                  );
              },
              lit,
            ),
          );
        m.lamp([0, h + 0.45, 0], 'flame', 1.8, 4.8);
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C223-5',
  name: 'Pyramid tower',
  w: 11.4,
  d: 7.4,
  h: 4,
  floor: 'stone',
  paper: 'brick',
  paint: {
    floor: 'almond',
    floor2: 'sand',
    wall: 'sand',
    wall2: 'sand',
    trim: 'gold',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
    metal: 'gold',
    wood: 'walnut',
  },
  dim: 0.4,
  says: [
    'Whoever disturbs this tomb must sign in first.',
    'The lift’s behind the third snake. Only joking. It’s the second.',
    'Great acoustics. Terrible phone signal.',
    'They built it from the top down. No, up. It was up.',
    'My desk’s through the false wall, past the real wall.',
    'Is it dark out? I’ve worked here nine years, I’ve no idea.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.9, h: 2.7, c: 'teal' },
    { kind: 'window', wall: 'front', along: 3.6, w: 1.2, h: 1.3, up: 1.1 },
    { kind: 'window', wall: 'front', along: -3.6, w: 1.2, h: 1.3, up: 1.1 },
    { kind: 'window', wall: 'right', along: 0, w: 1.2, h: 1.3, up: 1.6 },
  ],
  pieces: [
    { p: 'in_c223_5_sarcophagus', wall: ['back', -0.4] },
    { p: 'in_c223_5_mural', wall: ['back', 3.55, 1.75], o: { n: 5, s: 1.05 } },
    { p: 'in_c223_5_torch', wall: ['back', 1.15, 2.2] },
    { p: 'in_c223_5_torch', wall: ['back', -1.95, 2.2] },
    { p: 'in_c223_5_torch', wall: ['left', 1.2, 2.2] },
    { p: 'in_c223_5_brazier', at: [-1.7, 0, 0.35] },
    { p: 'in_c223_5_brazier', at: [1.7, 0, -2.6] },
    { p: 'in_rug', at: [0.35, 0, -0.95], o: { w: 1.7, d: 3.6, a: 'teal', b: 'gold' } },
    { p: 'in_c223_5_copier', at: [-3.5, 0, 1.6], deg: 14 },
    { p: 'in_c223_5_cat', at: [3.7, 0, 1.5], deg: -22 },
    { p: 'in_c223_5_camel', at: [3.7, 0, -1.9], deg: 10 },
    { p: 'in_c223_5_desk', at: [-3.4, 0, -1.2], deg: 12 },
    { p: 'in_c223_5_scarab', at: [0.35, 0, 0.0], deg: 200 },
    { p: 'in_doormat', at: [0, 0, -3.2], o: { w: 1.7, skin: 'teal' } },
  ],
};
export default room;
