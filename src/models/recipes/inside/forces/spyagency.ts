import { count, piece, size, skin } from '../../../../inside/furniture';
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
  type Tris,
} from '../../../../inside/shapes';
import {
  TAU,
  around,
  bx,
  chip,
  critter,
  disc,
  egg,
  eyes,
  flat,
  half,
  lit,
  mat,
  matt,
  rod,
  shiny,
  warp,
} from './_toys';

/** Nothing to see here. It says so on the door. It says so on the plant. */

/** Somebody's moustache, a good one: two swoops with curls at the ends, `s` across half of it. */
export function moustache(
  m: RoomMaker,
  x: number,
  y: number,
  z: number,
  s: number,
  c: string,
  kind = 0,
): void {
  m.part(
    c,
    (t) => {
      for (const k of [-1, 1]) {
        if (kind === 0)
          pipe(
            t,
            [
              v(x, y, z),
              v(x + k * s * 0.4, y - s * 0.16, z),
              v(x + k * s * 0.8, y - s * 0.02, z),
              v(x + k * s, y + s * 0.22, z),
              v(x + k * s * 0.86, y + s * 0.3, z),
            ],
            [s * 0.16, s * 0.18, s * 0.11, s * 0.06, s * 0.02],
            6,
          );
        else if (kind === 1)
          pipe(
            t,
            [
              v(x, y, z),
              v(x + k * s * 0.45, y - s * 0.06, z),
              v(x + k * s * 0.75, y - s * 0.4, z),
              v(x + k * s * 0.7, y - s * 0.62, z),
            ],
            [s * 0.2, s * 0.22, s * 0.16, s * 0.05],
            6,
          );
        else
          pipe(
            t,
            [v(x, y, z), v(x + k * s * 0.5, y + s * 0.02, z), v(x + k * s * 0.72, y - s * 0.05, z)],
            [s * 0.22, s * 0.18, s * 0.04],
            6,
          );
      }
    },
    { gloss: 0.1, crease: 60 },
  );
}

/** Moustaches on hooks, in sizes: the walrus, the villain, the uncle. And one gap. */
export const rack = piece({
  id: 'in_spyagency_rack',
  name: 'Rack of moustaches',
  shelf: 'storage',
  zero: 'wall',
  params: { n: count('Across', 4, 2, 6), k: count('Rows', 3, 1, 4), skin: skin('plum') },
  build(o, m) {
    const [dx, dy] = [0.66, 0.42];
    const [w, h] = [o.n * dx + 0.2, o.k * dy + 0.16];
    m.part(
      o.skin,
      (t) =>
        board(
          t,
          [p(-w / 2, -h / 2), p(w / 2, -h / 2), p(w / 2, h / 2), p(-w / 2, h / 2)],
          -0.06,
          0.06,
          0.015,
        ),
      half,
    );
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) {
          bx(t, 0, s * (h / 2) - 0.03, -0.05, w + 0.08, 0.06, 0.08, 0.02);
          bx(t, s * (w / 2), -h / 2, -0.05, 0.06, h, 0.08, 0.02);
        }
      },
      shiny,
    );
    const cs = ['ink', 'umber', 'marigold', 'snow', 'poppy', 'chestnut'];
    m.toy(
      {
        name: 'moustaches',
        kind: 'once',
        secs: 2,
        sound: 'swish',
        says: [
          'The third from the left is out. On a bus. On a lady.',
          'That one’s a caterpillar. He’s undercover.',
          'Take one. It’s a disguise. It tickles.',
        ],
      },
      () => {
        for (let i = 0; i < o.n * o.k; i++) {
          const [a, b] = [i % o.n, Math.floor(i / o.n)];
          const [x, y] = [(a - (o.n - 1) / 2) * dx, h / 2 - 0.26 - b * dy];
          m.part('gold', (t) => ball(t, x, y + 0.07, -0.08, 0.022, 1, 6, 4), shiny);
          if (i === 5) continue;
          m.move(
            {
              k: 'swing',
              axis: [0, 0, 1],
              at: [x, y + 0.07, -0.1],
              by: 0.2,
              every: 0.67,
              phase: (i % 4) / 4,
            },
            () => moustache(m, x, y, -0.1, 0.24, cs[(i * 5 + b) % 6]!, (i + b) % 3),
          );
        }
      },
    );
  },
});

/** It is a plant. It says so. It was over there a minute ago. */
export const plant = piece({
  id: 'in_spyagency_plant',
  name: 'A plant',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('terracotta'), s: size('How big', 1.15, 0.8, 1.6, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'plant',
        kind: 'once',
        secs: 3,
        sound: 'swish',
        says: [
          '“I’m a plant.”',
          '“Rustle,” said the plant. “Rustle, rustle.”',
          '“Water me. With tea. Two sugars.”',
          '“I’m STILL a plant.”',
        ],
      },
      () =>
        m.move({ k: 'ride', way: [0.55, 0, 0], every: 3, phase: 0 }, () =>
          m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.5 }, () =>
            m.at({ scale: o.s }, () => {
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) egg(t, [s * 0.13, 0.05, -0.1], 0.1, 0.055, 0.17, 9, 5);
                },
                shiny,
              );
              m.part(
                'navy',
                (t) => {
                  for (const s of [-1, 1]) rod(t, v(s * 0.12, 0.06, 0), v(s * 0.1, 0.22, 0), 0.05, 7);
                },
                half,
              );
              m.part(
                o.skin,
                (t) =>
                  lathe(
                    t,
                    [
                      p(0, 0.16),
                      p(0.23, 0.16),
                      p(0.33, 0.62),
                      p(0.38, 0.62),
                      p(0.38, 0.75),
                      p(0.3, 0.75),
                      p(0.28, 0.68),
                      p(0, 0.68),
                    ],
                    20,
                  ),
                { gloss: 0.3, crease: 35 },
              );
              m.part('soot', (t) => disc(t, 0, 0.7, 0, 0.3, 16), flat);
              // Leaves, held up in both hands; and between them, a nose, dark glasses and a hat.
              m.part(
                'leaf',
                (t) => {
                  for (let i = 0; i < 9; i++) {
                    const a = (i / 9) * TAU + 0.2;
                    const [c, s] = [cos(a), sin(a)];
                    const k = i % 3;
                    const [r1, y1] = [0.42 + k * 0.06, 1.28 + k * 0.16];
                    const mid = v(c * r1 * 0.6, y1, s * r1 * 0.6 + 0.05);
                    const end = v(c * r1 * 1.35, y1 - 0.12 - (k ? 0 : 0.2), s * r1 * 1.35 + 0.05);
                    const [px, pz] = [-s * 0.12, c * 0.12];
                    const root = v(c * 0.1, 0.72, s * 0.1 + 0.05);
                    for (const f of [-1, 1]) {
                      facing(
                        t,
                        [root, v(mid[0] + px, mid[1], mid[2] + pz), v(mid[0] - px, mid[1], mid[2] - pz)],
                        [c * f, 0.3 * f, s * f],
                      );
                      facing(
                        t,
                        [v(mid[0] + px, mid[1], mid[2] + pz), end, v(mid[0] - px, mid[1], mid[2] - pz)],
                        [c * 0.3 * f, f, s * 0.3 * f],
                      );
                    }
                  }
                },
                { gloss: 0.5, crease: 0 },
              );
              m.at({ at: [0, 1.08, -0.06], scale: 1.05 }, () => {
                m.part(
                  'ginger',
                  (t) => {
                    ball(t, 0, 0, 0, 0.22, 0.95, 14, 8);
                    for (const s of [-1, 1]) lathe(t, [p(0.08, 0.1), p(0, 0.3)], 6, s * 0.13, 0.02);
                  },
                  { gloss: 0.1 },
                );
                m.part('snow', (t) => ball(t, 0, -0.06, -0.16, 0.095, 0.78, 10, 6), matt);
                m.part(
                  'ink',
                  (t) => {
                    for (const s of [-1, 1]) board(t, round(12, 0.075, s * 0.09, 0.05), -0.225, 0.03, 0.008);
                    rod(t, v(-0.03, 0.06, -0.22), v(0.03, 0.06, -0.22), 0.012, 4);
                    ball(t, 0, -0.015, -0.255, 0.032, 0.8, 7, 4);
                  },
                  shiny,
                );
                m.part(
                  'umber',
                  (t) => {
                    drum(t, 0, 0.02, 0.13, 0.155, 0.31, 18, 0.01);
                    drum(t, 0, 0.02, 0.15, 0.31, 0.19, 16, 0.05, 0.17);
                  },
                  matt,
                );
                m.part('ink', (t) => drum(t, 0, 0.02, 0.155, 0.2, 0.196, 16, 0.002), matt);
              });
            }),
          ),
        ),
    );
  },
});

/** An armchair, a newspaper, two holes. The newspaper is upside down. */
export const reader = piece({
  id: 'in_spyagency_reader',
  name: 'Somebody reading',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('teal') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0.1, 0.05, 1.05, 0.34, 0.86, 0.1);
        bx(t, 0, 0.3, 0.42, 1.1, 0.95, 0.28, 0.13);
        for (const s of [-1, 1]) bx(t, s * 0.5, 0.12, 0, 0.24, 0.58, 0.9, 0.1);
      },
      { gloss: 0.35 },
    );
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1])
          for (const z of [-0.32, 0.42]) rod(t, v(s * 0.42, 0.12, z), v(s * 0.45, 0, z), 0.04, 6);
      },
      half,
    );
    m.toy(
      {
        name: 'newspaper',
        kind: 'once',
        secs: 3,
        sound: 'scratch',
        says: [
          '“Lovely weather,” said the newspaper.',
          'The eyes on page four are following you.',
          '“I’m on the crossword. Three across: SPY. No. Forget I said.”',
        ],
      },
      () => {
        m.at({ at: [0, 0.36, 0.1], scale: 1.0 }, () =>
          critter(m, {
            c: 'slate',
            muzzle: 'mist',
            belly: 'mist',
            ear: 'round',
            sit: true,
            arms: 'none',
            head: () => {
              m.part(
                'umber',
                (t) => {
                  drum(t, 0, 0.02, 0.16, 0.185, 0.32, 18, 0.01);
                  drum(t, 0, 0.02, 0.18, 0.34, 0.19, 16, 0.05, 0.17);
                },
                matt,
              );
            },
          }),
        );
        m.move({ k: 'bob', way: [0, -0.2, 0], every: 3 }, () => {
          m.part(
            'ivory',
            (t) => {
              for (const s of [-1, 1])
                for (const f of [-1, 1])
                  facing(
                    t,
                    [v(0, 0.52, -0.34), v(s * 0.5, 0.52, -0.42), v(s * 0.5, 1.18, -0.42), v(0, 1.18, -0.34)],
                    [0, 0, f],
                  );
            },
            flat,
          );
          m.part(
            'slate',
            (t) => {
              for (const s of [-1, 1])
                for (let i = 0; i < 4; i++)
                  facing(
                    t,
                    [
                      v(s * 0.06, 0.56 + i * 0.075, -0.356),
                      v(s * 0.44, 0.56 + i * 0.075, -0.417),
                      v(s * 0.44, 0.585 + i * 0.075, -0.417),
                      v(s * 0.06, 0.585 + i * 0.075, -0.356),
                    ],
                    [0, 0, -1],
                  );
            },
            flat,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1])
                facing(
                  t,
                  round(14, 0.078, s * 0.13, 1.02).map(([a, b]) => v(a, b, -0.37)),
                  [0, 0, -1],
                );
            },
            flat,
          );
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1])
                facing(
                  t,
                  round(12, 0.058, s * 0.13, 1.02).map(([a, b]) => v(a, b, -0.376)),
                  [0, 0, -1],
                );
            },
            { glow: 0.3, casts: false },
          );
          m.move(
            { k: 'bob', way: [0.05, 0, 0], every: 1.5 },
            () =>
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1])
                    facing(
                      t,
                      round(9, 0.028, s * 0.13 - 0.02, 1.02).map(([a, b]) => v(a, b, -0.382)),
                      [0, 0, -1],
                    );
                },
                flat,
              ),
            false,
          );
          m.part(
            'slate',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.5, 0.82, -0.42, 0.065, 1, 8, 5);
            },
            matt,
          );
        });
      },
    );
    m.solid(-0.62, 0.62, -0.42, 0.56, 1.2);
  },
});

/** The bookcase. It turns, of course; it has been turning since the first film. */
export const bookcase = piece({
  id: 'in_spyagency_bookcase',
  name: 'Bookcase that turns',
  shelf: 'fun',
  zero: 'back',
  solid: 'box',
  params: { w: size('Width', 1.7, 1.2, 2.4, 0.1), h: size('Height', 2.6, 2, 3, 0.1), skin: skin('chestnut') },
  build(o, m) {
    const x = o.w / 2;
    // What is behind it: a dark way down, a lamp, and who came to fetch the milk.
    m.part(
      'chestnut-',
      (t) => {
        for (const s of [-1, 1]) bx(t, s * (x + 0.09), 0, -0.28, 0.16, o.h + 0.12, 0.56, 0.03);
        bx(t, 0, o.h + 0.02, -0.28, o.w + 0.34, 0.16, 0.58, 0.04);
      },
      { gloss: 0.6 },
    );
    m.part('ink', (t) => bx(t, 0, 0, -0.05, o.w, o.h, 0.04, 0.005), flat);
    m.toy(
      {
        name: 'bookcase',
        kind: 'once',
        secs: 4,
        sound: 'creak',
        says: [
          'You pulled “How to Keep a Secret”. Everybody does.',
          'There’s a whole other office. It’s where they keep the biscuits.',
          'It goes round. Bring a book back with you.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, -0.32], rate: 0.25 }, () => {
          m.part(
            o.skin,
            (t) => {
              for (const s of [-1, 1]) bx(t, s * (x - 0.05), 0.03, -0.32, 0.08, o.h - 0.06, 0.46, 0.02);
              for (let i = 0; i < 6; i++)
                bx(t, 0, 0.03 + (i * (o.h - 0.13)) / 5, -0.32, o.w - 0.06, 0.06, 0.46, 0.015);
              bx(t, 0, 0.03, -0.32, o.w - 0.06, o.h - 0.06, 0.04, 0.005);
            },
            { gloss: 0.6 },
          );
          const cs = ['poppy', 'navy', 'sunflower', 'leaf', 'plum', 'teal', 'ivory'];
          const by: Record<string, Tris> = {};
          for (const f of [-1, 1])
            for (let r = 0; r < 5; r++) {
              let a = -x + 0.13;
              let i = r * 3 + (f > 0 ? 5 : 0);
              while (a < x - 0.2) {
                const bw = 0.07 + ((i * 7) % 5) * 0.014;
                const bh = (o.h / 5) * (0.55 + ((i * 11) % 6) * 0.045);
                const c = cs[(i * 5 + r) % 7]!;
                bx(
                  (by[c] ??= []),
                  a + bw / 2,
                  0.09 + (r * (o.h - 0.13)) / 5,
                  -0.32 + f * 0.12,
                  bw - 0.008,
                  bh,
                  0.17,
                  0.008,
                );
                a += bw;
                i++;
                if ((i * 13) % 17 === 0) a += 0.12;
              }
            }
          for (const [c, q] of Object.entries(by)) m.part(c, (t) => t.push(...q), half);
        });
      },
    );
    m.solid(-x - 0.17, x + 0.17, -0.58, 0, o.h);
  },
});

/** One very tall gentleman in one very long raincoat. */
export const raincoat = piece({
  id: 'in_spyagency_raincoat',
  name: 'A gentleman',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('sand') },
  build(o, m) {
    m.toy(
      {
        name: 'gentleman',
        kind: 'once',
        secs: 3,
        sound: 'quack',
        says: [
          '“One adult ticket, please. Quack.”',
          'He’s three ducks. We all know. We don’t like to say.',
          '“I am a tall man,” said the coat, in the middle.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.05, every: 1.5 }, () => {
          m.part(
            'marigold',
            (t) => {
              for (const s of [-1, 1]) egg(t, [s * 0.12, 0.03, -0.12], 0.11, 0.035, 0.17, 8, 4);
            },
            half,
          );
          m.part(
            o.skin,
            (t) => {
              lathe(
                t,
                [p(0, 0.08), p(0.38, 0.08), p(0.3, 0.7), p(0.28, 1.2), p(0.22, 1.45), p(0.1, 1.5), p(0, 1.5)],
                16,
              );
              for (const s of [-1, 1]) {
                pipe(
                  t,
                  [v(s * 0.2, 1.36, 0), v(s * 0.38, 1.05, -0.04), v(s * 0.36, 0.76, -0.12)],
                  [0.09, 0.09, 0.085],
                  8,
                );
                facing(t, [v(0, 1.5, -0.13), v(s * 0.24, 1.42, -0.12), v(s * 0.13, 1.2, -0.27)], [0, 0, -1]);
              }
            },
            { gloss: 0.15 },
          );
          m.part(
            'umber',
            (t) => {
              hoop(t, 0, 0.92, 0, 0.3, 0.035, 16, 5);
              for (let i = 0; i < 3; i++) ball(t, -0.05, 0.4 + i * 0.36, -0.32 + i * 0.03, 0.028, 1, 6, 4);
            },
            half,
          );
          m.at({ at: [0, 1.02, 0.06], scale: 1.65 }, () => {
            m.part(
              'butter',
              (t) => {
                ball(t, 0, 0.4, -0.03, 0.1, 1, 12, 7);
                pipe(t, [v(0, 0.24, -0.02), v(0, 0.38, -0.03)], 0.06, 8);
              },
              { gloss: 0.3 },
            );
            m.part(
              'marigold',
              (t) => pipe(t, [v(0, 0.39, -0.11), v(0, 0.375, -0.22)], [0.045, 0.03], 7),
              half,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) board(t, round(10, 0.036, s * 0.045, 0.43), -0.135, 0.02);
                rod(t, v(-0.02, 0.43, -0.13), v(0.02, 0.43, -0.13), 0.006, 3);
              },
              shiny,
            );
            m.part(
              'umber',
              (t) => {
                drum(t, 0, -0.02, 0.47, 0.485, 0.17, 16, 0.006);
                drum(t, 0, -0.02, 0.48, 0.57, 0.1, 14, 0.03, 0.09);
              },
              matt,
            );
          });
          moustache(m, 0, 1.6, -0.27, 0.14, 'ink', 0);
          // The one in the middle has to breathe.
          m.move(
            { k: 'bob', way: [0, 0, -0.07], every: 1.5 },
            () => {
              m.part('butter', (t) => ball(t, 0.0, 0.68, -0.24, 0.085, 1, 10, 6), { gloss: 0.3 });
              m.part(
                'marigold',
                (t) => pipe(t, [v(0, 0.67, -0.31), v(0, 0.655, -0.42)], [0.042, 0.025], 6),
                half,
              );
              eyes(m, 0.71, -0.31, 0.04, 0.014);
            },
            false,
          );
        }),
    );
  },
});

/** A desk with one lamp on it, a telephone in a banana, and a file marked "not this one". */
export const desk = piece({
  id: 'in_spyagency_desk',
  name: 'Desk with one lamp',
  shelf: 'work',
  zero: 'middle',
  params: { skin: skin('walnut') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0.7, 0, 1.9, 0.08, 0.86, 0.025);
        for (const s of [-1, 1]) bx(t, s * 0.68, 0, 0, 0.44, 0.7, 0.76, 0.02);
        bx(t, 0, 0.25, -0.3, 1.0, 0.46, 0.05, 0.01);
      },
      { gloss: 0.7 },
    );
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1])
          for (let i = 0; i < 3; i++) ball(t, s * 0.68, 0.16 + i * 0.2, 0.39, 0.024, 1, 6, 4);
      },
      shiny,
    );
    m.toy(
      {
        name: 'lamp',
        on: true,
        sound: 'click',
        says: ['“We ask the questions here.” “What questions?” “…Tea?”'],
      },
      () => {
        m.part(
          'gold',
          (t) => {
            drum(t, 0.62, 0.05, 0.78, 0.81, 0.12, 14, 0.01);
            pipe(t, bend([0.62, 0.8, 0.05], [0.72, 1.3, 0.05], [0.42, 1.24, -0.04], 6), 0.018, 5);
          },
          shiny,
        );
        m.part(
          'leaf-',
          (t) => lathe(t, [p(0.2, 1.1), p(0.17, 1.2), p(0.07, 1.29), p(0, 1.3)], 16, 0.4, -0.05),
          shiny,
        );
        m.part('bulb', (t) => ball(t, 0.4, 1.12, -0.05, 0.07, 1, 8, 5), lit);
        m.lamp([0.4, 1.35, -0.25], 'bulb', 1.7, 3.6);
      },
    );
    m.toy(
      {
        name: 'banana',
        kind: 'once',
        secs: 2,
        sound: 'ring',
        says: [
          'Ring, ring. “It’s for you. It’s always for you. It’s a banana.”',
          'It’s a very good line. Bit soft.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.5, 0.84, -0.1], by: 0.14, every: 0.25 }, () => {
          m.part(
            'sunflower',
            (t) =>
              pipe(
                t,
                bend([-0.74, 0.98, -0.1], [-0.5, 0.68, -0.1], [-0.24, 0.98, -0.1], 7),
                [0.02, 0.055, 0.066, 0.07, 0.07, 0.066, 0.05, 0.018],
                8,
              ),
            half,
          );
          m.part(
            'umber',
            (t) => {
              ball(t, -0.745, 0.99, -0.1, 0.025, 1, 6, 4);
              ball(t, -0.235, 0.99, -0.1, 0.025, 1, 6, 4);
            },
            half,
          );
        }),
    );
    m.part(
      'waffle',
      (t) => {
        m.at({}, () => {
          bx(t, 0.0, 0.78, -0.12, 0.34, 0.025, 0.44, 0.006);
        });
      },
      matt,
    );
    m.part(
      'poppy',
      (t) => {
        mat(t, -0.13, 0.13, -0.18, -0.12, 0.808);
        mat(t, -0.1, 0.1, -0.07, -0.04, 0.808);
      },
      flat,
    );
    m.place([0, 0, 0.78], 'desk', 'work', 0);
  },
});

/** Great-aunt Mildred, who is following you. */
export const portrait = piece({
  id: 'in_spyagency_portrait',
  name: 'Portrait with eyes',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 1, 0.6, 1.6, 0.1), skin: skin('leaf') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'gold',
        (t) => {
          for (const s of [-1, 1]) {
            bx(t, 0, s * 0.62 - 0.06, -0.05, 1.12, 0.12, 0.1, 0.035);
            bx(t, s * 0.5, -0.62, -0.05, 0.12, 1.24, 0.1, 0.035);
          }
        },
        shiny,
      );
      m.part(o.skin, (t) => chip(t, 0, -0.58, -0.02, 0.96, 1.16), flat);
      m.toy(
        {
          name: 'portrait',
          kind: 'once',
          secs: 2,
          sound: 'creak',
          says: [
            'Great-aunt Mildred. She sees everything. She says nothing. She winks.',
            'The eyes are real. It’s Geoffrey. He’s on a ladder.',
          ],
        },
        () => {
          m.part(
            'plum',
            (t) =>
              board(t, [p(-0.4, -0.56), p(0.4, -0.56), p(0.28, -0.2), p(-0.28, -0.2)], -0.05, 0.03, 0.005),
            half,
          );
          m.part(
            'peach',
            (t) => {
              board(t, round(20, 0.25, 0, 0.08), -0.065, 0.04, 0.012);
              chip(t, 0, -0.22, -0.055, 0.14, 0.12);
            },
            half,
          );
          m.part(
            'mist',
            (t) => {
              for (const [a, b, r] of [
                [-0.24, 0.16, 0.12],
                [0.24, 0.16, 0.12],
                [-0.13, 0.31, 0.13],
                [0.13, 0.31, 0.13],
                [0, 0.44, 0.12],
              ] as const)
                ball(t, a, b, -0.05, r, 1, 9, 5);
            },
            matt,
          );
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1])
                facing(
                  t,
                  round(12, 0.056, s * 0.095, 0.11).map(([a, b]) => v(a, b, -0.07)),
                  [0, 0, -1],
                );
            },
            { glow: 0.3, casts: false },
          );
          m.move(
            { k: 'bob', way: [0.045, 0, 0], every: 2.2 },
            () =>
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1])
                    facing(
                      t,
                      round(9, 0.028, s * 0.095 - 0.022, 0.11).map(([a, b]) => v(a, b, -0.076)),
                      [0, 0, -1],
                    );
                },
                flat,
              ),
            false,
          );
          m.part(
            'poppy',
            (t) =>
              pipe(t, bend([-0.06, -0.05, -0.07], [0, -0.085, -0.07], [0.06, -0.05, -0.07], 3), 0.014, 4),
            half,
          );
          m.part(
            'snow',
            (t) => around(7, 0.1, (a, b) => ball(t, a * 1.1, -0.26 + b * 0.35, -0.065, 0.024, 1, 6, 3)),
            shiny,
          );
        },
      );
    });
  },
});

/** The office cat. That is his own moustache. He has another on top. */
export const cat = piece({
  id: 'in_spyagency_cat',
  name: 'Cat with a moustache',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('snow') },
  build(o, m) {
    m.part('poppy', (t) => drum(t, 0, 0, 0, 0.14, 0.5, 22, 0.06), matt);
    m.toy(
      {
        name: 'agent Tibbles',
        kind: 'once',
        secs: 2,
        sound: 'meow',
        says: [
          '“Meow,” he said, with an accent.',
          'Agent Tibbles. Nine lives, nine passports.',
          'He’s in deep cover. It’s a cushion.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.16, every: 1 }, () =>
          m.at({ at: [0, 0.11, 0.02], scale: 1.05 }, () =>
            critter(m, {
              c: o.skin,
              belly: 'mist',
              muzzle: 'mist',
              ear: 'cat',
              sit: true,
              arms: 'front',
              tail: 'long',
              head: () => {
                moustache(m, 0, -0.06, -0.255, 0.19, 'ink', 0);
                m.part(
                  'ink',
                  (t) => {
                    warp(
                      t,
                      (q) => hoop(q, 0, 0, 0, 0.055, 0.012, 12, 4),
                      (x, y, z) => [x + 0.082, z + 0.045, y - 0.205],
                    );
                  },
                  shiny,
                );
              },
            }),
          ),
        ),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'spyagency',
  name: 'Nothing to see here',
  w: 12.6,
  d: 7.8,
  h: 3.4,
  shape: 'cut',
  floor: 'boards',
  paper: 'half',
  paint: {
    wall: 'honey',
    wall2: 'plum',
    floor: 'chestnut',
    floor2: 'umber',
    trim: 'umber',
    wood: 'chestnut',
  },
  says: [
    'I’m not here. Neither are you.',
    'The plant moved. Don’t look. It’s a plant.',
    'The password’s “password”. It’s changed to “password two”.',
    'That’s a false moustache. Under it is a real one.',
    'We know what you had for breakfast. We were the toast.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.4, w: 1.4, h: 2.3, c: 'umber' },
    { kind: 'window', wall: 'left', along: 0.3, w: 1.6, h: 1.5, up: 1.1, bars: 'grid' },
  ],
  pieces: [
    { p: 'in_spyagency_bookcase', wall: ['back', 2.4] },
    { p: 'in_spyagency_portrait', wall: ['back', 0.35, 2.15], o: { s: 1.05 } },
    { p: 'in_spyagency_rack', wall: ['back', -2.2, 2.2], o: { n: 4, k: 3 } },
    { p: 'in_toys_rug', at: [1.0, 0, -0.5], o: { r: 1.9, a: 'teal', b: 'gold', kind: 'rings' } },
    { p: 'in_spyagency_desk', at: [1.0, 0, 0.0], deg: -6 },
    { p: 'in_spyagency_plant', at: [-1.9, 0, 0.6], deg: 6 },
    { p: 'in_spyagency_reader', at: [4.4, 0, 0.2], deg: -28 },
    { p: 'in_spyagency_raincoat', at: [-4.5, 0, 0.7], deg: 34 },
    { p: 'in_spyagency_cat', at: [-3.3, 0, -1.9], deg: 26 },
    { p: 'in_toys_lantern', at: [-2.9, 0, -0.4], o: { drop: 0, skin: 'gold', power: 2.1, s: 1.4 } },
    { p: 'in_toys_lantern', at: [3.7, 0, -0.5], o: { drop: 0, skin: 'gold', power: 1.9, s: 1.4 } },
    { p: 'in_doormat', at: [0.4, 0, -3.45], o: { w: 1.2, skin: 'plum' } },
  ],
};
export default room;
