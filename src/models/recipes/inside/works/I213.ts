import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { cup } from '../../../kit/shelves/insideHome';
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  SIDES,
  egg,
  rod,
  plate,
  loop,
  mat,
  appears,
  someone,
  smile,
  around,
  eyes,
  townie,
} from './_works-three';

/** The balloon works: a desk that has gone up, a hedgehog who is being very careful, and a dog who should be a giraffe. */

const tight = { gloss: 1 };
const PARTY = ['tomato', 'pool', 'sunflower', 'flamingo', 'leaf', 'plum', 'marigold', 'teal'];

/** A balloon by its middle, with its knot. */
function balloon(m: RoomMaker, c: string, x: number, y: number, z: number, r: number): void {
  m.part(
    c,
    (t) => {
      egg(t, x, y, z, r, r * 1.14, r, 12, 8);
      pipe(t, [v(x, y - r * 1.08, z), v(x, y - r * 1.3, z)], [r * 0.05, r * 0.16], 6);
    },
    tight,
  );
  m.part(
    'paper',
    (t) => egg(t, x + r * 0.42, y + r * 0.45, z - r * 0.74, r * 0.12, r * 0.19, r * 0.05, 7, 4),
    { ...lit, glow: 0.8 },
  );
}

/** The things you can make of one long balloon. They are all the same balloon. */
function twisted(m: RoomMaker, kind: 'giraffe' | 'dog', c: string): void {
  const tall = kind === 'giraffe';
  const [leg, neck] = tall ? [0.62, 0.92] : [0.3, 0.2];
  const long = tall ? 0.42 : 0.78;
  const r = 0.115;
  m.part(
    c,
    (t) => {
      pipe(
        t,
        [
          v(0, leg + 0.06, -long / 2),
          v(0, leg + 0.06, -long * 0.42),
          v(0, leg + 0.06, long * 0.42),
          v(0, leg + 0.06, long / 2),
        ],
        [r * 0.5, r, r, r * 0.5],
        10,
      );
      for (const s of SIDES)
        for (const z of SIDES)
          pipe(
            t,
            [
              v(s * 0.05, leg + 0.03, (z * long) / 2),
              v(s * 0.11, leg * 0.86, (z * long) / 2),
              v(s * 0.13, leg * 0.14, (z * long) / 2),
              v(s * 0.13, 0, (z * long) / 2),
            ],
            [r * 0.45, r * 0.9, r * 0.9, r * 0.45],
            9,
          );
      const y = leg + 0.1 + neck;
      pipe(
        t,
        [
          v(0, leg + 0.08, -long / 2),
          v(0, leg + 0.18, -long / 2 - 0.03),
          v(0, y - 0.1, -long / 2 - 0.09),
          v(0, y, -long / 2 - 0.1),
        ],
        [r * 0.5, r * 0.95, r * 0.95, r * 0.45],
        9,
      );
      for (const s of SIDES)
        pipe(
          t,
          [
            v(s * 0.04, y, -long / 2 - 0.09),
            v(s * 0.13, y + 0.05, -long / 2 - 0.07),
            v(s * 0.17, y + 0.17, -long / 2 - 0.05),
            v(s * 0.13, y + 0.25, -long / 2 - 0.05),
          ],
          [r * 0.4, r * 0.72, r * 0.72, r * 0.3],
          8,
        );
      pipe(
        t,
        [
          v(0, y + 0.02, -long / 2 - 0.12),
          v(0, y + 0.02, -long / 2 - 0.18),
          v(0, y - 0.01, -long / 2 - 0.42),
          v(0, y - 0.01, -long / 2 - 0.5),
        ],
        [r * 0.5, r, r, r * 0.5],
        9,
      );
      pipe(
        t,
        [v(0, leg + 0.08, long / 2), v(0, leg + 0.2, long / 2 + 0.06), v(0, leg + 0.4, long / 2 + 0.12)],
        [r * 0.4, r * 0.6, r * 0.5],
        7,
      );
      ball(t, 0, leg + 0.47, long / 2 + 0.14, r * 0.62, 1, 8, 5);
    },
    tight,
  );
  const [y, z] = [leg + 0.1 + neck, -long / 2 - 0.27];
  m.part(
    'ink',
    (t) => {
      for (const s of SIDES) ball(t, s * 0.085, y + 0.07, z, 0.024, 1, 6, 4);
      ball(t, 0, y + 0.02, z - 0.26, 0.035, 0.9, 7, 4);
      // How it feels about it.
      for (const s of SIDES)
        pipe(
          t,
          tall
            ? [v(s * 0.05, y + 0.14, z - 0.02), v(s * 0.1, y + 0.13, z)]
            : [v(s * 0.045, y + 0.15, z - 0.02), v(s * 0.115, y + 0.115, z)],
          0.011,
          4,
        );
    },
    shiny,
  );
}

/** Three nozzles in a row, and what comes out: a giraffe, a giraffe, and a disappointment. */
export const twister = piece({
  id: 'in_i213_twister',
  name: 'The twisting table',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { apart: size('How far apart', 1.45, 1, 2, 0.05), skin: skin('blue') },
  build(o, m) {
    const w = o.apart * 3;
    m.part(o.skin, (t) => soft(t, -w / 2, w / 2, 0, 0.62, -0.5, 0.5, 0.09), satin);
    m.part('sunflower', (t) => soft(t, -w / 2 - 0.05, w / 2 + 0.05, 0.6, 0.7, -0.55, 0.55, 0.04), satin);
    m.part(
      'chrome',
      (t) => {
        for (let i = 0; i < 3; i++) drum(t, (i - 1) * -o.apart, 0, 0.69, 0.76, 0.36, 18, 0.02);
        for (let i = 0; i < 3; i++) plate(t, (i - 1) * -o.apart, 0.34, -0.49, 0.15, 0.04, 16);
      },
      shiny,
    );
    m.solid(-w / 2, w / 2, -0.55, 0.55, 2);
    const made = [
      ['giraffe', 'sunflower', 'A giraffe. Very good.'],
      ['giraffe', 'marigold', 'Another giraffe. You see how it’s done.'],
      ['dog', 'coral', 'He was told giraffe. Nobody has had the heart to explain.'],
    ] as const;
    made.forEach(([kind, c, line], i) => {
      const x = (i - 1) * -o.apart;
      m.part('tomato', (t) => rod(t, v(x, 0.34, -0.53), v(x + 0.07, 0.42, -0.53), 0.014), shiny);
      m.toy(
        {
          name: kind === 'dog' ? 'a sort of giraffe' : 'balloon giraffe',
          kind: 'once',
          secs: 1.8,
          sound: 'squeak',
          note: i * 2,
          says:
            kind === 'dog'
              ? [
                  line,
                  'He can nearly reach the top shelf. Of a low cupboard.',
                  'Woof, he said. In a tall voice.',
                ]
              : [line, 'Squeak, squeak, squeak, neck.'],
        },
        () =>
          m.at({ at: [x, 0.76, 0.02], deg: 22 }, () =>
            m.move(
              kind === 'dog'
                ? { k: 'bob', way: [0, 0.17, 0], every: 0.6 }
                : { k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.13, every: 0.6 },
              () => twisted(m, kind, c),
            ),
          ),
      );
    });
    m.place([o.apart, 0, -1.05], 'work', 'work', 180);
    m.place([-o.apart * 0.45, 0, -1.05], 'work', 'work', 180);
  },
});

/** Accounts. She put one balloon on her desk to cheer it up, and then another. */
export const adrift = piece({
  id: 'in_i213_adrift',
  name: 'A desk that has gone up',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    up: size('How far up', 0.55, 0, 1.5, 0.05),
    more: size('And when tapped', 0.95, 0.2, 2, 0.05),
    n: count('Balloons', 9, 5, 14),
  },
  build(o, m) {
    m.toy(
      {
        name: 'desk, adrift',
        sound: 'whee',
        says: [
          'She hasn’t noticed.',
          'Going up.',
          'She’ll notice at five o’clock.',
          'Somebody has to pass her the post with a rake.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, o.more, 0] }, () =>
          m.move({ k: 'bob', way: [0, 0.12, 0], every: 4.2 }, () =>
            m.at({ at: [0, o.up, 0], tip: -4 }, () => {
              m.part(
                'oak',
                (t) => {
                  soft(t, -0.72, 0.72, 0.62, 0.7, -0.5, 0.1, 0.02);
                  for (const s of SIDES)
                    soft(t, s * 0.52 - 0.17, s * 0.52 + 0.17, 0.04, 0.63, -0.42, 0.06, 0.02);
                },
                satin,
              );
              m.part(
                'walnut',
                (t) => {
                  for (const s of SIDES)
                    for (const y of [0.12, 0.38])
                      soft(t, s * 0.52 - 0.14, s * 0.52 + 0.14, y, y + 0.2, -0.435, -0.4, 0.01);
                },
                satin,
              );
              m.part(
                'brass',
                (t) => {
                  for (const s of SIDES)
                    for (const y of [0.22, 0.48]) ball(t, s * 0.52, y, -0.45, 0.022, 1, 6, 4);
                },
                shiny,
              );
              // Papers; a pencil; a tea, by now at an angle.
              m.part(
                'paper',
                (t) => {
                  for (const [x, z, k] of [
                    [0.4, -0.2, 0],
                    [0.42, -0.21, 1],
                    [-0.12, -0.28, 0],
                  ] as const)
                    mat(t, x - 0.13, x + 0.13, z - 0.17, z + 0.15, 0.706 + k * 0.008);
                },
                flat,
              );
              m.at({ at: [-0.48, 0.7, -0.2], scale: 1.5 }, () => cup(m, 0, 0, 0, 'tomato'));
              m.at({ at: [0, 0, 0.44], deg: 0 }, () => {
                m.part(
                  'teal',
                  (t) => {
                    soft(t, -0.24, 0.24, 0.36, 0.44, -0.2, 0.24, 0.04);
                    soft(t, -0.22, 0.22, 0.5, 0.98, 0.2, 0.28, 0.04);
                  },
                  satin,
                );
                m.part(
                  'chrome',
                  (t) => {
                    rod(t, v(0, 0.06, 0.02), v(0, 0.38, 0.02), 0.035);
                    around(5, (a, b) => rod(t, v(0, 0.08, 0.02), v(a * 0.24, 0.03, 0.02 + b * 0.24), 0.022));
                  },
                  shiny,
                );
                m.at({ at: [0, 0.07, 0] }, () =>
                  someone(
                    m,
                    townie(4, 'none', 45),
                    { armL: [58, 10], armR: [58, -10], legL: [84, 4], legR: [84, -4], head: [12, 0] },
                    true,
                  ),
                );
              });
              const top = 2.45;
              const at: V3[] = [];
              for (let i = 0; i < o.n; i++) {
                const a = i * 2.4 + 0.6;
                const k = Math.sqrt((i + 0.3) / o.n);
                at.push(v(cos(a) * k * 0.82, top - k * 0.36 + (i % 3) * 0.12, 0.35 + sin(a) * k * 0.5));
              }
              m.part(
                'walnut',
                (t) => {
                  at.forEach(([x, y, z], i) =>
                    rod(t, v((i % 2 ? 1 : -1) * 0.66, 0.68, 0.02), v(x, y - 0.4, z), 0.007, 3),
                  );
                },
                { casts: false },
              );
              at.forEach(([x, y, z], i) =>
                balloon(m, PARTY[i % PARTY.length]!, x, y, z, 0.3 + (i % 3) * 0.03),
              );
            }),
          ),
        ),
    );
    // What came off at take-off.
    m.at({ at: [0.55, 0.012, -0.5], deg: 25 }, () =>
      m.part('paper', (t) => mat(t, -0.13, 0.13, -0.17, 0.17, 0), flat),
    );
    m.at({ at: [0.15, 0.016, -0.75], deg: -40 }, () =>
      m.part('paper', (t) => mat(t, -0.13, 0.13, -0.17, 0.17, 0), flat),
    );
    m.solid(-0.75, 0.75, -0.5, 0.75, 1.6);
    m.place([-1.15, 0, -0.75], 'watch', 'stand', 120);
  },
});

/** The hedgehog. He has thought of everything: there is a cork on every one. */
export const hedgehog = piece({
  id: 'in_i213_hedgehog',
  name: 'Hedgehog, being careful',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.15, 0.6, 1.6, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.toy(
        {
          name: 'hedgehog',
          kind: 'once',
          secs: 1.8,
          sound: 'pop',
          says: [
            'Pop! …A cork. Only a cork. Everybody breathe.',
            'Forty-one corks. He counts them on the way in.',
            'Best worker we’ve got. We don’t do hugs.',
          ],
        },
        () => {
          m.part(
            'oat',
            (t) => {
              egg(t, 0, 0.36, -0.03, 0.27, 0.32, 0.25, 12, 8);
              egg(t, 0, 0.8, -0.09, 0.23, 0.22, 0.2, 12, 8);
              pipe(t, [v(0, 0.77, -0.24), v(0, 0.76, -0.4)], [0.12, 0.05], 9);
              for (const s of SIDES) {
                egg(t, s * 0.12, 0.04, -0.12, 0.08, 0.05, 0.13, 8, 4);
                pipe(
                  t,
                  bend([s * 0.22, 0.52, -0.06], [s * 0.4, 0.44, -0.12], [s * 0.34, 0.5, -0.32], 4),
                  [0.065, 0.06, 0.055, 0.06],
                  7,
                );
                ball(t, s * 0.21, 0.93, -0.06, 0.065, 1, 8, 5);
              }
            },
            { gloss: 0.2 },
          );
          m.part('ink', (t) => ball(t, 0, 0.77, -0.42, 0.05, 0.9, 8, 5), shiny);
          eyes(m, 0, 0.86, -0.27, 0.095, 0.05);
          smile(m, 0, 0.695, -0.3, 0.12, 0.011);
          m.part(
            'choc',
            (t) => {
              egg(t, 0, 0.42, 0.1, 0.33, 0.38, 0.26, 12, 7);
              egg(t, 0, 0.87, 0.04, 0.26, 0.24, 0.2, 11, 7);
            },
            matt,
          );
          const tips: [V3, V3][] = [];
          for (let j = 0; j < 5; j++) {
            const y = 0.2 + j * 0.2;
            const n = j === 4 ? 3 : 5;
            for (let i = 0; i < n; i++) {
              const a = 0.1 + ((i + (j % 2) * 0.35) / (n - 0.35)) * 2.95;
              const r = j < 3 ? 0.31 : 0.23;
              const up = j === 4 ? 0.9 : (j - 1) * 0.16;
              const from = v(cos(a) * r, y, 0.08 + sin(a) * r * 0.8);
              tips.push([from, v(cos(a) * (r + 0.2), y + up * 0.22, 0.08 + sin(a) * (r + 0.2) * 0.85)]);
            }
          }
          m.part(
            'cocoa',
            (t) => {
              for (const [a, b] of tips) pipe(t, [a, b], [0.045, 0.012], 5);
            },
            matt,
          );
          const cork = (t: Tris, a: V3, b: V3) => {
            const k = (u: number): V3 =>
              v(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u);
            pipe(t, [k(0.72), k(1.3)], [0.066, 0.09], 8);
          };
          m.part('apricot', (t) => tips.slice(0, -1).forEach(([a, b]) => cork(t, a, b)), { gloss: 0.1 });
          const last = tips[tips.length - 1]!;
          m.move({ k: 'bob', way: [0.2, 0.75, 0.1], every: 1.8 }, () =>
            m.part('apricot', (t) => cork(t, last[0], last[1]), { gloss: 0.1 }),
          );
          // Gloves as well, to be on the safe side.
          m.part(
            'tomato',
            (t) => {
              for (const s of SIDES) {
                ball(t, s * 0.33, 0.51, -0.36, 0.105, 1, 9, 6);
                ball(t, s * 0.25, 0.57, -0.36, 0.045, 1, 7, 4);
              }
            },
            matt,
          );
          // And he holds it by the string.
          m.part(
            'walnut',
            (t) => pipe(t, [v(0.33, 0.51, -0.4), v(0.42, 1.0, -0.42), v(0.4, 1.35, -0.4)], 0.009, 3),
            { casts: false },
          );
          balloon(m, 'pool', 0.4, 1.72, -0.4, 0.29);
        },
      );
    });
  },
});

/** The big one, and the pump. It has had a puncture before, and been very brave about it. */
export const pump = piece({
  id: 'in_i213_pump',
  name: 'The pump and the big one',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.05, 0.5, 1.6, 0.05), skin: skin('sunflower') },
  build(o, m) {
    const r = o.r;
    const y = 0.62 + r * 1.1;
    m.part(
      'steel',
      (t) => {
        drum(t, 0, 0, 0, 0.2, 0.55, 20, 0.05);
        pipe(t, [v(0, 0.15, 0), v(0, 0.55, 0)], [0.16, 0.09], 12);
      },
      shiny,
    );
    m.solidRound(0, 0, r * 0.75, y + r);
    m.part(
      'rubber',
      (t) =>
        pipe(t, [v(0.4, 0.09, -0.2), v(0.9, 0.05, -0.55), v(1.35, 0.05, -0.35), v(1.7, 0.1, -0.5)], 0.05, 7),
      satin,
    );
    m.toy(
      {
        name: 'big balloon',
        sound: 'steam',
        says: [
          'A bit more. A bit more. A bit… no.',
          'It’s only a small hole. It’s had a plaster.',
          'If it goes, we go.',
        ],
      },
      () => {
        m.move(
          { k: 'flicker', at: [0, 0.55, 0], by: 0.045, rate: 0.35 },
          () => {
            m.part(
              o.skin,
              (t) => {
                egg(t, 0, y, 0, r, r * 1.08, r, 22, 14);
                pipe(t, [v(0, 0.42, 0), v(0, 0.62, 0), v(0, y - r * 0.9, 0)], [0.17, 0.1, 0.3], 12);
              },
              tight,
            );
            m.part(
              'paper',
              (t) => {
                egg(t, r * 0.42, y + r * 0.52, -r * 0.72, r * 0.1, r * 0.17, r * 0.05, 8, 5);
                egg(t, r * 0.58, y + r * 0.2, -r * 0.8, r * 0.04, r * 0.07, r * 0.03, 6, 4);
              },
              lit,
            );
            m.at({ at: [-r * 0.46, y - r * 0.02, -r * 0.88], deg: 27, tip: 28 }, () => {
              m.part(
                'shell',
                (t) => {
                  soft(t, -0.26, 0.26, -0.085, 0.085, -0.02, 0.03, 0.02);
                },
                matt,
              );
              m.part('apricot', (t) => soft(t, -0.09, 0.09, -0.07, 0.07, -0.032, 0.0, 0.01), matt);
            });
            appears(m, [0, y, 0], () => {
              // A face like that of anybody who has had a second pudding.
              m.at({ at: [r * 0.05, y + r * 0.3, -r * 0.93] }, () => {
                eyes(m, 0, 0.12, 0, 0.17, 0.095);
                m.part('ink', (t) => loop(t, 0, -0.12, 0.03, 0.06, 0.018, 12, 4), flat);
                m.part(
                  'flamingo',
                  (t) => {
                    for (const s of SIDES) ball(t, s * 0.33, -0.04, 0.09, 0.09, 0.8, 8, 5);
                  },
                  flat,
                );
              });
            });
          },
          false,
        );
      },
    );
    // The pump: up, down, up, down, until told otherwise.
    m.at({ at: [1.75, 0, -0.5] }, () => {
      m.part(
        'tomato',
        (t) => {
          soft(t, -0.3, 0.3, 0, 0.08, -0.2, 0.2, 0.03, true);
          pipe(t, [v(0, 0.06, 0), v(0, 0.72, 0)], 0.14, 14);
        },
        shiny,
      );
      m.part('chrome', (t) => drum(t, 0, 0, 0.71, 0.78, 0.155, 14, 0.02), shiny);
      m.toy(
        {
          name: 'pump',
          on: true,
          sound: 'swish',
          says: ['Up. Down. Up. Down. It’s a living.', 'Left arm on Mondays.'],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.3, 0], every: 1.5 }, () => {
            m.part('chrome', (t) => rod(t, v(0, 0.5, 0), v(0, 0.92, 0), 0.03), shiny);
            m.part('ink', (t) => pipe(t, [v(-0.26, 0.92, 0), v(0.26, 0.92, 0)], 0.04, 8), satin);
          }),
      );
      m.solidRound(0, 0, 0.26, 1.1);
      m.place([0.1, 0, -0.62], 'work', 'work', 180);
    });
  },
});

/** Those that got away. They are all up there, along the ceiling, with their strings just out of reach. */
export const loose = piece({
  id: 'in_i213_loose',
  name: 'Those that got away',
  shelf: 'show',
  zero: 'ceiling',
  solid: 'none',
  params: {
    w: size('Along', 5, 1, 9, 0.1),
    n: count('How many', 10, 3, 18),
    seed: count('Which', 0, 0, 9),
    string: size('String', 1, 0.2, 2, 0.05),
  },
  build(o, m) {
    m.toy(
      {
        name: 'loose balloons',
        kind: 'once',
        secs: 1.6,
        sound: 'boing',
        says: ['Boing, boing, boing.', 'We’ll get them down in autumn, when they’re tired.'],
      },
      () => {
        for (let g = 0; g < 2; g++)
          m.move({ k: 'bob', way: [0, -0.14 - g * 0.06, 0], every: 0.8 }, () => {
            for (let i = g; i < o.n; i += 2) {
              const x = (0.5 - (i + 0.5) / o.n) * o.w + (speck(i, o.seed) - 0.5) * 0.3;
              const z = (speck(i, o.seed + 5) - 0.5) * 0.8;
              const r = 0.27 + speck(i, o.seed + 2) * 0.09;
              const y = -r * 1.16 - speck(i, 7) * 0.12;
              balloon(m, PARTY[(i * 3 + o.seed) % PARTY.length]!, x, y, z, r);
              m.part(
                'walnut',
                (t) =>
                  pipe(
                    t,
                    [
                      v(x, y - r * 1.25, z),
                      v(x + 0.05, y - r - o.string * 0.6, z),
                      v(x - 0.03, y - r - o.string, z),
                    ],
                    0.008,
                    3,
                  ),
                { casts: false },
              );
            }
          });
      },
    );
  },
});

/** Gas, by the bottle; and the voice that goes with it. */
export const bottles = piece({
  id: 'in_i213_bottles',
  name: 'Bottles of up',
  shelf: 'work',
  zero: 'back',
  solid: 'own',
  params: { n: count('How many', 4, 1, 7), note: count('Note', 7, 0, 12) },
  build(o, m) {
    const x = (i: number) => (i - (o.n - 1) / 2) * 0.46;
    for (let i = 0; i < o.n; i++) {
      const c = ['tomato', 'pool', 'leaf', 'sunflower'][i % 4]!;
      m.part(
        c,
        (t) =>
          lathe(
            t,
            [p(0, 0.02), p(0.2, 0.02), p(0.205, 1.15), p(0.15, 1.34), p(0.06, 1.42), p(0, 1.42)],
            14,
            x(i),
            -0.26,
          ),
        shiny,
      );
      m.part('snow', (t) => lathe(t, [p(0.207, 0.86), p(0.209, 0.96)], 14, x(i), -0.26), flat);
    }
    m.part(
      'brass',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          pipe(t, [v(x(i), 1.4, -0.26), v(x(i), 1.56, -0.26)], 0.045, 8);
          pipe(t, [v(x(i) - 0.1, 1.54, -0.26), v(x(i) + 0.1, 1.54, -0.26)], 0.03, 6);
        }
      },
      shiny,
    );
    m.part('iron', (t) => soft(t, x(0) - 0.26, x(o.n - 1) + 0.26, 0.6, 0.66, -0.5, -0.46, 0.01), satin);
    m.solid(x(0) - 0.24, x(o.n - 1) + 0.24, -0.5, 0, 1.5);
    m.toy(
      {
        name: 'squeaky gas',
        kind: 'once',
        secs: 1,
        sound: 'squeak',
        note: o.note,
        says: ['“Good morning,” said the foreman, very, very high.', 'He sings like that all Friday.'],
      },
      () =>
        m.at({ at: [x(0), 1.56, -0.26] }, () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 1 }, () =>
            m.part(
              'tomato',
              (t) => around(4, (a, b) => rod(t, v(0, 0.03, 0), v(a * 0.12, 0.03, b * 0.12), 0.022)),
              shiny,
            ),
          ),
        ),
    );
  },
});

/** Before: a line of balloons with nothing in them, like washing. */
export const washing = piece({
  id: 'in_i213_washing',
  name: 'Balloons with nothing in them',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 3, 1, 6, 0.1) },
  build(o, m) {
    const n = Math.floor(o.w / 0.34);
    m.part('oak', (t) => soft(t, -o.w / 2, o.w / 2, 0.62, 0.74, -0.06, 0, 0.02), satin);
    m.part(
      'brass',
      (t) => {
        for (let i = 0; i < n; i++)
          rod(
            t,
            v((i - (n - 1) / 2) * 0.34, 0.66, -0.05),
            v((i - (n - 1) / 2) * 0.34, 0.69, -0.13),
            0.016,
            5,
          );
      },
      shiny,
    );
    for (let i = 0; i < n; i++)
      m.at({ at: [(i - (n - 1) / 2) * 0.34, 0.62, -0.1], tip: (speck(i, 3) - 0.5) * 16 }, () =>
        m.part(
          PARTY[(i * 5) % PARTY.length]!,
          (t) => {
            board(
              t,
              [
                p(-0.035, 0.03),
                p(0.035, 0.03),
                p(0.03, -0.08),
                p(0.1, -0.24),
                p(0.1, -0.4),
                p(0, -0.5),
                p(-0.1, -0.4),
                p(-0.1, -0.24),
                p(-0.03, -0.08),
              ].reverse(),
              -0.02,
              0.03,
              0.01,
            );
          },
          { gloss: 0.4 },
        ),
      );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I213',
  name: 'Balloon works',
  w: 12.4,
  d: 7.6,
  h: 4,
  floor: 'boards',
  paper: 'stripes',
  paint: { wall: 'shell', wall2: 'cream2', trim: 'snow', floor: 'larch', floor2: 'waffle', two: 'blue' },
  says: [
    'We don’t say “pin” in here.',
    'Has anybody seen accounts?',
    'We tie the building down at night.',
    'My ears went in 1998. What?',
    'It’s mostly air. That’s the secret. Don’t tell the boss.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.6, w: 1.6, h: 2.4, c: 'tomato' },
    { kind: 'window', wall: 'back', along: 0.4, w: 1.4, h: 1.9, up: 1.2, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 'back', along: -4.5, w: 1.4, h: 1.9, up: 1.2, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 'left', along: 1.7, w: 1.4, h: 1.9, up: 1.2, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 'left', along: -1.5, w: 1.4, h: 1.9, up: 1.2, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 'front', along: 3.2, w: 1.9, h: 1.7, up: 1 },
    { kind: 'window', wall: 'front', along: -4.2, w: 1.9, h: 1.7, up: 1 },
  ],
  pieces: [
    { p: 'in_i213_pump', at: [3.0, 0, 1.6], o: { r: 1.05 } },
    { p: 'in_i213_bottles', wall: ['back', 2.6], o: { n: 5 } },
    { p: 'in_i213_washing', wall: ['back', -2.2, 1.75], o: { w: 2.6 } },
    { p: 'in_i213_adrift', at: [-0.9, 0, 1.4], deg: 8, o: { up: 0.5, more: 0.75 } },
    { p: 'in_i213_twister', at: [-4.1, 0, 0.9], deg: -14, o: { apart: 1.25 } },
    { p: 'in_i213_hedgehog', at: [1.6, 0, -1.6], deg: -8, o: { s: 1.15 } },
    { p: 'in_i213_loose', at: [-4.6, 0, 2.9], o: { w: 3, n: 6, string: 0.9 } },
    { p: 'in_i213_loose', at: [5.3, 0, -0.2], deg: 90, o: { w: 4.4, n: 7, seed: 4, string: 1.1 } },
    { p: 'in_pallet', at: [-5.1, 0, -2.4], deg: -8, o: { n: 4, of: 'balloons' } },
    { p: 'in_stool', at: [4.3, 0, -1.9], o: { skin: 'pool' } },
    { p: 'in_stool', at: [3.4, 0, -2.3], o: { skin: 'tomato' } },
    { p: 'in_w3_lamp', at: [1.2, 0, 1.0], o: { drop: 0.35, skin: 'tomato', power: 2, reach: 6 } },
    { p: 'in_w3_lamp', at: [-3.4, 0, 0.6], o: { drop: 0.35, skin: 'tomato', power: 1.9, reach: 5.5 } },
    { p: 'in_w3_lamp', at: [4.2, 0, -0.6], o: { drop: 0.5, skin: 'tomato', power: 1.5, reach: 5 } },
    { p: 'in_doormat', at: [-0.6, 0, -3.45], o: { w: 1.4 } },
  ],
};
export default room;
