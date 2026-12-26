import type { RoomRecipe } from '../../../../inside/recipe';
import { count, piece, size, skin } from '../../../../inside/furniture';
import {
  outward,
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
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { shiny, satin, matt, flat, TAU, rod, disc, mat, lamp, bird, sheet } from './_terraces';

const [FOOT, TOP] = [0.8, 3.25];
/** How far the roof has come in, that high up. */
const into = (y: number): number => (y - FOOT) * 0.46;
/** The roof, which is most of the wall: it leans in over the bed, and makes room for the windows. */
export const slope = piece({
  id: 'in_r113_3_slope',
  name: 'Steep old roof, from inside',
  shelf: 'walls',
  zero: 'back',
  solid: 'own',
  params: {
    w: size('Width', 8.6, 4, 12, 0.02),
    gap: size('A window wide', 1.5, 0.8, 2.4, 0.05),
    apart: size('From window to window', 2.75, 1.5, 4, 0.05),
    skin: skin('sky'),
    beam: skin('oak', 'Beams'),
  },
  build(o, m) {
    const w = o.w / 2;
    m.solid(-w, w, -0.34, 0, FOOT);
    const high = 2.5;
    const xs = [-o.apart, 0, o.apart];
    const at = (x: number, y: number, k = 0): V3 => v(x, y, -into(y) - k);
    const face = (t: Tris, x0: number, x1: number, y0: number, y1: number) =>
      facing(t, [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)], [0, -0.42, -1]);
    m.part(
      o.skin,
      (t) => {
        face(t, -w, w, high, TOP);
        let x = -w;
        for (const c of [...xs, null]) {
          const to = c === null ? w : c - o.gap / 2;
          if (to > x) face(t, x, to, FOOT, high);
          x = c === null ? w : c + o.gap / 2;
        }
      },
      { ...flat, gloss: 0.1 },
    );
    // Each window's own little room in the roof: two cheeks and a ceiling.
    m.part(
      'cream2',
      (t) => {
        for (const c of xs) {
          for (const s of [-1, 1])
            facing(
              t,
              [
                v(c + (s * o.gap) / 2, FOOT, 0),
                v(c + (s * o.gap) / 2, high, 0),
                at(c + (s * o.gap) / 2, high),
              ],
              [-s, 0, 0],
            );
          facing(
            t,
            [
              v(c - o.gap / 2, high, 0),
              v(c + o.gap / 2, high, 0),
              at(c + o.gap / 2, high),
              at(c - o.gap / 2, high),
            ],
            [0, -1, 0],
          );
          mat(t, c - o.gap / 2, c + o.gap / 2, -0.34, 0, FOOT + 0.012);
        }
      },
      flat,
    );
    m.part(
      'cream2',
      (t) => {
        soft(t, -w, w, 0, FOOT, -0.34, 0, 0.02);
      },
      { gloss: 0.2 },
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        for (let x = -w + 0.5; x < w; x += 0.55)
          box(t, x - 0.012, x + 0.012, 0.06, FOOT - 0.06, -0.346, -0.33);
        soft(t, -w, w, FOOT - 0.05, FOOT + 0.01, -0.38, -0.3, 0.01);
      },
      { gloss: 0.2 },
    );
    m.part(
      o.beam,
      (t) => {
        const line = (x: number, y0: number, y1: number, r = 0.055) => {
          const [a, b] = [at(x, y0, 0.03), at(x, y1, 0.03)];
          rod(t, a, b, r, 4);
        };
        for (const c of xs) for (const s of [-1, 1]) line(c + s * (o.gap / 2 + 0.07), FOOT, TOP);
        for (const s of [-1, 1]) line(s * (w - 0.1), FOOT, TOP);
        facing(t, [at(-w, TOP), at(w, TOP), v(w, TOP, 0), v(-w, TOP, 0)], [0, 1, 0]);
        rod(t, at(-w, high + 0.05, 0.04), at(w, high + 0.05, 0.04), 0.06, 4);
        rod(t, at(-w, TOP - 0.05, 0.02), at(w, TOP - 0.05, 0.02), 0.07, 4);
      },
      satin,
    );
  },
});

/** Rooftops, as far as the river: everybody else's chimneys, and one cat who knows them all. */
export const rooftops = piece({
  id: 'in_r113_3_roofs',
  name: 'Rooftops',
  shelf: 'show',
  zero: 'wall',
  params: { r: size('Round window', 0.5, 0.3, 1.2, 0.05), of: count('Which way', 0, 0, 2) },
  build(o, m) {
    const r = o.r;
    const clip = (x: number) => Math.sqrt(Math.max(0, r * r - x * x));
    // Roofs, cut to the round of the window.
    const roof = (t: Tris, x0: number, x1: number, y: number, z: number) => {
      const n = 6;
      for (let i = 0; i < n; i++) {
        const [a, b] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n];
        const top = (x: number) => {
          const e = Math.min(x - x0, x1 - x);
          return Math.min(y - 0.12 + Math.min(0.12, e * 1.6), clip(x) * 0.98);
        };
        const low = (x: number) => -clip(x) * 0.98;
        if (top(a) > low(a) && top(b) > low(b))
          facing(t, [v(a, low(a), z), v(b, low(b), z), v(b, top(b), z), v(a, top(a), z)], [0, 0, -1]);
      }
    };
    // The far ones first: they are tall enough to be all there is to see.
    m.part(
      'periwinkle',
      (t) => {
        roof(t, -r, -r * 0.3, 0.5 * r, 0.114);
        roof(t, -r * 0.36, r * 0.3, 0.4 * r, 0.112);
        roof(t, r * 0.22, r, 0.56 * r, 0.114);
      },
      flat,
    );
    m.part(
      'butter',
      (t) => {
        for (const [x, y] of [
          [-0.62, 0.12],
          [-0.12, 0.06],
          [0.08, 0.06],
          [0.5, 0.16],
          [0.68, 0.16],
        ] as const)
          box(t, x * r - 0.022, x * r + 0.022, y * r - 0.034, y * r + 0.034, 0.104, 0.11, ['z+']);
      },
      { ...flat, glow: 0.7 },
    );
    m.part(
      'dusk',
      (t) => {
        roof(t, -r, -r * 0.1, 0.02 * r, 0.1);
        roof(t, -r * 0.05, r, -0.12 * r, 0.1);
      },
      flat,
    );
    m.part(
      'slate',
      (t) => {
        roof(t, -r * 0.6, r * 0.42, -0.25 * r, 0.08);
        roof(t, r * 0.3, r, -0.42 * r, 0.075);
      },
      flat,
    );
    m.part(
      'terracotta',
      (t) => {
        for (const [x, y] of [
          [-0.42, -0.2],
          [-0.28, -0.2],
          [0.12, -0.22],
          [0.55, -0.38],
        ] as const)
          box(t, x * r - 0.03, x * r + 0.03, y * r - 0.04, y * r + 0.1, 0.065, 0.085);
      },
      flat,
    );
    m.part(
      'butter',
      (t) => {
        for (const [x, y] of [
          [-0.3, -0.5],
          [-0.05, -0.52],
          [0.2, -0.48],
          [0.62, -0.62],
        ] as const)
          box(t, x * r - 0.03, x * r + 0.03, y * r - 0.04, y * r + 0.04, 0.06, 0.068, ['z+']);
      },
      { ...flat, glow: 0.7 },
    );
    if (o.of === 0)
      m.part(
        'gunmetal',
        (t) => {
          const [x, y0, y1] = [-r * 0.5, -0.02 * r, 0.7 * r];
          const h = y1 - y0;
          for (const s of [-1, 1])
            board(
              t,
              s > 0
                ? [
                    p(x + 0.09, y0),
                    p(x + 0.11, y0),
                    p(x + 0.012, y0 + h * 0.6),
                    p(x + 0.002, y1),
                    p(x, y1),
                    p(x, y0 + h * 0.6),
                  ]
                : [
                    p(x - 0.11, y0),
                    p(x - 0.09, y0),
                    p(x, y0 + h * 0.6),
                    p(x, y1),
                    p(x - 0.002, y1),
                    p(x - 0.012, y0 + h * 0.6),
                  ],
              0.09,
              0.01,
            );
          for (const k of [0.28, 0.5])
            box(
              t,
              x - 0.09 * (1 - k * 1.2),
              x + 0.09 * (1 - k * 1.2),
              y0 + h * k - 0.012,
              y0 + h * k + 0.012,
              0.085,
              0.1,
            );
        },
        flat,
      );
    if (o.of === 1)
      m.toy(
        {
          name: 'cat on the roof',
          kind: 'once',
          secs: 2.4,
          sound: 'meow',
          says: [
            'She has eleven names. That’s the baker’s.',
            'She’s going to number six. It’s fish.',
            'Mrrow. (Good evening.)',
          ],
        },
        () =>
          m.move({ k: 'ride', way: [-r * 1.2, 0, 0], every: 2.4, phase: 0.3 }, () =>
            m.at({ at: [r * 0.6, -0.24 * r, 0.04], deg: 90, scale: 0.52 }, () =>
              m.part(
                'black',
                (t) => {
                  ball(t, 0, 0.16, 0.05, 0.1, 0.8, 8, 5);
                  ball(t, 0, 0.26, -0.1, 0.075, 1, 8, 5);
                  for (const s of [-1, 1]) lathe(t, [p(0.025, 0.31), p(0, 0.37)], 4, s * 0.04, -0.1);
                  pipe(t, bend([0, 0.17, 0.14], [0, 0.2, 0.28], [0, 0.42, 0.26], 4), 0.02, 5);
                  for (const z of [-0.02, 0.1]) rod(t, v(0, 0, z), v(0, 0.12, z), 0.022, 4);
                },
                matt,
              ),
            ),
          ),
      );
    if (o.of === 2)
      for (let i = 0; i < 3; i++)
        m.move({ k: 'ride', way: [0.12, 0.26, 0], every: 4, phase: i / 3 }, () =>
          m.part('snow', (t) => ball(t, 0.12 * r, -0.08 * r, 0.09, 0.035 + i * 0.006, 1, 7, 4), {
            clear: true,
            casts: false,
          }),
        );
  },
});

/** The novel. It gets as far as the weather every time. */
export const typewriter = piece({
  id: 'in_r113_3_typewriter',
  name: 'Typewriter',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('verdigris') },
  build(o, m) {
    m.solid(-0.6, 0.6, -0.36, 0.36, 0.8);
    m.part(
      'oak',
      (t) => {
        soft(t, -0.6, 0.6, 0.68, 0.74, -0.36, 0.36, 0.015);
        for (const x of [-0.52, 0.52])
          for (const z of [-0.28, 0.28]) rod(t, v(x, 0, z), v(x, 0.7, z), 0.03, 6);
        soft(t, -0.55, 0.55, 0.56, 0.68, -0.3, 0.3, 0.01);
      },
      satin,
    );
    m.place([0.02, 0, 0.72], 'desk', 'sit', 0);
    m.at({ at: [0, 0.74, 0.02], deg: 180 }, () => {
      m.toy(
        {
          name: 'typewriter',
          kind: 'once',
          secs: 3,
          sound: 'type',
          says: [
            'Chapter One. It was raining.',
            'Clack clack. It was still raining.',
            'Ding! End of the line. The rest is Tuesday’s.',
            'He’s been on page one since the war. It’s a very good page.',
          ],
        },
        () => {
          m.part(
            o.skin,
            (t) => {
              board(
                t,
                [p(-0.24, 0), p(0.24, 0), p(0.24, 0.2), p(0.2, 0.24), p(-0.2, 0.24), p(-0.24, 0.2)],
                -0.02,
                0.22,
                0.02,
              );
              soft(t, -0.23, 0.23, 0, 0.07, -0.24, 0, 0.02);
            },
            shiny,
          );
          m.part(
            'cream2',
            (t) => {
              for (let j = 0; j < 3; j++)
                for (let i = 0; i < 7; i++)
                  ball(
                    t,
                    -0.17 + i * 0.056 + j * 0.01,
                    0.085 + j * 0.022,
                    -0.2 + j * 0.062,
                    0.021,
                    0.5,
                    6,
                    3,
                  );
            },
            satin,
          );
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 3], by: 0.03, every: 1.4 }, () => {
            m.part('ink', (t) => rod(t, v(-0.3, 0.27, 0.12), v(0.3, 0.27, 0.12), 0.036, 8), satin);
            m.part(
              'chrome',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.32, 0.27, 0.12, 0.04, 1, 7, 4);
                rod(t, v(0.3, 0.29, 0.1), v(0.36, 0.38, 0.02), 0.01, 4);
              },
              shiny,
            );
            m.move({ k: 'open', way: [0, 0.3, 0.05], time: 2.4 }, () => {
              m.part(
                'snow',
                (t) =>
                  sheet(t, [
                    v(-0.16, 0.02, 0.12),
                    v(0.16, 0.02, 0.12),
                    v(0.16, 0.42, 0.18),
                    v(-0.16, 0.42, 0.18),
                  ]),
                { crease: 0, gloss: 0 },
              );
              m.part(
                'ink',
                (t) => {
                  for (let i = 0; i < 5; i++) {
                    const y = 0.38 - i * 0.035;
                    const z = 0.12 + ((y - 0.02) / 0.4) * 0.06 - 0.007;
                    sheet(t, [
                      v(-0.12, y, z),
                      v(0.12 - ((i * 7) % 5) * 0.03, y, z),
                      v(0.12 - ((i * 7) % 5) * 0.03, y + 0.01, z),
                      v(-0.12, y + 0.01, z),
                    ]);
                  }
                },
                flat,
              );
            });
          });
        },
      );
    });
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 4; i++)
          box(
            t,
            0.3,
            0.52,
            0.74 + i * 0.016,
            0.754 + i * 0.016,
            -0.16 + (i % 2) * 0.02,
            0.14 + (i % 2) * 0.02,
          );
        for (const [x, z, s] of [
          [-0.8, 0.3, 0.075],
          [-0.72, 0.05, 0.06],
          [0.82, 0.42, 0.07],
          [-0.95, 0.12, 0.055],
        ] as const)
          ball(t, x, s * 0.85, z, s, 0.9, 6, 3);
      },
      { gloss: 0, crease: 10 },
    );
    m.part(
      'snow',
      (t) => {
        drum(t, -0.44, -0.1, 0.74, 0.8, 0.045, 9, 0.006);
      },
      shiny,
    );
  },
});

/** The accordion has the good chair. It's the only one here that has ever paid the rent. */
export const accordion = piece({
  id: 'in_r113_3_accordion',
  name: 'Accordion on a chair',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato'), seat: skin('verdigris', 'Chair') },
  build(o, m) {
    m.solid(-0.36, 0.36, -0.36, 0.36, 1);
    m.part(
      'oak',
      (t) => {
        for (const x of [-0.25, 0.25])
          for (const z of [-0.25, 0.25]) rod(t, v(x, 0, z), v(x * 0.94, 0.4, z * 0.94), 0.028, 6);
      },
      satin,
    );
    m.part(
      o.seat,
      (t) => {
        soft(t, -0.31, 0.31, 0.38, 0.5, -0.31, 0.31, 0.05);
        soft(t, -0.3, 0.3, 0.46, 1.12, 0.24, 0.35, 0.05);
      },
      matt,
    );
    m.toy(
      {
        name: 'accordion',
        kind: 'once',
        secs: 4.2,
        sound: 'brass',
        says: [
          'Oom-pah-pah. It does it by itself, since Uncle.',
          'It only knows waltzes. And one rude one.',
          'Everyone in the street is now walking in three-four.',
        ],
      },
      () => {
        m.at({ at: [0, 0.52, -0.04], deg: -6 }, () => {
          const w = 0.2;
          for (const s of [-1, 1])
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, -0.05, 0], by: s * 0.2, every: 1.05 }, () => {
              m.part(
                o.skin,
                (t) =>
                  soft(
                    t,
                    s > 0 ? w * 0.75 : -w * 0.75 - 0.1,
                    s > 0 ? w * 0.75 + 0.1 : -w * 0.75,
                    0,
                    0.44,
                    -0.15,
                    0.13,
                    0.03,
                  ),
                shiny,
              );
              m.part(
                'snow',
                (t) => {
                  if (s > 0)
                    for (let i = 0; i < 8; i++)
                      box(
                        t,
                        w * 0.75 + 0.1,
                        w * 0.75 + 0.115,
                        0.05 + i * 0.044,
                        0.088 + i * 0.044,
                        -0.13,
                        -0.02,
                      );
                  else
                    for (let i = 0; i < 12; i++)
                      ball(
                        t,
                        -w * 0.75 - 0.1,
                        0.07 + (i % 6) * 0.06,
                        -0.09 + Math.floor(i / 6) * 0.07,
                        0.016,
                        1,
                        5,
                        3,
                      );
                },
                satin,
              );
              for (let i = 0; i < 4; i++)
                m.part(
                  i % 2 ? 'cream2' : 'plum',
                  (t) => {
                    const x = s * (0.02 + i * 0.034);
                    soft(t, x - 0.015, x + 0.015, 0.02, 0.42, -0.135, 0.115, 0.008);
                  },
                  matt,
                );
            });
          m.part(
            'brass',
            (t) => {
              for (const s of [-1, 1])
                for (const y of [0.03, 0.41]) ball(t, s * 0.25, y, -0.14, 0.02, 1, 5, 3);
            },
            shiny,
          );
        });
      },
    );
  },
});

/** Three pigeons, some crumbs, and an understanding. */
export const crumbs = piece({
  id: 'in_r113_3_pigeons',
  name: 'Pigeons who come in for the crumbs',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { up: size('Up to the sill', 0.82, 0, 2, 0.02), back: size('Back to the sill', 1.7, 0.4, 4, 0.05) },
  build(o, m) {
    m.part(
      'bread',
      (t) => {
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4;
          const r = 0.09 * Math.sqrt(i);
          const s = 0.014 + (i % 3) * 0.008;
          box(t, cos(a) * r - s, cos(a) * r + s, 0.012, 0.012 + s, sin(a) * r - s, sin(a) * r + s);
        }
      },
      matt,
    );
    m.toy(
      {
        name: 'pigeons',
        sound: 'tweet',
        on: true,
        says: [
          'Coo. In they come. Wipe your feet.',
          'Coo. Back to the sill, all of you.',
          'The fat one’s called Tuesday.',
          'They’ve had the croissant. They’ve had the OTHER croissant.',
        ],
      },
      () => {
        (
          [
            [-0.34, 0.1, 60, 'steel', 1.0],
            [0.22, 0.24, -30, 'mist', 0.9],
            [0.05, -0.3, 170, 'gunmetal', 1.15],
          ] as const
        ).forEach(([x, z, deg, c, s], i) =>
          m.move({ k: 'open', way: [x - (i - 1) * 0.42, 0, z - o.back], time: 0.5 + i * 0.2 }, () =>
            m.move({ k: 'open', way: [0, -o.up, 0], time: 0.9 + i * 0.25 }, () =>
              m.move(
                {
                  k: 'swing',
                  axis: [cos((deg * TAU) / 360), 0, -sin((deg * TAU) / 360)],
                  at: [(i - 1) * 0.42, o.up + 0.02, o.back],
                  by: 0.2,
                  every: 0.55 + i * 0.1,
                  phase: i * 0.3,
                },
                () =>
                  m.at({ at: [(i - 1) * 0.42, o.up, o.back], deg, scale: s * 0.85 }, () =>
                    bird(m, c, {
                      belly: 'mauve',
                      wing: i === 1 ? 'steel' : 'slate',
                      beak: 'coral',
                      tail: 'coal',
                    }),
                  ),
              ),
            ),
          ),
        );
      },
    );
  },
});

/** Umbrellas, and supper. */
export const stand = piece({
  id: 'in_r113_3_stand',
  name: 'Umbrella stand with supper in it',
  shelf: 'storage',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('brass') },
  build(o, m) {
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [p(0, 0), p(0.19, 0), p(0.17, 0.05), p(0.19, 0.5), p(0.22, 0.54), p(0.18, 0.53), p(0, 0.4)],
          14,
        ),
      shiny,
    );
    for (const [c, x, z, tx, tz] of [
      ['tomato', -0.07, 0.03, -0.2, 0.06],
      ['pine', 0.08, 0.05, 0.2, 0.08],
    ] as const) {
      m.part(
        c,
        (t) =>
          pipe(
            t,
            [v(x, 0.2, z), v((x + tx) / 2, 0.6, (z + tz) / 2), v(tx * 0.8, 0.86, tz * 0.8)],
            [0.035, 0.05, 0.014],
            7,
          ),
        matt,
      );
      m.part(
        'oak',
        (t) =>
          pipe(
            t,
            [v(tx * 0.8, 0.84, tz * 0.8), v(tx, 1.0, tz), v(tx * 1.35, 1.04, tz), v(tx * 1.5, 0.96, tz)],
            0.017,
            5,
          ),
        satin,
      );
    }
    m.toy(
      {
        name: 'baguette',
        kind: 'once',
        secs: 1.2,
        sound: 'boing',
        says: [
          'Not that one, dear, that’s supper.',
          'It’s been out in the rain twice.',
          'Crunch. Somebody’s had the end.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.4, 0], by: 0.12, every: 0.4 }, () => {
          m.part(
            'toast',
            (t) =>
              pipe(
                t,
                [v(0, 0.35, -0.05), v(-0.01, 0.8, -0.07), v(0.0, 1.16, -0.09), v(0.0, 1.22, -0.095)],
                [0.06, 0.068, 0.058, 0.03],
                8,
              ),
            satin,
          );
          m.part(
            'bread+',
            (t) => {
              for (let i = 0; i < 4; i++)
                rod(t, v(-0.045, 0.66 + i * 0.13, -0.125), v(0.045, 0.72 + i * 0.13, -0.13), 0.013, 4);
            },
            matt,
          );
        }),
    );
  },
});

/** A chimney pot that came in with the last storm, and stayed as a lamp. */
export const chimney = piece({
  id: 'in_r113_3_pot',
  name: 'Chimney-pot lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1, 0.5, 1.8, 0.05) },
  build(o, m) {
    const h = o.h;
    m.solidRound(0, 0, 0.24, h);
    m.part(
      'terracotta',
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.23, 0),
            p(0.23, 0.1),
            p(0.18, 0.14),
            p(0.15, h * 0.62),
            p(0.2, h * 0.68),
            p(0.2, h * 0.74),
            p(0.15, h * 0.78),
            p(0, h * 0.76),
          ],
          14,
        ),
      { gloss: 0.15 },
    );
    lamp(
      m,
      {
        name: 'chimney-pot lamp',
        at: [0, h * 0.95, -0.45],
        c: 'flame',
        power: 1.4,
        reach: 5,
        says: [
          'Puff. It’s a bulb. Force of habit.',
          'It came in through the window. We put the window back.',
        ],
      },
      () => m.part('butter', (t) => ball(t, 0, h * 0.9, 0, 0.17, 0.95, 13, 8), { glow: 0.95, casts: false }),
    );
  },
});

/** A snail in a beret, who has the lease. */
export const snail = piece({
  id: 'in_r113_3_snail',
  name: 'Snail in a beret',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'snail',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: [
          '“I am going out. Do not wait up.”',
          'He’ll be at the door by Thursday.',
          'The flat’s in his name.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, 0, -0.3], time: 2.8 }, () => {
          m.part(
            'biscuit',
            (t) => {
              pipe(
                t,
                [v(0, 0.02, 0.26), v(0, 0.035, 0.05), v(0, 0.05, -0.12), v(0, 0.14, -0.21), v(0, 0.2, -0.23)],
                [0.012, 0.055, 0.06, 0.05, 0.055],
                7,
              );
              for (const s of [-1, 1]) rod(t, v(s * 0.02, 0.23, -0.24), v(s * 0.05, 0.31, -0.27), 0.009, 4);
            },
            satin,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.05, 0.32, -0.272, 0.016, 1, 5, 3);
            },
            shiny,
          );
          m.part(
            'coral',
            (t) => {
              const q: Tris = [];
              lathe(q, [p(0, -0.07), p(0.1, -0.06), p(0.14, 0), p(0.1, 0.06), p(0, 0.07)], 14);
              outward(t, (r) => {
                for (let i = 0; i < q.length; i += 3) r.push(q[i + 1]!, q[i]! + 0.17, q[i + 2]! + 0.05);
              });
            },
            shiny,
          );
          m.part(
            'cream2',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  Array.from({ length: 16 }, (_, i) => {
                    const a = i * 0.8;
                    const R = 0.105 - i * 0.0062;
                    return v(s * (0.055 + i * 0.0014), 0.17 + sin(a) * R, 0.05 + cos(a) * R);
                  }),
                  0.01,
                  4,
                );
            },
            satin,
          );
          m.part(
            'navy',
            (t) => {
              lathe(t, [p(0.05, 0.25), p(0.085, 0.265), p(0.06, 0.29), p(0, 0.295)], 11, 0.02, -0.225);
              rod(t, v(0.02, 0.29, -0.225), v(0.02, 0.315, -0.225), 0.007, 4);
            },
            matt,
          );
        }),
    );
    m.part(
      'ice',
      (t) => {
        for (let i = 0; i < 6; i++) disc(t, sin(i) * 0.05, 0.006, 0.4 + i * 0.16, 0.05, 8, 1.4);
      },
      { ...flat, gloss: 1 },
    );
  },
});

/** The mansard flats, under everybody else's roof as well as its own. It is raining in the typewriter. */
const room: RoomRecipe = {
  v: 1,
  id: 'R113-3',
  also: ['R213-3'],
  name: 'Mansard flats',
  w: 8.8,
  d: 6,
  h: 3.3,
  yaw: -0.22,
  floor: 'parquet',
  dim: 0.42,
  paint: { floor: 'crust', floor2: 'larch', wood: 'oak', trim: 'cream2', wall: 'periwinkle' },
  openings: [
    { kind: 'door', wall: 'front', along: -0.2, w: 1.35, h: 2.4, top: 'round', c: 'teal' },
    { kind: 'window', wall: 'front', along: 2.4, w: 1.3, h: 1.6, up: 0.8 },
    ...[-2.75, 0, 2.75].map((along) => ({
      kind: 'window' as const,
      wall: 'back' as const,
      along,
      w: 1.0,
      h: 1.0,
      up: 0.92,
      top: 'round' as const,
      bars: 'none' as const,
    })),
    { kind: 'window', wall: 'right', along: 1.2, w: 1.1, h: 1.3, up: 1.15 },
  ],
  pieces: [
    { p: 'in_r113_3_slope', wall: ['back', 0], o: { w: 8.78, gap: 1.5, apart: 2.75, skin: 'periwinkle' } },
    ...[-2.75, 0, 2.75].map((along, i) => ({
      p: 'in_r113_3_roofs',
      wall: ['back', along, 1.42] as ['back', number, number],
      o: { r: 0.48, of: i },
    })),
    { p: 'in_r113_3_pigeons', at: [-0.05, 0, 0.95], deg: 0, o: { up: 0.82, back: 1.88 } },
    { p: 'in_r113_3_typewriter', at: [-2.75, 0, 1.75], deg: -180 },
    { p: 'in_chair', at: [-2.75, 0, 1.02], deg: -180, o: { back: 'round', seat: 'tomato' } },
    { p: 'in_r113_3_accordion', at: [-1.45, 0, 2.05], deg: 10 },
    { p: 'in_r113_3_pot', at: [1.35, 0, 2.3], o: { h: 1.0 } },
    { p: 'in_r113_3_pot', at: [-4.0, 0, 2.2], o: { h: 1.25 } },
    { p: 'in_r113_3_stand', at: [-1.15, 0, -2.55] },
    { p: 'in_r113_3_snail', at: [2.1, 0, 0.15], deg: -35 },
    {
      p: 'in_rug',
      at: [-0.05, 0, 0.85],
      o: { w: 2.4, d: 1.6, round: true, kind: 'border', a: 'tomato', b: 'cream2' },
    },
    { p: 'in_counter', wall: ['right', 1.3], o: { w: 2, skin: 'teal', has: 'both' } },
    { p: 'in_terrace_sconce', wall: ['right', -0.55, 1.75], o: { skin: 'butter' } },
    { nook: 'table', at: [-2.2, 0, -1.4] },
    {
      p: 'in_bed',
      at: [3.0, 0, 2.5],
      o: { w: 1.6, l: 1.95, quilt: 'tomato', pattern: 'stripes', head: 'bars', skin: 'brass' },
    },
    { nook: 'bed', wall: ['left', -0.7] },
    { nook: 'fond', at: [3.55, 0, -2.25], deg: 85 },
    { p: 'in_doormat', at: [-0.2, 0, -2.6], o: { skin: 'teal' } },
    { nook: 'two', at: [1.3, 0, -1.25] },
  ],
};
export default room;
