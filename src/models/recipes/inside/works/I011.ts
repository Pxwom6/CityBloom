import { count, piece, size, skin } from '../../../../inside/furniture';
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
  v,
  type V3,
} from '../../../../inside/shapes';
import { speck } from '../../../../inside/shell';
import {
  appears,
  around,
  asleep,
  bow,
  bx,
  disc,
  egg,
  eyes,
  facing2,
  flat,
  folk,
  glass,
  loop,
  matt,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  smile,
  splat,
  squiggle,
  TAU,
} from './_shed';

/** The dairy: the cow has the good chair and the paper, and the milk goes the long way round. */

/** A cow, sitting down with the paper. */
export const cow = piece({
  id: 'in_i011_cow',
  name: 'Cow with the paper',
  shelf: 'pets',
  zero: 'middle',
  params: { chair: skin('tomato', 'Chair') },
  build(o, m) {
    m.part(
      o.chair,
      (t) => {
        bx(t, 0, 0.12, 0, 1.55, 0.42, 1.25, 0.12);
        bx(t, 0, 0.3, 0.55, 1.6, 1.65, 0.32, 0.15);
        for (const s of SIDES) {
          bx(t, s * 0.78, 0.2, -0.02, 0.3, 0.72, 1.2, 0.13);
          egg(t, s * 0.68, 1.75, 0.5, 0.2, 0.32, 0.22, 9, 6);
        }
      },
      matt,
    );
    m.part(
      'gold',
      (t) => {
        for (const s of SIDES) {
          for (const z of [-0.5, 0.55]) drum(t, s * 0.68, z, 0, 0.13, 0.055, 8, 0.01);
          ball(t, s * 0.79, 0.62, -0.63, 0.05, 1, 7, 4);
        }
      },
      shiny,
    );
    m.toy(
      {
        name: 'cow',
        kind: 'once',
        secs: 2.8,
        sound: 'moo',
        says: [
          '“Moo.” (She’s doing the crossword.)',
          '“Do you mind? I’m working.”',
          '“Page five. Grass is up.”',
        ],
      },
      () => {
        m.part(
          'snow',
          (t) => {
            egg(t, 0, 0.98, 0.14, 0.5, 0.56, 0.4, 14, 8);
            for (const s of SIDES) {
              pipe(
                t,
                [v(s * 0.25, 0.68, -0.05), v(s * 0.3, 0.72, -0.6), v(s * 0.3, 0.3, -0.78)],
                [0.2, 0.17, 0.12],
                8,
              );
              pipe(
                t,
                [v(s * 0.42, 1.3, 0.05), v(s * 0.62, 1.05, -0.2), v(s * 0.46, 1.06, -0.55)],
                [0.13, 0.11, 0.09],
                7,
              );
            }
          },
          { gloss: 0.2 },
        );
        m.part(
          'ink',
          (t) => {
            egg(t, 0.3, 1.1, -0.06, 0.2, 0.24, 0.2, 9, 6);
            egg(t, -0.32, 0.8, 0.0, 0.17, 0.15, 0.24, 9, 6);
            for (const s of SIDES) {
              lathe(t, [p(0, 0.04), p(0.14, 0.04), p(0.13, 0.2), p(0, 0.22)], 9, s * 0.3, -0.8);
              ball(t, s * 0.45, 1.06, -0.58, 0.09, 1, 7, 4);
            }
          },
          { gloss: 0.4 },
        );
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.45, 0.05], by: 0.12, every: 1.1 }, () => {
          m.at({ at: [0, 1.72, -0.05] }, () => {
            m.part('snow', (t) => egg(t, 0, 0, 0, 0.29, 0.31, 0.28, 13, 8), { gloss: 0.2 });
            m.part(
              'ink',
              (t) => {
                egg(t, 0.17, 0.08, -0.12, 0.15, 0.18, 0.14, 9, 6);
                for (const s of SIDES) egg(t, s * 0.4, 0.1, 0.03, 0.16, 0.075, 0.09, 8, 5);
              },
              { gloss: 0.2 },
            );
            m.part('icing', (t) => egg(t, 0, -0.14, -0.21, 0.22, 0.16, 0.17, 12, 6), satin);
            m.part('wine', (t) => {
              for (const s of SIDES) egg(t, s * 0.08, -0.09, -0.365, 0.03, 0.022, 0.02, 6, 3);
            });
            m.part(
              'bread',
              (t) => {
                for (const s of SIDES)
                  pipe(
                    t,
                    bend([s * 0.17, 0.24, 0], [s * 0.34, 0.32, 0], [s * 0.32, 0.47, 0], 4),
                    [0.055, 0.05, 0.035, 0.012],
                    7,
                  );
              },
              shiny,
            );
            eyes(m, 0, 0.08, -0.26, 0.115, 0.055);
            m.part(
              'gold',
              (t) => {
                for (const s of SIDES) loop(t, s * 0.115, 0.0, -0.33, 0.085, 0.013, 14, 4);
                rod(t, v(-0.035, 0.0, -0.345), v(0.035, 0.0, -0.345), 0.012, 4);
              },
              shiny,
            );
          });
        });
        // The paper.
        for (const s of SIDES)
          m.part(
            'paper',
            (t) =>
              facing2(t, [
                v(0, 0.86, -0.72),
                v(s * 0.52, 0.88, -0.6),
                v(s * 0.5, 1.42, -0.52),
                v(0, 1.4, -0.64),
              ]),
            matt,
          );
        m.part(
          'slate',
          (t) => {
            for (const s of SIDES)
              for (let i = 0; i < 6; i++) {
                const y = 0.94 + i * 0.07;
                if (s < 0 && i > 2) continue;
                facing2(t, [
                  v(s * 0.06, y, -0.72 + (y - 0.86) * 0.15),
                  v(s * 0.44, y + 0.01, -0.63 + (y - 0.86) * 0.15),
                  v(s * 0.44, y + 0.035, -0.63 + (y - 0.86) * 0.15),
                  v(s * 0.06, y + 0.025, -0.72 + (y - 0.86) * 0.15),
                ]);
              }
          },
          flat,
        );
        m.part(
          'meadow',
          (t) =>
            facing2(t, [
              v(-0.07, 1.16, -0.695),
              v(-0.42, 1.18, -0.615),
              v(-0.41, 1.36, -0.585),
              v(-0.07, 1.34, -0.665),
            ]),
          flat,
        );
      },
    );
  },
});

/** The glass pipe: along the wall, down, round the corner, up, and back for another look. */
export const pipes = piece({
  id: 'in_i011_pipes',
  name: 'Glass milk pipe',
  shelf: 'work',
  zero: 'wall',
  params: {
    w: size('Along', 6, 2, 10, 0.1),
    side: size('Down the side wall', 3, 0, 6, 0.1),
    h: size('How high', 2.9, 1.5, 4, 0.1),
  },
  build(o, m) {
    const [x0, x1, h] = [-o.w / 2, o.w / 2, o.h];
    // (From the cow's end, −x, to the bottle's, +x, with a loop-the-loop on the way.)
    const way: V3[] = [v(x0, 0.95, -0.35), v(x0, h, -0.35)];
    const [cx, cy, r] = [x0 + o.w * 0.42, h - 0.62, 0.62];
    way.push(v(cx, h, -0.35));
    for (let i = 1; i <= 12; i++)
      way.push(v(cx - sin((i / 12) * TAU) * -r, cy + cos((i / 12) * TAU) * r, -0.35 - i * 0.02));
    way.push(v(x1, h, -0.59), v(x1, h - 0.5, -0.59));
    m.part('ice', (t) => pipe(t, way, 0.11, 9), { clear: true, gloss: 1, casts: false });
    m.part('milk', (t) => pipe(t, way, 0.066, 7), { gloss: 1, glow: 0.25, casts: false });
    m.part(
      'chrome',
      (t) => {
        for (const [x, y] of [
          [x0, 1.5],
          [x0, 2.3],
        ] as const)
          drum(t, x, -0.35, y, y + 0.07, 0.135, 10, 0.01);
        for (const x of [x0 + o.w * 0.15, x0 + o.w * 0.28, x0 + o.w * 0.72, x0 + o.w * 0.88]) {
          plate(t, x, h, x > cx ? -0.56 : -0.31, 0.135, 0.07, 10);
          rod(t, v(x, h, x > cx ? -0.58 : -0.33), v(x, h, 0), 0.025, 4);
        }
      },
      shiny,
    );
    m.toy(
      {
        name: 'milk pipe',
        kind: 'once',
        secs: 5,
        sound: 'glug',
        says: [
          'Here it comes! Round the bend!',
          'Loop the loop! Now it’s a milkshake.',
          'Strawberry’s on Tuesdays.',
          'Glug glug glug glug glug.',
        ],
      },
      () => {
        appears(m, [x0, h, -0.35], () => {
          for (let i = 0; i + 1 < way.length; i++) {
            const [a, b] = [way[i]!, way[i + 1]!];
            const l = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]));
            const n = Math.max(1, Math.round(l / 0.55));
            for (let k = 0; k < n; k++) {
              const q = k / n;
              const at = v(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q);
              m.move(
                {
                  k: 'ride',
                  way: [(b[0] - a[0]) / n, (b[1] - a[1]) / n, (b[2] - a[2]) / n],
                  every: 0.35,
                  phase: 0,
                },
                () =>
                  m.part('neonpink', (t) => ball(t, at[0], at[1], at[2], 0.092, 1.1, 8, 5), {
                    gloss: 1,
                    glow: 0.15,
                  }),
              );
            }
          }
        });
      },
    );
  },
});

/** A bottle as tall as the door, and the cat who has moved in next to it. */
export const bottle = piece({
  id: 'in_i011_bottle',
  name: 'Today’s bottle',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 2.3, 1, 3, 0.05) },
  build(o, m) {
    m.at({ scale: o.h / 2.3 }, () => {
      m.toy(
        {
          name: 'bottle',
          sound: 'fridge',
          dusk: true,
          says: ['It glows. That’s how fresh it is.', 'Night light and breakfast.'],
        },
        () => {
          m.part(
            'milk',
            (t) =>
              lathe(
                t,
                [
                  p(0, 0.06),
                  p(0.56, 0.06),
                  p(0.6, 0.12),
                  p(0.6, 1.2),
                  p(0.5, 1.5),
                  p(0.34, 1.72),
                  p(0, 1.72),
                ],
                22,
              ),
            { gloss: 0.9, glow: 0.5 },
          );
          m.lamp([0, 1.2, -0.9], 'bulb', 1.2, 5);
        },
      );
      m.part(
        'ice',
        (t) => {
          lathe(
            t,
            [
              p(0.62, 0.02),
              p(0.66, 0.1),
              p(0.66, 1.24),
              p(0.55, 1.55),
              p(0.36, 1.78),
              p(0.34, 2.0),
              p(0.4, 2.06),
              p(0.4, 2.14),
            ],
            22,
          );
        },
        glass,
      );
      m.part(
        'tomato',
        (t) => {
          lathe(t, [p(0.41, 2.08), p(0.43, 2.12), p(0.38, 2.22), p(0, 2.27)], 18);
          for (let i = 0; i < 5; i++)
            board(t, round(9, 0.075, -0.24 + i * 0.12, 0.72 + (i % 2) * 0.07), -0.69, 0.03);
        },
        shiny,
      );
    });
    // The cat, face against the glass.
    m.toy(
      {
        name: 'cat',
        kind: 'once',
        secs: 2.6,
        sound: 'meow',
        says: [
          'He’s not ALLOWED it. He just likes to be near.',
          'Lick. That’s glass, mate.',
          'He’s guarding it. With his tongue.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, -1.0], by: 0.06, every: 0.6 }, () =>
          m.at({ at: [0.12, 0, -0.98], deg: 180, scale: 0.92 }, () =>
            folk(m, { c: 'ginger', belly: 'snow', ear: 'cat', arms: 'up', tail: 'long' }),
          ),
        ),
    );
  },
});

/** Cheeses, each with a name and a pillow. */
export const cheeses = piece({
  id: 'in_i011_cheeses',
  name: 'Cheeses with names',
  shelf: 'show',
  zero: 'back',
  params: { n: count('How many on a shelf', 3, 1, 5), rows: count('Shelves', 3, 1, 4) },
  build(o, m) {
    const w = o.n * 0.78 + 0.15;
    m.part('terracotta', (t) => {
      for (const s of SIDES) bx(t, (s * w) / 2, 0, -0.3, 0.09, o.rows * 0.72 + 0.12, 0.6, 0.02);
      for (let j = 0; j <= o.rows; j++)
        bx(t, 0, 0.1 + j * 0.72 - (j === o.rows ? 0.05 : 0), -0.3, w, 0.07, 0.6, 0.02);
    });
    const cs = ['cheese', 'marigold', 'milk', 'tomato', 'butter', 'crust', 'cheese', 'milk', 'marigold'];
    const says = [
      'Brenda. She’s mature.',
      'Colin. A bit crumbly before ten.',
      'This is Susan. Susan’s mild.',
      'Big Dave. Don’t open Big Dave.',
      'Little Pat. Soft as anything.',
      'Morris. He’s from abroad.',
      'Trevor’s full of holes. Lovely manners.',
      'Joan. Blue, but coping.',
      'Nobody’s talked to Keith since Easter.',
    ];
    for (let j = 0; j < o.rows; j++)
      for (let i = 0; i < o.n; i++) {
        const k = (j * o.n + i) % 9;
        const [x, y] = [-w / 2 + 0.465 + i * 0.78, 0.17 + j * 0.72];
        m.toy(
          { name: 'cheese', kind: 'once', secs: 1.8, sound: k === 3 ? 'honk' : 'squeak', says: [says[k]!] },
          () =>
            m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.6 }, () => {
              m.part(
                cs[k]!,
                (t) =>
                  k % 3 === 2
                    ? egg(t, x, y + 0.24, -0.32, 0.29, 0.25, 0.24, 13, 7)
                    : m.at({}, () => board(t, round(16, 0.27, x, y + 0.27), -0.52, 0.36, 0.05)),
                satin,
              );
              m.at({ at: [x, y + 0.26, k % 3 === 2 ? -0.55 : -0.53] }, () => {
                if (k % 4 === 1) asleep(m, 0.03, 0, 0.09, 0.04);
                else eyes(m, 0, 0.04, 0, 0.085, 0.035);
                smile(m, 0, -0.06, -0.012, 0.1, 0.011);
              });
              if (k === 6)
                m.part(
                  'crust',
                  (t) => {
                    for (const [a, b, r] of [
                      [0.16, 0.38, 0.05],
                      [-0.17, 0.12, 0.045],
                      [0.12, 0.1, 0.035],
                    ] as const)
                      board(t, round(9, r, x + a, y + b), -0.525, 0.02);
                  },
                  flat,
                );
              m.part('snow', (t) =>
                board(
                  t,
                  [p(x - 0.13, y + 0.0), p(x + 0.13, y + 0.0), p(x + 0.13, y + 0.1), p(x - 0.13, y + 0.1)],
                  -0.6,
                  0.02,
                  0.01,
                ),
              );
              m.part('ink', (t) => squiggle(t, x - 0.09, x + 0.09, y + 0.05, -0.604, 0.014, k));
            }),
        );
      }
  },
});

/** Her, as a calf, in oils. */
export const portrait = piece({
  id: 'in_i011_portrait',
  name: 'Portrait as a calf',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 1, 0.6, 1.8, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'gold',
        (t) => {
          board(t, round(22, 0.6, 0, 0.7, 1.2), -0.09, 0.09, 0.03);
          around(14, (c, s) => ball(t, c * 0.6, 0.7 + s * 0.72, -0.07, 0.055, 1, 6, 4));
        },
        shiny,
      );
      m.part('verdigris', (t) => board(t, round(22, 0.5, 0, 0.7, 1.2), -0.1, 0.02), satin);
      m.toy(
        {
          name: 'portrait',
          kind: 'once',
          secs: 2.2,
          sound: 'cluck',
          says: [
            'Her as a calf. She was in all the magazines.',
            'It’s in oils. Well, butter.',
            'The eyes follow you. So does she, at lunchtime.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.6, 0], by: 0.12, every: 0.5 }, () =>
            m.at({ at: [0, 0.72, -0.13], scale: 0.92 }, () => {
              m.part('snow', (t) => {
                egg(t, 0, -0.45, 0.02, 0.32, 0.22, 0.04, 12, 5);
                egg(t, 0, 0.06, 0, 0.23, 0.26, 0.08, 12, 7);
              });
              m.part('ink', (t) => {
                egg(t, -0.12, 0.14, -0.035, 0.11, 0.13, 0.055, 9, 5);
                for (const s of SIDES) egg(t, s * 0.31, 0.13, 0, 0.13, 0.06, 0.03, 8, 4);
              });
              m.part('icing', (t) => egg(t, 0, -0.09, -0.06, 0.16, 0.11, 0.06, 10, 5));
              eyes(m, 0, 0.1, -0.09, 0.09, 0.05);
              m.at({ at: [0.03, 0.33, -0.04] }, () => bow(m, 'tomato', 0.17, 0.2));
            }),
          ),
      );
    });
  },
});

/** The milking stool. It has retired: it's mostly for visitors. */
export const stool = piece({
  id: 'in_i011_stool',
  name: 'Milking stool and pail',
  shelf: 'seats',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'larch',
      (t) => {
        drum(t, 0, 0, 0.36, 0.44, 0.25, 14, 0.03);
        around(3, (c, s) => rod(t, v(c * 0.13, 0.37, s * 0.13), v(c * 0.22, 0, s * 0.22), 0.035, 6));
      },
      satin,
    );
    m.part(
      'chrome',
      (t) => {
        lathe(
          t,
          [p(0, 0), p(0.17, 0), p(0.23, 0.36), p(0.21, 0.36), p(0.2, 0.28), p(0, 0.28)],
          14,
          0.52,
          -0.1,
        );
        pipe(t, bend([0.3, 0.35, -0.1], [0.52, 0.72, -0.1], [0.74, 0.35, -0.1], 6), 0.013, 4);
      },
      shiny,
    );
    m.part('milk', (t) => disc(t, 0.52, 0.3, -0.1, 0.2, 14), shiny);
    m.place([0, 0.44, 0], 'rest', 'sit', 0);
  },
});

/** Patches: hers, all over the floor or the wall. */
export const patches = piece({
  id: 'in_i011_patches',
  name: 'Cow patches',
  shelf: 'rugs',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 6, 1, 12, 0.5),
    d: size('Depth', 4, 1, 8, 0.5),
    n: count('How many', 7, 1, 16),
    seed: count('Whose', 1, 1, 9),
  },
  build(o, m) {
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < o.n; i++)
          splat(
            t,
            ((((i * 5) % o.n) + 0.5) / o.n - 0.5) * o.w,
            0.006,
            (speck(i, o.seed) - 0.5) * o.d,
            0.32 + speck(i, o.seed + 3) * 0.42,
            i + o.seed,
          );
      },
      { crease: 0, casts: false, gloss: 0.5 },
    );
  },
});

/** The same, on a wall. */
export const wallpatches = piece({
  id: 'in_i011_wallpatches',
  name: 'Cow patches, wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 6, 1, 12, 0.5),
    h: size('Height', 3, 1, 5, 0.1),
    n: count('How many', 7, 1, 16),
    seed: count('Whose', 1, 1, 9),
  },
  build(o, m) {
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const [x, y, r] = [
            ((((i * 5) % o.n) + 0.5) / o.n - 0.5) * o.w,
            0.55 + speck(i, o.seed) * (o.h - 1.1),
            0.28 + speck(i, o.seed + 3) * 0.3,
          ];
          const q = Array.from({ length: 14 }, (_, k) => {
            const a = (k / 14) * TAU;
            const e = r * (0.8 + 0.28 * sin(a * 3 + i) + 0.12 * cos(a * 2 + i * 2));
            return v(x + cos(a) * e * 1.25, y + sin(a) * e, -0.008);
          });
          facing(t, q, [0, 0, -1]);
        }
      },
      { crease: 0, casts: false, gloss: 0.4 },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I011',
  name: 'Dairy',
  w: 10.2,
  d: 6.4,
  h: 3.6,
  floor: 'tiles',
  paper: 'plain',
  dim: 0.12,
  paint: {
    floor: 'snow',
    floor2: 'ivory',
    wall: 'snow',
    wall2: 'cream',
    trim: 'terracotta',
    wood: 'terracotta',
    one: 'tomato',
    two: 'lagoon',
    three: 'sunflower',
  },
  says: [
    'She does an hour, then the crossword.',
    'Don’t cry. It happens. That’s what the mop’s for.',
    'Say good morning to the cheeses.',
    'Everything here’s semi-skimmed but the boss.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1.2, w: 2, h: 2.6, style: 'barn', c: 'tomato' },
    { kind: 'window', wall: 'front', along: -2.6, w: 1.6, h: 1.4, up: 1.1 },
    { kind: 'window', wall: 'left', along: -1.4, w: 1.5, h: 1.5, up: 1.2 },
    { kind: 'window', wall: 'right', along: 0.7, w: 1.5, h: 1.4, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i011_patches', at: [0, 0, -0.6], o: { w: 8.8, d: 4.2, n: 9, seed: 2 } },
    { p: 'in_i011_wallpatches', wall: ['back', 0], o: { w: 9.6, h: 3.6, n: 9, seed: 4 } },
    { p: 'in_i011_wallpatches', wall: ['left', 1.9], o: { w: 2.4, h: 3.6, n: 3, seed: 5 } },
    { p: 'in_i011_cow', at: [-0.35, 0, 0.55], deg: 6, o: { chair: 'tomato' } },
    { p: 'in_i011_pipes', wall: ['back', -1.35], o: { w: 4.6, h: 3.2 } },
    { p: 'in_i011_bottle', at: [3.6, 0, 2.2], deg: 12, o: { h: 2.2 } },
    { p: 'in_i011_cheeses', wall: ['back', 3.55], o: { n: 3, rows: 3 } },
    { p: 'in_i011_portrait', wall: ['left', 1.0, 1.15], o: { s: 0.95 } },
    {
      p: 'in_rug',
      at: [-0.35, 0, -0.1],
      o: { w: 2.7, d: 2.4, round: true, kind: 'rings', a: 'lagoon', b: 'snow' },
    },
    { p: 'in_pallet', at: [-4.2, 0, -1.9], deg: 12, o: { n: 5, of: 'milk', skin: 'lagoon' } },
    { p: 'in_vat', at: [3.95, 0, -0.35], o: { r: 0.62, h: 0.95, skin: 'copper', of: 'milk' } },
    { p: 'in_i011_stool', at: [1.25, 0, -0.55], deg: 60 },
    { p: 'in_pendant', at: [-3.3, 0, 0.6], o: { skin: 'sunflower', drop: 1.0, kind: 'ball' } },
    { p: 'in_pendant', at: [0.6, 0, -1.2], o: { skin: 'sunflower', drop: 0.7, kind: 'ball' } },
    { p: 'in_doormat', at: [1.2, 0, -2.8], o: { w: 1.6 } },
  ],
};
export default room;
