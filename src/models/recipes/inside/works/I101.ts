import { size, piece, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  dome,
  drum,
  facing,
  heart,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import { steam } from '../../../kit/shelves/insideHome';
import { beltOf, blot, flat, patch, sandwich, shiny, TAU } from './_works-one';

/** The pottery: one pot is as tall as the room, and the potter is in it, head first, doing the bottom. */

/** The outline of a round-bellied pot, 1 tall and about 1 wide. */
const BELLY: P2[] = [
  p(0, 0),
  p(0.24, 0),
  p(0.27, 0.04),
  p(0.4, 0.2),
  p(0.49, 0.38),
  p(0.5, 0.5),
  p(0.45, 0.66),
  p(0.35, 0.78),
  p(0.29, 0.86),
  p(0.3, 0.93),
  p(0.36, 1),
  p(0.31, 1),
  p(0.25, 0.92),
  p(0.24, 0.84),
  p(0, 0.8),
];
/** How wide it is at a height. */
const wideAt = (y: number): number => {
  for (let i = 1; i < 10; i++) {
    const [[a, b], [c, d]] = [BELLY[i]!, BELLY[i + 1]!];
    if (y >= b && y <= d) return a + ((c - a) * (y - b)) / (d - b || 1);
  }
  return 0.3;
};

/** The pot as tall as the room, turning, with two boots sticking out of the top. */
export const bigPot = piece({
  id: 'in_i101_pot',
  name: 'Pot as tall as the room',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('How tall', 2.5, 1.2, 3.4, 0.1), skin: skin('copper') },
  build(o, m) {
    const { h } = o;
    const w = h * 1.02;
    const on = (a: number, y: number, out = 0): V3 =>
      v(cos(a) * (wideAt(y) * w + out), 0.3 + y * h, sin(a) * (wideAt(y) * w + out));
    m.part('wood', (t) => drum(t, 0, 0, 0, 0.16, w * 0.42, 24, 0.03), { gloss: 0.4 });
    m.part('gunmetal', (t) => drum(t, 0, 0, 0.16, 0.22, w * 0.16, 14, 0.02), shiny);
    m.toy(
      {
        name: 'potter’s legs',
        kind: 'once',
        secs: 3,
        sound: 'creak',
        says: [
          '“Nearly done!” (It echoes.)',
          '“Is it lunch yet?” “…lunch yet?”',
          'He’s doing the bottom. He’s been doing the bottom since Tuesday.',
        ],
      },
      () => {
        m.move(
          { k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.055 },
          () => {
            m.part('wood', (t) => drum(t, 0, 0, 0.22, 0.31, w * 0.38, 24, 0.02), { gloss: 0.4 });
            m.part(
              o.skin,
              (t) =>
                lathe(
                  t,
                  BELLY.map(([r, y]) => p(r * w, 0.3 + y * h)),
                  28,
                ),
              { gloss: 0.55 },
            );
            m.part(
              'snow',
              (t) => {
                for (const y of [0.2, 0.68])
                  lathe(
                    t,
                    [
                      p(wideAt(y) * w, 0.3 + y * h),
                      p(wideAt(y + 0.02) * w + 0.02, 0.3 + (y + 0.02) * h),
                      p(wideAt(y + 0.045) * w + 0.004, 0.3 + (y + 0.045) * h),
                    ],
                    28,
                  );
                for (let i = 0; i < 12; i++) {
                  const a = (i / 12) * TAU;
                  pipe(
                    t,
                    [0, 1, 2, 3, 4, 5, 6].map((k) =>
                      on(a + (k * TAU) / 72, 0.3 + (0.3 * (3 - Math.abs(k - 3))) / 3, 0.012),
                    ),
                    0.036,
                    5,
                  );
                }
              },
              { gloss: 0.5 },
            );
            m.part(
              'navy',
              (t) => {
                for (let i = 0; i < 12; i++) ball(t, ...on(((i + 0.5) / 12) * TAU, 0.36, 0), 0.085, 1, 8, 5);
              },
              shiny,
            );
            m.part('soot', (t) => patch(t, round(18, 0.245 * w), 0.3 + 0.9 * h), flat);
          },
          false,
        );
        // Whose they are: blue overalls, brown boots, one sock showing.
        for (const s of [-1, 1])
          m.move(
            {
              k: 'swing',
              axis: [1, 0, 0],
              at: [s * 0.14, 0.3 + h * 0.86, 0],
              by: 0.4,
              every: 0.9,
              phase: s > 0 ? 0 : 0.5,
            },
            () => {
              const y = 0.3 + h;
              const [x, z] = [s * 0.36, s > 0 ? 0.16 : -0.1];
              m.part('denim', (t) =>
                pipe(
                  t,
                  [v(s * 0.15, y - 0.35, 0), v(s * 0.22, y + 0.12, z * 0.4), v(x - s * 0.03, y + 0.34, z)],
                  [0.17, 0.16, 0.15],
                  10,
                ),
              );
              m.part(
                'sunflower',
                (t) => {
                  pipe(t, [v(x - s * 0.04, y + 0.28, z), v(x, y + 0.62, z)], [0.18, 0.15], 11);
                  soft(t, x - 0.15, x + 0.15, y + 0.56, y + 0.78, z - 0.42, z + 0.16, 0.08);
                },
                shiny,
              );
              m.part(
                'mahogany',
                (t) => soft(t, x - 0.155, x + 0.155, y + 0.78, y + 0.84, z - 0.43, z + 0.17, 0.03),
                { gloss: 0.4 },
              );
            },
          );
      },
    );
    m.solidRound(0, 0, w * 0.46, h);
    m.place([-w * 0.2, 0, -w * 0.46 - 0.5], 'watch', 'stand', 180);
  },
});

/** A bottle oven, its door open a crack: pots, pots, and a pizza. */
export const kiln = piece({
  id: 'in_i101_kiln',
  name: 'Bottle oven',
  shelf: 'work',
  zero: 'middle',
  solid: 'round',
  params: {
    r: size('How fat', 1.05, 0.6, 1.6, 0.05),
    h: size('How tall', 3.5, 2, 5, 0.1),
    skin: skin('redbrick'),
  },
  build(o, m) {
    const { r, h } = o;
    const w = r * 0.94;
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(r, 0),
            p(r * 1.03, h * 0.2),
            p(r * 0.94, h * 0.42),
            p(r * 0.66, h * 0.62),
            p(r * 0.4, h * 0.78),
            p(r * 0.33, h * 0.94),
            p(r * 0.4, h),
            p(r * 0.28, h),
            p(r * 0.26, h * 0.95),
            p(0, h * 0.95),
          ],
          24,
        ),
      { gloss: 0.1 },
    );
    m.part(
      'iron',
      (t) => {
        for (const [y, k] of [
          [0.16, 1.035],
          [0.38, 0.975],
        ] as const)
          lathe(
            t,
            [
              p(r * k, h * y - 0.05),
              p(r * k + 0.03, h * y - 0.03),
              p(r * k + 0.03, h * y + 0.03),
              p(r * k, h * y + 0.05),
            ],
            24,
          );
      },
      { gloss: 0.6 },
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        // Bricks that show, here and there, on the side that is looked at.
        for (let i = 0; i < 16; i++) {
          const a = -TAU / 4 + (((i * 7) % 16) / 16 - 0.5) * 3.6;
          const y = h * (0.05 + ((i * 5) % 11) * 0.036);
          if (Math.abs(a + TAU / 4) < 0.62 && y < h * 0.36) continue;
          const R = r * (y > h * 0.24 ? 0.995 : 1.02);
          const at = (d: number, e: number) => v(cos(a + d) * R, y + e, sin(a + d) * R);
          facing(t, [at(-0.1, 0), at(0.1, 0), at(0.1, 0.1), at(-0.1, 0.1)], [cos(a), 0, sin(a)]);
        }
      },
      flat,
    );
    const arch = (k: number, up = 0): P2[] => [
      p(-0.42 * k, up),
      ...Array.from({ length: 9 }, (_, i) =>
        p(-cos((i / 8) * Math.PI) * 0.42 * k, 0.72 + sin((i / 8) * Math.PI) * 0.42 * k),
      ),
      p(0.42 * k, up),
    ];
    m.at({ at: [0, 0.12, -w] }, () => {
      m.part('oat', (t) => board(t, arch(1.24, -0.12), -0.14, 0.3, 0.03), { gloss: 0.2 });
      m.part('tangerine', (t) => board(t, arch(1), -0.16, 0.02), { glow: 0.55, ...flat });
      m.part('flame', (t) => board(t, arch(0.62), -0.168, 0.01), { glow: 0.8, ...flat });
      m.lamp([-0.5, 0.5, -1.5], 'flame', 1.1, 4.6);
      // What is in there: two pots and somebody's idea.
      m.part(
        'terracotta',
        (t) => {
          for (const x of [-0.24, 0.02])
            lathe(t, [p(0, 0.02), p(0.06, 0.02), p(0.12, 0.16), p(0.06, 0.28), p(0.08, 0.32)], 9, x, -0.2);
        },
        { gloss: 0.5 },
      );
      m.toy(
        {
          name: 'oven door',
          kind: 'once',
          secs: 4,
          sound: 'creak',
          says: [
            'Twelve hundred degrees. Nine minutes. Extra cheese.',
            'Pot. Pot. Pizza.',
            'It’s not on the list, that one.',
          ],
        },
        () => {
          m.move({ k: 'open', axis: [0, 1, 0], at: [0.44, 0, -0.18], by: -0.9 }, () =>
            m.at({ at: [0.44, 0, -0.18], deg: -62 }, () =>
              m.at({ at: [-0.44, 0, 0.18] }, () => {
                m.part('gunmetal', (t) => board(t, arch(0.99, 0.02), -0.26, 0.07, 0.015), { gloss: 0.6 });
                m.part(
                  'brass',
                  (t) => {
                    ball(t, -0.28, 0.5, -0.29, 0.05, 1, 8, 5);
                    for (const y of [0.25, 0.8])
                      soft(t, 0.05, 0.4, y - 0.04, y + 0.04, -0.285, -0.255, 0.012);
                  },
                  shiny,
                );
              }),
            ),
          );
          m.move({ k: 'bob', way: [0, 0.03, -0.42], every: 8 }, () => {
            m.at({ at: [0.1, 0.42, -0.2], lean: -16, scale: 1.05 }, () => good(m, 'pizza', 0));
          });
        },
      );
    });
    steam(m, 0, h + 0.02, 0, 3, 'snow', 2.6);
    m.place([-0.95, 0, -r - 0.75], 'cook', 'work', 200);
  },
});

/** Handles, in a queue, behind a rope, for their cups. */
export const handles = piece({
  id: 'in_i101_handles',
  name: 'Handles, waiting',
  shelf: 'show',
  zero: 'middle',
  params: { w: size('Width', 3, 1.4, 5, 0.1) },
  build(o, m) {
    const { w } = o;
    m.part(
      'wood',
      (t) => {
        soft(t, -w / 2, w / 2, 0.3, 0.38, -0.2, 0.2, 0.02);
        for (const x of [-1, 1])
          soft(t, x * (w / 2 - 0.2) - 0.05, x * (w / 2 - 0.2) + 0.05, 0, 0.32, -0.16, 0.16, 0.02);
      },
      { gloss: 0.4 },
    );
    const cs = ['navy', 'sunflower', 'teal', 'tomato', 'leaf', 'plum', 'pool', 'marigold'];
    const n = Math.floor(w / 0.42);
    m.toy(
      {
        name: 'handles',
        kind: 'once',
        secs: 2.4,
        sound: 'boing',
        says: ['Next!', 'They’ve been told ten minutes.', 'The red one says it was here first.'],
      },
      () => {
        for (let i = 0; i < n; i++) {
          const x = -w / 2 + 0.24 + (i * (w - 0.48)) / (n - 1);
          m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.48, phase: (i % 3) * 0.33 }, () =>
            m.part(
              cs[i % 8]!,
              (t) =>
                pipe(
                  t,
                  [
                    v(x - 0.1, 0.43, 0),
                    ...bend([x - 0.02, 0.43, 0], [x + 0.34, 0.72, 0], [x - 0.02, 1.01, 0], 8),
                    v(x - 0.1, 1.01, 0),
                  ],
                  0.055,
                  7,
                ),
              shiny,
            ),
          );
        }
      },
    );
  },
});

/** The first vase anybody here ever made, in the place of honour. It leans. */
export const wobbly = piece({
  id: 'in_i101_vase',
  name: 'Wobbly vase',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('teal') },
  build(o, m) {
    m.part(
      'snow',
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.46, 0),
            p(0.46, 0.1),
            p(0.36, 0.16),
            p(0.33, 0.6),
            p(0.42, 0.68),
            p(0.42, 0.76),
            p(0, 0.76),
          ],
          20,
        ),
      { gloss: 0.5 },
    );
    m.part('gold', (t) => hoop(t, 0, 0.71, 0, 0.42, 0.025, 20, 5), shiny);
    m.part('tomato', (t) => board(t, heart(0.2, 0, 0.4), -0.37, 0.03, 0.008), { gloss: 0.6 });
    m.toy(
      {
        name: 'wobbly vase',
        kind: 'once',
        secs: 2.6,
        sound: 'creak',
        says: [
          'Easy… easy…',
          'It has always done that. It has never once fallen.',
          'Made by the boss, aged five. Best in the place.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.76, 0], by: 0.17, every: 0.65 }, () => {
          const rings: V3[] = [];
          const rs: number[] = [];
          for (let i = 0; i <= 9; i++) {
            const k = i / 9;
            rings.push(v(sin(k * 5) * 0.09 + k * 0.07, 0.77 + k * 0.86, cos(k * 4) * 0.03));
            rs.push([0.13, 0.19, 0.24, 0.25, 0.22, 0.16, 0.11, 0.1, 0.13, 0.18][i]!);
          }
          m.part(o.skin, (t) => pipe(t, rings, rs, 16), shiny);
          m.part('soot', (t) => patch(t, round(12, 0.15, rings[9]![0], rings[9]![2]), 1.637), flat);
          m.part(
            'sunflower',
            (t) => {
              for (const i of [2, 5])
                hoop(t, rings[i]![0], rings[i]![1], rings[i]![2], rs[i]! + 0.005, 0.028, 16, 5);
            },
            shiny,
          );
          m.part('leaf', (t) => pipe(t, [v(0.05, 1.5, 0), v(0.1, 1.95, 0.02), v(0.22, 2.1, 0)], 0.016, 5));
          m.part('snow', (t) => {
            for (let i = 0; i < 7; i++)
              ball(
                t,
                0.24 + cos((i / 7) * TAU) * 0.085,
                2.14 + sin((i / 7) * TAU) * 0.085,
                -0.02,
                0.05,
                1,
                7,
                4,
              );
          });
          m.part('marigold', (t) => ball(t, 0.24, 2.14, -0.05, 0.05, 1, 8, 5));
        }),
    );
  },
});

/** A wheel somebody was at just now, with a cat's opinion on it. */
export const wheel = piece({
  id: 'in_i101_wheel',
  name: 'Potter’s wheel',
  shelf: 'work',
  zero: 'middle',
  params: { skin: skin('two') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        lathe(
          t,
          [
            p(0, 0),
            p(0.46, 0),
            p(0.44, 0.1),
            p(0.3, 0.16),
            p(0.3, 0.42),
            p(0.56, 0.5),
            p(0.56, 0.66),
            p(0.5, 0.66),
            p(0.48, 0.54),
            p(0, 0.54),
          ],
          20,
        );
      },
      { gloss: 0.7 },
    );
    m.toy(
      {
        name: 'potter’s wheel',
        on: true,
        sound: 'whirr',
        says: [
          'Up it comes… and down it goes.',
          'It wanted to be a bowl. We let it.',
          'Thumbs in the middle. That’s the whole job.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.7 }, () => {
          m.part('steel', (t) => drum(t, 0, 0, 0.56, 0.62, 0.36, 20, 0.012), shiny);
          m.move({ k: 'flicker', at: [0, 0.62, 0], by: 0.13, rate: 0.1 }, () => {
            m.part(
              'sienna',
              (t) =>
                lathe(
                  t,
                  [
                    p(0.14, 0.62),
                    p(0.2, 0.72),
                    p(0.22, 0.84),
                    p(0.15, 0.98),
                    p(0.19, 1.06),
                    p(0.155, 1.06),
                    p(0.11, 0.98),
                    p(0, 0.94),
                  ],
                  16,
                ),
              { gloss: 0.9 },
            );
            m.part(
              'clay',
              (t) => {
                for (let i = 0; i < 5; i++) {
                  const a = i * 1.1;
                  pipe(
                    t,
                    [
                      v(cos(a) * 0.215, 0.76 + i * 0.02, sin(a) * 0.215),
                      v(cos(a + 0.8) * 0.222, 0.79 + i * 0.02, sin(a + 0.8) * 0.222),
                    ],
                    0.016,
                    4,
                  );
                }
              },
              flat,
            );
          });
        });
      },
    );
    m.part('wood', (t) => {
      drum(t, 0, 0.98, 0.42, 0.5, 0.2, 12, 0.02);
      pipe(t, [v(0, 0, 0.98), v(0, 0.43, 0.98)], 0.05, 7);
    });
    m.part(
      'sienna',
      (t) => {
        for (const [x, z, r] of [
          [-0.75, -0.2, 0.16],
          [0.66, -0.5, 0.1],
          [0.72, 0.4, 0.13],
        ] as const)
          dome(t, x, 0, z, r, r * 0.3, 9, 3);
      },
      { gloss: 0.8 },
    );
    m.place([0, 0.5, 0.95], 'work', 'sit', 0);
  },
});

/** Clay as it comes: a wet hill of it, a spade, and the cat's way across. */
export const clay = piece({
  id: 'in_i101_clay',
  name: 'Heap of clay',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.5, 1.6, 0.1), skin: skin('sienna') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        o.skin,
        (t) => {
          patch(t, blot(1.05, 0, 0, 2), 0.01);
          dome(t, 0, 0, 0, 0.8, 0.62, 14, 4);
          dome(t, 0.5, 0, -0.3, 0.42, 0.34, 11, 3);
          ball(t, -0.45, 0.2, -0.35, 0.28, 0.8, 9, 5);
        },
        { gloss: 0.8 },
      );
      m.part('birch', (t) => pipe(t, [v(0.1, 0.4, 0.05), v(0.32, 1.35, 0.12)], 0.03, 6));
      m.part('tomato', (t) => pipe(t, [v(0.22, 1.36, 0.12), v(0.42, 1.33, 0.12)], 0.035, 6), shiny);
      m.at({ at: [-0.42, 0.42, -0.35], deg: 25 }, () => {
        m.part('snow', (t) => drum(t, 0, 0, 0, 0.02, 0.27, 14, 0.008), shiny);
        m.at({ at: [0, 0.02, 0] }, () => sandwich(m, 1.6));
      });
      m.solidRound(0.05, -0.05, 0.75, 0.6);
    });
  },
});
/** Where a cat has been, having been in the clay. */
export const paws = piece({
  id: 'in_i101_paws',
  name: 'Paw prints',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { n: size('How many', 9, 3, 20, 1), skin: skin('sienna') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const [x, z] = [(i % 2 ? 0.12 : -0.12) + sin(i * 0.5) * 0.3, -i * 0.34];
          patch(t, round(8, 0.085, x, z), 0.012);
          for (const k of [-1, 0, 1])
            patch(t, round(6, 0.036, x + k * 0.08, z - 0.13 + Math.abs(k) * 0.03), 0.012);
        }
      },
      flat,
    );
  },
});

/** Cups go by, all without a handle; and what is done is put up to be proud of. */
export const cups = piece({
  id: 'in_i101_belt',
  name: 'Cups, going by',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 5, 2, 8, 0.1), skin: skin('one') },
  build(o, m) {
    const cs = ['snow', 'pool', 'honey', 'rose', 'pistachio', 'snow', 'coral'];
    beltOf(
      m,
      {
        w: o.w,
        n: 9,
        slow: 18,
        skin: o.skin,
        says: ['Cups. Lovely ones. Hot to hold, mind.', 'Every one a cup. So far.'],
      },
      (i) => {
        m.part(
          cs[i % 7]!,
          (t) =>
            lathe(
              t,
              [p(0, 0), p(0.1, 0), p(0.15, 0.08), p(0.165, 0.3), p(0.145, 0.3), p(0.13, 0.1), p(0, 0.06)],
              12,
            ),
          shiny,
        );
        if (i % 3 === 0) m.part('navy', (t) => hoop(t, 0, 0.2, 0, 0.163, 0.014, 12, 4), shiny);
      },
    );
    m.place([o.w * 0.18, 0, 0.8], 'work', 'work', 0);
    m.place([-o.w * 0.28, 0, 0.8], 'work', 'work', 0);
  },
});

/** Boards on brackets, full of pots drying. */
export const drying = piece({
  id: 'in_i101_drying',
  name: 'Pots drying',
  shelf: 'storage',
  zero: 'wall',
  params: { w: size('Width', 3.4, 1.4, 6, 0.1), n: size('Shelves', 2, 1, 3, 1) },
  build(o, m) {
    for (let k = 0; k < o.n; k++) {
      const y = k * 0.62;
      m.part('wood', (t) => {
        soft(t, -o.w / 2, o.w / 2, y, y + 0.06, -0.42, 0, 0.015);
        for (const s of [-1, 0, 1])
          soft(t, s * (o.w / 2 - 0.2) - 0.03, s * (o.w / 2 - 0.2) + 0.03, y - 0.16, y, -0.3, 0, 0.01);
      });
      const n = Math.floor(o.w / 0.44);
      for (let i = 0; i < n; i++) {
        const x = -o.w / 2 + 0.24 + (i * (o.w - 0.48)) / (n - 1);
        const j = (i * 5 + k * 3) % 7;
        m.part(
          ['sienna', 'terracotta', 'navy', 'oat', 'copper', 'teal', 'sienna'][j]!,
          (t) => {
            const [r, h] = [
              [0.13, 0.17, 0.11, 0.18, 0.14, 0.16, 0.1][j]!,
              [0.4, 0.26, 0.44, 0.2, 0.34, 0.3, 0.46][j]!,
            ];
            lathe(
              t,
              [
                p(0, y + 0.06),
                p(r * 0.6, y + 0.06),
                p(r, y + 0.06 + h * 0.45),
                p(r * 0.55, y + 0.06 + h * 0.85),
                p(r * 0.72, y + 0.06 + h),
                p(r * 0.5, y + 0.06 + h),
                p(0, y + 0.02 + h * 0.8),
              ],
              12,
              x,
              -0.22,
            );
          },
          { gloss: j === 2 || j === 5 ? 1 : 0.25 },
        );
      }
    }
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I101',
  name: 'Pottery',
  w: 12,
  d: 7.6,
  h: 3.7,
  floor: 'boards',
  paper: 'half',
  paint: { floor: 'birch', floor2: 'oat', wall2: 'verdigris', wood: 'walnut' },
  says: [
    'It’s not wonky. It’s hand made.',
    'He went in for his spectacles.',
    'We don’t say “dropped”. We say “crazy paving”.',
    'Clay on your nose. No, the other nose.',
    'If it holds soup, it’s a bowl. If not, it’s art.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.6, w: 1.7, h: 2.5, c: 'teal' },
    { kind: 'window', wall: 'back', along: -1.7, w: 1.5, h: 1.7, up: 1.3, top: 'arch' },
    { kind: 'window', wall: 'left', along: -0.6, w: 1.6, h: 1.7, up: 1.3, top: 'arch' },
    { kind: 'window', wall: 'front', along: 3.4, w: 1.6, h: 1.5, up: 1 },
    { kind: 'window', wall: 'front', along: -3.6, w: 1.6, h: 1.5, up: 1 },
  ],
  pieces: [
    { p: 'in_i101_pot', at: [3.35, 0, 1.3], o: { h: 2.5 } },
    { p: 'in_w1_ladder', at: [1.35, 0, 0.95], deg: 104, o: { h: 2.8, lean: 13 } },
    { p: 'in_i101_kiln', at: [-4.65, 0, 2.3], deg: 6 },
    { p: 'in_i101_belt', at: [-0.75, 0, 2.55], o: { w: 4.6 } },
    { p: 'in_i101_drying', wall: ['back', 2.05, 1.55], o: { w: 3.2 } },
    { p: 'in_i101_handles', at: [-1.95, 0, 0.7], deg: 6, o: { w: 2.8 } },
    { p: 'in_i101_vase', at: [-4.3, 0, -1.7], deg: 12 },
    { p: 'in_i101_wheel', at: [4.5, 0, -2.2], deg: 28 },
    { p: 'in_i101_clay', at: [1.6, 0, -1.9], deg: 20, o: { s: 0.85 } },
    { p: 'in_i101_paws', at: [0.6, 0, -1.1], deg: 215, o: { n: 8 } },
    { p: 'in_cat', at: [-1.9, 0.02, -1.5], deg: 40, o: { skin: 'ginger', pose: 'stretched' } },
    { p: 'in_w1_lamp', at: [3.9, 0, -1.4], o: { drop: 0.95, skin: 'one' } },
    { p: 'in_w1_lamp', at: [-1, 0, 0.9], o: { drop: 0.95, skin: 'one' } },
    { p: 'in_w1_lamp', at: [-4.1, 0, -1.2], o: { drop: 0.95, skin: 'one', power: 1.8 } },
    { p: 'in_doormat', at: [-0.6, 0, -3.4], o: { w: 1.4 } },
  ],
};
export default room;
