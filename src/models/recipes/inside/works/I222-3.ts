import { pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomSound } from '../../../../inside/sounds';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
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
  bx,
  egg,
  rod,
  plate,
  chip,
  smile,
  eyes,
  folk,
  bird,
  facing2,
} from './_works-three';

/** The gene lab: they read the order out loud, and wrote down what they heard. */

const wool = { gloss: 0.1 };

/** The ladder everything is written on, up to the ceiling. People climb it at lunch. */
export const ladder = piece({
  id: 'in_i222_3_ladder',
  name: 'The twisted ladder',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    h: size('Height', 3.7, 2, 5, 0.1),
    r: size('How wide', 0.72, 0.4, 1.1, 0.02),
    turns: size('Turns', 1.35, 0.5, 3, 0.05),
  },
  build(o, m) {
    const { h, r } = o;
    const at = (k: number, s: number): V3 =>
      v(cos(k * o.turns * TAU) * r * s, 0.26 + k * (h - 0.36), sin(k * o.turns * TAU) * r * s);
    m.part('two', (t) => drum(t, 0, 0, 0, 0.24, r * 1.35, 26, 0.05, r * 1.15), satin);
    m.solidRound(0, 0, r * 1.3, h);
    m.toy(
      {
        name: 'twisted ladder',
        on: true,
        sound: 'chime',
        says: [
          'It says “two eyes, one nose”. Then it says “beans”.',
          'You’ve got one of these. It’s smaller. It’s everywhere.',
          'It goes round. Like you, after lunch.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.05 }, () => {
          const n = 26;
          for (const [s, c] of [
            [1, 'tomato'],
            [-1, 'blue'],
          ] as const)
            m.part(
              c,
              (t) =>
                pipe(
                  t,
                  Array.from({ length: n + 1 }, (_, i) => at(i / n, s)),
                  0.09,
                  8,
                ),
              shiny,
            );
          const pairs = [
            ['sunflower', 'leaf'],
            ['flamingo', 'pool'],
            ['leaf', 'sunflower'],
            ['pool', 'flamingo'],
          ] as const;
          for (let i = 0; i < 14; i++) {
            const k = (i + 0.6) / 14.4;
            const [a, b] = [at(k, 1), at(k, -1)];
            const mid = v(0, a[1], 0);
            m.part(pairs[(i * 3) % 4]![0], (t) => rod(t, a, mid, 0.05, 7), shiny);
            m.part(pairs[(i * 3) % 4]![1], (t) => rod(t, mid, b, 0.05, 7), shiny);
          }
          // Somebody on it.
          const [q] = [at(0.47, 1)];
          m.at({ at: [q[0] * 0.55, q[1] + 0.03, q[2] * 0.55], deg: 200, scale: 0.7 }, () =>
            folk(m, {
              c: 'walnut',
              belly: 'larch',
              muzzle: 'larch',
              ear: 'round',
              inner: 'larch',
              arms: 'up',
              tail: 'long',
              sit: true,
            }),
          );
        }),
    );
  },
});

/** What they made. Every one of them is exactly what was asked for. */
export const mix = piece({
  id: 'in_i222_3_mix',
  name: 'Exactly what was asked for',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    of: pick('What', ['caterpillar', 'dandelion', 'catfish', 'hedgehog', 'foxglove'], 'dandelion'),
    s: size('How big', 1, 0.6, 1.6, 0.05),
    base: skin('snow', 'The stand'),
  },
  build(o, m) {
    const low = o.of === 'caterpillar' || o.of === 'hedgehog';
    const top = low ? 0.34 : 0.6;
    const rr = low ? 0.78 : 0.42;
    m.part(o.base, (t) => drum(t, 0, 0, 0, top, rr, 24, 0.04, rr * 0.94), satin);
    m.part(
      'two',
      (t) => lathe(t, [p(rr * 0.955 + 0.014, top - 0.12), p(rr * 0.95 + 0.012, top - 0.06)], 24),
      flat,
    );
    m.solidRound(0, 0, rr, top + 0.8);
    const says: Record<string, string[]> = {
      caterpillar: [
        'They asked for a caterpillar. They got a CAT-erpillar.',
        'Sixteen paws. She wants every one of them stroked.',
        'In spring she’ll be a very heavy butterfly.',
      ],
      dandelion: [
        'A dande-LION.',
        'Don’t blow on him. He hates that.',
        'Raaah, he says. Some of it comes off.',
      ],
      catfish: [
        'A CAT-fish. She watches herself all day.',
        'She wants to be let out. Now in. Now out.',
        'Meow, in bubbles.',
      ],
      hedgehog: [
        'A HEDGE-hog. We trim him on Fridays.',
        'Oink, said the hedge.',
        'There’s a robin in him. We’ve left it.',
      ],
      foxglove: ['A FOX-glove. Six gloves. He’s only got four paws.', 'He leaves no prints. Suspicious.'],
    };
    const noise: Record<string, RoomSound> = {
      caterpillar: 'meow',
      dandelion: 'roar',
      catfish: 'bubbles',
      hedgehog: 'squeak',
      foxglove: 'pop',
    };
    m.toy({ name: o.of, kind: 'once', secs: 2.4, sound: noise[o.of]!, says: says[o.of]! }, () =>
      m.at({ at: [0, top, 0], scale: o.s }, () => {
        if (o.of === 'caterpillar') {
          const cs = ['ginger', 'cream2', 'ginger', 'cream2', 'ginger', 'cream2', 'ginger'];
          const n = cs.length;
          const p0 = (i: number): V3 => {
            const a = 0.5 + i * 0.62;
            return v(cos(a) * 0.46, 0.25, sin(a) * 0.46);
          };
          cs.forEach((c, i) => {
            const [x, , z] = p0(i);
            m.move({ k: 'bob', way: [0, 0.13, 0], every: 0.8, phase: i / n }, () => {
              m.part(
                c,
                (t) => {
                  ball(t, x, 0.26, z, 0.185, 1, 12, 7);
                  for (const s of SIDES)
                    egg(t, x * (1 + s * 0.24), 0.05, z * (1 + s * 0.24), 0.06, 0.05, 0.06, 7, 4);
                },
                wool,
              );
              if (i === n - 1)
                m.part(
                  c,
                  (t) =>
                    pipe(
                      t,
                      [v(x, 0.35, z), v(x + 0.12, 0.52, z), v(x + 0.05, 0.72, z)],
                      [0.06, 0.05, 0.025],
                      6,
                    ),
                  wool,
                );
            });
          });
          // The front end.
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0.32, 0.4, -0.16], by: 0.14, every: 1.2 }, () =>
            m.at({ at: [0.42, 0.5, -0.04], deg: 12, scale: 1.25 }, () => {
              m.part(
                'ginger',
                (t) => {
                  ball(t, 0, 0, 0, 0.2, 0.93, 13, 8);
                  for (const s of SIDES) lathe(t, [p(0.075, 0.12), p(0, 0.31)], 6, s * 0.12, 0);
                },
                wool,
              );
              m.part('cream2', (t) => egg(t, 0, -0.06, -0.16, 0.085, 0.06, 0.06, 9, 5), wool);
              m.part('icing', (t) => ball(t, 0, -0.03, -0.225, 0.024, 0.8, 6, 4), satin);
              eyes(m, 0, 0.05, -0.175, 0.08, 0.05);
              m.part(
                'ink',
                (t) => {
                  for (const s of SIDES)
                    for (const k of [-0.02, 0.03])
                      rod(t, v(s * 0.08, -0.05, -0.19), v(s * 0.27, -0.05 + k * 1.6, -0.17), 0.006, 3);
                },
                flat,
              );
            }),
          );
        } else if (o.of === 'dandelion') {
          m.part(
            'waffle',
            (t) => lathe(t, [p(0, 0), p(0.2, 0), p(0.27, 0.3), p(0.22, 0.3), p(0.2, 0.24), p(0, 0.24)], 16),
            matt,
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.24, 0], by: 0.12, every: 1.2 }, () => {
            m.part(
              'leaf',
              (t) => {
                pipe(t, bend([0, 0.22, 0], [0.12, 0.6, 0], [0, 0.98, 0.02], 6), 0.045, 7);
                for (const s of SIDES)
                  facing2(t, [
                    v(0, 0.28, 0),
                    v(s * 0.16, 0.42, -0.08),
                    v(s * 0.22, 0.38, -0.05),
                    v(s * 0.36, 0.44, -0.04),
                    v(s * 0.4, 0.34, 0),
                    v(s * 0.2, 0.3, 0.05),
                  ]);
                // Paws, for the look of it.
                for (const s of SIDES)
                  pipe(
                    t,
                    [v(0.05, 0.66, 0), v(s * 0.2 + 0.02, 0.62, -0.1), v(s * 0.24, 0.74, -0.16)],
                    [0.035, 0.035, 0.045],
                    6,
                  );
              },
              { gloss: 0.3, crease: 50 },
            );
            m.at({ at: [0, 1.2, 0] }, () => {
              m.part(
                'sunflower',
                (t) => {
                  board(t, star(17, 0.43, 0.3), 0.02, 0.05, 0.008);
                  board(t, star(15, 0.36, 0.25, 0, 0, 0.2), -0.05, 0.05, 0.008);
                },
                matt,
              );
              m.part(
                'honey',
                (t) => {
                  egg(t, 0, 0, -0.06, 0.22, 0.21, 0.15, 14, 8);
                  for (const s of SIDES) ball(t, s * 0.2, 0.19, -0.06, 0.07, 1, 8, 5);
                },
                wool,
              );
              m.part(
                'cream2',
                (t) => {
                  for (const s of SIDES) egg(t, s * 0.055, -0.07, -0.2, 0.07, 0.055, 0.05, 9, 5);
                },
                wool,
              );
              m.part('choc', (t) => egg(t, 0, -0.015, -0.235, 0.05, 0.035, 0.03, 8, 4), satin);
              eyes(m, 0, 0.07, -0.185, 0.085, 0.05);
            });
          });
          for (let i = 0; i < 6; i++)
            m.move(
              { k: 'ride', way: [-0.7 - (i % 3) * 0.2, 0.5 + (i % 2) * 0.3, -0.2], every: 2.4, phase: i / 6 },
              () =>
                m.part(
                  'sunflower',
                  (t) => board(t, star(5, 0.045, 0.015, 0.1 - i * 0.05, 1.45), -0.05, 0.01),
                  matt,
                ),
            );
        } else if (o.of === 'catfish') {
          m.part('chrome', (t) => lathe(t, [p(0.22, 0), p(0.3, 0.05), p(0.2, 0.08)], 16), shiny);
          m.part('ice', (t) => egg(t, 0, 0.52, 0, 0.52, 0.47, 0.5, 20, 11), glass);
          m.part('ice', (t) => hoop(t, 0, 0.93, 0, 0.27, 0.03, 20, 5), shiny);
          m.part('honey', (t) => egg(t, 0, 0.13, 0, 0.33, 0.07, 0.31, 14, 5), matt);
          m.part(
            'leaf',
            (t) => {
              for (const s of [-0.2, 0.26])
                pipe(
                  t,
                  [v(s, 0.14, 0.12), v(s + 0.05, 0.4, 0.13), v(s - 0.02, 0.66, 0.12)],
                  [0.035, 0.03, 0.005],
                  5,
                );
            },
            matt,
          );
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 1 / 2.4 }, () =>
            m.at({ at: [0, 0.5, -0.12], deg: 62 }, () => {
              m.part(
                'dusk',
                (t) => {
                  egg(t, 0, 0, 0.13, 0.12, 0.13, 0.24, 12, 7);
                  facing2(t, [v(0, 0, 0.32), v(0, 0.17, 0.5), v(0, 0, 0.44), v(0, -0.17, 0.5)]);
                  facing2(t, [v(0, 0.11, 0.02), v(0, 0.24, 0.16), v(0, 0.1, 0.24)]);
                  ball(t, 0, 0.02, -0.1, 0.15, 0.95, 12, 7);
                  for (const s of SIDES) {
                    lathe(t, [p(0.055, 0.12), p(0, 0.26)], 6, s * 0.09, -0.08);
                    facing2(t, [v(s * 0.1, -0.02, 0.05), v(s * 0.26, -0.09, 0.14), v(s * 0.1, -0.06, 0.17)]);
                  }
                },
                { gloss: 0.6 },
              );
              m.part('snow', (t) => egg(t, 0, -0.03, -0.22, 0.06, 0.045, 0.045, 8, 4), wool);
              m.part('icing', (t) => ball(t, 0, -0.01, -0.265, 0.018, 0.8, 6, 3), satin);
              eyes(m, 0, 0.055, -0.225, 0.06, 0.038);
              m.part(
                'ink',
                (t) => {
                  for (const s of SIDES)
                    for (const k of [-0.02, 0.02])
                      rod(t, v(s * 0.05, -0.03, -0.24), v(s * 0.2, -0.03 + k * 1.6, -0.23), 0.005, 3);
                },
                flat,
              );
            }),
          );
          for (let i = 0; i < 4; i++)
            m.move({ k: 'ride', way: [0, 0.5, 0], every: 1.2, phase: i / 4 }, () =>
              m.part('paper', (t) => ball(t, (i % 2) * 0.12 - 0.06, 0.4, -0.2, 0.022, 1, 6, 4), shiny),
            );
        } else if (o.of === 'hedgehog') {
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.6 }, () => {
            const leafy = (
              t: Tris,
              x: number,
              y: number,
              z: number,
              rx: number,
              ry: number,
              rz: number,
              n: number,
            ) => {
              egg(t, x, y, z, rx, ry, rz, 11, 7);
              for (let i = 0; i < n; i++) {
                const a = i * 2.4;
                const k = -0.75 + (1.6 * (i + 0.5)) / n;
                const q = Math.sqrt(Math.max(0, 1 - k * k));
                ball(
                  t,
                  x + cos(a) * q * rx * 0.93,
                  y + k * ry * 0.93,
                  z + sin(a) * q * rz * 0.93,
                  0.085 * (0.8 + speck(i, 2) * 0.5),
                  1,
                  5,
                  3,
                );
              }
            };
            m.part(
              'leaf',
              (t) => {
                leafy(t, 0, 0.48, 0.12, 0.35, 0.3, 0.46, 34);
                leafy(t, 0, 0.62, -0.4, 0.24, 0.23, 0.2, 16);
                for (const s of SIDES)
                  for (const z of [-0.12, 0.38])
                    pipe(t, [v(s * 0.2, 0.28, z), v(s * 0.2, 0, z)], [0.1, 0.09], 7);
              },
              { gloss: 0.1, crease: 20 },
            );
            m.part(
              'meadow',
              (t) => {
                pipe(t, [v(0, 0.57, -0.56), v(0, 0.56, -0.72)], [0.12, 0.11], 11);
                for (const s of SIDES)
                  facing2(t, [v(s * 0.08, 0.82, -0.42), v(s * 0.24, 0.76, -0.38), v(s * 0.22, 0.98, -0.46)]);
                pipe(t, bend([0, 0.52, 0.56], [0.16, 0.66, 0.68], [0, 0.7, 0.6], 6), 0.025, 5);
              },
              wool,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of SIDES) plate(t, s * 0.045, 0.56, -0.72, 0.022, 0.008, 7);
              },
              flat,
            );
            eyes(m, 0, 0.7, -0.59, 0.1, 0.052);
            m.part(
              'flamingo',
              (t) => {
                for (const [x, y, z] of [
                  [0.3, 0.6, -0.02],
                  [-0.3, 0.55, 0.2],
                  [0.18, 0.76, 0.1],
                  [-0.12, 0.79, 0.3],
                  [0.3, 0.44, 0.36],
                ] as const)
                  ball(t, x, y, z, 0.055, 1, 7, 4);
              },
              satin,
            );
          });
          m.at({ at: [-0.05, 0.78, 0.02], deg: 50, scale: 0.7 }, () =>
            bird(m, { c: 'walnut', belly: 'tomato', wing: 'oak', tail: 0.12 }),
          );
        } else if (o.of === 'foxglove') {
          m.part(
            'waffle',
            (t) => lathe(t, [p(0, 0), p(0.2, 0), p(0.27, 0.3), p(0.22, 0.3), p(0.2, 0.24), p(0, 0.24)], 16),
            matt,
          );
          m.part(
            'leaf',
            (t) => {
              pipe(
                t,
                bend([0, 0.22, 0], [0.05, 0.8, 0], [0, 1.24, 0], 6),
                [0.05, 0.05, 0.045, 0.04, 0.035, 0.03, 0.03],
                7,
              );
              for (const s of SIDES)
                facing2(t, [
                  v(0, 0.28, 0),
                  v(s * 0.2, 0.42, -0.08),
                  v(s * 0.42, 0.36, -0.02),
                  v(s * 0.2, 0.3, 0.05),
                ]);
            },
            { gloss: 0.3, crease: 50 },
          );
          // Gloves, where the bells would be.
          [
            [-1, 0.5],
            [1, 0.62],
            [-1, 0.76],
            [1, 0.88],
          ].forEach(([s, y], i) =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, y!, 0], by: 0.2, every: 0.6, phase: i / 4 }, () => {
              m.part(
                ['tomato', 'pool', 'sunflower', 'plum'][i]!,
                (t) => {
                  rod(t, v(0, y!, 0), v(s! * 0.13, y! + 0.04, -0.03), 0.02, 5);
                  pipe(
                    t,
                    [
                      v(s! * 0.12, y! + 0.04, -0.03),
                      v(s! * 0.19, y! - 0.02, -0.05),
                      v(s! * 0.23, y! - 0.11, -0.07),
                    ],
                    [0.05, 0.065, 0.075],
                    8,
                  );
                  for (const k of [-0.05, -0.015, 0.02, 0.055])
                    rod(
                      t,
                      v(s! * 0.23 + k, y! - 0.13, -0.07),
                      v(s! * 0.25 + k * 1.3, y! - 0.23, -0.08),
                      0.02,
                      5,
                    );
                  rod(t, v(s! * 0.2, y! - 0.05, -0.1), v(s! * 0.17, y! - 0.13, -0.14), 0.02, 5);
                },
                matt,
              );
            }),
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.15, 0], by: 0.13, every: 1.2 }, () =>
            m.at({ at: [0, 1.32, 0] }, () => {
              m.part(
                'marigold',
                (t) => {
                  ball(t, 0, 0, 0, 0.2, 0.93, 13, 8);
                  pipe(t, [v(0, -0.04, -0.12), v(0, -0.06, -0.34)], [0.11, 0.03], 9);
                  for (const s of SIDES) lathe(t, [p(0.085, 0.1), p(0, 0.36)], 6, s * 0.12, 0.0);
                },
                wool,
              );
              m.part(
                'snow',
                (t) => {
                  for (const s of SIDES) egg(t, s * 0.11, -0.07, -0.13, 0.08, 0.07, 0.07, 9, 5);
                },
                wool,
              );
              m.part('ink', (t) => ball(t, 0, -0.05, -0.35, 0.034, 0.9, 7, 4), shiny);
              eyes(m, 0, 0.055, -0.175, 0.08, 0.046);
            }),
          );
        }
      }),
    );
  },
});

/** Four of the family, in frames. It is a very strong nose. */
export const family = piece({
  id: 'in_i222_3_family',
  name: 'You can see they are related',
  shelf: 'walls',
  zero: 'wall',
  params: { apart: size('How far apart', 0.98, 0.7, 1.6, 0.02) },
  build(o, m) {
    const nose = (x: number, y: number) =>
      m.part('flamingo', (t) => egg(t, x, y, -0.11, 0.13, 0.12, 0.1, 12, 7), shiny);
    m.toy(
      {
        name: 'family portraits',
        kind: 'once',
        secs: 1.6,
        sound: 'honk',
        says: [
          'Honk.',
          'You can tell. I don’t know how. You can just tell.',
          'Granny, Uncle, the baby, and the fern.',
          'It skips a generation. It didn’t skip the fern.',
        ],
      },
      () => {
        for (let i = 0; i < 4; i++) {
          const x = (1.5 - i) * o.apart;
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [x, 1.05, 0], by: 0.05, every: 0.8, phase: i / 4 },
            () => {
              m.part(
                ['gold', 'walnut', 'gold', 'walnut'][i]!,
                (t) => soft(t, x - 0.42, x + 0.42, 0, 1.04, -0.05, 0, 0.03),
                shiny,
              );
              m.part(
                ['mintice', 'butter', 'powder', 'shell'][i]!,
                (t) => chip(t, x, 0.08, -0.053, 0.68, 0.88),
                flat,
              );
              const y = 0.5;
              if (i < 3) {
                m.part(
                  ['navy', 'plum', 'snow'][i]!,
                  (t) =>
                    board(
                      t,
                      round(14, 0.31, x, 0.13, 0.55).map(([a, b]) => p(a, Math.max(0.09, b))),
                      -0.062,
                      0.008,
                    ),
                  flat,
                );
                m.part(
                  ['peach', 'toast', 'shell'][i]!,
                  (t) => egg(t, x, y, -0.055, 0.21, 0.235, 0.04, 14, 6),
                  wool,
                );
                m.part(
                  ['mist', 'ink', 'ginger'][i]!,
                  (t) => {
                    if (i === 0) {
                      for (let k = 0; k < 7; k++)
                        ball(
                          t,
                          x + cos(0.1 + k * 0.49) * 0.21,
                          y + 0.06 + sin(0.1 + k * 0.49) * 0.2,
                          -0.06,
                          0.085,
                          1,
                          7,
                          4,
                        );
                      ball(t, x, y + 0.31, -0.06, 0.09, 1, 8, 5);
                    } else if (i === 1) {
                      board(
                        t,
                        [
                          p(x - 0.17, y - 0.1),
                          p(x, y - 0.06),
                          p(x + 0.17, y - 0.1),
                          p(x + 0.24, y - 0.04),
                          p(x + 0.2, y - 0.17),
                          p(x, y - 0.13),
                          p(x - 0.2, y - 0.17),
                          p(x - 0.24, y - 0.04),
                        ],
                        -0.13,
                        0.03,
                        0.005,
                      );
                      board(t, round(12, 0.2, x, y + 0.17, 0.45), -0.09, 0.03, 0.005);
                    } else
                      pipe(
                        t,
                        bend(
                          [x, y + 0.22, -0.07],
                          [x + 0.13, y + 0.36, -0.09],
                          [x - 0.02, y + 0.31, -0.08],
                          5,
                        ),
                        0.018,
                        5,
                      );
                  },
                  matt,
                );
              } else {
                m.part(
                  'tomato',
                  (t) =>
                    board(
                      t,
                      [p(x - 0.17, 0.12), p(x + 0.17, 0.12), p(x + 0.22, 0.36), p(x - 0.22, 0.36)],
                      -0.07,
                      0.016,
                    ),
                  flat,
                );
                m.part(
                  'leaf',
                  (t) => {
                    for (let k = 0; k < 9; k++) {
                      const a = 0.15 + k * 0.355;
                      pipe(
                        t,
                        bend(
                          [x, 0.36, -0.06],
                          [x + cos(a) * 0.14, 0.5 + sin(a) * 0.3, -0.07],
                          [x + cos(a) * 0.31, 0.45 + sin(a) * 0.36, -0.065],
                          4,
                        ),
                        [0.02, 0.035, 0.035, 0.025, 0.005],
                        5,
                      );
                    }
                  },
                  wool,
                );
              }
              m.part(
                'ink',
                (t) => {
                  for (const s of SIDES)
                    plate(t, x + s * 0.08, y + 0.1, i === 3 ? -0.1 : -0.093, 0.024, 0.01, 8);
                },
                flat,
              );
              nose(x, y - 0.01);
              smile(m, x, y - 0.13, -0.105, 0.14, 0.01);
            },
          );
        }
      },
    );
  },
});

/** The delivery. They had asked for genes. */
export const jeans = piece({
  id: 'in_i222_3_jeans',
  name: 'A close look at the jeans',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('The bench', 2.6, 1.8, 4, 0.1), skin: skin('teal', 'The microscope') },
  build(o, m) {
    const w = o.w / 2;
    m.part(
      'snow',
      (t) => {
        soft(t, -w, w, 0.72, 0.8, -0.42, 0.42, 0.03);
        for (const s of SIDES)
          soft(t, s * (w - 0.35) - 0.28, s * (w - 0.35) + 0.28, 0, 0.73, -0.34, 0.36, 0.03, true);
      },
      satin,
    );
    m.solid(-w, w, -0.42, 0.42, 1.7);
    // (One pair, folded over flat, seen from in front.)
    const pair = (t: Tris, s: number, legs = 1): void =>
      board(
        t,
        [
          p(-0.2 * s, 0),
          p(0.2 * s, 0),
          p(0.24 * s, -0.68 * s * legs),
          p(0.05 * s, -0.68 * s * legs),
          p(0, -0.24 * s),
          p(-0.05 * s, -0.68 * s * legs),
          p(-0.24 * s, -0.68 * s * legs),
        ].reverse(),
        -0.02,
        0.05,
        0.012,
      );
    m.toy(
      {
        name: 'microscope',
        sound: 'boing',
        says: [
          'Hmm. Blue.',
          'We asked for GENES. We’ve asked four times.',
          'They run in the family. These ones have run in the wash.',
          'Look: a button. That explains the button.',
        ],
      },
      () => {
        m.at({ at: [w * 0.35, 0.8, 0.02] }, () => {
          m.part(
            o.skin,
            (t) => {
              soft(t, -0.32, 0.32, 0, 0.09, -0.34, 0.34, 0.03);
              pipe(t, bend([0, 0.08, 0.27], [0, 0.75, 0.52], [0, 1.0, 0.06], 7), 0.075, 9);
            },
            shiny,
          );
          m.part(
            'chrome',
            (t) => {
              soft(t, -0.25, 0.25, 0.26, 0.3, -0.25, 0.2, 0.01);
            },
            shiny,
          );
          m.move({ k: 'open', way: [0, -0.12, 0] }, () => {
            m.part(
              'snow',
              (t) => {
                pipe(t, [v(0, 0.55, -0.12), v(0, 1.05, 0.02), v(0, 1.32, 0.1)], [0.085, 0.11, 0.1], 12);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                pipe(t, [v(0, 1.32, 0.1), v(0, 1.42, 0.13)], 0.12, 12);
                pipe(t, [v(0, 0.44, -0.15), v(0, 0.56, -0.12)], [0.05, 0.075], 10);
              },
              satin,
            );
          });
          m.at({ at: [0, 0.315, -0.08], lean: 90 }, () => m.part('denim', (t) => pair(t, 0.42), matt));
        });
        // What is seen in it, on the screen behind.
        m.at({ at: [-w * 0.42, 0.8, 0.12] }, () => {
          m.part(
            'gunmetal',
            (t) => {
              soft(t, -0.52, 0.52, 0.12, 0.98, -0.06, 0.04, 0.03);
              soft(t, -0.2, 0.2, 0, 0.13, -0.12, 0.12, 0.02);
            },
            satin,
          );
          m.part('screen', (t) => chip(t, 0, 0.18, -0.064, 0.92, 0.74), { glow: 0.8, casts: false });
          m.at({ at: [0, 0.84, -0.07] }, () => m.part('denim', (t) => pair(t, 0.82), flat));
          m.move({ k: 'open', axis: [0, 0, 1], at: [0, 0.55, 0], by: 3.14159 }, () =>
            m.part('sunflower', (t) => plate(t, 0, 0.78, -0.09, 0.035, 0.012, 9), lit),
          );
        });
      },
    );
    m.place([w * 0.35, 0, -0.9], 'work', 'work', 180);
    m.place([-w * 0.45, 0, -0.95], 'work', 'work', 180);
  },
});

/** And the rest of the delivery, pegged out to dry. */
export const line = piece({
  id: 'in_i222_3_line',
  name: 'The wrong delivery',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 3.4, 1.4, 6, 0.1) },
  build(o, m) {
    const n = Math.floor(o.w / 0.62);
    m.part(
      'oat',
      (t) => pipe(t, bend([-o.w / 2, 0.06, -0.14], [0, -0.06, -0.16], [o.w / 2, 0.06, -0.14], 8), 0.013, 4),
      matt,
    );
    m.part(
      'brass',
      (t) => {
        for (const s of SIDES) rod(t, v((s * o.w) / 2, 0.06, 0), v((s * o.w) / 2, 0.06, -0.17), 0.025, 6);
      },
      shiny,
    );
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (o.w / n);
      const s = [1, 1.25, 0.6, 1.1, 0.8][i % 5]!;
      m.move({ k: 'swing', axis: [1, 0, 0], at: [x, 0, -0.14], by: 0.05, every: 2.6 + i * 0.3 }, () => {
        m.part(
          i % 3 === 1 ? 'navy' : i % 3 ? 'periwinkle' : 'denim',
          (t) => {
            board(
              t,
              [
                p(x - 0.2 * s, 0),
                p(x + 0.2 * s, 0),
                p(x + 0.25 * s, -0.74 * s),
                p(x + 0.05 * s, -0.74 * s),
                p(x, -0.26 * s),
                p(x - 0.05 * s, -0.74 * s),
                p(x - 0.25 * s, -0.74 * s),
              ].reverse(),
              -0.17,
              0.05,
              0.012,
            );
          },
          matt,
        );
        m.part(
          'sunflower',
          (t) => {
            plate(t, x, -0.05, -0.17, 0.02, 0.01, 7);
            for (const k of SIDES)
              board(
                t,
                [
                  p(x + k * 0.17 * s, -0.06),
                  p(x + k * 0.09 * s, -0.06),
                  p(x + k * 0.09 * s, -0.075),
                  p(x + k * 0.17 * s, -0.075),
                ],
                -0.175,
                0.006,
              );
          },
          flat,
        );
        m.part(
          'birch',
          (t) => {
            for (const k of SIDES) bx(t, x + k * 0.15 * s, -0.05, -0.145, 0.035, 0.12, 0.07, 0.006);
          },
          satin,
        );
      });
    }
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I222-3',
  name: 'Gene lab',
  w: 12,
  d: 7.8,
  h: 3.8,
  shape: 'cut',
  floor: 'check',
  paper: 'half',
  paint: { wall: 'snow', wall2: 'flamingo', trim: 'snow', floor: 'powder', floor2: 'ivory', two: 'plum' },
  says: [
    'We do what it says on the form. Exactly what it says.',
    'I’m half potato on my mother’s side. Aren’t we all?',
    'Next week: butter-fly.',
    'Speak clearly when you order. That’s all I ask.',
    'I’ve got my dad’s nose. He wants it back.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.3, w: 1.6, h: 2.4, c: 'plum' },
    { kind: 'window', wall: 'left', along: 0, w: 1.6, h: 1.6, up: 1.4, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 'back', along: 0, w: 1.3, h: 1.7, up: 1.5, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 'front', along: 3.4, w: 1.9, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: -3.2, w: 1.9, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i222_3_ladder', at: [0, 0, 2.2], o: { h: 3.75, r: 0.72 } },
    { p: 'in_i222_3_family', wall: ['back', 2.5, 1.7], o: { apart: 0.86 } },
    { p: 'in_i222_3_line', wall: ['back', -2.7, 2.95], o: { w: 3.2 } },
    { p: 'in_i222_3_jeans', at: [2.9, 0, 2.6], o: { w: 2.6 } },
    { p: 'in_i222_3_mix', at: [-2.2, 0, 1.5], deg: -4, o: { of: 'dandelion', s: 1.25 } },
    { p: 'in_i222_3_mix', at: [-4.4, 0, 1.2], deg: -20, o: { of: 'catfish', s: 1.25 } },
    { p: 'in_i222_3_mix', at: [3.8, 0, -0.5], deg: 24, o: { of: 'hedgehog', s: 1.3 } },
    { p: 'in_i222_3_mix', at: [0.9, 0, -0.6], deg: 0, o: { of: 'caterpillar', s: 1.25 } },
    { p: 'in_i222_3_mix', at: [-3.5, 0, -1.5], deg: -14, o: { of: 'foxglove', s: 1.2 } },
    { p: 'in_w3_lamp', at: [3.3, 0, 0.7], o: { drop: 0.35, skin: 'plum', power: 1.8, reach: 5.5 } },
    { p: 'in_w3_lamp', at: [-0.9, 0, -1.2], o: { drop: 0.35, skin: 'sunflower', power: 1.7, reach: 5.5 } },
    { p: 'in_w3_lamp', at: [-4.1, 0, 0.2], o: { drop: 0.35, skin: 'plum', power: 1.8, reach: 5.5 } },
    { p: 'in_doormat', at: [0.3, 0, -3.55], o: { w: 1.4 } },
  ],
};
export default room;
