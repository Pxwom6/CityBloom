import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import { folk } from '../../../kit/shelves/insideFolk';
import { laid, mat } from './_pair';
import { bedding, flat, flower, shiny } from './_small';

const matt = { gloss: 0.08 } as const;

/** A pig at home, sitting down to tea. */
const pig = (m: RoomMaker, at: V3, hat: string, s = 0.62): void =>
  m.at({ at, scale: s }, () =>
    folk(m, {
      ...{ c: 'blush', belly: 'icing', ear: 'small', muzzle: 'rose', nose: 'coral', fat: 1.2 },
      arms: 'wave',
      head: () =>
        m.part(hat, (t) => {
          drum(t, 0, 0, 0.16, 0.18, 0.2, 14, 0.01);
          drum(t, 0, 0, 0.17, 0.29, 0.12, 12, 0.02);
        }),
    }),
  );

const [W, D, H, TOP] = [0.36, 0.28, 0.52, 0.94];
/** The four walls and the roof of a very small house, its door to the street. */
function house(m: RoomMaker, c: string, roof: string, door: string): void {
  m.part(
    c,
    (t) => {
      facing(t, [v(-W, 0, -D), v(W, 0, -D), v(W, H, -D), v(0, TOP - 0.05, -D), v(-W, H, -D)], [0, 0, -1]);
      facing(t, [v(-W, 0, D), v(W, 0, D), v(W, H, D), v(0, TOP - 0.05, D), v(-W, H, D)], [0, 0, 1]);
      for (const s of [-1, 1])
        facing(t, [v(s * W, 0, -D), v(s * W, 0, D), v(s * W, H, D), v(s * W, H, -D)], [s, 0, 0]);
    },
    { ...matt, crease: 0 },
  );
  m.part(roof, (t) => {
    for (const s of [-1, 1]) {
      const n: V3 = [s * 0.75, 0.65, 0];
      const [a, b] = [v(s * (W + 0.1), H - 0.1, 0), v(0, TOP, 0)];
      const q = (dz: number, up: number): V3[] => [
        v(a[0], a[1] + up, -D - dz),
        v(b[0], b[1] + up, -D - dz),
        v(b[0], b[1] + up, D + dz),
        v(a[0], a[1] + up, D + dz),
      ];
      facing(t, q(0.08, 0.05), n);
      facing(t, q(0.08, 0), [-n[0], -n[1], 0]);
      for (const z of [-1, 1])
        facing(
          t,
          [
            v(a[0], a[1], z * (D + 0.08)),
            v(b[0], b[1], z * (D + 0.08)),
            v(b[0], b[1] + 0.05, z * (D + 0.08)),
            v(a[0], a[1] + 0.05, z * (D + 0.08)),
          ],
          [0, 0, z],
        );
    }
  });
  m.part(door, (t) => soft(t, -0.11, 0.11, 0, 0.34, -D - 0.025, -D, 0.01), { gloss: 0.5 });
  m.part('snow', (t) => ball(t, -0.06, 0.18, -D - 0.035, 0.018, 1, 6, 4), shiny);
}

/** What each is built of, to be seen from across the room. */
const STUFF = [
  (m: RoomMaker) =>
    m.part('honey-', (t) => {
      for (let i = 0; i < 9; i++) {
        const x = -0.32 + i * 0.08;
        if (Math.abs(x) > 0.13) box(t, x - 0.012, x + 0.012, 0, H - 0.04, -D - 0.012, -D);
      }
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const z = -D - 0.04 + i * ((2 * D + 0.08) / 6);
          pipe(t, [v(s * (W + 0.05), H - 0.02, z), v(s * (W + 0.17), H - 0.17, z)], [0.03, 0.008], 5);
        }
    }),
  (m: RoomMaker) => {
    m.part('oat', (t) => {
      for (let j = 1; j < 5; j++)
        for (const x of [-W + 0.01, 0.13])
          box(t, x, x + W - 0.14, j * 0.1, j * 0.1 + 0.014, -D - 0.006, -D, ['z-', 'y+']);
    });
    m.part('brick-', (t) => {
      soft(t, 0.12, 0.28, 0.66, 1.12, -0.06, 0.1, 0.015);
      soft(t, 0.1, 0.3, 1.1, 1.17, -0.08, 0.12, 0.015);
    });
  },
  (m: RoomMaker) =>
    m.part('walnut', (t) => {
      for (let j = 0; j < 5; j++)
        for (const s of [-1, 1])
          pipe(
            t,
            [v(s * 0.13, 0.06 + j * 0.1, -D - 0.02), v(s * (W + 0.05), 0.05 + j * 0.1, -D - 0.01)],
            0.03,
            5,
          );
      pipe(t, [v(-0.1, TOP + 0.02, -D - 0.1), v(0.12, TOP + 0.05, D + 0.1)], 0.03, 5);
    }),
] as const;

/**
 * Three little houses on the rug: one of straw, one of bricks, one of sticks. A huff has the first off its feet, a puff
 * the third; the one in the middle takes a huff and a puff at once, and then it is only its front door.
 */
export const pigs = piece({
  id: 'in_r001_pigs',
  name: 'Three little houses',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { a: skin('sunflower', 'Huff'), b: skin('coral', 'Puff') },
  build(o, m) {
    const X = 1.02;
    m.part('leaf', (t) => laid(t, round(34, 1.9, 0, -0.3, 0.72), 0.006), flat);
    m.part('meadow', (t) => laid(t, round(34, 1.8, 0, -0.3, 0.7), 0.009), flat);
    for (const [c, i] of [
      ['snow', 0],
      ['sunflower', 1],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let k = i; k < 14; k += 2) {
            const a = k * 2.4 + 0.5;
            const [x, z] = [cos(a) * (1.15 + (k % 3) * 0.24), -0.3 + sin(a) * (0.75 + (k % 3) * 0.18)];
            laid(t, flower(5, 0.055, x, z), 0.013);
          }
        },
        flat,
      );
    const blow = (s: 1 | -1) =>
      m.toy(
        {
          name: s > 0 ? 'a huff' : 'a puff',
          kind: 'once',
          secs: 5,
          sound: 'swish',
          tread: true,
          note: s > 0 ? 0 : 4,
          then: [
            ['whee', 0.25, s > 0 ? 0 : 3],
            ['oink', 0.9, s > 0 ? 0 : 5],
            ['clunk', 4.7],
          ],
          says:
            s > 0
              ? [
                  'Huff! “Do you mind? I’m having my tea.”',
                  'It takes a huff AND a puff.',
                  'Straw. It’s good for hats.',
                ]
              : [
                  'Puff! “We’d only just tidied.”',
                  'It takes a puff AND a huff.',
                  'Sticks. The dog’s delighted.',
                ],
        },
        () => {
          mat(m, s * X, -1.02, s > 0 ? o.a : o.b);
          // The breath, on its way.
          for (let i = 0; i < 3; i++)
            m.passes(
              [0, 0.25, 0.75],
              () =>
                m.part(
                  'snow',
                  (t) => ball(t, s * X + (i - 1) * 0.16, 0.42 + (i % 2) * 0.12, -0.92, 0.1, 0.8, 8, 5),
                  {
                    casts: false,
                  },
                ),
              { after: i * 0.07, lasts: 0.4 },
            );
          m.at({ at: [s * X, 0, 0.02] }, () => {
            m.cue({ after: 0.3, lasts: 4.2 }, () =>
              m.move({ k: 'open', way: [s * 0.42, 1.02, 0.5], time: 0.35 }, () =>
                m.move({ k: 'open', axis: [0, 0, 1], at: [0, 0.4, 0], by: -s * 0.5, time: 0.35 }, () => {
                  house(m, s > 0 ? 'sunflower' : 'larch', s > 0 ? 'honey' : 'oak', s > 0 ? 'tomato' : 'teal');
                  STUFF[s > 0 ? 0 : 2](m);
                }),
              ),
            );
            // Who lives in it, and what they were in the middle of.
            m.appear([0, 0, 0], () => pig(m, [0, 0, 0.04], s > 0 ? 'lagoon' : 'plum'), {
              after: 0.35,
              lasts: 4.2,
              flat: true,
            });
            m.appear(
              [0, 0, 0],
              () => {
                m.part('snow', (t) => {
                  drum(t, 0.2, -0.2, 0.24, 0.27, 0.16, 14, 0.008);
                  pipe(t, [v(0.2, 0, -0.2), v(0.2, 0.25, -0.2)], 0.025, 6);
                });
                m.part(
                  s > 0 ? 'tomato' : 'teal',
                  (t) => {
                    drum(t, 0.2, -0.2, 0.27, 0.36, 0.06, 10, 0.01);
                    pipe(t, [v(0.25, 0.345, -0.2), v(0.31, 0.33, -0.2), v(0.25, 0.29, -0.2)], 0.012, 4);
                  },
                  shiny,
                );
              },
              { after: 0.35, lasts: 4.2, flat: true },
            );
          });
        },
      );
    const [huff, puff] = [blow(1), blow(-1)];
    m.toy(
      {
        name: 'the brick house',
        kind: 'once',
        secs: 2.6,
        sound: 'bell',
        says: [
          '“Not by the hair of my chinny chin chin.” Then the kettle whistled.',
          'Try blowing. Both of you.',
        ],
      },
      () =>
        m.at({ at: [0, 0, 0.12], scale: 1.12 }, () => {
          house(m, 'brick', 'tomato', 'navy');
          STUFF[1](m);
          m.move({ k: 'flicker', at: [0.2, 1.2, 0.02], by: 0.2, rate: 0.5, rise: 0.5 }, () =>
            m.part('snow', (t) => ball(t, 0.2, 1.24, 0.02, 0.07, 0.9, 8, 5), { casts: false, gloss: 0 }),
          );
          // Its owner has the upstairs window.
          m.part('bulb', (t) => laidUp(t), { ...flat, glow: 0.8 });
          m.lamp([0, 0.62, -0.6], 'bulb', 0.7, 2.2);
        }),
    );
    // A huff and a puff at once: the front door, and the cake he had been hiding.
    m.pair(
      huff,
      puff,
      {
        after: 0.5,
        then: [
          ['creak', 0.4],
          ['cheer', 0.8],
          ['oink', 1.4, 7],
        ],
        says: [
          'A huff AND a puff! “All right, all right. There’s cake.”',
          'Bricks: still up. The pig on the roof: impressed.',
          'You blew the house… a kiss?',
        ],
      },
      () => {
        m.at({ at: [0, 1.16, 0.16] }, () => pig(m, [0, 0, 0], 'tomato', 0.7));
        for (let k = 0; k < 14; k++) {
          const a = k * 1.7;
          m.move({ k: 'bob', way: [0, 0.28, 0], every: 0.7 + (k % 4) * 0.13, phase: k / 14 }, () =>
            m.part(['tomato', 'sunflower', 'lagoon', 'snow'][k % 4]!, (t) => {
              const [x, y, z] = [cos(a) * 0.75, 1.5 + (k % 5) * 0.13, sin(a) * 0.4];
              box(t, x - 0.035, x + 0.035, y, y + 0.07, z - 0.01, z + 0.01, ['x-', 'x+']);
            }),
          );
        }
        m.at({ at: [0, 0, -0.52] }, () => cake(m));
      },
    );
    for (const x of [-X, 0, X]) m.solid(x - 0.4, x + 0.4, -0.3, 0.4, 1);
  },
});
const laidUp = (t: number[]): void =>
  facing(
    t,
    round(12, 0.085, 0, 0.62).map(([a, b]) => v(a, b, -D - 0.006)),
    [0, 0, -1],
  );

function cake(m: RoomMaker): void {
  m.part('snow', (t) => {
    drum(t, 0, 0, 0.3, 0.33, 0.24, 18, 0.01);
    pipe(t, [v(0, 0, 0), v(0, 0.3, 0)], [0.12, 0.03], 8);
  });
  m.part('icing', (t) => drum(t, 0, 0, 0.33, 0.47, 0.18, 18, 0.03));
  m.part('jam', (t) => {
    drum(t, 0, 0, 0.385, 0.41, 0.184, 18, 0.004);
    for (let i = 0; i < 6; i++) ball(t, cos(i * 1.05) * 0.12, 0.485, sin(i * 1.05) * 0.12, 0.028, 1, 6, 4);
  });
}

/** Grandma's away. He is minding the house, the plants, and a scarf that has got rather long. */
export const wolf = piece({
  id: 'in_r001_wolf',
  name: 'Wolf in bed',
  shelf: 'beds',
  zero: 'back',
  solid: 'own',
  params: { quilt: skin('tomato', 'Quilt') },
  build(o, m) {
    m.solid(-0.86, 0.86, -2.1, 0, 0.8);
    m.part(
      'wood',
      (t) => {
        soft(t, -0.86, 0.86, 0.02, 1.25, -0.12, 0, 0.04);
        soft(t, -0.86, 0.86, 0.02, 0.62, -2.1, -1.99, 0.04);
        soft(t, -0.82, 0.82, 0.14, 0.34, -2.02, -0.1, 0.02);
        for (const s of [-1, 1])
          for (const z of [-0.06, -2.04]) ball(t, s * 0.8, z > -1 ? 1.31 : 0.68, z, 0.085, 1, 9, 6);
      },
      { gloss: 0.4 },
    );
    m.at({ at: [0, 0, -0.14] }, () =>
      bedding(m, 1.55, 1.84, 0.3, o.quilt, { kind: 'dots', c2: 'snow', two: false }),
    );
    m.toy(
      {
        name: 'the wolf',
        kind: 'once',
        secs: 4.5,
        sound: 'boing',
        then: [
          ['pop', 0.5, 4],
          ['giggle', 1.4],
        ],
        says: [
          'What big teeth! “All the better for cake.”',
          'What big ears! “I can hear the kettle from here.”',
          'What big eyes! “They’re reading glasses.”',
          'Grandma’s on holiday. He’s watering the plants.',
        ],
      },
      () =>
        m.at({ at: [0.02, 0.5, -0.46], scale: 1.42 }, () =>
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.9 }, () =>
            folk(m, {
              ...{ c: 'gunmetal', belly: 'mist', ear: 'none', muzzle: 'mist', arms: 'front', tail: 'none' },
              nods: { k: 'swing', axis: [0, 0, 1], at: [0, 0.5, 0], by: 0.06, every: 3.6 },
              body: () => {
                // His shawl, and the knitting.
                m.part('lilac', (t) =>
                  lathe(t, [p(0.17, 0.32), p(0.235, 0.33), p(0.18, 0.47), p(0.1, 0.55), p(0, 0.56)], 12),
                );
                m.part('snow', (t) => {
                  for (const s of [-1, 1])
                    pipe(t, [v(s * 0.13, 0.3, -0.3), v(-s * 0.1, 0.44, -0.42)], 0.011, 5);
                });
                m.part('sunflower', (t) => soft(t, -0.11, 0.11, 0.17, 0.34, -0.39, -0.35, 0.015), matt);
              },
              head: () => {
                m.part('gunmetal', (t) => {
                  for (const s of [-1, 1]) lathe(t, [p(0.085, 0.13), p(0, 0.4)], 7, s * 0.14, 0.02);
                });
                // A longer nose than most, and Grandma's cap.
                m.part(
                  'mist',
                  (t) => pipe(t, [v(0, -0.05, -0.14), v(0, -0.065, -0.38)], [0.1, 0.062], 9),
                  matt,
                );
                m.part('ink', (t) => ball(t, 0, -0.015, -0.42, 0.045, 0.85, 8, 5), shiny);
                m.part('snow', (t) => {
                  for (let i = 0; i < 12; i++) {
                    const a = i * 0.5236;
                    ball(t, cos(a) * 0.215, 0.1, 0.035 + sin(a) * 0.215, 0.06, 0.75, 7, 4);
                  }
                });
                m.part('lilac', (t) => ball(t, 0, 0.14, 0.05, 0.235, 0.72, 14, 7), matt);
                m.part('tomato', (t) => {
                  for (const q of [-1, 1]) ball(t, 0.09 + q * 0.055, 0.17, -0.185, 0.045, 0.8, 7, 4);
                  ball(t, 0.09, 0.17, -0.2, 0.026, 1, 6, 4);
                });
                m.part(
                  'gold',
                  (t) => {
                    for (const s of [-1, 1])
                      pipe(
                        t,
                        Array.from({ length: 11 }, (_, i) =>
                          v(s * 0.082 + cos(i * 0.6283) * 0.058, 0.03 + sin(i * 0.6283) * 0.054, -0.222),
                        ),
                        0.009,
                        5,
                      );
                  },
                  shiny,
                );
                // What big teeth. (They come out at night, in a glass.)
                m.appear(
                  [0, -0.12, -0.36],
                  () => {
                    const grin = (r: number, y: number) =>
                      Array.from({ length: 9 }, (_, i) =>
                        p(cos(i * 0.3927) * r, y - sin(i * 0.3927) * r * 0.8),
                      );
                    m.part('jam', (t) => board(t, grin(0.155, -0.105), -0.4, 0.03), matt);
                    m.part(
                      'snow',
                      (t) => {
                        for (let i = 0; i < 5; i++)
                          soft(
                            t,
                            -0.125 + i * 0.051,
                            -0.079 + i * 0.051,
                            -0.165,
                            -0.107,
                            -0.425,
                            -0.39,
                            0.01,
                          );
                      },
                      shiny,
                    );
                    m.part('gold', (t) => soft(t, 0.079, 0.121, -0.16, -0.107, -0.429, -0.4, 0.01), shiny);
                  },
                  { after: 0.4, lasts: 3.6 },
                );
              },
            }),
          ),
        ),
    );
    // A candle by the bed, on a pile of books. He's read them all; the endings could be nicer.
    m.at({ at: [1.12, 0, -0.35] }, () => {
      m.part('plum', (t) => soft(t, -0.2, 0.18, 0, 0.16, -0.16, 0.16, 0.02), { gloss: 0.4 });
      m.part('lagoon', (t) => soft(t, -0.17, 0.2, 0.16, 0.3, -0.15, 0.15, 0.02), { gloss: 0.4 });
      m.part('tomato', (t) => soft(t, -0.18, 0.16, 0.3, 0.46, -0.14, 0.15, 0.02), { gloss: 0.4 });
      m.toy(
        {
          name: 'candle',
          dusk: true,
          sound: 'match',
          says: ['Once upon a time, somebody put the light on.'],
        },
        () => {
          m.part('snow', (t) => drum(t, 0, 0, 0.46, 0.72, 0.06, 10, 0.01));
          m.move({ k: 'flicker', at: [0, 0.72, 0], by: 0.25, rate: 2 }, () =>
            m.part('bulb', (t) => lathe(t, [p(0, 0.72), p(0.05, 0.79), p(0, 0.95)], 7), {
              glow: 1,
              casts: false,
            }),
          );
          m.lamp([0, 1, -0.4], 'bulb', 1.6, 4.5);
        },
      );
    });
    // The scarf: over the quilt, down the side, and off across the floor.
    const way: V3[] = [
      v(0.1, 0.76, -0.95),
      v(0.3, 0.6, -1.25),
      v(0.62, 0.6, -1.4),
      v(0.92, 0.35, -1.45),
      v(0.98, 0.03, -1.6),
      v(1.05, 0.03, -2.2),
      v(0.8, 0.03, -2.55),
    ];
    for (const q of [0, 1])
      m.part(
        q ? 'snow' : 'sunflower',
        (t) => {
          for (let i = 0; i + 1 < way.length; i++)
            for (let j = q; j < 4; j += 2) {
              const at = (k: number, s: number): V3 => {
                const [a, b] = [way[i]!, way[i + 1]!];
                const f = k / 4;
                const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
                const l = Math.sqrt(dx * dx + dz * dz) || 1;
                return v(
                  a[0] + dx * f + ((s * dz) / l) * 0.11,
                  a[1] + (b[1] - a[1]) * f,
                  a[2] + dz * f - ((s * dx) / l) * 0.11,
                );
              };
              facing(t, [at(j, -1), at(j, 1), at(j + 1, 1), at(j + 1, -1)], [0.15, 1, 0]);
            }
        },
        flat,
      );
  },
});

/** He was a prince. He says this is better. */
export const frog = piece({
  id: 'in_r001_frog',
  name: 'Frog with a crown',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('plum', 'Cushion') },
  build(o, m) {
    m.part('gold', (t) => drum(t, 0, 0, 0, 0.34, 0.24, 16, 0.02, 0.17), shiny);
    m.part(o.skin, (t) => ball(t, 0, 0.4, 0, 0.27, 0.35, 14, 6), matt);
    const him = (s: number) =>
      m.at({ at: [0, 0.47, 0], scale: s }, () => {
        m.part('lettuce', (t) => {
          ball(t, 0, 0.1, 0.02, 0.15, 0.8, 12, 7);
          ball(t, 0, 0.2, -0.06, 0.12, 0.7, 12, 6);
          for (const q of [-1, 1]) {
            ball(t, q * 0.07, 0.28, -0.07, 0.05, 1, 8, 5);
            ball(t, q * 0.14, 0.05, 0.02, 0.08, 0.8, 8, 5);
            pipe(t, [v(q * 0.09, 0.1, -0.1), v(q * 0.11, 0.01, -0.16)], [0.03, 0.035], 6);
          }
        });
        m.part(
          'snow',
          (t) => {
            for (const q of [-1, 1]) ball(t, q * 0.07, 0.29, -0.095, 0.036, 1, 8, 5);
          },
          shiny,
        );
        m.part('ink', (t) => {
          for (const q of [-1, 1]) ball(t, q * 0.066, 0.29, -0.125, 0.018, 1, 6, 4);
          pipe(t, bend([-0.08, 0.2, -0.155], [0, 0.155, -0.2], [0.08, 0.2, -0.155], 5), 0.008, 4);
        });
        m.part(
          'gold',
          (t) => {
            drum(t, 0, 0.0, 0.29, 0.33, 0.055, 10, 0.004);
            for (let i = 0; i < 5; i++)
              ball(t, cos(i * 1.257) * 0.05, 0.345, sin(i * 1.257) * 0.05, 0.016, 1.3, 5, 3);
          },
          shiny,
        );
      });
    m.toy(
      {
        name: 'the frog prince',
        kind: 'once',
        secs: 3.4,
        sound: 'pop',
        then: [
          ['chime', 0.35],
          ['boing', 0.7],
          ['pop', 3.1],
        ],
        says: [
          'A kiss! He’s turned into… a bigger frog.',
          'He was a prince once. He says the hours are better.',
          'Mwah. “Is that it?” says the frog.',
        ],
      },
      () => {
        m.vanish([0, 0.5, 0], () => him(1), { after: 0.35, lasts: 2.7 });
        m.appear([0, 0.5, 0], () => him(2.1), { after: 0.45, lasts: 2.6 });
        m.move({ k: 'flicker', at: [0, 1.1, -0.1], by: 0.2, rate: 1.2, rise: 0.4 }, () =>
          m.part('tomato', (t) => ball(t, 0.02, 1.2, -0.1, 0.045, 1, 7, 4), { casts: false }),
        );
      },
    );
  },
});

/** The storybook cottage. Everybody in it has read the book, and they get on very well. */
const room: RoomRecipe = {
  v: 1,
  id: 'R001',
  name: 'Storybook cottage',
  w: 7.2,
  d: 5.2,
  h: 2.8,
  floor: 'boards',
  paper: 'dado',
  dim: 0.3,
  paint: {
    wall: 'butter',
    wall2: 'verdigris',
    floor: 'verdigris',
    floor2: 'teal',
    wood: 'oak',
    one: 'tomato',
    two: 'sunflower',
    three: 'lagoon',
    trim: 'snow',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 1, w: 1.2, h: 2.2, top: 'arch', c: 'sunflower' },
    { kind: 'window', wall: 'front', along: -1.7, w: 1.6, h: 1.2 },
    { kind: 'window', wall: 'left', along: -0.15, w: 1.4, h: 1.15, up: 1.1 },
    { kind: 'window', wall: 'back', along: 2.35, w: 1.35, h: 1.2, up: 1.1 },
    { kind: 'window', wall: 'back', along: -2.55, up: 1.2, w: 0.95, h: 0.95, top: 'round' },
  ],
  pieces: [
    { p: 'in_r001_wolf', wall: ['back', 2.45] },
    { p: 'in_r001_pigs', at: [0.35, 0, 0.15] },
    { p: 'in_fireplace', wall: ['back', -0.45], o: { bent: true, on: 'clock' } },
    { p: 'in_rocker', at: [1.75, 0, 1.65], deg: -40, o: { pillow: 'one' } },
    { p: 'in_curtains', wall: ['back', 2.35, 2.42], o: { w: 1.6, h: 1.4 } },
    { p: 'in_r001_frog', at: [-1.5, 0, -1.95], deg: 10 },
    // The kitchen.
    { p: 'in_counter', wall: ['left', 0.55], o: { w: 1.8, skin: 'one', has: 'both' } },
    { p: 'in_fridge', wall: ['left', 1.85], o: { skin: 'two', who: 'cat' } },
    { nook: 'table', at: [2.55, 0, -1.45] },
    { p: 'in_pendant', at: [2.55, 0, -1.45], o: { kind: 'teacup', drop: 0.75 } },
    { nook: 'bed', wall: ['right', 1.6] },
    { p: 'in_shelf', wall: ['right', -0.2, 1.3], o: { w: 0.8, of: 'books' } },
    { p: 'in_doormat', at: [1, 0, -2.25] },
  ],
};
export default room;
