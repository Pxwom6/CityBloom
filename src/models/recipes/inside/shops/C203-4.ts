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
  soft,
  v,
} from '../../../../inside/shapes';
import { appears, disc, flat, folk, lit, matt, satin, scribble, shiny, TAU } from './_towers';

/** The lava lamp: one great slow glass goes up through every floor, and nobody here has hurried since. */

/** A blob of two halves: tapped, they part. `k` 0 to 1 is how far up it is to begin with. */
function blobs(
  m: RoomMaker,
  c: string,
  list: readonly (readonly [number, number, number])[],
  y0: number,
  rise: number,
  every: number,
  apart: number,
): void {
  for (const [x, r, phase] of list)
    m.move(
      { k: 'ride', way: [0, rise, 0], every, phase },
      () => {
        for (const s of [-1, 1])
          m.move({ k: 'open', way: [s * apart * r, s * r * 0.35, 0] }, () =>
            m.part(
              c,
              (t) => ball(t, x + s * r * 0.06, y0, s * r * 0.12, r * (s > 0 ? 0.92 : 0.84), 1.14, 14, 9),
              { glow: 0.55, gloss: 1, casts: false },
            ),
          );
      },
      false,
    );
}

/** The big one. */
export const column = piece({
  id: 'in_c203_4_column',
  name: 'The lava lamp',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    h: size('Height', 3.9, 3, 5, 0.05),
    r: size('How big', 0.86, 0.5, 1.3, 0.02),
    a: skin('marigold'),
    b: skin('fuchsia', 'What it floats in'),
  },
  build(o, m) {
    const { h, r } = o;
    m.part(
      'gold',
      (t) => {
        lathe(
          t,
          [
            p(r * 1.25, 0),
            p(r * 1.22, 0.08),
            p(r * 0.86, 0.62),
            p(r * 1.02, 0.7),
            p(r * 1.02, 0.78),
            p(0, 0.78),
          ],
          28,
        );
        lathe(
          t,
          [p(0, h - 0.76), p(r * 0.98, h - 0.76), p(r * 0.98, h - 0.68), p(r * 0.84, h - 0.6), p(r * 1.1, h)],
          28,
        );
      },
      shiny,
    );
    m.part(
      'sunflower',
      (t) => {
        hoop(t, 0, 0.74, 0, r * 1.02, 0.04, 28, 5);
        hoop(t, 0, h - 0.72, 0, r * 0.98, 0.04, 28, 5);
      },
      shiny,
    );
    m.toy(
      {
        name: 'the big lava lamp',
        sound: 'bubbles',
        says: [
          'And… there it goes. Two of them.',
          'One minute it’s a blob. The next minute it’s still a blob.',
          'We’ve been watching that one since Wednesday.',
          'Bloop. Give it a moment. …Bloop.',
        ],
      },
      () => {
        blobs(
          m,
          o.a,
          [
            [0.08, r * 0.52, 0.02],
            [-0.16, r * 0.38, 0.27],
            [0.16, r * 0.42, 0.52],
            [-0.06, r * 0.47, 0.78],
          ],
          0.2,
          h - 0.5,
          26,
          0.72,
        );
        // What has stayed at the bottom, and what has stuck at the top.
        m.part(
          o.a,
          (t) => {
            ball(t, 0, 0.78, 0, r * 0.86, 0.34, 18, 7);
            ball(t, 0, h - 0.78, 0, r * 0.7, 0.2, 16, 6);
          },
          { glow: 0.55, gloss: 1, casts: false },
        );
        m.part(
          'butter',
          (t) => {
            for (let i = 0; i < 5; i++)
              ball(t, cos(i * 2.4) * r * 0.6, 1.1 + i * 0.42, sin(i * 2.4) * r * 0.6, 0.045, 1, 7, 4);
          },
          { glow: 1, casts: false },
        );
      },
    );
    m.part(o.b, (t) => lathe(t, [p(r * 0.92, 0.76), p(r * 0.97, h * 0.5), p(r * 0.88, h - 0.74)], 28), {
      clear: true,
      glow: 0.35,
      gloss: 1,
    });
    m.lamp([0, 1.6, -r - 0.25], o.a, 1.6, 6);
    m.lamp([0, 2.6, -r - 0.2], o.b, 1.3, 6);
    m.solidRound(0, 0, r * 1.2, h);
    m.place([0.5, 0, -r - 0.85], 'watch', 'stand', 180);
    m.place([-r - 0.8, 0, -0.5], 'watch', 'stand', -110);
  },
});

/** A small one, for a table, or a tall one, for a corner. */
export const lavaLamp = piece({
  id: 'in_c203_4_lamp',
  name: 'Lava lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: {
    s: size('Height', 1.3, 0.4, 2.4, 0.05),
    a: skin('neongreen'),
    b: skin('lagoon', 'What it floats in'),
    metal: skin('gold'),
  },
  build(o, m) {
    const s = o.s;
    m.toy(
      {
        name: 'lava lamp',
        dusk: true,
        sound: 'bubbles',
        says: [
          'Give it an hour to warm up.',
          'It’s gone up. …It’s coming down.',
          'Mine’s faster than yours. It isn’t, but it is.',
        ],
      },
      () => {
        m.part(
          o.metal,
          (t) => {
            lathe(t, [p(0.17 * s, 0), p(0.1 * s, 0.17 * s), p(0.145 * s, 0.3 * s), p(0, 0.3 * s)], 14);
            lathe(t, [p(0.085 * s, 0.84 * s), p(0.055 * s, s), p(0, s)], 12);
          },
          shiny,
        );
        m.at({ at: [0, 0, 0] }, () => {
          for (const [x, r, phase] of [
            [0.012, 0.075, 0.1],
            [-0.02, 0.055, 0.45],
            [0.015, 0.062, 0.78],
          ] as const)
            m.move(
              { k: 'ride', way: [0, 0.62 * s, 0], every: 13, phase },
              () =>
                m.part(o.a, (t) => ball(t, x * s, 0.24 * s, 0, r * s, 1.25, 9, 6), {
                  glow: 0.9,
                  casts: false,
                }),
              false,
            );
        });
        m.part(
          o.b,
          (t) => lathe(t, [p(0.14 * s, 0.3 * s), p(0.125 * s, 0.55 * s), p(0.085 * s, 0.85 * s)], 14),
          { clear: true, glow: 0.4, gloss: 1 },
        );
        m.lamp([0, 0.6 * s, -0.22 * s], o.a, 0.9, 3.6);
      },
    );
  },
});

/** A carpet that goes round, but not so that you'd fall over. */
export const slowRug = piece({
  id: 'in_c203_4_rug',
  name: 'Slow carpet',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    r: size('How big', 3, 1, 4.5, 0.1),
    a: skin('marigold'),
    b: skin('fuchsia', 'And'),
    c: skin('sunflower', 'And'),
  },
  build(o, m) {
    const n = 12;
    m.part(o.a, (t) => disc(t, 0, 0.008, 0, o.r, 48), matt);
    m.toy(
      {
        name: 'the slow carpet',
        on: true,
        sound: 'whirr',
        tread: true,
        says: [
          'Is the floor…? No. …Is it?',
          'It gets you to the lift. It takes till Friday.',
          'Stopped. How did everything get over there?',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.02 }, () => {
          for (const [c, k] of [
            [o.b, 0],
            [o.c, 1],
          ] as const)
            m.part(
              c,
              (t) => {
                // Arms that curl as they go out.
                for (let i = 0; i < n; i += 2) {
                  const at = (e: number, q: number) => {
                    const a = ((i + e + k * 0.62) / n) * TAU + q * 1.5;
                    return v(cos(a) * o.r * q, 0.014 + k * 0.002, sin(a) * o.r * q);
                  };
                  const w = k ? 0.3 : 0.62;
                  for (let j = 0; j < 7; j++) {
                    const [q0, q1] = [0.1 + (j / 7) * 0.88, 0.1 + ((j + 1) / 7) * 0.88];
                    facing(t, [at(0, q0), at(w, q0), at(w, q1), at(0, q1)], [0, 1, 0]);
                  }
                }
              },
              { ...flat, gloss: 0 },
            );
        });
      },
    );
  },
});

/** A bean bag with somebody somewhere in it. */
export const swallowed = piece({
  id: 'in_c203_4_swallowed',
  name: 'Bean bag (occupied)',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('teal'), shoes: skin('tomato'), s: size('How big', 1.15, 0.8, 1.6, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'somebody’s feet',
        kind: 'once',
        secs: 2.8,
        sound: 'squeak',
        says: [
          'I’m fine! I live here now.',
          'What year is it?',
          'It’s very comfy. Send soup.',
          'I sat down for a minute. In March.',
        ],
      },
      () =>
        m.at({ scale: o.s }, () => {
          m.part(
            o.skin,
            (t) => {
              lathe(
                t,
                [p(0, 0), p(0.5, 0.02), p(0.62, 0.2), p(0.56, 0.42), p(0.36, 0.56), p(0.2, 0.5), p(0, 0.44)],
                18,
              );
              ball(t, 0.05, 0.62, 0.34, 0.16, 0.8, 9, 5);
            },
            { gloss: 0.3 },
          );
          for (const s of [-1, 1])
            m.move({ k: 'swing', axis: [1, 0, 0], at: [s * 0.12, 0.42, 0], by: s * 0.42, every: 0.7 }, () => {
              m.part(
                'sunflower',
                (t) =>
                  pipe(
                    t,
                    [v(s * 0.1, 0.36, 0.0), v(s * 0.15, 0.72, -0.06), v(s * 0.16, 0.84, -0.08)],
                    [0.075, 0.095, 0.13],
                    8,
                  ),
                matt,
              );
              m.part('snow', (t) => pipe(t, [v(s * 0.16, 0.82, -0.075), v(s * 0.165, 0.92, -0.09)], 0.05, 7));
              m.part(
                o.shoes,
                (t) => pipe(t, [v(s * 0.165, 0.95, 0.02), v(s * 0.17, 0.97, -0.22)], [0.075, 0.07], 8),
                shiny,
              );
            });
          m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.34, 0.48, 0.04], by: 0.45, every: 0.55 }, () => {
            m.part('sunflower', (t) => pipe(t, [v(-0.3, 0.42, 0.04), v(-0.4, 0.66, 0.04)], 0.055, 7), matt);
            m.part('biscuit', (t) => {
              ball(t, -0.42, 0.73, 0.04, 0.065, 1, 8, 5);
              for (const k of [-1, 0, 1])
                pipe(t, [v(-0.42 + k * 0.03, 0.76, 0.04), v(-0.43 + k * 0.055, 0.86, 0.04)], 0.018, 5);
            });
          });
        }),
    );
  },
});

/** The man in charge of rushing things through. He's a sloth. He is getting to it. */
export const sloth = piece({
  id: 'in_c203_4_sloth',
  name: 'Sloth at his desk',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('larch') },
  build(o, m) {
    // A kidney of a desk, on three splayed legs.
    m.part(
      o.skin,
      (t) => {
        const top = Array.from({ length: 22 }, (_, i) => {
          const a = (i / 22) * TAU;
          const k = 1 + 0.14 * cos(a * 2 + 0.6);
          return p(cos(a) * 1.0 * k, sin(a) * 0.52 * k);
        });
        const at = (y: number) => top.map(([x, z]) => v(x, y, z));
        facing(t, at(0.76), [0, 1, 0]);
        const [lo, hi] = [at(0.69), at(0.76)];
        for (let i = 0; i < 22; i++) {
          const j = (i + 1) % 22;
          facing(t, [lo[i]!, lo[j]!, hi[j]!, hi[i]!], [lo[i]![0], 0, lo[i]![2] * 3]);
        }
      },
      { gloss: 0.9 },
    );
    m.part(
      'gold',
      (t) => {
        for (const [x, z] of [
          [-0.66, -0.2],
          [0.72, -0.12],
          [0.05, 0.34],
        ] as const)
          pipe(t, [v(x, 0.7, z), v(x * 1.18, 0, z * 1.4)], [0.05, 0.028], 7);
      },
      shiny,
    );
    // Marked URGENT, all of it: a red corner on every sheet.
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 6; i++)
          soft(
            t,
            0.36 + (i % 2) * 0.02,
            0.82 + (i % 2) * 0.02,
            0.76 + i * 0.04,
            0.795 + i * 0.04,
            -0.16,
            0.18,
            0.008,
          );
      },
      matt,
    );
    m.part(
      'tomato',
      (t) => {
        for (let i = 0; i < 6; i++)
          soft(t, 0.7, 0.83 + (i % 2) * 0.02, 0.761 + i * 0.04, 0.797 + i * 0.04, -0.165, -0.06, 0.006);
      },
      matt,
    );
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 3; i++) scribble(t, 0.42, 0.72, -0.02 + i * 0.07, 1.003, 0.03, i);
      },
      flat,
    );
    m.part('snow', (t) => soft(t, -0.36, 0.06, 0.76, 0.768, -0.24, 0.08, 0.003), matt);
    // The clock has stopped trying.
    m.part(
      'snow',
      (t) => {
        const q = [
          p(-0.2, 0.02),
          p(0.2, 0.02),
          p(0.23, -0.12),
          p(0.19, -0.32),
          p(0.11, -0.47),
          p(0.02, -0.36),
          p(-0.07, -0.42),
          p(-0.15, -0.28),
          p(-0.22, -0.12),
        ];
        board(
          t,
          q.map(([a, b]) => p(a - 0.62, b + 0.77)),
          -0.5,
          0.045,
          0.02,
        );
        soft(t, -0.83, -0.41, 0.755, 0.79, -0.5, -0.22, 0.018);
      },
      satin,
    );
    m.part(
      'tomato',
      (t) => {
        pipe(t, [v(-0.62, 0.63, -0.515), v(-0.66, 0.5, -0.515), v(-0.6, 0.4, -0.515)], 0.012, 4);
        pipe(t, [v(-0.62, 0.63, -0.515), v(-0.52, 0.6, -0.515)], 0.014, 4);
      },
      flat,
    );
    m.toy(
      {
        name: 'the sloth',
        kind: 'once',
        secs: 6,
        sound: 'creak',
        says: [
          'He’ll be with you by spring.',
          'That’s him rushing.',
          'He’s stamping it now. Now. …Now.',
          'He started that sneeze on Monday.',
          'Employee of the month. Nobody’s told him which month.',
        ],
      },
      () => {
        m.at({ at: [-0.1, 0.24, 0.62], scale: 1.28 }, () => {
          folk(m, {
            c: 'umber',
            belly: 'biscuit',
            ear: 'none',
            muzzle: 'biscuit',
            nose: 'cocoa',
            arms: 'none',
            sit: true,
            fat: 1.12,
            head: () => {
              m.part('biscuit', (t) => ball(t, 0, 0.0, -0.05, 0.185, 0.92, 13, 7), matt);
              m.part(
                'cocoa',
                (t) => {
                  for (const s of [-1, 1])
                    pipe(
                      t,
                      [v(s * 0.05, 0.05, -0.215), v(s * 0.13, 0.02, -0.19), v(s * 0.17, -0.03, -0.14)],
                      [0.03, 0.036, 0.012],
                      6,
                    );
                },
                matt,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.082, 0.045, -0.232, 0.026, 0.8, 7, 4);
                  pipe(t, bend([-0.06, -0.08, -0.25], [0, -0.12, -0.262], [0.06, -0.08, -0.25], 4), 0.007, 4);
                },
                shiny,
              );
              m.part(
                'biscuit',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.082, 0.072, -0.226, 0.034, 0.55, 7, 4);
                },
                matt,
              );
              m.part(
                'umber',
                (t) => {
                  for (let i = 0; i < 5; i++)
                    pipe(
                      t,
                      [v(-0.08 + i * 0.04, 0.18, -0.04), v(-0.1 + i * 0.05, 0.215, -0.16)],
                      [0.035, 0.008],
                      5,
                    );
                },
                matt,
              );
            },
            body: () =>
              m.part(
                'tomato',
                (t) =>
                  board(
                    t,
                    [p(-0.03, 0.5), p(0.03, 0.5), p(0.05, 0.27), p(0, 0.19), p(-0.05, 0.27)],
                    -0.25,
                    0.04,
                    0.01,
                  ),
                satin,
              ),
          });
          m.part(
            'umber',
            (t) => {
              pipe(
                t,
                bend([0.15, 0.44, 0], [0.42, 0.42, -0.1], [0.32, 0.45, -0.42], 5),
                [0.06, 0.055, 0.05, 0.05],
                7,
              );
            },
            matt,
          );
          m.part(
            'cream',
            (t) => {
              for (const k of [-1, 0, 1])
                pipe(
                  t,
                  [v(0.32 + k * 0.03, 0.45, -0.44), v(0.32 + k * 0.035, 0.42, -0.55)],
                  [0.016, 0.005],
                  5,
                );
            },
            satin,
          );
          m.move({ k: 'bob', way: [0, 0.62, 0], every: 6 }, () => {
            m.part(
              'umber',
              (t) => {
                pipe(
                  t,
                  bend([-0.15, 0.44, 0], [-0.36, 0.3, -0.1], [-0.2, 0.5, -0.46], 5),
                  [0.06, 0.055, 0.05, 0.05],
                  7,
                );
              },
              matt,
            );
            m.part(
              'cream',
              (t) => {
                for (const k of [-1, 0, 1])
                  pipe(
                    t,
                    [v(-0.2 + k * 0.03, 0.5, -0.48), v(-0.17 + k * 0.02, 0.5, -0.56)],
                    [0.016, 0.005],
                    5,
                  );
              },
              satin,
            );
            m.part(
              'oak',
              (t) => {
                drum(t, -0.16, -0.58, 0.45, 0.66, 0.026, 8, 0.01);
                ball(t, -0.16, 0.68, -0.58, 0.045, 1, 8, 5);
                drum(t, -0.16, -0.58, 0.405, 0.46, 0.075, 10, 0.012);
              },
              shiny,
            );
          });
        });
      },
    );
    m.solid(-1.05, 1.05, -0.5, 0.5, 0.78);
    m.solidRound(-0.1, 0.68, 0.35, 1.3);
    m.place([0.25, 0, -1.2], 'work', 'stand', 180);
  },
});

/** The plant is dancing. Look. There. No? */
export const dancer = piece({
  id: 'in_c203_4_plant',
  name: 'Plant, dancing',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 1.7, 1, 2.6, 0.05), pot: skin('white', 'Its pot') },
  build(o, m) {
    const h = o.h;
    m.part(
      o.pot,
      (t) => {
        lathe(t, [p(0.24, 0.12), p(0.33, 0.24), p(0.32, 0.5), p(0.26, 0.56), p(0, 0.56)], 16);
        for (let i = 0; i < 3; i++)
          pipe(
            t,
            [
              v(cos(i * 2.1) * 0.18, 0.2, sin(i * 2.1) * 0.18),
              v(cos(i * 2.1) * 0.27, 0, sin(i * 2.1) * 0.27),
            ],
            [0.035, 0.022],
            6,
          );
      },
      satin,
    );
    m.part('cocoa', (t) => disc(t, 0, 0.565, 0, 0.25, 14), matt);
    m.toy(
      {
        name: 'the plant',
        kind: 'once',
        secs: 5,
        sound: 'disco',
        says: [
          'There! Did you see? It did a thing.',
          'It’s dancing. But only just.',
          'This is it going wild.',
          'It did a spin in 1974. We’ve got a photo. It’s blurry.',
        ],
      },
      () => {
        m.move(
          { k: 'swing', axis: [0, 0, 1], at: [0, 0.55, 0], by: 0.055, every: 3.6 },
          () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.55, 0], by: 0.07, every: 0.9 }, () => {
              m.part(
                'leaf',
                (t) => {
                  pipe(
                    t,
                    bend([0, 0.5, 0], [0.05, h * 0.6, 0], [0, h * 0.94, 0], 5),
                    [0.045, 0.04, 0.03, 0.025],
                    7,
                  );
                  for (let i = 0; i < 9; i++) {
                    const a = i * 2.4;
                    const y = 0.72 + (i / 9) * (h - 0.72);
                    pipe(
                      t,
                      bend(
                        [0, y, 0],
                        [cos(a) * 0.24, y + 0.2, sin(a) * 0.24],
                        [cos(a) * 0.46, y - 0.02, sin(a) * 0.42],
                        4,
                      ),
                      [0.02, 0.075, 0.085, 0.05, 0.006],
                      6,
                    );
                  }
                },
                { gloss: 0.5 },
              );
              // Big round glasses, because it is that sort of plant.
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1])
                    pipe(t, [v(s * 0.115, h * 0.98, -0.16), v(s * 0.115, h * 0.98, -0.13)], 0.092, 12);
                  pipe(t, [v(-0.03, h * 0.98, -0.145), v(0.03, h * 0.98, -0.145)], 0.015, 5);
                },
                shiny,
              );
              m.part('leaf', (t) => ball(t, 0, h * 0.98, 0, 0.17, 1.05, 11, 7), { gloss: 0.5 });
            }),
          false,
        );
        appears(m, [0.5, h + 0.1, 0], () =>
          m.part(
            'neonyellow',
            (t) => {
              ball(t, 0.5, h, -0.1, 0.065, 0.8, 8, 4);
              pipe(t, [v(0.555, h, -0.1), v(0.555, h + 0.3, -0.1), v(0.7, h + 0.22, -0.1)], 0.018, 5);
            },
            lit,
          ),
        );
      },
    );
  },
});

/** Suns and rainbows, painted on by somebody in 1971. */
export const mural = piece({
  id: 'in_c203_4_mural',
  name: 'Rings on the wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    r: size('How big', 1.05, 0.4, 2, 0.05),
    a: skin('sunflower'),
    b: skin('marigold', 'And'),
    c: skin('fuchsia', 'And'),
    kind: count('Whole, or half', 0, 0, 1),
  },
  build(o, m) {
    const cs = [o.c, o.b, o.a, 'cream', o.b];
    cs.forEach((c, i) => {
      const r = o.r * (1 - i * 0.2);
      m.part(
        c,
        (t) => {
          const q = o.kind
            ? Array.from({ length: 15 }, (_, k) => p(cos((k / 14) * 3.1416) * r, sin((k / 14) * 3.1416) * r))
            : round(26, r);
          facing(
            t,
            q.map(([x, y]) => v(x, y, -0.012 - i * 0.006)),
            [0, 0, -1],
          );
        },
        { ...flat, gloss: 0.2 },
      );
    });
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C203-4',
  name: 'Lava-lamp tower',
  w: 11,
  d: 9.8,
  h: 3.9,
  shape: 'round',
  dim: 0.55,
  floor: 'carpet',
  paper: 'plain',
  paint: {
    wall: 'plum',
    wall2: 'violet',
    floor: 'wine',
    floor2: 'wine',
    trim: 'marigold',
    wood: 'larch',
    metal: 'gold',
    one: 'marigold',
    two: 'fuchsia',
    three: 'lagoon',
  },
  says: [
    'No rush.',
    'Mm? Oh. …Yes.',
    'We’ll get back to you. Not today. It’s nearly three.',
    'Upstairs has the top half.',
    'I’m going as fast as I like.',
    'Is it Tuesday? It feels round.',
  ],
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.7, h: 2.5, top: 'arch', glass: true, c: 'gold' },
    {
      kind: 'window',
      wall: 9,
      along: 0,
      w: 1.35,
      h: 1.35,
      up: 1.45,
      top: 'round',
      bars: 'none',
      c: 'marigold',
    },
    {
      kind: 'window',
      wall: 11,
      along: 0,
      w: 1.35,
      h: 1.35,
      up: 1.45,
      top: 'round',
      bars: 'none',
      c: 'marigold',
    },
  ],
  pieces: [
    { p: 'in_c203_4_rug', at: [0, 0, 0.2], o: { r: 3.1, a: 'marigold', b: 'fuchsia', c: 'butter' } },
    { p: 'in_c203_4_column', at: [0, 0, 0.55], o: { h: 3.88, r: 0.86, a: 'neonyellow', b: 'fuchsia' } },
    { p: 'in_c203_4_mural', wall: [7, 0, 2.25], o: { r: 1.05 } },
    {
      p: 'in_c203_4_mural',
      wall: [5, 0, 0.9],
      o: { r: 1.05, kind: 1, a: 'lagoon', b: 'sunflower', c: 'tomato' },
    },
    { p: 'in_c203_4_mural', wall: [10, 0, 1.9], o: { r: 0.95, a: 'lagoon', b: 'sunflower', c: 'tomato' } },
    { p: 'in_c203_4_mural', wall: [12, 0, 1.0], o: { r: 0.95, kind: 1 } },
    { p: 'in_c203_4_sloth', at: [3.0, 0, 2.1], deg: 44 },
    { p: 'in_c203_4_plant', at: [-2.0, 0, 3.55], o: { h: 1.9 } },
    { p: 'in_c203_4_lamp', at: [1.5, 0, 4.0], o: { s: 2.1, a: 'neongreen', b: 'lagoon' } },
    { p: 'in_c203_4_lamp', at: [-3.85, 0, 2.4], o: { s: 2.3, a: 'neonyellow', b: 'violet' } },
    { p: 'in_c203_4_lamp', at: [4.6, 0, -0.3], o: { s: 1.5, a: 'neonpink', b: 'periwinkle' } },
    { p: 'in_c203_4_lamp', at: [-4.35, 0, -1.6], o: { s: 1.5, a: 'neonblue', b: 'fuchsia' } },
    { p: 'in_c203_4_swallowed', at: [2.9, 0, -1.7], deg: 24, o: { skin: 'teal' } },
    { p: 'in_beanbag', at: [-2.9, 0, -1.6], deg: 40, o: { skin: 'sunflower' } },
    { p: 'in_beanbag', at: [-3.6, 0, 0.4], deg: 80, o: { skin: 'tomato' } },
    { p: 'in_doormat', at: [0, 0, -4.5], o: { w: 1.4, skin: 'marigold' } },
  ],
};
export default room;
