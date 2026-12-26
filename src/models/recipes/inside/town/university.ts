import { count, piece, size, skin, yes } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  box,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  star,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import {
  appears,
  around,
  bx,
  chip,
  disc,
  egg,
  flat,
  glass,
  half,
  lit,
  mat,
  matt,
  mouse,
  rod,
  shiny,
  warp,
} from './_rest';
import '../../../kit/shelves/insideHide';

/** The reading room. The owl knows. She isn't saying. */

/** Books from the floor to the ceiling, a ladder on a rail, and a gap where somebody is reading it. */
export const books = piece({
  id: 'in_university_books',
  name: 'Wall of books',
  shelf: 'storage',
  zero: 'back',
  solid: 'box',
  params: {
    w: size('Width', 2.6, 1, 5, 0.1),
    h: size('Height', 2.7, 1.2, 3.4, 0.1),
    skin: skin('chestnut'),
    ladder: yes('A ladder', false),
    i: count('Which', 0, 0, 9),
  },
  build(o, m) {
    const x = o.w / 2;
    const rows = Math.max(2, Math.round(o.h / 0.46));
    const step = (o.h - 0.16) / rows;
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0, -0.17, o.w, 0.12, 0.38, 0.02);
        bx(t, 0, o.h - 0.06, -0.18, o.w + 0.1, 0.1, 0.42, 0.03);
        for (const s of [-1, 1]) bx(t, s * (x - 0.04), 0.1, -0.17, 0.08, o.h - 0.14, 0.36, 0.015);
        for (let i = 1; i < rows; i++)
          box(t, -x + 0.07, x - 0.07, 0.1 + i * step - 0.02, 0.1 + i * step + 0.02, -0.34, 0);
      },
      { gloss: 0.6 },
    );
    m.part(`${o.skin}-`, (t) => chip(t, 0, 0.1, -0.02, o.w - 0.1, o.h - 0.14), flat);
    const cs = ['poppy', 'navy', 'sunflower', 'leaf', 'plum', 'teal', 'ivory', 'terracotta'];
    const by: Record<string, Tris> = {};
    for (let r = 0; r < rows; r++) {
      let a = -x + 0.1;
      let i = r * 5 + o.i * 3;
      while (a < x - 0.16) {
        const bw = 0.075 + ((i * 7) % 5) * 0.016;
        const bh = step * (0.62 + ((i * 11) % 6) * 0.045);
        if ((i * 13) % 19 === 4) {
          a += 0.16;
          i++;
          continue;
        }
        const c = cs[(i * 5 + r) % 8]!;
        box((by[c] ??= []), a, a + bw - 0.008, 0.12 + r * step, 0.12 + r * step + bh, -0.3, -0.06, [
          'z+',
          'y-',
        ]);
        a += bw;
        i++;
      }
    }
    for (const [c, q] of Object.entries(by)) m.part(c, (t) => t.push(...q), { gloss: 0.4, crease: 0 });
    if (o.ladder)
      m.toy(
        {
          name: 'ladder',
          kind: 'once',
          secs: 4,
          sound: 'slide',
          says: [
            'Whee— “Quiet, please.” —eee.',
            'A to Z in four seconds.',
            'It’s for the high books. And for the whee.',
          ],
        },
        () => {
          m.part(
            'gold',
            (t) => {
              rod(t, v(-x, o.h - 0.42, -0.42), v(x, o.h - 0.42, -0.42), 0.025, 6);
            },
            shiny,
          );
          m.move({ k: 'bob', way: [o.w * 0.3, 0, 0], every: 4 }, () => {
            m.part(
              'larch',
              (t) => {
                for (const s of [-1, 1])
                  rod(t, v(s * 0.23, 0.03, -0.85), v(s * 0.23, o.h - 0.3, -0.45), 0.032, 6);
                for (let i = 1; i < 8; i++) {
                  const u = i / 8;
                  rod(
                    t,
                    v(-0.23, u * (o.h - 0.3), -0.85 + u * 0.4),
                    v(0.23, u * (o.h - 0.3), -0.85 + u * 0.4),
                    0.024,
                    5,
                  );
                }
              },
              half,
            );
            m.at({ at: [0, (o.h - 0.3) * 0.625, -0.62], scale: 1.15 }, () => mouse(m, 'mist'));
          });
        },
      );
    m.solid(-x, x, -0.4, 0, o.h);
  },
});

/** The owl, in her gown and her square hat. */
export const owl = piece({
  id: 'in_university_owl',
  name: 'Owl in a gown',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('umber'), gown: skin('navy', 'Gown') },
  build(o, m) {
    // The lectern in front of her, with the big book that has the answer in it, shut.
    m.part(
      'walnut',
      (t) => {
        drum(t, 0, 0.35, 0, 0.42, 0.62, 26, 0.04);
        drum(t, 0, 0.35, 0.4, 0.46, 0.68, 26, 0.02);
      },
      { gloss: 0.7 },
    );
    m.toy(
      {
        name: 'owl',
        kind: 'once',
        secs: 4,
        sound: 'cuckoo',
        says: [
          'She knows. She isn’t saying.',
          '“Who?” “That,” said the owl, “is the question.”',
          '“Yes,” said the owl. It wasn’t a yes or no question.',
          'She knows how it ends. She knows how everything ends. With tea.',
        ],
      },
      () =>
        m.at({ at: [0, 0.45, 0.35], scale: 1.35 }, () => {
          m.part(
            o.gown,
            (t) => {
              lathe(t, [p(0, 0.0), p(0.36, 0.0), p(0.34, 0.2), p(0.28, 0.5), p(0.2, 0.62), p(0, 0.64)], 18);
              for (const s of [-1, 1])
                pipe(
                  t,
                  [v(s * 0.24, 0.52, 0), v(s * 0.38, 0.34, -0.06), v(s * 0.36, 0.14, -0.1)],
                  [0.08, 0.13, 0.15],
                  9,
                );
            },
            { gloss: 0.1 },
          );
          m.part(
            'waffle',
            (t) => {
              egg(t, [0, 0.32, -0.15], 0.19, 0.27, 0.17, 12, 7);
            },
            matt,
          );
          m.part(
            'poppy',
            (t) => {
              for (const s of [-1, 1])
                facing(
                  t,
                  [
                    v(s * 0.08, 0.6, -0.25),
                    v(s * 0.2, 0.56, -0.23),
                    v(s * 0.24, 0.02, -0.34),
                    v(s * 0.12, 0.02, -0.35),
                  ],
                  [0, 0.2, -1],
                );
            },
            flat,
          );
          m.part(
            'marigold',
            (t) => {
              for (const s of [-1, 1]) egg(t, [s * 0.1, 0.03, -0.33], 0.075, 0.04, 0.09, 8, 4);
            },
            half,
          );
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 1.1, every: 4 }, () => {
            m.part(
              o.skin,
              (t) => {
                egg(t, [0, 0.8, 0], 0.29, 0.25, 0.25, 16, 9);
                for (const s of [-1, 1]) lathe(t, [p(0.075, 0.95), p(0, 1.16)], 6, s * 0.2, 0);
              },
              { gloss: 0.1 },
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) board(t, round(18, 0.125, s * 0.125, 0.82), -0.27, 0.05, 0.015);
              },
              half,
            );
            m.part(
              'gold',
              (t) => {
                for (const s of [-1, 1])
                  warp(
                    t,
                    (q) => hoop(q, 0, 0, 0, 0.13, 0.016, 18, 4),
                    (x, y, z) => [x + s * 0.13, 0.82 + z, y - 0.28],
                  );
                rod(t, v(-0.02, 0.84, -0.285), v(0.02, 0.84, -0.285), 0.012, 4);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.11, 0.81, -0.275, 0.052, 1, 10, 6);
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.09, 0.835, -0.32, 0.016, 1, 5, 3);
              },
              lit,
            );
            m.part('marigold', (t) => pipe(t, [v(0, 0.76, -0.22), v(0, 0.67, -0.32)], [0.05, 0.01], 7), half);
            m.part(
              'ink',
              (t) => {
                drum(t, 0, 0, 0.98, 1.08, 0.18, 14, 0.01, 0.17);
                m.at({}, () => bx(t, 0, 1.08, 0, 0.56, 0.035, 0.56, 0.01));
              },
              half,
            );
            m.part(
              'sunflower',
              (t) => {
                ball(t, 0, 1.13, 0, 0.03, 1, 7, 4);
                pipe(t, [v(0, 1.125, 0), v(0.24, 1.125, -0.18), v(0.27, 1.0, -0.2)], 0.012, 4);
                lathe(t, [p(0, 0.86), p(0.05, 0.86), p(0.02, 1.0)], 7, 0.27, -0.2);
              },
              matt,
            );
          });
        }),
    );
    m.part(
      'walnut',
      (t) => {
        rod(t, v(0, 0, -0.72), v(0, 0.95, -0.72), 0.07, 9);
        drum(t, 0, -0.72, 0, 0.06, 0.28, 16, 0.02);
      },
      { gloss: 0.7 },
    );
    m.at({ at: [0, 0.98, -0.72], lean: -20 }, () => {
      m.part('walnut', (t) => bx(t, 0, 0, 0, 0.74, 0.05, 0.5, 0.02), { gloss: 0.7 });
      m.part('plum', (t) => bx(t, 0, 0.05, 0, 0.5, 0.12, 0.38, 0.02), half);
      m.part(
        'gold',
        (t) => {
          bx(t, 0, 0.09, 0.19, 0.08, 0.05, 0.03, 0.01);
          facing(
            t,
            star(5, 0.1, 0.045).map(([a, b]) => v(a, 0.173, b)),
            [0, 1, 0],
          );
        },
        shiny,
      );
    });
    m.solidRound(0, 0.35, 0.68, 1.8);
    m.solidRound(0, -0.72, 0.36, 1.1);
  },
});

/** A long table with green lamps: everybody whispers at it. */
export const table = piece({
  id: 'in_university_table',
  name: 'Reading table',
  shelf: 'tables',
  zero: 'middle',
  params: { w: size('Width', 3, 1.6, 5, 0.1), skin: skin('walnut') },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0.7, 0, o.w, 0.08, 1.05, 0.03);
        for (const s of [-1, 1]) {
          bx(t, s * (x - 0.3), 0.04, 0, 0.12, 0.68, 0.7, 0.02);
          bx(t, s * (x - 0.3), 0, 0, 0.16, 0.07, 0.95, 0.02);
        }
        bx(t, 0, 0.3, 0, o.w - 0.6, 0.08, 0.08, 0.02);
      },
      { gloss: 0.8 },
    );
    const n = Math.max(1, Math.round(o.w / 1.5));
    m.toy(
      {
        name: 'green lamps',
        on: true,
        sound: 'click',
        says: ['Click. “Shhh.” Sorry.', 'Green, for thinking.'],
      },
      () => {
        for (let i = 0; i < n; i++) {
          const a = (i - (n - 1) / 2) * 1.45;
          m.part(
            'gold',
            (t) => {
              drum(t, a, 0.05, 0.78, 0.81, 0.13, 16, 0.01);
              rod(t, v(a, 0.8, 0.05), v(a, 1.2, 0.05), 0.02, 6);
            },
            shiny,
          );
          m.part(
            'leaf',
            (t) => {
              warp(
                t,
                (q) => {
                  for (let k = 0; k < 6; k++) {
                    const [c0, c1] = [(k / 6) * 3.1416, ((k + 1) / 6) * 3.1416];
                    const g = (c: number): P2 => p(cos(c) * 0.12, sin(c) * 0.13);
                    const [[z0, y0], [z1, y1]] = [g(c0), g(c1)];
                    for (const f of [1, -1])
                      facing(
                        q,
                        [v(-0.27, y0, z0), v(0.27, y0, z0), v(0.27, y1, z1), v(-0.27, y1, z1)],
                        [0, (y0 + y1) * f, (z0 + z1) * f],
                      );
                  }
                  for (const s of [-1, 1])
                    for (const f of [1, -1])
                      facing(
                        q,
                        Array.from({ length: 7 }, (_, k) =>
                          v(s * 0.27, sin((k / 6) * 3.1416) * 0.13, cos((k / 6) * 3.1416) * 0.12),
                        ),
                        [s * f, 0, 0],
                      );
                },
                (u, y, z) => [a + u, 1.14 + y, 0.05 + z],
              );
            },
            { glow: 0.45, casts: false },
          );
          m.part('bulb', (t) => rod(t, v(a - 0.18, 1.155, 0.05), v(a + 0.18, 1.155, 0.05), 0.035, 6), lit);
          m.lamp([a, 1.05, -0.35], 'bulb', 1.4, 3.2);
        }
      },
    );
    // Books left open, face down, and one with a biscuit for a bookmark.
    for (const [a, z, c, d] of [
      [-x * 0.72, -0.24, 'poppy', 12],
      [x * 0.2, -0.28, 'teal', -8],
      [x * 0.78, 0.26, 'sunflower', 30],
    ] as const)
      m.at({ at: [a, 0.785, z], deg: d }, () => {
        m.part(c, (t) => bx(t, 0, 0, 0, 0.46, 0.015, 0.3, 0.004), half);
        m.part(
          'snow',
          (t) => {
            for (const s of [-1, 1]) bx(t, s * 0.11, 0.012, 0, 0.21, 0.035, 0.27, 0.012);
          },
          matt,
        );
        m.part(
          'slate',
          (t) => {
            for (const s of [-1, 1])
              for (let i = 0; i < 4; i++)
                mat(t, s * 0.11 - 0.08, s * 0.11 + 0.08, -0.1 + i * 0.05, -0.085 + i * 0.05, 0.049);
          },
          flat,
        );
      });
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1])
        m.at({ at: [(i - (n - 1) / 2) * 1.45 + 0.28, 0, s * 0.92], deg: s > 0 ? 0 : 180 }, () => {
          m.part('poppy', (t) => bx(t, 0, 0.4, 0, 0.46, 0.09, 0.44, 0.03), matt);
          m.part(
            o.skin,
            (t) => {
              for (const a of [-1, 1])
                for (const z of [-0.17, 0.19]) rod(t, v(a * 0.18, 0.42, z), v(a * 0.2, 0, z * 1.1), 0.026, 5);
              bx(t, 0, 0.62, 0.23, 0.46, 0.3, 0.05, 0.02);
              for (const a of [-1, 1]) rod(t, v(a * 0.19, 0.42, 0.21), v(a * 0.19, 0.88, 0.24), 0.024, 5);
            },
            half,
          );
          m.place([0, 0, 0], 'learn', 'sit', 0);
        });
  },
});

/** The apple. THE apple. It is under glass, so that it can't do it again. */
export const apple = piece({
  id: 'in_university_apple',
  name: 'The apple',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('poppy') },
  build(o, m) {
    m.part(
      'ivory',
      (t) => {
        lathe(
          t,
          [p(0.34, 0), p(0.34, 0.1), p(0.25, 0.16), p(0.22, 0.86), p(0.32, 0.94), p(0.34, 1.02), p(0, 1.02)],
          20,
        );
      },
      { gloss: 0.6, crease: 40 },
    );
    m.part('plum', (t) => drum(t, 0, 0, 1.02, 1.1, 0.22, 18, 0.04), matt);
    m.part(
      'gold',
      (t) => {
        hoop(t, 0, 1.04, 0, 0.3, 0.025, 22, 5);
        bx(t, 0, 0.42, -0.24, 0.24, 0.12, 0.02, 0.006);
      },
      shiny,
    );
    m.toy(
      {
        name: 'the apple',
        kind: 'once',
        secs: 2,
        sound: 'thump',
        says: [
          'Ow. THE apple.',
          'It fell on somebody clever once. It’s been famous ever since.',
          'Gravity: still working. We check every hour.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.22, 0], every: 1 }, () => {
          m.part(
            o.skin,
            (t) =>
              lathe(
                t,
                [
                  p(0, 1.12),
                  p(0.06, 1.1),
                  p(0.13, 1.16),
                  p(0.16, 1.26),
                  p(0.13, 1.35),
                  p(0.05, 1.37),
                  p(0, 1.34),
                ],
                16,
              ),
            shiny,
          );
          m.part('umber', (t) => rod(t, v(0, 1.33, 0), v(0.02, 1.43, 0), 0.012, 5), half);
          m.part('leaf', (t) => egg(t, [0.075, 1.42, 0], 0.06, 0.016, 0.032, 7, 4), half);
        }),
    );
    m.part(
      'glass',
      (t) => lathe(t, [p(0.27, 1.05), p(0.27, 1.55), p(0.21, 1.72), p(0.1, 1.8), p(0, 1.82)], 20),
      glass,
    );
    m.part('gold', (t) => ball(t, 0, 1.86, 0, 0.045, 1, 8, 5), shiny);
  },
});

/** A cake with a formula on it. It comes out as "cake". */
export const cake = piece({
  id: 'in_university_cake',
  name: 'Cake with a formula on it',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('icing') },
  build(o, m) {
    m.part(
      'teal',
      (t) => {
        drum(t, 0, 0, 0.62, 0.68, 0.62, 26, 0.02);
        lathe(t, [p(0.34, 0), p(0.3, 0.06), p(0.07, 0.12), p(0.07, 0.62)], 18);
      },
      half,
    );
    m.part('snow', (t) => drum(t, 0, 0, 0.68, 0.71, 0.54, 26, 0.01), shiny);
    m.at({ at: [0, 0.7, 0] }, () => {
      m.part(
        o.skin,
        (t) => {
          drum(t, 0, 0, 0, 0.36, 0.44, 28, 0.05);
        },
        half,
      );
      m.part(
        'snow',
        (t) => {
          around(12, 0.43, (a, b) => ball(t, a, 0.03, b, 0.055, 1, 7, 4));
          around(12, 0.37, (a, b) => ball(t, a, 0.37, b, 0.05, 1, 7, 4));
        },
        half,
      );
      // E = mc squared, more or less, in chocolate, on the top.
      m.part(
        'choc',
        (t) => {
          const s = 0.07;
          const seg = (a: V3, b: V3) => pipe(t, [a, b], 0.012, 4);
          const y = 0.366;
          const E = 0.235;
          for (const q of [-1, 0, 1]) seg(v(E, y, q * s), v(E - 0.08, y, q * s));
          seg(v(E, y, -s), v(E, y, s));
          for (const q of [-0.35, 0.35]) seg(v(0.12, y, q * s), v(0.05, y, q * s));
          pipe(
            t,
            [v(0.02, y, -s), v(0.02, y, s * 0.6), v(-0.02, y, 0), v(-0.055, y, s * 0.6), v(-0.055, y, -s)],
            0.012,
            4,
          );
          pipe(
            t,
            [
              v(-0.16, y, s * 0.7),
              v(-0.115, y, s * 0.8),
              v(-0.095, y, 0),
              v(-0.115, y, -s * 0.8),
              v(-0.16, y, -s * 0.7),
            ],
            0.012,
            4,
          );
          pipe(
            t,
            [
              v(-0.19, y, s * 1.5),
              v(-0.225, y, s * 1.5),
              v(-0.225, y, s * 1.0),
              v(-0.19, y, s * 0.6),
              v(-0.235, y, s * 0.6),
            ],
            0.009,
            4,
          );
        },
        half,
      );
      m.toy(
        {
          name: 'cake with a formula',
          kind: 'once',
          secs: 3,
          sound: 'cheer',
          says: [
            'It works out as “cake”.',
            'Cake equals flour times eggs, squared.',
            'Hypothesis: delicious. More testing needed.',
          ],
        },
        () => {
          m.part(
            'sunflower',
            (t) => around(5, 0.29, (a, b) => rod(t, v(a, 0.35, b), v(a, 0.5, b), 0.016, 5), 0.5),
            half,
          );
          m.move({ k: 'flicker', at: [0, 0.5, 0], by: 0.4, rate: 1.5 }, () =>
            m.part(
              'flame',
              (t) => around(5, 0.29, (a, b) => ball(t, a, 0.54, b, 0.026, 1.6, 6, 4), 0.5),
              lit,
            ),
          );
        },
      );
    });
    m.place([0.95, 0, -0.1], 'teach', 'stand', 90);
  },
});

/** The balcony with the telescope: two steps up, and as near to the moon as the budget goes. */
export const balcony = piece({
  id: 'in_university_telescope',
  name: 'Telescope on a balcony',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('teal'), r: size('How big', 1.35, 0.9, 2, 0.05) },
  build(o, m) {
    m.part(
      'walnut',
      (t) => {
        drum(t, 0, 0, 0, 0.24, o.r, 32, 0.03);
      },
      { gloss: 0.7 },
    );
    m.part('poppy', (t) => disc(t, 0, 0.244, 0, o.r * 0.86, 30), { ...flat, gloss: 0 });
    m.part(
      'gold',
      (t) => {
        hoop(t, 0, 0.21, 0, o.r, 0.028, 32, 5);
        for (let i = 0; i < 7; i++) {
          const a = 0.15 + (i / 6) * 2.84;
          const [x, z] = [cos(a) * (o.r - 0.08), sin(a) * (o.r - 0.08)];
          rod(t, v(x, 0.22, z), v(x, 0.92, z), 0.03, 6);
          ball(t, x, 0.94, z, 0.045, 1, 7, 4);
          if (i < 6) {
            const b = 0.15 + ((i + 1) / 6) * 2.84;
            rod(t, v(x, 0.86, z), v(cos(b) * (o.r - 0.08), 0.86, sin(b) * (o.r - 0.08)), 0.025, 6);
          }
        }
      },
      shiny,
    );
    m.toy(
      {
        name: 'telescope',
        kind: 'once',
        secs: 4,
        sound: 'whirr',
        says: [
          'The moon’s waving. Wave back.',
          'New comet! No. A moth. On the end.',
          'That star’s called Steve. He wrote in.',
        ],
      },
      () => {
        m.part(
          'larch',
          (t) => around(3, 0.36, (x, z) => rod(t, v(x, 0.24, z), v(0, 1.12, 0), 0.035, 6), 0.4),
          half,
        );
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 1.2, 0], by: 0.45, every: 4 }, () =>
          m.at({ at: [0, 1.22, 0], lean: 38 }, () => {
            m.part(
              o.skin,
              (t) => {
                warp(
                  t,
                  (q) => {
                    drum(q, 0, 0, 0.0, 0.95, 0.15, 18, 0.02, 0.18);
                    drum(q, 0, 0, -0.55, 0.02, 0.11, 16, 0.02, 0.12);
                  },
                  (x, y, z) => [x, z, y],
                );
              },
              shiny,
            );
            m.part(
              'gold',
              (t) => {
                warp(
                  t,
                  (q) => {
                    for (const [y, r] of [
                      [0.93, 0.185],
                      [0.03, 0.155],
                      [-0.52, 0.115],
                    ] as const)
                      hoop(q, 0, y, 0, r, 0.025, 18, 5);
                    drum(q, 0, 0, -0.7, -0.54, 0.05, 10, 0.01, 0.06);
                  },
                  (x, y, z) => [x, z, y],
                );
                ball(t, 0, -0.13, 0.05, 0.08, 1, 8, 5);
              },
              shiny,
            );
          }),
        );
        appears(m, [0, 2.3, 0.8], () => {
          m.part(
            'neonyellow',
            (t) => {
              board(t, star(5, 0.24, 0.1, 0.1, 2.35), 0.75, 0.05, 0.01);
              board(t, star(5, 0.12, 0.05, -0.42, 2.12), 0.75, 0.04, 0.01);
              board(t, star(5, 0.1, 0.045, 0.55, 2.05), 0.75, 0.04, 0.01);
            },
            lit,
          );
        });
      },
    );
    m.step(-o.r * 0.7, o.r * 0.7, -o.r * 0.7, o.r * 0.7, 0.24);
    m.step(-o.r * 0.4, o.r * 0.4, -o.r * 0.94, o.r * 0.94, 0.24);
    m.solidRound(0, 0, 0.34, 1.9);
    m.solid(-o.r * 0.7, o.r * 0.7, o.r * 0.72, o.r * 0.95, 1);
    m.place([0, 0.24, -0.72], 'watch', 'work', 180);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'university',
  name: 'The reading room',
  w: 12.4,
  d: 9.6,
  h: 3.5,
  shape: 'eight',
  floor: 'parquet',
  paint: { wall: 'leaf', wall2: 'sage', floor: 'larch', floor2: 'crust', trim: 'gold', wood: 'chestnut' },
  says: [
    'Shhh. I’m reading the quiet bit.',
    'I’ve got a degree in this chair.',
    'Ask the owl. She won’t tell you, but ask.',
    'The answer’s on page nine hundred. The question’s on loan.',
    'I came in for one book in September.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.5, top: 'arch', c: 'chestnut' },
    { kind: 'window', wall: 5, along: 0, w: 1.6, h: 1.9, up: 0.9, top: 'arch', c: 'gold' },
    { kind: 'window', wall: 6, along: 1.2, w: 1.1, h: 1.7, up: 1.0, top: 'arch', c: 'gold' },
  ],
  pieces: [
    { p: 'in_university_books', wall: [4, 0], o: { w: 4.8, h: 2.8, ladder: true, i: 0 } },
    { p: 'in_university_books', wall: [3, 0], o: { w: 2.9, h: 2.8, i: 2 } },
    { p: 'in_university_books', wall: [6, -0.6], o: { w: 2.2, h: 2.3, i: 4 } },
    { p: 'in_rest_rug', at: [0.7, 0, -0.7], o: { r: 2.5, a: 'poppy', b: 'butter', kind: 'rings' } },
    { p: 'in_university_table', at: [0.7, 0, -0.7], deg: -4, o: { w: 3 } },
    { p: 'in_university_owl', at: [-0.7, 0, 2.55], deg: 6 },
    { p: 'in_university_telescope', at: [3.5, 0, 1.9], deg: 150 },
    { p: 'in_university_cake', at: [-3.3, 0, 0.35] },
    { p: 'in_see_through', at: [3.6, 0, -2.1], deg: -14, o: { of: 'bath', skin: 'violet' } },
    { p: 'in_university_apple', at: [-3.0, 0, -2.1], deg: 14 },
    { p: 'in_rest_lantern', at: [-2.4, 0, 0.9], o: { drop: 0, skin: 'gold', power: 2, s: 1.5 } },
    { p: 'in_doormat', at: [0, 0, -4.3], o: { w: 1.4, skin: 'leaf' } },
  ],
};
export default room;
