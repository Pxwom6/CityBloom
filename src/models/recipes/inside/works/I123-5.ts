import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, cos, drum, facing, hoop, lathe, p, pipe, sin, soft, v } from '../../../../inside/shapes';
import {
  around,
  bod,
  bx,
  disc,
  eyes,
  flat,
  HAIRS,
  matt,
  rod,
  satin,
  shiny,
  SIDES,
  SKINTONES,
  slab,
  TAU,
} from './_works-two';

/** The airship works: the trick isn't getting them up, it is getting everything else to stay down. */

/** A stripe-by-stripe balloon round x: `l` long, `r` fat, its middle at 0. */
function envelope(m: RoomMaker, a: string, b: string, l: number, r: number): void {
  const n = 24;
  const at = (i: number, k: number) => {
    const u = i / 14;
    const x = -cos(u * 3.14159) * (l / 2) * (0.92 + 0.08 * sin(u * 3.14159));
    const f =
      Math.sqrt(Math.max(0, sin(u * 3.14159))) *
      (0.72 + 0.28 * sin(u * 3.14159)) *
      (1 + 0.09 * cos(u * 3.14159));
    const g = (k / n) * TAU;
    return { at: v(x, sin(g) * f * r, cos(g) * f * r), out: v(x * 0.25, sin(g), cos(g)) };
  };
  for (const s of [0, 1])
    m.part(
      s ? b : a,
      (t) => {
        for (let k = 0; k < n; k++)
          if ((k >> 1) % 2 === s)
            for (let i = 0; i < 14; i++) {
              const [q, w, e, z] = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)];
              facing(
                t,
                i === 0 ? [q.at, w.at, e.at] : i === 13 ? [q.at, w.at, z.at] : [q.at, w.at, e.at, z.at],
                w.out,
              );
            }
      },
      { gloss: 0.8, crease: 60 },
    );
}

/** The new one, straining at its ropes; the horn is the captain's idea. */
export const airship = piece({
  id: 'in_i123_5_airship',
  name: 'Airship, tied down',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('plum'), stripe: skin('white', 'Stripes'), l: size('How long', 6.4, 4, 9, 0.2) },
  build(o, m) {
    const y = 3.05;
    m.toy(
      {
        name: 'airship',
        kind: 'once',
        secs: 6,
        sound: 'horn',
        says: [
          'All aboard! Not you, Keith. We’ve talked about Keith and the buffet.',
          'Hold the rope. No — HOLD the — oh, bye, Keith.',
          'It doesn’t land. It just gets tired.',
          'Who’s had the — (squeaky) — who’s had the gas?',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.24, 0], every: 3.0 }, () =>
          m.move(
            { k: 'bob', way: [0.1, 0.06, 0], every: 4.3 },
            () => {
              m.at({ at: [0, y, 0] }, () => {
                envelope(m, o.skin, o.stripe, o.l, 1.12);
                m.part(
                  'sunflower',
                  (t) => {
                    // Fins at the tail, a button at the nose.
                    around(
                      4,
                      (c, s) => {
                        const q = [
                          [-0.5, 0.3],
                          [-0.31, 0.78],
                          [-0.29, 1.16],
                          [-0.43, 1.2],
                          [-0.53, 0.8],
                        ] as const;
                        for (const e of SIDES)
                          facing(
                            t,
                            q.map(([x, r]) => v(x * o.l, c * r + s * e * 0.04, s * r - c * e * 0.04)),
                            [0, s * e, -c * e],
                          );
                        q.forEach(([x, r], i) => {
                          const [x2, r2] = q[(i + 1) % 5]!;
                          facing(
                            t,
                            [
                              v(x * o.l, c * r + s * 0.04, s * r - c * 0.04),
                              v(x * o.l, c * r - s * 0.04, s * r + c * 0.04),
                              v(x2 * o.l, c * r2 - s * 0.04, s * r2 + c * 0.04),
                              v(x2 * o.l, c * r2 + s * 0.04, s * r2 - c * 0.04),
                            ],
                            [i === 3 ? -1 : 1, c * 0.5, s * 0.5],
                          );
                        });
                      },
                      0,
                      TAU,
                    );
                    ball(t, o.l / 2, 0, 0, 0.14, 1, 10, 6);
                  },
                  shiny,
                );
                eyes(m, 0, 0, 0, 0, 0.001);
                // The cabin.
                m.part(
                  'larch',
                  (t) => {
                    soft(t, -0.95, 0.95, -1.72, -1.05, -0.38, 0.38, 0.12);
                    for (const s of SIDES)
                      for (const x of [-0.7, 0, 0.7])
                        rod(t, v(x, -1.1, s * 0.34), v(x * 1.2, -0.82, s * 0.5), 0.02, 4);
                  },
                  satin,
                );
                m.part(
                  'brass',
                  (t) => {
                    soft(t, -1.0, 1.0, -1.74, -1.66, -0.42, 0.42, 0.03);
                    for (const x of [-0.6, -0.2, 0.2, 0.6])
                      pipe(
                        t,
                        Array.from({ length: 11 }, (_, i) =>
                          v(x + cos((i / 10) * TAU) * 0.13, -1.34 + sin((i / 10) * TAU) * 0.13, -0.39),
                        ),
                        0.02,
                        4,
                      );
                  },
                  shiny,
                );
                m.part(
                  'bulb',
                  (t) => {
                    for (const x of [-0.6, -0.2, 0.2, 0.6])
                      pipe(t, [v(x, -1.34, -0.385), v(x, -1.34, -0.395)], 0.12, 12);
                  },
                  { glow: 0.95, casts: false },
                );
                m.move(
                  { k: 'spin', axis: [1, 0, 0], at: [-1.12, -1.38, 0], rate: 0.9 },
                  () =>
                    m.part(
                      'tomato',
                      (t) => {
                        rod(t, v(-0.95, -1.38, 0), v(-1.16, -1.38, 0), 0.05, 7);
                        for (const s of SIDES)
                          facing(
                            t,
                            [
                              v(-1.13, -1.38, 0),
                              v(-1.1, -1.38 + s * 0.42, -0.09),
                              v(-1.16, -1.38 + s * 0.42, 0.09),
                            ],
                            [-1, 0, 0],
                          );
                        for (const s of SIDES)
                          facing(
                            t,
                            [
                              v(-1.13, -1.38, 0),
                              v(-1.1, -1.38 + s * 0.42, -0.09),
                              v(-1.16, -1.38 + s * 0.42, 0.09),
                            ],
                            [1, 0, 0],
                          );
                      },
                      shiny,
                    ),
                  false,
                );
              });
              m.lamp([0, y - 1.6, -0.9], 'bulb', 1.8, 5);
            },
            false,
          ),
        );
      },
    );
    // Four ropes to four fat bollards.
    m.part(
      'straw',
      (t) => {
        for (const s of SIDES)
          for (const z of SIDES)
            rod(t, v(s * o.l * 0.3, y - 0.72, z * 0.62), v(s * o.l * 0.41, 0.4, z * 0.95), 0.02, 5);
      },
      { casts: false },
    );
    m.part(
      'tomato',
      (t) => {
        for (const s of SIDES)
          for (const z of SIDES) {
            drum(t, s * o.l * 0.41, z * 0.95, 0, 0.36, 0.13, 12, 0.03);
            drum(t, s * o.l * 0.41, z * 0.95, 0.36, 0.48, 0.19, 12, 0.04);
          }
      },
      satin,
    );
    for (const s of SIDES) for (const z of SIDES) m.solidRound(s * o.l * 0.41, z * 0.95, 0.2, 0.5);
    // Steps up to nothing much.
    m.part(
      'white',
      (t) => {
        for (let i = 0; i < 3; i++) soft(t, -0.4, 0.4, 0, 0.2 + i * 0.2, -0.95 + i * 0.26, 0.05, 0.02, true);
      },
      satin,
    );
    m.solid(-0.42, 0.42, -0.96, 0.05, 0.6);
    m.place([-1.0, 0, -1.4], 'watch', 'stand', 180);
  },
});

/** Take the bag off and see. Accounts is the lightest department. */
export const desk = piece({
  id: 'in_i123_5_desk',
  name: 'Desk with a sandbag',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('marigold') },
  build(o, m) {
    m.part('snow', (t) => hoop(t, 0, 0.022, 0, 1.12, 0.03, 26, 4), flat);
    m.toy(
      {
        name: 'sandbag',
        sound: 'whee',
        says: [
          'Bag off! Accounts has gone up again.',
          'Hello! I can see next quarter from here!',
          'Bag on. …Bag ON. Barry. Put the bag on.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, 1.05, 0] }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 2, 0], by: 0.045, every: 2.4 }, () => {
            m.part(
              o.skin,
              (t) => {
                soft(t, -0.72, 0.72, 0.66, 0.74, -0.4, 0.3, 0.025);
                for (const s of SIDES)
                  soft(t, s * 0.52 - 0.16, s * 0.52 + 0.16, 0.06, 0.68, -0.34, 0.26, 0.025);
              },
              satin,
            );
            m.part(
              'snow',
              (t) => {
                for (let i = 0; i < 6; i++)
                  slab(t, 0.42, 0.74 + i * 0.025, -0.1, 0.3 - (i % 2) * 0.03, 0.02, 0.38);
                slab(t, -0.08, 0.741, -0.16, 0.3, 0.008, 0.36);
              },
              matt,
            );
            m.at({ at: [-0.05, 0.06, 0.58] }, () =>
              bod(m, {
                shirt: 'lagoon',
                skin: SKINTONES[5],
                hair: HAIRS[1],
                cut: 'short',
                sit: true,
                left: [74, -8],
                right: [74, -8],
                body: () =>
                  m.part('tomato', (t) =>
                    facing(
                      t,
                      [
                        v(-0.04, 0.96, -0.16),
                        v(0.04, 0.96, -0.16),
                        v(0.055, 0.68, -0.2),
                        v(0, 0.62, -0.2),
                        v(-0.055, 0.68, -0.2),
                      ],
                      [0, 0, -1],
                    ),
                  ),
              }),
            );
            m.part('teal', (t) => soft(t, -0.3, 0.2, 0.36, 0.44, 0.35, 0.8, 0.03), satin);
            m.part(
              'snow',
              (t) => {
                for (const [x, z] of [
                  [0.62, 0.3],
                  [-0.62, 0.3],
                  [0, 0.85],
                ] as const)
                  rod(t, v(x, 0.7, z * 0.8), v(x * 0.8, 1.9, z), 0.008, 3);
              },
              { casts: false },
            );
            (['tomato', 'sunflower', 'flamingo'] as const).forEach((c, i) => {
              const [x, z] = (
                [
                  [0.5, 0.3],
                  [-0.5, 0.3],
                  [0, 0.85],
                ] as const
              )[i]!;
              m.part(
                c,
                (t) => {
                  ball(t, x, 2.24, z, 0.36, 1.12, 13, 8);
                  pipe(t, [v(x, 1.87, z), v(x, 1.8, z)], [0.03, 0.07], 6);
                },
                { gloss: 1 },
              );
            });
            // The lamp comes up with it.
            m.part(
              'ink',
              (t) => {
                drum(t, -0.5, -0.1, 0.74, 0.78, 0.1, 10, 0.01);
                pipe(t, bend([-0.5, 0.78, -0.1], [-0.56, 1.14, -0.02], [-0.36, 1.12, -0.18], 4), 0.016, 5);
              },
              satin,
            );
            m.part(
              'tomato',
              (t) => pipe(t, [v(-0.38, 1.14, -0.17), v(-0.33, 1.05, -0.21)], [0.04, 0.12], 10),
              shiny,
            );
            m.lamp([-0.3, 1.0, -0.25], 'bulb', 1, 2.6);
          }),
        );
        // The bag: on the desk; or off it, on the floor, looking pleased.
        m.move({ k: 'open', way: [1.02, -0.72, -0.42] }, () => {
          m.part(
            'sand',
            (t) => {
              ball(t, -0.42, 0.92, -0.3, 0.2, 0.95, 10, 6);
              pipe(
                t,
                [v(-0.42, 1.06, -0.3), v(-0.42, 1.12, -0.3), v(-0.42, 1.2, -0.3)],
                [0.1, 0.05, 0.12],
                8,
              );
            },
            matt,
          );
          m.part('tomato', (t) => hoop(t, -0.42, 1.12, -0.3, 0.055, 0.02, 9, 4));
          m.part(
            'ink',
            (t) => {
              slab(t, -0.42, 0.9, -0.5, 0.16, 0.035, 0.01);
              slab(t, -0.42, 0.84, -0.5, 0.11, 0.035, 0.01);
            },
            { casts: false },
          );
        });
      },
    );
    m.solid(-0.75, 0.75, -0.42, 0.85, 1.4);
  },
});

/** Lunch at various heights. */
export const picnic = piece({
  id: 'in_i123_5_lunch',
  name: 'Lunch at various heights',
  shelf: 'show',
  zero: 'middle',
  params: { skin: skin('white') },
  build(o, m) {
    m.part(
      'larch',
      (t) => {
        soft(t, -0.95, 0.95, 0.6, 0.68, -0.45, 0.45, 0.02);
        for (const s of SIDES)
          for (const z of SIDES) rod(t, v(s * 0.6, 0.62, z * 0.12), v(s * 0.75, 0, z * 0.38), 0.045, 6);
      },
      satin,
    );
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.32, 0.32, 0.675, 0.69, -0.47, 0.47, 0.005);
        for (const s of SIDES)
          facing(
            t,
            [
              v(-0.32, 0.685, s * 0.47),
              v(0.32, 0.685, s * 0.47),
              v(0.32, 0.36, s * 0.5),
              v(-0.32, 0.36, s * 0.5),
            ],
            [0, 0, s],
          );
      },
      matt,
    );
    m.toy(
      {
        name: 'lunch',
        kind: 'once',
        secs: 3.5,
        sound: 'pop',
        says: [
          'Pass the — thank you. Pass the — oh, it’s coming.',
          'He asked for a light lunch.',
          'The soup’s on the ceiling. It’s good soup.',
        ],
      },
      () => {
        const bits: [number, number, number, () => void][] = [
          [
            0.62,
            1.28,
            0.0,
            () => {
              // A sandwich.
              m.part('toast', (t) => {
                bx(t, 0, 0, 0, 0.36, 0.06, 0.32, 0.02);
                bx(t, 0, 0.13, 0, 0.36, 0.07, 0.32, 0.025);
              });
              m.part('lettuce', (t) => bx(t, 0, 0.055, 0, 0.42, 0.035, 0.37, 0.01));
              m.part('tomato', (t) => bx(t, 0, 0.09, 0, 0.38, 0.035, 0.34, 0.01));
            },
          ],
          [
            0.05,
            1.05,
            -0.1,
            () => {
              m.part('snow', (t) => drum(t, 0, 0, 0, 0.17, 0.1, 12, 0.02, 0.12), shiny);
              m.part('coffee', (t) => disc(t, 0, 0.172, 0, 0.1, 10));
              m.part(
                'snow',
                (t) => pipe(t, bend([0.1, 0.14, 0], [0.22, 0.12, 0], [0.09, 0.04, 0], 4), 0.016, 4),
                shiny,
              );
            },
          ],
          [
            -0.5,
            1.45,
            0.05,
            () => {
              m.part('waffle', (t) => drum(t, 0, 0, 0, 0.14, 0.13, 11, 0.01, 0.18));
              m.part('icing', (t) => lathe(t, [p(0.2, 0.13), p(0.19, 0.2), p(0.12, 0.27), p(0, 0.33)], 12), {
                gloss: 0.6,
              });
              m.part('tomato', (t) => ball(t, 0, 0.36, 0, 0.055, 1, 8, 5), shiny);
            },
          ],
          [
            -0.62,
            0.86,
            -0.15,
            () =>
              m.part(
                'meadow',
                (t) => {
                  ball(t, 0, 0.1, 0, 0.12, 0.92, 10, 6);
                  rod(t, v(0, 0.2, 0), v(0.03, 0.28, 0), 0.012, 4);
                },
                shiny,
              ),
          ],
        ];
        bits.forEach(([x, y, z, make], i) =>
          m.move({ k: 'bob', way: [0, 0.34, 0], every: 1.7 + i * 0.35, phase: i * 0.2 }, () =>
            m.move(
              { k: 'bob', way: [0, 0.07, 0], every: 1.9 + i * 0.3, phase: i * 0.3 },
              () => {
                m.at({ at: [x, y, z], deg: i * 34, tip: (i % 2 ? 1 : -1) * 8 }, make);
                if (i !== 1) {
                  m.part(
                    (['flamingo', '', 'sunflower', 'tomato'] as const)[i]!,
                    (t) => ball(t, x, y + 0.86, z, 0.17, 1.12, 10, 6),
                    { gloss: 1 },
                  );
                  m.part('snow', (t) => rod(t, v(x, y + 0.2, z), v(x, y + 0.68, z), 0.006, 3), {
                    casts: false,
                  });
                }
              },
              false,
            ),
          ),
        );
      },
    );
  },
});

/** He is the best patcher they have. He has to wear the corks. */
export const hedgehog = piece({
  id: 'in_i123_5_hedgehog',
  name: 'Hedgehog with corks on',
  shelf: 'pets',
  zero: 'middle',
  params: { skin: skin('walnut') },
  build(o, m) {
    m.toy(
      {
        name: 'hedgehog',
        kind: 'once',
        secs: 2.6,
        sound: 'pop',
        says: [
          'One cork each. Every morning. It takes till lunch.',
          'He sneezed once. We were in the sea by four.',
          'He LOVES balloons. That’s the sad part.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.6 }, () => {
          m.part(o.skin, (t) => ball(t, 0, 0.48, 0.12, 0.46, 0.95, 14, 8), matt);
          m.part(
            'sand',
            (t) => {
              ball(t, 0, 0.4, -0.12, 0.35, 0.95, 12, 7);
              pipe(t, [v(0, 0.52, -0.38), v(0, 0.48, -0.56), v(0, 0.47, -0.64)], [0.17, 0.09, 0.045], 9);
              for (const s of SIDES) {
                ball(t, s * 0.17, 0.05, -0.2, 0.1, 0.6, 8, 4);
                ball(t, s * 0.3, 0.42, -0.34, 0.075, 1, 7, 4);
                ball(t, s * 0.24, 0.74, -0.22, 0.09, 1, 8, 4);
              }
            },
            { gloss: 0.15 },
          );
          m.part(
            'ink',
            (t) => {
              ball(t, 0, 0.48, -0.67, 0.055, 1, 8, 5);
              for (const s of SIDES) ball(t, s * 0.12, 0.62, -0.42, 0.035, 1.2, 7, 4);
            },
            shiny,
          );
          const spikes: [number, number, number][] = [];
          for (let i = 0; i < 5; i++)
            for (let k = 0; k < 4 + i; k++) {
              const e = 1.45 - i * 0.36;
              const a = (k / (3 + i)) * 3.14159 + (i % 2) * 0.12;
              spikes.push([cos(a) * cos(e), sin(e), sin(a) * cos(e) * 0.95 + 0.12]);
            }
          m.part('cream2', (t) =>
            spikes.forEach(([x, y, z]) =>
              pipe(
                t,
                [v(x * 0.42, 0.48 + y * 0.4, 0.12 + z * 0.42), v(x * 0.62, 0.48 + y * 0.6, 0.12 + z * 0.62)],
                [0.02, 0.012],
                4,
              ),
            ),
          );
          m.part(
            'larch',
            (t) =>
              spikes.forEach(([x, y, z]) =>
                pipe(
                  t,
                  [
                    v(x * 0.57, 0.48 + y * 0.55, 0.12 + z * 0.57),
                    v(x * 0.7, 0.48 + y * 0.68, 0.12 + z * 0.7),
                  ],
                  [0.045, 0.055],
                  6,
                ),
              ),
            matt,
          );
        });
        // Needle, thread.
        m.part('chrome', (t) => rod(t, v(-0.3, 0.36, -0.46), v(-0.52, 0.78, -0.62), 0.014, 5), shiny);
        m.part(
          'tomato',
          (t) => pipe(t, bend([-0.52, 0.76, -0.62], [-0.9, 0.5, -0.7], [-0.8, 0.03, -0.75], 6), 0.012, 4),
          { casts: false },
        );
      },
    );
    // What he is patching.
    m.part(
      'plum',
      (t) => {
        const q = Array.from({ length: 14 }, (_, i) =>
          v(
            -0.75 + cos((i / 14) * TAU) * (0.62 + (i % 3) * 0.06),
            0.022,
            -0.72 + sin((i / 14) * TAU) * (0.38 + (i % 2) * 0.05),
          ),
        );
        facing(t, q, [0, 1, 0]);
      },
      flat,
    );
    m.part('sunflower', (t) => slab(t, -0.8, 0.026, -0.75, 0.4, 0.012, 0.32), matt);
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 6; i++)
          for (const s of SIDES) slab(t, -0.97 + i * 0.068, 0.04, -0.75 + s * 0.16, 0.025, 0.006, 0.07);
      },
      { casts: false },
    );
  },
});

/** The sausage dog. They only ever want to see how big he goes. He only ever wants to show them. */
export const balloonDog = piece({
  id: 'in_i123_5_dog',
  name: 'Balloon dog, being tested',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('flamingo'), s: size('How big he goes', 2.5, 1.4, 3.2, 0.1) },
  build(o, m) {
    m.part('oak', (t) => soft(t, -0.42, 0.42, 0, 0.1, -0.7, 0.7, 0.03), satin);
    m.part(
      'steel',
      (t) => {
        drum(t, 0, 0.55, 0.1, 0.42, 0.1, 12, 0.03);
        rod(t, v(0, 0.42, 0.55), v(0, 0.62, 0.55), 0.02, 5);
        rod(t, v(-0.14, 0.62, 0.55), v(0.14, 0.62, 0.55), 0.028, 6);
      },
      shiny,
    );
    // Twisted out of one long balloon; his nose to −z, his feet at 0.
    const dog = (k: number, c: string) =>
      m.at({ scale: k }, () => {
        m.part(
          c,
          (t) => {
            pipe(
              t,
              [v(0, 0.3, 0.2), v(0, 0.3, 0.15), v(0, 0.3, -0.13), v(0, 0.3, -0.18)],
              [0.02, 0.09, 0.09, 0.02],
              10,
            );
            for (const z of [-0.2, 0.2])
              for (const q of SIDES)
                pipe(
                  t,
                  [v(q * 0.05, 0.28, z), v(q * 0.07, 0.24, z), v(q * 0.08, 0.05, z), v(q * 0.08, 0.0, z)],
                  [0.02, 0.06, 0.06, 0.02],
                  8,
                );
            pipe(
              t,
              [v(0, 0.32, -0.2), v(0, 0.36, -0.22), v(0, 0.5, -0.25), v(0, 0.54, -0.26)],
              [0.02, 0.06, 0.06, 0.02],
              8,
            );
            for (const q of SIDES)
              pipe(
                t,
                [
                  v(q * 0.02, 0.54, -0.25),
                  v(q * 0.06, 0.58, -0.24),
                  v(q * 0.11, 0.7, -0.2),
                  v(q * 0.12, 0.74, -0.19),
                ],
                [0.02, 0.055, 0.05, 0.015],
                8,
              );
            pipe(
              t,
              [v(0, 0.54, -0.27), v(0, 0.545, -0.31), v(0, 0.52, -0.46), v(0, 0.515, -0.5)],
              [0.02, 0.07, 0.065, 0.02],
              8,
            );
            pipe(
              t,
              [v(0, 0.33, 0.2), v(0, 0.4, 0.23), v(0, 0.56, 0.3), v(0, 0.6, 0.31)],
              [0.02, 0.045, 0.035, 0.012],
              7,
            );
          },
          { gloss: 1 },
        );
        m.part(
          'ink',
          (t) => {
            for (const q of SIDES) ball(t, q * 0.055, 0.585, -0.34, 0.017, 1.2, 6, 4);
            ball(t, 0, 0.525, -0.505, 0.022, 0.8, 6, 4);
          },
          shiny,
        );
      });
    const SIZES = [1, 0.5 + o.s * 0.2, 0.42 + o.s * 0.36, 0.3 + o.s * 0.58, 0.1 + o.s * 0.82, o.s];
    const PUFF = 0.62;
    const bang = 0.35 + PUFF * 5 + 0.75;
    // Where he goes: round the works, by way of everything.
    const way = [
      v(0, 0.9, -0.1),
      v(-2.4, 2.6, -0.6),
      v(1.4, 1.5, -1.5),
      v(-1.5, 3.3, 0.7),
      v(0.9, 2.7, 1.2),
      v(-0.15, 0.55, -0.5),
    ];
    const leg = 0.46;
    const end = bang + leg * 5;
    m.toy(
      {
        name: 'balloon dog',
        kind: 'once',
        secs: end + 3,
        sound: 'steam',
        then: [
          ...[1, 2, 3, 4, 5].map((i): ['squeak', number, number] => [
            'squeak',
            0.35 + i * PUFF - 0.1,
            i * 3 - 6,
          ]),
          ['pop', bang],
          ['whee', bang + 0.1],
          ['parp', bang + 0.9, 5],
          ['parp', bang + 1.5, 8],
          ['thump', end],
          ['woof', end + 1.2, 4],
        ],
        says: [
          'Bigger! …Bigger! …Big enough. BIG ENOUGH.',
          'That was the test. He passed. He passed everybody.',
          'Good boy. Down. DOWN. Oh, he is down.',
          'He’s done four hundred. He loves it.',
        ],
      },
      () => {
        const spot = (make: () => void) => m.at({ at: [0, 0.1, -0.12] }, make);
        m.vanish([0, 0.1, 0], () => spot(() => dog(1, o.skin)), { after: 0.35 + PUFF, flat: true });
        m.far(() => {
          for (let i = 1; i < SIZES.length; i++)
            m.cue({ after: 0.35 + i * PUFF, lasts: i === 5 ? 0.75 : PUFF }, () =>
              m.move({ k: 'show', at: [0, 0.1, -0.12], flat: true }, () =>
                m.move(
                  { k: 'swing', axis: [0, 0, 1], at: [0, 0.1, 0], by: 0.03 + i * 0.008, every: 0.21 },
                  () => spot(() => dog(SIZES[i]!, i > 3 ? `${o.skin}+` : o.skin)),
                ),
              ),
            );
          for (let i = 0; i < 10; i++)
            m.passes(
              [cos(i * 0.628) * 1.2, 0.7, sin(i * 0.628) * 1.2],
              () => m.part('snow', (t) => ball(t, 0, 1, 0, 0.11, 0.8, 6, 4), { casts: false }),
              {
                after: bang,
                lasts: 0.45,
              },
            );
          for (let i = 0; i + 1 < way.length; i++) {
            const [a, b] = [way[i]!, way[i + 1]!];
            m.passes(
              [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
              () =>
                m.move({ k: 'spin', axis: [0, 0, 1], at: a, rate: 2.2 }, () =>
                  m.at({ at: [a[0], a[1] - 0.3, a[2]], deg: b[0] > a[0] ? -90 : 90, scale: 1 }, () =>
                    dog(1.05 - i * 0.12, o.skin),
                  ),
                ),
              { after: bang + i * leg, lasts: leg, up: 0.35 },
            );
          }
          // Flat out.
          m.appear(
            [-0.15, 0.1, -0.5],
            () =>
              m.at({ at: [-0.15, 0.13, -0.42], tip: 90, deg: 30, scale: 0.95 }, () =>
                m.at({ at: [0, 0, 0] }, () => dog(0.8, `${o.skin}-`)),
              ),
            { after: end, flat: true },
          );
        });
      },
    );
    m.solid(-0.42, 0.42, -0.7, 0.7, 0.8);
  },
});

/** Everybody on the pump talks like this. */
export const pump = piece({
  id: 'in_i123_5_pump',
  name: 'Gas, and those who are at it',
  shelf: 'work',
  zero: 'middle',
  params: { n: count('Bottles', 3, 1, 4) },
  build(o, m) {
    for (let i = 0; i < o.n; i++)
      m.part(
        (['tomato', 'sunflower', 'lagoon', 'plum'] as const)[i]!,
        (t) =>
          lathe(
            t,
            [
              p(0, 0),
              p(0.22, 0),
              p(0.23, 0.05),
              p(0.23, 1.1),
              p(0.17, 1.26),
              p(0.07, 1.33),
              p(0.07, 1.4),
              p(0, 1.4),
            ],
            14,
            (i - (o.n - 1) / 2) * 0.5 + 0.35,
            0.25,
          ),
        shiny,
      );
    m.part(
      'brass',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const x = (i - (o.n - 1) / 2) * 0.5 + 0.35;
          hoop(t, x, 1.45, 0.25, 0.09, 0.022, 10, 4);
        }
      },
      shiny,
    );
    m.toy(
      {
        name: 'squeaky man',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: [
          '(Very high) This is a SERIOUS job.',
          '(Very high) I’ve got a deep voice at home.',
          '(Very high) Who said that? Oh. I did.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.18, 0], every: 1.2 }, () =>
          m.at({ at: [-0.75, 0, 0.0], deg: 10 }, () =>
            bod(m, {
              shirt: 'navy',
              skin: SKINTONES[2],
              hair: HAIRS[2],
              cut: 'short',
              wear: 'overalls',
              left: [60, 20],
              right: [84, -6],
              head: () =>
                m.part('bark', (t) => {
                  pipe(
                    t,
                    [
                      v(-0.18, -0.09, -0.24),
                      v(-0.07, -0.06, -0.29),
                      v(0, -0.08, -0.295),
                      v(0.07, -0.06, -0.29),
                      v(0.18, -0.09, -0.24),
                    ],
                    [0.015, 0.045, 0.04, 0.045, 0.015],
                    6,
                  );
                }),
            }),
          ),
        );
        m.move(
          { k: 'flicker', at: [-0.92, 1.0, -0.42], by: 0.16, rate: 0.7 },
          () =>
            m.part(
              'neonpink',
              (t) => {
                ball(t, -0.92, 1.36, -0.44, 0.27, 1.1, 12, 7);
                pipe(t, [v(-0.92, 1.07, -0.44), v(-0.92, 1.0, -0.42)], [0.02, 0.05], 6);
              },
              { gloss: 1 },
            ),
          false,
        );
      },
    );
    m.part('ink', (t) =>
      pipe(
        t,
        bend([0.35 - (o.n - 1) * 0.25, 1.35, 0.2], [-0.3, 0.3, -0.35], [-0.9, 0.98, -0.42], 7),
        0.026,
        5,
      ),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I123-5',
  name: 'Airship works',
  w: 12.8,
  d: 7.8,
  h: 4.7,
  floor: 'boards',
  paper: 'half',
  paint: {
    wall: 'verdigris',
    wall2: 'navy',
    trim: 'white',
    floor: 'honey',
    floor2: 'straw',
    one: 'plum',
    two: 'tomato',
    three: 'sunflower',
    wood: 'larch',
  },
  says: [
    '(Very high) Morning!',
    'What goes up must be tied down.',
    'I weigh myself every day. Here’s hoping.',
    'My hat’s upstairs. There isn’t an upstairs.',
    'Don’t let go of anything you like.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.4, w: 1.7, h: 2.3, c: 'plum' },
    { kind: 'window', wall: 'back', along: -4.6, w: 2.4, h: 2, up: 1.6, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'back', along: 4.6, w: 2.4, h: 2, up: 1.6, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'left', along: 0, w: 2.6, h: 2, up: 1.6, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'front', along: 4, w: 1.9, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'front', along: -4.4, w: 1.9, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i123_5_airship', at: [-1.0, 0, 1.8], o: { l: 7 } },
    { p: 'in_i123_5_desk', at: [4.6, 0, 1.3], deg: 24 },
    { p: 'in_i123_5_lunch', at: [0.7, 0, -1.5], deg: 6 },
    { p: 'in_i123_5_dog', at: [2.5, 0, 0.25], deg: 28 },
    { p: 'in_i123_5_hedgehog', at: [-2.6, 0, -1.4], deg: -24 },
    { p: 'in_i123_5_pump', at: [4.4, 0, -1.9], deg: 24 },
    { p: 'in_workbench', wall: ['right', -1.5], o: { w: 2.0, of: 'none' } },
    { p: 'in_w2_lunch', at: [-4.9, 0, -2.9], deg: -14, o: { skin: 'three' } },
    { p: 'in_w2_lamp', at: [-3.6, 0, -1.6], o: { drop: 1.6, skin: 'sunflower' } },
    { p: 'in_w2_lamp', at: [0.6, 0, -2.4], o: { drop: 1.6, skin: 'sunflower' } },
    { p: 'in_doormat', at: [-0.4, 0, -3.55], o: { w: 1.4 } },
  ],
};
export default room;
