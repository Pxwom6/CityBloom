import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, board, cos, drum, facing, hoop, pipe, round, sin, soft, v } from '../../../../inside/shapes';
import {
  appears,
  around,
  bod,
  bx,
  disc,
  flat,
  folk,
  HAIRS,
  lit,
  mat,
  matt,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  SKINTONES,
  slab,
  TAU,
} from './_works-two';

/** The magnet works: anything that isn't tied down is up there, and so is the foreman. */

/** A horseshoe of a magnet in the plane z = 0, hanging open end down, its poles' ends at y 0. */
function shoe(m: RoomMaker, c: string, w: number, h: number, k: number): void {
  const r = w / 2 - k;
  const arc = (y0: number) => [
    v(r, y0, 0),
    v(r, h - w / 2, 0),
    ...Array.from({ length: 9 }, (_, i) =>
      v(cos(((i + 1) / 10) * 3.14159) * r, h - w / 2 + sin(((i + 1) / 10) * 3.14159) * r, 0),
    ),
    v(-r, h - w / 2, 0),
    v(-r, y0, 0),
  ];
  m.part(c, (t) => pipe(t, arc(k * 1.5), k, 14), shiny);
  m.part(
    'chrome',
    (t) => {
      for (const s of SIDES)
        pipe(
          t,
          [v(s * r, 0, 0), v(s * r, k * 0.1, 0), v(s * r, k * 1.55, 0)],
          [k * 0.9, k * 1.03, k * 1.03],
          14,
        );
    },
    shiny,
  );
}

/** The big one: switch it off to get your spoons back, and him. */
export const bigShoe = piece({
  id: 'in_i123_4_big',
  name: 'Big magnet',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato'), h: size('Ceiling at', 4, 3.4, 5, 0.1) },
  build(o, m) {
    const y = o.h - 1.95;
    m.part(
      'steel',
      (t) => {
        rod(t, v(0, o.h - 0.25, 0), v(0, o.h, 0), 0.12, 8);
        for (const s of SIDES) rod(t, v(s * 0.55, o.h - 0.42, 0), v(s * 0.95, o.h, 0), 0.03, 5);
      },
      satin,
    );
    m.at({ at: [0, y, 0] }, () => shoe(m, o.skin, 2.8, 1.76, 0.36));
    m.at({ at: [0, y, 0] }, () =>
      m.part(
        'neonblue',
        (t) => {
          // Which way it pulls.
          for (const s of SIDES)
            for (const k of [0, 1, 2]) {
              const q = Array.from({ length: 7 }, (_, i) =>
                v(
                  s * 1.13 + (i / 6 - 0.5) * (0.55 + k * 0.22),
                  -0.18 - k * 0.2 - sin((i / 6) * 3.14159) * 0.11,
                  0,
                ),
              );
              pipe(t, q, 0.014, 4);
            }
        },
        { glow: 0.9, casts: false },
      ),
    );
    // On the floor: where it all comes down.
    m.part(
      'sunflower',
      (t) => {
        for (let i = 0; i < 24; i += 2) {
          const q = (a: number, r: number) =>
            v(cos((a / 24) * TAU) * r * 1.35, 0.021, sin((a / 24) * TAU) * r);
          facing(t, [q(i, 1.5), q(i + 1, 1.5), q(i + 1, 1.36), q(i, 1.36)], [0, 1, 0]);
        }
      },
      flat,
    );
    m.toy(
      {
        name: 'big magnet',
        kind: 'once',
        secs: 7,
        sound: 'clunk',
        then: [
          ['crash', 0.4],
          ['boing', 0.75, -3],
          ['hum', 2.4],
          ['gong', 3.0],
          ['clunk', 3.3, 4],
          ['clunk', 3.6, 7],
          ['honk', 3.95],
        ],
        says: [
          'OFF! …ON! Thank you. I had an itch.',
          'He’s got metal buttons. He’s not getting down till he’s got wooden ones.',
          'You look taller from up here! No, shorter. No — is that my sandwich?',
          'It’s the only way he’ll do the ceiling.',
        ],
      },
      () => {
        // The foreman, by his buttons, head down, with his tea still in the cup (it is a magnetic cup).
        // Off: down it all comes. On: up it goes again, with whatever was nearby.
        const falls = (by: number, make: () => void) =>
          m.cue({ after: 0.12, lasts: 2.75 }, () => m.move({ k: 'open', way: [0, -by, 0] }, make));
        m.far(() => {
          for (let i = 0; i < 10; i++) {
            const [c, s] = [cos(i * 0.628 + 0.3), sin(i * 0.628 + 0.3)];
            const [px, pz] = [c * (2.6 + 0.3 * (i % 3)), s * 1.9 - 0.6];
            const [ex, ez] = [(i % 2 ? 1 : -1) * 1.04 + c * 0.3, s * 0.25];
            const thing = () => {
              const k = i % 4;
              m.part(
                ['chrome', 'gold', 'lagoon', 'sunflower'][k]!,
                (t) => {
                  if (k === 0) {
                    rod(t, v(0, 0, -0.2), v(0, 0, 0.1), 0.022, 5);
                    ball(t, 0, 0, 0.17, 0.08, 0.5, 8, 4);
                  } else if (k === 1) {
                    rod(t, v(0, 0, -0.18), v(0, 0, 0.08), 0.026, 6);
                    ball(t, 0, 0, 0.16, 0.1, 0.4, 8, 4);
                    bx(t, 0.06, -0.02, -0.14, 0.1, 0.04, 0.05, 0.006);
                  } else drum(t, 0, 0, -0.09, 0.12, 0.09, 12, 0.012);
                },
                shiny,
              );
            };
            m.passes([ex - px, y - 0.12, ez - pz], () => m.at({ at: [px, 0.1, pz], deg: i * 50 }, thing), {
              after: 2.95 + (i % 5) * 0.09,
              lasts: 0.45,
            });
            m.appear([ex, y - 0.05, ez], () => m.at({ at: [ex, y - 0.02, ez], deg: i * 50 }, thing), {
              after: 3.4 + (i % 5) * 0.09,
              flat: true,
            });
          }
        });
        falls(y - 1.72, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [1.04, y, 0], by: 0.07, every: 2.4 }, () =>
            m.at({ at: [1.04, y + 0.02, 0], tip: 180 }, () =>
              bod(m, {
                shirt: 'marigold',
                skin: SKINTONES[1],
                hair: HAIRS[2],
                cut: 'short',
                wear: 'overalls',
                left: [22, 26],
                right: [78, 6],
                waves: { arm: 'left', by: 0.35, every: 1.1 },
                holds: {
                  right: () => {
                    m.part('snow', (t) => drum(t, 0, -0.08, -0.06, 0.1, 0.07, 10, 0.01), shiny);
                  },
                },
                head: () => {
                  m.part(
                    'sunflower',
                    (t) => {
                      ball(t, 0, 0.1, 0.01, 0.27, 0.72, 13, 6);
                      drum(t, 0, 0, 0.08, 0.12, 0.33, 16, 0.02);
                    },
                    shiny,
                  );
                  m.part('bark', (t) =>
                    pipe(
                      t,
                      [v(-0.12, -0.075, -0.25), v(0, -0.05, -0.28), v(0.12, -0.075, -0.25)],
                      [0.022, 0.05, 0.022],
                      6,
                    ),
                  );
                },
              }),
            ),
          ),
        );
        // The cutlery, the watch, the colander, the key; and a horseshoe, visiting.
        const x = -1.04;
        for (const k of [0, 1])
          falls(y - (k ? 0.72 : 0.95), () => {
            m.at({ at: [x, y, 0] }, () => {
              if (k) {
                m.part(
                  'chrome',
                  (t) => {
                    for (const [a, b, s] of [
                      [-0.3, -0.12, 1],
                      [0.05, -0.28, 1.1],
                      [0.32, -0.05, 0.95],
                    ] as const) {
                      rod(t, v(a, 0, b), v(a, -0.36 * s, b), 0.022, 5);
                      ball(t, a, -0.45 * s, b, 0.085, 1.35, 8, 5);
                    }
                    rod(t, v(-0.16, 0, 0.14), v(-0.16, -0.36, 0.14), 0.022, 5);
                    for (const s of [-1, 0, 1])
                      rod(t, v(-0.16 + s * 0.045, -0.38, 0.14), v(-0.16 + s * 0.045, -0.54, 0.14), 0.014, 4);
                    slab(t, -0.16, -0.4, 0.14, 0.13, 0.05, 0.03);
                  },
                  shiny,
                );
                m.part(
                  'gold',
                  (t) => {
                    pipe(t, [v(0.2, -0.5, -0.3), v(0.2, -0.5, -0.26)], 0.13, 14);
                    for (let i = 0; i < 8; i++) hoop(t, 0.2, -0.36 + i * 0.045, -0.28, 0.022, 0.009, 6, 3);
                  },
                  shiny,
                );
                m.part('snow', (t) => pipe(t, [v(0.2, -0.5, -0.305), v(0.2, -0.5, -0.31)], 0.1, 12));
                m.part('ink', (t) => {
                  rod(t, v(0.2, -0.5, -0.32), v(0.2, -0.43, -0.32), 0.01, 4);
                  rod(t, v(0.2, -0.5, -0.32), v(0.25, -0.5, -0.32), 0.01, 4);
                });
              } else {
                m.part(
                  'lagoon',
                  (t) => {
                    // A frying pan with an egg that has stayed in.
                    pipe(t, [v(-0.46, -0.22, -0.02), v(-0.52, -0.22, -0.02)], 0.25, 14);
                    rod(t, v(-0.49, -0.45, -0.02), v(-0.49, -0.86, -0.02), 0.03, 6);
                  },
                  shiny,
                );
                m.part(
                  'brass',
                  (t) => {
                    hoop(t, 0, 0, 0, 0, 0, 3, 3);
                    rod(t, v(0.18, 0, 0.26), v(0.18, -0.4, 0.26), 0.028, 6);
                    pipe(
                      t,
                      Array.from({ length: 11 }, (_, i) =>
                        v(0.18 + cos((i / 10) * TAU) * 0.1, -0.5 + sin((i / 10) * TAU) * 0.1, 0.26),
                      ),
                      0.028,
                      5,
                    );
                    for (const q of [0.04, 0.13]) bx(t, 0.24, -q - 0.05, 0.26, 0.11, 0.05, 0.03, 0.006);
                  },
                  shiny,
                );
              }
            });
          });
      },
    );
    m.lamp([-0.1, y - 0.5, -1.2], 'bulb', 1.8, 5);
    m.place([1.35, 0, -1.2], 'watch', 'stand', 180);
  },
});

/** They were introduced on Monday. It isn't clear who is chasing. */
export const carts = piece({
  id: 'in_i123_4_carts',
  name: 'Two magnets, going round',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How wide', 1.15, 0.8, 2, 0.05) },
  build(o, m) {
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 26; i++) {
          const q = (a: number, r: number) => v(cos((a / 26) * TAU) * r, 0.02, sin((a / 26) * TAU) * r);
          facing(
            t,
            [q(i, o.r - 0.03), q(i + 0.55, o.r - 0.03), q(i + 0.55, o.r + 0.03), q(i, o.r + 0.03)],
            [0, 1, 0],
          );
        }
      },
      flat,
    );
    m.toy(
      {
        name: 'magnets, courting',
        on: true,
        sound: 'squeak',
        says: [
          'She’s his opposite. That’s the trouble.',
          'They’ve been round nine thousand times. Neither one will say.',
          'If he ever turns round, that’s the wedding.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.16 }, () => {
          [0, 1].forEach((k) =>
            m.at({ deg: k * 72 }, () =>
              m.at({ at: [0, 0.02, o.r] }, () => {
                m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.4, phase: k * 0.5 }, () => {
                  m.part(
                    'ink',
                    (t) => {
                      for (const s of SIDES)
                        for (const z of SIDES)
                          pipe(t, [v(s * 0.17, 0.075, z * 0.13), v(s * 0.17, 0.075, z * 0.18)], 0.075, 10);
                    },
                    matt,
                  );
                  const [c, tip] = k ? ['lagoon', 'flamingo'] : ['tomato', 'sunflower'];
                  m.at({ at: [0, 0.33, 0], deg: 90 }, () =>
                    m.at({ lean: 90 }, () =>
                      m.at({ at: [0, -0.32, 0] }, () => shoe(m, c!, 0.5, 0.58, 0.095)),
                    ),
                  );
                  m.part(
                    'snow',
                    (t) => {
                      for (const s of SIDES) ball(t, -0.02, 0.5, s * 0.1, 0.08, 1, 8, 5);
                    },
                    shiny,
                  );
                  m.part(
                    'ink',
                    (t) => {
                      for (const s of SIDES) ball(t, k ? 0.05 : 0.055, 0.51, s * 0.1, 0.045, 1, 7, 4);
                      if (k)
                        for (const s of SIDES)
                          for (const q of [-1, 1])
                            rod(
                              t,
                              v(0.02, 0.56, s * 0.1 + q * 0.03),
                              v(0.06, 0.63, s * 0.1 + q * 0.05),
                              0.009,
                              3,
                            );
                    },
                    shiny,
                  );
                  // His flower; her bow.
                  m.part(
                    tip!,
                    (t) => {
                      if (k) for (const s of SIDES) ball(t, -0.12, 0.6, s * 0.08, 0.08, 0.75, 7, 4);
                      else around(5, (c2, s2) => ball(t, 0.4, 0.62 + c2 * 0.055, s2 * 0.055, 0.04, 1, 6, 3));
                    },
                    satin,
                  );
                  if (!k) m.part('leaf', (t) => rod(t, v(0.3, 0.34, 0), v(0.4, 0.6, 0), 0.014, 4));
                });
                if (k === 1)
                  m.move({ k: 'ride', way: [0, 0.55, 0], every: 1.4, phase: 0 }, () =>
                    appears(m, [0, 0.75, 0], () =>
                      m.part(
                        'flamingo',
                        (t) => {
                          for (const s of SIDES) ball(t, 0, 0.8, s * 0.045, 0.06, 1, 7, 4);
                          pipe(t, [v(0, 0.78, 0), v(0, 0.68, 0)], [0.08, 0.005], 7);
                        },
                        lit,
                      ),
                    ),
                  );
              }),
            ),
          );
        }),
    );
  },
});

/** The floor knows where north is. */
export const compass = piece({
  id: 'in_i123_4_compass',
  name: 'Compass floor',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How wide', 1.5, 0.8, 2.4, 0.05) },
  build(o, m) {
    const r = o.r;
    m.part('snow', (t) => disc(t, 0, 0.022, 0, r, 34), { ...flat, gloss: 0.4 });
    m.part(
      'navy',
      (t) => {
        hoop(t, 0, 0.022, 0, r, 0.045, 36, 4);
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * TAU + TAU / 8;
          facing(
            t,
            [
              v(cos(a) * r * 0.62, 0.032, sin(a) * r * 0.62),
              v(cos(a + 0.785) * r * 0.16, 0.032, sin(a + 0.785) * r * 0.16),
              v(0, 0.032, 0),
              v(cos(a - 0.785) * r * 0.16, 0.032, sin(a - 0.785) * r * 0.16),
            ],
            [0, 1, 0],
          );
        }
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU;
          rod(
            t,
            v(cos(a) * r * 0.86, 0.03, sin(a) * r * 0.86),
            v(cos(a) * r * 0.95, 0.03, sin(a) * r * 0.95),
            0.014,
            4,
          );
        }
      },
      { gloss: 0.3, casts: false },
    );
    m.toy(
      {
        name: 'compass',
        kind: 'once',
        secs: 3,
        sound: 'whee',
        says: [
          'North! No — it’s pointing at Dave’s belt.',
          'That way’s the kettle. That’s all you need to know.',
          'Twelve paces east, dig, say sorry to the plumber.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 1.3, every: 2.1 }, () => {
          m.at({ deg: -24 }, () => {
            for (const s of SIDES)
              m.part(
                s > 0 ? 'tomato' : 'steel',
                (t) => {
                  for (const e of SIDES)
                    facing(t, [v(0, 0.1, s * r * 0.8), v(e * r * 0.15, 0.06, 0), v(0, 0.13, 0)], [e, 1.5, 0]);
                },
                shiny,
              );
            m.part('brass', (t) => drum(t, 0, 0, 0.05, 0.16, 0.09, 14, 0.02), shiny);
          });
        }),
    );
  },
});

/** The fridge. It's what they are for. */
export const fridge = piece({
  id: 'in_i123_4_fridge',
  name: 'Fridge with everything on it',
  shelf: 'work',
  zero: 'back',
  params: { skin: skin('snow') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.72, 0.72, 0.06, 1.0, -0.72, 0, 0.09);
        soft(t, -0.72, 0.72, 1.02, 2.15, -0.72, 0, 0.09);
      },
      shiny,
    );
    m.part(
      'chrome',
      (t) => {
        soft(t, -0.62, -0.54, 0.62, 0.9, -0.82, -0.72, 0.02);
        soft(t, -0.62, -0.54, 1.14, 1.5, -0.82, -0.72, 0.02);
        for (const s of SIDES) drum(t, s * 0.55, -0.55, 0, 0.08, 0.07, 9, 0.01);
      },
      shiny,
    );
    m.toy(
      {
        name: 'fridge',
        kind: 'once',
        secs: 2.6,
        sound: 'pop',
        says: [
          'There’s one yoghurt. There’s a hundred and forty magnets.',
          'The shopping list says “magnets”.',
          '“To Dad.” It’s a horse. It’s a bus. It’s YOU.',
        ],
      },
      () => {
        const put: [number, number, string][] = [
          [0.42, 1.92, 'tomato'],
          [0.24, 1.94, 'sunflower'],
          [0.06, 1.91, 'meadow'],
          [-0.12, 1.95, 'lagoon'],
          [-0.32, 1.9, 'plum'],
          [0.5, 1.2, 'coral'],
          [-0.36, 0.42, 'blue'],
          [0.3, 0.3, 'marigold'],
        ];
        put.forEach(([x, y, c], i) =>
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [x, y, -0.74], by: 0.5, every: 0.5 + (i % 3) * 0.2 },
            () =>
              m.part(
                c,
                (t) => {
                  if (i % 4 === 0) board(t, round(10, 0.075, x, y), -0.765, 0.04);
                  else if (i % 4 === 1) bx(t, x, y - 0.07, -0.745, 0.13, 0.14, 0.04, 0.012);
                  else if (i % 4 === 2)
                    board(
                      t,
                      [
                        [x - 0.09, y - 0.07],
                        [x + 0.09, y - 0.07],
                        [x, y + 0.09],
                      ],
                      -0.765,
                      0.04,
                    );
                  else {
                    rod(t, v(x - 0.06, y, -0.75), v(x + 0.06, y, -0.75), 0.03, 6);
                    rod(t, v(x, y - 0.07, -0.75), v(x, y + 0.07, -0.75), 0.03, 6);
                  }
                },
                shiny,
              ),
          ),
        );
        m.part(
          'ivory',
          (t) => {
            slab(t, 0.12, 1.24, -0.73, 0.52, 0.52, 0.012);
            slab(t, 0.12, 0.42, -0.73, 0.36, 0.42, 0.012);
          },
          matt,
        );
        m.part(
          'lagoon',
          (t) => {
            // A drawing of Dad, holding a magnet, by somebody small.
            for (const s of SIDES)
              rod(t, v(0.12 + s * 0.05, 1.3, -0.745), v(0.12 + s * 0.02, 1.44, -0.745), 0.012, 4);
            rod(t, v(0.12, 1.42, -0.745), v(0.12, 1.56, -0.745), 0.02, 4);
            rod(t, v(-0.04, 1.54, -0.745), v(0.28, 1.5, -0.745), 0.012, 4);
          },
          { casts: false },
        );
        m.part('coral', (t) => plate(t, 0.12, 1.63, -0.738, 0.07, 0.012, 11), { casts: false });
        m.part(
          'ink',
          (t) => {
            for (let i = 0; i < 5; i++)
              slab(t, 0.12, 0.5 + i * 0.065, -0.738, 0.26 - (i % 2) * 0.08, 0.018, 0.006);
          },
          { casts: false },
        );
      },
    );
    // On top: a box of flakes, a cactus.
    m.part('sunflower', (t) => bx(t, 0.35, 2.15, -0.35, 0.3, 0.42, 0.14, 0.01), satin);
    m.part('tomato', (t) => plate(t, 0.35, 2.36, -0.42, 0.1, 0.01, 11));
    m.part('terracotta', (t) => drum(t, -0.3, -0.35, 2.15, 2.31, 0.12, 11, 0.01, 0.15));
    m.part(
      'leaf',
      (t) => {
        ball(t, -0.3, 2.44, -0.35, 0.13, 1.35, 9, 6);
        ball(t, -0.17, 2.47, -0.35, 0.06, 1.2, 7, 4);
      },
      matt,
    );
  },
});

/** Everything they have today, from "holds a note" to "holds a bus". */
export const range = piece({
  id: 'in_i123_4_range',
  name: 'Magnets, by size',
  shelf: 'work',
  zero: 'back',
  params: { skin: skin('navy') },
  build(o, m) {
    m.part(o.skin, (t) => soft(t, -1.7, 1.7, 0, 0.5, -0.66, 0, 0.04, true), satin);
    m.part('snow', (t) => soft(t, -1.75, 1.75, 0.5, 0.56, -0.7, 0, 0.02), satin);
    m.solid(-1.75, 1.75, -0.7, 0, 1.5);
    const all = [
      [1.52, 0.17, 'tomato', 'Holds: a note.'],
      [1.2, 0.27, 'tomato', 'Holds: a note from school.'],
      [0.76, 0.42, 'tomato', 'Holds: a door.'],
      [0.12, 0.62, 'tomato', 'Holds: a grudge.'],
      [-0.86, 0.98, 'tomato', 'Holds: a bus. It’s got one. The driver’s been very nice.'],
    ] as const;
    all.forEach(([x, w, c, say], i) =>
      m.toy({ name: 'magnet', kind: 'once', secs: 0.9, sound: 'chime', note: 12 - i * 4, says: [say] }, () =>
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.45 }, () =>
          m.at({ at: [x, 0.56 + w * 1.12, -0.34], tip: 180 }, () => shoe(m, c, w, w * 1.12, w * 0.17)),
        ),
      ),
    );
    // The bus.
    m.at({ at: [-0.86, 0.56 + 1.13, -0.34] }, () => {
      m.part('sunflower', (t) => bx(t, 0, 0.08, 0, 0.92, 0.36, 0.3, 0.04), shiny);
      m.part(
        'ice',
        (t) => {
          for (let i = 0; i < 4; i++) bx(t, -0.33 + i * 0.22, 0.24, 0, 0.17, 0.13, 0.31, 0.01);
        },
        { gloss: 1 },
      );
      m.part('ink', (t) => {
        for (const s of SIDES) pipe(t, [v(s * 0.28, 0.09, -0.16), v(s * 0.28, 0.09, 0.16)], 0.085, 11);
      });
    });
  },
});

/** Whoever has the job of getting him down. */
export const cat = piece({
  id: 'in_i123_4_cat',
  name: 'Cat with a bell on',
  shelf: 'pets',
  zero: 'middle',
  params: { skin: skin('soot') },
  build(o, m) {
    m.toy(
      {
        name: 'cat with a bell on',
        kind: 'once',
        secs: 2.6,
        sound: 'meow',
        says: ['She walks round it. She’s learnt.', 'Went in for the fish. Came out with the pan.'],
      },
      () => {
        folk(m, {
          c: o.skin,
          belly: 'snow',
          muzzle: 'snow',
          ear: 'cat',
          tail: 'long',
          arms: 'down',
          body: () => {
            m.part('tomato', (t) => hoop(t, 0, 0.5, -0.01, 0.12, 0.035, 12, 5));
            // The bell has seen the magnet.
            m.part(
              'gold',
              (t) => {
                rod(t, v(0, 0.52, -0.13), v(0.12, 0.7, -0.38), 0.008, 3);
                ball(t, 0.14, 0.73, -0.42, 0.055, 1, 8, 5);
              },
              shiny,
            );
          },
        });
      },
    );
  },
});

/** Iron filings, and a man who could never make up his mind about his beard. */
export const barber = piece({
  id: 'in_i123_4_barber',
  name: 'Magnet barber',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('sunflower', 'Board') },
  build(o, m) {
    m.solid(-0.85, 0.85, -0.2, 0.32, 2.1);
    m.part(
      'larch',
      (t) => {
        for (const s of SIDES) rod(t, v(s * 0.55, 0, -0.14), v(s * 0.42, 1.2, 0.04), 0.045, 6);
        rod(t, v(0, 0, 0.32), v(0, 1.3, 0.08), 0.045, 6);
      },
      satin,
    );
    m.part(o.skin, (t) => soft(t, -0.85, 0.85, 0.42, 2.14, -0.03, 0.06, 0.03), shiny);
    m.part('ivory', (t) => slab(t, 0, 0.52, -0.036, 1.5, 1.52, 0.012), satin);
    // The man himself, as bald as an egg to begin with.
    m.part(
      '#f0b98d',
      (t) => {
        board(t, round(24, 0.42, 0, 1.26, 1.1), -0.06, 0.02);
        for (const s of SIDES) board(t, round(10, 0.09, s * 0.44, 1.26), -0.058, 0.016);
      },
      { casts: false },
    );
    m.part(
      'ink',
      (t) => {
        for (const s of SIDES) plate(t, s * 0.15, 1.36, -0.062, 0.05, 0.012, 10);
        pipe(t, [v(-0.12, 1.06, -0.075), v(0, 1.01, -0.075), v(0.12, 1.06, -0.075)], 0.016, 4);
      },
      { casts: false },
    );
    m.part('coral', (t) => ball(t, 0, 1.22, -0.08, 0.075, 1, 9, 5), satin);
    m.toy(
      {
        name: 'magnet barber',
        sound: 'scratch',
        says: [
          'Beard… fringe. Beard… fringe. Sir? SIR?',
          'A little off the top. And on to the bottom.',
          'He was after a moustache. We got carried away.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, 0.8, 0] }, () => {
          const at = (i: number) => {
            const a = 3.35 + ((i * 0.618) % 1) * 2.75;
            const r = 0.27 + ((i * 0.37) % 1) * 0.24;
            return [cos(a) * r, 1.2 + sin(a) * r * 1.05, a] as const;
          };
          m.part(
            'coal',
            (t) => {
              for (let i = 0; i < 74; i++) {
                const [x, y, a] = at(i);
                const k = a + ((i % 5) - 2) * 0.22;
                rod(t, v(x, y, -0.075), v(x + cos(k) * 0.11, y + sin(k) * 0.11, -0.1), 0.016, 3);
              }
            },
            { gloss: 0.6, casts: false },
          );
          // The comb is a magnet.
          m.at({ at: [0.02, 0.62, -0.13], tip: 180 }, () =>
            m.at({ at: [0, -0.06, 0] }, () => shoe(m, 'tomato', 0.34, 0.32, 0.055)),
          );
        }),
    );
  },
});

/** He only came in to ask the way. */
export const knight = piece({
  id: 'in_i123_4_knight',
  name: 'Knight, leaving',
  shelf: 'show',
  zero: 'middle',
  params: { plume: skin('tomato', 'Feather') },
  build(o, m) {
    m.part(
      'slate',
      (t) => {
        // Two long marks on the floor. That is as far as he got.
        for (const s of SIDES) mat(t, s * 0.13 - 0.05, s * 0.13 + 0.05, -0.95, 0.25, 0.016);
      },
      flat,
    );
    m.toy(
      {
        name: 'knight',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: [
          'I only came in to ask the WAY!',
          'I’ve been leaving since ten.',
          'It’s fine. It’s fine. Could you hold my — no? No.',
          'My horse is outside. My horse was SENSIBLE.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0, 0.42], every: 3 }, () =>
          m.at({ lean: 21, scale: 1.12 }, () => {
            bod(m, {
              shirt: 'chrome',
              skin: 'chrome',
              cut: 'bald',
              trousers: 'steel',
              shoes: 'chrome',
              left: [94, 14],
              right: [128, 30],
              waves: { arm: 'right', by: 0.5, every: 0.5 },
              body: () => {
                m.part('tomato', (t) => soft(t, -0.19, 0.19, 0.42, 0.98, -0.2, 0.2, 0.06), matt);
                m.part('snow', (t) => {
                  slab(t, 0, 0.52, -0.205, 0.07, 0.4, 0.02);
                  slab(t, 0, 0.72, -0.205, 0.26, 0.07, 0.02);
                });
              },
              head: () => {
                m.part(
                  'chrome',
                  (t) => {
                    drum(t, 0, 0, -0.24, 0.12, 0.285, 16, 0.03);
                    ball(t, 0, 0.1, 0, 0.283, 0.72, 16, 6);
                  },
                  shiny,
                );
                m.part(
                  'ink',
                  (t) => {
                    soft(t, -0.2, 0.2, 0.0, 0.07, -0.3, -0.18, 0.02);
                    for (const x of [-0.08, 0, 0.08]) slab(t, x, -0.16, -0.285, 0.03, 0.09, 0.02);
                  },
                  matt,
                );
                m.part(
                  'snow',
                  (t) => {
                    for (const s of SIDES) ball(t, s * 0.08, 0.035, -0.29, 0.034, 1, 7, 4);
                  },
                  lit,
                );
                m.part(
                  o.plume,
                  (t) =>
                    pipe(
                      t,
                      [v(0, 0.28, 0), v(0, 0.48, 0.05), v(0, 0.58, 0.2), v(0, 0.52, 0.4), v(0, 0.36, 0.52)],
                      [0.03, 0.08, 0.1, 0.09, 0.03],
                      8,
                    ),
                  matt,
                );
              },
            });
          }),
        );
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I123-4',
  name: 'Magnet works',
  w: 11.8,
  d: 7.2,
  h: 4.4,
  shape: 'cut',
  floor: 'concrete',
  paper: 'half',
  paint: {
    wall: 'white',
    wall2: 'navy',
    trim: 'tomato',
    floor: 'periwinkle',
    floor2: 'periwinkle',
    one: 'tomato',
    two: 'navy',
    three: 'sunflower',
  },
  says: [
    'Have you got my keys? No. IT has got my keys.',
    'I came in on a bike. It’s up there somewhere.',
    'Opposites attract. That’s why I’m married.',
    'Don’t wear your good belt.',
    'North pole, south pole, coat pole.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.6, w: 1.6, h: 2.3, c: 'tomato' },
    { kind: 'window', wall: 'back', along: 2.7, w: 2, h: 1.5, up: 1.9, bars: 'cross' },
    { kind: 'window', wall: 'back', along: -2.7, w: 2, h: 1.5, up: 1.9, bars: 'cross' },
    { kind: 'window', wall: 'left', along: 0, w: 2, h: 1.5, up: 1.9, bars: 'cross' },
    { kind: 'window', wall: 'front', along: 3.6, w: 1.9, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'front', along: -4.2, w: 1.7, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i123_4_big', at: [0.2, 0, 1.5], deg: 6, o: { h: 4.4 } },
    { p: 'in_i123_4_range', wall: ['back', -2.6], o: {} },
    { p: 'in_i123_4_fridge', wall: ['back', 3.0] },
    { p: 'in_i123_4_compass', at: [-3.0, 0, -0.9] },
    { p: 'in_i123_4_carts', at: [3.0, 0, -1.7] },
    { p: 'in_i123_4_barber', at: [-4.7, 0, 1.25], deg: -42 },
    { p: 'in_i123_4_cat', at: [4.5, 0, 1.4], deg: 30 },
    { p: 'in_pallet', at: [4.9, 0, -0.1], deg: 70, o: { n: 2, of: 'tins' } },
    { p: 'in_i123_4_knight', at: [-0.75, 0, -1.1], deg: 4 },
    { p: 'in_w2_lunch', at: [0.9, 0, -2.2], deg: -14, o: { skin: 'two' } },
    { p: 'in_w2_lamp', at: [-3.0, 0, -0.9], o: { drop: 1.0, skin: 'tomato' } },
    { p: 'in_w2_lamp', at: [2.9, 0, -1.0], o: { drop: 1.0, skin: 'tomato' } },
    { p: 'in_doormat', at: [-0.6, 0, -3.2], o: { w: 1.4 } },
  ],
};
export default room;
