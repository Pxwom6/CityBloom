import { count, piece, size, skin } from '../../../../inside/furniture';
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
  sin,
  soft,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import {
  appears,
  disc,
  during,
  flat,
  folk,
  glasses,
  matt,
  satin,
  scribble,
  shiny,
  smile,
  squiggle,
  TAU,
} from './_towers';

/** The dog-eared tower: writers. The walls are a page, and somebody has turned the corner down to keep their place. */

/** Lines ruled across a wall, and the red one down the side; a few of them written on, and crossed out. */
export const ruled = piece({
  id: 'in_c213_4_ruled',
  name: 'Wall like a page',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 9, 2, 14, 0.1),
    h: size('Height', 3.6, 2, 5, 0.05),
    margin: size('Margin', 1.1, 0, 3, 0.1),
    words: count('Lines of words', 5, 0, 9),
    seed: count('Another', 0, 0, 9),
    skin: skin('ivory'),
  },
  build(o, m) {
    const x = o.w / 2;
    m.part(o.skin, (t) => box(t, -x, x, 0, o.h, -0.02, 0, ['z+']), matt);
    const each = 0.34;
    m.part(
      'periwinkle',
      (t) => {
        for (let y = 0.3; y < o.h - 0.2; y += each)
          box(t, -x, x, y - 0.009, y + 0.009, -0.024, -0.02, ['z+']);
      },
      flat,
    );
    m.part(
      'coral',
      (t) => {
        if (o.margin > 0) box(t, x - o.margin - 0.012, x - o.margin + 0.012, 0, o.h, -0.026, -0.02, ['z+']);
      },
      flat,
    );
    m.part(
      'navy',
      (t) => {
        for (let i = 0; i < o.words; i++) {
          const y = o.h - 0.62 - i * each;
          const from = x - o.margin - 0.15;
          const long = o.w * (0.25 + (((i + o.seed) * 5) % 4) * 0.13);
          for (let a = from, k = 0; a > from - long; k++) {
            const l = 0.26 + (((k + i + o.seed) * 7) % 5) * 0.09;
            squiggle(t, a - l, a, y + 0.02, -0.03, 0.11, k + i);
            a -= l + 0.12;
          }
        }
      },
      flat,
    );
    m.part(
      'tomato',
      (t) => {
        for (let i = 1; i < o.words; i += 2) {
          const y = o.h - 0.6 - i * each;
          box(t, x - o.margin - o.w * 0.24, x - o.margin - 0.15, y - 0.012, y + 0.012, -0.034, -0.03, ['z+']);
        }
      },
      flat,
    );
  },
});

/** The corner, turned down. Tapped, it turns down further, and there's what was behind it. */
export const corner = piece({
  id: 'in_c213_4_corner',
  name: 'Corner turned down',
  shelf: 'show',
  zero: 'wall',
  params: { s: size('How big', 2.1, 1, 3, 0.1), skin: skin('ivory') },
  build(o, m) {
    const s = o.s;
    // Its zero is the corner itself, up at the top; the room is to the +x of it. Behind it: the night, and a note.
    m.part('navy', (t) => facing(t, [v(0, 0, -0.035), v(s, 0, -0.035), v(0, -s, -0.035)], [0, 0, -1]), matt);
    m.part(
      'neonyellow',
      (t) => {
        for (const [a, b, r] of [
          [0.16, 0.16, 0.05],
          [0.42, 0.12, 0.03],
          [0.12, 0.5, 0.035],
          [0.7, 0.14, 0.04],
          [0.3, 0.62, 0.028],
          [0.14, 0.78, 0.03],
        ] as const)
          board(
            t,
            Array.from({ length: 8 }, (_, i) =>
              p(
                a * s * 0.95 + cos((i / 8) * TAU) * (i % 2 ? r * 0.4 : r) * 1.4,
                -b * s * 0.95 + sin((i / 8) * TAU) * (i % 2 ? r * 0.4 : r) * 1.4,
              ),
            ),
            -0.05,
            0.012,
          );
      },
      { glow: 1, casts: false },
    );
    m.toy(
      {
        name: 'the turned-down corner',
        kind: 'once',
        secs: 3.6,
        sound: 'slide',
        says: [
          'There’s a note. It says: “Wrong corner.”',
          'Somebody’s place was here. Page four hundred and stairs.',
          'Never turn the corner down! …Ooh, what’s behind it?',
          'It says: “Buy milk.” It’s his best work.',
        ],
      },
      () => {
        // The note, on its string.
        m.move({ k: 'open', way: [0.1, -0.5, 0] }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [s * 0.3, -s * 0.05, 0], by: 0.1, every: 0.9 }, () => {
            m.part(
              'tomato',
              (t) => {
                pipe(t, [v(s * 0.3, 0.0, -0.06), v(s * 0.3, -s * 0.2, -0.07)], 0.01, 4);
              },
              satin,
            );
            m.part(
              'butter',
              (t) => soft(t, s * 0.3 - 0.26, s * 0.3 + 0.26, -s * 0.2 - 0.5, -s * 0.2, -0.085, -0.065, 0.01),
              matt,
            );
            m.part(
              'tomato',
              (t) => {
                const [a, b] = [s * 0.3, -s * 0.2 - 0.22];
                board(
                  t,
                  [
                    p(a, b - 0.15),
                    p(a + 0.16, b + 0.02),
                    p(a + 0.14, b + 0.11),
                    p(a + 0.07, b + 0.13),
                    p(a, b + 0.06),
                    p(a - 0.07, b + 0.13),
                    p(a - 0.14, b + 0.11),
                    p(a - 0.16, b + 0.02),
                  ],
                  -0.1,
                  0.015,
                );
              },
              satin,
            );
          }),
        );
        // The flap: the same three-cornered piece, folded over along its long side, and lifting.
        m.move({ k: 'open', axis: [0.7071, 0.7071, 0], at: [s / 2, -s / 2, -0.05], by: 0.5 }, () => {
          m.part(
            `${o.skin}-`,
            (t) => {
              const q = [v(s, 0, -0.05), v(0, -s, -0.05), v(s * 0.88, -s * 0.88, -0.42)];
              facing(t, q, [0, 0, -1]);
              facing(t, q, [0, 0, 1]);
            },
            matt,
          );
          m.part(
            'periwinkle',
            (t) => {
              for (let i = 1; i < 5; i++) {
                const u = i / 5;
                const a = v(s * (1 - u) + s * 0.88 * u, -s * 0.88 * u, -0.056 - 0.37 * u);
                const b = v(s * 0.88 * u, -s * (1 - u) - s * 0.88 * u, -0.056 - 0.37 * u);
                pipe(t, [a, b], 0.008, 3);
              }
            },
            flat,
          );
        });
      },
    );
    m.lamp([s * 0.4, -s * 0.4, -0.7], 'neonyellow', 0.6, 3);
  },
});

/** The ghost writer. Two sugars; they go straight through. */
export const ghost = piece({
  id: 'in_c213_4_ghost',
  name: 'Ghost writer',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('walnut') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.95, 0.95, 0.62, 0.73, -0.44, 0.44, 0.04);
        for (const s of [-1, 1]) soft(t, s * 0.68 - 0.2, s * 0.68 + 0.2, 0, 0.64, -0.36, 0.36, 0.03);
      },
      { gloss: 0.6 },
    );
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) for (const y of [0.2, 0.44]) ball(t, s * 0.68, y, -0.37, 0.03, 1, 7, 4);
      },
      shiny,
    );
    // Typewriter, and yesterday's pages.
    m.at({ at: [0, 0.73, -0.06], scale: 1.15 }, () => {
      m.part(
        'tomato',
        (t) => {
          soft(t, -0.27, 0.27, 0, 0.09, -0.18, 0.26, 0.03);
          soft(t, -0.25, 0.25, 0.05, 0.22, -0.18, 0.06, 0.04);
        },
        shiny,
      );
      m.part(
        'ink',
        (t) => {
          pipe(t, [v(-0.31, 0.24, -0.08), v(0.31, 0.24, -0.08)], 0.045, 9);
        },
        satin,
      );
      m.part(
        'snow',
        (t) => {
          box(t, -0.17, 0.17, 0.22, 0.62, -0.1, -0.09);
          for (let i = 0; i < 12; i++)
            drum(t, -0.165 + (i % 4) * 0.11, 0.11 + Math.floor(i / 4) * 0.05, 0.085, 0.115, 0.02, 6, 0.004);
        },
        satin,
      );
      m.part(
        'ink',
        (t) => {
          for (let i = 0; i < 4; i++)
            squiggle(t, -0.12, i === 3 ? 0.02 : 0.13, 0.55 - i * 0.07, -0.104, 0.03, i);
        },
        flat,
      );
    });
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 7; i++)
          soft(
            t,
            0.5 + (i % 2) * 0.015,
            0.82 + (i % 3) * 0.012,
            0.73 + i * 0.022,
            0.75 + i * 0.022,
            -0.22,
            0.2,
            0.004,
          );
      },
      matt,
    );
    m.part(
      'teal',
      (t) => {
        drum(t, -0.62, -0.14, 0.73, 0.88, 0.07, 11, 0.008, 0.08);
      },
      shiny,
    );
    m.part('coffee', (t) => disc(t, -0.62, 0.878, -0.14, 0.068, 11), shiny);
    m.toy(
      {
        name: 'the ghost writer',
        kind: 'once',
        secs: 3.4,
        sound: 'type',
        says: [
          'Boo. Comma.',
          'I write everybody’s books. Nobody’s seen me do it.',
          'It was a dark and stormy— oh, that was me. Sorry.',
          'I did a biscuit once. It went straight through.',
          'Chapter one: Whooooo. Chapter two: Whoooo did it?',
        ],
      },
      () => {
        m.move(
          { k: 'bob', way: [0, 0.16, 0], every: 2.6 },
          () =>
            m.at({ at: [0, 0.42, 0.86], scale: 1.2 }, () => {
              m.part(
                'snow',
                (t) => {
                  const n = 20;
                  const ring = (y: number, r: number, wave: number): V3[] =>
                    Array.from({ length: n }, (_, i) => {
                      const a = (i / n) * TAU;
                      const q = r * (1 + wave * cos(a * 5));
                      return v(cos(a) * q, y - (wave > 0 ? 0.07 * cos(a * 5) : 0), sin(a) * q);
                    });
                  const rows = [
                    ring(0.06, 0.4, 0.09),
                    ring(0.28, 0.33, 0.05),
                    ring(0.6, 0.29, 0),
                    ring(0.86, 0.27, 0),
                    ring(1.06, 0.2, 0),
                    ring(1.15, 0.09, 0),
                  ];
                  for (let j = 0; j + 1 < rows.length; j++)
                    for (let i = 0; i < n; i++) {
                      const k = (i + 1) % n;
                      const [a, b] = [rows[j]!, rows[j + 1]!];
                      facing(t, [a[i]!, a[k]!, b[k]!, b[i]!], [a[i]![0], 0.15, a[i]![2]]);
                    }
                  facing(t, rows[5]!, [0, 1, 0]);
                },
                { gloss: 0.4, glow: 0.22, crease: 50 },
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.095, 0.86, -0.255, 0.036, 1.4, 9, 5);
                  ball(t, 0, 0.72, -0.285, 0.035, 1.3, 9, 5);
                },
                shiny,
              );
              m.part('coral', (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.175, 0.77, -0.225, 0.035, 0.65, 7, 3);
              });
              m.at({ at: [0, 0.82, -0.055], scale: 1.16 }, () => glasses(m, 'gold'));
              m.part(
                'sunflower',
                (t) => {
                  pipe(t, [v(-0.24, 0.96, -0.12), v(-0.3, 0.94, 0.14)], 0.02, 6);
                },
                satin,
              );
              for (const s of [-1, 1])
                m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.26, phase: s > 0 ? 0 : 0.5 }, () =>
                  m.part(
                    'snow',
                    (t) => {
                      pipe(
                        t,
                        bend([s * 0.24, 0.66, -0.05], [s * 0.42, 0.52, -0.22], [s * 0.16, 0.5, -0.5], 5),
                        [0.09, 0.08, 0.07, 0.065],
                        8,
                      );
                    },
                    { gloss: 0.4, glow: 0.22 },
                  ),
                );
            }),
          false,
        );
        for (let i = 0; i < 3; i++)
          during(m, 0.6 + i * 0.9, 1.7 + i * 0.9, () =>
            m.move({ k: 'ride', way: [0.5 - i * 0.5, 1.1, -0.3], every: 1.6, phase: 0.4 }, () =>
              m.at({ at: [0, 1.1, -0.2], tip: i * 40 - 30 }, () => {
                m.part('snow', (t) => box(t, -0.16, 0.16, -0.2, 0.2, -0.006, 0.006), matt);
                m.part(
                  'ink',
                  (t) => {
                    for (let k = 0; k < 4; k++)
                      squiggle(t, -0.12, 0.12, 0.13 - k * 0.08, -0.008, 0.035, k + i);
                  },
                  flat,
                );
              }),
            ),
          );
      },
    );
    m.solid(-0.95, 0.95, -0.44, 0.44, 0.75);
    m.solidRound(0, 0.86, 0.36, 1.6);
    m.place([0.4, 0, -1.2], 'watch', 'stand', 180);
  },
});

/** Writer's block. It's oak. It has been here since March. */
export const block = piece({
  id: 'in_c213_4_block',
  name: 'Writer’s block',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1.25, 0.8, 1.8, 0.05), skin: skin('larch') },
  build(o, m) {
    const s = o.s / 2;
    m.toy(
      {
        name: 'writer’s block',
        kind: 'once',
        secs: 2.8,
        sound: 'creak',
        says: [
          'It’s writer’s block. Mind your toes.',
          'He’s been pushing it since March.',
          'Have you tried going round it?',
          'It moved! No. That was me.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, -s], by: 0.05, every: 0.7 }, () => {
          m.part(o.skin, (t) => soft(t, -s, s, 0, s * 2, -s, s, 0.09), { gloss: 0.5 });
          for (const [c, i] of [
            ['tomato', 0],
            ['lagoon', 1],
            ['sunflower', 2],
          ] as const)
            m.at({ at: [0, s, 0], deg: [0, 90, 0][i]!, lean: i === 2 ? 90 : 0 }, () => {
              m.part(
                c,
                (t) => {
                  const q = s * 0.8;
                  for (const [a, b, d, e] of [
                    [-q, q, q * 0.84, q],
                    [-q, q, -q, -q * 0.84],
                    [-q, -q * 0.84, -q, q],
                    [q * 0.84, q, -q, q],
                  ] as const)
                    box(t, a, b, d, e, -s - 0.02, -s, ['z+']);
                },
                satin,
              );
              // A pencil on one side, a question on the next.
              m.at({ tip: i === 0 ? 40 : 0 }, () =>
                m.part(
                  i === 1 ? 'navy' : 'ink',
                  (t) => {
                    if (i === 1) {
                      pipe(
                        t,
                        [
                          v(0.2 * s * 1.6, 0.32 * s, -s - 0.02),
                          v(0.1 * s, 0.6 * s, -s - 0.02),
                          v(-0.28 * s, 0.42 * s, -s - 0.02),
                          v(-0.2 * s, 0.12 * s, -s - 0.02),
                          v(0, -0.02 * s, -s - 0.02),
                          v(0, -0.24 * s, -s - 0.02),
                        ],
                        0.055,
                        6,
                      );
                      ball(t, 0, -0.5 * s, -s, 0.08, 1, 8, 5);
                    } else {
                      board(
                        t,
                        [
                          p(-0.1 * s, -0.36 * s),
                          p(0.1 * s, -0.36 * s),
                          p(0.1 * s, 0.6 * s),
                          p(-0.1 * s, 0.6 * s),
                        ],
                        -s - 0.03,
                        0.03,
                      );
                      board(
                        t,
                        [p(-0.1 * s, -0.4 * s), p(0.1 * s, -0.4 * s), p(0, -0.66 * s)],
                        -s - 0.03,
                        0.03,
                      );
                    }
                  },
                  satin,
                ),
              );
            });
        });
        // Pushing it: a mole, in a jumper, who had a very good idea in the bath and has lost it.
        m.at({ at: [0.15, 0, s + 0.52], deg: 0, scale: 1.3 }, () =>
          m.at({ lean: -20 }, () =>
            m.move({ k: 'bob', way: [0, 0, -0.05], every: 0.35 }, () =>
              folk(m, {
                c: 'slate',
                belly: 'mist',
                ear: 'none',
                muzzle: 'icing',
                nose: 'coral',
                arms: 'front',
                head: () => {
                  m.part(
                    'sunflower',
                    (t) => pipe(t, [v(0.21, 0.08, 0.1), v(0.24, 0.07, -0.16)], 0.018, 6),
                    satin,
                  );
                },
                body: () =>
                  m.part(
                    'coral',
                    (t) => lathe(t, [p(0.222, 0.1), p(0.22, 0.2), p(0.202, 0.34), p(0.15, 0.48)], 13),
                    matt,
                  ),
              }),
            ),
          ),
        );
        for (let i = 0; i < 3; i++)
          appears(m, [0.15, 1.5, s + 0.5], () =>
            m.move({ k: 'ride', way: [(i - 1) * 0.3, 0.35, 0], every: 0.7, phase: i / 3 }, () =>
              m.part('pool', (t) => ball(t, 0.15 + (i - 1) * 0.18, 1.42, s + 0.4, 0.04, 1.4, 6, 4), {
                gloss: 1,
                casts: false,
              }),
            ),
          );
      },
    );
    m.solid(-s, s, -s, s, s * 2);
    m.solidRound(0.15, s + 0.6, 0.3, 1.3);
  },
});

/** A ball of paper: a bad idea, thrown away nicely. */
function crumple(t: Tris, x: number, y: number, z: number, r: number, seed: number): void {
  const at = (i: number, j: number): V3 => {
    const a = (i / 7) * TAU;
    const e = (j / 4 - 0.5) * 3.1416;
    const k = r * (0.82 + (((i % 7) * 5 + j * 3 + seed) % 5) * 0.09);
    return v(x + cos(a) * cos(e) * k, y + sin(e) * k, z + sin(a) * cos(e) * k);
  };
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 4; j++) {
      const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const c = at(i + 0.5, j + 0.5);
      facing(t, j === 0 ? [q[0]!, q[2]!, q[3]!] : j === 3 ? [q[0]!, q[1]!, q[2]!] : q, [
        c[0] - x,
        c[1] - y,
        c[2] - z,
      ]);
    }
}
/** Ankle deep in first sentences; and a basket. */
export const basket = piece({
  id: 'in_c213_4_basket',
  name: 'Waste-paper basket ball',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: {
    n: count('Crumpled up', 34, 6, 50),
    w: size('Over', 4, 1, 8, 0.1),
    d: size('By', 2.4, 1, 6, 0.1),
    skin: skin('tomato'),
  },
  build(o, m) {
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const [a, b] = [
            (((i * i * 37 + i * 11) % 101) / 101 - 0.5) * o.w,
            (((i * i * 53 + i * 29 + 7) % 103) / 103 - 0.5) * o.d,
          ];
          const r = 0.08 + ((i * 7) % 5) * 0.014;
          if (a * a + b * b < 0.16) continue;
          crumple(t, a, r * 0.86, b, r, i);
        }
      },
      { ...matt, crease: 5 },
    );
    m.toy(
      {
        name: 'the basket',
        kind: 'once',
        secs: 4.4,
        sound: 'boing',
        says: [
          'Three points! And a full stop.',
          'Missed. That one was good, as well. Fetch it back.',
          'Chapter nine, from the halfway line…',
          'We’ve written nothing, but our arms are in great shape.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            lathe(t, [p(0, 0.02), p(0.24, 0.02), p(0.33, 0.62), p(0.36, 0.62), p(0.27, 0.0)], 16);
          },
          satin,
        );
        m.part(
          'snow',
          (t) => {
            for (let i = 0; i < 8; i++) {
              const a = (i / 8) * TAU;
              pipe(
                t,
                [
                  v(cos(a) * 0.262, 0.06, sin(a) * 0.262),
                  v(cos(a + 0.39) * 0.345, 0.58, sin(a + 0.39) * 0.345),
                ],
                0.012,
                4,
              );
              pipe(
                t,
                [
                  v(cos(a) * 0.262, 0.06, sin(a) * 0.262),
                  v(cos(a - 0.39) * 0.345, 0.58, sin(a - 0.39) * 0.345),
                ],
                0.012,
                4,
              );
            }
          },
          flat,
        );
        m.part(
          'snow',
          (t) => {
            for (const [a, b, c] of [
              [0, 0.56, 0],
              [0.14, 0.52, 0.1],
              [-0.15, 0.53, 0.04],
              [0.02, 0.5, -0.16],
            ] as const)
              crumple(t, a, b, c, 0.13, Math.round(a * 100) + 20);
          },
          { ...matt, crease: 5 },
        );
        // One in, one off the rim, one in.
        for (let i = 0; i < 3; i++) {
          const t0 = 0.1 + i * 1.4;
          during(m, t0, t0 + 1.15, () =>
            m.move({ k: 'ride', way: [-1.7, 0, 0], every: 1.2, phase: 1 - ((t0 / 1.2) % 1) }, () =>
              m.move(
                {
                  k: 'bob',
                  way: [0, i === 1 ? 1.1 : 1.35, 0],
                  every: 1.55,
                  phase: 1 - ((t0 / 1.55) % 1) + 0.13,
                },
                () =>
                  m.move({ k: 'spin', axis: [0, 0, 1], at: [1.7, 0.55, 0], rate: 1.2 }, () =>
                    m.part('snow', (t) => crumple(t, 1.7, 0.55, 0, 0.14, i), { ...matt, crease: 5 }),
                  ),
              ),
            ),
          );
        }
      },
    );
    m.solidRound(0, 0, 0.34, 0.65);
    m.place([1.5, 0, -0.7], 'play', 'stand', 115);
  },
});

/** The one good sentence, framed, with its own light, and a rope round it. */
export const sentence = piece({
  id: 'in_c213_4_sentence',
  name: 'One good sentence',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 1.9, 1, 3, 0.05) },
  build(o, m) {
    const [x, y] = [o.w / 2, o.w * 0.27];
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, -x, x, s * y - 0.09, s * y + 0.09, -0.11, 0, 0.035);
          soft(t, s * x - 0.09, s * x + 0.09, -y - 0.09, y + 0.09, -0.12, 0, 0.035);
        }
        for (const a of [-1, 1]) for (const b of [-1, 1]) ball(t, a * x, b * y, -0.08, 0.12, 1, 9, 5);
      },
      shiny,
    );
    m.part('butter', (t) => box(t, -x, x, -y, y, -0.03, 0, ['z+']), { ...matt, glow: 0.2 });
    m.toy(
      {
        name: 'the good sentence',
        dusk: true,
        sound: 'click',
        says: [
          'That’s it. That’s the one. Eleven years, that took.',
          'We don’t know what comes after it. Nobody dares.',
          'It’s got a lovely full stop. Come and see the full stop.',
        ],
      },
      () => {
        m.part(
          'navy',
          (t) => {
            squiggle(t, x * 0.34, x * 0.74, 0.06, -0.04, 0.13, 2);
            squiggle(t, -x * 0.12, x * 0.24, 0.06, -0.04, 0.13, 5);
            squiggle(t, -x * 0.72, -x * 0.22, 0.06, -0.04, 0.13, 1);
          },
          flat,
        );
        m.part('tomato', (t) => ball(t, -x * 0.79, -0.0, -0.04, 0.045, 1, 8, 5), shiny);
        m.part(
          'gold',
          (t) => {
            pipe(t, [v(0, y + 0.08, -0.06), v(0, y + 0.3, -0.16), v(0, y + 0.3, -0.36)], 0.022, 6);
            pipe(t, [v(-0.42, y + 0.28, -0.38), v(0.42, y + 0.28, -0.38)], 0.055, 8);
          },
          shiny,
        );
        m.part('bulb', (t) => pipe(t, [v(-0.38, y + 0.24, -0.38), v(0.38, y + 0.24, -0.38)], 0.035, 7), {
          glow: 1,
          casts: false,
        });
        m.lamp([0, y + 0.1, -0.5], 'amber', 1.5, 4.6);
      },
    );
  },
});

/** The bookworm. He's halfway through; so is the book. */
export const worm = piece({
  id: 'in_c213_4_worm',
  name: 'Bookworm',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato') },
  build(o, m) {
    const w = 0.95;
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1])
          m.at({}, () => {
            const q: P2[] = [p(0, 0.02), p(s * w, 0.12), p(s * w, 0.18), p(0, 0.08)];
            board(
              t,
              q.map(([a, b]) => p(a, b)),
              -0.72,
              1.44,
              0,
            );
          });
      },
      { gloss: 0.5 },
    );
    m.part(
      'ivory',
      (t) => {
        for (const s of [-1, 1]) {
          const arc = Array.from({ length: 9 }, (_, i) =>
            p(s * (i / 8) * w * 0.95, 0.1 + sin((i / 8) * 2.6) * 0.2 + (i / 8) * 0.07),
          );
          for (let i = 0; i < 8; i++) {
            const [a, b] = [arc[i]!, arc[i + 1]!];
            facing(
              t,
              [v(a[0], a[1], -0.68), v(b[0], b[1], -0.68), v(b[0], b[1], 0.68), v(a[0], a[1], 0.68)],
              [0, 1, 0],
            );
            for (const e of [-1, 1])
              facing(
                t,
                [
                  v(a[0], 0.06, e * 0.68),
                  v(b[0], 0.08, e * 0.68),
                  v(b[0], b[1], e * 0.68),
                  v(a[0], a[1], e * 0.68),
                ],
                [0, 0, e],
              );
          }
          facing(
            t,
            [
              v(s * w * 0.95, 0.1, -0.68),
              v(s * w * 0.95, 0.1, 0.68),
              v(s * w * 0.95, arc[8]![1], 0.68),
              v(s * w * 0.95, arc[8]![1], -0.68),
            ],
            [s, 0, 0],
          );
        }
      },
      { ...matt, crease: 40 },
    );
    m.part(
      'steel',
      (t) => {
        for (const s of [-1, 1])
          for (let i = 0; i < 7; i++)
            scribble(
              t,
              s * 0.28 - (s > 0 ? 0 : 0.42),
              s * 0.28 + (s > 0 ? 0.42 : 0),
              0.5 - i * 0.16,
              0.335,
              0.05,
              i + s,
            );
      },
      flat,
    );
    m.toy(
      {
        name: 'the bookworm',
        kind: 'once',
        secs: 2.8,
        sound: 'pop',
        says: [
          'It’s a bit dry, but the ending’s delicious.',
          'I’ve been all the way through it.',
          'Don’t tell me who did it! I haven’t eaten that bit.',
          'I prefer paperbacks. Hardbacks give me wind.',
        ],
      },
      () => {
        m.part(
          'cocoa',
          (t) => {
            for (const [a, b] of [
              [0.42, 0.05],
              [-0.42, -0.2],
            ] as const)
              disc(t, a, 0.345, b, 0.15, 14);
          },
          matt,
        );
        m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.7 }, () => {
          m.part(
            'slime',
            (t) => {
              for (let i = 0; i < 5; i++)
                ball(t, 0.42 - sin(i * 0.7) * 0.05, 0.3 + i * 0.13, 0.05 - i * 0.02, 0.125, 0.85, 11, 6);
              ball(t, 0.36, 0.97, -0.04, 0.17, 0.95, 13, 8);
            },
            { gloss: 0.6 },
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, 0.36 + s * 0.065, 1.0, -0.19, 0.024, 1.2, 7, 4);
              smile(t, 0.36, 0.91, -0.195, 0.1, 0.009);
            },
            shiny,
          );
          m.at({ at: [0.36, 0.955, -0.005], scale: 0.82 }, () => glasses(m, 'tomato'));
        });
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.42, 0.34, 0], by: 0.3, every: 0.7 }, () =>
          m.part(
            'slime',
            (t) =>
              pipe(
                t,
                [v(-0.42, 0.3, -0.2), v(-0.44, 0.48, -0.2), v(-0.54, 0.64, -0.2), v(-0.68, 0.68, -0.2)],
                [0.1, 0.095, 0.07, 0.02],
                9,
              ),
            { gloss: 0.6 },
          ),
        );
      },
    );
    m.solid(-w, w, -0.72, 0.72, 0.4);
    m.place([0, 0, -1.3], 'learn', 'stand', 180);
  },
});

/** An ink spill, and who stepped in it. */
export const ink = piece({
  id: 'in_c213_4_ink',
  name: 'Ink, spilt',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 0.7, 0.3, 1.4, 0.05) },
  build(o, m) {
    const r = o.r;
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 30; i++) {
          const at = (k: number): V3 => {
            const a = ((k % 30) / 30) * TAU;
            const q = r * (0.72 + 0.16 * sin(a * 3 + 1) + 0.12 * sin(a * 5 + 2));
            return v(cos(a) * q, 0.014, sin(a) * q * 0.8);
          };
          facing(t, [v(0, 0.014, 0), at(i), at(i + 1)], [0, 1, 0]);
        }
        for (let i = 0; i < 7; i++)
          for (const [a, b, q] of [
            [0, 0, 0.045],
            [0.055, 0.05, 0.018],
            [0.07, 0, 0.018],
            [0.055, -0.05, 0.018],
          ] as const)
            disc(t, r + 0.12 + i * 0.24 + a, 0.014, 0.1 + i * 0.09 + (i % 2 ? 0.09 : -0.09) + b, q, 7);
      },
      { gloss: 1, casts: false, crease: 0 },
    );
    m.at({ at: [-r * 0.5, 0.12, r * 0.3], tip: 96, deg: 20 }, () => {
      m.part(
        'glass',
        (t) => {
          drum(t, 0, 0, 0, 0.26, 0.16, 10, 0.03);
          drum(t, 0, 0, 0.26, 0.34, 0.08, 10, 0.01);
        },
        { gloss: 1 },
      );
      m.part('snow', (t) => box(t, -0.09, 0.09, 0.07, 0.19, -0.166, -0.16), matt);
    });
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C213-4',
  name: 'Dog-eared tower',
  w: 11,
  d: 8.4,
  h: 3.8,
  dim: 0.45,
  floor: 'boards',
  paper: 'plain',
  paint: {
    wall: 'rose',
    wall2: 'tomato',
    floor: 'larch',
    floor2: 'oak',
    trim: 'tomato',
    wood: 'walnut',
    one: 'tomato',
    two: 'navy',
    three: 'sunflower',
  },
  says: [
    'I’ve written “The”. I’m having a lie-down.',
    'Is it finished? It’s nearly started.',
    'Don’t step on chapter six.',
    'What rhymes with “deadline”? Anyone? “Bedtime”.',
    'I had it. It was brilliant. There was a duck in it.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.5, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 3.1, w: 2.2, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'front', along: -3.1, w: 2.2, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -2.1, w: 1.8, h: 1.5, up: 1.3, bars: 'cross', c: 'tomato' },
  ],
  pieces: [
    { p: 'in_c213_4_ruled', wall: ['back', 0], o: { w: 10.9, h: 3.72, margin: 1.2, words: 5 } },
    { p: 'in_c213_4_corner', at: [-5.42, 3.7, 4.15], o: { s: 2.1 } },
    { p: 'in_c213_4_sentence', wall: ['back', 0.6, 1.95], o: { w: 1.9 } },
    { p: 'in_tower_rope', at: [-0.6, 0, 3.4], o: { w: 2.2, n: 2 } },
    { p: 'in_c213_4_ghost', at: [2.9, 0, 1.7], deg: 16 },
    { p: 'in_c213_4_block', at: [-3.9, 0, 1.5], deg: 68, o: { s: 1.3 } },
    { p: 'in_c213_4_worm', at: [3.7, 0, -1.7], deg: -18, o: { skin: 'tomato' } },
    { p: 'in_c213_4_basket', at: [-0.5, 0, -0.6], o: { n: 36, w: 5.2, d: 3.2 } },
    { p: 'in_c213_4_ink', at: [-3.9, 0, -2.0], deg: -20, o: { r: 0.7 } },
    { p: 'in_bookcase', wall: ['left', 1.4], o: { w: 2.2, h: 2.2, skin: 'walnut' } },
    { p: 'in_floor_lamp', at: [-4.8, 0, -0.4], o: { kind: 'arc', skin: 'sunflower' } },
    { p: 'in_tower_lamp', at: [1.2, 0, -0.4], o: { drop: 0.4, skin: 'tomato', power: 2 } },
    { p: 'in_doormat', at: [0, 0, -3.8], o: { w: 1.4, skin: 'navy' } },
  ],
};
export default room;
