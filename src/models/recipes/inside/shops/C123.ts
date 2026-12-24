import { good } from '../../../kit/shelves/insideGoods';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  dome,
  drum,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type P2,
} from '../../../../inside/shapes';
import { appears, blot, flat, shiny, TAU } from './_highstreet';

/** The curtain theatre. You come in off the street and you're on: that's the stage, and they're all looking at you. */

/** The house: rows going up, all red, all facing you, and one of them has come every night. */
export const house = piece({
  id: 'in_c123_house',
  name: 'Seats, full of bears',
  shelf: 'seats',
  zero: 'back',
  solid: 'own',
  params: {
    w: size('Width', 7.4, 3, 12, 0.1),
    rows: count('Rows', 3, 1, 5),
    skin: skin('red'),
    step: skin('wine', 'Steps'),
  },
  build(o, m) {
    const D = 0.95;
    const n = Math.floor(o.w / 0.82);
    const rise = 0.28;
    for (let r = 0; r < o.rows; r++) {
      const z = -(o.rows - r) * D;
      const y = 0.06 + r * rise;
      m.part(o.step, (t) => soft(t, -o.w / 2, o.w / 2, 0, y, z, z + D + 0.01, 0.015, true), { gloss: 0.05 });
      m.part('gold', (t) => soft(t, -o.w / 2, o.w / 2, y - 0.045, y + 0.008, z - 0.02, z + 0.03, 0.01), {
        gloss: 0.8,
      });
      m.step(-o.w / 2, o.w / 2, z, z + D, y);
      const k = n - (r % 2);
      m.part(
        o.skin,
        (t) => {
          for (let i = 0; i < k; i++) {
            const x = (i - (k - 1) / 2) * 0.82;
            soft(t, x - 0.3, x + 0.3, y + 0.3, y + 0.44, z + 0.32, z + 0.76, 0.05);
            const top = Array.from({ length: 6 }, (_, q) =>
              p(x + cos((q / 5) * 3.14159) * 0.31, y + 0.78 + sin((q / 5) * 3.14159) * 0.16),
            );
            board(t, [p(x - 0.31, y + 0.3), p(x + 0.31, y + 0.3), ...top], z + 0.74, 0.11, 0.02);
          }
        },
        { gloss: 0.1 },
      );
      m.part(
        'gold',
        (t) => {
          for (let i = 0; i <= k; i++) {
            const x = (i - k / 2) * 0.82;
            soft(t, x - 0.04, x + 0.04, y, y + 0.56, z + 0.36, z + 0.82, 0.015);
          }
        },
        { gloss: 0.6 },
      );
      for (let i = 0; i < k; i++) {
        const x = (i - (k - 1) / 2) * 0.82;
        const id = r * 7 + i * 3;
        // Every third seat has somebody in it who paid in buttons.
        if (r === 1 && i === Math.floor(k / 2)) {
          m.toy(
            {
              name: 'keen teddy',
              kind: 'once',
              secs: 3,
              sound: 'cheer',
              says: [
                'He’s seen it a hundred and four times. He cries at the same bit.',
                'Encore! says the bear. You haven’t done anything yet.',
                'He’s waiting at the stage door. You came in by it.',
              ],
            },
            () =>
              m.move({ k: 'bob', way: [0, 0.3, 0], every: 0.5 }, () => {
                m.at({ at: [x, y + 0.44, z + 0.46], scale: 3.1 }, () => good(m, 'teddies', 0));
                m.part(
                  'tomato',
                  (t) => {
                    for (const s of [-1, 1])
                      for (let q = 0; q < 3; q++)
                        ball(
                          t,
                          x + s * 0.36 + (q - 1) * 0.08,
                          y + 0.98 + (q % 2) * 0.09,
                          z + 0.34,
                          0.06,
                          1,
                          6,
                          4,
                        );
                  },
                  { gloss: 0.4 },
                );
                m.part('leaf', (t) => {
                  for (const s of [-1, 1])
                    for (let q = 0; q < 3; q++)
                      pipe(
                        t,
                        [
                          v(x + s * 0.32, y + 0.72, z + 0.36),
                          v(x + s * 0.36 + (q - 1) * 0.08, y + 0.95 + (q % 2) * 0.09, z + 0.34),
                        ],
                        0.014,
                        4,
                      );
                });
              }),
          );
        } else if (id % 3 === 1)
          m.at({ at: [x, y + 0.44, z + 0.5], scale: 2.2, deg: (id % 7) * 5 - 15 }, () =>
            good(m, 'teddies', id),
          );
        else if (id % 2 === 0) m.place([x, y + 0.44, z + 0.46], 'watch', 'sit', 0);
      }
    }
  },
});

/** Lights along the edge, in shells, and somebody in a box who knows your next line. */
export const footlights = piece({
  id: 'in_c123_footlights',
  name: 'Footlights and prompter',
  shelf: 'lights',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 7, 2, 12, 0.1), n: count('Lights', 9, 3, 20) },
  build(o, m) {
    m.toy(
      {
        name: 'footlights',
        on: true,
        sound: 'click',
        says: ['Can’t see a thing. That’s the audience for you.', 'Find your light. No, that’s his light.'],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = ((i + 0.5) / o.n - 0.5) * o.w;
          if (Math.abs(x) < 0.5) continue;
          m.part(
            'gold',
            (t) => {
              for (let k = 0; k < 5; k++) {
                const a = (k / 4) * 3.14159;
                pipe(
                  t,
                  [v(x, 0.05, 0.12), v(x + cos(a) * 0.2, 0.05 + sin(a) * 0.24, 0.02)],
                  [0.02, 0.055],
                  5,
                );
              }
            },
            shiny,
          );
          m.part('bulb', (t) => ball(t, x, 0.11, -0.03, 0.075, 1, 8, 5), { glow: 1.4, casts: false });
        }
        m.lamp([-o.w * 0.3, 0.5, -0.5], 'marigold', 1.3, 4);
        m.lamp([o.w * 0.3, 0.5, -0.5], 'marigold', 1.3, 4);
      },
    );
    // The prompter's box; he's asleep, which is why nobody knows the second line.
    m.part(
      'mahogany',
      (t) => {
        const q = Array.from({ length: 9 }, (_, i) =>
          p(cos((i / 8) * 3.14159) * 0.42, sin((i / 8) * 3.14159) * 0.55),
        );
        board(t, q, 0.3, 0.05);
        for (let i = 0; i < 8; i++) {
          const [a, b] = [q[i]!, q[i + 1]!];
          t.push(
            a[0],
            a[1],
            -0.05,
            a[0],
            a[1],
            0.34,
            b[0],
            b[1],
            0.34,
            a[0],
            a[1],
            -0.05,
            b[0],
            b[1],
            0.34,
            b[0],
            b[1],
            -0.05,
          );
          t.push(
            b[0] * 0.96,
            b[1] * 0.96,
            0.34,
            a[0] * 0.96,
            a[1] * 0.96,
            0.34,
            a[0] * 0.96,
            a[1] * 0.96,
            -0.05,
            b[0] * 0.96,
            b[1] * 0.96,
            -0.05,
            b[0] * 0.96,
            b[1] * 0.96,
            0.34,
            a[0] * 0.96,
            a[1] * 0.96,
            -0.05,
          );
        }
      },
      { gloss: 0.5 },
    );
    m.toy(
      {
        name: 'prompter',
        kind: 'once',
        secs: 2.4,
        sound: 'tap',
        says: [
          'Psst! “To the woods!” No — sorry — that’s Thursday.',
          'Zzz — what? — “Hark!” It’s always “hark”.',
          'He has every line. He lost the order.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.14, -0.06], every: 0.8 }, () => {
          m.part('#e8b48f', (t) => ball(t, 0, 0.2, 0.08, 0.16, 1, 11, 7), { gloss: 0.3 });
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.15, 0.24, 0.1, 0.065, 1, 7, 4);
              box(t, -0.17, 0.17, 0.02, 0.05, -0.2, -0.04);
            },
            { gloss: 0.1 },
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) {
                pipe(
                  t,
                  Array.from({ length: 9 }, (_, i) =>
                    v(s * 0.06 + cos((i / 8) * TAU) * 0.045, 0.22 + sin((i / 8) * TAU) * 0.045, -0.085),
                  ),
                  0.008,
                  3,
                );
                ball(t, s * 0.06, 0.22, -0.075, 0.013, 1, 5, 3);
              }
            },
            flat,
          );
        }),
    );
  },
});

/** A tree. It has a very small part. */
export const tree = piece({
  id: 'in_c123_tree',
  name: 'Painted tree with feet',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 2.3, 1.4, 3.6, 0.1), who: count('Who', 0, 0, 2) },
  build(o, m) {
    const { h } = o;
    const says = [
      ['Atchoo. — Bless you, tree.', 'He’s been a tree for eleven years. He has roots here.'],
      ['Psst. Is my bark straight?', 'I had a line. It was “rustle”. They cut it.'],
      ['Nobody ever looks at the tree. … Hello.', 'I’m also the second soldier.'],
    ];
    m.toy({ name: 'tree', kind: 'once', secs: 2, sound: 'swish', says: says[o.who]! }, () =>
      m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.06, every: 0.6 }, () => {
        m.part(
          'oak',
          (t) =>
            board(
              t,
              [
                p(-0.2, 0.12),
                p(0.2, 0.12),
                p(0.13, h * 0.5),
                p(0.36, h * 0.66),
                p(0.24, h * 0.7),
                p(0.06, h * 0.58),
                p(-0.24, h * 0.72),
                p(-0.36, h * 0.66),
                p(-0.13, h * 0.48),
              ],
              -0.04,
              0.05,
            ),
          { gloss: 0.1 },
        );
        m.part('leaf', (t) => board(t, blot(h * 0.3, 0, h * 0.74, o.who + 2, 20, 0.86), -0.07, 0.05), {
          gloss: 0.1,
        });
        m.part(
          'lettuce',
          (t) => {
            for (const [x, y] of [
              [-0.2, 0.82],
              [0.22, 0.74],
              [0, 0.66],
              [0.05, 0.88],
            ] as const)
              board(t, blot(h * 0.075, x * h * 0.45, y * h, 3, 9), -0.08, 0.012);
          },
          flat,
        );
        m.part(
          'tomato',
          (t) => {
            for (const [x, y] of [
              [-0.34, 0.68],
              [0.36, 0.86],
              [0.1, 0.76],
              [-0.16, 0.94],
            ] as const)
              board(t, round(9, 0.055, x * h * 0.45, y * h), -0.085, 0.015);
          },
          flat,
        );
        // Hands. A tree has got to be held up by somebody.
        m.part(
          ['#f3c9a5', '#8a5a3c', '#e0a981'][o.who]!,
          (t) => {
            for (const s of [-1, 1])
              for (let k = 0; k < 4; k++)
                pipe(
                  t,
                  [v(s * 0.24, h * 0.42 + k * 0.05, 0.02), v(s * 0.155, h * 0.42 + k * 0.05, -0.055)],
                  0.025,
                  5,
                );
          },
          { gloss: 0.3 },
        );
        m.part(
          ['navy', 'tomato', 'plum'][o.who]!,
          (t) => {
            for (const s of [-1, 1]) {
              pipe(t, [v(s * 0.1, 0.45, 0.12), v(s * 0.1, 0.08, 0.1)], 0.075, 7);
            }
            pipe(t, [v(0, 1.2, 0.16), v(0, 0.45, 0.14)], [0.2, 0.18], 9);
          },
          { gloss: 0.1 },
        );
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1]) ball(t, s * 0.12, 0.05, 0.02, 0.1, 0.55, 8, 4);
          },
          shiny,
        );
      }),
    );
  },
});

/** The trapdoor. Tread on it, or don't; it isn't always up to you. */
export const trap = piece({
  id: 'in_c123_trap',
  name: 'Trapdoor and ghost',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 0.62, 0.4, 1.2, 0.02) },
  build(o, m) {
    const { s } = o;
    m.part('soot', (t) => box(t, -s, s, 0.002, 0.008, -s, s, ['y-']), flat);
    m.part(
      'gold',
      (t) =>
        pipe(t, [v(-s, 0.02, -s), v(s, 0.02, -s), v(s, 0.02, s), v(-s, 0.02, s), v(-s, 0.02, -s)], 0.025, 5),
      shiny,
    );
    m.toy(
      {
        name: 'trapdoor',
        tread: true,
        kind: 'once',
        secs: 3,
        sound: 'creak',
        says: [
          'Woooo. Is it me? Is it now?',
          'You’re early. I’m the ghost. I’m on page nine.',
          'Wooo. Mind my sheet. It’s the bed’s.',
        ],
      },
      () => {
        for (const k of [-1, 1])
          m.move({ k: 'open', axis: [0, 0, 1], at: [k * s, 0.02, 0], by: -k * 1.9, time: 0.15 }, () =>
            m.part(
              'oak',
              (t) => {
                soft(
                  t,
                  k < 0 ? -s + 0.02 : 0.01,
                  k < 0 ? -0.01 : s - 0.02,
                  0.01,
                  0.04,
                  -s + 0.03,
                  s - 0.03,
                  0.006,
                );
              },
              { gloss: 0.3 },
            ),
          );
        appears(m, [0, 0.03, 0], () =>
          m.move({ k: 'bob', way: [0, 0.18, 0], every: 1 }, () => {
            m.part(
              'snow',
              (t) => {
                const n = 18;
                const ring = (y: number, r: number, w: number) =>
                  Array.from({ length: n }, (_, i) =>
                    v(
                      cos((i / n) * TAU) * (r + (i % 3 ? 0 : w)),
                      y + (i % 3 ? w * 0.4 : 0),
                      sin((i / n) * TAU) * (r + (i % 3 ? 0 : w)),
                    ),
                  );
                const rows = [
                  ring(0.12, 0.42, 0.09),
                  ring(0.55, 0.32, 0.05),
                  ring(1.0, 0.26, 0.02),
                  ring(1.3, 0.24, 0),
                  ring(1.5, 0.15, 0),
                  ring(1.56, 0.02, 0),
                ];
                for (let r = 0; r + 1 < rows.length; r++)
                  for (let i = 0; i < n; i++) {
                    const j = (i + 1) % n;
                    t.push(
                      ...rows[r]![i]!,
                      ...rows[r + 1]![j]!,
                      ...rows[r]![j]!,
                      ...rows[r]![i]!,
                      ...rows[r + 1]![i]!,
                      ...rows[r + 1]![j]!,
                    );
                  }
                for (const k of [-1, 1])
                  pipe(
                    t,
                    [v(k * 0.2, 1.0, 0), v(k * 0.42, 1.16, -0.16), v(k * 0.44, 1.02, -0.22)],
                    [0.12, 0.09, 0.04],
                    7,
                  );
              },
              { gloss: 0.05, crease: 60 },
            );
            m.part(
              'ink',
              (t) => {
                for (const k of [-1, 1]) ball(t, k * 0.09, 1.32, -0.225, 0.045, 1.4, 7, 4);
                ball(t, 0, 1.15, -0.25, 0.045, 1.2, 7, 4);
              },
              flat,
            );
            m.part(
              'tomato',
              (t) => {
                for (const k of [-1, 1]) {
                  ball(t, k * 0.13, 0.06, -0.08, 0.1, 0.6, 8, 4);
                  pipe(t, [v(k * 0.13, 0.06, 0.02), v(k * 0.13, 0.26, 0.02)], 0.07, 7);
                }
              },
              shiny,
            );
          }),
        );
      },
    );
  },
});

/** The horse. There has been a disagreement. */
export const horse = piece({
  id: 'in_c123_horse',
  name: 'Horse in two halves',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { apart: size('Apart', 0.7, 0, 2, 0.05), skin: skin('waffle') },
  build(o, m) {
    const patchy = (at: readonly (readonly [number, number, number, number])[]) =>
      m.part(
        'walnut',
        (t) => {
          for (const [x, y, z, r] of at) ball(t, x, y, z, r, 1, 8, 4);
        },
        { gloss: 0.05 },
      );
    const legs = (x: number) => {
      m.part(
        o.skin,
        (t) => {
          for (const s of [-1, 1])
            pipe(
              t,
              [v(x + s * 0.13, 0.75, 0), v(x + s * 0.15, 0.4, -0.02), v(x + s * 0.13, 0.12, 0)],
              [0.15, 0.12, 0.13],
              9,
            );
        },
        { gloss: 0.05 },
      );
      m.part(
        'ink',
        (t) => {
          for (const s of [-1, 1])
            lathe(t, [p(0, 0), p(0.15, 0), p(0.12, 0.13), p(0, 0.13)], 10, x + s * 0.13, 0);
        },
        { gloss: 0.6 },
      );
    };
    m.toy(
      {
        name: 'front half',
        kind: 'once',
        secs: 2,
        sound: 'boing',
        says: [
          'Neigh. I carried this show.',
          'I do the talking. He does the walking. Did.',
          'Tell him I’m not speaking to him. — He heard.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.45 }, () =>
          m.at({ at: [o.apart * 0.5 + 0.2, 0, 0] }, () => {
            legs(0.2);
            m.part(
              o.skin,
              (t) => {
                pipe(
                  t,
                  [v(-0.12, 0.98, 0), v(0.25, 0.98, 0), v(0.42, 1.12, 0), v(0.55, 1.45, 0)],
                  [0.31, 0.3, 0.24, 0.17],
                  12,
                );
                pipe(t, [v(0.5, 1.52, 0), v(0.78, 1.42, 0), v(0.96, 1.33, 0)], [0.19, 0.15, 0.14], 10);
                for (const s of [-1, 1])
                  pipe(t, [v(0.47, 1.62, s * 0.09), v(0.44, 1.82, s * 0.11)], [0.06, 0.012], 6);
              },
              { gloss: 0.05 },
            );
            m.part(
              'tomato',
              (t) => {
                for (let i = 0; i < 6; i++)
                  ball(t, 0.42 - i * 0.035 + (i > 3 ? 0.02 : 0), 1.68 - i * 0.13, 0, 0.085, 1, 7, 4);
                ball(t, 0.58, 1.68, 0, 0.075, 1, 7, 4);
              },
              { gloss: 0 },
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) ball(t, 0.66, 1.52, s * 0.14, 0.055, 1, 8, 5);
                soft(t, 0.98, 1.09, 1.27, 1.33, -0.07, 0.07, 0.01);
              },
              { gloss: 0.5 },
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) {
                  ball(t, 0.68, 1.52, s * 0.18, 0.028, 1, 6, 4);
                  ball(t, 1.07, 1.39, s * 0.06, 0.02, 1, 5, 3);
                }
              },
              shiny,
            );
            patchy([
              [0.1, 1.1, -0.24, 0.13],
              [0.35, 0.95, -0.24, 0.09],
            ]);
          }),
        ),
    );
    m.toy(
      {
        name: 'back half',
        kind: 'once',
        secs: 2,
        sound: 'boing',
        says: ['I’m going solo.', 'Eleven years. I’ve never seen the audience.', 'He kicks. Well. I kick.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-o.apart * 0.5 - 0.4, 0, 0], by: 0.16, every: 0.5 }, () =>
          m.at({ at: [-o.apart * 0.5 - 0.2, 0, 0.2], deg: 24 }, () => {
            legs(-0.2);
            m.part(
              o.skin,
              (t) => {
                pipe(t, [v(0.14, 0.96, 0), v(-0.2, 1.0, 0), v(-0.42, 0.9, 0)], [0.3, 0.32, 0.24], 12);
              },
              { gloss: 0.05 },
            );
            m.part(
              'tomato',
              (t) => {
                for (let i = 0; i < 3; i++)
                  pipe(
                    t,
                    [
                      v(-0.6, 1.05, (i - 1) * 0.03),
                      v(-0.82, 0.95, (i - 1) * 0.06),
                      v(-0.84, 0.5, (i - 1) * 0.1),
                    ],
                    [0.05, 0.06, 0.012],
                    5,
                  );
              },
              { gloss: 0 },
            );
            patchy([
              [-0.25, 1.15, -0.24, 0.14],
              [-0.42, 0.85, -0.18, 0.09],
            ]);
            // …and out of the front of it, him.
            m.at({ at: [0.22, 0.12, 0], deg: -90 }, () => {
              m.part('#e0a981', (t) => ball(t, 0, 1.2, -0.02, 0.19, 1, 12, 7), { gloss: 0.3 });
              m.part('walnut', (t) => dome(t, 0, 1.23, 0.01, 0.2, 0.19, 12, 4), { gloss: 0.2 });
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.07, 1.22, -0.2, 0.02, 1.2, 6, 4);
                  pipe(t, bend([-0.06, 1.11, -0.2], [0, 1.15, -0.21], [0.06, 1.11, -0.2], 4), 0.01, 4);
                },
                flat,
              );
            });
          }),
        ),
    );
    m.solid(-o.apart * 0.5 - 0.9, -o.apart * 0.5 + 0.1, -0.25, 0.45, 1.2);
    m.solid(o.apart * 0.5 - 0.05, o.apart * 0.5 + 0.85, -0.3, 0.3, 1.2);
  },
});

/** Weather, on a rope: the moon comes down, and brings the understudy. */
export const moon = piece({
  id: 'in_c123_moon',
  name: 'Moon on a rope',
  shelf: 'show',
  zero: 'ceiling',
  params: {
    r: size('How big', 0.62, 0.3, 1.2, 0.02),
    low: size('Hangs down', 0.8, 0, 3, 0.1),
    way: size('Comes down', 1.1, 0.2, 3, 0.1),
  },
  build(o, m) {
    const y = -o.low - o.r;
    m.toy(
      {
        name: 'moon',
        sound: 'creak',
        says: [
          'The moon’s late. It’s always the moon.',
          'Down a bit. That’s Tuesday’s moon. Never mind.',
          'It’s made of cheese. The rope’s made of string. Hurry.',
        ],
      },
      () => {
        m.lamp([0, y - o.way * 0.5, -0.8], 'butter', 1.2, 4);
        m.move({ k: 'open', way: [0, -o.way, 0], time: 0.9 }, () => {
          m.part('crust', (t) => {
            for (const s of [-1, 1])
              pipe(t, [v(s * o.r * 0.4, y + o.r * 0.8, 0), v(s * o.r * 0.4, o.way + 0.2, 0)], 0.018, 4);
          });
          m.part(
            'butter',
            (t) => {
              const out: P2[] = Array.from({ length: 17 }, (_, i) =>
                p(cos(-1.9 + (i / 16) * 3.9) * o.r, y + sin(-1.9 + (i / 16) * 3.9) * o.r),
              );
              const inn: P2[] = Array.from({ length: 11 }, (_, i) =>
                p(
                  -o.r * 0.42 + cos(1.35 - (i / 10) * 2.7) * o.r * 0.78,
                  y + sin(1.35 - (i / 10) * 2.7) * o.r * 0.78,
                ),
              );
              board(t, [...out, ...inn], -0.08, 0.16, 0.02);
            },
            { glow: 0.6, gloss: 0.3 },
          );
          m.part(
            'ink',
            (t) => {
              ball(t, o.r * 0.62, y + o.r * 0.25, -0.09, 0.04, 1.3, 6, 4);
              pipe(
                t,
                bend(
                  [o.r * 0.4, y - o.r * 0.25, -0.09],
                  [o.r * 0.56, y - o.r * 0.4, -0.09],
                  [o.r * 0.72, y - o.r * 0.2, -0.09],
                  4,
                ),
                0.016,
                4,
              );
            },
            flat,
          );
          m.at({ at: [-o.r * 0.1, y - o.r * 0.98, -0.02], scale: 1.6 }, () => good(m, 'teddies', 4));
        });
      },
    );
    m.part(
      'sunflower',
      (t) => {
        for (const [x, d, r] of [
          [-1.3, 0.5, 0.17],
          [1.15, 0.9, 0.2],
          [1.75, 0.35, 0.14],
          [-1.9, 1.05, 0.2],
        ] as const)
          board(t, star(5, r, r * 0.45, x, -d), -0.03, 0.06);
      },
      { glow: 0.4, casts: false },
    );
    m.part(
      'crust',
      (t) => {
        for (const [x, d] of [
          [-1.3, 0.5],
          [1.15, 0.9],
          [1.75, 0.35],
          [-1.9, 1.05],
        ] as const)
          pipe(t, [v(x, 0.1, 0), v(x, -d + 0.14, 0)], 0.008, 3);
      },
      { casts: false },
    );
  },
});

/** Thunder. It's a baking tray's big brother. */
export const thunder = piece({
  id: 'in_c123_thunder',
  name: 'Thunder sheet',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 2.2, 1.4, 3.4, 0.1) },
  build(o, m) {
    const { h } = o;
    m.part(
      'birch',
      (t) => {
        for (const s of [-1, 1]) {
          pipe(t, [v(s * 0.62, 0, 0), v(s * 0.62, h, 0)], 0.045, 7);
          pipe(t, [v(s * 0.62, 0.05, -0.34), v(s * 0.62, 0.05, 0.34)], 0.045, 6);
        }
        pipe(t, [v(-0.72, h, 0), v(0.72, h, 0)], 0.05, 7);
      },
      { gloss: 0.4 },
    );
    m.toy(
      {
        name: 'thunder',
        kind: 'once',
        secs: 1.8,
        sound: 'roar',
        says: [
          'Thunder! — Not yet! — Sorry! — Thunder!',
          'Between storms we do biscuits on it.',
          'That’s the king’s cue. And the cat’s.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, h - 0.1, 0], by: 0.13, every: 0.13 }, () => {
          m.part(
            'chrome',
            (t) => {
              const n = 7;
              for (let i = 0; i < n; i++) {
                const [y0, y1] = [0.42 + (i / n) * (h - 0.62), 0.42 + ((i + 1) / n) * (h - 0.62)];
                const z = (k: number) => (k % 2 ? 0.05 : -0.05);
                const q = [
                  v(-0.48, y0, z(i)),
                  v(0.48, y0, z(i)),
                  v(0.48, y1, z(i + 1)),
                  v(-0.48, y1, z(i + 1)),
                ];
                t.push(
                  ...q[0]!,
                  ...q[2]!,
                  ...q[1]!,
                  ...q[0]!,
                  ...q[3]!,
                  ...q[2]!,
                  ...q[1]!,
                  ...q[2]!,
                  ...q[0]!,
                  ...q[2]!,
                  ...q[3]!,
                  ...q[0]!,
                );
              }
            },
            { gloss: 1, crease: 10 },
          );
          m.part(
            'tomato',
            (t) => {
              for (const s of [-1, 1])
                pipe(t, bend([s * 0.36, 0.46, 0], [s * 0.36, 0.28, -0.16], [s * 0.16, 0.46, 0], 4), 0.025, 5);
            },
            shiny,
          );
        });
        m.move({ k: 'flicker', at: [0, h + 0.4, 0], by: 0.4, rate: 3 }, () =>
          appears(m, [0, h + 0.4, 0], () =>
            m.part(
              'neonyellow',
              (t) =>
                board(
                  t,
                  [
                    p(0.05, h + 0.85),
                    p(-0.22, h + 0.42),
                    p(-0.03, h + 0.44),
                    p(-0.1, h + 0.12),
                    p(0.2, h + 0.56),
                    p(0.02, h + 0.54),
                  ],
                  -0.05,
                  0.08,
                ),
              { glow: 1.5, casts: false },
            ),
          ),
        );
        m.lamp([0, h, -0.8], 'neonblue', 3, 6);
      },
    );
    m.solid(-0.7, 0.7, -0.3, 0.3, h);
    m.place([0, 0, 0.75], 'work', 'work');
  },
});

/** Curtain, one side of it, held back with a rope as thick as an arm. */
export const drape = piece({
  id: 'in_c123_drape',
  name: 'Curtain, drawn back',
  shelf: 'walls',
  zero: 'middle',
  params: { h: size('Height', 4, 2, 6, 0.1), w: size('Width', 1.1, 0.5, 2.4, 0.1), skin: skin('red') },
  build(o, m) {
    const n = 8;
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n;
          pipe(
            t,
            [
              v(o.w / 2 - u * o.w, 0.02, (i % 2) * 0.1 - 0.05),
              v(o.w / 2 - u * o.w * 0.72, o.h * 0.2, (i % 2) * 0.08 - 0.04),
              v(o.w / 2 - u * o.w * 0.42, o.h * 0.4, (i % 2) * 0.05),
              v(o.w / 2 - u * o.w * 0.8, o.h * 0.72, (i % 2) * 0.08),
              v(o.w / 2 - u * o.w * 1.15, o.h, (i % 2) * 0.1 - 0.05),
            ],
            [0.13, 0.11, 0.07, 0.11, 0.13],
            7,
          );
        }
      },
      { gloss: 0.1 },
    );
    m.part(
      'gold',
      (t) => {
        const q = Array.from({ length: 13 }, (_, i) =>
          v(o.w * 0.3 + cos((i / 12) * TAU) * (o.w * 0.26 + 0.08), o.h * 0.4, sin((i / 12) * TAU) * 0.16),
        );
        pipe(t, q, 0.045, 6);
        ball(t, o.w * 0.04, o.h * 0.36, -0.1, 0.08, 1, 8, 5);
        pipe(t, [v(o.w * 0.04, o.h * 0.34, -0.1), v(o.w * 0.04, o.h * 0.22, -0.1)], [0.05, 0.09], 8);
        soft(t, -o.w * 0.5, o.w * 0.55, 0, 0.07, -0.16, 0.16, 0.02);
      },
      shiny,
    );
    m.solid(-o.w * 0.4, o.w * 0.5, -0.15, 0.15, o.h);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C123',
  name: 'Curtain theatre',
  w: 10.8,
  d: 8,
  h: 4.6,
  dim: 0.35,
  floor: 'boards',
  paper: 'dots',
  paint: {
    floor: 'waffle',
    floor2: 'pinewood',
    wall: 'dusk',
    wall2: 'butter',
    trim: 'gold',
    wood: 'mahogany',
    one: 'red',
    two: 'sunflower',
    three: 'teal',
  },
  says: [
    'You’re on! You’ve been on since the door.',
    'Louder! They can’t hear you in the biscuits.',
    'Bow. Just bow. It works for everything.',
    'It’s a comedy. The horse made it one.',
    'Five minutes, please! — For what? — For ever, it feels like.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.5, w: 1.7, h: 2.8, glass: false, c: 'tomato' },
    { kind: 'window', wall: 'front', along: 3.6, w: 1.2, h: 1.4, up: 1.2, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 'front', along: -3.4, w: 1.2, h: 1.4, up: 1.2, top: 'round', bars: 'cross' },
  ],
  pieces: [
    { p: 'in_c123_house', wall: ['back', 0], o: { w: 8.2, rows: 3 } },
    { p: 'in_c123_footlights', at: [0, 0, 0.45], deg: 180, o: { w: 7.2, n: 9 } },
    { p: 'in_c123_drape', at: [4.55, 0, 0.55], o: { h: 4.3, w: 1.1 } },
    { p: 'in_c123_drape', at: [-4.6, 0, 0.55], flip: true, o: { h: 4.3, w: 1 } },
    { p: 'in_c123_tree', at: [3.7, 0, -0.75], deg: 14, o: { h: 2.4, who: 0 } },
    { p: 'in_c123_tree', at: [2.6, 0, -0.35], deg: -4, o: { h: 2, who: 1 } },
    { p: 'in_c123_horse', at: [-2.3, 0, -1.15], deg: -8, o: { apart: 0.7 } },
    { p: 'in_c123_trap', at: [0.4, 0, -1.15] },
    { p: 'in_c123_moon', at: [2.0, 0, 0.6], o: { r: 0.6, low: 0.1, way: 1.2 } },
    { p: 'in_c123_thunder', at: [4.1, 0, -2.6], deg: 58, o: { h: 1.9 } },
    { p: 'in_till', at: [-4.2, 0, -2.7], deg: -60, o: { w: 1.4, skin: 'red', front: 'star' } },
  ],
};
export default room;
