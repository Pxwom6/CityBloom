import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import { around, bedding, bush, cloth, disc, flat, leaf, matt, satin, shiny } from './_tower';
import { folk, HEAD } from '../../../kit/shelves/insideFolk';
import { mat } from './_pair';

/** The rim of the tray the room is on, and its two handles. Somebody could carry the lot. */
export const rim = piece({
  id: 'in_r221_2_rim',
  name: 'Rim of a tray',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 9, 3, 14, 0.1),
    d: size('Depth', 6, 2, 9, 0.1),
    skin: skin('tomato'),
    door: size('Gap for the door', 1.3, 0, 3, 0.1),
    at: size('Where the gap is', 0, -5, 5, 0.1),
  },
  build(o, m) {
    const [W, D] = [o.w / 2 - 0.07, o.d / 2 - 0.07];
    m.part(
      o.skin,
      (t) => {
        const r = 0.13;
        pipe(t, [v(W, 0.13, -D), v(W, 0.13, D), v(-W, 0.13, D), v(-W, 0.13, -D)], r, 8);
        pipe(t, [v(W, 0.13, -D), v(o.at + o.door / 2, 0.13, -D)], r, 8);
        pipe(t, [v(-W, 0.13, -D), v(o.at - o.door / 2, 0.13, -D)], r, 8);
      },
      shiny,
    );
    // Handles, one on each side: big enough to be an arch.
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1])
          pipe(
            t,
            [
              v(s * W, 0.15, 1.15),
              ...bend([s * W, 0.6, 1.1], [s * (W - 0.02), 1.0, 0.75], [s * (W - 0.02), 1.0, 0], 5),
              ...bend([s * (W - 0.02), 1.0, 0], [s * (W - 0.02), 1.0, -0.75], [s * W, 0.6, -1.1], 5).slice(1),
              v(s * W, 0.15, -1.15),
            ],
            0.1,
            8,
          );
      },
      shiny,
    );
    // Its pattern, somewhat worn: a border and a great flower.
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) {
          facing(
            t,
            [
              v(-W + 0.35, 0.008, s * (D - 0.35)),
              v(W - 0.35, 0.008, s * (D - 0.35)),
              v(W - 0.35, 0.008, s * (D - 0.45)),
              v(-W + 0.35, 0.008, s * (D - 0.45)),
            ],
            [0, 1, 0],
          );
          facing(
            t,
            [
              v(s * (W - 0.35), 0.008, -D + 0.35),
              v(s * (W - 0.35), 0.008, D - 0.35),
              v(s * (W - 0.45), 0.008, D - 0.35),
              v(s * (W - 0.45), 0.008, -D + 0.35),
            ],
            [0, 1, 0],
          );
        }
      },
      flat,
    );
    // A great flower in each of its corners, as on every tray there ever was.
    const at: [number, number][] = [
      [W - 1.35, -D + 1.2],
      [-W + 1.35, -D + 1.2],
      [W - 1.35, D - 1.2],
      [-W + 1.35, D - 1.2],
      [0.2, -D + 1.35],
    ];
    for (const q of [0, 1])
      m.part(
        q ? 'snow' : 'icing',
        (t) => {
          for (const [x, z] of at)
            around(8, (c, s, n) => {
              if (n % 2 !== q) return;
              const to = (k: number, e: number) =>
                v(x + (c * k - s * e) * 0.72, 0.009, z + (s * k + c * e) * 0.72);
              facing(
                t,
                [to(0.3, 0), to(0.75, 0.24), to(1.05, 0.2), to(1.25, 0), to(1.05, -0.2), to(0.75, -0.24)],
                [0, 1, 0],
              );
            });
        },
        flat,
      );
    m.part(
      'sunflower',
      (t) => {
        for (const [x, z] of at) disc(t, x, 0.011, z, 0.24, 14);
      },
      flat,
    );
  },
});

/** The trays of the house: three in a stack, none quite over the next, each with its garden. Pull, and out comes the bed. */
export const stack = piece({
  id: 'in_r221_2_stack',
  name: 'Bed on a tray that slides out',
  shelf: 'beds',
  zero: 'back',
  solid: 'own',
  params: { quilt: skin('two', 'Quilt') },
  build(o, m) {
    const [W, D] = [1.3, 1.5];
    m.solid(-W - 0.1, W + 0.1, -D - 0.55, 0, 1.2);
    const tray = (y: number, c: string, x0: number, x1: number, z0: number, z1: number) => {
      m.part('snow', (t) => soft(t, x0 + 0.03, x1 - 0.03, y, y + 0.05, z0 + 0.03, z1 - 0.03, 0.02), satin);
      m.part(
        c,
        (t) =>
          pipe(
            t,
            [
              v(x0, y + 0.08, z0),
              v(x1, y + 0.08, z0),
              v(x1, y + 0.08, z1),
              v(x0, y + 0.08, z1),
              v(x0, y + 0.08, z0),
            ],
            0.06,
            7,
          ),
        shiny,
      );
    };
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1])
          for (const z of [-0.1, -D + 0.05])
            soft(t, s * W - 0.05, s * W + 0.05, 0, 2.1, z - 0.05, z + 0.05, 0.02);
      },
      { gloss: 0.3 },
    );
    // Below: carrots, a drawer of them.
    tray(0.12, 'sunflower', -W + 0.05, W - 0.05, -D - 0.1, -0.05);
    m.part('choc', (t) => soft(t, -W + 0.15, W - 0.15, 0.16, 0.24, -D, -0.12, 0.02), matt);
    m.part(
      'leaf',
      (t) => {
        for (let i = 0; i < 6; i++) {
          const x = -W + 0.33 + i * 0.39;
          around(
            4,
            (c, s) =>
              leaf(
                t,
                [
                  v(x, 0.24, -D + 0.14),
                  v(x + c * 0.05, 0.38, -D + 0.14 + s * 0.05),
                  v(x + c * 0.12, 0.42, -D + 0.14 + s * 0.12),
                ],
                0.06,
                [-s, 0, c],
              ),
            i,
          );
        }
      },
      matt,
    );
    m.part(
      'marigold',
      (t) => {
        for (let i = 0; i < 6; i++) ball(t, -W + 0.33 + i * 0.39, 0.24, -D + 0.14, 0.05, 0.8, 7, 4);
      },
      satin,
    );
    // Above: a whole meadow, and a very small sheep's worth of fence.
    tray(1.98, 'lagoon', -W - 0.12, W - 0.2, -D + 0.12, -0.02);
    m.part('lettuce', (t) => soft(t, -W - 0.04, W - 0.28, 2.02, 2.13, -D + 0.2, -0.08, 0.04), matt);
    for (const q of [0, 1])
      m.part(
        q ? 'leaf' : 'leaf-',
        (t) => {
          for (let i = q; i < 5; i += 2)
            bush(t, -W + 0.2 + i * 0.47, 2.1, -0.5 + 0.18 * (i % 3), 0.4, 0.38, 0.34, 4, i);
        },
        matt,
      );
    for (const [c, k] of [
      ['icing', 0],
      ['sunflower', 1],
      ['tomato', 2],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = k; i < 10; i += 3) {
            const x = -W + 0.05 + i * 0.24;
            ball(t, x, 2.24 + 0.05 * (i % 2), -D + 0.28 + 0.1 * (i % 3), 0.05, 1, 7, 4);
          }
        },
        matt,
      );
    m.part(
      'leaf',
      (t) => {
        for (let i = 0; i < 10; i++) {
          const x = -W + 0.05 + i * 0.24;
          pipe(
            t,
            [v(x, 2.1, -D + 0.28 + 0.1 * (i % 3)), v(x, 2.24 + 0.05 * (i % 2), -D + 0.28 + 0.1 * (i % 3))],
            0.009,
            4,
          );
        }
      },
      matt,
    );
    // Between: the bed's own tray, with its own flower bed at its feet.
    m.toy(
      {
        name: 'bed’s tray',
        sound: 'slide',
        says: [
          'Room service.',
          'It goes out over the edge, for the view. Hold on to the milk.',
          'Push yourself in when you’re done.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, 0, -0.95] }, () => {
          tray(0.62, 'tomato', -W + 0.08, W - 0.08, -D - 0.5, -0.05);
          m.at({ at: [0.28, 0.66, -0.12] }, () =>
            bedding(m, 1.5, 1.68, 0, o.quilt, { kind: 'dots', c2: 'snow' }),
          );
          m.part('choc', (t) => soft(t, -W + 0.18, -0.6, 0.66, 0.78, -D - 0.38, -0.2, 0.03), matt);
          for (const q of [0, 1])
            m.part(
              q ? 'leaf' : 'leaf+',
              (t) => {
                for (let i = q; i < 4; i += 2)
                  bush(t, -W + 0.4, 0.76, -0.4 - i * 0.42, 0.3, 0.3, 0.28, 4, i + 3);
              },
              matt,
            );
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 6; i++)
                ball(t, -W + 0.32 + 0.16 * (i % 2), 1.0 + 0.04 * (i % 3), -0.36 - i * 0.26, 0.045, 1, 7, 4);
            },
            matt,
          );
          // The handle.
          m.part(
            'brass',
            (t) =>
              pipe(
                t,
                [
                  v(0.4, 0.68, -D - 0.52),
                  v(0.4, 0.68, -D - 0.68),
                  v(-0.4, 0.68, -D - 0.68),
                  v(-0.4, 0.68, -D - 0.52),
                ],
                0.035,
                7,
              ),
            shiny,
          );
        }),
    );
  },
});

/** A teaspoon, as tall as the lamp. It is kept by the door in case of an enormous egg. */
export const spoon = piece({
  id: 'in_r221_2_spoon',
  name: 'Tall teaspoon',
  shelf: 'show',
  zero: 'wall',
  params: { h: size('How tall', 2.3, 1, 3.4, 0.1), tip: size('Leaning', 7, -20, 20, 1) },
  build(o, m) {
    const h = o.h;
    m.toy(
      {
        name: 'teaspoon',
        kind: 'once',
        secs: 2.6,
        sound: 'chime',
        says: [
          'Ting! (That’s tea.)',
          'For the big sugar.',
          'You can see yourself in it, upside down, with a hat on.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.05, every: 0.5 }, () =>
          m.at({ at: [0, 0, -0.1], tip: o.tip, lean: -4 }, () => {
            m.part(
              'chrome',
              (t) => {
                pipe(
                  t,
                  [v(0, 0, 0), v(0, h * 0.2, -0.01), v(0, h * 0.5, 0.02), v(0, h - 0.62, 0.02)],
                  [0.085, 0.05, 0.038, 0.05],
                  9,
                );
                // The bowl of it, hollow side to the room.
                const n = 14;
                const ring = (k: number, z: number): V3[] =>
                  Array.from({ length: n + 1 }, (_, i) => {
                    const a = (i / n) * 6.28319;
                    return v(cos(a) * 0.29 * k, h - 0.36 + sin(a) * 0.4 * k * (sin(a) < 0 ? 1.08 : 1), z);
                  });
                cloth(t, [ring(1, -0.02), ring(0.86, 0.03), ring(0.55, 0.075), ring(0.02, 0.095)]);
                cloth(t, [
                  ring(1, -0.02),
                  ring(1.05, 0.01),
                  ring(0.92, 0.06),
                  ring(0.58, 0.11),
                  ring(0.02, 0.13),
                ]);
                pipe(t, ring(1.02, -0.01), 0.018, 5);
                ball(t, 0, 0.03, 0, 0.1, 0.8, 9, 5);
              },
              shiny,
            );
          }),
        ),
    );
  },
});

/** An armchair that was a teacup, on its saucer. */
export const cupchair = piece({
  id: 'in_r221_2_cup',
  name: 'Teacup armchair',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('lagoon'), pillow: skin('coffee', 'Tea') },
  build(o, m) {
    m.solidRound(0, 0, 0.55, 0.9);
    m.part(
      'snow',
      (t) =>
        lathe(
          t,
          [p(0, 0.03), p(0.42, 0.03), p(0.68, 0.11), p(0.7, 0.13), p(0.66, 0.14), p(0.3, 0.07), p(0, 0.07)],
          22,
        ),
      shiny,
    );
    m.part(
      o.skin,
      (t) => {
        // The front of the cup is cut away for legs.
        const N = 18;
        const prof: [number, number][] = [
          [0.24, 0.07],
          [0.42, 0.2],
          [0.52, 0.42],
          [0.56, 0.7],
          [0.57, 0.96],
        ];
        const at = (i: number, k: number, r = 1): V3 => {
          const a = (i / N) * 6.28319 - 1.5708;
          const open = Math.max(0, 1 - Math.abs(((i + N / 2) % N) - N / 2) / 3.6);
          const [q, y] = prof[k]!;
          return v(cos(a) * q * r, y - (y > 0.42 ? (y - 0.42) * open * 0.98 : 0), sin(a) * q * r);
        };
        cloth(
          t,
          prof.map((_, k) => Array.from({ length: N + 1 }, (_, i) => at(i, k))),
        );
        cloth(
          t,
          prof.map((_, k) => Array.from({ length: N + 1 }, (_, i) => at(i, k, 0.93))),
        );
        pipe(
          t,
          Array.from({ length: N + 1 }, (_, i) => at(i, 4, 0.965)),
          0.03,
          6,
        );
        pipe(
          t,
          bend([-0.5, 0.78, 0.1], [-1.0, 0.86, 0.14], [-0.92, 0.5, 0.14], 5).concat(
            bend([-0.92, 0.5, 0.14], [-0.82, 0.32, 0.1], [-0.46, 0.34, 0.08], 5).slice(1),
          ),
          0.05,
          7,
        );
      },
      shiny,
    );
    m.part(
      'gold',
      (t) =>
        pipe(
          t,
          Array.from({ length: 19 }, (_, i) => v(cos(i * 0.349) * 0.695, 0.135, sin(i * 0.349) * 0.695)),
          0.012,
          4,
        ),
      shiny,
    );
    m.part(o.pillow, (t) => drum(t, 0, 0, 0.3, 0.44, 0.43, 18, 0.05), matt);
    m.part('snow', (t) => soft(t, -0.24, 0.24, 0.45, 0.82, 0.2, 0.36, 0.06), matt);
    m.place([0, 0.43, -0.06], 'rest', 'sit');
  },
});

/** The teapot is the lamp. */
export const teapot = piece({
  id: 'in_r221_2_teapot',
  name: 'Teapot lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('bulb', 'Light'), s: size('How big', 1, 0.6, 1.6, 0.05) },
  build: (o, m) =>
    m.at({ scale: o.s }, () => {
      m.part(
        'larch',
        (t) => {
          drum(t, 0, 0, 0.56, 0.62, 0.36, 18, 0.02);
          for (const a of [0.6, 2.2, 3.7, 5.3])
            pipe(t, [v(cos(a) * 0.2, 0.57, sin(a) * 0.2), v(cos(a) * 0.3, 0, sin(a) * 0.3)], 0.026, 6);
        },
        { gloss: 0.4 },
      );
      m.at({ at: [0, 0.62, 0] }, () => {
        m.toy(
          {
            name: 'teapot',
            sound: 'steam',
            dusk: true,
            says: ['I’m a little teapot, forty watts.', 'It pours light. Mind your lap.'],
          },
          () => {
            m.part(
              o.skin,
              (t) =>
                lathe(
                  t,
                  [
                    p(0, 0.02),
                    p(0.16, 0.02),
                    p(0.3, 0.16),
                    p(0.32, 0.28),
                    p(0.25, 0.42),
                    p(0.13, 0.49),
                    p(0, 0.5),
                  ],
                  18,
                ),
              { glow: 0.75, gloss: 1, casts: false },
            );
            m.part(
              o.skin,
              (t) => {
                pipe(
                  t,
                  bend([0.27, 0.2, 0], [0.46, 0.22, 0], [0.5, 0.46, 0], 6),
                  [0.075, 0.065, 0.055, 0.048, 0.042, 0.04, 0.042],
                  8,
                );
              },
              { glow: 0.5, casts: false },
            );
            for (let i = 0; i < 2; i++)
              m.move({ k: 'flicker', at: [0.52, 0.55, 0], by: 0, rate: 0.5, rise: 0.5 }, () =>
                m.part('snow', (t) => ball(t, 0.52 + 0.05 * i, 0.56, 0.02 * i, 0.06, 1, 7, 4), {
                  gloss: 0,
                  casts: false,
                }),
              );
            m.lamp([0, 0.4, -0.45], 'bulb', 1.25, 5);
          },
        );
        m.part(
          'gold',
          (t) => {
            lathe(t, [p(0.13, 0.49), p(0.14, 0.515), p(0.05, 0.56), p(0, 0.57)], 12);
            ball(t, 0, 0.6, 0, 0.045, 1, 8, 5);
            pipe(t, bend([-0.26, 0.36, 0], [-0.58, 0.44, 0], [-0.28, 0.12, 0], 8), 0.028, 6);
          },
          shiny,
        );
      });
    }),
});

/** One of the two who have been pulling since Tuesday, at the end of a rope, on the side `s` of what won't come. */
function puller(m: RoomMaker, s: number, who: () => void): void {
  m.move({ k: 'open', axis: [0, 0, 1], at: [s * 1.62, 0.04, 0], by: -s * 0.36, time: 0.25 }, () =>
    m.move({ k: 'swing', axis: [0, 0, 1], at: [s * 1.62, 0.04, 0], by: 0.07, every: 0.5 }, () =>
      m.at({ at: [s * 1.62, 0, 0], deg: s > 0 ? 90 : -90, scale: 1.18 }, who),
    ),
  );
}

/**
 * The turnip that won't come up. Whoever stands on a mat sets one of them pulling, and it comes half way; two, and out
 * it comes, and so does somebody who had been using it for a ceiling.
 */
export const turnip = piece({
  id: 'in_r221_2_turnip',
  name: 'Enormous turnip, for two to pull',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('fuchsia', 'Turnip'), tray: skin('sunflower', 'Its tray') },
  build(o, m) {
    const [W, D] = [1.12, 0.78];
    m.solid(-W, W, -D, D, 1.2);
    for (const s of [-1, 1]) m.solidRound(s * 1.7, 0, 0.3, 1.2);
    // A tray of earth.
    m.part('snow', (t) => soft(t, -W + 0.03, W - 0.03, 0.01, 0.1, -D + 0.03, D - 0.03, 0.02), satin);
    m.part(
      o.tray,
      (t) => {
        const q = [v(-W, 0, -D), v(W, 0, -D), v(W, 0, D), v(-W, 0, D), v(-W, 0, -D)];
        for (const y of [0.1, 0.26, 0.42])
          pipe(
            t,
            q.map(([x, , z]) => v(x, y, z)),
            0.095,
            7,
          );
      },
      shiny,
    );
    m.part(
      'cocoa',
      (t) => {
        soft(t, -W + 0.04, W - 0.04, 0.2, 0.42, -D + 0.04, D - 0.04, 0.05);
        for (let i = 0; i < 11; i++) {
          const a = i * 2.4;
          ball(t, cos(a) * (0.62 + 0.03 * (i % 4)), 0.42, sin(a) * 0.56, 0.12 + 0.03 * (i % 3), 0.6, 7, 4);
        }
      },
      matt,
    );
    for (const [x, z, k] of [
      [-0.85, -0.45, 0],
      [0.86, 0.42, 1],
      [-0.82, 0.5, 2],
      [0.84, -0.5, 3],
    ] as const)
      m.part(
        'leaf',
        (t) =>
          around(
            5,
            (c, q, i) =>
              leaf(
                t,
                [
                  v(x, 0.42, z),
                  v(x + c * 0.08, 0.6, z + q * 0.08),
                  v(x + c * 0.2, 0.62 - 0.02 * (i % 2), z + q * 0.2),
                ],
                0.1,
                [-q, 0, c],
              ),
            k,
          ),
        matt,
      );

    const name = ['one rope', 'the other rope'] as const;
    // (The ropes are the toys; what comes up is of them both, so it is made after them.)
    const ropes = ([1, -1] as const).map((s, i) =>
      m.toy(
        {
          name: name[i]!,
          kind: 'once',
          secs: 6,
          sound: 'creak',
          tread: true,
          note: i ? -3 : 0,
          then: [
            ['creak', 0.9, 3],
            ['thump', 5.7],
          ],
          says: [
            'Heave! …It moved. It definitely moved.',
            'It wants two. It has always wanted two.',
            'They’ve been at it since Tuesday.',
            'Half way! Has anybody got another somebody?',
          ],
        },
        () => {
          mat(m, s * 1.5, -1.2, s > 0 ? 'tomato' : 'sunflower');
          puller(m, s, () =>
            s > 0
              ? folk(m, {
                  c: 'milk',
                  belly: 'snow',
                  ear: 'rabbit',
                  inner: 'icing',
                  arms: 'front',
                  tail: 'puff',
                  feet: 'tomato',
                  body: () =>
                    m.part(
                      'tomato',
                      (t) => lathe(t, [p(0.2, 0.36), p(0.17, 0.46), p(0.13, 0.5), p(0.1, 0.5)], 12),
                      matt,
                    ),
                })
              : folk(m, {
                  c: 'chestnut',
                  belly: 'oat',
                  ear: 'round',
                  inner: 'peach',
                  arms: 'front',
                  tail: 'puff',
                  fat: 1.15,
                  feet: 'leaf',
                  head: () => {
                    m.part(
                      'straw+',
                      (t) =>
                        lathe(
                          t,
                          [
                            p(0.13, 0.12),
                            p(0.33, 0.1),
                            p(0.33, 0.13),
                            p(0.17, 0.17),
                            p(0.14, 0.3),
                            p(0, 0.31),
                          ],
                          14,
                        ),
                      matt,
                    );
                    m.part(
                      'leaf',
                      (t) => lathe(t, [p(0.175, 0.165), p(0.165, 0.21), p(0.15, 0.21)], 14),
                      matt,
                    );
                  },
                }),
          );
        },
      ),
    ) as [number, number];
    // Each of them brings it up a good way: a rope does so much, and the turnip what the two of them do.
    const up = 0.56;
    const risen = (make: () => void, near = false) =>
      m.of(ropes[0], () =>
        m.move({ k: 'open', way: [0, up, 0], time: 0.4 }, () =>
          m.of(ropes[1], () => m.move({ k: 'open', way: [0, up, 0], time: 0.4 }, make), near),
        ),
      );
    risen(() => {
      // White below, and coloured where the sun got at it.
      m.part(
        'snow',
        (t) => {
          lathe(
            t,
            [
              p(0, -0.62),
              p(0.03, -0.55),
              p(0.06, -0.32),
              p(0.16, -0.12),
              p(0.42, 0.1),
              p(0.53, 0.34),
              p(0.535, 0.42),
            ],
            20,
          );
        },
        { gloss: 0.5 },
      );
      m.part(
        o.skin,
        (t) => lathe(t, [p(0.535, 0.42), p(0.52, 0.58), p(0.4, 0.78), p(0.2, 0.87), p(0, 0.87)], 20),
        { gloss: 0.5 },
      );
      m.part(
        'leaf',
        (t) =>
          around(7, (c, q, i) =>
            leaf(
              t,
              bend(
                [c * 0.05, 0.84, q * 0.05],
                [c * 0.16, 1.45 + 0.08 * (i % 3), q * 0.16],
                [c * 0.62, 1.42 - 0.1 * (i % 2), q * 0.5],
                5,
              ),
              0.32,
              [-q, 0, c],
              0.2,
              0.55,
            ),
          ),
        { crease: 0, gloss: 0 },
      );
      m.part(
        'leaf+',
        (t) =>
          around(
            5,
            (c, q) =>
              pipe(
                t,
                bend([c * 0.04, 0.84, q * 0.04], [c * 0.12, 1.3, q * 0.12], [c * 0.36, 1.46, q * 0.3], 3),
                [0.05, 0.035, 0.025, 0.015],
                5,
              ),
            0.4,
          ),
        matt,
      );
      // Its rope, twice round.
      m.part(
        'straw+',
        (t) => {
          for (const y of [0.9, 0.96]) hoop(t, 0, y, 0, 0.13, 0.035, 12, 5);
        },
        matt,
      );
      m.part(
        'ink',
        (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.13, 0.62, -0.49, 0.034, 1.35, 8, 5);
          pipe(t, bend([-0.08, 0.53, -0.522], [0, 0.46, -0.535], [0.08, 0.53, -0.522], 4), 0.012, 4);
        },
        flat,
      );
      m.part(
        'icing',
        (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.23, 0.53, -0.462, 0.05, 0.7, 8, 4);
        },
        flat,
      );
    }, true);
    risen(() => {
      // And who is holding on underneath.
      m.at({ at: [0.02, -0.62, -0.38], deg: -8, scale: 0.92 }, () => {
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.75, 0.2], by: 0.16, every: 0.9 }, () =>
          folk(m, {
            c: 'umber',
            belly: 'peach',
            ear: 'small',
            muzzle: 'peach',
            nose: 'icing',
            arms: 'up',
            tail: 'none',
            nods: { k: 'swing', axis: [0, 1, 0], at: HEAD, by: 0.4, every: 1.4 },
            head: () => {
              m.part(
                'sunflower',
                (t) => lathe(t, [p(0.225, 0.06), p(0.21, 0.14), p(0.13, 0.22), p(0, 0.24)], 12),
                shiny,
              );
              m.part('bulb', (t) => ball(t, 0, 0.13, -0.2, 0.055, 1, 8, 5), { glow: 1, casts: false });
            },
          }),
        );
      });
    });
    // The two ropes, from paws to turnip: each goes up at the far end as far as the turnip does.
    ([1, -1] as const).forEach((s) => {
      const paw = v(s * 1.4, 0.56, 0);
      const line = () =>
        m.part(
          'straw+',
          (t) => pipe(t, [v(s * 1.62, 0.5, -0.04), paw, v(s * 0.7, 0.7, 0), v(s * 0.02, 0.93, 0)], 0.034, 6),
          matt,
        );
      m.of(ropes[0], () =>
        m.move({ k: 'open', axis: [0, 0, 1], at: paw, by: -s * 0.36, time: 0.4 }, () =>
          m.of(ropes[1], () =>
            m.move({ k: 'open', axis: [0, 0, 1], at: paw, by: -s * 0.32, time: 0.4 }, line),
          ),
        ),
      );
    });
    m.pair(
      ropes[0],
      ropes[1],
      {
        after: 0.25,
        then: [
          ['pop', 0.3],
          ['cheer', 0.6],
          ['squeak', 1.4],
        ],
        says: [
          'POP! Out it comes. And so does Uncle Mole.',
          '“Do you MIND?” says the mole. “That was my ceiling.”',
          'Turnip soup for everybody! Till about August.',
        ],
      },
      () => {
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4;
          m.move({ k: 'ride', way: [cos(a) * 0.5, 0, sin(a) * 0.4], every: 1.1, phase: i / 9 }, () =>
            m.move({ k: 'bob', way: [0, 0.75, 0], every: 1.1, phase: i / 9 }, () =>
              m.part(
                'choc',
                (t) => ball(t, cos(a) * 0.5, 0.5, sin(a) * 0.45, 0.05 + 0.02 * (i % 3), 0.9, 6, 4),
                { casts: false, gloss: 0 },
              ),
            ),
          );
        }
        for (const [x, c, k] of [
          [0.62, 'sunflower', 0],
          [-0.5, 'icing', 0.5],
        ] as const)
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 1.6, 0], rate: x > 0 ? 0.3 : -0.4 }, () =>
            m.at({ at: [x, 2 + k * 0.5, 0] }, () => {
              for (const s of [-1, 1])
                m.move(
                  { k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.7, every: 0.3, phase: s > 0 ? 0 : 0.5 },
                  () =>
                    m.part(
                      c,
                      (t) => {
                        const q = [
                          v(0, 0, -0.05),
                          v(s * 0.15, 0.05, -0.12),
                          v(s * 0.17, 0.05, 0.02),
                          v(s * 0.1, 0.03, 0.12),
                          v(0, 0, 0.05),
                        ];
                        facing(t, q, [0, 1, 0]);
                        facing(t, q, [0, -1, 0]);
                      },
                      { crease: 0, casts: false },
                    ),
                );
            }),
          );
      },
    );
  },
});

/** Shuffled garden trays: tea for two, garden for four, and nothing quite straight. */
const room: RoomRecipe = {
  v: 1,
  id: 'R221-2',
  name: 'Shuffled garden trays',
  w: 9.4,
  d: 6.4,
  h: 3.3,
  floor: 'carpet',
  paper: 'plain',
  dim: 0.15,
  paint: {
    wall: 'butter',
    floor: 'blue',
    floor2: 'blue',
    trim: 'snow',
    wood: 'larch',
    one: 'lagoon',
    two: 'tomato',
    three: 'sunflower',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 0.6, w: 1.1, h: 2.3, top: 'arch', c: 'tomato' },
    { kind: 'window', wall: 'front', along: 3.2, w: 1.7, h: 1.3 },
    { kind: 'window', wall: 'back', along: -0.55, w: 1.7, h: 1.5, up: 1.15, bars: 'middle' },
    { kind: 'window', wall: 'back', along: 1.6, w: 1.7, h: 1.5, up: 1.15, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -1.0, w: 1.4, h: 1.2, up: 1.3, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r221_2_rim', at: [0, 0, 0], o: { w: 9.4, d: 6.4, skin: 'tomato', door: 1.4, at: 0.6 } },
    { p: 'in_r221_2_stack', at: [3.2, 0, 2.95], o: { quilt: 'two' } },
    { p: 'in_r221_2_spoon', wall: ['back', 2.45, 0], o: { h: 2.4, tip: 8 } },
    { p: 'in_r221_2_turnip', at: [-0.8, 0, 0.6] },
    { p: 'in_r221_2_cup', at: [-3.6, 0, 2.2], deg: 38, o: { skin: 'sunflower' } },
    { p: 'in_r221_2_teapot', at: [-1.45, 0, 2.72] },
    { p: 'in_counter', wall: ['left', -1.1], o: { w: 1.7, skin: 'one', has: 'both' } },
    { nook: 'table', at: [2.2, 0, -1.65] },
    { p: 'in_pendant', at: [2.2, 0, -1.65], o: { kind: 'teacup', drop: 1.4, skin: 'one', power: 1.2 } },
    { nook: 'bed', at: [-4.42, 0, 0.35], deg: -90 },
    { nook: 'bed', at: [-4.42, 0, -1.6], deg: -90 },
    { nook: 'fond', at: [-1.0, 0, -2], deg: 12 },
    { nook: 'pet', at: [1.45, 0, 2.2], deg: 20 },
    { p: 'in_doormat', at: [0.6, 0, -2.75], o: { skin: 'sunflower' } },
  ],
};
export default room;
