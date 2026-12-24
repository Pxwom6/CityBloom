import { catSitting } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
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
  sin,
  soft,
  v,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { around, beast, disc, flat, lit, matt, satin, shiny, show } from './_tower';

/** The vault: half a barrel of glass, from one wall to the other, in ribs. */
export const vault = piece({
  id: 'in_r212_3_vault',
  name: 'Glass vault',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 9, 3, 14, 0.1),
    d: size('Depth', 6, 2, 9, 0.1),
    rise: size('How high it goes', 1.5, 0.5, 3, 0.1),
    n: count('Ribs', 4, 2, 8),
    skin: skin('coral'),
  },
  build(o, m) {
    const [W, Z, H] = [o.w / 2, o.d / 2, m.high];
    const at = (k: number, z: number, r = 1): V3 => {
      const a = k * Math.PI;
      return v(cos(a) * W * r, H + sin(a) * o.rise * r, z);
    };
    const N = 12;
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const z = Z - 0.04 - (i * o.d * 0.62) / (o.n - 1);
          pipe(
            t,
            Array.from({ length: N + 1 }, (_, k) => at(k / N, z)),
            i ? 0.045 : 0.07,
            6,
          );
        }
        for (const k of [1 / 6, 1 / 3, 1 / 2, 2 / 3, 5 / 6])
          pipe(t, [at(k, Z), at(k, Z - o.d * 0.62)], 0.028, 5);
        // The end of it, like half a wheel.
        for (const k of [1 / 6, 1 / 3, 1 / 2, 2 / 3, 5 / 6])
          pipe(t, [at(k, Z - 0.04, 0.3), at(k, Z - 0.04)], 0.03, 5);
        pipe(
          t,
          Array.from({ length: 9 }, (_, k) => at(k / 8, Z - 0.04, 0.3)),
          0.035,
          5,
        );
      },
      satin,
    );
    m.part(
      'ice',
      (t) => {
        facing(
          t,
          Array.from({ length: N + 1 }, (_, k) => at(k / N, Z)),
          [0, 0, -1],
        );
        for (let k = 0; k < 6; k++)
          if (k % 2 === 0) {
            const [a, b] = [k / 6, (k + 1) / 6];
            facing(t, [at(a, Z), at(b, Z), at(b, Z - o.d * 0.2), at(a, Z - o.d * 0.2)], [0, -1, 0]);
          }
      },
      { clear: true, gloss: 1, casts: false },
    );
  },
});

/** The drummer: a cat, who had practised on the saucepans. */
export const drums = piece({
  id: 'in_r212_3_drums',
  name: 'Drums (a cat)',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato'), cat: skin('ginger', 'Drummer') },
  build(o, m) {
    m.solid(-0.75, 0.75, -0.5, 0.55, 0.9);
    const skinDrum = (x: number, y: number, z: number, r: number, h: number, c: string) => {
      m.part(c, (t) => drum(t, x, z, y, y + h, r, 16, 0.01), shiny);
      m.part('milk', (t) => disc(t, x, y + h + 0.002, z, r * 0.94, 16), matt);
      m.part(
        'chrome',
        (t) => {
          for (const q of [y + 0.01, y + h]) hoop(t, x, q, z, r + 0.004, 0.014, 18, 4);
        },
        shiny,
      );
    };
    // The big one, on its side, with a face on.
    m.part(o.skin, (t) => pipe(t, [v(0, 0.36, -0.42), v(0, 0.36, 0.0)], 0.35, 20), shiny);
    m.part(
      'milk',
      (t) =>
        facing(
          t,
          Array.from({ length: 20 }, (_, i) =>
            v(cos(i * 0.314) * 0.32, 0.36 + sin(i * 0.314) * 0.32, -0.424),
          ),
          [0, 0, -1],
        ),
      matt,
    );
    m.part(
      'chrome',
      (t) =>
        pipe(
          t,
          Array.from({ length: 21 }, (_, i) =>
            v(cos(i * 0.31416) * 0.34, 0.36 + sin(i * 0.31416) * 0.34, -0.425),
          ),
          0.022,
          5,
        ),
      shiny,
    );
    m.part(
      'sunflower',
      (t) => {
        const s: P2[] = [];
        for (let i = 0; i < 10; i++) {
          const r = i % 2 ? 0.09 : 0.2;
          s.push(p(sin(i * 0.62832) * r, 0.36 + cos(i * 0.62832) * r));
        }
        board(t, s, -0.432, 0.006);
      },
      flat,
    );
    m.at({ at: [0.26, 0.74, -0.14], lean: 14 }, () => skinDrum(0, 0, 0, 0.17, 0.17, o.skin));
    m.at({ at: [-0.26, 0.74, -0.14], lean: 14 }, () => skinDrum(0, 0, 0, 0.15, 0.16, o.skin));
    skinDrum(0.6, 0.42, 0.12, 0.2, 0.15, 'chrome');
    skinDrum(-0.62, 0.24, 0.12, 0.24, 0.36, o.skin);
    m.part(
      'chrome',
      (t) => {
        for (const [x, z, h] of [
          [0.72, -0.3, 1.25],
          [-0.76, -0.28, 1.38],
        ] as const) {
          pipe(t, [v(x, 0, z), v(x, h, z)], 0.014, 5);
          for (const a of [0, 2.1, 4.2])
            pipe(t, [v(x, 0.22, z), v(x + cos(a) * 0.16, 0, z + sin(a) * 0.16)], 0.011, 4);
        }
        around(3, (c, s) => pipe(t, [v(0.6, 0.42, 0.12), v(0.6 + c * 0.2, 0, 0.12 + s * 0.2)], 0.013, 4));
      },
      shiny,
    );
    m.toy(
      {
        name: 'drums',
        kind: 'once',
        secs: 4,
        sound: 'drum',
        says: [
          'One, two, a-one two three four!',
          'He keeps time. He won’t give it back.',
          'That was the quiet one.',
        ],
      },
      () => {
        for (const [x, z, h, r, ph] of [
          [0.72, -0.3, 1.25, 0.24, 0],
          [-0.76, -0.28, 1.38, 0.27, 0.4],
        ] as const)
          m.move({ k: 'swing', axis: [1, 0, 0.3], at: [x, h, z], by: 0.22, every: 0.5, phase: ph }, () =>
            m.part(
              'gold',
              (t) =>
                lathe(
                  t,
                  [p(0, h + 0.03), p(0.05, h + 0.02), p(r, h - 0.02), p(r, h - 0.028), p(0, h + 0.005)],
                  18,
                  x,
                  z,
                ),
              shiny,
            ),
          );
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.5 }, () =>
          m.at({ at: [0, 0.52, 0.42], scale: 1.75 }, () => {
            catSitting(m, o.cat);
            m.part(
              'navy',
              (t) => {
                pipe(t, [v(-0.06, 0.315, -0.125), v(0.06, 0.315, -0.125)], 0.022, 6);
              },
              shiny,
            );
          }),
        );
        for (const s of [-1, 1])
          m.move(
            {
              k: 'swing',
              axis: [1, 0, 0],
              at: [s * 0.2, 0.98, 0.25],
              by: 0.42,
              every: 0.5,
              phase: s > 0 ? 0 : 0.5,
            },
            () => {
              m.part(
                'birch',
                (t) => pipe(t, [v(s * 0.2, 0.98, 0.25), v(s * 0.32, 1.08, -0.16)], 0.014, 5),
                matt,
              );
              m.part(o.cat, (t) => ball(t, s * 0.2, 0.98, 0.25, 0.055, 1, 8, 5), matt);
            },
          );
      },
    );
    m.part(
      'ink',
      (t) => {
        drum(t, 0, 0.42, 0.44, 0.53, 0.2, 14, 0.03);
        pipe(t, [v(0, 0, 0.42), v(0, 0.46, 0.42)], 0.03, 6);
      },
      satin,
    );
  },
});

/** The outline of a double bass's body. */
const body = (s: number): P2[] => {
  const half: [number, number][] = [
    [0, 0],
    [0.24, 0.015],
    [0.33, 0.13],
    [0.33, 0.3],
    [0.23, 0.44],
    [0.225, 0.55],
    [0.28, 0.68],
    [0.25, 0.82],
    [0.12, 0.9],
    [0.05, 0.98],
  ];
  return [
    ...half.map(([x, y]) => p(x * s, y * s)),
    ...half
      .slice(1)
      .reverse()
      .map(([x, y]) => p(-x * s, y * s)),
  ];
};

/** The bass: played by a heron, who is the only one tall enough. */
export const bass = piece({
  id: 'in_r212_3_bass',
  name: 'Double bass (a heron)',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('rust') },
  build(o, m) {
    m.solid(-0.4, 0.4, -0.3, 0.6, 1.4);
    m.toy(
      {
        name: 'double bass',
        kind: 'once',
        secs: 4,
        sound: 'hum',
        says: [
          'Dum, dum, dum. Fish. Dum.',
          'She only plays the low ones. She stands on one leg for the high one.',
          'It used to be a cupboard.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.05, every: 1 }, () => {
          m.at({ at: [0, 0.14, 0], lean: 6 }, () => {
            m.part(o.skin, (t) => board(t, body(1.18), -0.13, 0.24), shiny);
            m.part(
              `${o.skin}-`,
              (t) => {
                board(
                  t,
                  body(1.22).map(([x, y]) => p(x, y - 0.015)),
                  -0.14,
                  0.02,
                );
                board(
                  t,
                  body(1.22).map(([x, y]) => p(x, y - 0.015)),
                  0.1,
                  0.02,
                );
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                soft(t, -0.035, 0.035, 0.62, 1.86, -0.19, -0.14, 0.01);
                pipe(t, [v(0, -0.14, 0), v(0, 0.02, 0)], 0.016, 5);
                soft(t, -0.04, 0.04, 0.08, 0.36, -0.19, -0.14, 0.01);
                for (const s of [-1, 1])
                  pipe(
                    t,
                    bend([s * 0.14, 0.62, -0.148], [s * 0.1, 0.5, -0.148], [s * 0.17, 0.38, -0.148], 5),
                    0.012,
                    4,
                  );
              },
              satin,
            );
            m.part(
              'larch',
              (t) => {
                soft(t, -0.1, 0.1, 0.45, 0.47, -0.21, -0.14, 0.005);
              },
              matt,
            );
            m.part(
              `${o.skin}-`,
              (t) => {
                pipe(t, [v(0, 1.8, -0.15), v(0, 1.98, -0.12), v(0, 2.02, -0.2)], [0.045, 0.05, 0.05], 8);
              },
              shiny,
            );
            m.part(
              'brass',
              (t) => {
                for (const [s, y] of [
                  [-1, 1.84],
                  [-1, 1.93],
                  [1, 1.84],
                  [1, 1.93],
                ] as const)
                  pipe(
                    t,
                    [v(s * 0.03, y, -0.13), v(s * 0.12, y, -0.13), v(s * 0.13, y + 0.02, -0.13)],
                    [0.01, 0.012, 0.022],
                    5,
                  );
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                for (let i = 0; i < 4; i++)
                  pipe(
                    t,
                    [
                      v(-0.021 + i * 0.014, 0.35, -0.195),
                      v(-0.03 + i * 0.02, 0.47, -0.215),
                      v(-0.018 + i * 0.012, 1.84, -0.196),
                    ],
                    0.003,
                    3,
                  );
              },
              { casts: false },
            );
          });
          // The heron, behind it: legs, a grey back, a very long neck.
          m.at({ at: [0.06, 0, 0.36] }, () => {
            m.part(
              'coral',
              (t) => {
                for (const s of [-1, 1])
                  pipe(t, [v(s * 0.08, 0, 0.02), v(s * 0.07, 0.45, 0.05), v(s * 0.05, 0.86, 0)], 0.018, 5);
              },
              matt,
            );
            m.part(
              'steel',
              (t) => {
                ball(t, 0, 1.08, 0.04, 0.24, 1.3, 13, 8);
                pipe(
                  t,
                  bend([0, 1.25, -0.02], [0.1, 1.7, 0.16], [0.24, 2.02, -0.06], 7),
                  [0.12, 0.09, 0.07, 0.062, 0.06, 0.06, 0.065, 0.065],
                  9,
                );
                ball(t, 0.25, 2.08, -0.1, 0.1, 0.95, 11, 7);
              },
              matt,
            );
            m.part(
              'snow',
              (t) => {
                ball(t, 0, 1.05, -0.09, 0.18, 1.3, 11, 7);
              },
              matt,
            );
            m.part(
              'ink',
              (t) => {
                pipe(
                  t,
                  bend([0.27, 2.15, -0.08], [0.32, 2.24, 0.08], [0.3, 2.14, 0.24], 5),
                  [0.03, 0.012],
                  5,
                );
                for (const s of [-1, 1]) ball(t, 0.25 + s * 0.075, 2.1, -0.16, 0.016, 1, 6, 4);
              },
              satin,
            );
            m.part(
              'sunflower',
              (t) => pipe(t, [v(0.25, 2.06, -0.18), v(0.24, 2.03, -0.46)], [0.035, 0.006], 7),
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                board(t, [p(0.02, 1.36), p(0.12, 1.42), p(0.12, 1.3)], -0.17, 0.03);
                board(t, [p(-0.0, 1.36), p(-0.1, 1.42), p(-0.1, 1.3)], -0.17, 0.03);
              },
              satin,
            );
            m.part(
              'steel-',
              (t) => {
                pipe(
                  t,
                  bend([-0.2, 1.22, 0], [-0.36, 1.35, -0.3], [-0.08, 1.52, -0.52], 6),
                  [0.09, 0.07, 0.05],
                  7,
                );
              },
              matt,
            );
          });
        });
        // The bow, sawing away.
        m.move({ k: 'bob', way: [0.34, 0, 0], every: 1 }, () => {
          m.part(
            'steel-',
            (t) =>
              pipe(
                t,
                bend([0.26, 1.22, 0.3], [0.62, 1.05, -0.05], [0.5, 0.72, -0.26], 6),
                [0.09, 0.07, 0.05],
                7,
              ),
            matt,
          );
          m.part('birch', (t) => pipe(t, [v(0.52, 0.71, -0.27), v(-0.5, 0.67, -0.27)], 0.012, 4), satin);
          m.part('snow', (t) => pipe(t, [v(0.52, 0.68, -0.25), v(-0.5, 0.66, -0.25)], 0.006, 3), flat);
        });
      },
    );
  },
});

/** The trombone: played by a mouse, whom you can hear from the park. */
export const trombone = piece({
  id: 'in_r212_3_trombone',
  name: 'Trombone (a mouse)',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('mist', 'Player') },
  build(o, m) {
    m.solidRound(0, 0, 0.26, 1.1);
    m.part(
      'two',
      (t) => {
        drum(t, 0, 0, 0.5, 0.6, 0.25, 16, 0.03);
        for (const a of [0.8, 2.4, 3.9, 5.5])
          pipe(t, [v(cos(a) * 0.16, 0.52, sin(a) * 0.16), v(cos(a) * 0.24, 0, sin(a) * 0.24)], 0.022, 5);
      },
      satin,
    );
    m.toy(
      {
        name: 'trombone',
        kind: 'once',
        secs: 4,
        sound: 'brass',
        says: [
          'BRAAAP. (That was the lullaby.)',
          'He has very small lungs and very big plans.',
          'They can hear him in the park. They’ve asked.',
        ],
      },
      () => {
        m.at({ at: [0, 0.59, 0], deg: 18 }, () => {
          m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.5 }, () => {
            beast(m, {
              c: o.skin,
              belly: 'snow',
              ears: 'round',
              inner: 'icing',
              nose: 'icing',
              arms: 'out',
              s: 0.95,
            });
            m.part(
              'gold',
              (t) => {
                const [x, y] = [0.12, 0.5];
                pipe(t, [v(0.0, 0.44, -0.2), v(0.04, 0.46, -0.28), v(0.05, 0.47, -0.62)], 0.018, 7);
                pipe(
                  t,
                  bend(
                    [x + 0.02, y + 0.04, 0.2],
                    [x + 0.02, y + 0.06, 0.4],
                    [x - 0.05, y - 0.02, 0.24],
                    5,
                  ).concat([v(0.04, 0.46, -0.24)]),
                  0.018,
                  6,
                );
                pipe(
                  t,
                  [
                    v(x + 0.02, y + 0.04, 0.2),
                    v(x + 0.05, y + 0.12, -0.3),
                    v(x + 0.07, y + 0.16, -0.5),
                    v(x + 0.09, y + 0.2, -0.62),
                    v(x + 0.1, y + 0.22, -0.68),
                  ],
                  [0.02, 0.028, 0.05, 0.1, 0.17],
                  13,
                );
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                pipe(t, [v(0.103, 0.725, -0.688), v(0.104, 0.727, -0.692)], 0.13, 13);
              },
              matt,
            );
            m.move({ k: 'bob', way: [0, 0, -0.55], every: 1 }, () =>
              m.part(
                'gold',
                (t) => {
                  pipe(
                    t,
                    [
                      v(0.05, 0.47, -0.4),
                      v(0.05, 0.47, -1.02),
                      v(0.05, 0.43, -1.09),
                      v(0.05, 0.37, -1.09),
                      v(0.05, 0.33, -1.02),
                      v(0.05, 0.33, -0.4),
                    ],
                    0.024,
                    7,
                  );
                  pipe(t, [v(0.05, 0.47, -0.42), v(0.05, 0.33, -0.42)], 0.012, 5);
                },
                shiny,
              ),
            );
          });
          // What comes out of it.
          for (let i = 0; i < 3; i++)
            show(m, [0.24, 0.8, -0.8], () =>
              m.move({ k: 'ride', way: [0.5, 0.8, -0.35], every: 1.6, phase: i / 3 }, () =>
                note(m, 0.22 + i * 0.05, 0.78, -0.75, ['tomato', 'lagoon', 'sunflower'][i]!),
              ),
            );
        });
      },
    );
  },
});
/** A note, for the air. */
function note(m: RoomMaker, x: number, y: number, z: number, c: string): void {
  m.part(
    c,
    (t) => {
      ball(t, x, y, z, 0.06, 0.75, 8, 5);
      pipe(t, [v(x - 0.05, y + 0.01, z), v(x - 0.05, y + 0.26, z), v(x - 0.14, y + 0.18, z)], 0.014, 4);
    },
    satin,
  );
}

/** The neighbour from below: his broom, through the floor, in time. */
export const broom = piece({
  id: 'in_r212_3_broom',
  name: 'Broom from below',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { c: skin('tomato', 'Knob'), s: size('How big', 1.3, 0.8, 1.8, 0.05) },
  build: (o, m) =>
    m.at({ scale: o.s }, () => {
      m.part('ink', (t) => disc(t, 0, 0.012, 0, 0.13, 12), flat);
      m.part(
        'floor2',
        (t) => {
          for (let i = 0; i < 5; i++) {
            const a = i * 1.35;
            soft(
              t,
              cos(a) * 0.24 - 0.05,
              cos(a) * 0.24 + 0.05,
              0,
              0.03,
              sin(a) * 0.2 - 0.02,
              sin(a) * 0.2 + 0.03,
              0.008,
            );
          }
        },
        matt,
      );
      m.toy(
        {
          name: 'broom',
          on: true,
          sound: 'thump',
          says: [
            'He used to be cross. Now he’s in the band.',
            'Boom, boom, bang. He’s better than the cat.',
            '“Louder!” says the floor.',
          ],
        },
        () => {
          m.move({ k: 'bob', way: [0, 0.36, 0], every: 0.8 }, () => {
            m.part('birch', (t) => pipe(t, [v(0, -0.5, 0), v(0, 0.12, 0)], 0.045, 9), { gloss: 0.3 });
            m.part(
              o.c,
              (t) => {
                ball(t, 0, 0.14, 0, 0.065, 0.9, 10, 6);
                drum(t, 0, 0, 0.02, 0.07, 0.049, 9, 0.005);
              },
              shiny,
            );
          });
          for (let i = 0; i < 2; i++)
            m.move({ k: 'flicker', at: [0, 0.06, 0], by: 0, rate: 1.25, rise: 0.25 }, () =>
              m.part(
                'snow',
                (t) => {
                  for (const a of [i * 1.2, i * 1.2 + 3.1])
                    ball(t, cos(a) * 0.17, 0.07, sin(a) * 0.17, 0.05, 0.8, 6, 3);
                },
                { gloss: 0, casts: false },
              ),
            );
        },
      );
    }),
});

/** Two lamps on a bar, one pink, one blue: everybody is famous on a Tuesday. */
export const spots = piece({
  id: 'in_r212_3_spots',
  name: 'Stage lamps',
  shelf: 'lights',
  zero: 'ceiling',
  params: { w: size('Bar', 3.4, 1, 6, 0.1), drop: size('How far down', 0.1, 0, 2, 0.1) },
  build(o, m) {
    const y = -o.drop;
    m.part('ink', (t) => pipe(t, [v(-o.w / 2, y, 0), v(o.w / 2, y, 0)], 0.03, 6), satin);
    m.toy(
      {
        name: 'stage lamps',
        sound: 'click',
        dusk: true,
        says: ['Lights! …Lights? There.', 'Pink for the slow ones.'],
      },
      () => {
        ['neonpink', 'bulb', 'neonblue'].forEach((c, i) => {
          const x = (1 - i) * o.w * 0.4;
          m.at({ at: [x, y - 0.06, 0], lean: -52 }, () => {
            m.part(
              'ink',
              (t) => lathe(t, [p(0, 0.02), p(0.09, 0), p(0.1, -0.2), p(0.15, -0.3), p(0.14, -0.3)], 12),
              satin,
            );
            m.part(c, (t) => pipe(t, [v(0, -0.24, 0), v(0, -0.285, 0)], 0.13, 12), lit);
          });
          m.lamp([x, y - 0.5, 0.45], c, i === 1 ? 1.1 : 0.9, 4.6);
        });
      },
    );
  },
});

/** Notes on a stand: everybody's is a different song. */
export const stand = piece({
  id: 'in_r212_3_stand',
  name: 'Music stand',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'ink',
      (t) => {
        pipe(t, [v(0, 0.2, 0), v(0, 1, 0)], 0.014, 5);
        around(3, (c, s) => pipe(t, [v(0, 0.25, 0), v(c * 0.2, 0, s * 0.2)], 0.012, 4));
      },
      satin,
    );
    m.at({ at: [0, 1.05, 0], lean: -28 }, () => {
      m.part(
        'ink',
        (t) => {
          soft(t, -0.22, 0.22, -0.14, 0.17, 0, 0.015, 0.006);
          soft(t, -0.22, 0.22, -0.15, -0.13, -0.05, 0.01, 0.004);
        },
        satin,
      );
      m.part(
        'paper',
        (t) => {
          soft(t, -0.2, -0.005, -0.13, 0.16, -0.012, 0, 0.002);
          soft(t, 0.005, 0.2, -0.13, 0.16, -0.012, 0, 0.002);
        },
        flat,
      );
      m.part(
        'navy',
        (t) => {
          for (const s of [-1, 1])
            for (let k = 0; k < 4; k++) {
              soft(
                t,
                s * 0.1 - 0.075,
                s * 0.1 + 0.075,
                0.1 - k * 0.06,
                0.104 - k * 0.06,
                -0.016,
                -0.01,
                0.001,
              );
              for (let i = 0; i < 3; i++)
                ball(
                  t,
                  s * 0.1 - 0.05 + i * 0.05,
                  0.11 - k * 0.06 + 0.012 * ((i + k) % 3),
                  -0.016,
                  0.011,
                  1,
                  5,
                  3,
                );
            }
        },
        flat,
      );
    });
  },
});

/** Barrel loft: the band practises under glass, and downstairs has joined in. */
const room: RoomRecipe = {
  v: 1,
  id: 'R212-3',
  name: 'Barrel loft',
  w: 9.4,
  d: 6.4,
  h: 2.7,
  floor: 'boards',
  paper: 'plain',
  paint: {
    wall: 'lavender',
    floor: 'larch',
    floor2: 'pinewood',
    trim: 'snow',
    wood: 'walnut',
    one: 'violet',
    two: 'tomato',
    three: 'sunflower',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 1.6, w: 1.1, h: 2.1, top: 'arch', c: 'violet' },
    { kind: 'window', wall: 'front', along: -1.8, w: 1.6, h: 1.2 },
    { kind: 'window', wall: 'back', along: -2.9, w: 1.5, h: 1.4, up: 1, bars: 'middle' },
    { kind: 'window', wall: 'back', along: 2.9, w: 1.5, h: 1.4, up: 1, bars: 'middle' },
    { kind: 'window', wall: 'left', along: 0.2, w: 1.5, h: 1.2, up: 1.1, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r212_3_vault', at: [0, 0, 0], o: { w: 9.4, d: 6.4, rise: 1.6 } },
    {
      p: 'in_rug',
      at: [0, 0, 1.55],
      o: { w: 4.6, d: 2.8, kind: 'rings', round: true, a: 'one', b: 'three' },
    },
    { p: 'in_r212_3_drums', at: [0, 0, 2.05] },
    { p: 'in_r212_3_bass', at: [1.55, 0, 1.55], deg: 12 },
    { p: 'in_r212_3_trombone', at: [-1.5, 0, 1.75], deg: -22, o: { skin: 'mist' } },
    { p: 'in_r212_3_spots', at: [0, 2.95, 0.55], o: { w: 3.6 } },
    { p: 'in_r212_3_stand', at: [0.62, 0, 0.62], deg: 165 },
    { p: 'in_r212_3_stand', at: [-0.75, 0, 0.7], deg: 200 },
    { p: 'in_r212_3_broom', at: [-1.3, 0, -0.5], o: { s: 1.3 } },
    {
      p: 'in_bed',
      wall: ['back', 3.55],
      o: { w: 1.6, l: 1.9, quilt: 'violet', pattern: 'stripes', head: 'round', skin: 'walnut' },
    },
    { p: 'in_counter', wall: ['left', -0.35], o: { w: 1.7, skin: 'three', has: 'both' } },
    { nook: 'table', at: [2.55, 0, -1.75] },
    { p: 'in_pendant', at: [2.55, 0, -1.75], o: { kind: 'cone', drop: 0.9, skin: 'two', power: 1.2 } },
    { nook: 'bed', wall: ['right', 0.45] },
    { nook: 'fond', at: [0.1, 0, -1.85], deg: 10 },
    { nook: 'small', wall: ['right', -0.95] },
    { p: 'in_doormat', at: [1.6, 0, -2.8] },
  ],
};
export default room;
