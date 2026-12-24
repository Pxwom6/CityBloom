import { count, piece, size, skin } from '../../../../inside/furniture';
import { good } from '../../../kit/shelves/insideGoods';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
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
  type Tris,
} from '../../../../inside/shapes';
import { appears, around, during, facing2, flat, glasses, satin, shiny, smile, splat, TAU } from './_towers';

/** The club sandwich: a diner between the layers, with the cocktail stick coming down through the middle of it. */

/** A frill of lettuce along x, from a to b, hanging from `y`. */
function frill(t: Tris, x0: number, x1: number, y: number, deep: number, out: number, seed = 0): void {
  const n = Math.max(4, Math.round((x1 - x0) / 0.16));
  const at = (i: number, k: number) => {
    const x = x0 + ((x1 - x0) * i) / n;
    const w = i % 2 ? 1 : 0.35;
    return v(
      x,
      y - deep * k * (0.86 + 0.2 * sin(i * 1.7 + seed)),
      -0.03 - out * k * w - (k === 1 ? 0.05 * w : 0),
    );
  };
  for (let i = 0; i < n; i++)
    for (const [a, b] of [
      [0, 0.5],
      [0.5, 1],
    ] as const)
      facing(t, [at(i, a), at(i + 1, a), at(i + 1, b), at(i, b)], [0, 0.35, -1]);
}

/** A wall seen from inside a sandwich: bread, lettuce, tomato, cheese that has started to go, and bread again. */
export const layers = piece({
  id: 'in_c202_3_layers',
  name: 'Wall of a sandwich',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 9, 2, 14, 0.1),
    h: size('Height', 3.7, 2.4, 5, 0.05),
    seed: count('Another', 1, 1, 9),
  },
  build(o, m) {
    const [x, h] = [o.w / 2, o.h];
    // A slice of toast along the top, its crust to the room.
    m.part('toast', (t) => soft(t, -x, x, h - 0.5, h - 0.04, -0.14, 0, 0.06), { gloss: 0.1 });
    m.part(
      'cream2',
      (t) => {
        for (let i = 0; i < o.w * 2.4; i++)
          board(
            t,
            round(6, 0.03 + (i % 3) * 0.012, -x + 0.2 + i * 0.41, h - 0.2 - ((i * 7) % 4) * 0.06),
            -0.145,
            0.004,
          );
      },
      flat,
    );
    m.part('lettuce', (t) => frill(t, -x, x, h - 0.46, 0.5, 0.22, o.seed), { gloss: 0.35, crease: 30 });
    m.part('leaf', (t) => frill(t, -x, x, h - 0.5, 0.34, 0.1, o.seed + 2), { gloss: 0.3, crease: 30 });
    // The cheese comes down over the wall in corners.
    const n = Math.max(2, Math.round(o.w / 1.5));
    m.part(
      'cheese',
      (t) => {
        for (let i = 0; i < n; i++) {
          const [a, b] = [-x + (o.w * i) / n, -x + (o.w * (i + 1)) / n];
          const tip = 0.42 + ((i * 5 + o.seed) % 4) * 0.13;
          board(
            t,
            [
              p(a, 1.02),
              p(b, 1.02),
              p(b, 0.92),
              p((a + b) / 2 + 0.1, 0.96 - tip),
              p((a + b) / 2 - 0.1, 0.96 - tip),
              p(a, 0.92),
            ],
            -0.075,
            0.07,
            0.02,
          );
        }
        soft(t, -x, x, 0.95, 1.08, -0.1, 0, 0.03);
      },
      { gloss: 0.7 },
    );
    m.part('tomato', (t) => soft(t, -x, x, 1.08, 1.17, -0.085, 0, 0.03), shiny);
    m.part('toast', (t) => soft(t, -x, x, 0, 0.16, -0.08, 0, 0.03), { gloss: 0.1 });
  },
});

/** The cocktail stick, all the way through, olive and all, on a slice of tomato big enough to dance on. */
export const stick = piece({
  id: 'in_c202_3_stick',
  name: 'Cocktail stick',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 3.7, 2.4, 5, 0.05), r: size('The slice', 1.15, 0.7, 1.6, 0.05) },
  build(o, m) {
    const { r } = o;
    m.part('tomato', (t) => drum(t, 0, 0, 0, 0.16, r, 32, 0.05), shiny);
    m.part('coral', (t) => drum(t, 0, 0, 0.158, 0.166, r * 0.9, 30, 0), { gloss: 1, casts: false });
    m.part(
      'tomato2',
      (t) =>
        around(6, (c, s, i) => {
          const a = (i / 6) * TAU;
          const at = (q: number, k: number) => v(cos(a + q) * r * k, 0.169, sin(a + q) * r * k);
          facing(
            t,
            [
              at(-0.3, 0.42),
              at(-0.38, 0.62),
              at(-0.3, 0.8),
              at(0, 0.84),
              at(0.3, 0.8),
              at(0.38, 0.62),
              at(0.3, 0.42),
              at(0, 0.36),
            ],
            [c * 0, 1, s * 0],
          );
        }),
      { gloss: 1, casts: false, crease: 0 },
    );
    m.part(
      'butter',
      (t) =>
        around(24, (c, s, i) =>
          ball(t, c * r * (0.56 + (i % 2) * 0.14), 0.17, s * r * (0.56 + (i % 2) * 0.14), 0.03, 0.4, 6, 3),
        ),
      { gloss: 0.8, casts: false },
    );
    for (let i = 0; i < 3; i++)
      m.at({ deg: i * 30 }, () => m.step(-r * 0.74, r * 0.74, -r * 0.74, r * 0.74, 0.16));
    m.toy(
      {
        name: 'the cocktail stick',
        kind: 'once',
        secs: 6,
        sound: 'jukebox',
        says: [
          'One more time round the olive!',
          'It holds the whole building together. Don’t pull it.',
          'Hold on to the stick, and mind the pip.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.45 }, () => {
          m.part('larch', (t) => pipe(t, [v(0, 0.1, 0), v(0, o.h, 0)], 0.075, 9), { gloss: 0.5 });
          // The olive, looking pleased, with its pepper where a pepper goes.
          m.part(
            'olive',
            (t) => {
              ball(t, 0, 2.32, 0, 0.46, 0.86, 18, 10);
            },
            shiny,
          );
          m.part(
            'tomato',
            (t) => {
              ball(t, 0, 2.36, 0.4, 0.15, 0.9, 10, 6);
              drum(t, 0, 0, 2.66, 2.76, 0.16, 10, 0.02);
            },
            shiny,
          );
          // The paper frill at the top.
          for (const [c, k] of [
            ['neonpink', 0],
            ['butter', 1],
          ] as const)
            m.part(
              c,
              (t) => {
                for (let i = k; i < 14; i += 2) {
                  const a = (i / 14) * TAU;
                  pipe(
                    t,
                    [
                      v(cos(a) * 0.06, 3.0, sin(a) * 0.06),
                      v(cos(a) * 0.26, 3.32, sin(a) * 0.26),
                      v(cos(a) * 0.36, 3.24, sin(a) * 0.36),
                    ],
                    [0.05, 0.045, 0.012],
                    5,
                  );
                }
              },
              { gloss: 0.3 },
            );
        });
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1]) ball(t, s * 0.14, 2.4, -0.42, 0.045, 1.3, 9, 5);
            smile(t, 0, 2.27, -0.45, 0.24, 0.018);
          },
          shiny,
        );
        for (let i = 0; i < 6; i++)
          appears(m, [cos(i * 1.05) * 0.9, 1.2, sin(i * 1.05) * 0.9], () =>
            m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: -0.3 }, () =>
              m.at({ at: [cos(i * 1.05) * 0.85, 1.0 + (i % 3) * 0.35, sin(i * 1.05) * 0.85] }, () =>
                m.part(
                  ['neonpink', 'neonyellow', 'neongreen'][i % 3]!,
                  (t) => {
                    ball(t, 0, 0, 0, 0.06, 0.8, 8, 4);
                    pipe(t, [v(0.05, 0, 0), v(0.05, 0.26, 0), v(0.16, 0.2, 0)], 0.016, 4);
                  },
                  { glow: 0.9, casts: false },
                ),
              ),
            ),
          );
      },
    );
    m.solidRound(0, 0, 0.1, 3);
    m.place([0.72, 0.16, -0.35], 'play', 'dance', 150);
    m.place([-0.6, 0.16, 0.45], 'shop', 'dance', 20);
  },
});

/** The pass: ring the bell and the order goes up, and up. */
export const pass = piece({
  id: 'in_c202_3_pass',
  name: 'The pass, and the bell',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 2.7, 1.8, 4, 0.1), skin: skin('one') },
  build(o, m) {
    const x = o.w / 2;
    // The counter is a slice, with the filling showing.
    m.part('crust', (t) => soft(t, -x, x, 0.8, 0.94, -0.46, 0.46, 0.06), { gloss: 0.2 });
    m.part('waffle', (t) => soft(t, -x + 0.05, x - 0.05, 0.93, 0.955, -0.4, 0.4, 0.012), { gloss: 0.2 });
    m.part('salmon', (t) => soft(t, -x + 0.02, x - 0.02, 0.71, 0.81, -0.44, 0.42, 0.04), { gloss: 0.5 });
    m.at({ at: [0, 0, -0.4] }, () =>
      m.part('lettuce', (t) => frill(t, -x, x, 0.76, 0.24, 0.12, 3), { gloss: 0.35, crease: 30 }),
    );
    m.part(o.skin, (t) => soft(t, -x + 0.12, x - 0.12, 0, 0.72, -0.34, 0.36, 0.04), satin);
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 6; i++)
          soft(
            t,
            -x + 0.2 + i * ((o.w - 0.4) / 6),
            -x + 0.2 + (i + 0.5) * ((o.w - 0.4) / 6),
            0.06,
            0.66,
            -0.352,
            -0.3,
            0.01,
          );
      },
      flat,
    );
    m.toy(
      {
        name: 'the bell',
        kind: 'once',
        secs: 5.5,
        sound: 'ring',
        says: [
          'Order up!',
          'Up. Up. Bit more. Up.',
          'One club, hold the ladder.',
          'Table four wants it with everything. Everything.',
        ],
      },
      () => {
        m.part(
          'gold',
          (t) => {
            lathe(t, [p(0.17, 1.0), p(0.165, 1.05), p(0.1, 1.15), p(0, 1.17)], 14, x - 0.36, -0.12);
            ball(t, x - 0.36, 1.19, -0.12, 0.034, 1, 7, 4);
          },
          shiny,
        );
        m.part('ink', (t) => drum(t, x - 0.36, -0.12, 0.955, 1.0, 0.19, 14, 0.01), shiny);
        m.part('snow', (t) => drum(t, -0.25, 0, 0.955, 0.99, 0.32, 20, 0.015, 0.4), shiny);
        // The order: every layer a hand above the last, as far as there is ceiling.
        const stack: [string, number, (t: Tris) => void, number][] = [];
        const toast = (t: Tris) => soft(t, -0.27, 0.27, 0, 0.075, -0.27, 0.27, 0.035);
        const leaf = (t: Tris) => around(9, (c, s) => ball(t, c * 0.24, 0.02, s * 0.24, 0.09, 0.32, 7, 3));
        const slice = (t: Tris) => {
          for (const a of [-1, 1])
            for (const b of [-1, 1]) drum(t, a * 0.13, b * 0.13, 0, 0.05, 0.13, 12, 0.012);
        };
        const cheese = (t: Tris) =>
          board(t, [p(-0.36, 0.03), p(0, 0), p(0.36, 0.03), p(0.3, 0.05), p(-0.3, 0.05)], -0.29, 0.58);
        let y = 0.99;
        for (let k = 0; k < 3; k++)
          for (const [c, up, f, g] of [
            ['toast', 0.075, toast, 0.1],
            ['lettuce', 0.045, leaf, 0.3],
            ['tomato', 0.05, slice, 1],
            ['cheese', 0.05, cheese, 0.6],
          ] as const) {
            stack.push([c, y, f, g]);
            y += up;
          }
        stack.push(['toast', y, toast, 0.1]);
        stack.forEach(([c, y0, f, g], i) =>
          m.move({ k: 'open', way: [0, i * 0.115, 0] }, () =>
            m.at({ at: [-0.25, y0, 0], deg: (i % 5) * 7 - 12 }, () => m.part(c, f, { gloss: g })),
          ),
        );
        m.move({ k: 'open', way: [0, 13 * 0.115, 0] }, () => {
          m.part('larch', (t) => pipe(t, [v(-0.25, y, 0), v(-0.25, y + 0.42, 0)], 0.016, 5));
          m.part(
            'neonpink',
            (t) => board(t, [p(-0.25, y + 0.4), p(-0.52, y + 0.33), p(-0.25, y + 0.24)], -0.008, 0.016),
            satin,
          );
        });
      },
    );
    m.solid(-x, x, -0.46, 0.46, 0.95);
    m.place([-0.25, 0, 0.92], 'serve', 'serve', 0);
    m.place([0.35, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** A stool that is a tomato, from the inside. */
export const stool = piece({
  id: 'in_c202_3_stool',
  name: 'Tomato stool',
  shelf: 'seats',
  zero: 'middle',
  params: { skin: skin('tomato') },
  build(o, m) {
    m.part(
      'lettuce',
      (t) => {
        lathe(t, [p(0.17, 0), p(0.1, 0.05), p(0.055, 0.12), p(0.06, 0.34)], 10);
      },
      satin,
    );
    m.part(o.skin, (t) => drum(t, 0, 0, 0.33, 0.46, 0.25, 18, 0.05), shiny);
    m.part('coral', (t) => drum(t, 0, 0, 0.459, 0.466, 0.205, 16, 0), { gloss: 1, casts: false });
    m.part('butter', (t) => around(8, (c, s) => ball(t, c * 0.125, 0.468, s * 0.125, 0.02, 0.4, 5, 2)), {
      casts: false,
    });
  },
});

/** A table under a slice of cheese, which has gone a little at the corners. */
export const cheeseTable = piece({
  id: 'in_c202_3_table',
  name: 'Table with a cheese cloth',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 0.92, 0.6, 1.4, 0.02) },
  build(o, m) {
    const s = o.s / 2;
    m.part(
      'crust',
      (t) => {
        drum(t, 0, 0, 0, 0.06, 0.3, 14, 0.02);
        pipe(t, [v(0, 0.05, 0), v(0, 0.7, 0)], 0.055, 8);
      },
      satin,
    );
    m.part(
      'cheese',
      (t) => {
        soft(t, -s, s, 0.7, 0.76, -s, s, 0.025);
        for (const [a, b] of [
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ] as const) {
          const q = 0.72;
          facing(
            t,
            [
              v(a * s * q, 0.755, b * s),
              v(a * s * 1.0, 0.755, b * s * q),
              v(a * s * 1.22, 0.42, b * s * 1.22),
            ],
            [a, 0.6, b],
          );
          facing(
            t,
            [v(a * s * 1.0, 0.7, b * s * q), v(a * s * q, 0.7, b * s), v(a * s * 1.22, 0.42, b * s * 1.22)],
            [-a, -0.6, -b],
          );
        }
      },
      { gloss: 0.7, crease: 30 },
    );
    m.part(
      'snow',
      (t) => {
        for (const k of [-1, 1]) drum(t, k * s * 0.44, k * -0.06, 0.76, 0.78, 0.12, 12, 0.008, 0.15);
      },
      shiny,
    );
    m.at({ at: [-s * 0.44, 0.78, 0.06], scale: 1.15 }, () => good(m, 'burger', 1));
    m.at({ at: [s * 0.44, 0.78, -0.06], scale: 1.15 }, () => good(m, 'chips', 2));
    // Salt and pepper, holding hands.
    for (const k of [-1, 1])
      m.part(
        k > 0 ? 'snow' : 'slate',
        (t) => {
          lathe(t, [p(0.045, 0.76), p(0.035, 0.88), p(0.03, 0.9), p(0, 0.915)], 9, k * 0.055, s * 0.6);
        },
        shiny,
      );
    m.solid(-s, s, -s, s, 0.76);
    m.place([0, 0.47, s + 0.28], 'eat', 'sit', 0);
    m.place([0, 0.47, -s - 0.28], 'rest', 'sit', 180);
  },
});

/** A very large gherkin, in dark glasses, who has been on the menu for years. */
export const gherkin = piece({
  id: 'in_c202_3_gherkin',
  name: 'The gherkin',
  shelf: 'show',
  zero: 'middle',
  params: { skin: skin('moss') },
  build(o, m) {
    m.part(
      'wine',
      (t) => {
        soft(t, -0.62, 0.62, 0.1, 0.46, -0.42, 0.36, 0.09);
        soft(t, -0.62, 0.62, 0.3, 1.02, 0.22, 0.46, 0.1);
        for (const s of [-1, 1]) soft(t, s * 0.62 - 0.1, s * 0.62 + 0.1, 0.08, 0.68, -0.42, 0.36, 0.09);
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'the gherkin',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: [
          'I’m kind of a big dill.',
          'No pictures. I’m in a jar of a mood.',
          'They pick me out, you know. Every time.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.45, 0], by: 0.07, every: 0.75 }, () => {
          m.part(
            o.skin,
            (t) => {
              pipe(
                t,
                [
                  v(0, 0.44, -0.12),
                  v(0, 0.52, -0.1),
                  v(-0.02, 0.8, -0.02),
                  v(-0.02, 1.15, 0.04),
                  v(0.02, 1.48, 0.04),
                  v(0.05, 1.68, 0.0),
                  v(0.06, 1.74, -0.01),
                ],
                [0.1, 0.22, 0.27, 0.27, 0.23, 0.13, 0.04],
                13,
              );
              for (const s of [-1, 1])
                pipe(
                  t,
                  [v(s * 0.1, 0.5, -0.18), v(s * 0.13, 0.5, -0.46), v(s * 0.13, 0.14, -0.52)],
                  [0.08, 0.075, 0.07],
                  7,
                );
              pipe(t, bend([-0.24, 1.0, 0], [-0.52, 0.8, -0.04], [-0.6, 0.72, -0.12], 4), 0.055, 6);
              pipe(t, bend([0.22, 1.0, 0], [0.48, 0.8, -0.2], [0.24, 0.98, -0.42], 4), 0.055, 6);
            },
            { gloss: 0.7 },
          );
          m.part(
            'lettuce',
            (t) => {
              for (let i = 0; i < 22; i++) {
                const [a, h] = [i * 2.4, 0.62 + (i / 22) * 0.92];
                ball(t, cos(a) * 0.255 - 0.01, h, sin(a) * 0.255 + 0.02, 0.032, 0.8, 5, 3);
              }
            },
            { gloss: 0.5 },
          );
          m.at({ at: [0, 1.3, 0.0], scale: 1.2 }, () => glasses(m, 'ink', true));
          m.part('ink', (t) => smile(t, 0, 1.19, -0.215, 0.16, 0.012), shiny);
          // A drink, with a small cousin in it.
          m.part(
            'ice',
            (t) =>
              lathe(
                t,
                [p(0, 0.98), p(0.02, 0.98), p(0.02, 1.1), p(0.12, 1.24), p(0.125, 1.24), p(0.02, 1.08)],
                12,
                0.24,
                -0.45,
              ),
            { clear: true, gloss: 1 },
          );
          m.part('olive', (t) => ball(t, 0.24, 1.2, -0.45, 0.045, 1, 8, 5), shiny);
        });
      },
    );
    m.solid(-0.7, 0.7, -0.45, 0.46, 1.1);
  },
});

/** The sauce: squeezed, it does what sauce does. */
export const sauce = piece({
  id: 'in_c202_3_sauce',
  name: 'Bottle of sauce',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    h: size('Height', 1.7, 0.8, 2.4, 0.05),
    skin: skin('tomato'),
    way: size('Which way', 0, -90, 90, 5),
  },
  build(o, m) {
    const { h } = o;
    m.toy(
      {
        name: 'the sauce',
        kind: 'once',
        secs: 5,
        sound: 'pop',
        says: ['Pffffblt.', 'It always does that. Every single time.', 'Shake well. Stand back.'],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.03, every: 0.25 }, () => {
          m.part(
            o.skin,
            (t) =>
              lathe(
                t,
                [
                  p(0, 0),
                  p(h * 0.19, 0),
                  p(h * 0.21, h * 0.05),
                  p(h * 0.2, h * 0.24),
                  p(h * 0.175, h * 0.42),
                  p(h * 0.2, h * 0.6),
                  p(h * 0.17, h * 0.72),
                  p(h * 0.07, h * 0.78),
                  p(0, h * 0.78),
                ],
                18,
              ),
            shiny,
          );
          m.part(
            'snow',
            (t) => {
              lathe(
                t,
                [p(h * 0.105, h * 0.74), p(h * 0.1, h * 0.8), p(h * 0.03, h * 0.97), p(h * 0.02, h), p(0, h)],
                12,
              );
            },
            shiny,
          );
          m.part(
            'butter',
            (t) => board(t, round(14, h * 0.11, 0, h * 0.27, 1.2), -h * 0.215, 0.03, 0.01),
            flat,
          );
          m.part('tomato', (t) => ball(t, 0, h * 0.27, -h * 0.225, h * 0.055, 0.9, 9, 4), shiny);
        });
        during(m, 0.15, 0.7, () => {
          for (let i = 0; i < 6; i++)
            m.move({ k: 'ride', way: [0, 0.5, -0.3], every: 0.18, phase: i / 6 }, () =>
              m.part(
                o.skin,
                (t) => ball(t, 0, h + 0.05 + i * 0.03, -i * 0.05, 0.07 - i * 0.006, 1, 7, 4),
                shiny,
              ),
            );
        });
        during(m, 0.6, 4.9, () =>
          m.part(o.skin, (t) => splat(t, 0.1, 0.012, -1.0, 0.44, 4, 26), {
            gloss: 1,
            casts: false,
            crease: 0,
          }),
        );
      },
    );
  },
});

const slab = (m: RoomMaker, c: string, w: number, d: number): void =>
  m.part(c, (t) => box(t, -w / 2, w / 2, 0.002, 0.006, -d / 2, d / 2, ['y-']), flat);
/** The floor is toast: crumbs, a crust all round, and butter in the middle where it has gone in. */
export const toastFloor = piece({
  id: 'in_c202_3_toast',
  name: 'Toast for a floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 9, 2, 14, 0.1), d: size('Depth', 6, 2, 10, 0.1) },
  build(o, m) {
    slab(m, '#f3d7a2', o.w, o.d);
    m.part('butter', (t) => splat(t, 0.3, 0.009, 0.1, 2.0, 3, 40), { gloss: 0.8, casts: false, crease: 0 });
    m.part(
      'crust',
      (t) => {
        for (let i = 0; i < 60; i++) {
          const [x, z] = [
            (((i * 37) % 100) / 100 - 0.5) * (o.w - 0.4),
            (((i * 61) % 100) / 100 - 0.5) * (o.d - 0.4),
          ];
          if ((x - 0.3) * (x - 0.3) + z * z > 4.4) drum(t, x, z, 0.004, 0.012, 0.03 + (i % 4) * 0.014, 6, 0);
        }
      },
      flat,
    );
    m.part(
      'toast',
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, -o.w / 2, o.w / 2, -0.05, 0.03, (s * o.d) / 2 - 0.1, (s * o.d) / 2 + 0.1, 0.03);
          soft(t, (s * o.w) / 2 - 0.1, (s * o.w) / 2 + 0.1, -0.05, 0.03, -o.d / 2, o.d / 2, 0.03);
        }
      },
      { gloss: 0.1 },
    );
  },
});

/** Eight of them, in step, with most of somebody's lunch. */
export const ants = piece({
  id: 'in_c202_3_ants',
  name: 'Ants, with a takeaway',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { n: count('Ants', 8, 3, 12), apart: size('Apart', 0.52, 0.4, 1, 0.02), skin: skin('umber') },
  build(o, m) {
    const long = (o.n - 1) * o.apart;
    const cargo = [
      'flag',
      'crisp',
      'cheese',
      'tomato',
      'crisp',
      'gherkin',
      'cherry',
      'none',
      'cheese',
      'crisp',
      'tomato',
      'gherkin',
    ];
    m.toy(
      {
        name: 'the ants',
        kind: 'once',
        secs: 4,
        sound: 'scratch',
        says: [
          'Left, left, left, left, left, left. Right.',
          'It’s a takeaway. We’re taking it away.',
          'The one at the back’s only carrying a tune.',
          'We ordered it in 1998. It’s only just been dropped.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [-0.9, 0, 0], every: 4 }, () => {
          for (let i = 0; i < o.n; i++)
            m.at({ at: [-long / 2 + i * o.apart, 0, i % 2 ? 0.05 : -0.05] }, () =>
              m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.36, phase: i / 3 }, () => {
                m.part(
                  o.skin,
                  (t) => {
                    ball(t, 0.14, 0.12, 0, 0.095, 0.85, 9, 5);
                    ball(t, 0, 0.12, 0, 0.06, 1, 8, 5);
                    ball(t, -0.12, 0.15, 0, 0.085, 0.95, 9, 6);
                    for (const s of [-1, 1]) {
                      for (const k of [-1, 0, 1])
                        pipe(
                          t,
                          [v(k * 0.03, 0.12, s * 0.03), v(k * 0.07, 0.15, s * 0.11), v(k * 0.1, 0, s * 0.15)],
                          0.012,
                          4,
                        );
                      pipe(t, [v(-0.15, 0.2, s * 0.03), v(-0.22, 0.29, s * 0.07)], 0.009, 3);
                    }
                  },
                  { gloss: 0.7 },
                );
                m.part('snow', (t) => {
                  for (const s of [-1, 1]) ball(t, -0.19, 0.175, s * 0.042, 0.024, 1, 6, 4);
                });
                m.part('ink', (t) => {
                  for (const s of [-1, 1]) ball(t, -0.208, 0.175, s * 0.046, 0.012, 1, 5, 3);
                });
                const what = cargo[i]!;
                if (what === 'flag') {
                  m.part('larch', (t) => pipe(t, [v(0, 0.16, 0), v(0, 0.62, 0)], 0.013, 4));
                  m.part('tomato', (t) => facing2(t, [v(0, 0.6, 0), v(0, 0.42, 0), v(0.25, 0.51, 0)]), {
                    gloss: 0.3,
                  });
                } else if (what === 'crisp')
                  m.part(
                    'sunflower',
                    (t) => {
                      for (let k = 0; k < 6; k++) {
                        const [a, b] = [(k / 6 - 0.5) * 0.44, ((k + 1) / 6 - 0.5) * 0.44];
                        const [ya, yb] = [0.25 + a * a * 2.4, 0.25 + b * b * 2.4];
                        const w = 0.17 - Math.abs(k - 2.5) * 0.02;
                        facing2(t, [v(a, ya, -w), v(b, yb, -w), v(b, yb, w), v(a, ya, w)]);
                      }
                    },
                    { gloss: 0.3 },
                  );
                else if (what === 'cheese')
                  m.part('cheese', (t) => {
                    const q = [v(-0.18, 0.23, 0), v(0.16, 0.23, -0.17), v(0.16, 0.23, 0.17)];
                    const u = q.map(([a, b, c]) => v(a, b + 0.11, c));
                    facing(t, u, [0, 1, 0]);
                    facing(t, [q[0]!, q[1]!, u[1]!, u[0]!], [-0.4, 0, -1]);
                    facing(t, [q[0]!, q[2]!, u[2]!, u[0]!], [-0.4, 0, 1]);
                    facing(t, [q[1]!, q[2]!, u[2]!, u[1]!], [1, 0, 0]);
                  });
                else if (what === 'tomato' || what === 'gherkin') {
                  m.part(
                    what === 'tomato' ? 'tomato' : 'lettuce-',
                    (t) => drum(t, 0, 0, 0.225, 0.265, 0.19, 16, 0.012),
                    { gloss: 0.8 },
                  );
                  m.part(what === 'tomato' ? 'coral+' : 'lettuce+', (t) =>
                    drum(t, 0, 0, 0.262, 0.27, 0.145, 14, 0.002),
                  );
                } else if (what === 'cherry') {
                  m.part('jam', (t) => ball(t, 0, 0.34, 0, 0.15, 1, 11, 7), { gloss: 1 });
                  m.part('leaf', (t) => pipe(t, [v(0, 0.48, 0), v(0.06, 0.62, 0)], 0.012, 4));
                }
              }),
            );
        }),
    );
    m.place([0, 0, 0.9], 'watch', 'stand', 0);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C202-3',
  name: 'Club-sandwich tower',
  w: 10.4,
  d: 7.8,
  h: 3.7,
  dim: 0.25,
  floor: 'carpet',
  paper: 'plain',
  paint: {
    wall: 'waffle',
    wall2: 'crust',
    floor: 'crust',
    floor2: 'crust',
    trim: 'toast',
    wood: 'larch',
    one: 'teal',
    two: 'tomato',
    three: 'lettuce',
  },
  says: [
    'Mayo? Mind your head, it’s coming down.',
    'We cut it in triangles. The whole building.',
    'You’re sitting in the tomato layer. It’s the good layer.',
    'If it wobbles, hold on to the stick.',
    'Third floor: cheese. Fourth floor: also cheese.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.5, glass: true, c: 'leaf' },
    { kind: 'window', wall: 'front', along: 3, w: 2.4, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'front', along: -3, w: 2.4, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'back', along: -0.2, w: 2.5, h: 1.15, up: 1.4, bars: 'grid', c: 'leaf' },
    { kind: 'window', wall: 'left', along: -0.4, w: 1.9, h: 1.15, up: 1.4, bars: 'grid', c: 'leaf' },
  ],
  pieces: [
    { p: 'in_c202_3_toast', at: [0, 0, 0], o: { w: 10.0, d: 7.4 } },
    { p: 'in_c202_3_layers', wall: ['back', 0], o: { w: 10.3, h: 3.7, seed: 1 } },
    { p: 'in_c202_3_layers', wall: ['left', 0], o: { w: 7.6, h: 3.7, seed: 4 } },
    { p: 'in_c202_3_stick', at: [0.2, 0, 0.55], o: { h: 3.7, r: 1.2 } },
    { p: 'in_c202_3_pass', at: [3.1, 0, 2.3], deg: 14, o: { w: 2.8, skin: 'teal' } },
    { p: 'in_c202_3_stool', at: [2.2, 0, 1.25] },
    { p: 'in_c202_3_stool', at: [3.9, 0, 0.95] },
    { p: 'in_c202_3_gherkin', at: [-3.75, 0, 2.3], deg: 28 },
    { p: 'in_c202_3_table', at: [-3.1, 0, -0.9], deg: 16 },
    { p: 'in_c202_3_stool', at: [-2.88, 0, -0.17] },
    { p: 'in_c202_3_stool', at: [-3.32, 0, -1.63] },
    { p: 'in_c202_3_table', at: [3.3, 0, -1.75], deg: -12 },
    { p: 'in_c202_3_stool', at: [3.45, 0, -1.02] },
    { p: 'in_c202_3_stool', at: [3.15, 0, -2.48] },
    { p: 'in_c202_3_sauce', at: [-1.95, 0, 2.95], o: { h: 1.75, skin: 'tomato' } },
    { p: 'in_c202_3_sauce', at: [4.6, 0, 0.1], o: { h: 1.2, skin: 'sunflower' } },
    { p: 'in_tower_lamp', at: [1.7, 0, -3.2], o: { drop: 0.35, skin: 'tomato', power: 1.8 } },
    { p: 'in_tower_lamp', at: [-1.7, 0, -2.4], o: { drop: 0.35, skin: 'lettuce', power: 1.7 } },
    { p: 'in_c202_3_ants', at: [0.4, 0, -2.45], deg: -4, o: { n: 9 } },
    { p: 'in_doormat', at: [0, 0, -3.5], o: { w: 1.4, skin: 'leaf' } },
  ],
};
export default room;
