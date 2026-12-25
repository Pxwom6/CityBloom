import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  cos,
  dome,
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
  type P2,
} from '../../../../inside/shapes';
import { cup } from '../../../kit/shelves/insideHome';
import { appears, beltOf, blot, flat, folk, patch, shiny, someone } from './_works-one';

/** The paint works: vats to look down into, every colour up to your waist, white above, and between them a line of small hands. */

const CS = ['tomato', 'marigold', 'lemon', 'leaf', 'pool', 'blue', 'violet', 'flamingo'];

/** A wall, painted by whoever can reach: to about here, in whatever was open. */
export const wall = piece({
  id: 'in_i113_2_wall',
  name: 'Paint, up to here',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 6, 2, 14, 0.1),
    h: size('How high', 1.25, 0.5, 2, 0.05),
    seed: count('Which', 0, 0, 9),
  },
  build(o, m) {
    const step = 0.5;
    const n = Math.max(2, Math.round(o.w / step));
    const top = (i: number) => o.h - 0.16 + ((i * 7 + o.seed * 3) % 5) * 0.06;
    for (let i = 0; i < n; i++) {
      const [x0, x1] = [-o.w / 2 + (i * o.w) / n, -o.w / 2 + ((i + 1) * o.w) / n];
      const c = CS[(i * 3 + o.seed) % 8]!;
      const [a, b] = [top(i), top(i + 1)];
      m.part(
        c,
        (t) => {
          const N = 4;
          for (let k = 0; k < N; k++) {
            const f = (j: number) => {
              const g = j / N;
              return a + (b - a) * g + 0.07 * sin(g * Math.PI);
            };
            const x = (j: number) => x0 + ((x1 - x0 + 0.012) * j) / N;
            facing(
              t,
              [v(x(k), 0, -0.02), v(x(k + 1), 0, -0.02), v(x(k + 1), f(k + 1), -0.02), v(x(k), f(k), -0.02)],
              [0, 0, -1],
            );
          }
        },
        { ...flat, gloss: 0.6 },
      );
      // A run or two of the next colour down it, and a splash.
      const d = CS[(i * 3 + o.seed + 4) % 8]!;
      if (i % 2)
        m.part(
          d,
          (t) => {
            const x = x0 + 0.2;
            pipe(t, [v(x, a - 0.1, -0.03), v(x, 0.35 + ((i * 5) % 4) * 0.13, -0.03)], [0.028, 0.04], 6);
            ball(t, x, 0.33 + ((i * 5) % 4) * 0.13, -0.03, 0.045, 1.1, 7, 4);
          },
          { gloss: 0.9, casts: false },
        );
      else
        m.part(
          d,
          (t) => {
            const q = blot(0.12 + (i % 3) * 0.03, 0, 0, i + 2, 12).map(([x, y]) =>
              v(x + (x0 + x1) / 2, y + 0.55 + (i % 3) * 0.1, -0.032),
            );
            facing(t, q, [0, 0, -1]);
          },
          { ...flat, gloss: 0.6 },
        );
    }
    // The hands. Small ones; one paw.
    const hands = Math.round(o.w / 0.62);
    for (let i = 0; i < hands; i++) {
      const x = -o.w / 2 + 0.3 + (i * (o.w - 0.6)) / Math.max(1, hands - 1);
      const y = o.h + 0.24 + ((i * 5 + o.seed) % 3) * 0.05;
      const g = ((i * 7) % 5) * 0.12 - 0.24;
      const [cc, ss] = [cos(g), sin(g)];
      const at = (px: number, py: number, z = -0.024) =>
        v(x + (px * cc - py * ss) * 1.15, y + (px * ss + py * cc) * 1.15, z);
      m.part(
        CS[(i * 5 + o.seed) % 8]!,
        (t) => {
          if (i === (o.seed + 2) % hands) {
            facing(
              t,
              round(10, 0.062).map(([a, b]) => at(a, b)),
              [0, 0, -1],
            );
            for (let k = 0; k < 4; k++)
              facing(
                t,
                round(7, 0.026, (k - 1.5) * 0.052, 0.09 - Math.abs(k - 1.5) * 0.02).map(([a, b]) => at(a, b)),
                [0, 0, -1],
              );
            return;
          }
          facing(
            t,
            round(9, 0.06).map(([a, b]) => at(a, b)),
            [0, 0, -1],
          );
          for (let k = 0; k < 4; k++) {
            const f = (k - 1.5) * 0.035;
            facing(
              t,
              [
                at(f - 0.013, 0.03),
                at(f + 0.013, 0.03),
                at(f * 1.35 + 0.014, 0.145 - Math.abs(k - 1.5) * 0.014),
                at(f * 1.35 - 0.014, 0.145 - Math.abs(k - 1.5) * 0.014),
              ],
              [0, 0, -1],
            );
          }
          const s = i % 2 ? 1 : -1;
          facing(
            t,
            [at(s * 0.04, -0.03), at(s * 0.05, 0.02), at(s * 0.115, 0.055), at(s * 0.11, 0.025)],
            [0, 0, -1],
          );
        },
        flat,
      );
    }
  },
});

/** Three vats, brim full. Stir one: it is another colour. Stir it again. */
export const vats = piece({
  id: 'in_i113_2_vats',
  name: 'Vats',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    n: count('How many', 3, 1, 4),
    r: size('How big', 0.95, 0.6, 1.3, 0.05),
    h: size('How high', 1.15, 0.6, 1.8, 0.05),
    skin: skin('chrome'),
  },
  build(o, m) {
    const { r, h } = o;
    const gap = r * 2 + 0.24;
    const sets = [
      ['tomato', 'marigold'],
      ['lemon', 'leaf'],
      ['pool', 'violet'],
      ['flamingo', 'blue'],
    ];
    for (let i = 0; i < o.n; i++) {
      const x = ((o.n - 1) / 2 - i) * gap;
      const [a, b] = sets[i % 4]!;
      m.at({ at: [x, 0, (i % 2) * 0.22] }, () => {
        m.part(
          o.skin,
          (t) =>
            lathe(
              t,
              [
                p(0, 0),
                p(r * 0.93, 0),
                p(r, h * 0.1),
                p(r, h - 0.05),
                p(r * 1.05, h),
                p(r * 0.93, h),
                p(r * 0.93, h - 0.12),
              ],
              26,
            ),
          { gloss: 0.9 },
        );
        m.part(
          a!,
          (t) => {
            hoop(t, 0, h * 0.5, 0, r * 1.005, 0.05, 26, 5);
            for (let k = 0; k < 7; k++) {
              const g = k * 0.83 - 3.0 + i;
              const l = 0.2 + ((k * 5) % 4) * 0.13;
              pipe(
                t,
                [
                  v(cos(g) * r * 1.04, h + 0.005, sin(g) * r * 1.04),
                  v(cos(g) * r * 1.035, h - l, sin(g) * r * 1.035),
                ],
                [0.075, 0.055],
                7,
              );
              ball(t, cos(g) * r * 1.035, h - l, sin(g) * r * 1.035, 0.07, 1.1, 7, 5);
            }
          },
          shiny,
        );
        m.part(a!, (t) => patch(t, round(26, r * 0.95), h - 0.035), { ...flat, gloss: 1 });
        m.toy(
          {
            name: `vat of ${['red', 'yellow', 'blue', 'pink'][i % 4]}`,
            kind: 'switch',
            sound: 'glug',
            note: i * 3 - 3,
            says: [
              ['It was red. Now it’s Tuesday.', 'Stir it back. No, the other back.'],
              ['Lemon. No. Lime. No. Lemon.', 'It’s called Startled Canary.'],
              ['Blue. Then not. Then blue.', 'Deep Thought, matt. Two coats.'],
              ['It’s called Uncle’s Nose.'],
            ][i % 4],
          },
          () => {
            appears(m, [0, h - 0.02, 0], () => {
              m.part(b!, (t) => patch(t, round(26, r * 0.94), h - 0.012), { ...flat, gloss: 1 });
              m.part(
                a!,
                (t) =>
                  pipe(
                    t,
                    Array.from({ length: 26 }, (_, k) => {
                      const g = k * 0.42;
                      const q = r * (0.08 + k * 0.03);
                      return v(cos(g) * q, h - 0.008, sin(g) * q);
                    }),
                    Array.from({ length: 26 }, (_, k) => 0.02 + 0.03 * sin((k / 25) * Math.PI)),
                    5,
                  ),
                { ...flat, gloss: 1 },
              );
            });
            m.part(
              b!,
              (t) =>
                pipe(
                  t,
                  Array.from({ length: 22 }, (_, k) => {
                    const g = k * 0.42 + 2;
                    const q = r * (0.1 + k * 0.033);
                    return v(cos(g) * q, h - 0.035, sin(g) * q);
                  }),
                  Array.from({ length: 22 }, (_, k) => 0.015 + 0.02 * sin((k / 21) * Math.PI)),
                  5,
                ),
              { ...flat, gloss: 1 },
            );
            m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.5 }, () => {
              m.part(
                'birch',
                (t) => {
                  pipe(t, [v(r * 0.42, h - 0.1, 0), v(r * 0.62, h + 1.05, 0.1)], 0.045, 7);
                  soft(t, r * 0.3, r * 0.56, h - 0.2, h + 0.06, -0.02, 0.02, 0.01);
                },
                { gloss: 0.3 },
              );
            });
          },
        );
        m.solidRound(0, 0, r * 1.02, h);
      });
    }
    m.place([gap * 0.5, 0, -r - 0.65], 'work', 'work', 180);
    m.place([-gap * 0.75, 0, -r - 0.65], 'work', 'work', 180);
  },
});

/** He started by the door. He was going to be so careful. */
export const corner = piece({
  id: 'in_i113_2_corner',
  name: 'Somebody in a corner',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 3.2, 2, 5, 0.1), d: size('Depth', 2.9, 2, 5, 0.1), skin: skin('tomato') },
  build(o, m) {
    const [a, d] = [o.w / 2, o.d / 2];
    // All wet but the bit he is standing on, in the corner at the back and the right.
    m.part(
      o.skin,
      (t) => {
        const [cx, cz] = [-a + 0.55, d - 0.55];
        const edge: P2[] = [];
        for (let i = 0; i <= 14; i++) edge.push(p(a - (i % 2) * 0.1, -d + (i * o.d) / 14));
        const low: P2[] = Array.from({ length: 15 }, (_, i) => p(-a + (i * o.w) / 14, -d + (i % 2) * 0.1));
        const fan = (q: P2[], to: P2) => {
          for (let i = 0; i + 1 < q.length; i++)
            facing(
              t,
              [v(q[i]![0], 0.025, q[i]![1]), v(q[i + 1]![0], 0.025, q[i + 1]![1]), v(to[0], 0.025, to[1])],
              [0, 1, 0],
            );
        };
        // (Laid as three pieces round the hole, so that it is a hole.)
        const right = p(cx + 0.62, d);
        const down = p(-a, cz - 0.62);
        const mid = p(cx + 0.5, cz - 0.5);
        fan(edge, mid);
        fan(low, mid);
        fan([edge[14]!, right], mid);
        fan([low[0]!, down], mid);
        fan([right, p(cx + 0.68, cz)], mid);
        fan([down, p(cx, cz - 0.68)], mid);
      },
      { ...flat, gloss: 1 },
    );
    m.at({ at: [-a + 0.52, 0, d - 0.5], deg: 24 }, () => {
      m.toy(
        {
          name: 'somebody in a corner',
          kind: 'once',
          secs: 2.6,
          sound: 'creak',
          says: [
            '“It’ll be dry by Thursday.”',
            '“I’m fine. I’ve got a flask.”',
            '“Is it LUNCH? Could you throw it?”',
            '“In my defence, it’s a lovely even coat.”',
          ],
        },
        () => {
          m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.4 }, () => {
            someone(m, folk(4, 'overalls'), { armL: [-148, 10], armR: [6, -14], head: [2, 0] });
            m.part(
              'snow',
              (t) => {
                dome(t, 0, 1.43, 0.0, 0.24, 0.1, 13, 3);
                for (const s of [-1, 1])
                  facing(
                    t,
                    [v(s * 0.02, 1.44, -0.23), v(s * 0.25, 1.44, -0.06), v(s * 0.03, 1.62, -0.05)],
                    [s, 0.2, -1],
                  );
              },
              flat,
            );
          });
          m.part(
            o.skin,
            (t) => {
              pipe(t, [v(-0.42, 0.62, -0.3), v(-0.14, 0.62, -0.3)], 0.07, 10);
            },
            { gloss: 0.8 },
          );
          m.part(
            'chrome',
            (t) => {
              pipe(
                t,
                [v(-0.46, 0.62, -0.3), v(-0.46, 0.5, -0.2), v(-0.29, 0.5, -0.12), v(-0.29, 0.62, -0.02)],
                0.012,
                5,
              );
            },
            shiny,
          );
        },
      );
    });
    // The tin, right over there, by the door, with his sandwiches on it.
    m.at({ at: [a - 0.5, 0.025, -d + 0.5] }, () => {
      m.part(
        'chrome',
        (t) => {
          lathe(t, [p(0, 0), p(0.23, 0), p(0.23, 0.38), p(0.2, 0.38), p(0.2, 0.3)], 18);
          pipe(t, bend([-0.23, 0.33, 0], [0, 0.72, 0.05], [0.23, 0.33, 0], 7), 0.012, 4);
        },
        shiny,
      );
      m.part(
        o.skin,
        (t) => {
          lathe(t, [p(0.205, 0.31), p(0, 0.31)], 18);
          pipe(t, [v(0.1, 0.38, -0.2), v(0.11, 0.16, -0.235)], 0.045, 6);
        },
        shiny,
      );
    });
    m.at({ at: [a - 1.1, 0.03, -d + 0.4], scale: 1.6 }, () => cup(m, 0, 0, 0, 'leaf'));
    m.solid(-a, -a + 1.1, d - 1.1, d, 1.5);
  },
});

/** A dog who lay down on something. He is about to share it. */
export const dog = piece({
  id: 'in_i113_2_dog',
  name: 'Dog, before a shake',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.5, 0.8, 2.4, 0.1) },
  build(o, m) {
    // The last time: a ring of it, all round.
    for (let i = 0; i < 16; i++) {
      const g = i * 2.4;
      const k = 0.75 + ((i * 7) % 5) * 0.12;
      m.part(
        CS[i % 8]!,
        (t) =>
          patch(
            t,
            blot(0.06 + (i % 3) * 0.035, cos(g) * k * o.s, sin(g) * k * o.s, i, 9),
            0.03 + (i % 2) * 0.012,
          ),
        { ...flat, gloss: 1 },
      );
    }
    m.at({ scale: o.s }, () =>
      m.toy(
        {
          name: 'dog',
          kind: 'once',
          secs: 1.8,
          sound: 'splash',
          says: [
            'Shake-a-shake-a-shake-a. Thank you, Patch.',
            'He was a white one, this morning.',
            'He doesn’t bite. He does dry.',
          ],
        },
        () => {
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.3, 0], by: 0.24, every: 0.11 }, () => {
            m.part(
              'snow',
              (t) => {
                pipe(t, [v(0, 0.36, 0.3), v(0, 0.37, 0), v(0, 0.4, -0.18)], [0.17, 0.18, 0.16], 11);
                ball(t, 0, 0.62, -0.32, 0.17, 0.95, 12, 7);
                soft(t, -0.085, 0.085, 0.5, 0.62, -0.56, -0.36, 0.05);
                for (const x of [-1, 1])
                  for (const z of [-0.18, 0.28])
                    pipe(t, [v(x * 0.1, 0.3, z), v(x * 0.11, 0.03, z)], [0.065, 0.058], 7);
                pipe(t, [v(0, 0.44, 0.44), v(0, 0.66, 0.6)], [0.05, 0.03], 6);
              },
              { gloss: 0.15 },
            );
            m.part(
              'pool',
              (t) => {
                ball(t, 0.13, 0.42, 0.15, 0.1, 1, 9, 5);
                ball(t, -0.17, 0.62, -0.28, 0.065, 1.7, 7, 5);
              },
              { gloss: 0.8 },
            );
            m.part(
              'tomato',
              (t) => {
                ball(t, -0.13, 0.4, 0.06, 0.1, 1, 9, 5);
                ball(t, 0.17, 0.62, -0.28, 0.065, 1.7, 7, 5);
                ball(t, 0, 0.68, 0.61, 0.045, 1, 7, 4);
              },
              { gloss: 0.8 },
            );
            m.part(
              'lemon',
              (t) => {
                ball(t, -0.08, 0.48, 0.28, 0.1, 0.9, 9, 5);
                ball(t, 0.08, 0.7, -0.4, 0.075, 1, 8, 5);
              },
              { gloss: 0.8 },
            );
            m.part(
              'leaf',
              (t) => {
                ball(t, 0.06, 0.48, -0.06, 0.1, 0.85, 9, 5);
                for (const x of [-1, 1]) ball(t, x * 0.11, 0.05, -0.2, 0.07, 0.8, 7, 4);
              },
              { gloss: 0.8 },
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.07, 0.68, -0.47, 0.022, 1.1, 6, 4);
                ball(t, 0, 0.6, -0.565, 0.036, 0.8, 7, 4);
              },
              shiny,
            );
          });
          for (let i = 0; i < 12; i++) {
            const g = i * 2.4;
            m.move(
              {
                k: 'ride',
                way: [cos(g) * 1.1, 0.5 - (i % 3) * 0.3, sin(g) * 1.1],
                every: 0.6,
                phase: (i * 0.37) % 1,
              },
              () =>
                appears(m, [0, 0.45, 0], () =>
                  m.part(CS[i % 8]!, (t) => ball(t, cos(g) * 0.2, 0.45, sin(g) * 0.2, 0.045, 1, 6, 4), {
                    gloss: 1,
                    casts: false,
                  }),
                ),
            );
          }
        },
      ),
    );
  },
});

/** He went over all of them this morning, and has not noticed. Behind him: a stripe of everything. */
export const snail = piece({
  id: 'in_i113_2_snail',
  name: 'Snail, freshly painted',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 1.8, 0.8, 3, 0.1) },
  build(o, m) {
    const way = Array.from({ length: 19 }, (_, i) => p(0.2 * o.s + i * 0.15, sin(i * 0.5) * 0.12));
    CS.slice(0, 5).forEach((c, k) =>
      m.part(
        c,
        (t) => {
          for (let i = 0; i + 1 < way.length; i++) {
            const [a, b] = [way[i]!, way[i + 1]!];
            const f = (k - 2) * 0.055;
            facing(
              t,
              [
                v(a[0], 0.03, a[1] + f - 0.027),
                v(b[0], 0.03, b[1] + f - 0.027),
                v(b[0], 0.03, b[1] + f + 0.027),
                v(a[0], 0.03, a[1] + f + 0.027),
              ],
              [0, 1, 0],
            );
          }
        },
        { ...flat, gloss: 1 },
      ),
    );
    m.at({ scale: o.s }, () =>
      m.toy(
        {
          name: 'snail',
          kind: 'once',
          secs: 3,
          sound: 'slide',
          says: [
            'Two coats. He’s a semi. He’s a semi-detached.',
            'He started at the door in April.',
            'Mind the paint. He IS the paint.',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [-0.3, 0, 0], every: 3 }, () => {
            m.part(
              'biscuit',
              (t) => {
                pipe(
                  t,
                  [v(0.34, 0.03, 0), v(0.05, 0.06, 0), v(-0.22, 0.09, 0), v(-0.34, 0.24, 0)],
                  [0.02, 0.07, 0.075, 0.07],
                  9,
                );
                ball(t, -0.36, 0.28, 0, 0.078, 1, 9, 6);
                for (const s of [-1, 1])
                  pipe(t, [v(-0.38, 0.32, s * 0.03), v(-0.43, 0.46, s * 0.06)], 0.013, 5);
              },
              { gloss: 0.5 },
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, -0.435, 0.475, s * 0.062, 0.026, 1, 7, 4);
              },
              shiny,
            );
            ['tomato', 'marigold', 'lemon', 'leaf', 'pool', 'violet'].forEach((c, i) =>
              m.part(
                c,
                (t) => {
                  const r = 0.25 * (1 - i * 0.155);
                  pipe(t, [v(0.03, 0.3, -0.1 - i * 0.02), v(0.03, 0.3, 0.1 + i * 0.02)], r, 16);
                },
                shiny,
              ),
            );
          }),
      ),
    );
  },
});

/** Tins go by, each with its lid of itself. */
export const line = piece({
  id: 'in_i113_2_belt',
  name: 'Tins, going by',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 4.4, 2, 8, 0.1), skin: skin('one') },
  build(o, m) {
    beltOf(
      m,
      {
        w: o.w,
        n: 7,
        slow: 16,
        skin: o.skin,
        sound: 'clunk',
        says: [
          'Red. Orange. Yellow. Soup.',
          'Magnolia’s on Thursdays. Nobody works Thursdays.',
          'New one! It’s called “Oh”.',
        ],
      },
      (i) => {
        const c = CS[i % 8]!;
        if (i === 3) {
          m.part(
            'snow',
            (t) => lathe(t, [p(0, 0), p(0.1, 0), p(0.24, 0.16), p(0.22, 0.16), p(0, 0.1)], 14),
            shiny,
          );
          m.part('tomato2', (t) => lathe(t, [p(0.21, 0.13), p(0, 0.13)], 14), shiny);
          m.part('chrome', (t) => pipe(t, [v(0.05, 0.13, 0), v(0.24, 0.36, 0.04)], 0.018, 5), shiny);
          return;
        }
        m.part(
          'chrome',
          (t) => {
            drum(t, 0, 0, 0, 0.36, 0.17, 16, 0.01);
            pipe(t, bend([-0.17, 0.32, 0], [0, 0.55, -0.12], [0.17, 0.32, 0], 6), 0.01, 4);
          },
          shiny,
        );
        m.part(
          c,
          (t) => {
            lathe(t, [p(0.172, 0.07), p(0.178, 0.08), p(0.178, 0.27), p(0.172, 0.28)], 16);
            drum(t, 0, 0, 0.355, 0.375, 0.13, 14, 0.004);
            ball(t, 0.05, 0.335, -0.165, 0.035, 1.6, 6, 4);
          },
          shiny,
        );
      },
    );
    m.place([0.4, 0, 0.8], 'work', 'work', 0);
  },
});

/** Splashes, where the day has been. */
export const splash = piece({
  id: 'in_i113_2_splash',
  name: 'Splashes',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: {
    r: size('How far', 1.6, 0.5, 4, 0.1),
    n: count('How many', 7, 2, 20),
    seed: count('Which', 0, 0, 9),
  },
  build(o, m) {
    for (let i = 0; i < o.n; i++) {
      const g = i * 2.4 + o.seed;
      const k = Math.sqrt((i + 0.4) / o.n) * o.r;
      m.part(
        CS[(i * 3 + o.seed) % 8]!,
        (t) => {
          patch(
            t,
            blot(0.14 + ((i * 5) % 4) * 0.07, cos(g) * k, sin(g) * k, i + o.seed, 14),
            0.022 + (i % 3) * 0.018,
          );
          patch(t, round(8, 0.045, cos(g) * k + 0.34, sin(g) * k + 0.1), 0.022);
        },
        { ...flat, gloss: 1, casts: false },
      );
    }
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I113-2',
  name: 'Paint works',
  w: 13,
  d: 7.8,
  h: 4,
  floor: 'concrete',
  paper: 'plain',
  paint: { floor: 'mist', floor2: 'cloud', one: 'plum' },
  says: [
    'Don’t touch the — never mind.',
    'It’s not grey. It’s “Seal, Thinking”.',
    'These were my good trousers. These were white.',
    'I came in as a blond.',
    'Children under one metre twenty: yes, we can tell.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1.6, w: 1.9, h: 2.7, c: 'violet' },
    { kind: 'window', wall: 'back', along: 2.7, w: 1.7, h: 1.4, up: 2, bars: 'cross' },
    { kind: 'window', wall: 'back', along: -2.7, w: 1.7, h: 1.4, up: 2, bars: 'cross' },
    { kind: 'window', wall: 'left', along: -0.3, w: 1.7, h: 1.4, up: 2, bars: 'cross' },
    { kind: 'window', wall: 'front', along: -3.6, w: 1.8, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i113_2_wall', wall: ['back', 0, 0], o: { w: 12.9, seed: 1 } },
    { p: 'in_i113_2_wall', wall: ['left', 0, 0], o: { w: 7.7, seed: 4 } },
    { p: 'in_i113_2_wall', wall: ['right', 0, 0], o: { w: 7.7, seed: 6 } },
    { p: 'in_i113_2_vats', at: [2.9, 0, 1.5], deg: -5, o: { n: 3, r: 0.98 } },
    { p: 'in_i113_2_corner', at: [-4.85, 0, 2.4], o: { w: 3.2, d: 2.9 } },
    { p: 'in_i113_2_belt', at: [-3.7, 0, -1.6], deg: 5, o: { w: 4.6 } },
    { p: 'in_i113_2_dog', at: [0.5, 0, -1.5], deg: 28 },
    { p: 'in_i113_2_snail', at: [3.2, 0, -2.5], deg: 6 },
    { p: 'in_i113_2_splash', at: [-1.4, 0, 0.6], o: { r: 1.5, n: 8, seed: 2 } },
    { p: 'in_i113_2_splash', at: [4.4, 0, -1.1], o: { r: 1.2, n: 6, seed: 5 } },
    { p: 'in_w1_lamp', at: [3.4, 0, -0.9], o: { drop: 0.8, skin: 'one' } },
    { p: 'in_w1_lamp', at: [-0.2, 0, 0.2], o: { drop: 0.7, skin: 'one' } },
    { p: 'in_w1_lamp', at: [-4.2, 0, -0.4], o: { drop: 0.8, skin: 'one' } },
  ],
};
export default room;
