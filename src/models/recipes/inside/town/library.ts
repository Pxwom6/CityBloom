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
  sin,
  soft,
  star,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import {
  TAU,
  appears,
  around,
  bx,
  chip,
  egg,
  facing2,
  flat,
  glasses,
  lit,
  matt,
  mouse,
  rod,
  satin,
  shiny,
} from './_out';

/** Between the pages. Somebody has read all of it, and he started from the inside. */

const COVERS = ['tomato', 'teal', 'sunflower', 'navy', 'coral', 'plum', 'leaf'] as const;

/** Books as tall as the wall, and the worm that goes through the lot of them. */
export const spines = piece({
  id: 'in_library_spines',
  name: 'Giant books, with a worm',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: {
    n: { kind: 'count', name: 'Books', min: 3, max: 9, def: 6 },
    h: size('How tall', 2.9, 1.6, 4, 0.1),
  },
  build(o, m) {
    const wide = Array.from({ length: o.n }, (_, i) => 0.44 + ((i * 37) % 5) * 0.055);
    const gap = 0.13;
    const all = wide.reduce((a, b) => a + b + gap, -gap);
    const at: number[] = [];
    let x = -all / 2;
    for (const w of wide) {
      at.push(x + w / 2);
      x += w + gap;
    }
    const tall = (i: number) => o.h * (0.86 + (((i * 53) % 7) / 7) * 0.16);
    const hole = o.h * 0.5;
    wide.forEach((w, i) => {
      const h = tall(i);
      const c = COVERS[i % 7]!;
      m.part(
        c,
        (t) => {
          // The spine is round, the boards are not.
          const line: P2[] = [
            p(-w / 2, 0),
            p(-w / 2, -0.52),
            ...Array.from({ length: 7 }, (_, j) =>
              p(-w / 2 + (w * j) / 6, -0.52 - 0.1 * sin((j / 6) * Math.PI)),
            ),
            p(w / 2, -0.52),
            p(w / 2, 0),
          ];
          for (let j = 0; j + 1 < line.length; j++) {
            const [a, b] = [line[j]!, line[j + 1]!];
            facing(
              t,
              [
                v(at[i]! + a[0], 0, a[1]),
                v(at[i]! + b[0], 0, b[1]),
                v(at[i]! + b[0], h, b[1]),
                v(at[i]! + a[0], h, a[1]),
              ],
              [a[0] + b[0], 0, -0.3],
            );
          }
          facing(
            t,
            line.map(([a, z]) => v(at[i]! + a, h - 0.05, z)),
            [0, 1, 0],
          );
        },
        { gloss: 0.5, crease: 40 },
      );
      m.part('paper', (t) => bx(t, at[i]!, h - 0.06, -0.25, w - 0.09, 0.035, 0.46, 0.005), matt);
      m.part(
        'gold',
        (t) => {
          for (const y of [0.12, 0.19, 0.82, 0.89]) {
            for (let j = 0; j < 6; j++) {
              const z = (k: number) => -0.525 - 0.1 * sin((k / 6) * Math.PI);
              const q = (k: number, yy: number): V3 => [at[i]! - w / 2 + (w * k) / 6, yy, z(k)];
              facing(
                t,
                [q(j, h * y), q(j + 1, h * y), q(j + 1, h * y + 0.045), q(j, h * y + 0.045)],
                [0, 0, -1],
              );
            }
          }
          const y = h * 0.7;
          if (i % 3 === 0) board(t, star(5, 0.12, 0.055, at[i]!, y), -0.622, 0.02);
          else if (i % 3 === 1)
            for (const k of [0, 1, 2])
              chip(t, at[i]!, y - 0.08 + k * 0.08, -0.632, w * (0.6 - k * 0.12), 0.035);
          else
            board(
              t,
              [p(at[i]!, y - 0.12), p(at[i]! + 0.09, y), p(at[i]!, y + 0.12), p(at[i]! - 0.09, y)],
              -0.622,
              0.02,
            );
        },
        shiny,
      );
    });
    // He goes in at one end, and he is not out of the other yet.
    m.toy(
      {
        name: 'bookworm',
        kind: 'once',
        secs: 2.6,
        sound: 'scratch',
        says: [
          'Crunch. “Ooh, a twist.”',
          '“I’ve been right through it. Twice, on the way back.”',
          '“Don’t tell me the end. I am the end.”',
          '“Chapter nine was a bit dry.”',
          '“I like a big book.” Burp.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0.1, 0, 0], every: 1.3 }, () => {
          m.part(
            'lime',
            (t) => {
              for (let i = 0; i + 1 < o.n; i++) {
                const g = at[i]! + wide[i]! / 2 + gap / 2;
                egg(t, g, hole, -0.4, 0.12, 0.15, 0.15, 9, 6);
              }
              const e = all / 2;
              // Tail, at the far end.
              pipe(
                t,
                [v(-e + 0.1, hole, -0.34), v(-e - 0.1, hole + 0.03, -0.36), v(-e - 0.24, hole + 0.13, -0.38)],
                [0.14, 0.12, 0.03],
                9,
              );
              pipe(
                t,
                bend(
                  [-e + 0.1, hole, -0.34],
                  [-e - 0.34, hole - 0.02, -0.4],
                  [-e - 0.34, hole + 0.34, -0.52],
                  5,
                ),
                [0.15, 0.155, 0.155, 0.15, 0.145, 0.14],
                11,
              );
            },
            satin,
          );
          m.part(
            'leaf',
            (t) => {
              const e = all / 2;
              for (const [px, py, pz, r] of [
                [e + 0.1, hole - 0.01, -0.37, 0.176],
                [e + 0.27, hole + 0.03, -0.43, 0.188],
              ] as const)
                egg(t, px, py, pz, 0.03, r, r, 11, 7);
            },
            satin,
          );
          m.at({ at: [all / 2 + 0.42, hole + 0.5, -0.64], deg: -48, scale: 1.5 }, () => {
            m.part('lime', (t) => ball(t, 0, 0, 0, 0.21, 1, 14, 9), satin);
            m.part(
              'coral',
              (t) => {
                for (const s of [-1, 1]) egg(t, s * 0.13, -0.05, -0.15, 0.045, 0.03, 0.03, 7, 4);
              },
              matt,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.078, 0.035, -0.19, 0.025, 1.2, 7, 5);
                pipe(t, [v(-0.06, -0.07, -0.2), v(0, -0.1, -0.2), v(0.06, -0.07, -0.2)], 0.01, 4);
                for (const s of [-1, 1]) pipe(t, [v(s * 0.07, 0.18, 0), v(s * 0.1, 0.32, -0.03)], 0.012, 4);
              },
              shiny,
            );
            m.part(
              'coral',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.1, 0.34, -0.03, 0.035, 1, 7, 5);
              },
              satin,
            );
            m.at({ at: [0, 0.0, 0.0] }, () => glasses(m, 'navy'));
            // Lunch.
            m.part(
              'paper',
              (t) => {
                facing2(t, [
                  v(-0.02, -0.12, -0.23),
                  v(0.16, -0.16, -0.29),
                  v(0.22, -0.02, -0.3),
                  v(0.05, -0.05, -0.23),
                ]);
              },
              matt,
            );
          });
        });
        for (let i = 0; i < 5; i++)
          appears(m, [all / 2 + 0.42, hole + 0.2, -0.8], () =>
            m.part(
              'paper',
              (t) => {
                const [a, b] = [all / 2 + 0.42 + (i - 2) * 0.11, hole + 0.14 - (i % 3) * 0.12];
                facing2(t, [v(a, b, -0.78), v(a + 0.06, b + 0.02, -0.8), v(a + 0.03, b + 0.07, -0.79)]);
              },
              matt,
            ),
          );
      },
    );
    m.solid(-all / 2, all / 2, -0.62, 0, o.h);
  },
});

/** The bookcases, and the ladder that runs along them with somebody at the top going wheee. */
export const stacks = piece({
  id: 'in_library_stacks',
  name: 'Bookcase with a ladder on rails',
  shelf: 'storage',
  zero: 'back',
  solid: 'own',
  params: { w: size('How long', 4.4, 2.4, 7, 0.1), h: size('How high', 2.7, 1.8, 3.4, 0.1) },
  build(o, m) {
    const [k, h] = [o.w / 2, o.h];
    const rows = Math.round((h - 0.25) / 0.48);
    const up = (h - 0.25) / rows;
    const cols = Math.round(o.w / 1.1);
    const w = o.w / cols;
    m.part(
      'walnut',
      (t) => {
        bx(t, 0, 0, -0.02, o.w, h, 0.04, 0.005);
        for (let i = 0; i <= cols; i++) bx(t, -k + i * w, 0, -0.2, 0.07, h, 0.4, 0.012);
        for (let j = 0; j <= rows; j++) bx(t, 0, 0.1 + j * up, -0.2, o.w, 0.045, 0.38, 0.006);
        bx(t, 0, 0, -0.21, o.w + 0.04, 0.1, 0.42, 0.012);
        bx(t, 0, h - 0.02, -0.22, o.w + 0.14, 0.09, 0.48, 0.02);
      },
      satin,
    );
    // The books, as they are after people have been.
    const lots = new Map<string, [number, number, number, number, number][]>();
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        let x = -k + i * w + 0.07;
        const end = -k + (i + 1) * w - 0.06;
        let q = i * 7 + j * 13;
        while (x < end - 0.1) {
          q = (q * 29 + 17) % 101;
          const bw = 0.075 + (q % 5) * 0.018;
          if (x + bw > end) break;
          if (q % 9 === 4) {
            x += 0.12;
            continue;
          }
          const c = COVERS[q % 6]!;
          if (!lots.has(c)) lots.set(c, []);
          lots
            .get(c)!
            .push([
              x + bw / 2,
              0.145 + j * up,
              bw - 0.008,
              up * (0.62 + (q % 4) * 0.07),
              0.24 + (q % 3) * 0.03,
            ]);
          x += bw;
        }
      }
    for (const [c, list] of lots)
      m.part(
        c,
        (t) => {
          for (const [x, y, bw, bh, bd] of list) {
            const [a, b, z] = [x - bw / 2, x + bw / 2, -0.06 - bd];
            facing(t, [v(a, y, z), v(b, y, z), v(b, y + bh, z), v(a, y + bh, z)], [0, 0, -1]);
            facing(
              t,
              [v(a, y + bh, z), v(b, y + bh, z), v(b, y + bh, -0.05), v(a, y + bh, -0.05)],
              [0, 1, 0],
            );
            facing(t, [v(b, y, z), v(b, y, -0.05), v(b, y + bh, -0.05), v(b, y + bh, z)], [1, 0, 0]);
            facing(t, [v(a, y, z), v(a, y, -0.05), v(a, y + bh, -0.05), v(a, y + bh, z)], [-1, 0, 0]);
          }
        },
        { gloss: 0.4, crease: 0 },
      );
    const rail = h - 0.16;
    m.part(
      'brass',
      (t) => {
        rod(t, v(-k, rail, -0.47), v(k, rail, -0.47), 0.024, 6);
        for (let i = 0; i <= cols; i++)
          rod(
            t,
            v(-k + i * w * 0.98 + 0.02, rail, -0.38),
            v(-k + i * w * 0.98 + 0.02, rail, -0.47),
            0.018,
            5,
          );
      },
      shiny,
    );
    m.toy(
      {
        name: 'ladder',
        kind: 'once',
        secs: 3.2,
        sound: 'whee',
        says: [
          'Wheeeee! …Which one did you want?',
          'She’s been told. She’s been told in writing.',
          'A to Z in two seconds.',
          '“Wrong shelf! Oh well. Again!”',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [o.w - 1.3, 0, 0], every: 3.2 }, () => {
          const x = -k + 0.6;
          m.part(
            'larch',
            (t) => {
              for (const s of [-1, 1])
                rod(t, v(x + s * 0.24, 0.07, -1.0), v(x + s * 0.24, rail + 0.06, -0.5), 0.032, 6);
              for (let j = 0; j < 7; j++) {
                const u = (j + 0.7) / 7.4;
                rod(
                  t,
                  v(x - 0.24, 0.07 + u * rail, -1.0 + u * 0.5),
                  v(x + 0.24, 0.07 + u * rail, -1.0 + u * 0.5),
                  0.024,
                  6,
                );
              }
            },
            satin,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1])
                pipe(t, [v(x + s * 0.24 - 0.02, 0.07, -1.0), v(x + s * 0.24 + 0.02, 0.07, -1.0)], 0.07, 10);
            },
            satin,
          );
          m.at({ at: [x, rail * 0.73, -0.72], deg: 205, scale: 1.5 }, () => {
            mouse(m, 'biscuit');
            m.part(
              'tomato',
              (t) => {
                pipe(
                  t,
                  [
                    v(-0.09, 0.16, -0.02),
                    v(0, 0.15, -0.1),
                    v(0.09, 0.16, -0.02),
                    v(0, 0.16, 0.07),
                    v(-0.09, 0.16, -0.02),
                  ],
                  0.026,
                  5,
                );
                facing2(t, [v(0.05, 0.16, 0.06), v(0.1, 0.14, 0.07), v(0.3, 0.2, 0.12), v(0.27, 0.27, 0.12)]);
              },
              matt,
            );
          });
        });
      },
    );
    m.solid(-k, k, -0.44, 0, h);
    m.solid(-k + 0.3, -k + 0.9, -1.05, -0.44, 2.2);
    m.place([k * 0.35, 0, -0.95], 'learn', 'stand', 0);
  },
});

/** The librarian. She has the loudest Shh in the city: the lamps swing, and a page turns over by itself. */
export const owl = piece({
  id: 'in_library_owl',
  name: 'Librarian at her desk',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How long', 2.2, 1.6, 3.2, 0.1), skin: skin('navy') },
  build(o, m) {
    const k = o.w / 2;
    // The desk is a pile of three books, lying down.
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0, 0, o.w, 0.05, 0.9, 0.012);
        bx(t, 0, 0.26, 0, o.w, 0.05, 0.9, 0.012);
        soft(t, k - 0.1, k + 0.05, 0, 0.31, -0.45, 0.45, 0.05);
      },
      satin,
    );
    m.part(
      'tomato',
      (t) => {
        bx(t, -0.05, 0.31, 0, o.w - 0.1, 0.045, 0.84, 0.012);
        bx(t, -0.05, 0.54, 0, o.w - 0.1, 0.045, 0.84, 0.012);
        soft(t, -k - 0.07, -k + 0.08, 0.31, 0.585, -0.42, 0.42, 0.05);
      },
      satin,
    );
    m.part(
      'sunflower',
      (t) => {
        bx(t, 0, 0.585, 0, o.w + 0.1, 0.045, 0.94, 0.012);
        bx(t, 0, 0.8, 0, o.w + 0.1, 0.05, 0.94, 0.012);
        soft(t, k - 0.02, k + 0.1, 0.585, 0.85, -0.47, 0.47, 0.05);
      },
      satin,
    );
    m.part(
      'paper',
      (t) => {
        bx(t, -0.03, 0.05, 0, o.w - 0.12, 0.21, 0.82, 0.002);
        bx(t, 0.0, 0.355, 0, o.w - 0.2, 0.185, 0.76, 0.002);
        bx(t, -0.02, 0.63, 0, o.w - 0.04, 0.17, 0.86, 0.002);
      },
      matt,
    );
    m.part(
      'cream-',
      (t) => {
        for (const y of [0.1, 0.15, 0.2, 0.4, 0.45, 0.5, 0.67, 0.71, 0.75])
          chip(t, -0.02, y, y < 0.3 ? -0.414 : y < 0.6 ? -0.384 : -0.434, o.w - 0.2, 0.012);
      },
      flat,
    );
    m.at({ at: [0.1, 0, 0.72] }, () => {
      m.part(
        'walnut',
        (t) => {
          drum(t, 0, 0, 0.5, 0.56, 0.24, 14, 0.02);
          around(4, (c, s) => rod(t, v(c * 0.12, 0.5, s * 0.12), v(c * 0.2, 0, s * 0.2), 0.024, 5));
        },
        satin,
      );
      m.toy(
        {
          name: 'librarian',
          kind: 'once',
          secs: 2.2,
          sound: 'steam',
          says: [
            'SHHHHHHHHHHHHHHHHH!',
            '“I SAID, QUIET, PLEASE!” Three streets away, a baby stops crying.',
            '“THIS IS A LIBRARY!” she bellows.',
            '“No running. No eating. No worms.”',
            '“It’s due back Tuesday. Which Tuesday? THAT Tuesday.”',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.2, -0.06], every: 1.1 }, () => {
            m.at({ at: [0, 0.54, 0], scale: 1.35 }, () => {
              m.part(
                'biscuit',
                (t) => {
                  lathe(
                    t,
                    [
                      p(0, 0),
                      p(0.2, 0),
                      p(0.27, 0.16),
                      p(0.27, 0.36),
                      p(0.24, 0.5),
                      p(0.23, 0.6),
                      p(0.24, 0.7),
                      p(0.19, 0.8),
                      p(0, 0.83),
                    ],
                    16,
                  );
                  for (const s of [-1, 1]) {
                    pipe(t, [v(s * 0.15, 0.74, -0.03), v(s * 0.22, 0.95, -0.02)], [0.07, 0.012], 7);
                  }
                },
                matt,
              );
              m.part(
                'chestnut',
                (t) => {
                  for (const s of [-1, 1]) egg(t, s * 0.27, 0.27, 0.0, 0.065, 0.22, 0.16, 9, 6);
                },
                matt,
              );
              m.part(
                'cream',
                (t) => {
                  egg(t, 0, 0.26, -0.13, 0.19, 0.22, 0.15, 11, 7);
                  for (const s of [-1, 1]) egg(t, s * 0.105, 0.63, -0.17, 0.115, 0.12, 0.07, 11, 6);
                },
                matt,
              );
              m.part(
                'chestnut',
                (t) => {
                  for (let j = 0; j < 3; j++)
                    for (let i = 0; i <= 2 - (j % 2); i++) {
                      const x = (i - (2 - (j % 2)) / 2) * 0.1;
                      pipe(
                        t,
                        [
                          v(x - 0.03, 0.35 - j * 0.08, -0.28),
                          v(x, 0.32 - j * 0.08, -0.29),
                          v(x + 0.03, 0.35 - j * 0.08, -0.28),
                        ],
                        0.009,
                        4,
                      );
                    }
                },
                matt,
              );
              m.part(
                'sunflower',
                (t) => {
                  for (const s of [-1, 1]) egg(t, s * 0.105, 0.63, -0.235, 0.075, 0.075, 0.02, 11, 5);
                },
                shiny,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) {
                    egg(t, s * 0.1, 0.625, -0.25, 0.04, 0.044, 0.018, 9, 5);
                    pipe(
                      t,
                      Array.from({ length: 15 }, (_, i) =>
                        v(
                          s * 0.105 + cos((i / 14) * TAU) * 0.108,
                          0.63 + sin((i / 14) * TAU) * 0.108,
                          -0.262,
                        ),
                      ),
                      0.013,
                      4,
                    );
                    // (Cross, but only about noise.)
                    pipe(t, [v(s * 0.03, 0.71, -0.27), v(s * 0.17, 0.77, -0.25)], 0.014, 4);
                  }
                },
                shiny,
              );
              m.part(
                'marigold',
                (t) => {
                  pipe(t, [v(0, 0.59, -0.23), v(0, 0.55, -0.3), v(0, 0.51, -0.27)], [0.035, 0.026, 0.004], 7);
                },
                satin,
              );
              m.part(
                'tomato',
                (t) => {
                  pipe(t, [v(-0.2, 0.46, -0.06), v(0, 0.42, -0.25), v(0.2, 0.46, -0.06)], 0.022, 5);
                },
                matt,
              );
              // One wing, to the beak.
              m.part(
                'chestnut',
                (t) =>
                  pipe(
                    t,
                    [v(0.26, 0.38, -0.04), v(0.24, 0.42, -0.24), v(0.05, 0.5, -0.36)],
                    [0.07, 0.06, 0.028],
                    7,
                  ),
                matt,
              );
            });
          }),
      );
    });
    m.at({ at: [-k + 0.38, 0.85, -0.1], deg: -10 }, () => {
      for (const [i, c] of (['teal', 'coral', 'navy', 'leaf', 'tomato'] as const).entries()) {
        m.part(
          c,
          (t) => bx(t, ((i * 7) % 3) * 0.02 - 0.02, i * 0.072, 0, 0.4 - (i % 2) * 0.05, 0.068, 0.3, 0.01),
          satin,
        );
        m.part(
          'paper',
          (t) =>
            bx(
              t,
              ((i * 7) % 3) * 0.02 - 0.03,
              i * 0.072 + 0.012,
              -0.012,
              0.36 - (i % 2) * 0.05,
              0.044,
              0.29,
              0.002,
            ),
          matt,
        );
      }
    });
    m.toy({ name: 'desk lamp', sound: 'click', dusk: true, says: ['Click. Even that was too loud.'] }, () => {
      m.part(
        'brass',
        (t) => {
          drum(t, k - 0.35, 0, 0.85, 0.88, 0.12, 14, 0.01);
          rod(t, v(k - 0.35, 0.87, 0), v(k - 0.35, 1.2, 0), 0.018, 6);
        },
        shiny,
      );
      m.part('leaf', (t) => soft(t, k - 0.56, k - 0.14, 1.18, 1.31, -0.12, 0.1, 0.05), {
        glow: 0.55,
        gloss: 1,
        casts: false,
      });
      m.lamp([k - 0.35, 1.05, -0.2], 'bulb', 1.8, 4.6);
    });
    m.solid(-k - 0.08, k + 0.1, -0.47, 0.47, 1.1);
    m.solidRound(0.1, 0.72, 0.26, 1.6);
    m.place([-0.45, 0, -1.0], 'learn', 'stand', 180);
    m.place([-k * 0.75, 0, 0.8], 'work', 'work', 0);
  },
});

/** A globe. Everybody opens it to look at the sea. It is not the sea. */
export const globe = piece({
  id: 'in_library_globe',
  name: 'Globe that opens',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.46, 0.3, 0.7, 0.02) },
  build(o, m) {
    const r = o.r;
    const y = 0.42 + r;
    m.part(
      'walnut',
      (t) => {
        around(
          4,
          (c, s) =>
            pipe(
              t,
              [
                v(c * r * 1.18, y, s * r * 1.18),
                v(c * r * 0.9, 0.3, s * r * 0.9),
                v(c * r * 1.05, 0, s * r * 1.05),
              ],
              [0.035, 0.03, 0.045],
              7,
            ),
          0.6,
          0.6 + TAU,
        );
        lathe(
          t,
          [p(r * 1.06, y - 0.025), p(r * 1.28, y - 0.025), p(r * 1.28, y + 0.025), p(r * 1.06, y + 0.025)],
          26,
        );
      },
      satin,
    );
    const half = (t: Tris, up: number, k = 1) => {
      const q: P2[] = Array.from({ length: 7 }, (_, i) =>
        p(cos((i / 6) * (Math.PI / 2)) * r * k, up * sin((i / 6) * (Math.PI / 2)) * r * k),
      );
      lathe(t, up > 0 ? q : [...q].reverse(), 22, 0, 0);
    };
    const lands = (t: Tris, up: number) => {
      for (const [a, b, w, l] of [
        [4.6, 0.5, 0.34, 0.3],
        [5.6, 0.25, 0.22, 0.34],
        [3.4, 0.45, 0.3, 0.24],
        [0.6, 0.6, 0.36, 0.26],
        [2.2, 0.35, 0.28, 0.3],
        [4.2, -0.4, 0.26, 0.34],
        [5.4, -0.55, 0.3, 0.2],
        [2.8, -0.3, 0.2, 0.3],
        [1.2, -0.5, 0.3, 0.24],
      ] as const)
        if (b * up > 0) {
          const n: V3 = [cos(a) * cos(b), sin(b), sin(a) * cos(b)];
          egg(t, n[0] * r * 0.9, n[1] * r * 0.9, n[2] * r * 0.9, r * w, r * l, r * w, 9, 5);
        }
    };
    m.at({ at: [0, y, 0] }, () => {
      m.part('lagoon', (t) => half(t, -1), shiny);
      m.part('leaf', (t) => lands(t, -1), satin);
      m.part('cream', (t) => drum(t, 0, 0, -0.03, 0.0, r * 0.97, 22, 0.004), matt);
      m.toy(
        {
          name: 'globe',
          sound: 'creak',
          says: [
            'Creak… Sandwiches!',
            'So THAT’S what’s in the middle.',
            'Egg and cress, from the bottom of the sea.',
            'Do have one. The crusts are Antarctica.',
          ],
        },
        () => {
          for (const [i, [x, z, a]] of (
            [
              [-0.42, -0.25, 20],
              [0.02, -0.42, 95],
              [0.42, -0.15, 160],
              [-0.05, 0.12, 60],
              [0.35, 0.38, 200],
              [-0.42, 0.35, -40],
            ] as const
          ).entries())
            m.at({ at: [x * r, 0, z * r], deg: a }, () => {
              const s = r * 0.58;
              const tri = (t: Tris, y0: number, y1: number, k: number) => {
                const q: P2[] = [
                  p(-s * 0.5 * k, -s * 0.3 * k),
                  p(s * 0.5 * k, -s * 0.3 * k),
                  p(0, s * 0.52 * k),
                ];
                facing(
                  t,
                  q.map(([a0, b]) => v(a0, y1, b)),
                  [0, 1, 0],
                );
                for (let j = 0; j < 3; j++) {
                  const [a0, b0] = [q[j]!, q[(j + 1) % 3]!];
                  facing(
                    t,
                    [v(a0[0], y0, a0[1]), v(b0[0], y0, b0[1]), v(b0[0], y1, b0[1]), v(a0[0], y1, a0[1])],
                    [a0[0] + b0[0], 0, a0[1] + b0[1]],
                  );
                }
              };
              m.part(
                'bread',
                (t) => {
                  tri(t, 0, 0.045, 1);
                  tri(t, 0.085, 0.13, 1);
                },
                matt,
              );
              m.part(i % 2 ? 'lettuce' : 'sunflower', (t) => tri(t, 0.045, 0.085, 1.08), matt);
            });
          m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0, r], by: 1.75 }, () => {
            m.part('lagoon', (t) => half(t, 1), shiny);
            m.part('leaf', (t) => lands(t, 1), satin);
            m.part('snow', (t) => egg(t, 0, r * 0.93, 0, r * 0.3, r * 0.09, r * 0.3, 10, 5), satin);
            m.part(
              'brass',
              (t) => {
                rod(t, v(0, r * 0.98, 0), v(0, r * 1.16, 0), 0.02, 6);
                ball(t, 0, r * 1.18, 0, 0.035, 1, 7, 4);
              },
              shiny,
            );
          });
        },
      );
    });
  },
});

/** Somebody reading, in the best chair. He is a tortoise. He is on page two. */
export const reader = piece({
  id: 'in_library_reader',
  name: 'Slow reader',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('teal') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.5, 0.5, 0.18, 0.44, -0.42, 0.42, 0.08);
        soft(t, -0.52, 0.52, 0.3, 1.25, 0.22, 0.46, 0.11);
        for (const s of [-1, 1]) soft(t, s * 0.54 - 0.12, s * 0.54 + 0.12, 0.18, 0.7, -0.42, 0.44, 0.1);
      },
      { gloss: 0.2 },
    );
    m.part(
      'walnut',
      (t) => {
        for (const x of [-0.46, 0.46])
          for (const z of [-0.32, 0.34]) rod(t, v(x, 0, z), v(x * 0.95, 0.2, z * 0.95), 0.035, 6);
      },
      satin,
    );
    m.toy(
      {
        name: 'slow reader',
        kind: 'once',
        secs: 4,
        sound: 'scratch',
        says: [
          '“…”',
          '“Once…” Give him a minute. “…upon…”',
          'He took it out in 1962. It’s a very good first page.',
          'Oh! He’s real. We’d been dusting him.',
          '“…a time,” he finishes. And turns back to check.',
        ],
      },
      () => {
        m.at({ at: [0, 0.42, -0.02], scale: 1.35 }, () => {
          m.part('leaf-', (t) => egg(t, 0, 0.28, 0.1, 0.25, 0.28, 0.17, 13, 8), satin);
          m.part(
            'sunflower',
            (t) => {
              for (const [x, y] of [
                [-0.17, 0.4],
                [0.17, 0.4],
                [-0.21, 0.2],
                [0.21, 0.2],
              ] as const)
                egg(t, x, y, 0.07, 0.06, 0.07, 0.11, 8, 5);
            },
            satin,
          );
          m.part('honey', (t) => egg(t, 0, 0.25, 0.0, 0.17, 0.22, 0.12, 11, 7), satin);
          m.part(
            'sage',
            (t) => {
              for (const s of [-1, 1]) {
                pipe(t, [v(s * 0.11, 0.07, -0.02), v(s * 0.14, 0.05, -0.27)], [0.065, 0.06], 8);
                pipe(
                  t,
                  [v(s * 0.16, 0.36, -0.04), v(s * 0.22, 0.24, -0.14), v(s * 0.13, 0.25, -0.26)],
                  [0.045, 0.04, 0.04],
                  7,
                );
              }
            },
            satin,
          );
          m.move({ k: 'bob', way: [0, 0.03, -0.05], every: 4 }, () => {
            m.part(
              'sage',
              (t) => {
                pipe(t, [v(0, 0.42, 0), v(0, 0.56, -0.05)], [0.075, 0.065], 9);
                egg(t, 0, 0.62, -0.09, 0.105, 0.1, 0.125, 12, 7);
              },
              satin,
            );
            m.at({ at: [0, 0.6, -0.05], scale: 0.62 }, () => glasses(m, 'tomato'));
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.05, 0.625, -0.205, 0.013, 1, 6, 4);
                pipe(t, [v(-0.05, 0.56, -0.195), v(0, 0.55, -0.21), v(0.05, 0.56, -0.195)], 0.007, 4);
              },
              shiny,
            );
          });
          m.at({ at: [0, 0.26, -0.29], lean: -24 }, () => {
            m.part(
              'tomato',
              (t) => {
                for (const s of [-1, 1])
                  facing2(t, [
                    v(0, -0.12, -0.02),
                    v(s * 0.2, -0.12, 0.03),
                    v(s * 0.2, 0.15, 0.03),
                    v(0, 0.15, -0.02),
                  ]);
              },
              matt,
            );
            m.part(
              'paper',
              (t) => {
                for (const s of [-1, 1])
                  facing2(t, [
                    v(0, -0.1, 0.0),
                    v(s * 0.18, -0.1, 0.05),
                    v(s * 0.18, 0.135, 0.05),
                    v(0, 0.135, 0.0),
                  ]);
              },
              matt,
            );
          });
        });
        // A cobweb, from his ear to the chair. It has been a while.
        m.part(
          'snow',
          (t) => {
            for (const [a, b] of [
              [
                [0.12, 1.32, -0.02],
                [0.5, 1.22, 0.22],
              ],
              [
                [0.12, 1.32, -0.02],
                [0.52, 1.02, 0.2],
              ],
              [
                [0.25, 1.28, 0.06],
                [0.27, 1.19, 0.05],
              ],
              [
                [0.38, 1.25, 0.13],
                [0.4, 1.1, 0.12],
              ],
            ] as [V3, V3][])
              rod(t, a, b, 0.006, 3);
          },
          matt,
        );
      },
    );
    m.solid(-0.66, 0.66, -0.45, 0.48, 1.2);
  },
});

/** A pop-up book as big as a rug. It does the whole castle, and the drawbridge works. */
export const popup = piece({
  id: 'in_library_popup',
  name: 'Pop-up castle',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 2.8, 1.8, 3.6, 0.1) },
  build(o, m) {
    m.at({ scale: o.w / 2.8 }, () => {
      m.part('tomato', (t) => bx(t, 0, 0, 0, 2.86, 0.05, 1.95, 0.015), satin);
      m.part(
        'paper',
        (t) => {
          bx(t, 0, 0.05, 0, 2.7, 0.1, 1.8, 0.01);
        },
        matt,
      );
      m.part(
        'sky',
        (t) =>
          facing(
            t,
            [v(-1.3, 0.155, 0.0), v(1.3, 0.155, 0.0), v(1.3, 0.155, 0.85), v(-1.3, 0.155, 0.85)],
            [0, 1, 0],
          ),
        flat,
      );
      m.part(
        'meadow',
        (t) =>
          facing(
            t,
            [v(-1.3, 0.155, -0.85), v(1.3, 0.155, -0.85), v(1.3, 0.155, 0.0), v(-1.3, 0.155, 0.0)],
            [0, 1, 0],
          ),
        flat,
      );
      m.part(
        'lagoon',
        (t) => {
          const q = (k: number, a: number) => v(cos(a) * k * 1.0, 0.16, 0.1 - sin(a) * k * 0.62);
          for (let i = 0; i < 12; i++) {
            const [a, b] = [(i / 12) * Math.PI, ((i + 1) / 12) * Math.PI];
            facing(t, [q(0.82, a), q(1.12, a), q(1.12, b), q(0.82, b)], [0, 1, 0]);
          }
        },
        flat,
      );
      m.toy(
        {
          name: 'pop-up castle',
          sound: 'slide',
          on: true,
          says: [
            'Fwump! Mind your fingers.',
            'And they all lived flatly ever after.',
            'The king’s only got the one side.',
            'Open it slowly. There’s a draught.',
          ],
        },
        () => {
          const fold = (z: number, by: number, make: () => void) =>
            m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.16, z], by }, make);
          // Everything is made lying down, and stands up when it is opened.
          const flatly = (z: number, way: 1 | -1, c: string, line: readonly P2[], lift = 0) =>
            m.part(
              c,
              (t) => {
                const q = line.map(([x, y]) => v(x, 0.165 + lift, z + way * y));
                facing2(t, q);
                facing2(
                  t,
                  q.map(([x, y, zz]) => v(x, y + 0.022, zz)),
                );
                for (let i = 0; i < q.length; i++) {
                  const [a, b] = [q[i]!, q[(i + 1) % q.length]!];
                  facing2(t, [a, b, v(b[0], b[1] + 0.022, b[2]), v(a[0], a[1] + 0.022, a[2])]);
                }
              },
              matt,
            );
          const wall = (x0: number, x1: number, h: number, n: number): P2[] => {
            const q: P2[] = [p(x0, 0), p(x0, h)];
            const w = (x1 - x0) / (n * 2 - 1);
            for (let i = 0; i < n; i++) {
              const a = x0 + i * 2 * w;
              if (i) q.push(p(a, h - 0.09), p(a, h));
              q.push(p(a + w, h));
              if (i < n - 1) q.push(p(a + w, h - 0.09));
            }
            q.push(p(x1, 0));
            return q;
          };
          fold(0.62, Math.PI / 2 - 0.02, () => {
            flatly(0.62, -1, 'periwinkle', wall(-0.75, 0.75, 0.95, 5));
            flatly(0.62, -1, 'lilac', wall(-0.24, 0.24, 1.35, 3), -0.026);
            flatly(0.62, -1, 'tomato', [p(-0.33, 1.33), p(0.33, 1.33), p(0, 1.72)], -0.03);
            for (const s of [-1, 1])
              flatly(
                0.62,
                -1,
                'sunflower',
                [p(s * 0.75 - 0.2, 0.95), p(s * 0.75 + 0.2, 0.95), p(s * 0.75, 1.32)],
                -0.03,
              );
          });
          fold(0.18, Math.PI / 2 - 0.02, () => {
            flatly(0.18, -1, 'coral', wall(-1.0, 1.0, 0.56, 7));
            for (const s of [-1, 1]) {
              flatly(0.18, -1, 'blush', wall(s * 0.86 - 0.2, s * 0.86 + 0.2, 0.86, 3), -0.026);
              flatly(
                0.18,
                -1,
                'teal',
                [p(s * 0.86 - 0.26, 0.84), p(s * 0.86 + 0.26, 0.84), p(s * 0.86, 1.2)],
                -0.03,
              );
              flatly(
                0.18,
                -1,
                'navy',
                [
                  p(s * 0.86 - 0.05, 0.45),
                  p(s * 0.86 + 0.05, 0.45),
                  p(s * 0.86 + 0.05, 0.62),
                  p(s * 0.86, 0.68),
                  p(s * 0.86 - 0.05, 0.62),
                ],
                -0.05,
              );
            }
            flatly(
              0.18,
              -1,
              'walnut',
              [p(-0.2, 0), p(0.2, 0), p(0.2, 0.28), p(0.12, 0.38), p(0, 0.42), p(-0.12, 0.38), p(-0.2, 0.28)],
              -0.026,
            );
            flatly(0.18, -1, 'gold', star(5, 0.08, 0.035, 0, 0.5), -0.05);
          });
          fold(-0.62, Math.PI / 2 - 0.02, () => {
            for (const [x, h, c] of [
              [-1.05, 0.44, 'leaf'],
              [-0.75, 0.34, 'teal'],
              [0.82, 0.4, 'leaf'],
              [1.1, 0.5, 'teal'],
            ] as const) {
              flatly(-0.62, -1, 'walnut', [
                p(x - 0.03, 0),
                p(x + 0.03, 0),
                p(x + 0.03, 0.12),
                p(x - 0.03, 0.12),
              ]);
              flatly(-0.62, -1, c, [p(x - 0.16, 0.1), p(x + 0.16, 0.1), p(x, h)], -0.004);
            }
            // The king, who only has the one side.
            flatly(-0.62, -1, 'plum', [p(0.22, 0), p(0.5, 0), p(0.43, 0.26), p(0.29, 0.26)]);
            flatly(
              -0.62,
              -1,
              'peach',
              Array.from({ length: 9 }, (_, i) =>
                p(0.36 + cos((i / 9) * TAU) * 0.075, 0.32 + sin((i / 9) * TAU) * 0.075),
              ),
              -0.004,
            );
            flatly(
              -0.62,
              -1,
              'gold',
              [
                p(0.29, 0.37),
                p(0.43, 0.37),
                p(0.45, 0.47),
                p(0.4, 0.42),
                p(0.36, 0.49),
                p(0.32, 0.42),
                p(0.27, 0.47),
              ],
              -0.008,
            );
          });
        },
      );
    });
    m.solid(-o.w / 2, o.w / 2, -0.34 * o.w, 0.34 * o.w, 0.9);
  },
});

/** A bookmark, as long as the room. */
export const ribbon = piece({
  id: 'in_library_ribbon',
  name: 'Bookmark for a carpet',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 1.5, 0.6, 3, 0.1),
    d: size('Length', 6, 1, 10, 0.1),
    skin: skin('tomato'),
    two: skin('gold'),
  },
  build(o, m) {
    const [k, q] = [o.w / 2, o.d / 2];
    m.part(
      o.two,
      (t) => {
        facing(t, [v(-k, 0.008, q), v(0, 0.008, q), v(0, 0.008, -q + k * 0.6), v(-k, 0.008, -q)], [0, 1, 0]);
        facing(t, [v(0, 0.008, q), v(k, 0.008, q), v(k, 0.008, -q), v(0, 0.008, -q + k * 0.6)], [0, 1, 0]);
      },
      { ...flat, casts: false },
    );
    m.part(
      o.skin,
      (t) => {
        facing(
          t,
          [
            v(-k + 0.08, 0.013, q),
            v(0, 0.013, q),
            v(0, 0.013, -q + k * 0.6 + 0.09),
            v(-k + 0.08, 0.013, -q + 0.14),
          ],
          [0, 1, 0],
        );
        facing(
          t,
          [
            v(0, 0.013, q),
            v(k - 0.08, 0.013, q),
            v(k - 0.08, 0.013, -q + 0.14),
            v(0, 0.013, -q + k * 0.6 + 0.09),
          ],
          [0, 1, 0],
        );
      },
      { ...flat, gloss: 0, casts: false },
    );
    m.part(
      o.two,
      (t) => {
        const line = star(5, 0.24, 0.11, 0, -q + k * 1.4);
        for (let i = 0; i < line.length; i++) {
          const [a, b] = [line[i]!, line[(i + 1) % line.length]!];
          facing(t, [v(a[0], 0.018, a[1]), v(b[0], 0.018, b[1]), v(0, 0.018, -q + k * 1.4)], [0, 1, 0]);
        }
      },
      { ...flat, casts: false },
    );
  },
});

/** Edges of pages, all the way along the wall: you are in the middle of a very big book. */
export const pages = piece({
  id: 'in_library_pages',
  name: 'Edges of pages',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('How long', 6, 1, 14, 0.1),
    h: size('How high', 0.55, 0.2, 1.4, 0.05),
    skin: skin('tomato'),
  },
  build(o, m) {
    const n = Math.round(o.h / 0.075);
    m.part(
      'paper',
      (t) => {
        for (let i = 0; i < n; i++)
          bx(
            t,
            0,
            -o.h + (i * o.h) / n,
            -0.05 - (i % 2) * 0.03,
            o.w,
            o.h / n - 0.012,
            0.1 + (i % 2) * 0.06,
            0.004,
          );
      },
      matt,
    );
    m.part('honey', (t) => bx(t, 0, -o.h, -0.03, o.w, o.h, 0.05, 0.002), matt);
    m.part(o.skin, (t) => bx(t, 0, -o.h - 0.07, -0.09, o.w + 0.02, 0.075, 0.2, 0.015), satin);
  },
});

/** A green glass lamp on a chain. It swings when she says Shh. */
export const pendant = piece({
  id: 'in_library_pendant',
  name: 'Green reading lamp',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 1.1, 0.4, 2.4, 0.1), skin: skin('leaf') },
  build(o, m) {
    m.toy(
      { name: 'reading lamp', sound: 'click', dusk: true, says: ['One more chapter.', 'One MORE chapter.'] },
      () => {
        m.part(
          'brass',
          (t) => {
            rod(t, v(0, 0, 0), v(0, -o.drop + 0.2, 0), 0.014, 4);
            ball(t, 0, -o.drop + 0.2, 0, 0.05, 1, 8, 5);
          },
          shiny,
        );
        m.part(
          o.skin,
          (t) =>
            lathe(
              t,
              [p(0.36, -o.drop), p(0.3, -o.drop + 0.12), p(0.12, -o.drop + 0.2), p(0, -o.drop + 0.21)],
              18,
            ),
          { glow: 0.45, gloss: 1, casts: false },
        );
        m.part('bulb', (t) => ball(t, 0, -o.drop + 0.02, 0, 0.1, 1, 9, 6), lit);
        m.lamp([0, -o.drop - 0.15, 0], 'bulb', 2, 5.2);
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'library',
  name: 'Between the pages',
  w: 11.6,
  d: 7.8,
  h: 3.9,
  floor: 'boards',
  paper: 'stripes',
  paint: {
    floor: 'larch',
    floor2: 'honey',
    wall: 'paper',
    wall2: 'ivory',
    trim: 'tomato',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
    metal: 'brass',
    wood: 'walnut',
  },
  dim: 0.26,
  says: [
    'I’m only here for the quiet. WHAT? THE QUIET.',
    'It’s a book about silence. The pages are blank.',
    'Somebody’s eaten the end.',
    'Have you got the one with the blue cover?',
    'He’s on page two! Don’t rush him.',
    'I’ve only come in to look at the world. And have lunch.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.8, h: 2.6, c: 'teal' },
    { kind: 'window', wall: 'front', along: 3.6, w: 1.8, h: 1.8, up: 0.9 },
    { kind: 'window', wall: 'front', along: -3.6, w: 1.8, h: 1.8, up: 0.9 },
    { kind: 'window', wall: 'right', along: 0.4, w: 1.8, h: 1.7, up: 1 },
  ],
  pieces: [
    { p: 'in_library_ribbon', at: [0.2, 0, -0.35], o: { w: 1.6, d: 5.4 } },
    { p: 'in_library_pages', wall: ['back', 0, 3.86], o: { w: 11.5, h: 0.5 } },
    { p: 'in_library_pages', wall: ['left', 0, 3.86], o: { w: 7.7, h: 0.5 } },
    { p: 'in_library_spines', wall: ['left', 0.75], o: { n: 7, h: 2.9 } },
    { p: 'in_library_stacks', wall: ['back', 0.45], o: { w: 6.8, h: 2.7 } },
    { p: 'in_library_owl', at: [-3.4, 0, 1.0], deg: 14 },
    { p: 'in_library_popup', at: [2.3, 0, -1.0], deg: -10, o: { w: 2.9 } },
    { p: 'in_library_reader', at: [-4.6, 0, -1.75], deg: 40 },
    { p: 'in_library_globe', at: [-1.7, 0, -1.2] },
    { p: 'in_library_pendant', at: [2.6, 0, 1.4], o: { drop: 0.7 } },
    { p: 'in_floor_lamp', at: [-5.35, 0, -0.75], o: { skin: 'leaf' } },
    { p: 'in_doormat', at: [0, 0, -3.5], o: { w: 1.5, skin: 'teal' } },
  ],
};
export default room;
