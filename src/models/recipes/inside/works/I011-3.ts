import { count, piece, size } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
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
import { speck } from '../../../../inside/shell';
import {
  appears,
  around,
  asleep,
  bow,
  bx,
  chip,
  egg,
  eyes,
  facing2,
  flat,
  glass,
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
  squiggle,
  TAU,
} from './_shed';

/** The flower farm's packing shed: a rainbow in buckets, a bee signing for it, and a bunch with legs. */

/** One bloom on its stem: `kind` 0 daisy, 1 tulip, 2 pompon. Its head is at y `h`. */
function bloom(t: Tris, u: Tris, x: number, h: number, z: number, r: number, kind: number, lean = 0): void {
  if (kind === 0) {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      egg(
        t,
        x + cos(a) * r * 0.68,
        h + sin(a) * r * 0.5,
        z + lean + sin(a) * r * 0.3,
        r * 0.42,
        r * 0.36,
        r * 0.2,
        5,
        2,
      );
    }
    ball(u, x, h + r * 0.05, z + lean - r * 0.2, r * 0.34, 0.9, 5, 3);
  } else if (kind === 1) {
    lathe(
      t,
      [
        p(0, h - r * 0.7),
        p(r * 0.6, h - r * 0.4),
        p(r * 0.66, h + r * 0.35),
        p(r * 0.3, h + r * 0.75),
        p(0, h + r * 0.3),
      ],
      6,
      x,
      z + lean,
    );
  } else ball(t, x, h, z + lean, r * 0.85, 0.9, 7, 4);
}

const RAINBOW = [
  'tomato',
  'marigold',
  'sunflower',
  'meadow',
  'pool',
  'periwinkle',
  'mauve',
  'flamingo',
] as const;

/** The stand: a rainbow, in buckets, on steps. */
export const stand = piece({
  id: 'in_i011_3_stand',
  name: 'Rainbow in buckets',
  shelf: 'show',
  zero: 'back',
  params: { n: count('Colours', 7, 3, 8), rows: count('Steps', 3, 1, 4) },
  build(o, m) {
    const w = o.n * 0.66 + 0.1;
    m.part('plum', (t) => {
      for (let j = 0; j < o.rows; j++)
        soft(t, -w / 2, w / 2, 0, 0.12 + j * 0.42, -0.62 * (o.rows - j), -0.62 * (o.rows - j - 1), 0.02);
    });
    for (let i = 0; i < o.n; i++) {
      const c = RAINBOW[i % 8]!;
      const x = -w / 2 + 0.38 + i * 0.66;
      m.toy(
        {
          name: 'buckets',
          kind: 'once',
          secs: 2.2,
          sound: 'chime',
          note: [0, 2, 4, 5, 7, 9, 11, 12][i % 8]!,
          says: [
            [
              'Achoo!',
              'Bless you.',
              'The yellow ones hum.',
              'Mind the bee.',
              'Blue’s shy.',
              'That’s Tuesday’s lot.',
              'Achoo! …Achoo!',
              'Pink. Very pink.',
            ][i % 8]!,
          ],
        },
        () => {
          for (let j = 0; j < o.rows; j++) {
            const [y, z] = [0.12 + j * 0.42, -0.62 * (o.rows - j) + 0.31];
            m.part(
              'chrome',
              (t) =>
                lathe(
                  t,
                  [p(0, y), p(0.17, y), p(0.24, y + 0.36), p(0.22, y + 0.36), p(0.2, y + 0.3), p(0, y + 0.3)],
                  11,
                  x,
                  z,
                ),
              shiny,
            );
            m.move({ k: 'swing', axis: [0, 0, 1], at: [x, y, z], by: 0.1, every: 0.7 + j * 0.1 }, () => {
              const [head, eye, stem]: Tris[] = [[], [], []];
              for (let k = 0; k < 5; k++) {
                const a = k * 2.4 + i;
                const r = k ? 0.17 : 0;
                const [bx0, bz0] = [x + cos(a) * r, z + sin(a) * r * 0.8];
                const h = y + 0.62 + speck(k, i + j * 7) * 0.2 - r * 0.5;
                rod(stem, v(x, y + 0.3, z), v(bx0, h - 0.05, bz0), 0.014, 3);
                bloom(head, eye, bx0, h, bz0 - 0.02, 0.135, (i + j) % 3);
              }
              m.part(c, (t) => t.push(...head), satin);
              if ((i + j) % 3 === 0) m.part(c === 'sunflower' ? 'walnut' : 'butter', (t) => t.push(...eye));
              m.part('leaf', (t) => t.push(...stem));
            });
          }
        },
      );
    }
    m.solid(-w / 2, w / 2, -0.62 * o.rows, 0, 1.2);
  },
});

/** The bee, on collection. */
export const bee = piece({
  id: 'in_i011_3_bee',
  name: 'Bee, signing for it',
  shelf: 'pets',
  zero: 'middle',
  params: { s: size('How big', 1, 0.6, 1.5, 0.05) },
  build(o, m) {
    // The parcel: nectar, forty jars, this way up.
    m.part('crust', (t) => {
      bx(t, 0.62, 0, 0.1, 0.6, 0.5, 0.55, 0.02);
      bx(t, 0.68, 0.5, 0.12, 0.42, 0.34, 0.4, 0.02);
    });
    m.part(
      'tomato',
      (t) => {
        slab(t, 0.62, 0, 0.1, 0.08, 0.505, 0.56);
        slab(t, 0.68, 0.5, 0.12, 0.07, 0.345, 0.41);
      },
      flat,
    );
    m.toy(
      {
        name: 'bee',
        kind: 'once',
        secs: 3,
        sound: 'buzz',
        says: [
          '“Sign here, here and here. Bzz.”',
          '“Forty daisies? I was told fifty. BZZ.”',
          '“Is there a biro? There’s never a biro.”',
          'He’s paid by the hive.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 1.1 }, () => {
          m.at({ at: [-0.1, 0.42, 0], scale: o.s }, () => {
            m.part(
              'sunflower',
              (t) => {
                egg(t, 0, 0.42, 0.16, 0.34, 0.33, 0.42, 14, 8);
                ball(t, 0, 0.72, -0.22, 0.26, 0.95, 13, 8);
              },
              { gloss: 0.3 },
            );
            m.part(
              'ink',
              (t) => {
                for (const z of [0.05, 0.28, 0.46]) {
                  const r = 0.345 * Math.sqrt(Math.max(0.05, 1 - ((z - 0.16) / 0.42) * ((z - 0.16) / 0.42)));
                  const q = Array.from({ length: 15 }, (_, i) =>
                    v(cos((i / 14) * TAU) * r, 0.42 + sin((i / 14) * TAU) * r * 0.97, z),
                  );
                  pipe(t, q, 0.045, 4);
                }
                for (const s of SIDES) {
                  pipe(
                    t,
                    bend([s * 0.08, 0.93, -0.2], [s * 0.12, 1.12, -0.22], [s * 0.24, 1.14, -0.3], 4),
                    0.016,
                    4,
                  );
                  ball(t, s * 0.25, 1.14, -0.31, 0.04, 1, 6, 4);
                  pipe(t, [v(s * 0.2, 0.3, 0), v(s * 0.26, 0.12, -0.06)], 0.028, 5);
                  pipe(t, [v(s * 0.16, 0.26, 0.24), v(s * 0.2, 0.08, 0.22)], 0.028, 5);
                }
                pipe(t, [v(0, 0.42, 0.55), v(0, 0.42, 0.7)], [0.04, 0.004], 5);
                // Arms, with the clipboard and the pen.
                pipe(t, [v(-0.24, 0.52, -0.1), v(-0.34, 0.4, -0.3), v(-0.16, 0.42, -0.48)], 0.032, 5);
                pipe(t, [v(0.24, 0.52, -0.1), v(0.36, 0.44, -0.32), v(0.14, 0.52, -0.5)], 0.032, 5);
              },
              satin,
            );
            eyes(m, 0, 0.78, -0.45, 0.1, 0.06);
            smile(m, 0, 0.62, -0.46, 0.14, 0.013);
            m.part(
              'navy',
              (t) => {
                lathe(
                  t,
                  [p(0.255, 0.86), p(0.265, 0.9), p(0.29, 0.99), p(0.2, 1.06), p(0, 1.08)],
                  14,
                  0,
                  -0.2,
                );
                egg(t, 0, 0.87, -0.42, 0.19, 0.02, 0.13, 10, 3);
              },
              satin,
            );
            m.part('gold', (t) => plate(t, 0, 0.96, -0.485, 0.05, 0.03, 9), shiny);
            m.at({ at: [-0.02, 0.36, -0.53], lean: -28 }, () => {
              m.part('walnut', (t) => bx(t, 0, 0, 0, 0.32, 0.4, 0.03, 0.01));
              m.part('snow', (t) => chip(t, 0, 0.02, -0.018, 0.27, 0.34), flat);
              m.part('ink', (t) => {
                for (const y of [0.3, 0.24, 0.18]) squiggle(t, -0.1, 0.1, y, -0.021, 0.012, y * 20);
              });
            });
            m.part('tomato', (t) => rod(t, v(0.14, 0.52, -0.52), v(0.03, 0.44, -0.6), 0.014, 5));
            for (const s of SIDES)
              m.move(
                { k: 'swing', axis: [0, 0, 1], at: [s * 0.1, 0.7, 0.12], by: s * 0.45, every: 0.09 },
                () =>
                  m.part(
                    'ice',
                    (t) => {
                      egg(t, s * 0.42, 0.95, 0.14, 0.34, 0.2, 0.025, 11, 4);
                      egg(t, s * 0.36, 0.72, 0.22, 0.24, 0.13, 0.02, 9, 4);
                    },
                    glass,
                  ),
              );
          });
        });
      },
    );
  },
});

/** A very big bunch. There is somebody under it. Probably. */
export const bunch = piece({
  id: 'in_i011_3_bunch',
  name: 'Very big bunch, with legs',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'bunch',
        kind: 'once',
        secs: 3,
        sound: 'thump',
        says: [
          '“Left a bit? Is this the van?”',
          '“Mmf mmf mmf.” She says it’s fine.',
          'Who’s under there today? Knees like that, it’s Pam.',
          '“I can smell. I can’t see. But I can smell.”',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.6, 0], by: 0.07, every: 0.55 }, () =>
          m.at({ at: [0, 0.32, 0] }, () => {
            m.part(
              'paper',
              (t) =>
                lathe(
                  t,
                  [
                    p(0.0, 0.5),
                    p(0.3, 0.5),
                    p(0.5, 1.0),
                    p(0.78, 1.55),
                    p(0.7, 1.55),
                    p(0.4, 1.0),
                    p(0, 0.9),
                  ],
                  18,
                ),
              matt,
            );
            m.part(
              'mintice',
              (t) => {
                for (let i = 0; i < 18; i += 2) {
                  const [a, b] = [(i / 18) * TAU, ((i + 1) / 18) * TAU];
                  facing2(t, [
                    v(cos(a) * 0.306, 0.52, sin(a) * 0.306),
                    v(cos(b) * 0.306, 0.52, sin(b) * 0.306),
                    v(cos(b) * 0.79, 1.54, sin(b) * 0.79),
                    v(cos(a) * 0.79, 1.54, sin(a) * 0.79),
                  ]);
                }
              },
              matt,
            );
            const [stems]: Tris[] = [[]];
            for (let c = 0; c < 7; c++) {
              const [head, eye]: Tris[] = [[], []];
              for (let k = c; k < 35; k += 7) {
                const a = k * 2.4;
                const r = Math.sqrt((k + 0.5) / 35) * 0.95;
                const h = 2.2 - r * r * 0.72;
                bloom(head, eye, cos(a) * r, h, sin(a) * r, 0.22 + speck(k, 4) * 0.06, k % 3);
                if (k > 21)
                  egg(
                    stems,
                    cos(a + 0.2) * r * 1.02,
                    h - 0.18,
                    sin(a + 0.2) * r * 1.02,
                    0.2,
                    0.05,
                    0.12,
                    6,
                    3,
                  );
              }
              m.part(RAINBOW[c]!, (t) => t.push(...head), satin);
              m.part(c === 2 ? 'walnut' : 'butter', (t) => t.push(...eye));
            }
            m.part('leaf', (t) => {
              t.push(...stems);
              egg(t, 0, 1.6, 0, 0.72, 0.4, 0.72, 13, 6);
            });
            m.at({ at: [0, 1.05, -0.62], lean: 24 }, () => bow(m, 'tomato', 0.62, 0.7));
            // Two hands, hugging.
            m.part('peach', (t) => {
              for (const s of SIDES) ball(t, s * 0.22, 0.74, -0.45, 0.075, 0.9, 8, 5);
            });
            m.part('sunflower', (t) => {
              for (const s of SIDES)
                pipe(
                  t,
                  bend([s * 0.36, 0.82, 0.05], [s * 0.62, 0.72, -0.2], [s * 0.27, 0.74, -0.42], 5),
                  0.075,
                  7,
                );
            });
          }),
        );
        for (const s of SIDES)
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.55, phase: s > 0 ? 0 : 0.5 }, () => {
            m.part('denim', (t) => pipe(t, [v(s * 0.13, 0.98, 0), v(s * 0.14, 0.26, 0)], [0.1, 0.09], 8));
            m.part(
              'tomato',
              (t) => {
                lathe(t, [p(0, 0.02), p(0.1, 0.02), p(0.11, 0.32), p(0, 0.33)], 11, s * 0.14, 0);
                egg(t, s * 0.14, 0.07, -0.1, 0.1, 0.08, 0.15, 9, 5);
              },
              shiny,
            );
          });
      },
    );
  },
});

/** A sunflower that is also the lamp: it can't help it. */
export const sun = piece({
  id: 'in_i011_3_sun',
  name: 'Sunflower lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 2.2, 1, 3, 0.05), power: size('How bright', 1.2, 0.3, 2, 0.1) },
  build(o, m) {
    m.part('terracotta', (t) =>
      lathe(
        t,
        [p(0, 0), p(0.24, 0), p(0.32, 0.42), p(0.36, 0.42), p(0.36, 0.5), p(0.29, 0.5), p(0, 0.46)],
        14,
      ),
    );
    m.part('leaf', (t) => {
      pipe(t, bend([0, 0.4, 0], [0.12, o.h * 0.6, 0.05], [0, o.h, 0.02], 6), 0.05, 6);
      for (const [y, s] of [
        [0.42, 1],
        [0.6, -1],
      ] as const)
        egg(t, s * 0.27, o.h * y, 0, 0.28, 0.04, 0.14, 9, 4);
    });
    m.toy(
      {
        name: 'sunflower',
        dusk: true,
        sound: 'click',
        says: [
          'Turns itself off in the sunshine.',
          'She follows the light. She IS the light. It’s confusing for her.',
        ],
      },
      () => {
        m.at({ at: [0, o.h, -0.05], lean: 14 }, () => {
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.08, every: 2.2 }, () => {
            m.part(
              'sunflower',
              (t) =>
                around(14, (c, s, i) => {
                  const k = i % 2 ? 0.02 : -0.02;
                  const [px, py] = [-s, c];
                  facing2(t, [
                    v(c * 0.24 + px * 0.08, s * 0.24 + py * 0.08, k),
                    v(c * 0.4 + px * 0.1, s * 0.4 + py * 0.1, k - 0.04),
                    v(c * 0.56, s * 0.56, k),
                    v(c * 0.4 - px * 0.1, s * 0.4 - py * 0.1, k - 0.04),
                    v(c * 0.24 - px * 0.08, s * 0.24 - py * 0.08, k),
                  ]);
                }),
              { gloss: 0.4, glow: 0.35 },
            );
            m.part('bulb', (t) => plate(t, 0, 0, -0.06, 0.27, 0.12, 18), { glow: 1, casts: false });
            asleep(m, 0.03, -0.135, 0.1, 0.045);
            smile(m, 0, -0.07, -0.135, 0.13, 0.013);
          });
        });
        m.lamp([0, o.h - 0.1, -0.7], 'bulb', o.power, 5.5);
      },
    );
  },
});

/** Petals underfoot, swept into stripes by someone with time on their hands. */
export const petals = piece({
  id: 'in_i011_3_petals',
  name: 'Petal carpet',
  shelf: 'rugs',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 2.2, 1, 4, 0.1), n: count('Stripes', 6, 2, 8) },
  build(o, m) {
    // Half a rainbow, lying down.
    for (let i = 0; i < o.n; i++) {
      const [a, b] = [o.r * (1 - i * 0.11), o.r * (1 - (i + 1) * 0.11)];
      m.part(
        RAINBOW[i]!,
        (t) => {
          const n = 26;
          for (let k = 0; k < n; k++) {
            const at = (q: number, r: number): P2 =>
              p(cos((q / n) * (TAU / 2)) * r, sin((q / n) * (TAU / 2)) * r);
            patch(t, [at(k, a), at(k + 1, a), at(k + 1, b), at(k, b)], 0.006);
          }
          for (let k = 0; k < 7; k++) {
            const q = speck(k, i) * (TAU / 2);
            const r = (a + b) / 2;
            egg(t, cos(q) * r, 0.015, sin(q) * r, 0.07, 0.018, 0.045, 6, 3);
          }
        },
        { gloss: 0.1, casts: false },
      );
    }
  },
});

/** The packing bench: tissue, ribbon, and a snail who does the stamps. */
export const bench = piece({
  id: 'in_i011_3_bench',
  name: 'Packing bench',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 2.1, 1.2, 3.5, 0.1) },
  build(o, m) {
    m.part(
      'coral',
      (t) => {
        bx(t, 0, 0.72, 0, o.w, 0.1, 0.8, 0.03);
        for (const s of SIDES)
          for (const z of SIDES) bx(t, s * (o.w / 2 - 0.12), 0, z * 0.28, 0.12, 0.73, 0.12, 0.02);
        bx(t, 0, 0.2, 0, o.w - 0.2, 0.06, 0.6, 0.02);
      },
      satin,
    );
    const cs = ['tomato', 'sunflower', 'pool', 'mauve'];
    for (const [i, c] of cs.entries())
      m.part(
        c,
        (t) => {
          const x = -o.w / 2 + 0.3 + i * 0.27;
          loop(t, x, 0.4, 0.05 * (i % 2), 0.13, 0.05, 14, 5);
        },
        satin,
      );
    // One bunch, half wrapped.
    m.at({ at: [-0.42, 0.92, 0], tip: 78, deg: 8 }, () => {
      const [head, eye]: Tris[] = [[], []];
      for (let k = 0; k < 7; k++)
        bloom(
          head,
          eye,
          cos(k * 2.4) * 0.15 * (k ? 1 : 0),
          0.42 + speck(k, 2) * 0.1,
          sin(k * 2.4) * 0.12,
          0.12,
          0,
        );
      m.part('flamingo', (t) => t.push(...head), satin);
      m.part('sunflower', (t) => t.push(...eye));
      m.part(
        'paper',
        (t) => lathe(t, [p(0.05, -0.3), p(0.1, -0.05), p(0.25, 0.32), p(0.22, 0.32), p(0, 0.05)], 12),
        matt,
      );
    });
    m.toy(
      {
        name: 'snail',
        kind: 'once',
        secs: 2.4,
        sound: 'thump',
        says: [
          'First class. It’ll be there by spring.',
          'Stamp. (Rest.) Stamp.',
          'He does the post round too. Yesterday’s.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.8 }, () =>
          m.at({ at: [0.55, 0.82, -0.05], deg: 40, scale: 1.25 }, () => {
            m.part(
              'biscuit',
              (t) => {
                pipe(
                  t,
                  [v(0, 0.04, 0.24), v(0, 0.05, 0), v(0, 0.08, -0.16), v(0, 0.24, -0.22)],
                  [0.02, 0.07, 0.07, 0.06],
                  8,
                );
                for (const s of SIDES) rod(t, v(s * 0.03, 0.26, -0.22), v(s * 0.06, 0.38, -0.25), 0.014, 4);
              },
              satin,
            );
            m.part('plum', (t) => {
              for (const s of SIDES) board(t, round(14, 0.16, 0, 0), s * 0.03, 0.05, 0.02);
            });
            m.at({ at: [0, 0.22, 0.05], deg: 90 }, () => {
              m.part(
                'mauve',
                (t) => {
                  board(t, round(16, 0.18), -0.08, 0.16, 0.05);
                },
                satin,
              );
              m.part('snow', (t) => {
                const q = Array.from({ length: 15 }, (_, i) =>
                  v(cos(i * 0.75) * (0.02 + i * 0.0095), sin(i * 0.75) * (0.02 + i * 0.0095), -0.09),
                );
                pipe(t, q, 0.012, 4);
              });
            });
            eyes(m, 0, 0.4, -0.255, 0.06, 0.035);
            m.part('navy', (t) => {
              lathe(t, [p(0.075, 0.27), p(0.085, 0.3), p(0.06, 0.34), p(0, 0.35)], 10, 0, -0.21);
            });
          }),
        );
        appears(m, [0.2, 0.83, -0.25], () =>
          m.part(
            'tomato',
            (t) => {
              patch(
                t,
                star(8, 0.12, 0.085).map(([x, z]) => p(x + 0.2, z - 0.25)),
                0.835,
              );
            },
            flat,
          ),
        );
      },
    );
    m.solid(-o.w / 2, o.w / 2, -0.4, 0.4, 0.85);
    m.place([-0.4, 0, 0.72], 'work', 'work', 0);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I011-3',
  name: 'Flower farm',
  w: 10.2,
  d: 6.4,
  h: 3.5,
  floor: 'boards',
  paper: 'planks',
  dim: 0.15,
  paint: {
    floor: 'linen',
    floor2: 'shell',
    wall: 'coral',
    wall2: 'rose',
    trim: 'snow',
    wood: 'plum',
    one: 'coral',
    two: 'teal',
    three: 'sunflower',
  },
  says: [
    'Achoo. It’s the job. Achoo.',
    'The bee’s here. Look busy.',
    'Roses are red. Aisle one.',
    'Has anyone seen Pam? She was carrying a bunch.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.5, w: 2, h: 2.6, style: 'barn', c: 'teal' },
    { kind: 'window', wall: 'front', along: -3, w: 1.6, h: 1.4, up: 1 },
    { kind: 'window', wall: 'back', along: -3.0, w: 1.5, h: 1.5, up: 1.45, top: 'arch' },
    { kind: 'window', wall: 'left', along: -0.9, w: 1.6, h: 1.6, up: 1.05, top: 'arch' },
    { kind: 'window', wall: 'right', along: 0.5, w: 1.6, h: 1.4, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i011_3_stand', wall: ['back', 0.55], o: { n: 7, rows: 3 } },
    { p: 'in_i011_3_petals', at: [0.3, 0, -1.95], o: { r: 2.35 } },
    { p: 'in_i011_3_bunch', at: [-3.25, 0, -0.35], deg: -20 },
    { p: 'in_i011_3_bee', at: [0.2, 0, -0.95], deg: 4, o: { s: 1.05 } },
    { p: 'in_i011_3_bench', at: [3.35, 0, -0.3], deg: 38 },
    { p: 'in_i011_3_sun', at: [3.75, 0, 2.3], deg: 18, o: { h: 2.5 } },
    { p: 'in_i011_3_sun', at: [-4.35, 0, 2.3], deg: -24, o: { h: 2.05, power: 1 } },
    { p: 'in_pegs', wall: ['left', 1.6, 1.35], o: { n: 3, of: 'aprons', boots: true } },
    { p: 'in_trolley', at: [-4.3, 0, -2.4], deg: 24, o: { skin: 'teal' } },
    { p: 'in_pendant', at: [0.3, 0, -1.2], o: { skin: 'sunflower', drop: 0.7, kind: 'ball', power: 0.9 } },
  ],
};
export default room;
