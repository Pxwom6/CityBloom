import { piece, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import {
  appears,
  around,
  bod,
  bx,
  carOf,
  disc,
  flat,
  hardHat,
  HAIRS,
  mat,
  matt,
  patch,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  SKINTONES,
  slab,
  TAU,
} from './_works-two';

/** The car works: the belt is a road, and it goes round; there is a crossing on it, and whose crossing it is. */

const R = 2.35;

/** The belt: a ring of road round a bit of lawn, and today's cars going round and round to be run in. */
export const track = piece({
  id: 'in_i123_track',
  name: 'Belt that is a road',
  shelf: 'work',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_, m) {
    const ring = (
      t: Parameters<Parameters<RoomMaker['part']>[1]>[0],
      r0: number,
      r1: number,
      y: number,
      a0 = 0,
      a1 = TAU,
      n = 44,
    ) => {
      for (let i = 0; i < n; i++) {
        const [a, b] = [a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n];
        facing(
          t,
          [
            v(cos(a) * r0, y, sin(a) * r0),
            v(cos(b) * r0, y, sin(b) * r0),
            v(cos(b) * r1, y, sin(b) * r1),
            v(cos(a) * r1, y, sin(a) * r1),
          ],
          [0, 1, 0],
        );
      }
    };
    m.part('slate', (t) => ring(t, R - 0.62, R + 0.62, 0.02), { gloss: 0.1, casts: false });
    for (const k of [0, 1])
      m.part(
        k ? 'snow' : 'tomato',
        (t) => {
          for (let i = k; i < 40; i += 2)
            for (const r of [R - 0.66, R + 0.66])
              ring(t, r - 0.06, r + 0.06, 0.035, (i / 40) * TAU, ((i + 1) / 40) * TAU, 1);
        },
        { gloss: 0.4, casts: false },
      );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 18; i++)
          if (i !== 13 && i !== 14)
            ring(t, R - 0.03, R + 0.03, 0.03, (i / 18) * TAU, ((i + 0.5) / 18) * TAU, 2);
        // The crossing, towards the street.
        for (let i = 0; i < 6; i++) mat(t, -0.5 + i * 0.2, -0.4 + i * 0.2, -R - 0.55, -R + 0.55, 0.032);
      },
      flat,
    );
    m.part('meadow', (t) => disc(t, 0, 0.03, 0, R - 0.7, 30), matt);
    m.toy(
      {
        name: 'cars being run in',
        on: true,
        sound: 'toot',
        says: [
          'A thousand laps each. That one’s feeling a bit sick.',
          'Give way to ducks.',
          'Red won. Red always wins. We only make the others for company.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.055 }, () => {
          ['tomato', 'sunflower', 'lagoon', 'plum', 'meadow'].forEach((c, i) =>
            m.at({ deg: i * 72 + (i % 2) * 9 }, () =>
              m.at({ at: [0, 0.03, R + ((i % 3) - 1) * 0.16], deg: 0 }, () => {
                carOf(m, c, 0.98, { n: 9, roof: i === 1 ? 'snow' : undefined });
                if (i === 3)
                  for (const q of [0, 1, 2])
                    m.part(
                      ['coral', 'sky', 'honey'][q]!,
                      (t) => bx(t, -0.1, 0.44 + q * 0.13, 0, 0.42 - q * 0.08, 0.12, 0.3 - q * 0.04, 0.02),
                      satin,
                    );
              }),
            ),
          );
        });
      },
    );
    // On the lawn: a small pond, and those it is for.
    m.part(
      'pool',
      (t) =>
        patch(
          t,
          Array.from({ length: 18 }, (_, i) => {
            const a = (i / 18) * TAU;
            const r = 0.72 + 0.13 * sin(a * 3);
            return [0.35 + cos(a) * r, 0.25 + sin(a) * r * 0.7] as P2;
          }),
          0.045,
        ),
      { gloss: 1, casts: false },
    );
    m.toy(
      {
        name: 'ducks',
        kind: 'once',
        secs: 2.5,
        sound: 'quack',
        says: ['Quack. (That’s “beep” in duck.)', 'They’ve been round. They didn’t think much of it.'],
      },
      () => {
        for (let i = 0; i < 3; i++)
          m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.5, phase: i * 0.3 }, () =>
            m.at({ at: [0.05 + i * 0.36, 0.05, 0.2 + (i % 2) * 0.16], deg: 60, scale: i ? 0.6 : 1 }, () => {
              m.part(
                'sunflower',
                (t) => {
                  ball(t, 0, 0.12, 0, 0.15, 0.75, 10, 5);
                  ball(t, 0, 0.31, -0.1, 0.09, 1, 9, 5);
                },
                shiny,
              );
              m.part('marigold', (t) => ball(t, 0, 0.29, -0.2, 0.045, 0.5, 6, 3));
              m.part(
                'ink',
                (t) => {
                  for (const s of SIDES) ball(t, s * 0.045, 0.34, -0.165, 0.014, 1, 5, 3);
                },
                shiny,
              );
            }),
          );
      },
    );
    // Flag.
    m.part('snow', (t) => rod(t, v(-0.95, 0, 0.5), v(-0.95, 1.7, 0.5), 0.03, 6), satin);
    m.move({ k: 'swing', axis: [0, 1, 0], at: [-0.95, 1.4, 0.5], by: 0.2, every: 2.2 }, () => {
      for (const k of [0, 1])
        m.part(
          k ? 'snow' : 'coal',
          (t) => {
            for (let i = 0; i < 5; i++)
              for (let j = 0; j < 4; j++)
                if ((i + j) % 2 === k) slab(t, -0.85 + i * 0.15, 1.16 + j * 0.13, 0.5, 0.15, 0.13, 0.015);
          },
          { crease: 0 },
        );
    });
    m.place([-0.55, 0, -0.55], 'watch', 'stand', 30);
  },
});

/** It is his crossing. */
export const zebra = piece({
  id: 'in_i123_zebra',
  name: 'Zebra',
  shelf: 'pets',
  zero: 'middle',
  params: {},
  build(_, m) {
    m.toy(
      {
        name: 'zebra',
        kind: 'once',
        secs: 2.6,
        sound: 'honk',
        says: [
          'Stop. Look. Me.',
          'It’s named after him. He’s very good about it.',
          'He lies down for the wide ones.',
        ],
      },
      () => {
        const legs = (t: Parameters<Parameters<RoomMaker['part']>[1]>[0]) => {
          for (const s of SIDES)
            for (const x of [-0.3, 0.3])
              pipe(t, [v(x, 0.6, s * 0.12), v(x, 0.06, s * 0.13)], [0.09, 0.065], 7);
        };
        m.part(
          'snow',
          (t) => {
            pipe(
              t,
              [v(-0.42, 0.78, 0), v(-0.2, 0.8, 0), v(0.15, 0.8, 0), v(0.4, 0.82, 0)],
              [0.16, 0.25, 0.25, 0.19],
              11,
            );
            pipe(t, [v(0.36, 0.86, 0), v(0.56, 1.28, 0)], [0.17, 0.12], 9);
            legs(t);
          },
          satin,
        );
        m.part(
          'coal',
          (t) => {
            for (const [x, r] of [
              [-0.34, 0.215],
              [-0.18, 0.258],
              [-0.02, 0.262],
              [0.14, 0.258],
              [0.29, 0.23],
            ] as const)
              pipe(t, [v(x - 0.03, 0.795, 0), v(x + 0.03, 0.8, 0)], r, 11);
            for (const k of [0.2, 0.5, 0.8])
              pipe(
                t,
                [
                  v(0.36 + 0.2 * k - 0.012, 0.86 + 0.42 * k - 0.03, 0),
                  v(0.36 + 0.2 * k + 0.012, 0.86 + 0.42 * k + 0.03, 0),
                ],
                0.178 - k * 0.048,
                9,
              );
            for (const s of SIDES)
              for (const x of [-0.3, 0.3]) {
                for (const y of [0.24, 0.4])
                  pipe(t, [v(x, y, s * 0.127), v(x, y + 0.055, s * 0.126)], 0.084, 7);
                pipe(t, [v(x, 0.08, s * 0.13), v(x, 0, s * 0.13)], 0.078, 7);
              }
          },
          satin,
        );
        // The head and the sign are held out over the road.
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.55, 1.28, 0], by: 0.12, every: 0.9 }, () => {
          m.part(
            'snow',
            (t) =>
              pipe(
                t,
                [v(0.52, 1.42, 0), v(0.62, 1.38, 0), v(0.86, 1.22, 0), v(0.93, 1.17, 0)],
                [0.1, 0.155, 0.11, 0.085],
                9,
              ),
            satin,
          );
          m.part(
            'coal',
            (t) => {
              pipe(t, [v(0.86, 1.215, 0), v(0.98, 1.135, 0)], [0.113, 0.085], 9);
              for (const s of SIDES) {
                ball(t, 0.68, 1.43, s * 0.125, 0.03, 1.2, 7, 4);
                pipe(t, [v(0.5, 1.5, s * 0.08), v(0.46, 1.68, s * 0.11)], [0.045, 0.015], 5);
              }
              for (let i = 0; i < 6; i++)
                soft(
                  t,
                  0.52 - i * 0.055,
                  0.6 - i * 0.055,
                  1.44 - i * 0.1,
                  1.62 - i * 0.1,
                  -0.022,
                  0.022,
                  0.015,
                );
            },
            shiny,
          );
          m.part(
            'neonyellow',
            (t) => {
              drum(t, 0.55, 0, 1.55, 1.63, 0.18, 12, 0.02);
              ball(t, 0.55, 1.63, 0, 0.13, 0.8, 10, 5);
            },
            { gloss: 0.8 },
          );
        });
        m.at({ at: [0.62, 0, -0.42] }, () => {
          m.part('snow', (t) => rod(t, v(0, 0.02, 0), v(0, 1.75, 0), 0.03, 6), satin);
          m.part(
            'coal',
            (t) => {
              for (const y of [0.3, 0.7, 1.1, 1.5]) rod(t, v(0, y, 0), v(0, y + 0.18, 0), 0.034, 6);
            },
            satin,
          );
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.8 }, () => {
            m.part('neonyellow', (t) => board(t, round(18, 0.34, 0, 2.05), -0.035, 0.07, 0.012), {
              gloss: 0.8,
              glow: 0.25,
            });
            m.part(
              'coal',
              (t) => {
                for (const z of [-0.045, 0.038]) {
                  board(t, round(18, 0.27, 0, 2.05), z, 0.007);
                }
              },
              { casts: false },
            );
            m.part(
              'neonyellow',
              (t) => {
                for (const z of [-0.055, 0.046]) board(t, round(18, 0.22, 0, 2.05), z, 0.009);
              },
              { casts: false },
            );
            m.part(
              'coal',
              (t) => {
                for (const z of [-0.062, 0.055]) slab(t, 0, 2.0, z, 0.3, 0.09, 0.006);
              },
              { casts: false },
            );
          });
        });
        m.move({ k: 'swing', axis: [1, 0, 0], at: [-0.52, 0.86, 0], by: 0.4, every: 0.8 }, () =>
          m.part('coal', (t) =>
            pipe(t, [v(-0.54, 0.88, 0), v(-0.68, 0.66, 0), v(-0.66, 0.42, 0)], [0.025, 0.03, 0.06], 6),
          ),
        );
      },
    );
  },
});

/** One the right size, up on the lift: it is the only shade there is, so they have their tea under it. */
export const lift = piece({
  id: 'in_i123_lift',
  name: 'Car on the lift',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('lagoon') },
  build(o, m) {
    m.part(
      'sunflower',
      (t) => {
        for (const s of SIDES) {
          bx(t, s * 1.25, 0, 0.62, 0.3, 2.7, 0.26, 0.04);
          bx(t, s * 1.25, 0, 0.5, 0.55, 0.12, 0.7, 0.03);
        }
      },
      satin,
    );
    m.part(
      'ink',
      (t) => {
        for (const s of SIDES)
          for (let i = 0; i < 5; i++)
            facing(
              t,
              [
                v(s * 1.25 - 0.13, 0.3 + i * 0.3, 0.485),
                v(s * 1.25 + 0.13, 0.42 + i * 0.3, 0.485),
                v(s * 1.25 + 0.13, 0.54 + i * 0.3, 0.485),
                v(s * 1.25 - 0.13, 0.42 + i * 0.3, 0.485),
              ],
              [0, 0, -1],
            );
      },
      flat,
    );
    for (const s of SIDES) m.solid(s * 1.25 - 0.28, s * 1.25 + 0.28, 0.2, 0.85, 2.7);
    m.toy(
      {
        name: 'car on the lift',
        kind: 'once',
        secs: 7,
        sound: 'hum',
        says: [
          'Down a bit. DOWN a — mind the cake!',
          'Going up. Third floor: hats, exhausts.',
          'Nothing wrong with it. We just like the shade.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, -0.42, 0], every: 7 }, () => {
          m.at({ at: [0, 1.72, 0] }, () => carOf(m, o.skin, 2.9, { roof: 'snow', n: 16 }));
          m.part(
            'steel',
            (t) => {
              for (const s of SIDES) {
                bx(t, s * 1.25, 1.55, 0.44, 0.36, 0.3, 0.16, 0.03);
                rod(t, v(s * 1.25, 1.72, 0.4), v(s * 0.6, 1.8, 0), 0.06, 6);
              }
            },
            satin,
          );
        }),
    );
    // The picnic.
    for (const k of [0, 1])
      m.part(
        k ? 'snow' : 'tomato',
        (t) => {
          for (let i = 0; i < 6; i++)
            for (let j = 0; j < 4; j++)
              if ((i + j) % 2 === k)
                mat(t, -0.9 + i * 0.3, -0.6 + i * 0.3, -0.75 + j * 0.3, -0.45 + j * 0.3, 0.012);
        },
        flat,
      );
    m.at({ at: [0, 0.012, -0.2] }, () => {
      m.part(
        'waffle',
        (t) => {
          drum(t, 0, 0, 0.0, 0.16, 0.2, 14, 0.02);
        },
        satin,
      );
      m.part(
        'icing',
        (t) => {
          drum(t, 0, 0, 0.15, 0.2, 0.21, 14, 0.02);
          around(7, (c, s) => ball(t, c * 0.2, 0.12, s * 0.2, 0.04, 1.5, 6, 3));
        },
        shiny,
      );
      m.part('tomato', (t) => ball(t, 0, 0.24, 0, 0.05, 1, 7, 4), shiny);
    });
    [-1, 1].forEach((s, i) =>
      m.at({ at: [s * 0.62, 0.02, -0.12], deg: s * 58 }, () =>
        m.at({ at: [0, -0.0, 0] }, () =>
          bod(m, {
            shirt: i ? 'coral' : 'snow',
            skin: SKINTONES[i ? 3 : 5],
            hair: HAIRS[i ? 1 : 3],
            cut: i ? 'long' : 'short',
            wear: 'overalls',
            sit: true,
            legs: false,
            left: [70, 0],
            right: [58, 6],
            holds: {
              left: () => m.part('snow', (t) => drum(t, -0.04, -0.06, -0.02, 0.1, 0.06, 9, 0.01), shiny),
            },
            body: () =>
              m.part('#3f6fb0', (t) => {
                for (const q of SIDES)
                  pipe(
                    t,
                    [v(q * 0.1, 0.48, -0.02), v(q * 0.26, 0.5, -0.36), v(-q * 0.08, 0.46, -0.44)],
                    0.08,
                    6,
                  );
              }),
          }),
        ),
      ),
    );
    m.solid(-0.95, 0.95, -0.45, 0.2, 1.2);
    m.lamp([0, 1.6, -0.4], 'bulb', 1.3, 3.4);
  },
});

/** Seven horns, one of each colour, for choosing. It is never quiet on a Saturday. */
export const horns = piece({
  id: 'in_i123_horns',
  name: 'Horns',
  shelf: 'walls',
  zero: 'wall',
  params: { skin: skin('snow', 'Board') },
  build(o, m) {
    m.part(o.skin, (t) => soft(t, -2.75, 2.75, -0.62, 0.62, -0.07, 0, 0.03), satin);
    m.part(
      'coal',
      (t) => {
        for (let i = 0; i < 26; i++)
          if (i % 2) for (const y of [-0.58, 0.5]) slab(t, -2.6 + i * 0.208, y, -0.072, 0.208, 0.08, 0.012);
      },
      { casts: false },
    );
    const cs = ['tomato', 'marigold', 'sunflower', 'meadow', 'lagoon', 'blue', 'plum'];
    const says = [
      ['Beep!'],
      ['Meep.'],
      ['Parp!', 'That one’s for vicars.'],
      ['Moo.', 'Country model.'],
      ['…toot?', 'It’s shy.'],
      ['AROOGA!'],
      ['Honk! …Honk?', 'It’s a goose. It’s just a goose.'],
    ];
    cs.forEach((c, i) => {
      const x = 2.25 - i * 0.75;
      m.toy(
        {
          name: `${['red', 'orange', 'yellow', 'green', 'pale blue', 'blue', 'purple'][i]} horn`,
          kind: 'once',
          secs: 0.8,
          sound: (['toot', 'toot', 'horn', 'moo', 'toot', 'horn', 'honk'] as const)[i],
          note: [0, 2, 4, 0, 7, 0, 0][i],
          says: says[i],
        },
        () =>
          m.move({ k: 'swing', axis: [1, 0, 0], at: [x, 0.2, -0.1], by: 0.12, every: 0.2 }, () => {
            m.part(
              c,
              (t) => {
                pipe(t, bend([x, 0.24, -0.1], [x, 0.36, -0.2], [x, 0.14, -0.26], 4), 0.045, 6);
                pipe(t, [v(x, 0.16, -0.24), v(x, 0.04, -0.34), v(x, -0.05, -0.5)], [0.05, 0.09, 0.22], 12);
              },
              shiny,
            );
            m.part('gold', (t) => pipe(t, [v(x, -0.045, -0.49), v(x, -0.06, -0.52)], 0.235, 12), shiny);
            m.part('ink', (t) => pipe(t, [v(x, -0.055, -0.51), v(x, -0.064, -0.526)], 0.18, 12), matt);
            m.part('rubber', (t) => ball(t, x, 0.36, -0.12, 0.11, 1, 9, 5), { gloss: 0.4 });
          }),
      );
    });
    m.lamp([0, 0.3, -1.2], 'bulb', 1.1, 3.6);
  },
});

/** The test driver is three, and has notes. */
export const tester = piece({
  id: 'in_i123_tester',
  name: 'Test driver',
  shelf: 'pets',
  zero: 'middle',
  params: { skin: skin('tomato') },
  build(o, m) {
    m.toy(
      {
        name: 'test driver',
        kind: 'once',
        secs: 3,
        sound: 'whee',
        says: [
          'Goes: yes. Stops: no. Cup holder: SAND.',
          'My notes: 1. brrrrrm. 2. BRRRRM.',
          'He drives them all. We only do the paperwork.',
          'He says it needs to be a digger.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0.7, 0, 0], every: 1.5 }, () => {
          carOf(m, o.skin, 1.25, { open: true, n: 11 });
          m.part(
            'snow',
            (t) => {
              for (const s of SIDES) m.at({}, () => slab(t, -0.02, 0.315, s * 0.1, 0.9, 0.006, 0.07));
            },
            { casts: false },
          );
          m.part(
            'coal',
            (t) =>
              m.at({}, () => {
                soft(t, -0.32, 0.12, 0.29, 0.34, -0.2, 0.2, 0.02);
                const q = Array.from({ length: 11 }, (_, i) =>
                  v(
                    0.2 + sin((i / 10) * TAU) * 0.05,
                    0.46 + sin((i / 10) * TAU) * 0.1,
                    cos((i / 10) * TAU) * 0.13,
                  ),
                );
                pipe(t, q, 0.018, 5);
              }),
            satin,
          );
          m.part('snow', (t) => board(t, round(12, 0.13, 0.0, 0.19), -0.3, 0.012), { casts: false });
          m.at({ at: [-0.14, 0.05, 0], deg: -90, scale: 0.62 }, () =>
            bod(m, {
              shirt: 'snow',
              skin: SKINTONES[2],
              hair: HAIRS[5],
              legs: false,
              left: [80, -4],
              right: [80, -4],
              head: () => {
                m.part(
                  'tomato',
                  (t) => {
                    ball(t, 0, 0.06, 0.03, 0.3, 0.92, 14, 7);
                  },
                  shiny,
                );
                m.part('snow', (t) => soft(t, -0.05, 0.05, 0.25, 0.345, -0.16, 0.22, 0.03), shiny);
                m.part(SKINTONES[2], (t) => ball(t, 0, -0.04, -0.09, 0.225, 0.8, 12, 6), { gloss: 0.3 });
                m.part(
                  'ink',
                  (t) => {
                    for (const s of SIDES) ball(t, s * 0.085, -0.0, -0.31, 0.032, 1.3, 6, 4);
                    pipe(t, bend([-0.08, -0.1, -0.3], [0, -0.17, -0.31], [0.08, -0.1, -0.3], 4), 0.014, 4);
                  },
                  shiny,
                );
                // Goggles, up.
                m.part(
                  'ice',
                  (t) => {
                    for (const s of SIDES) ball(t, s * 0.09, 0.14, -0.23, 0.085, 0.85, 9, 5);
                  },
                  shiny,
                );
              },
            }),
          );
        }),
    );
    // The clipboard, with a drawing of what he thinks.
    m.at({ at: [-0.95, 0, -0.35], deg: 24 }, () => {
      m.part('larch', (t) => {
        rod(t, v(0, 0, 0.1), v(0, 0.62, 0), 0.02, 5);
        soft(t, -0.2, 0.2, 0.34, 0.84, -0.03, 0, 0.012);
      });
      m.part('snow', (t) => slab(t, 0, 0.37, -0.034, 0.34, 0.42, 0.006));
      m.part(
        'tomato',
        (t) => {
          pipe(
            t,
            [
              v(-0.12, 0.55, -0.042),
              v(-0.08, 0.66, -0.042),
              v(0.06, 0.67, -0.042),
              v(0.12, 0.56, -0.042),
              v(-0.13, 0.54, -0.042),
            ],
            0.013,
            4,
          );
          for (const s of SIDES) plate(t, s * 0.07, 0.5, -0.038, 0.04, 0.008, 8);
        },
        { casts: false },
      );
      m.part('neonyellow', (t) => plate(t, 0.11, 0.73, -0.038, 0.035, 0.008, 8), { casts: false });
      m.part('chrome', (t) => bx(t, 0, 0.8, -0.03, 0.14, 0.05, 0.04, 0.01), shiny);
    });
  },
});

/** It is red until it isn't. */
export const lights = piece({
  id: 'in_i123_lights',
  name: 'Traffic light',
  shelf: 'lights',
  zero: 'middle',
  params: {},
  build(_, m) {
    m.part(
      'coal',
      (t) => {
        drum(t, 0, 0, 0, 0.1, 0.26, 14, 0.02);
        rod(t, v(0, 0, 0), v(0, 1.35, 0), 0.05, 7);
        soft(t, -0.2, 0.2, 1.3, 2.3, -0.12, 0.16, 0.05);
      },
      satin,
    );
    m.part(
      'soot',
      (t) => {
        for (const y of [1.5, 1.8, 2.1]) plate(t, 0, y, -0.12, 0.125, 0.02, 14);
      },
      matt,
    );
    m.part('poppy', (t) => plate(t, 0, 2.1, -0.13, 0.11, 0.03, 14), { glow: 0.95, casts: false });
    m.toy(
      {
        name: 'traffic light',
        dusk: true,
        sound: 'click',
        says: [
          'Green! Nobody’s moved. They’re all looking for their biscuits.',
          'Red means stop. Amber means finish your tea.',
        ],
      },
      () => {
        m.part('soot', (t) => plate(t, 0, 2.1, -0.12, 0.12, 0.001, 14));
        m.move({ k: 'open', way: [0, 0, -0.05] }, () =>
          m.part('soot', (t) => plate(t, 0, 2.1, -0.115, 0.118, 0.01, 14), matt),
        );
        appears(m, [0, 1.5, -0.13], () =>
          m.part('neongreen', (t) => plate(t, 0, 1.5, -0.13, 0.11, 0.03, 14), { glow: 1, casts: false }),
        );
        m.lamp([0, 1.5, -0.5], 'neongreen', 1.2, 3);
      },
    );
  },
});

/** Nose down, the last polish. */
export const polish = piece({
  id: 'in_i123_polish',
  name: 'Last polish',
  shelf: 'work',
  zero: 'middle',
  params: { skin: skin('marigold') },
  build(o, m) {
    m.toy(
      {
        name: 'car that likes being polished',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: ['Left a bit. Ooh. There.', 'It purrs. We don’t know why. It’s electric.'],
      },
      () => {
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, 0], by: 0.035, every: 0.35 }, () => {
          carOf(m, o.skin, 2.35, { n: 14, roof: 'snow' });
          // It has shut its eyes.
          m.part('ink', (t) => {
            for (const s of SIDES)
              pipe(
                t,
                bend(
                  [1.02, 0.675, s * 0.28 - 0.12],
                  [1.02, 0.6, s * 0.28],
                  [1.02, 0.675, s * 0.28 + 0.12],
                  4,
                ),
                0.02,
                4,
              );
          });
        });
        m.at({ at: [0.62, 0, -1.0], deg: 172 }, () =>
          bod(m, {
            shirt: 'navy',
            skin: SKINTONES[4],
            hair: HAIRS[0],
            cut: 'short',
            wear: 'overalls',
            left: [60, 10],
            right: [92, 0],
            waves: { arm: 'right', by: 0.35, every: 0.7 },
            holds: { right: () => m.part('sunflower', (t) => ball(t, 0, 0, -0.03, 0.12, 0.7, 8, 5), matt) },
            head: () => hardHat(m, 'snow'),
          }),
        );
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I123',
  name: 'Car works',
  w: 13.2,
  d: 8.2,
  h: 3.7,
  floor: 'concrete',
  paper: 'half',
  paint: {
    wall: 'vanilla',
    wall2: 'tomato',
    trim: 'white',
    floor: 'straw',
    floor2: 'sand',
    one: 'tomato',
    two: 'lagoon',
    three: 'sunflower',
    wood: 'larch',
  },
  says: [
    'I’ve driven eleven thousand miles today and I’m still in here.',
    'We put the wheels on last. It’s safer.',
    'It’s got everything. It’s got a hat rack for the engine.',
    'Mind the road.',
    'He wants them all red. He’s three. He’s also usually right.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -4.2, w: 1.7, h: 2.3, c: 'tomato' },
    { kind: 'window', wall: 'back', along: 4.7, w: 2.2, h: 1.4, up: 1.7, bars: 'grid' },
    { kind: 'window', wall: 'back', along: -4.9, w: 2.0, h: 1.4, up: 1.7, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -0.6, w: 2.4, h: 1.4, up: 1.7, bars: 'grid' },
    { kind: 'window', wall: 'front', along: 3.6, w: 1.9, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'front', along: 0, w: 1.9, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i123_track', at: [0.1, 0, -0.95] },
    { p: 'in_i123_zebra', at: [0.95, 0, -2.15], deg: 0, flip: true },
    { p: 'in_i123_lift', at: [4.1, 0, 2.6] },
    { p: 'in_i123_horns', wall: ['back', 0.8, 2.45] },
    { p: 'in_i123_polish', at: [-3.3, 0, 2.5], deg: -8 },
    { p: 'in_i123_lights', at: [-0.9, 0, 2.5], deg: 0 },
    { p: 'in_i123_tester', at: [4.9, 0, -2.6], deg: -14 },
    { p: 'in_pallet', at: [5.7, 0, 0.3], deg: 80, o: { n: 4, of: 'tyres' } },
    { p: 'in_workbench', wall: ['right', -0.9], o: { w: 2.2, of: 'cars', tools: false } },
    { p: 'in_w2_lunch', at: [-3.6, 0, -0.1], deg: 16, o: { skin: 'two' } },
    { p: 'in_w2_lamp', at: [-3.4, 0, 1.2], o: { drop: 0.8, skin: 'tomato' } },
    { p: 'in_w2_lamp', at: [0.1, 0, -0.9], o: { drop: 0.8, skin: 'tomato' } },
    { p: 'in_w2_lamp', at: [4.4, 0, -1.2], o: { drop: 0.8, skin: 'tomato' } },
    { p: 'in_doormat', at: [-4.2, 0, -3.75], o: { w: 1.4 } },
  ],
};
export default room;
