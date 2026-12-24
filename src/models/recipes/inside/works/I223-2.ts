import { pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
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
  star,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  glass,
  TAU,
  SIDES,
  egg,
  rod,
  plate,
  loop,
  ring,
  appears,
  someone,
  smile,
  splat,
  eyes,
  folk,
  facing2,
  glasses,
  townie,
} from './_works-three';

/** The weather lab: a bit of every kind, each on its own square, and one of them in a jar for its own good. */

/** A cloud, `s` across, by its middle. */
function cloud(t: Tris, x: number, y: number, z: number, s: number): void {
  for (const [a, b, c, r] of [
    [0, 0.06, 0, 0.3],
    [-0.3, 0, 0.03, 0.22],
    [0.3, 0.0, 0, 0.23],
    [-0.13, 0.05, -0.16, 0.2],
    [0.16, 0.03, -0.15, 0.2],
    [0.05, 0.02, 0.17, 0.22],
    [-0.5, -0.05, 0, 0.13],
    [0.5, -0.05, 0.02, 0.14],
  ] as const)
    ball(t, x + a * s, y + b * s, z + c * s, r * s, 0.82, 11, 7);
}
const soft2 = { gloss: 0.1 };

/** The square a weather stands on: raised, with a brass edge and a button that nobody needs to press. */
function plot(m: RoomMaker, w: number, top: string): void {
  m.part('snow', (t) => soft(t, -w / 2, w / 2, 0, 0.14, -w / 2, w / 2, 0.04, true), satin);
  m.part(
    top,
    (t) => soft(t, -w / 2 + 0.09, w / 2 - 0.09, 0.1, 0.17, -w / 2 + 0.09, w / 2 - 0.09, 0.02),
    soft2,
  );
  m.solid(-w / 2, w / 2, -w / 2, w / 2, 1.2);
}

/** A square of weather. */
export const weather = piece({
  id: 'in_i223_2_weather',
  name: 'A square of weather',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    of: pick('Which', ['rain', 'snow', 'sun', 'fog'], 'rain'),
    w: size('How wide', 2.1, 1.5, 3, 0.1),
    up: size('The cloud is this high', 2.65, 1.8, 3.4, 0.05),
  },
  build(o, m) {
    const { w, up } = o;
    if (o.of === 'rain') {
      plot(m, w, 'leaf');
      m.toy(
        {
          name: 'rain',
          on: true,
          sound: 'water',
          says: [
            'Lovely weather for him.',
            'It’s been raining on that duck since April.',
            'Off. Now he’s cross. Look at him.',
            'Scattered showers. All of them here.',
          ],
        },
        () => {
          m.move({ k: 'bob', way: [0.1, 0.05, 0], every: 5 }, () =>
            m.part('periwinkle', (t) => cloud(t, 0, up, 0, 1.6), soft2),
          );
          for (let i = 0; i < 16; i++) {
            const [x, z] = [(speck(i, 1) - 0.5) * w * 0.72, (speck(i, 2) - 0.5) * w * 0.66];
            m.move({ k: 'ride', way: [0, -up + 0.4, 0], every: 0.85, phase: speck(i, 3) }, () =>
              m.part('pool', (t) => pipe(t, [v(x, up - 0.2, z), v(x, up - 0.36, z)], [0.006, 0.026], 5), {
                ...shiny,
                casts: false,
              }),
            );
          }
          m.part('pool', (t) => splat(t, 0, 0.18, 0, w * 0.36, 3, 26), { ...shiny, casts: false });
          for (let i = 0; i < 3; i++)
            m.move(
              { k: 'flicker', at: [(i - 1) * 0.35, 0.19, (i % 2) * 0.3 - 0.15], by: 0.7, rate: 1 + i * 0.2 },
              () =>
                m.part('ice', (t) => ring(t, (i - 1) * 0.35, 0.19, (i % 2) * 0.3 - 0.15, 0.08, 0.11, 14), {
                  ...flat,
                  glow: 0.3,
                }),
            );
        },
      );
      // He has a hat and a bath, and wants for nothing.
      m.toy(
        {
          name: 'duck, delighted',
          kind: 'once',
          secs: 1.6,
          sound: 'quack',
          says: ['Quack!', 'He’s had offers from the sunny one. He won’t hear of it.'],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.2, 0], by: 0.14, every: 0.8 }, () =>
            m.at({ at: [0, 0.17, 0.05], deg: -14, scale: 1.45 }, () => {
              m.part(
                'sunflower',
                (t) => {
                  egg(t, 0, 0.23, 0.05, 0.27, 0.23, 0.36, 13, 8);
                  ball(t, 0, 0.56, -0.13, 0.2, 1, 13, 8);
                  pipe(t, [v(0, 0.3, 0.3), v(0, 0.46, 0.48)], [0.12, 0.02], 7);
                },
                { gloss: 0.6 },
              );
              m.part('marigold', (t) => egg(t, 0, 0.52, -0.34, 0.11, 0.035, 0.11, 9, 4), satin);
              eyes(m, 0, 0.63, -0.28, 0.085, 0.046);
              m.part(
                'tomato',
                (t) => {
                  lathe(
                    t,
                    [p(0.33, 0.66), p(0.2, 0.71), p(0.18, 0.84), p(0.08, 0.9), p(0, 0.9)],
                    16,
                    0,
                    -0.11,
                  );
                },
                shiny,
              );
            }),
          ),
      );
    } else if (o.of === 'snow') {
      plot(m, w, 'paper');
      m.part(
        'paper',
        (t) => {
          for (const [x, z, r] of [
            [-0.55, 0.5, 0.5],
            [0.55, 0.55, 0.42],
            [0.65, -0.35, 0.3],
          ] as const)
            egg(t, x * (w / 2.1), 0.14, z * (w / 2.1), r, 0.16 + r * 0.15, r * 0.8, 12, 5);
        },
        soft2,
      );
      m.toy(
        {
          name: 'snow',
          on: true,
          sound: 'bell',
          note: 12,
          says: [
            'He came to work here in a scarf. He’s staff.',
            'Two inches by lunch. Then we sweep it up and put it back.',
            'Brrr.',
          ],
        },
        () => {
          m.move({ k: 'bob', way: [-0.1, 0.05, 0], every: 6 }, () =>
            m.part('snow', (t) => cloud(t, 0, up, 0, 1.6), soft2),
          );
          for (let i = 0; i < 16; i++) {
            const [x, z] = [(speck(i, 5) - 0.5) * w * 0.8, (speck(i, 6) - 0.5) * w * 0.75];
            m.move(
              { k: 'ride', way: [(speck(i, 8) - 0.5) * 0.3, -up + 0.45, 0], every: 4, phase: speck(i, 7) },
              () => m.part('paper', (t) => ball(t, x, up - 0.25, z, 0.034, 1, 6, 4), { ...lit, glow: 0.7 }),
            );
          }
        },
      );
      m.toy(
        {
          name: 'penguin, on duty',
          kind: 'once',
          secs: 2,
          sound: 'honk',
          says: ['Honk. He’s asked for a transfer to the freezer.', 'He’s keeping an eye on the sunny one.'],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.17, 0], by: 0.13, every: 0.5 }, () =>
            m.at({ at: [0.05, 0.17, -0.1], deg: 12, scale: 1.3 }, () => {
              m.part(
                'ink',
                (t) => {
                  egg(t, 0, 0.42, 0.03, 0.27, 0.4, 0.25, 14, 9);
                  ball(t, 0, 0.84, 0, 0.2, 0.98, 13, 8);
                  for (const s of SIDES) egg(t, s * 0.29, 0.42, 0, 0.055, 0.22, 0.12, 8, 5);
                },
                { gloss: 0.5 },
              );
              m.part(
                'snow',
                (t) => {
                  egg(t, 0, 0.4, -0.07, 0.2, 0.32, 0.18, 12, 8);
                  for (const s of SIDES) egg(t, s * 0.075, 0.84, -0.12, 0.085, 0.1, 0.09, 9, 6);
                },
                satin,
              );
              m.part(
                'marigold',
                (t) => {
                  egg(t, 0, 0.78, -0.24, 0.05, 0.032, 0.09, 8, 4);
                  for (const s of SIDES) egg(t, s * 0.13, 0.03, -0.12, 0.1, 0.035, 0.15, 9, 4);
                },
                satin,
              );
              eyes(m, 0, 0.88, -0.185, 0.072, 0.042);
              m.part(
                'tomato',
                (t) => {
                  hoop(t, 0, 0.67, 0, 0.18, 0.05, 16, 6);
                  soft(t, 0.08, 0.18, 0.32, 0.66, -0.25, -0.2, 0.015);
                },
                matt,
              );
            }),
          ),
      );
    } else if (o.of === 'sun') {
      plot(m, w, 'honey');
      m.toy(
        {
          name: 'sun',
          on: true,
          sound: 'hum',
          says: [
            'He’s been on his break since the summer. It’s always the summer.',
            'Thirty degrees. Take a step left and it’s two.',
            'Factor fifty, please. He burns.',
            'Night-time! …Nobody told him.',
          ],
        },
        () => {
          m.move({ k: 'spin', axis: [0, 0, 1], at: [0.3, up + 0.05, 0.3], rate: 0.05 }, () =>
            m.part(
              'sunflower',
              (t) => {
                for (let i = 0; i < 12; i++) {
                  const a = (i / 12) * TAU;
                  const at = (r: number, e: number): P2 =>
                    p(0.3 + cos(a + e) * r, up + 0.05 + sin(a + e) * r);
                  board(t, [at(0.5, -0.12), at(0.72 + (i % 2) * 0.1, 0), at(0.5, 0.12)], 0.26, 0.06, 0.01);
                }
              },
              lit,
            ),
          );
          m.part('neonyellow', (t) => ball(t, 0.3, up + 0.05, 0.3, 0.43, 1, 18, 11), lit);
          m.at({ at: [0.3, up + 0.05, -0.12] }, () => {
            eyes(m, 0, 0.09, 0, 0.13, 0.07);
            smile(m, 0, -0.06, -0.01, 0.24, 0.02);
          });
          m.lamp([0.1, up - 0.55, -0.3], 'bulb', 2, 5);
        },
      );
      m.at({ at: [-0.15, 0.17, 0.05], deg: 18 }, () => {
        // Deckchair, and who is in it.
        m.part(
          'birch',
          (t) => {
            for (const s of SIDES) {
              rod(t, v(s * 0.36, 0.02, -0.55), v(s * 0.36, 0.98, 0.5), 0.028, 6);
              rod(t, v(s * 0.36, 0.02, 0.5), v(s * 0.36, 0.5, -0.2), 0.028, 6);
            }
            rod(t, v(-0.36, 0.98, 0.5), v(0.36, 0.98, 0.5), 0.028, 6);
            rod(t, v(-0.36, 0.42, -0.24), v(0.36, 0.42, -0.24), 0.028, 6);
          },
          satin,
        );
        for (const k of [0, 1])
          m.part(
            k ? 'paper' : 'tomato',
            (t) => {
              const way = [p(-0.24, 0.42), p(-0.02, 0.27), p(0.22, 0.42), p(0.5, 0.96)];
              for (let j = k; j < 7; j += 2)
                for (let i = 0; i < 3; i++) {
                  const [x0, x1] = [-0.32 + j * 0.0914, -0.32 + (j + 1) * 0.0914];
                  facing2(t, [
                    v(x0, way[i]![1], way[i]![0]),
                    v(x1, way[i]![1], way[i]![0]),
                    v(x1, way[i + 1]![1], way[i + 1]![0]),
                    v(x0, way[i + 1]![1], way[i + 1]![0]),
                  ]);
                }
            },
            { gloss: 0.1, crease: 30 },
          );
        m.at({ at: [0, 0.18, 0.02], lean: 34 }, () =>
          folk(m, {
            c: 'mist',
            belly: 'snow',
            ear: 'round',
            inner: 'icing',
            nose: 'ink',
            arms: 'down',
            sit: true,
            fat: 1.15,
            tail: 'none',
            head: () => glasses(m, 'ink', true),
          }),
        );
      });
      // A drink with an umbrella in it: they are all about that here.
      m.at({ at: [0.72 * (w / 2.1), 0.17, -0.5] }, () => {
        m.part('marigold', (t) => lathe(t, [p(0, 0), p(0.07, 0), p(0.1, 0.26), p(0, 0.26)], 11), {
          gloss: 1,
          glow: 0.2,
        });
        m.part(
          'flamingo',
          (t) => {
            rod(t, v(0.02, 0.2, 0), v(0.08, 0.42, 0), 0.008, 4);
            lathe(t, [p(0.13, 0.38), p(0, 0.46)], 9, 0.08, 0);
          },
          matt,
        );
      });
    } else {
      plot(m, w, 'mist');
      // There was something in here. There was a man in here looking for it, too.
      m.toy(
        {
          name: 'fog',
          on: true,
          sound: 'horn',
          says: [
            'There was something in here. We’ve lost it.',
            'Hello? …Hello. Is that you, Derek?',
            'He went in for his sandwich.',
            'Whoosh. Oh! There’s a bench.',
          ],
        },
        () => {
          for (let g = 0; g < 3; g++)
            m.move({ k: 'bob', way: [(g - 1) * 0.22, 0.05, 0.08 * g], every: 5 + g * 1.7 }, () =>
              appears(m, [0, 0.4, 0], () =>
                m.part(
                  ['paper', 'snow', 'mist'][g]!,
                  (t) => {
                    for (let i = 0; i < 6; i++) {
                      const a = i * 2.4 + g * 0.8;
                      const r = Math.sqrt((i + 0.4) / 6) * w * 0.46;
                      egg(
                        t,
                        cos(a) * r,
                        0.33 + g * 0.14 + (i % 3) * 0.06,
                        sin(a) * r,
                        0.42 - g * 0.05,
                        0.23,
                        0.34,
                        10,
                        6,
                      );
                    }
                  },
                  soft2,
                ),
              ),
            );
        },
      );
      m.move({ k: 'bob', way: [0.55, 0, 0], every: 9 }, () =>
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.9 }, () => {
          // A hat, a pair of eyes, and a lantern held up: that is all anybody has seen of him this week.
          m.at({ at: [-0.3, 0.17, 0.1], deg: 10 }, () => {
            someone(
              m,
              { ...townie(1, 'coat'), face: { ...townie(1).face, hat: 0 } },
              { armR: [150, -14], legL: [16, 0], legR: [-16, 0] },
              true,
            );
            m.at({ at: [0, 1.4, 0], scale: 1.05 }, () => {
              m.part(
                'sunflower',
                (t) =>
                  lathe(t, [p(0.37, -0.03), p(0.24, 0.03), p(0.21, 0.17), p(0.09, 0.23), p(0, 0.23)], 16),
                shiny,
              );
            });
            m.at({ at: [-0.34, 1.5, -0.16] }, () => {
              m.part(
                'ink',
                (t) => {
                  drum(t, 0, 0, -0.03, 0, 0.085, 10, 0.01);
                  drum(t, 0, 0, 0.17, 0.2, 0.085, 10, 0.01);
                  loop(t, 0, 0.25, 0, 0.055, 0.012, 10, 4);
                },
                satin,
              );
              m.part('flame', (t) => drum(t, 0, 0, 0, 0.17, 0.065, 10, 0.02), lit);
              m.lamp([0, 0.1, -0.3], 'flame', 1.1, 2.6);
            });
          });
        }),
      );
    }
  },
});

/** The thunder. It is in a jar, it is in a mood, and it knows what it did. */
export const jar = piece({
  id: 'in_i223_2_jar',
  name: 'Thunder, in a jar',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.15, 0.7, 1.5, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part('walnut', (t) => drum(t, 0, 0, 0, 0.4, 0.62, 26, 0.05, 0.55), satin);
      m.part('brass', (t) => lathe(t, [p(0.612, 0.1), p(0.62, 0.14), p(0.605, 0.18)], 26), shiny);
      m.solidRound(0, 0, 0.62, 2);
      m.toy(
        {
          name: 'thunder',
          kind: 'once',
          secs: 1.8,
          sound: 'zap',
          says: [
            'BOOM. …He’s sorry. He’s not sorry.',
            'Don’t tap the glass. You tapped the glass.',
            'He was very good on Wednesday.',
            'He’s only little. He’ll be a big one by August.',
          ],
        },
        () => {
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.3, 0], by: 0.13, every: 0.3 }, () => {
            m.part('dusk', (t) => cloud(t, 0, 1.38, 0, 0.78), soft2);
            m.at({ at: [0, 1.38, -0.27] }, () => {
              eyes(m, 0, 0.05, 0, 0.1, 0.06);
              m.part(
                'ink',
                (t) => {
                  for (const s of SIDES)
                    rod(t, v(s * 0.04, 0.1, -0.045), v(s * 0.17, 0.165, -0.03), 0.018, 5);
                  pipe(
                    t,
                    bend([-0.07, -0.085, -0.03], [0, -0.03, -0.05], [0.07, -0.085, -0.03], 5),
                    0.013,
                    4,
                  );
                },
                flat,
              );
            });
          });
          for (const [x, k] of [
            [-0.16, 1],
            [0.14, 0.8],
            [0.0, 1.15],
          ] as const)
            appears(m, [x, 1.1, -0.1], () =>
              m.part(
                'neonyellow',
                (t) => {
                  const q = [
                    p(0.05, 0),
                    p(-0.1, -0.26),
                    p(-0.01, -0.26),
                    p(-0.08, -0.52),
                    p(0.12, -0.18),
                    p(0.03, -0.18),
                    p(0.12, 0),
                  ].map(([a, b]) => p(x + a * k, 1.15 + b * k));
                  board(t, q, -0.12 - x * 0.3, 0.035, 0.006);
                },
                lit,
              ),
            );
          m.lamp([0, 1.1, -0.75], 'neonyellow', 2.4, 4.5);
        },
      );
      m.part(
        'ice',
        (t) =>
          lathe(t, [p(0.5, 0.4), p(0.56, 0.5), p(0.56, 1.62), p(0.44, 1.84), p(0.4, 1.86), p(0.4, 1.96)], 26),
        glass,
      );
      m.part('waffle', (t) => drum(t, 0, 0, 1.92, 2.12, 0.4, 20, 0.03, 0.44), matt);
      // Tied down as well.
      m.part(
        'oat',
        (t) => {
          hoop(t, 0, 1.94, 0, 0.42, 0.03, 20, 5);
          pipe(t, [v(0.1, 1.94, -0.43), v(0.16, 1.8, -0.48), v(0.08, 1.7, -0.56)], 0.018, 5);
        },
        matt,
      );
    });
    m.place([0.35, 0, -1.25 * o.s], 'work', 'work', 170);
  },
});

/** From the rain to the sun, along the wall. They checked the end of it. */
export const rainbow = piece({
  id: 'in_i223_2_rainbow',
  name: 'Rainbow',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('From end to end', 8.4, 3, 12, 0.1), h: size('Height', 3.5, 1.5, 5, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'rainbow',
        on: true,
        sound: 'chime',
        says: [
          'It’s only there when it’s raining AND sunny. We do both.',
          'It’s gone. It’ll be back. It always is.',
          'We checked the end. It was a bin.',
        ],
      },
      () => {
        ['red', 'flame', 'neonyellow', 'neongreen', 'neonblue', 'plum'].forEach((c, i) =>
          appears(m, [0, 0.2, 0], () =>
            m.part(
              c,
              (t) => {
                const n = 26;
                const at = (k: number, j: number): V3 => {
                  const a = (k / n) * Math.PI;
                  return v(cos(a) * (o.w / 2 - j * 0.1), sin(a) * (o.h - j * 0.1), -0.06);
                };
                for (let k = 0; k < n; k++)
                  facing(t, [at(k, i), at(k, i + 1), at(k + 1, i + 1), at(k + 1, i)], [0, 0, -1]);
              },
              { ...lit, glow: 0.75 },
            ),
          ),
        );
      },
    );
  },
});

/** The barometer. It has been right once, and they had a party. */
export const barometer = piece({
  id: 'in_i223_2_barometer',
  name: 'The barometer',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('How big', 0.85, 0.4, 1.3, 0.05) },
  build(o, m) {
    const r = o.r;
    m.part('walnut', (t) => plate(t, 0, 0, 0, r, 0.1, 30), satin);
    m.part('brass', (t) => loop(t, 0, 0, -0.1, r * 0.93, 0.035, 30, 5), shiny);
    m.part('cream2', (t) => plate(t, 0, 0, -0.095, r * 0.88, 0.015, 30), flat);
    // Rain, cloud, sun, snow, and a thing nobody has ever seen: a fish.
    const spot = (i: number): P2 => p(cos(2.9 - i * 0.66) * r * 0.62, sin(2.9 - i * 0.66) * r * 0.62);
    m.part(
      'blue',
      (t) => {
        const [x, y] = spot(0);
        board(
          t,
          [
            p(x, y + 0.15 * r),
            p(x - 0.09 * r, y - 0.03 * r),
            p(x, y - 0.12 * r),
            p(x + 0.09 * r, y - 0.03 * r),
          ],
          -0.12,
          0.01,
        );
      },
      flat,
    );
    m.part(
      'dusk',
      (t) => {
        const [x, y] = spot(1);
        for (const [a, b] of [
          [-0.09, 0],
          [0.09, 0],
          [0, 0.06],
        ] as const)
          board(t, round(10, 0.1 * r, x + a * r, y + b * r), -0.12 - b * 0.03, 0.01);
      },
      flat,
    );
    m.part(
      'marigold',
      (t) => {
        const [x, y] = spot(2);
        board(t, star(9, 0.17 * r, 0.1 * r, x, y), -0.12, 0.01);
      },
      flat,
    );
    m.part(
      'pool',
      (t) => {
        const [x, y] = spot(3);
        board(t, star(6, 0.16 * r, 0.05 * r, x, y), -0.12, 0.01);
      },
      flat,
    );
    m.part(
      'tomato',
      (t) => {
        const [x, y] = spot(4);
        board(t, round(12, 0.12 * r, x - 0.02 * r, y, 0.6), -0.12, 0.01);
        board(
          t,
          [p(x + 0.07 * r, y), p(x + 0.19 * r, y + 0.09 * r), p(x + 0.19 * r, y - 0.09 * r)].reverse(),
          -0.12,
          0.01,
        );
      },
      flat,
    );
    m.toy(
      {
        name: 'barometer',
        sound: 'clunk',
        says: [
          'Tap it. That’s all we do. We tap it.',
          'It says fish.',
          'It has only said fish once. We don’t talk about that day.',
        ],
      },
      () => {
        m.move({ k: 'open', axis: [0, 0, 1], at: [0, 0, 0], by: -2.36 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.05, every: 0.9 }, () =>
            m.at({ tip: 0 }, () => {
              const a = 2.9;
              m.part(
                'red',
                (t) => {
                  const [c, s] = [cos(a), sin(a)];
                  const at = (u: number, w: number): P2 => p(c * u * r - s * w * r, s * u * r + c * w * r);
                  board(t, [at(-0.18, -0.05), at(-0.18, 0.05), at(0.46, 0.0)].reverse(), -0.15, 0.015);
                },
                satin,
              );
            }),
          ),
        );
        m.part('brass', (t) => plate(t, 0, 0, -0.15, r * 0.08, 0.03, 12), shiny);
      },
    );
  },
});

/** Where it is all made: a kettle, chiefly. */
export const kettle = piece({
  id: 'in_i223_2_kettle',
  name: 'The cloud machine',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato') },
  build(o, m) {
    m.part('snow', (t) => soft(t, -0.6, 0.6, 0, 0.78, -0.4, 0.4, 0.06, true), satin);
    m.part(
      'ink',
      (t) => {
        drum(t, 0, 0, 0.77, 0.81, 0.34, 18, 0.01);
        for (let i = 0; i < 4; i++) plate(t, -0.36 + i * 0.24, 0.6, -0.4, 0.055, 0.04, 10);
      },
      satin,
    );
    m.solid(-0.6, 0.6, -0.4, 0.4, 1.2);
    m.toy(
      {
        name: 'cloud machine',
        on: true,
        sound: 'steam',
        says: [
          'It’s a kettle. Every cloud you’ve ever seen: kettle.',
          'Two sugars and a bit of drizzle.',
          'That one looks like a rabbit. We do those on Fridays.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            lathe(t, [p(0, 0.82), p(0.34, 0.82), p(0.36, 0.9), p(0.24, 1.2), p(0.1, 1.26), p(0, 1.26)], 18);
            pipe(t, [v(-0.26, 0.98, 0), v(-0.44, 1.12, 0), v(-0.52, 1.24, 0)], [0.075, 0.055, 0.05], 8);
          },
          shiny,
        );
        m.part(
          'ink',
          (t) => {
            pipe(t, bend([-0.18, 1.18, 0], [0, 1.72, 0], [0.18, 1.18, 0], 7), 0.032, 6);
            ball(t, 0, 1.29, 0, 0.045, 1, 7, 4);
          },
          satin,
        );
        for (let i = 0; i < 4; i++)
          m.move({ k: 'ride', way: [-0.55, 1.5, 0.25], every: 6, phase: i / 4 }, () =>
            m.part('paper', (t) => cloud(t, -0.62, 1.42, 0, 0.34 + (i % 2) * 0.1), soft2),
          );
      },
    );
    m.place([0.1, 0, -0.95], 'work', 'work', 180);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I223-2',
  name: 'Weather lab',
  w: 12.6,
  d: 8,
  h: 4,
  floor: 'tiles',
  paper: 'stripes',
  paint: {
    wall: 'sky',
    wall2: 'powder',
    trim: 'snow',
    floor: 'periwinkle',
    floor2: 'powder',
    wood: 'walnut',
  },
  says: [
    'Coat on, coat off, coat on. All day.',
    'If it’s wet outside, that’s one of ours that got out.',
    'Tomorrow: Tuesday, with a chance of Wednesday.',
    'Derek? DEREK? He’ll turn up. He’s got a lamp.',
    'We only borrow the wind. It’s the other lot’s.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.3, w: 1.5, h: 2.3, c: 'blue' },
    { kind: 'window', wall: 'back', along: 2.5, w: 1.3, h: 1.3, up: 1.3, bars: 'cross' },
    { kind: 'window', wall: 'back', along: -2.5, w: 1.3, h: 1.3, up: 1.3, bars: 'cross' },
    { kind: 'window', wall: 'left', along: -1.5, w: 1.5, h: 1.8, up: 1.4, bars: 'cross' },
    { kind: 'window', wall: 'front', along: 4, w: 1.9, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: -3.6, w: 1.9, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i223_2_weather', at: [4.4, 0, 1.9], o: { of: 'rain', w: 2.3, up: 2.7 } },
    { p: 'in_i223_2_weather', at: [-4.3, 0, 2.0], o: { of: 'sun', w: 2.3, up: 2.75 } },
    { p: 'in_i223_2_weather', at: [-1.6, 0, 1.9], o: { of: 'snow', w: 2.0, up: 2.7 } },
    { p: 'in_i223_2_weather', at: [-3.9, 0, -1.5], o: { of: 'fog', w: 2.2 } },
    { p: 'in_i223_2_jar', at: [1.9, 0, -1.3], o: { s: 1.15 } },
    { p: 'in_i223_2_kettle', at: [1.75, 0, 2.6], o: { skin: 'tomato' } },
    { p: 'in_i223_2_barometer', wall: ['back', -0.25, 2.05], o: { r: 0.68 } },
    { p: 'in_i223_2_rainbow', wall: ['back', 0], o: { w: 9, h: 3.55 } },
    { p: 'in_w3_lamp', at: [1.6, 0, 0.8], o: { drop: 0.3, skin: 'blue', power: 1.7, reach: 5.5 } },
    { p: 'in_w3_lamp', at: [4.6, 0, -1.4], o: { drop: 0.35, skin: 'blue', power: 1.6, reach: 5 } },
    { p: 'in_doormat', at: [0.3, 0, -3.65], o: { w: 1.4 } },
  ],
};
export default room;
