import { catSitting } from '../../../kit/shelves/insideHome';
import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import {
  ball,
  board,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import { around, cloth, disc, eyes, flat, matt, rope, satin, shiny, TAU } from './_tower';

/** Somebody swimming, seen from below: face down, arms out, legs going, along −x. Made at y 0. */
function swimmer(m: RoomMaker, skinTone: string, trunks: string, cap: string): void {
  m.part(
    skinTone,
    (t) => {
      ball(t, -0.42, -0.02, 0, 0.13, 0.95, 11, 7);
    },
    matt,
  );
  m.part(
    cap,
    (t) => {
      ball(t, -0.44, 0.035, 0, 0.132, 0.85, 11, 7);
    },
    shiny,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, -0.5, -0.09, s * 0.05, 0.03, 0.8, 7, 4);
      pipe(t, [v(-0.51, -0.07, -0.07), v(-0.51, -0.07, 0.07)], 0.012, 4);
    },
    shiny,
  );
  m.part(
    trunks,
    (t) => {
      pipe(t, [v(-0.28, 0, 0), v(0.0, 0, 0), v(0.3, 0, 0)], [0.12, 0.17, 0.13], 11);
    },
    matt,
  );
  for (const s of [-1, 1]) {
    m.move(
      { k: 'swing', axis: [0, 1, 0], at: [-0.22, 0, s * 0.13], by: 0.7, every: 1.8, phase: s > 0 ? 0 : 0.5 },
      () =>
        m.part(
          skinTone,
          (t) => {
            pipe(
              t,
              [v(-0.22, 0, s * 0.13), v(-0.42, -0.02, s * 0.34), v(-0.72, -0.02, s * 0.3)],
              [0.06, 0.05, 0.045],
              7,
            );
          },
          matt,
        ),
    );
    m.move(
      { k: 'swing', axis: [0, 0, 1], at: [0.28, 0, 0], by: 0.22, every: 0.6, phase: s > 0 ? 0 : 0.5 },
      () => {
        m.part(
          skinTone,
          (t) => pipe(t, [v(0.28, 0, s * 0.07), v(0.78, -0.02, s * 0.1)], [0.07, 0.045], 7),
          matt,
        );
        m.part(
          'sunflower',
          (t) => {
            cloth(t, [
              [v(0.74, 0.02, s * 0.1 - 0.05), v(0.74, 0.02, s * 0.1 + 0.05)],
              [v(1.1, -0.04, s * 0.13 - 0.12), v(1.1, -0.04, s * 0.13 + 0.12)],
            ]);
          },
          shiny,
        );
      },
    );
  }
}

/** The pool is above: a ceiling of glass at the back of the room, with people going over it, and their shadows under. */
export const pool = piece({
  id: 'in_r222_4_pool',
  name: 'Pool for a ceiling',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 9, 3, 12, 0.1),
    d: size('How far out', 2.1, 1, 4, 0.1),
    y: size('Its underside', 2.5, 2, 4, 0.05),
    sun: size('How far forward the shadows fall', 1.55, 0, 4, 0.05),
  },
  build(o, m) {
    // (Its back edge is at z 0, against the wall.)
    const [W, D, y] = [o.w / 2, o.d, o.y];
    m.part(
      'snow',
      (t) => {
        soft(t, -W, W, y - 0.09, y + 0.13, -D - 0.1, -D, 0.03);
        soft(t, -W, W, y + 0.56, y + 0.62, -D - 0.08, -D, 0.02);
      },
      satin,
    );
    m.part(
      'ice',
      (t) =>
        facing(
          t,
          [
            v(-W, y + 0.1, -D - 0.04),
            v(W, y + 0.1, -D - 0.04),
            v(W, y + 0.6, -D - 0.04),
            v(-W, y + 0.6, -D - 0.04),
          ],
          [0, 0, -1],
        ),
      { clear: true, gloss: 1, casts: false },
    );
    m.part(
      'lagoon',
      (t) => {
        const n = Math.round(o.w / 0.22);
        for (let i = 0; i < n; i += 2) {
          const x0 = -W + (i * o.w) / n;
          facing(
            t,
            [
              v(x0, y - 0.05, -D - 0.106),
              v(x0 + o.w / n, y - 0.05, -D - 0.106),
              v(x0 + o.w / n, y + 0.09, -D - 0.106),
              v(x0, y + 0.09, -D - 0.106),
            ],
            [0, 0, -1],
          );
        }
      },
      { ...flat, gloss: 0.8 },
    );
    m.part(
      'chrome',
      (t) => {
        for (const x of [-W * 0.34, W * 0.34]) pipe(t, [v(x, y, 0), v(x, y, -D)], 0.04, 6);
      },
      shiny,
    );
    m.part(
      'pool',
      (t) => {
        facing(t, [v(-W, y, -D), v(W, y, -D), v(W, y, 0), v(-W, y, 0)], [0, -1, 0]);
        facing(t, [v(-W, y + 0.5, -D), v(W, y + 0.5, -D), v(W, y + 0.5, 0), v(-W, y + 0.5, 0)], [0, 1, 0]);
      },
      { clear: true, gloss: 1, casts: false },
    );
    // The light of it, moving about on the floor below.
    m.toy(
      {
        name: 'pool',
        on: true,
        sound: 'splash',
        says: [
          'Lane one: breaststroke. Lane two: a sandwich.',
          'Wave! She’s waving. No: that’s the backstroke.',
          'Please don’t pull the plug out. We live here.',
        ],
      },
      () => {
        for (let i = 0; i < 6; i++)
          m.move({ k: 'bob', way: [0.3, 0, 0.12], every: 4 + i * 0.7, phase: i / 6 }, () =>
            m.part(
              'ice',
              (t) => {
                const x = -W + 1.2 + i * ((o.w - 2.4) / 5);
                const q = Array.from({ length: 14 }, (_, k) => {
                  const a = (k / 13) * 6.28319;
                  const r = 0.38 + 0.07 * sin(a * 3 + i);
                  return v(x + cos(a) * r * 1.3, 0.02 + i * 0.002, -D * 0.5 - o.sun + sin(a) * r);
                });
                facing(t, q.slice(0, -1), [0, 1, 0]);
              },
              { ...flat, casts: false, glow: 0.35 },
            ),
          );
        // She goes over; and so, on the carpet, does she.
        for (const [z, ph, skinTone, trunks, cap, every] of [
          [-D * 0.3, 0, 'peach', 'tomato', 'sunflower', 11],
          [-D * 0.72, 0.5, 'cocoa', 'violet', 'icing', 14],
        ] as const)
          m.move({ k: 'ride', way: [-(o.w - 2.3), 0, 0], every, phase: ph }, () => {
            m.at({ at: [W - 1.4, y + 0.27, z], scale: 1.15 }, () => swimmer(m, skinTone, trunks, cap));
            m.at({ at: [W - 1.4, 0.05, z - o.sun] }, () =>
              m.part(
                'pool-',
                (t) => {
                  const e = (x: number, zz: number, a: number, b: number) =>
                    facing(
                      t,
                      Array.from({ length: 12 }, (_, k) =>
                        v(x + cos(k * 0.5236) * a, 0, zz + sin(k * 0.5236) * b),
                      ),
                      [0, 1, 0],
                    );
                  e(-0.46, 0, 0.16, 0.14);
                  e(0, 0, 0.42, 0.17);
                  for (const s of [-1, 1]) {
                    e(-0.55, s * 0.3, 0.3, 0.05);
                    e(0.62, s * 0.11, 0.34, 0.06);
                    e(1.12, s * 0.14, 0.17, 0.09);
                  }
                },
                { ...flat, gloss: 0 },
              ),
            );
          });
        m.lamp([W * 0.45, y - 0.5, -D * 0.5], 'pool', 1.1, 5);
        m.lamp([-W * 0.45, y - 0.5, -D * 0.5], 'pool', 1.1, 5);
      },
    );
  },
});

/** The plug. It has a chain, and the chain is just low enough. */
export const plug = piece({
  id: 'in_r222_4_plug',
  name: 'Bath plug in the ceiling',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    y: size('The pool’s underside', 2.45, 2, 4, 0.05),
    chain: size('How long the chain is', 0.75, 0.3, 1.4, 0.05),
    from: size('Who comes to look, from', 5, 1, 10, 0.1),
    way: size('And as far as', 8, 2, 14, 0.1),
  },
  build(o, m) {
    const { y, chain } = o;
    m.part('chrome', (t) => drum(t, 0, 0, y - 0.03, y + 0.02, 0.24, 18, 0.01), shiny);
    m.toy(
      {
        name: 'the plug',
        kind: 'once',
        secs: 10,
        sound: 'pop',
        then: [
          ['water', 0.35],
          ['quack', 1.5],
          ['splash', 1.65],
          ['bubbles', 3.4],
          ['pop', 4.4, -5],
          ['quack', 8.2, 3],
        ],
        says: [
          'Don’t pull the… oh, you’ve pulled the plug.',
          'So THAT’s where the duck went.',
          'Look up. No, up. He’s come to see who did it.',
          'That’s Ray. He’s smiling. He’s always smiling, it’s his tummy.',
        ],
      },
      () => {
        m.cue({ after: 0.1, lasts: 4.2 }, () =>
          m.move({ k: 'open', axis: [0, 0, 1], at: [0.22, y - 0.02, 0], by: 1.25 }, () => {
            m.part('ink', (t) => drum(t, 0, 0, y - 0.09, y - 0.03, 0.17, 16, 0.02), satin);
            m.part(
              'chrome',
              (t) => {
                for (let i = 0; i < Math.round(chain / 0.07); i++)
                  ball(t, 0, y - 0.13 - i * 0.07, 0, 0.026, 1, 6, 3);
                pipe(
                  t,
                  Array.from({ length: 13 }, (_, i) =>
                    v(cos(i * 0.5236) * 0.09, y - 0.2 - chain + sin(i * 0.5236) * 0.09, 0),
                  ),
                  0.02,
                  5,
                );
              },
              shiny,
            );
          }),
        );
        // Down it comes.
        m.appear(
          [0, y, 0],
          () => {
            m.part('pool', (t) => lathe(t, [p(0.13, 0.02), p(0.09, y * 0.45), p(0.14, y - 0.02)], 12), {
              gloss: 1,
              glow: 0.15,
              casts: false,
            });
            for (let i = 0; i < 6; i++)
              m.move(
                {
                  k: 'ride',
                  way: [cos(i * 1.05) * 0.5, -0.1, sin(i * 1.05) * 0.5],
                  every: 0.55,
                  phase: i / 6,
                },
                () =>
                  m.move({ k: 'bob', way: [0, 0.3, 0], every: 0.55, phase: i / 6 }, () =>
                    m.part(
                      'ice',
                      (t) => ball(t, cos(i * 1.05) * 0.16, 0.12, sin(i * 1.05) * 0.16, 0.05, 1.1, 6, 4),
                      {
                        gloss: 1,
                        casts: false,
                      },
                    ),
                  ),
              );
          },
          { after: 0.3, lasts: 4 },
        );
        m.appear(
          [0, 0.02, 0],
          () => {
            m.part(
              'pool',
              (t) => {
                const n = 26;
                const at = (i: number): V3 => {
                  const a = (i / n) * TAU;
                  const r = 0.78 + 0.09 * sin(a * 3 + 1) + 0.06 * sin(a * 5);
                  return v(cos(a) * r, 0.028, sin(a) * r * 0.8);
                };
                for (let i = 0; i < n; i++) facing(t, [v(0, 0.028, 0), at(i), at(i + 1)], [0, 1, 0]);
              },
              { ...flat, gloss: 1 },
            );
          },
          { after: 0.55 },
        );
        // And what was in the pipe.
        const duck = (at: V3) =>
          m.at({ at, deg: 24, scale: 1.5 }, () => {
            m.part(
              'sunflower',
              (t) => {
                ball(t, 0, 0.1, 0.02, 0.125, 0.8, 11, 6);
                ball(t, 0, 0.245, -0.05, 0.085, 0.95, 10, 6);
                lathe(t, [p(0, 0.09), p(0.04, 0.12), p(0, 0.24)], 6, 0, 0.13);
              },
              shiny,
            );
            m.part('marigold', (t) => ball(t, 0, 0.232, -0.14, 0.036, 0.45, 8, 4), shiny);
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.04, 0.272, -0.118, 0.013, 1.2, 5, 3);
              },
              shiny,
            );
          });
        m.passes([0.35, -y + 0.35, -0.3], () => duck([0, y - 0.38, 0]), { after: 1.15, lasts: 0.5 });
        m.appear(
          [0.35, 0, -0.3],
          () =>
            m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, -0.08], rate: 0.09 }, () =>
              m.move({ k: 'bob', way: [0, 0.03, 0], every: 1.1 }, () => duck([0.35, 0, -0.3])),
            ),
          { after: 1.63, flat: true },
        );
        // Somebody large has noticed the draught.
        m.far(() =>
          m.passes(
            [-o.way, 0, 0],
            () => {
              m.at({ at: [o.from, 0, 0] }, () => {
                ray(m, y + 0.14);
                m.part(
                  'pool-',
                  (t) =>
                    facing(
                      t,
                      RAY.map(([a, b]) => v(a, 0.045, b - 1.4)),
                      [0, 1, 0],
                    ),
                  { ...flat, gloss: 0 },
                );
              });
            },
            { after: 2.6, lasts: 6.6 },
          ),
        );
      },
    );
  },
});
/** Seen from under: his outline, his nose to −x. */
const RAY = [
  [-0.62, -0.16],
  [-0.38, -0.34],
  [0.02, -0.84],
  [0.34, -0.98],
  [0.3, -0.6],
  [0.5, -0.2],
  [0.56, 0],
  [0.5, 0.2],
  [0.3, 0.6],
  [0.34, 0.98],
  [0.02, 0.84],
  [-0.38, 0.34],
  [-0.62, 0.16],
] as const;
function ray(m: RoomMaker, y: number): void {
  // Both wings go up and down; his smile stays where it is.
  for (const s of [-1, 1])
    m.move({ k: 'swing', axis: [1, 0, 0], at: [0, y + 0.1, s * 0.2], by: 0.13 * s, every: 1.6 }, () => {
      const half = [
        v(-0.56, y, 0),
        ...RAY.filter(([, b]) => b * s > 0).map(([a, b]) => v(a, y, b)),
        v(0.56, y, 0),
      ];
      const mid = v(0, y, s * 0.3);
      m.part(
        'icing',
        (t) => {
          for (let i = 0; i + 1 < half.length; i++) facing(t, [mid, half[i]!, half[i + 1]!], [0, -1, 0]);
        },
        { ...flat, gloss: 0.6 },
      );
      m.part(
        'violet',
        (t) => {
          for (let i = 0; i + 1 < half.length; i++)
            facing(t, [v(0, y + 0.16, s * 0.1), half[i]!, half[i + 1]!], [0, 1, 0]);
        },
        { ...flat, gloss: 0.6 },
      );
    });
  m.part(
    'periwinkle',
    (t) =>
      pipe(t, [v(0.5, y + 0.04, 0), v(1.0, y + 0.06, 0.05), v(1.5, y + 0.05, -0.05)], [0.05, 0.03, 0.01], 6),
    satin,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, -0.4, y - 0.01, s * 0.14, 0.04, 0.5, 8, 4);
      pipe(
        t,
        Array.from({ length: 7 }, (_, i) =>
          v(-0.2 + 0.075 * sin((i / 6) * 3.1416), y - 0.015, -0.17 + (i / 6) * 0.34),
        ),
        0.018,
        5,
      );
    },
    shiny,
  );
  // (And from above, where most people look from: eyes on stalks.)
  m.part(
    'snow',
    (t) => {
      for (const s of [-1, 1]) ball(t, -0.4, y + 0.17, s * 0.12, 0.075, 1.1, 9, 5);
    },
    shiny,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, -0.455, y + 0.19, s * 0.12, 0.04, 1.2, 7, 4);
    },
    shiny,
  );
  m.part(
    'blush',
    (t) => {
      for (const s of [-1, 1]) ball(t, -0.27, y - 0.004, s * 0.26, 0.05, 0.2, 8, 3);
    },
    matt,
  );
}

/** Flippers, by the bed, in case it is morning. */
export const flippers = piece({
  id: 'in_r222_4_flippers',
  name: 'Flippers and a snorkel',
  shelf: 'storage',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('sunflower') },
  build(o, m) {
    m.toy(
      {
        name: 'flippers',
        kind: 'once',
        secs: 2,
        sound: 'squeak',
        says: [
          'Flip. Flop. Flip.',
          'Slippers for people who mean it.',
          'It takes a while to get to the kitchen.',
        ],
      },
      () => {
        for (const s of [-1, 1])
          m.move(
            {
              k: 'swing',
              axis: [1, 0, 0],
              at: [s * 0.17, 0.03, 0.22],
              by: 0.35,
              every: 0.6,
              phase: s > 0 ? 0 : 0.5,
            },
            () =>
              m.at({ at: [s * 0.17, 0, 0], deg: s * -8, scale: 1.25 }, () => {
                m.part(
                  o.skin,
                  (t) => {
                    cloth(t, [
                      [v(-0.05, 0.08, 0.08), v(0.05, 0.08, 0.08)],
                      [v(-0.09, 0.04, -0.12), v(0.09, 0.04, -0.12)],
                      [v(-0.13, 0.03, -0.36), v(0.13, 0.03, -0.36)],
                    ]);
                    pipe(t, [v(0, 0.06, 0.2), v(0, 0.08, 0.05)], [0.06, 0.055], 8);
                    for (const q of [-1, 1])
                      pipe(t, [v(q * 0.05, 0.08, 0.06), v(q * 0.13, 0.04, -0.36)], 0.014, 4);
                  },
                  shiny,
                );
                m.part('ink', (t) => ball(t, 0, 0.09, 0.17, 0.045, 0.6, 8, 4), matt);
              }),
          );
      },
    );
  },
});

/** A lifebelt with a sandwich in it. The sandwich floats. */
export const lifebelt = piece({
  id: 'in_r222_4_belt',
  name: 'Lifebelt with a sandwich',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('How big', 0.42, 0.25, 0.8, 0.02) },
  build(o, m) {
    const r = o.r;
    for (const q of [0, 1])
      m.part(
        q ? 'tomato' : 'snow',
        (t) => {
          for (let i = q; i < 8; i += 2)
            pipe(
              t,
              Array.from({ length: 5 }, (_, k) => {
                const a = ((i + k / 4) / 8) * 6.28319;
                return v(cos(a) * r, sin(a) * r, -0.12);
              }),
              r * 0.29,
              8,
            );
        },
        satin,
      );
    rope(
      m,
      Array.from({ length: 25 }, (_, i) => {
        const a = (i / 24) * 6.28319;
        const q = r * (1.36 - 0.09 * (i % 6 === 3 ? 1 : 0));
        return v(cos(a) * q, sin(a) * q, -0.12);
      }),
      'linen',
      0.014,
    );
    m.toy(
      {
        name: 'sandwich',
        kind: 'once',
        secs: 2.4,
        sound: 'pop',
        says: [
          'In an emergency: cheese and tomato.',
          'Women, children and sandwiches first.',
          'Break glass. There’s no glass. Lunch!',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, r * 0.2, 0], by: 0.3, every: 0.8 }, () =>
          m.at({ at: [0, -r * 0.1, -0.13], scale: r / 0.42 }, () => {
            const tri = (k: number, y: number) => [
              p(-0.2 * k, y - 0.12 * k),
              p(0.2 * k, y - 0.12 * k),
              p(0, y + 0.2 * k),
            ];
            m.part(
              'bread',
              (t) => {
                board(t, tri(1, 0), -0.09, 0.04);
                board(t, tri(1, 0), 0.03, 0.04);
              },
              matt,
            );
            m.part('cheese', (t) => board(t, tri(1.08, -0.005), -0.045, 0.02), satin);
            m.part('tomato', (t) => board(t, tri(1.02, -0.008), -0.022, 0.02), satin);
            m.part('lettuce', (t) => board(t, tri(1.14, -0.01), 0.0, 0.02), matt);
            eyes(m, 0.045, 0.02, -0.095, 0.02);
          }),
        ),
    );
  },
});

/** The lifeguard. He is asleep in the only dry spot, which is also his job. */
export const guard = piece({
  id: 'in_r222_4_guard',
  name: 'Lifeguard’s chair',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { cat: skin('white', 'Lifeguard') },
  build(o, m) {
    m.solid(-0.42, 0.42, -0.4, 0.4, 1.9);
    m.part(
      'snow',
      (t) => {
        for (const x of [-1, 1])
          for (const z of [-1, 1]) pipe(t, [v(x * 0.42, 0, z * 0.4), v(x * 0.27, 1.5, z * 0.24)], 0.035, 6);
        soft(t, -0.34, 0.34, 1.45, 1.53, -0.32, 0.28, 0.02);
        soft(t, -0.32, 0.32, 1.55, 2.02, 0.22, 0.28, 0.02);
        for (let i = 0; i < 4; i++) {
          const y = 0.3 + i * 0.3;
          const k = 0.42 - 0.1 * i * 0.33;
          pipe(t, [v(-k, y, -0.37 + i * 0.035), v(k, y, -0.37 + i * 0.035)], 0.026, 5);
        }
      },
      satin,
    );
    m.part(
      'tomato',
      (t) => {
        soft(t, -0.3, 0.3, 1.66, 1.92, 0.205, 0.225, 0.01);
      },
      satin,
    );
    m.toy(
      {
        name: 'lifeguard',
        kind: 'once',
        secs: 2.4,
        sound: 'meow',
        says: [
          'No running. No diving. No dogs.',
          'He can’t swim. He’s hoping it won’t come up.',
          '“Phweeep.” That was the whistle.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.53, 0], by: 0.12, every: 0.7 }, () =>
          m.at({ at: [0, 1.53, 0], scale: 1.55 }, () => {
            catSitting(m, o.cat);
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.037, 0.322, -0.118, 0.034, 0.75, 8, 4);
                pipe(t, [v(-0.05, 0.328, -0.125), v(0.05, 0.328, -0.125)], 0.008, 4);
              },
              shiny,
            );
            m.part(
              'sunflower',
              (t) => {
                drum(t, 0.03, -0.06, 0.2, 0.225, 0.02, 8, 0.004);
              },
              shiny,
            );
          }),
        ),
    );
    // His umbrella: for the drip.
    m.part('chrome', (t) => pipe(t, [v(0.3, 1.5, 0.25), v(0.3, 2.62, 0.2)], 0.018, 5), shiny);
    for (const q of [0, 1])
      m.part(
        q ? 'snow' : 'tomato',
        (t) => {
          for (let i = q; i < 8; i += 2) {
            const [a, b] = [(i / 8) * 6.28319, ((i + 1) / 8) * 6.28319];
            const at = (k: number, r: number, y: number): V3 => [0.18 + cos(k) * r, y, 0.08 + sin(k) * r];
            cloth(t, [
              [at(a, 0.62, 2.45), at(b, 0.62, 2.45)],
              [at(a, 0.36, 2.62), at(b, 0.36, 2.62)],
              [at(a, 0.01, 2.7), at(b, 0.01, 2.7)],
            ]);
          }
        },
        matt,
      );
  },
});

/** One bucket, under the only drip. A goldfish has moved in. */
export const bucket = piece({
  id: 'in_r222_4_bucket',
  name: 'Bucket under the drip',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { y: size('How far it falls', 2.3, 1, 4, 0.1) },
  build(o, m) {
    m.part(
      'lagoon',
      (t) =>
        lathe(
          t,
          [p(0, 0), p(0.16, 0), p(0.23, 0.36), p(0.245, 0.38), p(0.21, 0.37), p(0.19, 0.28), p(0, 0.28)],
          14,
        ),
      shiny,
    );
    m.part('pool', (t) => disc(t, 0, 0.32, 0, 0.21, 14), { gloss: 1, casts: false });
    m.toy(
      {
        name: 'bucket',
        on: true,
        sound: 'water',
        says: ['Plip.', 'We call him Plip. After the plip.', 'It’s not a leak. It’s a feature. Plip.'],
      },
      () => {
        m.move({ k: 'ride', way: [0, -(o.y - 0.35), 0], every: 1.5, phase: 0 }, () =>
          m.part(
            'pool',
            (t) =>
              lathe(t, [p(0, o.y - 0.05), p(0.035, o.y - 0.02), p(0.03, o.y + 0.02), p(0, o.y + 0.08)], 8),
            shiny,
          ),
        );
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 3 }, () =>
          m.at({ at: [0.02, 0.24, 0], tip: 8 }, () => {
            m.part(
              'marigold',
              (t) => {
                ball(t, 0, 0.1, 0, 0.09, 1.1, 10, 6);
                board(t, [p(0.06, 0.1), p(0.15, 0.17), p(0.15, 0.04)], -0.015, 0.03);
              },
              shiny,
            );
            eyes(m, 0.04, 0.13, -0.075, 0.018);
          }),
        );
      },
    );
  },
});

/** Round lights in the floor, as at the bottom of a pool. */
export const deep = piece({
  id: 'in_r222_4_lamp',
  name: 'Diving bell lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.6, 1.6, 0.05), skin: skin('coral') },
  build: (o, m) =>
    m.at({ scale: o.s }, () => {
      m.part(
        'brass',
        (t) => {
          lathe(
            t,
            [p(0, 0), p(0.24, 0), p(0.26, 0.06), p(0.17, 0.1), p(0.3, 0.26), p(0.29, 0.3), p(0, 0.3)],
            16,
          );
          lathe(t, [p(0.3, 0.72), p(0.24, 0.86), p(0.08, 0.95), p(0.07, 1.02), p(0, 1.02)], 16);
          around(
            4,
            (c, s) => pipe(t, [v(c * 0.31, 0.28, s * 0.31), v(c * 0.31, 0.74, s * 0.31)], 0.022, 5),
            0.785,
          );
        },
        shiny,
      );
      m.toy(
        {
          name: 'diver’s lamp',
          sound: 'bubbles',
          dusk: true,
          says: ['Glub. (That’s on.)', 'A deep-sea lamp, for the shallow end.'],
        },
        () => {
          m.part(
            'bulb',
            (t) => lathe(t, [p(0, 0.28), p(0.26, 0.3), p(0.285, 0.5), p(0.26, 0.72), p(0, 0.74)], 16),
            { glow: 0.9, casts: false },
          );
          m.lamp([0, 0.6, -0.5], 'bulb', 1.25, 4.8);
        },
      );
    }),
});

/** The pool in the sky: everyone underneath looks up, and everyone in it waves. */
const room: RoomRecipe = {
  v: 1,
  id: 'R222-4',
  name: 'Pool in the sky',
  w: 9.4,
  d: 6.4,
  h: 3.1,
  floor: 'carpet',
  paper: 'half',
  paint: {
    wall: 'powder',
    wall2: 'lagoon',
    floor: 'cream',
    floor2: 'cream',
    trim: 'snow',
    wood: 'birch',
    one: 'coral',
    two: 'coral',
    three: 'sunflower',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 0.6, w: 1.1, h: 2.2, c: 'coral' },
    { kind: 'window', wall: 'front', along: 3.2, w: 1.7, h: 1.2 },
    { kind: 'window', wall: 'back', along: -1.35, w: 1.5, h: 1.15, up: 1.05, bars: 'middle' },
    { kind: 'window', wall: 'back', along: 1.0, w: 1.5, h: 1.15, up: 1.05, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -1.6, w: 1.4, h: 1.1, up: 1.3, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r222_4_pool', at: [0, 0, 3.18], o: { w: 9.36, d: 2.1, y: 2.45 } },
    {
      p: 'in_bed',
      wall: ['back', -3.5],
      o: { w: 1.6, l: 1.9, quilt: 'lagoon', pattern: 'stripes', head: 'round', skin: 'birch' },
    },
    { p: 'in_r222_4_plug', at: [0.45, 0, 1.75], o: { y: 2.45, from: 2.55, way: 6 } },
    { p: 'in_r222_4_flippers', at: [2.25, 0, 1.55], deg: 10 },
    { p: 'in_sofa', wall: ['back', -0.15], o: { w: 2.1, skin: 'coral', pillow: 'three' } },
    { p: 'in_rug', at: [0.15, 0, 0.75], o: { w: 2.4, d: 1.5, kind: 'border', a: 'powder', b: 'coral' } },
    { p: 'in_r222_4_belt', wall: ['back', 2.6, 1.6] },
    { p: 'in_r222_4_guard', at: [-3.75, 0, 0.45], deg: -24 },
    { p: 'in_r222_4_bucket', at: [-2.35, 0, 1.85] },
    { p: 'in_r222_4_lamp', at: [-1.7, 0, 2.55] },
    { p: 'in_r222_4_lamp', at: [-1.95, 0, -0.35], o: { s: 0.8 } },
    { p: 'in_counter', wall: ['left', -0.55], o: { w: 1.8, skin: 'two', has: 'both' } },
    { nook: 'table', at: [2.35, 0, -1.55] },
    { p: 'in_pendant', at: [2.35, 0, -1.55], o: { kind: 'ball', drop: 1.1, skin: 'bulb', power: 1.2 } },
    { nook: 'bed', wall: ['right', 1.1] },
    { nook: 'fond', at: [-1.35, 0, -1.75], deg: 12 },
    { nook: 'pet', at: [0.6, 0, -0.9], deg: 20 },
    { p: 'in_doormat', at: [0.6, 0, -2.75] },
  ],
};
export default room;
