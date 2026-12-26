import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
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
  star,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { shiny, satin, matt, flat, TAU, rod, rope, lamp, eyes, bedding, sheet } from './_terraces';

/** The wall, folded like a fan: one colour to whoever comes from the left, another to whoever comes from the right. */
export const folds = piece({
  id: 'in_r103_3_folds',
  name: 'Folded wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 3, 0.4, 12, 0.05),
    h: size('Height', 3, 0.5, 4, 0.05),
    a: skin('lagoon'),
    b: skin('sunflower'),
  },
  build(o, m) {
    const n = Math.max(1, Math.round(o.w / 0.62));
    const e = o.w / n;
    const [z0, z1] = [-0.01, -0.24];
    for (const [c, s] of [
      [o.a, -1],
      [o.b, 1],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = 0; i < n; i++) {
            const mid = -o.w / 2 + e * (i + 0.5);
            const out = mid + (s * e) / 2;
            facing(t, [v(mid, 0, z1), v(out, 0, z0), v(out, o.h, z0), v(mid, o.h, z1)], [s, 0, -1.2]);
          }
        },
        { crease: 0, gloss: 0.1, casts: false },
      );
    m.part(
      'cream2',
      (t) => {
        for (let i = 0; i < n; i++) {
          const x = -o.w / 2 + e * i;
          for (const [y, up] of [
            [o.h, 1],
            [0, -1],
          ] as const)
            facing(t, [v(x, y, z0), v(x + e / 2, y, z1), v(x + e, y, z0)], [0, up, 0]);
        }
      },
      { crease: 0, casts: false },
    );
  },
});

/** A crane, folded out of one sheet as big as a tennis court. She flaps. She can't help it. */
export const crane = piece({
  id: 'in_r103_3_crane',
  name: 'Paper crane',
  shelf: 'show',
  zero: 'ceiling',
  solid: 'none',
  params: {
    s: size('How big', 1, 0.4, 2, 0.05),
    y: size('How far down', 1.3, 0.6, 2.5, 0.05),
    skin: skin('coral'),
  },
  build(o, m) {
    m.toy(
      {
        name: 'paper crane',
        kind: 'once',
        secs: 3.2,
        sound: 'swish',
        says: [
          'Flap. Flap. The candles don’t like it.',
          'She’s one sheet. Nobody remembers how.',
          'She’s going south. She’s got as far as the wardrobe.',
          'Careful, she’s a hundred years old. Since Monday.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.8 }, () =>
          m.at({ at: [0, -o.y, 0], scale: o.s }, () => {
            const both = (c: string, q: V3[][]) =>
              m.part(
                c,
                (t) => {
                  for (const f of q) sheet(t, f);
                },
                { crease: 0, gloss: 0.2 },
              );
            // The body: a kite with a ridge.
            both(o.skin, [
              [v(0, 0.16, -0.05), v(-0.2, -0.02, 0), v(0, -0.2, -0.36)],
              [v(0, 0.16, -0.05), v(0.2, -0.02, 0), v(0, -0.2, -0.36)],
              [v(0, 0.16, 0.05), v(-0.2, -0.02, 0), v(0, -0.2, 0.36)],
              [v(0, 0.16, 0.05), v(0.2, -0.02, 0), v(0, -0.2, 0.36)],
            ]);
            // Neck, head and tail.
            both(`${o.skin}-`, [
              [v(-0.09, -0.08, -0.2), v(0.0, -0.02, -0.26), v(0, 0.66, -0.68)],
              [v(0.09, -0.08, -0.2), v(0.0, -0.02, -0.26), v(0, 0.66, -0.68)],
              [v(-0.09, -0.08, 0.2), v(0, -0.02, 0.26), v(0, 0.62, 0.82)],
              [v(0.09, -0.08, 0.2), v(0, -0.02, 0.26), v(0, 0.62, 0.82)],
            ]);
            both(`${o.skin}+`, [
              [v(-0.035, 0.6, -0.64), v(0, 0.68, -0.66), v(0, 0.44, -0.94)],
              [v(0.035, 0.6, -0.64), v(0, 0.68, -0.66), v(0, 0.44, -0.94)],
            ]);
            for (const s of [-1, 1])
              m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.05, 0], by: s * 0.42, every: 0.8 }, () => {
                both(s > 0 ? `${o.skin}+` : o.skin, [
                  [v(s * 0.05, 0.1, -0.28), v(s * 0.05, 0.1, 0.02), v(s * 1.15, 0.42, 0.06)],
                ]);
                both(s > 0 ? o.skin : `${o.skin}-`, [
                  [v(s * 0.05, 0.1, 0.02), v(s * 0.05, 0.1, 0.3), v(s * 1.15, 0.42, 0.06)],
                ]);
              });
          }),
        ),
    );
    m.part('snow', (t) => rod(t, v(0, 0, 0), v(0, -o.y + 0.16 * o.s, 0), 0.006, 3), flat);
  },
});

/** Two grown-ups in a paper boat. It has never been out in the rain. */
export const boat = piece({
  id: 'in_r103_3_boat',
  name: 'Paper boat bed',
  shelf: 'beds',
  zero: 'back',
  solid: 'own',
  params: { skin: skin('snow'), quilt: skin('lagoon', 'Quilt') },
  build(o, m) {
    m.solid(-0.98, 0.98, -2.1, 0, 0.55);
    const [w, L] = [0.98, 2.35];
    const side = (s: number): V3[][] => [
      // From the middle of the side to each end: the hull, folded once.
      [v(s * 0.62, 0.02, -0.35), v(s * 0.62, 0.02, -L + 0.5), v(s * w, 0.52, -L / 2)],
      [v(s * 0.62, 0.02, -L + 0.5), v(0, 0.02, -L + 0.12), v(0, 0.98, -L - 0.16), v(s * w, 0.52, -L / 2)],
      [v(s * 0.62, 0.02, -0.35), v(s * w, 0.52, -L / 2), v(s * 0.9, 0.62, -0.03), v(s * 0.55, 0.02, -0.03)],
    ];
    m.part(
      o.skin,
      (t) => {
        for (const f of side(1)) sheet(t, f);
      },
      { crease: 0, gloss: 0.1 },
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        for (const f of side(-1)) sheet(t, f);
      },
      { crease: 0, gloss: 0.1 },
    );
    // The peak in the middle of a paper boat, which here is what one leans on.
    m.part('cream2', (t) => sheet(t, [v(-0.9, 0.3, -0.05), v(0, 1.24, -0.02), v(0.9, 0.3, -0.05)]), {
      crease: 0,
      gloss: 0.1,
    });
    m.part(
      'mist',
      (t) => {
        sheet(t, [v(0, 1.23, -0.035), v(0.012, 0.3, -0.06), v(-0.012, 0.3, -0.06)]);
      },
      { crease: 0, gloss: 0 },
    );
    m.at({ at: [0, 0, -0.12] }, () =>
      bedding(m, 1.26, 1.58, 0.14, o.quilt, { c2: 'snow', two: true, kind: 'stripes' }),
    );
    m.part(
      'tomato',
      (t) => {
        rod(t, v(0, 0.96, -L - 0.14), v(0, 1.26, -L - 0.14), 0.012, 4);
        sheet(t, [v(0, 1.26, -L - 0.14), v(0.24, 1.18, -L - 0.12), v(0, 1.08, -L - 0.14)]);
      },
      { crease: 0 },
    );
  },
});

/** The very fragile chair. There is a rope, there is a cushion of its own under it, and still people ask. */
export const fragile = piece({
  id: 'in_r103_3_chair',
  name: 'Very fragile chair',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('snow') },
  build(o, m) {
    m.solid(-0.62, 0.62, -0.62, 0.62, 0.9);
    m.part('coral', (t) => soft(t, -0.5, 0.5, 0, 0.1, -0.5, 0.5, 0.03), matt);
    for (const [x, z] of [
      [-0.62, -0.62],
      [0.62, -0.62],
      [-0.62, 0.62],
      [0.62, 0.62],
    ] as const)
      m.part(
        'brass',
        (t) => {
          lathe(t, [p(0, 0), p(0.1, 0), p(0.03, 0.05), p(0.022, 0.7), p(0, 0.72)], 8, x, z);
          ball(t, x, 0.76, z, 0.045, 1, 8, 5);
        },
        shiny,
      );
    const dip = (a: V3, b: V3): V3[] =>
      Array.from({ length: 6 }, (_, i) => {
        const k = i / 5;
        return v(a[0] + (b[0] - a[0]) * k, 0.68 - 0.62 * k * (1 - k), a[2] + (b[2] - a[2]) * k);
      });
    for (const [a, b] of [
      [v(-0.62, 0, -0.62), v(0.62, 0, -0.62)],
      [v(0.62, 0, -0.62), v(0.62, 0, 0.62)],
      [v(-0.62, 0, 0.62), v(0.62, 0, 0.62)],
      [v(-0.62, 0, -0.62), v(-0.62, 0, 0.62)],
    ] as const)
      rope(m, dip(a, b), 'tomato', 0.024);
    m.toy(
      {
        name: 'very fragile chair',
        kind: 'once',
        secs: 1.9,
        sound: 'type',
        says: [
          'Flump. Please don’t breathe near it.',
          'It’s up again. It always gets up again.',
          'Nobody has ever sat in it. A moth, once.',
          'It’s insured. So is the rope.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, -0.36, 0], time: 0.15 }, () =>
          m.at({ at: [0, 0.1, 0] }, () => {
            m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.4, 0.22], by: 1.45, time: 0.2 }, () =>
              m.part(
                o.skin,
                (t) => {
                  sheet(t, [
                    v(-0.22, 0.4, 0.22),
                    v(0.22, 0.4, 0.22),
                    v(0.22, 1.0, 0.28),
                    v(0, 1.06, 0.29),
                    v(-0.22, 1.0, 0.28),
                  ]);
                },
                { crease: 0, gloss: 0.1 },
              ),
            );
            m.part(
              `${o.skin}-`,
              (t) => {
                sheet(t, [
                  v(-0.24, 0.4, -0.24),
                  v(0.24, 0.4, -0.24),
                  v(0.24, 0.4, 0.24),
                  v(-0.24, 0.4, 0.24),
                ]);
              },
              { crease: 0, gloss: 0.1 },
            );
            m.part(
              o.skin,
              (t) => {
                for (const s of [-1, 1])
                  for (const z of [-1, 1]) {
                    sheet(t, [
                      v(s * 0.24, 0.4, z * 0.24),
                      v(s * 0.24, 0.4, z * 0.1),
                      v(s * 0.24, 0.001, z * 0.22),
                    ]);
                    sheet(t, [
                      v(s * 0.24, 0.4, z * 0.24),
                      v(s * 0.1, 0.4, z * 0.24),
                      v(s * 0.22, 0.001, z * 0.24),
                    ]);
                  }
              },
              { crease: 0, gloss: 0.1 },
            );
          }),
        ),
    );
  },
});

/** Rock, paper and scissors, who live together and have kept the score. */
export const rps = piece({
  id: 'in_r103_3_rps',
  name: 'Rock, paper, scissors',
  shelf: 'fun',
  zero: 'wall',
  params: { skin: skin('coral') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.85, 0.85, -0.06, 0, -0.34, 0, 0.015);
        for (const x of [-0.6, 0.6])
          board(
            t,
            [p(x - 0.02, -0.26), p(x + 0.02, -0.26), p(x + 0.02, -0.05), p(x - 0.02, -0.05)],
            -0.24,
            0.24,
          );
      },
      satin,
    );
    m.toy(
      {
        name: 'rock, paper and scissors',
        kind: 'once',
        secs: 2.4,
        sound: 'squeak',
        says: [
          'One, two, three: rock! It’s always rock. He’s a rock.',
          'Paper wins. Paper’s never let anyone forget it.',
          'Draw. Nobody knows how.',
          'Best of nine thousand and one.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.6 }, () =>
          m.at({ at: [0.56, 0, -0.18] }, () => {
            m.part(
              'stone',
              (t) =>
                lathe(t, [p(0, 0), p(0.17, 0), p(0.22, 0.1), p(0.17, 0.24), p(0.07, 0.31), p(0, 0.31)], 7),
              { crease: 20, gloss: 0 },
            );
            eyes(m, 0, 0.17, -0.18, 0.06, 0.034);
          }),
        );
        m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.6, phase: 0.33 }, () =>
          m.at({ at: [0, 0, -0.18], lean: 8 }, () => {
            m.part(
              'snow',
              (t) => {
                sheet(t, [
                  v(-0.17, 0, 0),
                  v(0.17, 0, 0),
                  v(0.17, 0.3, 0.02),
                  v(0.08, 0.42, 0.03),
                  v(-0.17, 0.42, 0.03),
                ]);
              },
              { crease: 0, gloss: 0 },
            );
            m.part(
              'mist',
              (t) => {
                for (const y of [0.08, 0.14]) box(t, -0.11, 0.11, y, y + 0.018, -0.012, 0);
                sheet(t, [v(0.17, 0.3, 0.008), v(0.08, 0.3, 0.0), v(0.08, 0.42, 0.018)]);
              },
              flat,
            );
            eyes(m, -0.02, 0.27, -0.01, 0.06, 0.034);
          }),
        );
        m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.6, phase: 0.66 }, () =>
          m.at({ at: [-0.56, 0, -0.18] }, () => {
            for (const s of [-1, 1]) {
              m.part(
                'teal',
                (t) =>
                  pipe(
                    t,
                    Array.from({ length: 13 }, (_, i) => {
                      const a = (i * TAU) / 12;
                      return v(s * 0.1 + cos(a) * 0.075, 0.09 + sin(a) * 0.085, 0);
                    }),
                    0.024,
                    5,
                  ),
                shiny,
              );
              m.part(
                'chrome',
                (t) =>
                  board(
                    t,
                    [p(s * 0.06, 0.15), p(s * 0.02, 0.19), p(-s * 0.1, 0.5), p(-s * 0.015, 0.24)],
                    s * 0.012 - 0.01,
                    0.018,
                  ),
                shiny,
              );
            }
            eyes(m, 0, 0.21, -0.04, 0.05, 0.032);
          }),
        );
      },
    );
  },
});

/** A dart folded from the gas bill, on the pile of paper it was taken from. */
export const dart = piece({
  id: 'in_r103_3_dart',
  name: 'Paper plane',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How wide it flies', 1.5, 0.5, 3, 0.1) },
  build(o, m) {
    m.solid(-0.34, 0.34, -0.26, 0.26, 0.62);
    for (let i = 0; i < 6; i++)
      m.at({ deg: [2, -4, 3, -2, 5, -1][i]! }, () =>
        m.part(
          i % 2 ? 'cream2' : 'snow',
          (t) => soft(t, -0.3, 0.3, i * 0.1, i * 0.1 + 0.096, -0.22, 0.22, 0.008),
          matt,
        ),
      );
    m.toy(
      {
        name: 'paper plane',
        kind: 'once',
        secs: 4,
        sound: 'whee',
        says: [
          'Whee! That was the gas bill.',
          'Twice round and home for tea.',
          'Mind your ears.',
          'It’s cleared the lamp. It has not always cleared the lamp.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [-o.r, 0, 0], rate: 0.5 }, () =>
          m.move({ k: 'open', way: [0, 1.35, 0], time: 0.7 }, () =>
            m.at({ at: [0, 0.68, 0], tip: 12 }, () => {
              m.part(
                'snow',
                (t) => {
                  for (const s of [-1, 1])
                    sheet(t, [v(0, 0.03, -0.46), v(s * 0.3, 0.08, 0.3), v(s * 0.02, 0.03, 0.3)]);
                },
                { crease: 0, gloss: 0.1 },
              );
              m.part(
                'tomato',
                (t) => {
                  for (const s of [-1, 1])
                    sheet(t, [v(s * 0.2, 0.066, 0.05), v(s * 0.3, 0.084, 0.3), v(s * 0.2, 0.066, 0.3)]);
                },
                { crease: 0, gloss: 0.1 },
              );
              m.part('mist', (t) => sheet(t, [v(0, 0.03, -0.46), v(0, 0.03, 0.3), v(0, -0.1, 0.3)]), {
                crease: 0,
                gloss: 0,
              });
            }),
          ),
        ),
    );
  },
});

/** A fan that opens: twelve sticks, and a cherry branch painted on by an aunt. */
export const fan = piece({
  id: 'in_r103_3_fan',
  name: 'Fan on the wall',
  shelf: 'show',
  zero: 'wall',
  params: { r: size('How big', 1, 0.5, 2, 0.05), a: skin('tomato'), b: skin('cream2') },
  build(o, m) {
    const n = 11;
    const a = 0.27;
    m.toy(
      {
        name: 'fan',
        on: true,
        sound: 'swish',
        says: [
          'Shut. It’s warm already.',
          'Open. Ooh, that’s better.',
          'Auntie painted it. That one’s a thumb.',
        ],
      },
      () => {
        for (let i = 0; i < n; i++)
          m.move({ k: 'open', axis: [0, 0, 1], at: [0, 0, 0], by: (i - 5) * a, time: 0.5 }, () => {
            const z = -0.03 - i * 0.004;
            const [x0, x1, y0] = [0.36 * o.r * 0.137, o.r * 0.137, 0.36 * o.r];
            m.part(
              i % 2 ? o.a : o.b,
              (t) => board(t, [p(-x0, y0), p(x0, y0), p(x1, o.r), p(-x1, o.r)], z, 0.004),
              flat,
            );
            m.part(
              i % 2 ? `${o.a}-` : o.a,
              (t) =>
                board(
                  t,
                  [p(-x1, o.r), p(x1, o.r), p(x1 * 0.94, o.r * 0.94), p(-x1 * 0.94, o.r * 0.94)],
                  z - 0.004,
                  0.004,
                ),
              flat,
            );
            m.part(
              'larch',
              (t) =>
                board(
                  t,
                  [p(-0.014, -0.08), p(0.014, -0.08), p(0.022, y0 + 0.03), p(-0.022, y0 + 0.03)],
                  z,
                  0.004,
                ),
              flat,
            );
          });
      },
    );
    m.part('brass', (t) => ball(t, 0, 0, -0.08, 0.04, 1, 8, 4), shiny);
  },
});

/** Cut out all at once, holding hands. The one in the middle was never going to do as it was told. */
export const chain = piece({
  id: 'in_r103_3_chain',
  name: 'Paper people',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2.4, 0.8, 8, 0.1), c: skin('coral') },
  build(o, m) {
    const n = Math.round(o.w / 0.34);
    const e = o.w / n;
    m.part(
      o.c,
      (t) => {
        for (let i = 0; i < n; i++) {
          const x = -o.w / 2 + e * (i + 0.5);
          const up = i === Math.floor(n / 2) ? -1 : 1;
          const y = (q: number) => (up > 0 ? q : 0.46 - q);
          const flip = (q: [number, number][]) => {
            const l = q.map(([a, b]) => p(x + a, y(b)));
            return up > 0 ? l : l.reverse();
          };
          board(t, round(9, 0.075, x, y(0.4)), -0.02, 0.012);
          board(
            t,
            flip([
              [-0.05, 0.14],
              [0.05, 0.14],
              [0.05, 0.32],
              [-0.05, 0.32],
            ]),
            -0.02,
            0.012,
          );
          board(
            t,
            flip([
              [-0.11, 0.08],
              [0.11, 0.08],
              [0.05, 0.22],
              [-0.05, 0.22],
            ]),
            -0.021,
            0.012,
          );
          for (const s of [-1, 1])
            box(
              t,
              x + s * 0.05 - 0.02,
              x + s * 0.05 + 0.02,
              Math.min(y(0), y(0.1)),
              Math.max(y(0), y(0.1)),
              -0.02,
              -0.008,
            );
          box(t, x - e / 2, x + e / 2, y(0.28) - 0.018, y(0.28) + 0.018, -0.02, -0.008);
        }
      },
      flat,
    );
  },
});

/** A star, folded and lit, on the floor where stars end up. */
export const lantern = piece({
  id: 'in_r103_3_lantern',
  name: 'Paper lantern',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 0.9, 0.4, 1.6, 0.05), skin: skin('butter') },
  build(o, m) {
    m.solidRound(0, 0, 0.24, o.h);
    lamp(
      m,
      {
        name: 'paper lantern',
        at: [0, o.h * 0.6, -0.4],
        c: 'flame',
        power: 1.15,
        reach: 4.4,
        says: ['Glow.', 'It’s paper all the way in.'],
      },
      () => {
        for (const [c, odd] of [
          [o.skin, 0],
          [`${o.skin}-`, 1],
        ] as const)
          m.part(
            c,
            (t: Tris) => {
              const N = 5;
              for (let k = 0; k < N; k++)
                for (let i = 0; i < 8; i++) {
                  if ((i + k) % 2 !== odd) continue;
                  const [y0, y1] = [0.06 + (k * (o.h - 0.1)) / N, 0.06 + ((k + 1) * (o.h - 0.1)) / N];
                  const [a, b] = [((i + (k % 2) / 2) * TAU) / 8, ((i + 1 + (k % 2) / 2) * TAU) / 8];
                  const R = 0.23;
                  facing(
                    t,
                    [
                      v(cos(a) * R, y0, sin(a) * R),
                      v(cos(b) * R, y0, sin(b) * R),
                      v(cos(b) * R, y1, sin(b) * R),
                      v(cos(a) * R, y1, sin(a) * R),
                    ],
                    [cos((a + b) / 2), 0, sin((a + b) / 2)],
                  );
                }
            },
            { crease: 0, glow: 0.6, casts: false },
          );
      },
    );
    m.part(
      'coral',
      (t) => {
        drum(t, 0, 0, 0, 0.06, 0.25, 8);
        drum(t, 0, 0, o.h - 0.04, o.h, 0.24, 8);
      },
      satin,
    );
  },
});

/** Stars cut out on the floor, for a rug: a round of paper with corners missing. */
export const snowflake = piece({
  id: 'in_r103_3_flake',
  name: 'Paper snowflake rug',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1.2, 0.5, 3, 0.1), a: skin('snow'), b: skin('lagoon') },
  build(o, m) {
    const lay = (q: readonly (readonly [number, number])[], y: number) => q.map(([x, z]) => v(x, y, z));
    m.part(o.a, (t) => facing(t, lay(star(12, o.r, o.r * 0.86), 0.012), [0, 1, 0]), flat);
    m.part(
      o.b,
      (t) => {
        for (let i = 0; i < 6; i++) {
          const a = (i * TAU) / 6;
          const at = (r: number, q: number): V3 => v(cos(a + q) * r * o.r, 0.016, sin(a + q) * r * o.r);
          facing(t, [at(0.34, 0), at(0.55, 0.17), at(0.78, 0), at(0.55, -0.17)], [0, 1, 0]);
          facing(t, [at(0.5, 0.52), at(0.66, 0.44), at(0.8, 0.52), at(0.66, 0.6)], [0, 1, 0]);
          facing(t, [at(0.14, 0.52), at(0.3, 0.3), at(0.36, 0.52), at(0.3, 0.74)], [0, 1, 0]);
        }
      },
      flat,
    );
  },
});

/** One sheet, no scissors. It's the elephant in the room, and nobody has brought it up. */
export const elephant = piece({
  id: 'in_r103_3_elephant',
  name: 'Paper elephant in the room',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    s: size('How big', 1.1, 0.5, 1.6, 0.05),
    skin: skin('periwinkle'),
    inside: skin('cream2', 'Back of the paper'),
  },
  build(o, m) {
    const k = o.s;
    m.solid(-0.95 * k, 0.85 * k, -0.36 * k, 0.36 * k, 1.4 * k);
    m.at({ scale: k }, () => {
      const [S, A, R] = [v(-0.35, 1.42, 0), v(0.15, 1.52, 0), v(0.72, 1.2, 0)];
      const both = (t: Tris, q: readonly (readonly [number, number, number])[]) => {
        for (const z of [-1, 1])
          sheet(
            t,
            q.map((c) => v(c[0], c[1], c[2] * z)),
          );
      };
      const [B1, B2, F1, F2, H1, H2] = [
        v(-0.1, 0.62, 0.36),
        v(0.34, 0.64, 0.36),
        v(-0.5, 0, 0.32),
        v(-0.16, 0, 0.34),
        v(0.4, 0, 0.34),
        v(0.78, 0, 0.3),
      ];
      const paper = { crease: 0, gloss: 0 };
      m.part(
        o.skin,
        (t) => {
          both(t, [S, A, B1]);
          both(t, [A, R, B2]);
          both(t, [S, B1, F2, F1]);
          both(t, [R, H2, H1, B2]);
        },
        paper,
      );
      m.part(
        `${o.skin}-`,
        (t) => {
          both(t, [A, B2, B1]);
          both(t, [R, v(0.84, 0.6, 0.05), H2]);
          both(t, [B1, B2, v(0.12, 0.66, 0)]);
        },
        paper,
      );
      m.part(
        `${o.skin}+`,
        (t) => {
          both(t, [R, v(0.95, 0.72, 0), v(0.86, 0.66, 0.05)]);
          both(t, [F1, F2, v(-0.33, 0.2, 0.36)]);
          both(t, [H1, H2, v(0.59, 0.2, 0.35)]);
        },
        paper,
      );
      m.toy(
        {
          name: 'elephant',
          kind: 'once',
          secs: 2.8,
          sound: 'toot',
          says: [
            'So. Nobody’s going to mention it.',
            'It’s the elephant in the room.',
            'It never forgets a fold.',
            'One cup of tea and it’s a hat again.',
          ],
        },
        () => {
          m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.4, 1.2, 0], by: 0.07, every: 1.2 }, () => {
            const [T, W, C, N] = [
              v(-0.62, 1.46, 0),
              v(-0.92, 1.16, 0),
              v(-0.66, 0.84, 0.25),
              v(-0.34, 0.86, 0.33),
            ];
            m.part(
              o.skin,
              (t) => {
                both(t, [T, W, C]);
                both(t, [S, T, C]);
              },
              paper,
            );
            m.part(
              `${o.skin}-`,
              (t) => {
                both(t, [S, C, N]);
                both(t, [W, v(-0.98, 0.8, 0.07), C]);
              },
              paper,
            );
            m.part(
              'snow',
              (t) => {
                both(t, [v(-0.8, 0.86, 0.17), v(-0.72, 0.8, 0.22), v(-1.08, 0.66, 0.24)]);
              },
              paper,
            );
            m.part(
              'ink',
              (t) => {
                for (const z of [-1, 1]) ball(t, -0.76, 1.16, z * 0.125, 0.034, 1.1, 7, 4);
              },
              shiny,
            );
            // The trunk goes up for a toot.
            m.move({ k: 'open', axis: [0, 0, 1], at: [-0.95, 0.98, 0], by: -1.1, time: 0.4 }, () => {
              m.part(
                o.skin,
                (t) => {
                  both(t, [W, v(-0.98, 0.8, 0.09), v(-1.1, 0.5, 0.06), v(-1.08, 0.84, 0)]);
                  both(t, [v(-1.1, 0.5, 0.06), v(-1.2, 0.2, 0.05), v(-1.32, 0.3, 0)]);
                },
                paper,
              );
              m.part(
                `${o.skin}+`,
                (t) => {
                  both(t, [v(-1.08, 0.84, 0), v(-1.1, 0.5, 0.06), v(-1.32, 0.3, 0)]);
                  both(t, [v(-1.2, 0.2, 0.05), v(-1.32, 0.3, 0), v(-1.46, 0.36, 0.01)]);
                },
                paper,
              );
            });
            for (const z of [-1, 1])
              m.move(
                { k: 'swing', axis: [0, 1, 0], at: [-0.52, 1, z * 0.16], by: z * 0.32, every: 0.6 },
                () => {
                  const e = (x: number, y: number, d: number) => v(x, y, d * z);
                  m.part(
                    o.skin,
                    (t) => {
                      sheet(t, [e(-0.56, 1.36, 0.1), e(-0.12, 1.36, 0.5), e(-0.02, 0.98, 0.56)]);
                    },
                    paper,
                  );
                  m.part(
                    `${o.skin}+`,
                    (t) => {
                      sheet(t, [
                        e(-0.56, 1.36, 0.1),
                        e(-0.02, 0.98, 0.56),
                        e(-0.24, 0.66, 0.46),
                        e(-0.58, 0.86, 0.27),
                      ]);
                    },
                    paper,
                  );
                  m.part(
                    o.inside,
                    (t) => {
                      sheet(
                        t,
                        [
                          e(-0.44, 1.2, 0.25),
                          e(-0.14, 1.0, 0.5),
                          e(-0.27, 0.8, 0.44),
                          e(-0.48, 0.92, 0.31),
                        ].map((c) => v(c[0], c[1], c[2] + z * 0.02)),
                      );
                    },
                    paper,
                  );
                },
              );
          });
        },
      );
    });
  },
});

/** The paper-fan flats: everything in it is folded, and it is all very well until somebody opens a window. */
const room: RoomRecipe = {
  v: 1,
  id: 'R103-3',
  name: 'Paper-fan flats',
  w: 8.6,
  d: 5.8,
  h: 3.3,
  yaw: -0.22,
  floor: 'boards',
  dim: 0.4,
  paint: { floor: 'larch', floor2: 'honey', wood: 'larch', trim: 'cream2', wall: 'lagoon' },
  openings: [
    { kind: 'door', wall: 'front', along: 1.3, w: 1.6, h: 2.3, c: 'tomato' },
    { kind: 'window', wall: 'front', along: -1.5, w: 1.5, h: 1.4, up: 0.9 },
    { kind: 'window', wall: 'back', along: -0.2, w: 1.5, h: 1.5, up: 1.1, top: 'round', bars: 'grid' },
    { kind: 'window', wall: 'right', along: 0.5, w: 1.3, h: 1.2, up: 1.2, bars: 'grid' },
  ],
  pieces: [
    { p: 'in_r103_3_folds', wall: ['back', 2.48, 0.05], o: { w: 3.6, h: 3.2 } },
    { p: 'in_r103_3_folds', wall: ['back', -2.68, 0.05], o: { w: 3.2, h: 3.2 } },
    { p: 'in_r103_3_crane', at: [-2.35, 0, 1.0], deg: -32, o: { s: 0.95, y: 1.25 } },
    { p: 'in_r103_3_fan', wall: ['right', -1.75, 1.55], o: { r: 1.0 } },
    { p: 'in_r103_3_chain', wall: ['right', 0.5, 2.62], o: { w: 1.9 } },
    { p: 'in_counter', wall: ['right', 0.65], o: { w: 2, skin: 'coral', has: 'both' } },
    { p: 'in_r103_3_chair', at: [-2.55, 0, 1.95], deg: -18 },
    { p: 'in_r103_3_rps', wall: ['back', -2.6, 1.35] },
    { p: 'in_r103_3_dart', at: [-0.95, 0, 2.3], deg: -8, o: { r: 1.5 } },
    { p: 'in_r103_3_lantern', at: [0.75, 0, 2.35], o: { h: 0.95 } },
    { p: 'in_pendant', at: [1.55, 0, -0.2], o: { drop: 0.6, kind: 'paper', skin: 'cream2' } },
    { p: 'in_r103_3_lantern', at: [-3.75, 0, 1.0], o: { h: 1.15, skin: 'peach' } },
    { p: 'in_r103_3_flake', at: [0.65, 0, 0.55], deg: -10, o: { r: 1.45 } },
    { p: 'in_r103_3_elephant', at: [0.7, 0, 0.75], deg: 14, o: { s: 1.05 } },
    { p: 'in_r103_3_boat', wall: ['left', 1.55] },
    { nook: 'bed', wall: ['left', -0.6] },
    { nook: 'table', at: [-2.0, 0, -1.15] },
    { nook: 'fond', at: [3.0, 0, -2.05], deg: 80 },
    { nook: 'pet', at: [-0.6, 0, -0.2], deg: -20 },
    { p: 'in_doormat', at: [1.3, 0, -2.5], o: { skin: 'tomato' } },
    { nook: 'two', at: [0.95, 0.02, -1.0] },
  ],
};
export default room;
