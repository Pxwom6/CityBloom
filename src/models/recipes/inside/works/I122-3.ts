import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, cos, drum, facing, hoop, lathe, p, pipe, sin, v } from '../../../../inside/shapes';
import {
  appears,
  around,
  bird,
  bod,
  bx,
  disc,
  eyes,
  flat,
  folk,
  glass,
  lit,
  matt,
  plinthOf,
  rod,
  satin,
  shiny,
  SIDES,
  SKINTONES,
  TAU,
  wave,
} from './_works-two';

/** The drone works: everything is delivered, tea first, and one of them has been moved into. */

/** A drone, `r` from its middle to each rotor's, facing −z, its middle at 0. Its rotors always turn. */
function drone(
  m: RoomMaker,
  c: string,
  r: number,
  o: { still?: boolean; blade?: string; shut?: boolean } = {},
): void {
  m.part(
    c,
    (t) => {
      lathe(
        t,
        [p(0, -r * 0.2), p(r * 0.3, -r * 0.16), p(r * 0.42, 0), p(r * 0.34, r * 0.16), p(0, r * 0.24)],
        12,
      );
      for (const s of SIDES)
        for (const k of SIDES)
          pipe(t, [v(s * r * 0.28, 0, k * r * 0.28), v(s * r * 0.72, r * 0.06, k * r * 0.72)], r * 0.06, 6);
    },
    shiny,
  );
  m.part(
    'steel',
    (t) => {
      for (const s of SIDES)
        for (const k of SIDES) drum(t, s * r * 0.72, k * r * 0.72, 0, r * 0.16, r * 0.1, 8, 0);
    },
    satin,
  );
  m.part(
    o.blade ?? 'snow',
    (t) => {
      for (const s of SIDES)
        for (const k of SIDES) hoop(t, s * r * 0.72, r * 0.16, k * r * 0.72, r * 0.46, r * 0.028, 14, 4);
    },
    shiny,
  );
  for (const s of SIDES)
    for (const k of SIDES) {
      const [x, z] = [s * r * 0.72, k * r * 0.72];
      const blades = () =>
        m.part(
          'ink',
          (t) => {
            for (const q of SIDES)
              facing(
                t,
                [
                  v(x, r * 0.18, z - r * 0.05),
                  v(x + q * r * 0.42, r * 0.18, z - r * 0.06),
                  v(x + q * r * 0.42, r * 0.18, z + r * 0.06),
                  v(x, r * 0.18, z + r * 0.05),
                ],
                [0, 1, 0],
              );
          },
          { ...flat, casts: false },
        );
      if (o.still) blades();
      else m.move({ k: 'spin', axis: [0, 1, 0], at: [x, 0, z], rate: s * k * 1.7 }, blades, false);
    }
  if (o.shut)
    m.part('ink', (t) => {
      for (const s of SIDES)
        pipe(
          t,
          bend(
            [s * r * 0.14 - r * 0.07, r * 0.02, -r * 0.4],
            [s * r * 0.14, -r * 0.05, -r * 0.42],
            [s * r * 0.14 + r * 0.07, r * 0.02, -r * 0.4],
            3,
          ),
          r * 0.016,
          4,
        );
    });
  else eyes(m, 0, r * 0.02, -r * 0.35, r * 0.14, r * 0.1);
}

/** The pad, and what is just leaving it: the bath for flat nine, and he hasn't finished. */
export const bath = piece({
  id: 'in_i122_3_bath',
  name: 'Bath, being delivered',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('marigold') },
  build(o, m) {
    m.part('slate', (t) => drum(t, 0, 0, 0, 0.1, 1.75, 32, 0.03), { gloss: 0.3 });
    m.part('sunflower', (t) => hoop(t, 0, 0.1, 0, 1.55, 0.035, 34, 4), shiny);
    m.part(
      'snow',
      (t) => {
        for (const s of SIDES) bx(t, s * 0.42, 0.1, 0, 0.2, 0.012, 1.3, 0.004);
        bx(t, 0, 0.1, 0, 0.8, 0.012, 0.2, 0.004);
      },
      flat,
    );
    for (const deg of [0, 45]) m.at({ deg }, () => m.step(-1.25, 1.25, -1.25, 1.25, 0.1));
    m.toy(
      {
        name: 'flying bath',
        kind: 'once',
        secs: 6,
        sound: 'whirr',
        says: [
          'Flat nine, was it? Leave the window open. And a towel.',
          'Next-day delivery. Same-day bath.',
          'It’s in the small print: “may contain Gerald”.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.75, 0], every: 6 }, () =>
          m.move(
            { k: 'bob', way: [0, 0.12, 0], every: 2.7 },
            () => {
              m.at({ at: [0, 2.75, 0] }, () => drone(m, o.skin, 1.35));
              m.part(
                'iron',
                (t) => {
                  for (const s of SIDES)
                    for (const k of SIDES)
                      rod(t, v(s * 0.3, 2.65, k * 0.3), v(s * 0.86, 1.12, k * 0.36), 0.014, 4);
                },
                { casts: false },
              );
              m.part(
                'white',
                (t) => {
                  // The bath: an oval, on claws that hold nothing.
                  const ring = (k: number, y: number) =>
                    Array.from({ length: 18 }, (_, i) =>
                      v(cos((i / 18) * TAU) * 0.98 * k, y, sin((i / 18) * TAU) * 0.52 * k),
                    );
                  const rows = [
                    ring(0.55, 0.42),
                    ring(0.8, 0.55),
                    ring(0.95, 0.9),
                    ring(1.08, 1.12),
                    ring(1.0, 1.14),
                    ring(0.88, 1.0),
                  ];
                  for (let j = 0; j + 1 < rows.length; j++)
                    for (let i = 0; i < 18; i++) {
                      const [a, b] = [rows[j]!, rows[j + 1]!];
                      const k = (i + 1) % 18;
                      const mid = (i + 0.5) / 18;
                      const out = j < 3 ? 1 : j === 3 ? 0 : -1;
                      facing(
                        t,
                        [a[i]!, a[k]!, b[k]!, b[i]!],
                        [cos(mid * TAU) * out, j === 3 ? 1 : 0.1, sin(mid * TAU) * out],
                      );
                    }
                },
                shiny,
              );
              m.part(
                'brass',
                (t) => {
                  for (const s of SIDES)
                    for (const k of SIDES)
                      pipe(
                        t,
                        [v(s * 0.55, 0.5, k * 0.24), v(s * 0.68, 0.34, k * 0.3), v(s * 0.7, 0.24, k * 0.36)],
                        [0.05, 0.05, 0.07],
                        6,
                      );
                  pipe(t, bend([0.94, 1.1, 0], [0.94, 1.5, 0], [0.72, 1.34, 0], 4), 0.032, 6);
                },
                shiny,
              );
              m.part('pool', (t) => disc(t, 0, 1.0, 0, 0.5, 18), shiny);
              m.part(
                'snow',
                (t) => {
                  for (let i = 0; i < 16; i++) {
                    const a = i * 2.4;
                    const k = Math.sqrt((i + 0.5) / 16);
                    ball(
                      t,
                      cos(a) * k * 0.82,
                      1.03 + (i % 3) * 0.05,
                      sin(a) * k * 0.42,
                      0.12 + (i % 4) * 0.025,
                      0.85,
                      7,
                      4,
                    );
                  }
                },
                { gloss: 0.5 },
              );
              // Gerald.
              m.at({ at: [-0.38, 0.62, 0], deg: -40, scale: 0.92 }, () =>
                bod(m, {
                  shirt: SKINTONES[2],
                  skin: SKINTONES[2],
                  cut: 'bald',
                  legs: false,
                  left: [150, 24],
                  right: [30, 20],
                  waves: { arm: 'left', by: 0.3, every: 0.9 },
                  holds: {
                    left: () =>
                      m.part(
                        'walnut',
                        (t) => {
                          rod(t, v(0, 0.04, 0), v(0, -0.42, 0), 0.024, 5);
                          bx(t, 0, -0.58, 0.0, 0.1, 0.18, 0.09, 0.02);
                        },
                        satin,
                      ),
                  },
                  head: () => {
                    m.part(
                      'flamingo',
                      (t) => {
                        ball(t, 0, 0.1, 0.02, 0.275, 0.78, 12, 6);
                        around(12, (c, s) => ball(t, c * 0.265, 0.07, 0.02 + s * 0.265, 0.045, 0.8, 5, 3));
                      },
                      { gloss: 0.8 },
                    );
                    m.part('snow', (t) => {
                      for (const [x, y] of [
                        [-0.1, 0.24],
                        [0.08, 0.27],
                        [0.16, 0.16],
                        [-0.02, 0.16],
                        [-0.18, 0.14],
                      ] as const)
                        ball(t, x, y, -0.14 - (y < 0.2 ? 0.08 : 0), 0.03, 1, 5, 3);
                    });
                  },
                }),
              );
              m.part(
                'sunflower',
                (t) => {
                  ball(t, 0.42, 1.18, -0.14, 0.12, 0.8, 9, 5);
                  ball(t, 0.35, 1.32, -0.18, 0.08, 1, 8, 5);
                },
                shiny,
              );
              m.part('marigold', (t) => ball(t, 0.28, 1.31, -0.22, 0.04, 0.6, 6, 4));
              for (let i = 0; i < 5; i++)
                m.move({ k: 'ride', way: [((i % 3) - 1) * 0.15, -1.0, 0], every: 1.1, phase: i / 5 }, () =>
                  appears(m, [0, 1.05, 0], () =>
                    m.part(
                      'pool',
                      (t) => ball(t, -0.7 + i * 0.35, 0.96, i % 2 ? 0.52 : -0.52, 0.045, 1.6, 6, 4),
                      { gloss: 1, casts: false },
                    ),
                  ),
                );
            },
            false,
          ),
        ),
    );
    m.solidRound(0, 0, 0.75, 1.3, 0.35);
    m.lamp([0, 0.7, -1.6], 'bulb', 1.2, 4);
    m.place([1.6, 0, -1.35], 'work', 'work', 140);
  },
});

/** Tea comes by air. It takes four of them, so it had better be hot. */
export const tea = piece({
  id: 'in_i122_3_tea',
  name: 'One cup between four',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { y: size('How high', 1.75, 1.2, 2.6, 0.05), skin: skin('lagoon') },
  build(o, m) {
    m.toy(
      {
        name: 'tea drones',
        kind: 'once',
        secs: 4,
        sound: 'glug',
        says: [
          'Milk? That’s another four.',
          'Down… down… left… and in your lap. Every time.',
          'One lump or — no! DON’T let go to count!',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, -0.62, 0], every: 4 }, () =>
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [0, o.y + 0.9, 0], by: 0.07, every: 2.3 },
            () => {
              around(
                4,
                (c, s, i) => {
                  const [x, z] = [c * 0.62, s * 0.62];
                  m.move(
                    { k: 'bob', way: [0, 0.1, 0], every: 1.6 + i * 0.17, phase: i * 0.23 },
                    () => {
                      m.at({ at: [x, o.y + 0.72, z], tip: -x * 14, lean: z * 14 }, () =>
                        drone(m, [o.skin, 'tomato', 'sunflower', 'plum'][i]!, 0.3),
                      );
                      m.part(
                        'iron',
                        (t) => rod(t, v(x, o.y + 0.68, z), v(c * 0.24, o.y + 0.13, s * 0.24), 0.008, 3),
                        { casts: false },
                      );
                    },
                    false,
                  );
                },
                TAU / 8,
                TAU / 8 + TAU,
              );
              m.at({ at: [0, o.y - 0.12, 0] }, () => {
                m.part(
                  'snow',
                  (t) => {
                    lathe(t, [p(0.14, 0), p(0.36, 0.05), p(0.35, 0.075), p(0.13, 0.03), p(0, 0.03)], 16);
                    lathe(
                      t,
                      [
                        p(0, 0.04),
                        p(0.12, 0.04),
                        p(0.21, 0.16),
                        p(0.235, 0.31),
                        p(0.215, 0.31),
                        p(0.19, 0.17),
                        p(0, 0.1),
                      ],
                      16,
                    );
                    pipe(t, bend([0.21, 0.27, 0], [0.42, 0.24, 0], [0.19, 0.12, 0], 5), 0.026, 5);
                  },
                  shiny,
                );
                m.part('coffee', (t) => disc(t, 0, 0.27, 0, 0.215, 14), shiny);
                m.part(o.skin, (t) => hoop(t, 0, 0.055, 0, 0.35, 0.012, 16, 4), shiny);
                m.part('biscuit', (t) => bx(t, 0.26, 0.07, -0.13, 0.12, 0.03, 0.08, 0.01));
                for (let i = 0; i < 2; i++)
                  m.move(
                    { k: 'flicker', at: [0, 0.32, 0], by: 0.2, rate: 0.6 + i * 0.13, rise: 0.3 },
                    () =>
                      m.part(
                        'snow',
                        (t) =>
                          pipe(
                            t,
                            [
                              v(-0.05 + i * 0.1, 0.32, 0),
                              v(-0.02 + i * 0.1, 0.42, 0),
                              v(-0.06 + i * 0.1, 0.52, 0),
                            ],
                            [0.02, 0.026, 0.008],
                            5,
                          ),
                        { gloss: 0, casts: false },
                      ),
                    false,
                  );
              });
            },
            false,
          ),
        ),
    );
  },
});

/** Not to be flown before June. */
export const nest = piece({
  id: 'in_i122_3_nest',
  name: 'Drone with a nest on it',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('sky') },
  build(o, m) {
    m.at({ scale: 1 }, () => plinthOf(m, 0.95, 0.62, 'white', 'gold'));
    m.part(
      'gold',
      (t) => {
        for (const s of SIDES)
          for (const k of SIDES) {
            rod(t, v(s * 0.95, 0, k * 0.8), v(s * 0.95, 0.62, k * 0.8), 0.028, 6);
            drum(t, s * 0.95, k * 0.8, 0, 0.05, 0.1, 9, 0.01);
            ball(t, s * 0.95, 0.66, k * 0.8, 0.05, 1, 7, 4);
          }
      },
      shiny,
    );
    m.part(
      'tomato',
      (t) => {
        for (const s of SIDES)
          pipe(t, bend([s * 0.95, 0.56, -0.8], [s * 0.95, 0.24, 0], [s * 0.95, 0.56, 0.8], 5), 0.026, 5);
        for (const s of SIDES)
          pipe(t, bend([-0.95, 0.56, s * 0.8], [0, 0.24, s * 0.8], [0.95, 0.56, s * 0.8], 5), 0.026, 5);
      },
      matt,
    );
    m.at({ at: [0, 0.8, 0] }, () => drone(m, o.skin, 0.68, { still: true, shut: true }));
    m.part(
      'crust-',
      (t) => {
        for (let i = 0; i < 4; i++)
          hoop(t, (i % 2) * 0.02, 0.98 + i * 0.045, 0, 0.27 + i * 0.018, 0.045, 13, 4);
        for (let i = 0; i < 9; i++) {
          const a = i * 2.2;
          rod(
            t,
            v(cos(a) * 0.25, 0.98 + (i % 3) * 0.06, sin(a) * 0.25),
            v(cos(a + 0.7) * 0.42, 1.04 + (i % 4) * 0.05, sin(a + 0.7) * 0.42),
            0.012,
            3,
          );
        }
      },
      matt,
    );
    m.toy(
      {
        name: 'nest',
        kind: 'once',
        secs: 3,
        sound: 'tweet',
        says: [
          'Not before June. It’s in the diary. In pencil. By beak.',
          'She’s asked for the heating.',
          'We tried to move her. We’ve been moved.',
        ],
      },
      () => {
        m.part(
          'powder',
          (t) => {
            for (const [x, z] of [
              [-0.12, -0.1],
              [0.12, -0.08],
              [0.0, -0.17],
            ] as const)
              ball(t, x, 1.12, z, 0.075, 1.25, 8, 5);
          },
          satin,
        );
        m.at({ at: [0, 1.0, 0.05], scale: 1.5 }, () =>
          m.move({ k: 'bob', way: [0, 0.06, 0], every: 0.5 }, () =>
            bird(m, { c: 'blue', belly: 'tomato', beak: 'sunflower', legs: 0.02 }),
          ),
        );
        // One of them has made up its mind.
        appears(m, [0.14, 1.12, -0.12], () => {
          m.part('sunflower', (t) => ball(t, 0.14, 1.26, -0.13, 0.085, 1, 9, 5), matt);
          m.part('marigold', (t) => ball(t, 0.14, 1.25, -0.22, 0.03, 0.7, 6, 3));
          m.part(
            'ink',
            (t) => {
              for (const s of SIDES) ball(t, 0.14 + s * 0.035, 1.28, -0.2, 0.014, 1, 5, 3);
            },
            shiny,
          );
          m.part(
            'powder',
            (t) => lathe(t, [p(0.07, 1.33), p(0.045, 1.38), p(0, 1.39)], 8, 0.14, -0.12),
            satin,
          );
        });
      },
    );
    m.solid(-1, 1, -0.85, 0.85, 1);
  },
});

/** It is never too busy for a walk. */
export const walkies = piece({
  id: 'in_i122_3_walkies',
  name: 'Drone out with a dog',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato'), dog: skin('snow', 'Dog') },
  build(o, m) {
    m.toy(
      {
        name: 'drone out with a dog',
        kind: 'once',
        secs: 3,
        sound: 'woof',
        says: [
          'He’s got it trained. It throws the ball now.',
          'Heel. HEEL. It hasn’t got a heel.',
          'Twice round the pad, and it has to carry the bag.',
        ],
      },
      () => {
        m.move(
          { k: 'bob', way: [0.12, 0.14, -0.06], every: 2.1 },
          () => m.at({ at: [0.55, 1.72, -0.1], deg: 24 }, () => drone(m, o.skin, 0.42)),
          false,
        );
        m.part(
          'ink',
          (t) => pipe(t, bend([0.55, 1.62, -0.1], [0.5, 0.75, -0.1], [-0.12, 0.62, -0.08], 7), 0.012, 4),
          { casts: false },
        );
        m.move({ k: 'bob', way: [0, 0.1, 0], every: 0.45 }, () =>
          m.at({ at: [-0.18, 0, 0], deg: -28 }, () => {
            m.part(
              o.dog,
              (t) => {
                pipe(t, [v(0, 0.36, 0.28), v(0, 0.38, -0.12)], [0.15, 0.17], 9);
                ball(t, 0, 0.62, -0.24, 0.165, 0.95, 10, 6);
                for (const s of SIDES)
                  for (const z of [-0.14, 0.26])
                    pipe(t, [v(s * 0.09, 0.32, z), v(s * 0.09, 0.03, z)], [0.055, 0.05], 6);
              },
              { gloss: 0.1 },
            );
            m.part(
              'walnut',
              (t) => {
                for (const s of SIDES)
                  pipe(
                    t,
                    bend([s * 0.1, 0.76, -0.22], [s * 0.26, 0.78, -0.22], [s * 0.2, 0.52, -0.24], 3),
                    [0.04, 0.06, 0.06, 0.035],
                    6,
                  );
                ball(t, 0.06, 0.44, 0.12, 0.13, 0.8, 8, 4);
              },
              { gloss: 0.1 },
            );
            m.part(o.dog, (t) => ball(t, 0, 0.58, -0.38, 0.085, 0.85, 8, 4), { gloss: 0.1 });
            m.part(
              'ink',
              (t) => {
                ball(t, 0, 0.62, -0.46, 0.032, 0.9, 6, 3);
                for (const s of SIDES) ball(t, s * 0.06, 0.68, -0.385, 0.022, 1.2, 6, 3);
              },
              shiny,
            );
            m.part('tomato', (t) => pipe(t, [v(0, 0.5, -0.12), v(0, 0.47, -0.2)], 0.125, 10), satin);
            m.move(
              { k: 'swing', axis: [0, 0, 1], at: [0, 0.42, 0.4], by: 0.6, every: 0.35 },
              () =>
                m.part('walnut', (t) =>
                  pipe(t, [v(0, 0.42, 0.38), v(0, 0.56, 0.5), v(0, 0.68, 0.5)], [0.045, 0.035, 0.018], 5),
                ),
              false,
            );
          }),
        );
      },
    );
    m.solidRound(-0.15, 0, 0.42, 0.9);
  },
});

/** Winter flying. Gran's idea. */
export const jumper = piece({
  id: 'in_i122_3_jumper',
  name: 'Drone in a jumper',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('plum') },
  build(o, m) {
    // A stool to be measured on.
    m.part(
      'larch',
      (t) => {
        drum(t, 0, 0, 0.42, 0.5, 0.5, 18, 0.03);
        around(
          4,
          (c, s) => rod(t, v(c * 0.36, 0.44, s * 0.36), v(c * 0.46, 0, s * 0.46), 0.04, 6),
          TAU / 8,
          TAU / 8 + TAU,
        );
      },
      { gloss: 0.4 },
    );
    m.solidRound(0, 0, 0.55, 1.1);
    m.toy(
      {
        name: 'drone in a jumper',
        kind: 'once',
        secs: 2.6,
        sound: 'whirr',
        says: [
          'Four sleeves! Do you KNOW how long four sleeves take?',
          'It itches. It won’t say.',
          'It’s for the north. And for Sundays.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.3, 0], every: 1.3 }, () =>
          m.at({ at: [0, 0.82, 0], deg: 12 }, () => {
            drone(m, 'steel', 0.8);
            m.part(
              o.skin,
              (t) => {
                lathe(
                  t,
                  [p(0.22, -0.2), p(0.37, -0.13), p(0.4, 0.0), p(0.34, 0.16), p(0.2, 0.24), p(0, 0.27)],
                  14,
                );
                for (const s of SIDES)
                  for (const k of SIDES)
                    pipe(t, [v(s * 0.2, 0, k * 0.2), v(s * 0.47, 0.04, k * 0.47)], [0.13, 0.1], 8);
              },
              matt,
            );
            m.part(
              'icing',
              (t) => {
                hoop(t, 0, -0.17, 0, 0.3, 0.045, 14, 5);
                for (const s of SIDES)
                  for (const k of SIDES) ball(t, s * 0.47, 0.04, k * 0.47, 0.11, 0.9, 8, 5);
                around(9, (c, s) => ball(t, c * 0.385, 0.03, s * 0.385, 0.036, 1, 5, 3));
              },
              matt,
            );
            m.at({ at: [0, 0.2, 0] }, () => {
              m.part(
                'icing',
                (t) => {
                  lathe(t, [p(0.25, 0), p(0.28, 0.05), p(0.25, 0.1), p(0.2, 0.22), p(0, 0.32)], 12);
                  ball(t, 0, 0.38, 0, 0.1, 1, 8, 5);
                },
                matt,
              );
            });
            eyes(m, 0, 0.03, -0.36, 0.115, 0.085);
          }),
        ),
    );
    // What is left of the wool, and it leads straight to it.
    m.part(
      o.skin,
      (t) => {
        ball(t, 0.72, 0.17, -0.42, 0.17, 1, 10, 6);
        pipe(t, bend([0.72, 0.02, -0.42], [0.2, 0.02, -0.9], [0.05, 0.6, -0.38], 6), 0.014, 4);
      },
      matt,
    );
    m.part('larch', (t) => {
      rod(t, v(0.58, 0.18, -0.56), v(0.92, 0.42, -0.3), 0.012, 4);
      rod(t, v(0.86, 0.14, -0.56), v(0.6, 0.44, -0.28), 0.012, 4);
    });
  },
});

/** Two always in the air, going round with the post; hoops, for show-offs. */
export const post = piece({
  id: 'in_i122_3_post',
  name: 'The post going round',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How wide', 2.5, 1.5, 3.5, 0.1), y: size('How high', 3.1, 2, 4, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'the post',
        on: true,
        sound: 'whirr',
        says: ['It’s been going round since nine. Nobody’s in.', 'Sign here. HERE. Oh, jump.'],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.075 }, () => {
          for (const s of SIDES)
            m.at({ at: [s * o.r, o.y, 0], deg: s > 0 ? 180 : 0 }, () => {
              m.move({ k: 'bob', way: [0, 0.18, 0], every: 2.2, phase: s * 0.2 + 0.2 }, () => {
                drone(m, s > 0 ? 'sunflower' : 'teal', 0.36);
                m.part('iron', (t) => rod(t, v(0, -0.05, 0), v(0, -0.32, 0), 0.01, 4), { casts: false });
                m.part(s > 0 ? 'crust' : 'coral', (t) => bx(t, 0, -0.6, 0, 0.34, 0.28, 0.28, 0.02), {
                  gloss: 0.2,
                });
                m.part('snow', (t) => {
                  bx(t, 0, -0.606, 0, 0.06, 0.292, 0.292, 0.005);
                  bx(t, 0, -0.606, 0, 0.352, 0.292, 0.05, 0.005);
                });
              });
            });
        }),
    );
  },
});

/** Hoops on the wall's side, lit, one after another. */
export const hoops = piece({
  id: 'in_i122_3_hoops',
  name: 'Flying school hoops',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_, m) {
    const at = [
      [-0.05, 1.5, 0.62, 'neonpink'],
      [1.0, 1.95, 0.52, 'neonyellow'],
      [2.0, 1.4, 0.42, 'neonblue'],
    ] as const;
    m.part(
      'steel',
      (t) => {
        for (const [x, y, r] of at) {
          rod(t, v(x, 0, 0), v(x, y - r, 0), 0.03, 6);
          drum(t, x, 0, 0, 0.06, 0.2, 12, 0.02);
        }
      },
      satin,
    );
    for (const [x, y, r, c] of at)
      m.part(
        c,
        (t) =>
          pipe(
            t,
            Array.from({ length: 21 }, (_, i) =>
              v(x + cos((i / 20) * TAU) * r, y + sin((i / 20) * TAU) * r, 0),
            ),
            0.05,
            5,
          ),
        { gloss: 0.9 },
      );
    m.toy(
      {
        name: 'flying hoops',
        dusk: true,
        sound: 'whee',
        says: [
          'Through the pink, over the yellow, into the duck.',
          'Ten out of ten. Well. Three out of three.',
        ],
      },
      () => {
        wave(
          m,
          24,
          0.4,
          (j) => {
            const [x, y, r] = at[Math.floor(j / 8)]!;
            return v(x + cos((j / 8) * TAU) * r, y + sin((j / 8) * TAU) * r, 0);
          },
          (j) => {
            const [x, y, r] = at[Math.floor(j / 8)]!;
            m.part(
              'bulb',
              (t) => ball(t, x + cos((j / 8) * TAU) * r, y + sin((j / 8) * TAU) * r, 0, 0.1, 1, 6, 4),
              lit,
            );
          },
        );
        m.lamp([0.9, 1.7, -0.6], 'neonpink', 1.3, 3.5);
      },
    );
    for (const [x] of at) m.solidRound(x, 0, 0.2, 1);
  },
});

/** The chief pilot. Ears for the wind. */
export const pilot = piece({
  id: 'in_i122_3_pilot',
  name: 'Chief pilot',
  shelf: 'pets',
  zero: 'middle',
  params: {},
  build(_, m) {
    m.toy(
      {
        name: 'chief pilot',
        kind: 'once',
        secs: 2.5,
        sound: 'beep',
        says: ['Up is up. Left is lunch.', 'I’ve never crashed. I’ve arrived early.'],
      },
      () =>
        m.at({ scale: 1.15 }, () =>
          folk(m, {
            c: 'ginger',
            belly: 'snow',
            muzzle: 'snow',
            ear: 'cat',
            tail: 'long',
            arms: 'front',
            body: () => {
              m.part('coal', (t) => bx(t, 0, 0.3, -0.33, 0.34, 0.08, 0.18, 0.02), satin);
              m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.09, 0.38, -0.33], by: 0.4, every: 0.7 }, () =>
                m.part(
                  'tomato',
                  (t) => {
                    rod(t, v(-0.09, 0.38, -0.33), v(-0.09, 0.47, -0.33), 0.012, 4);
                    ball(t, -0.09, 0.48, -0.33, 0.032, 1, 6, 4);
                  },
                  shiny,
                ),
              );
              m.part('chrome', (t) => rod(t, v(0.12, 0.36, -0.28), v(0.2, 0.74, -0.34), 0.008, 4));
              m.part(
                'tomato',
                (t) => {
                  hoop(t, 0, 0.5, -0.01, 0.13, 0.05, 12, 5);
                  pipe(
                    t,
                    bend([0.1, 0.5, 0.08], [0.3, 0.52, 0.2], [0.46, 0.42, 0.22], 4),
                    [0.05, 0.055, 0.06, 0.06, 0.04],
                    5,
                  );
                },
                matt,
              );
            },
            head: () => {
              m.part(
                'ice',
                (t) => {
                  for (const s of SIDES) ball(t, s * 0.085, 0.16, -0.17, 0.065, 0.9, 8, 5);
                },
                glass,
              );
              m.part('walnut', (t) =>
                pipe(
                  t,
                  Array.from({ length: 9 }, (_, i) =>
                    v(cos((i / 8) * 3.14159) * 0.215, 0.14, -sin((i / 8) * 3.14159) * 0.2),
                  ),
                  0.025,
                  5,
                ),
              );
            },
          }),
        ),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I122-3',
  name: 'Drone works',
  w: 12.6,
  d: 7.8,
  h: 3.9,
  floor: 'carpet',
  paper: 'half',
  paint: {
    wall: 'sky',
    wall2: 'white',
    trim: 'marigold',
    floor: 'meadow',
    floor2: 'meadow',
    one: 'marigold',
    two: 'teal',
    three: 'sunflower',
    wood: 'larch',
  },
  says: [
    'Duck.',
    'Sugar’s in the air. Wait there. Wait… there.',
    'I haven’t been to the post office since we started. It comes for me.',
    'Mind the bath.',
    'That one’s shy. That’s why it’s behind you.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.3, w: 1.6, h: 2.3, c: 'marigold' },
    { kind: 'window', wall: 'back', along: -3.9, w: 2.6, h: 1.7, up: 1.7, bars: 'grid' },
    { kind: 'window', wall: 'back', along: 0, w: 2.6, h: 1.7, up: 1.7, bars: 'grid' },
    { kind: 'window', wall: 'back', along: 3.9, w: 2.6, h: 1.7, up: 1.7, bars: 'grid' },
    { kind: 'window', wall: 'left', along: 0, w: 2.6, h: 1.7, up: 1.7, bars: 'grid' },
    { kind: 'window', wall: 'front', along: 4, w: 1.7, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'front', along: -4, w: 1.7, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i122_3_bath', at: [-2.2, 0, 1.4], deg: 14 },
    { p: 'in_i122_3_hoops', at: [2.0, 0, 3.1], deg: -4 },
    { p: 'in_i122_3_post', at: [1.6, 0, 0.6], o: { r: 2.6, y: 3.3 } },
    { p: 'in_i122_3_jumper', at: [5.0, 0, 1.2], deg: 26 },
    { p: 'in_i122_3_tea', at: [2.1, 0, 0.1], o: { y: 1.55 } },
    { p: 'in_side_table', at: [2.1, 0, 0.1], o: { on: 'nothing', skin: 'marigold' } },
    { p: 'in_i122_3_nest', at: [4.3, 0, -2.0], deg: 24 },
    { p: 'in_i122_3_walkies', at: [-1.6, 0, -2.2], deg: 10 },
    { p: 'in_i122_3_pilot', at: [0.35, 0, -0.9], deg: 12 },
    {
      p: 'in_island',
      at: [-5.2, 0, -0.6],
      deg: 90,
      o: { w: 2.2, d: 0.9, of: 'drones', and: 'batteries', kind: 'table', skin: 'marigold', big: 1.7 },
    },
    { p: 'in_w2_lunch', at: [-4.4, 0, -2.8], deg: -18, o: { skin: 'two' } },
    { p: 'in_w2_lamp', at: [4.4, 0, -0.9], o: { drop: 1, skin: 'marigold', reach: 4.5 } },
    { p: 'in_w2_lamp', at: [-4.6, 0, -1.2], o: { drop: 1, skin: 'marigold', reach: 4.5 } },
    { p: 'in_doormat', at: [0.3, 0, -3.55], o: { w: 1.4 } },
  ],
};
export default room;
