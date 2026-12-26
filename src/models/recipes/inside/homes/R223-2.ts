import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import {
  ball,
  bend,
  cos,
  drum,
  lathe,
  p,
  pipe,
  sin,
  soft,
  star,
  board,
  v,
  type V3,
} from '../../../../inside/shapes';
import { around, bedding, cloth, disc, flat, matt, satin, shiny } from './_tower';

/** The ring of it comes through the room: a railway on which the planets go round, some of them early. */
export const railway = piece({
  id: 'in_r223_2_rail',
  name: 'Railway for planets',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    r: size('How far round', 2.9, 1, 5, 0.1),
    y: size('How high', 2.35, 1, 4, 0.05),
    tilt: size('How far it tilts', 11, 0, 30, 1),
    skin: skin('sunflower', 'Rail'),
  },
  build(o, m) {
    m.at({ at: [0, o.y, 0], lean: -o.tilt, tip: o.tilt * 0.5 }, () => {
      const N = 48;
      const ring = (r: number, y = 0): V3[] =>
        Array.from({ length: N + 1 }, (_, i) => v(cos((i / N) * 6.28319) * r, y, sin((i / N) * 6.28319) * r));
      m.part(
        o.skin,
        (t) => {
          for (const r of [o.r - 0.1, o.r + 0.1]) pipe(t, ring(r), 0.026, 5);
        },
        shiny,
      );
      m.part(
        'coral',
        (t) =>
          around(N, (c, s) =>
            pipe(
              t,
              [v(c * (o.r - 0.17), -0.03, s * (o.r - 0.17)), v(c * (o.r + 0.17), -0.03, s * (o.r + 0.17))],
              0.022,
              4,
            ),
          ),
        satin,
      );
      m.toy(
        {
          name: 'planets',
          on: true,
          sound: 'toot',
          says: [
            'All aboard for Saturn. Mind the rings.',
            'Mars is running four minutes late.',
            'Next stop: next door’s window. Then here again.',
          ],
        },
        () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.022 }, () => {
            const at = (deg: number, make: () => void) =>
              m.at({ at: [cos(deg * 0.017453) * o.r, 0.05, sin(deg * 0.017453) * o.r], deg: -deg }, make);
            // (Each: on two bogies, facing along −z.)
            const truck = () =>
              m.part(
                'navy',
                (t) => {
                  soft(t, -0.12, 0.12, 0.02, 0.07, -0.13, 0.13, 0.02);
                  for (const z of [-0.09, 0.09])
                    for (const s of [-1, 1]) pipe(t, [v(s * 0.08, 0.01, z), v(s * 0.12, 0.01, z)], 0.045, 8);
                },
                satin,
              );
            // The engine: a small sun, with a funnel.
            at(0, () => {
              truck();
              m.part(
                'marigold',
                (t) => {
                  ball(t, 0, 0.3, 0, 0.24, 1, 14, 9);
                },
                { glow: 0.4, casts: false },
              );
              m.part(
                'tomato',
                (t) => {
                  around(10, (c, s) =>
                    pipe(
                      t,
                      [v(c * 0.23, 0.3 + s * 0.23, 0), v(c * 0.35, 0.3 + s * 0.35, 0)],
                      [0.05, 0.005],
                      5,
                    ),
                  );
                  lathe(t, [p(0.035, 0.52), p(0.035, 0.66), p(0.07, 0.74), p(0, 0.74)], 9, 0, 0.02);
                },
                satin,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.07, 0.36, -0.225, 0.022, 1, 7, 4);
                  pipe(t, bend([0.07, 0.27, -0.23], [0, 0.21, -0.245], [-0.07, 0.27, -0.23], 5), 0.01, 4);
                },
                shiny,
              );
              m.move({ k: 'flicker', at: [0, 0.8, 0.02], by: 0, rate: 0.7, rise: 0.4 }, () =>
                m.part('snow', (t) => ball(t, 0, 0.82, 0.02, 0.07, 1, 7, 4), { gloss: 0, casts: false }),
              );
            });
            const planet = (deg: number, c: string, r: number, more?: () => void) =>
              at(deg, () => {
                truck();
                m.part(c, (t) => ball(t, 0, 0.06 + r, 0, r, 1, 13, 8), satin);
                more?.();
              });
            planet(22, 'mist', 0.1);
            planet(40, 'butter', 0.15);
            planet(62, 'lagoon', 0.17, () =>
              m.part(
                'leaf',
                (t) => {
                  ball(t, -0.08, 0.28, -0.08, 0.09, 0.8, 7, 4);
                  ball(t, 0.09, 0.2, -0.09, 0.07, 1, 7, 4);
                  ball(t, -0.03, 0.17, 0.12, 0.08, 1, 7, 4);
                },
                matt,
              ),
            );
            planet(84, 'tomato', 0.13);
            planet(112, 'apricot', 0.27, () =>
              m.part(
                'terracotta',
                (t) => {
                  for (const [y, q] of [
                    [0.24, 0.255],
                    [0.38, 0.268],
                  ] as const)
                    pipe(
                      t,
                      Array.from({ length: 17 }, (_, i) => v(cos(i * 0.3927) * q, y, sin(i * 0.3927) * q)),
                      0.026,
                      5,
                    );
                },
                satin,
              ),
            );
            planet(150, 'sunflower', 0.21, () =>
              m.at({ at: [0, 0.27, 0], tip: 22 }, () =>
                m.part(
                  'icing',
                  (t) => {
                    const q = (r: number, y: number): V3[] =>
                      Array.from({ length: 25 }, (_, i) => v(cos(i * 0.2618) * r, y, sin(i * 0.2618) * r));
                    cloth(t, [q(0.27, 0), q(0.44, 0)]);
                  },
                  satin,
                ),
              ),
            );
            planet(182, 'ice', 0.17);
            planet(206, 'blue', 0.17);
          }),
      );
    });
  },
});

/** The bed, on four balloons. It is tied down, mostly. */
export const balloons = piece({
  id: 'in_r223_2_bed',
  name: 'Bed on four balloons',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: { quilt: skin('navy', 'Quilt') },
  build(o, m) {
    m.solid(-0.85, 0.85, -1.05, 1.05, 0.95);
    const skins = ['tomato', 'sunflower', 'lagoon', 'icing'];
    m.toy(
      {
        name: 'floating bed',
        on: true,
        sound: 'boing',
        says: [
          'Don’t bring the hedgehog.',
          'One pop and it’s a boat. Two and it’s a slide.',
          'Best to get in slowly. And out slowly.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.1, 0], every: 4 }, () => {
          m.part(
            'birch',
            (t) => {
              soft(t, -0.82, 0.82, 0.5, 0.6, -1.0, 1.0, 0.04);
              soft(t, -0.8, 0.8, 0.58, 1.2, 0.93, 1.0, 0.03);
            },
            { gloss: 0.4 },
          );
          m.at({ at: [0, 0.6, 0.92] }, () =>
            bedding(m, 1.56, 1.86, 0, o.quilt, { kind: 'dots', c2: 'sunflower' }),
          );
          [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ].forEach(([x, z], i) => {
            const [bx, bz] = [x! * 0.78, z! * 0.92];
            m.part(
              skins[i]!,
              (t) => {
                ball(t, bx, 1.98 + 0.14 * (i % 2), bz, 0.33, 1.15, 14, 9);
                lathe(
                  t,
                  [
                    p(0, 1.52 + 0.14 * (i % 2)),
                    p(0.05, 1.53 + 0.14 * (i % 2)),
                    p(0.02, 1.61 + 0.14 * (i % 2)),
                  ],
                  8,
                  bx,
                  bz,
                );
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                ball(t, bx - 0.13, 2.12 + 0.14 * (i % 2), bz - 0.23, 0.05, 1.3, 7, 4);
              },
              { ...shiny, casts: false },
            );
            m.part('linen-', (t) => pipe(t, [v(bx, 0.55, bz), v(bx, 1.55 + 0.14 * (i % 2), bz)], 0.012, 4), {
              casts: false,
            });
          });
        }),
    );
    // The ropes that keep it here, and what they are tied to: books.
    m.part(
      'linen-',
      (t) => {
        for (const s of [-1, 1])
          pipe(t, bend([s * 0.75, 0.56, -0.9], [s * 0.85, 0.2, -0.95], [s * 0.82, 0.06, -0.98], 4), 0.012, 4);
      },
      { casts: false },
    );
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) {
          ball(t, s * 0.82, 0.08, -0.98, 0.1, 0.8, 9, 5);
        }
      },
      satin,
    );
  },
});

/** The moon, in quarters: a lamp you turn on a slice at a time. */
export const moon = piece({
  id: 'in_r223_2_moon',
  name: 'Moon in quarters',
  shelf: 'lights',
  zero: 'wall',
  params: { r: size('How big', 0.55, 0.3, 1.2, 0.05) },
  build(o, m) {
    const r = o.r;
    for (let q = 0; q < 4; q++) {
      const [sx, sy] = [q === 0 || q === 3 ? 1 : -1, q < 2 ? 1 : -1];
      m.toy(
        {
          name: 'moon',
          sound: 'click',
          dusk: true,
          note: q * 4,
          says: [
            [
              'A quarter. Very thrifty.',
              'Half a moon. Mind the step.',
              'Three quarters. Nearly a werewolf.',
              'Full. Awoo, says next door.',
            ][q]!,
            'You can have it by the slice.',
          ],
        },
        () => {
          m.at({ at: [sx * 0.03, sy * 0.03, 0] }, () => {
            m.part(
              'bulb',
              (t) => {
                const at = (a: number, k: number): V3 =>
                  v(
                    cos(a) * r * k * sx,
                    sin(a) * r * k * sy,
                    -0.17 * Math.sqrt(Math.max(0, 1 - k * k * 0.98)),
                  );
                cloth(
                  t,
                  [0.001, 0.4, 0.7, 0.9, 1].map((k) =>
                    Array.from({ length: 6 }, (_, i) => at((i / 5) * 1.5708, k)),
                  ),
                );
              },
              { glow: 0.95, casts: false },
            );
            m.part(
              'butter-',
              (t) => {
                for (const [x, y, k] of [
                  [0.45, 0.35, 0.13],
                  [0.25, 0.7, 0.08],
                  [0.72, 0.2, 0.07],
                ] as const) {
                  const d = x * (q % 2 ? 0.85 : 1);
                  ball(
                    t,
                    d * r * sx,
                    y * r * sy,
                    -0.17 * Math.sqrt(1 - Math.min(0.98, d * d + y * y)) - 0.0,
                    k * r,
                    0.9,
                    8,
                    4,
                  );
                }
              },
              { glow: 0.7, casts: false },
            );
          });
          if (q % 2 === 0) m.lamp([sx * r * 0.6, sy * r * 0.4, -0.6], 'bulb', 1.05, 4.6);
        },
      );
    }
  },
});

/** A rocket. It is the cat's, and it is nearly time. */
export const rocket = piece({
  id: 'in_r223_2_rocket',
  name: 'Rocket for the cat',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('tomato'), cat: skin('ginger', 'Pilot') },
  build(o, m) {
    m.solidRound(0, 0, 0.42, 1.5);
    m.part(
      'steel',
      (t) => {
        drum(t, 0, 0, 0, 0.05, 0.5, 18, 0.02);
      },
      satin,
    );
    m.part('sunflower', (t) => around(8, (c, s) => disc(t, c * 0.42, 0.054, s * 0.42, 0.04, 7)), flat);
    m.toy(
      {
        name: 'rocket',
        kind: 'once',
        secs: 4,
        sound: 'whirr',
        says: [
          'Five, four, three, two, meow.',
          'He’s going for the milk. The Milky one.',
          'Back by tea. He said that last time.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 1.0, 0], every: 4 }, () => {
          m.part(
            'snow',
            (t) => lathe(t, [p(0, 0.2), p(0.18, 0.2), p(0.27, 0.45), p(0.29, 0.75), p(0.24, 1.08)], 16),
            shiny,
          );
          m.part(
            o.skin,
            (t) => {
              lathe(t, [p(0.24, 1.08), p(0.16, 1.32), p(0.04, 1.52), p(0, 1.56)], 16);
              for (const a of [-0.5, 1.6, 3.65]) {
                const [c, s] = [cos(a), sin(a)];
                cloth(t, [
                  [v(c * 0.22, 0.55, s * 0.22), v(c * 0.18, 0.25, s * 0.18)],
                  [v(c * 0.42, 0.32, s * 0.42), v(c * 0.45, 0.07, s * 0.45)],
                ]);
              }
              lathe(t, [p(0.185, 0.2), p(0.2, 0.24), p(0.215, 0.24)], 16);
            },
            shiny,
          );
          m.part('gunmetal', (t) => lathe(t, [p(0, 0.2), p(0.1, 0.2), p(0.15, 0.1), p(0, 0.12)], 12), satin);
          // The window, and who is in it.
          m.part(
            'brass',
            (t) =>
              pipe(
                t,
                Array.from({ length: 17 }, (_, i) =>
                  v(cos(i * 0.3927) * 0.155, 0.78 + sin(i * 0.3927) * 0.155, -0.27),
                ),
                0.026,
                6,
              ),
            shiny,
          );
          m.part('navy', (t) => pipe(t, [v(0, 0.78, -0.26), v(0, 0.78, -0.285)], 0.15, 16), matt);
          m.at({ at: [0, 0.4, -0.235], scale: 1.05 }, () => {
            m.part(
              o.cat,
              (t) => {
                ball(t, 0, 0.36, -0.045, 0.085, 0.9, 10, 6);
                for (const s of [-1, 1])
                  lathe(
                    t,
                    [p(0.03, 0), p(0, 0.07)].map(([a, b]) => p(a, b + 0.42)),
                    5,
                    s * 0.048,
                    -0.045,
                  );
              },
              matt,
            );
            m.part('snow', (t) => ball(t, 0, 0.335, -0.115, 0.035, 0.75, 7, 4), matt);
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.032, 0.375, -0.118, 0.013, 1.2, 6, 4);
                ball(t, 0, 0.345, -0.148, 0.01, 0.8, 5, 3);
              },
              shiny,
            );
          });
        });
        for (let i = 0; i < 3; i++)
          m.move({ k: 'flicker', at: [0, 0.1, 0], by: 0, rate: 1 }, () =>
            m.move(
              { k: 'ride', way: [0.35 * cos(i * 2.1), 0.05, 0.35 * sin(i * 2.1)], every: 0.8, phase: i / 3 },
              () =>
                m.part(
                  'snow',
                  (t) => ball(t, 0.1 * cos(i * 2.1), 0.14, 0.1 * sin(i * 2.1), 0.14, 0.8, 8, 5),
                  { gloss: 0, casts: false },
                ),
            ),
          );
      },
    );
  },
});

/** Stars, stuck to the wall in constellations of their own: the Spoon, the Smaller Spoon, the Dog's Dinner. */
export const stars = piece({
  id: 'in_r223_2_stars',
  name: 'Stars on the wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 1.4, 0.5, 5, 0.1),
    h: size('Height', 1.8, 0.5, 4, 0.1),
    n: count('Stars', 8, 2, 20),
    seed: count('Which', 1, 0, 9),
  },
  build(o, m) {
    const at = Array.from({ length: o.n }, (_, i): [number, number, number] => [
      (((i * 0.618 + o.seed * 0.23) % 1) - 0.5) * o.w,
      (((i * 0.37 + o.seed * 0.41) % 1) - 0.5) * o.h,
      0.04 + 0.025 * ((i * 5 + o.seed) % 3),
    ]);
    m.toy(
      {
        name: 'stars',
        sound: 'chime',
        dusk: true,
        says: ['That one’s the Spoon. That’s the Smaller Spoon.', 'The Dog’s Dinner, rising.'],
      },
      () => {
        m.part(
          'sunflower',
          (t) =>
            at.forEach(([x, y, r], i) => {
              if (i % 3) return;
              board(
                t,
                star(5, r * 1.6, r * 0.75).map(([a, b]) => p(a + x, b + y)),
                -0.025,
                0.02,
              );
            }),
          { glow: 0.9, casts: false },
        );
        m.part(
          'bulb',
          (t) =>
            at.forEach(([x, y, r], i) => {
              if (i % 3) ball(t, x, y, -0.015, r * 0.6, 1, 7, 4);
            }),
          { glow: 0.9, casts: false },
        );
      },
    );
    m.part(
      'lavender',
      (t) => {
        for (let i = 0; i + 1 < Math.min(o.n, 6); i++)
          pipe(t, [v(at[i]![0], at[i]![1], -0.005), v(at[i + 1]![0], at[i + 1]![1], -0.005)], 0.006, 3);
      },
      flat,
    );
  },
});

/** Seats that are planets: one is a dwarf planet, and doesn't like it brought up. */
export const pouf = piece({
  id: 'in_r223_2_pouf',
  name: 'Planet pouffe',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.42, 0.2, 0.7, 0.02), skin: skin('coral'), ring: skin('sunflower', 'Ring') },
  build(o, m) {
    const r = o.r;
    m.solidRound(0, 0, r, r * 1.3);
    planetSeat(m, r, o.skin, o.ring);
    m.place([0, r * 1.42, 0], 'rest', 'sit');
  },
});
function planetSeat(m: RoomMaker, r: number, c: string, ring: string): void {
  m.part(
    c,
    (t) =>
      lathe(
        t,
        [
          p(0, 0),
          p(r * 0.6, 0.02),
          p(r * 0.95, r * 0.45),
          p(r, r * 0.8),
          p(r * 0.85, r * 1.25),
          p(r * 0.5, r * 1.43),
          p(0, r * 1.45),
        ],
        18,
      ),
    matt,
  );
  m.part(
    `${c}+`,
    (t) => {
      for (const [a, y, k] of [
        [0.3, 0.6, 0.2],
        [2.2, 0.9, 0.14],
        [3.9, 0.5, 0.17],
        [5.1, 1.0, 0.12],
      ] as const)
        ball(t, cos(a) * r * 0.9, y * r, sin(a) * r * 0.9, r * k, 0.9, 8, 4);
    },
    matt,
  );
  m.at({ at: [0, r * 0.72, 0], tip: 10 }, () =>
    m.part(
      ring,
      (t) => {
        const q = (k: number, y: number): V3[] =>
          Array.from({ length: 25 }, (_, i) => v(cos(i * 0.2618) * k, y, sin(i * 0.2618) * k));
        cloth(t, [q(r * 1.08, 0.02), q(r * 1.42, 0.02)]);
        cloth(t, [q(r * 1.08, -0.01), q(r * 1.42, -0.01)]);
        cloth(t, [q(r * 1.42, 0.02), q(r * 1.42, -0.01)]);
      },
      satin,
    ),
  );
}

/** Planet on a tower: its ring comes in by one window and out by the other, four times a day, stopping here. */
const room: RoomRecipe = {
  v: 1,
  id: 'R223-2',
  name: 'Planet on a tower',
  w: 8.2,
  d: 7.8,
  h: 3.4,
  shape: 'round',
  floor: 'carpet',
  paper: 'plain',
  paint: {
    wall: 'violet',
    floor: 'lavender',
    floor2: 'lavender',
    trim: 'sunflower',
    wood: 'birch',
    one: 'tomato',
    two: 'lagoon',
    three: 'sunflower',
  },
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.1, h: 2.3, top: 'round', c: 'sunflower' },
    {
      kind: 'window',
      wall: 6,
      along: 0,
      w: 1.2,
      h: 1.2,
      up: 1.0,
      top: 'round',
      bars: 'none',
      c: 'sunflower',
    },
    {
      kind: 'window',
      wall: 9,
      along: 0,
      w: 1.2,
      h: 1.2,
      up: 1.0,
      top: 'round',
      bars: 'none',
      c: 'sunflower',
    },
  ],
  pieces: [
    { p: 'in_r223_2_rail', at: [0.1, 0, 0.55], o: { r: 2.85, y: 2.75, tilt: 8 } },
    { p: 'in_r223_2_bed', at: [-0.85, 0, 1.95], deg: 4 },
    { p: 'in_r223_2_moon', wall: [8, 0, 2.05], o: { r: 0.55 } },
    { p: 'in_r223_2_stars', wall: [7, 0, 2.2], o: { w: 1.3, h: 1.5, n: 9, seed: 2 } },
    { p: 'in_r223_2_stars', wall: [10, 0, 2.3], o: { w: 1.3, h: 1.4, n: 8, seed: 5 } },
    { p: 'in_r223_2_stars', wall: [5, 0, 2.0], o: { w: 1.3, h: 1.8, n: 8, seed: 7 } },
    { p: 'in_r223_2_rocket', at: [-2.75, 0, 0.75], deg: -30 },
    { p: 'in_r223_2_pouf', at: [1.15, 0, 1.35], o: { r: 0.42, skin: 'coral' } },
    { p: 'in_r223_2_pouf', at: [1.95, 0, 0.65], o: { r: 0.32, skin: 'lagoon', ring: 'snow' } },
    { p: 'in_counter', wall: [10, 0.05], o: { w: 1.6, skin: 'two', has: 'both' } },
    { p: 'in_fridge', at: [1.5, 0, 3.12], deg: -22, o: { who: 'penguin', skin: 'three' } },
    {
      p: 'in_rug',
      at: [0.05, 0, -0.95],
      o: { w: 2.3, d: 2.3, kind: 'star', round: true, a: 'navy', b: 'sunflower' },
    },
    { nook: 'table', at: [1.75, 0, -1.25] },
    { p: 'in_pendant', at: [1.75, 0, -1.25], o: { kind: 'star', drop: 1.7, skin: 'three', power: 1.2 } },
    { nook: 'bed', at: [-2.8, 0, -1.4], deg: -66 },
    { nook: 'fond', at: [-0.35, 0, -1.0], deg: 12 },
    { p: 'in_doormat', at: [0, 0, -3.4] },
  ],
};
export default room;
