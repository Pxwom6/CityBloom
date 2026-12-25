import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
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
import { around, bedding, bush, cloth, disc, flat, leaf, matt, satin, shiny } from './_tower';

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
    // The great flower in the middle of it, as on every tray there ever was.
    for (const q of [0, 1])
      m.part(
        q ? 'blush' : 'salmon',
        (t) =>
          around(8, (c, s, n) => {
            if (n % 2 !== q) return;
            const at = (k: number, e: number) => v(c * k - s * e - 1, 0.009, s * k + c * e - 1.55);
            facing(
              t,
              [at(0.3, 0), at(0.75, 0.24), at(1.05, 0.2), at(1.25, 0), at(1.05, -0.2), at(0.75, -0.24)],
              [0, 1, 0],
            );
          }),
        flat,
      );
    m.part('sunflower', (t) => disc(t, -1, 0.011, -1.55, 0.3, 14), flat);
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
        for (let i = 0; i < 9; i++) {
          const x = -W + 0.3 + i * 0.25;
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
        for (let i = 0; i < 9; i++) ball(t, -W + 0.3 + i * 0.25, 0.24, -D + 0.14, 0.05, 0.8, 7, 4);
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
          for (let i = q; i < 6; i += 2)
            bush(t, -W + 0.15 + i * 0.4, 2.1, -0.5 + 0.18 * (i % 3), 0.4, 0.38, 0.34, 4, i);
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
          for (let i = k; i < 15; i += 3) {
            const x = -W + 0.02 + i * 0.155;
            ball(t, x, 2.24 + 0.05 * (i % 2), -D + 0.28 + 0.1 * (i % 3), 0.05, 1, 7, 4);
          }
        },
        matt,
      );
    m.part(
      'leaf',
      (t) => {
        for (let i = 0; i < 15; i++) {
          const x = -W + 0.02 + i * 0.155;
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
                for (let i = q; i < 5; i += 2)
                  bush(t, -W + 0.4, 0.76, -0.38 - i * 0.32, 0.3, 0.3, 0.28, 4, i + 3);
              },
              matt,
            );
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 8; i++)
                ball(t, -W + 0.32 + 0.16 * (i % 2), 1.0 + 0.04 * (i % 3), -0.34 - i * 0.19, 0.045, 1, 7, 4);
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

/** Sugar lumps, for sitting on. One has been nibbled. */
export const sugar = piece({
  id: 'in_r221_2_sugar',
  name: 'Sugar lump stools',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { n: count('Lumps', 3, 1, 5) },
  build(o, m) {
    const spots: [number, number, number, number][] = [
      [0, 0, 0, 14],
      [0.62, 0.12, 0, -20],
      [0.28, -0.52, 0, 38],
      [0.3, 0.03, 0.42, 8],
      [-0.5, -0.4, 0, 5],
    ];
    m.toy(
      {
        name: 'sugar lumps',
        kind: 'once',
        secs: 1.6,
        sound: 'pop',
        says: [
          'One lump or two? You’re on two.',
          'Don’t sit on them wet.',
          'The ants have offered to buy one.',
        ],
      },
      () =>
        spots.slice(0, o.n).forEach(([x, z, y, a], i) =>
          m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.4, phase: i / 5 }, () =>
            m.at({ at: [x, y, z], deg: a }, () => {
              m.part('snow', (t) => soft(t, -0.21, 0.21, 0, 0.42, -0.21, 0.21, 0.045), matt);
              m.part(
                'ice',
                (t) => {
                  for (let k = 0; k < 12; k++) {
                    const q = (k * 0.618) % 1;
                    ball(t, (q - 0.5) * 0.36, 0.05 + ((k * 0.37) % 1) * 0.32, -0.212, 0.014, 1, 4, 3);
                    ball(t, (q - 0.5) * 0.36, 0.422, (((k * 0.77) % 1) - 0.5) * 0.36, 0.014, 1, 4, 3);
                  }
                },
                { gloss: 1, casts: false },
              );
            }),
          ),
        ),
    );
    for (const [x, z] of spots.slice(0, Math.min(3, o.n))) m.place([x, 0.42, z], 'rest', 'sit');
  },
});

/** A biscuit for a rug, with the bite taken out of it. */
export const biscuit = piece({
  id: 'in_r221_2_biscuit',
  name: 'Biscuit rug',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1.15, 0.5, 2.4, 0.05), skin: skin('waffle') },
  build(o, m) {
    const r = o.r;
    const ring = (k: number, y: number): V3[] =>
      Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * 6.28319;
        const bite = i > 1 && i < 8 ? 0.7 + 0.06 * (i % 2) : 1;
        const q = r * k * bite * (1 + 0.025 * cos(i * 3.14159));
        return v(cos(a) * q, y, sin(a) * q);
      });
    m.part(`${o.skin}-`, (t) => facing(t, ring(1, 0.012), [0, 1, 0]), flat);
    m.part(o.skin, (t) => facing(t, ring(0.94, 0.02), [0, 1, 0]), flat);
    m.part(
      `${o.skin}-`,
      (t) => {
        for (let i = 0; i < 15; i++) {
          const a = i * 2.4;
          const q = 0.2 * r * Math.sqrt(i);
          if (cos(a) * q > 0.35 * r && sin(a) * q > 0.1) continue;
          disc(t, cos(a) * q, 0.026, sin(a) * q, 0.05 * r, 8);
        }
      },
      flat,
    );
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < 6; i++)
          disc(
            t,
            r * (0.95 + 0.12 * cos(i * 2)),
            0.016,
            r * (0.55 + 0.17 * i * 0.5),
            0.035 + 0.01 * (i % 3),
            7,
          );
      },
      flat,
    );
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

/** Shuffled garden trays: tea for two, garden for four, and nothing quite straight. */
const room: RoomRecipe = {
  v: 1,
  id: 'R221-2',
  name: 'Shuffled garden trays',
  w: 9.4,
  d: 6.4,
  h: 3.3,
  floor: 'carpet',
  paper: 'dots',
  paint: {
    wall: 'mintice',
    floor: 'cream',
    floor2: 'cream',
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
    { p: 'in_r221_2_spoon', wall: ['back', 3.85, 0], o: { h: 2.4, tip: 8 } },
    { p: 'in_r221_2_biscuit', at: [-1.05, 0, 0.55], o: { r: 1.25 } },
    { p: 'in_r221_2_cup', at: [-0.05, 0, 2.05], deg: -8 },
    { p: 'in_r221_2_cup', at: [-1.95, 0, 1.95], deg: 22, o: { skin: 'sunflower' } },
    { p: 'in_r221_2_sugar', at: [-1.25, 0, 0.55], o: { n: 3 } },
    { p: 'in_r221_2_teapot', at: [-1.02, 0, 2.6] },
    { p: 'in_counter', wall: ['left', -1.1], o: { w: 1.7, skin: 'one', has: 'both' } },
    { nook: 'table', at: [2.2, 0, -1.65] },
    { p: 'in_pendant', at: [2.2, 0, -1.65], o: { kind: 'teacup', drop: 1.4, skin: 'one', power: 1.2 } },
    { nook: 'bed', at: [-4.42, 0, 0.35], deg: -90 },
    { nook: 'bed', at: [-4.42, 0, -1.6], deg: -90 },
    { nook: 'fond', at: [-1.0, 0, -1.6], deg: 12 },
    { nook: 'pet', at: [0.75, 0, -0.45], deg: 20 },
    { p: 'in_doormat', at: [0.6, 0, -2.75] },
  ],
};
export default room;
