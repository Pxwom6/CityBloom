import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
import {
  ball,
  bend,
  board,
  cos,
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
  type V3,
} from '../../../../inside/shapes';
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  TAU,
  SIDES,
  warp,
  egg,
  rod,
  plate,
  mat,
  patch,
  chip,
  smile,
  disc,
  eyes,
  folk,
  facing2,
  mouse,
  glasses,
} from './_works-three';

/** The suitcase works: you are in a suitcase, looking into suitcases, and somebody has packed the seaside. */

const lining = { gloss: 0.15 };

/** The four corners of what we are in: brass, riveted; straps right over the wall; and a pocket at the back. */
export const inner = piece({
  id: 'in_i213_2_inner',
  name: 'Straps of the big case',
  shelf: 'walls',
  zero: 'wall',
  params: {
    h: size('Height', 3.6, 2, 4, 0.1),
    skin: skin('walnut'),
    w: size('How wide', 0.42, 0.2, 0.8, 0.02),
  },
  build(o, m) {
    const w = o.w / 2;
    m.part(o.skin, (t) => soft(t, -w, w, 0, o.h, -0.06, 0, 0.02), satin);
    m.part(
      'oat',
      (t) => {
        for (const s of SIDES)
          for (let i = 0; i < 12; i++)
            chip(t, s * w * 0.78, 0.06 + (i * (o.h - 0.1)) / 12, -0.063, 0.02, 0.17);
      },
      flat,
    );
    m.part(
      'brass',
      (t) => {
        const [y, k] = [o.h * 0.52, w * 1.4];
        soft(t, -k, k, y + 0.3, y + 0.38, -0.13, -0.04, 0.02);
        soft(t, -k, k, y - 0.38, y - 0.3, -0.13, -0.04, 0.02);
        for (const s of SIDES) soft(t, s * k - 0.04, s * k + 0.04, y - 0.36, y + 0.36, -0.13, -0.04, 0.02);
        soft(t, -0.03, 0.03, y - 0.04, y + 0.34, -0.15, -0.09, 0.01);
      },
      shiny,
    );
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 5; i++) plate(t, 0, o.h * 0.14 + i * 0.2, -0.06, 0.03, 0.006, 8);
      },
      flat,
    );
  },
});

/** The pocket in the lining, and what is in every one of those: a sock, a postcard, half a biscuit. */
export const pocket = piece({
  id: 'in_i213_2_pocket',
  name: 'The pocket in the lining',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 3, 1.4, 5, 0.1), h: size('Height', 1.1, 0.6, 2, 0.05), skin: skin('plum') },
  build(o, m) {
    const [w, h] = [o.w / 2, o.h];
    m.part(
      `${o.skin}`,
      (t) => {
        const n = 14;
        for (let i = 0; i < n; i++) {
          const [a, b] = [-w + (i * 2 * w) / n, -w + ((i + 1) * 2 * w) / n];
          const bulge = (x: number) => 0.08 + 0.2 * (1 - (x / w) * (x / w));
          facing(
            t,
            [v(a, 0.03, -0.03), v(b, 0.03, -0.03), v(b, h * 0.45, -bulge(b)), v(a, h * 0.45, -bulge(a))],
            [0, -0.3, -1],
          );
          facing(
            t,
            [
              v(a, h * 0.45, -bulge(a)),
              v(b, h * 0.45, -bulge(b)),
              v(b, h, -bulge(b) * 0.8),
              v(a, h, -bulge(a) * 0.8),
            ],
            [0, 0.1, -1],
          );
          facing(
            t,
            [v(a, h, -bulge(a) * 0.8), v(b, h, -bulge(b) * 0.8), v(b, h - 0.1, 0), v(a, h - 0.1, 0)],
            [0, 1, 0],
          );
        }
      },
      { ...lining, crease: 60 },
    );
    // Gathered along the top, on elastic.
    m.part(
      'flamingo',
      (t) => {
        const way: V3[] = [];
        for (let i = 0; i <= 16; i++) {
          const x = -w + (i * 2 * w) / 16;
          way.push(v(x, h + (i % 2) * 0.025, -(0.08 + 0.2 * (1 - (x / w) * (x / w))) * 0.8 - 0.01));
        }
        pipe(t, way, 0.045, 6);
      },
      matt,
    );
    m.toy(
      {
        name: 'pocket in the lining',
        kind: 'once',
        secs: 2,
        sound: 'swish',
        says: [
          'So that’s where it went.',
          'A sock, a postcard, and half a biscuit from 1987.',
          'It was for emergencies.',
        ],
      },
      () => {
        const up = (x: number, by: number, make: () => void, tip = 0) =>
          m.move({ k: 'bob', way: [0, by, 0], every: 2 }, () =>
            m.at({ at: [x, h - 0.22, -0.12], tip }, make),
          );
        up(
          w * 0.55,
          0.34,
          () => {
            m.part(
              'tomato',
              (t) =>
                pipe(
                  t,
                  [v(0, 0, 0), v(0, 0.34, 0), v(0.03, 0.46, 0), v(0.2, 0.52, 0)],
                  [0.1, 0.1, 0.105, 0.085],
                  9,
                ),
              matt,
            );
            m.part('snow', (t) => pipe(t, [v(0, 0.1, 0), v(0, 0.17, 0)], 0.106, 9), matt);
          },
          8,
        );
        up(
          0,
          0.3,
          () => {
            m.part('paper', (t) => soft(t, -0.34, 0.34, 0, 0.5, -0.012, 0, 0.004), satin);
            m.part('pool', (t) => chip(t, 0, 0.24, -0.014, 0.6, 0.22), flat);
            m.part(
              'honey',
              (t) => {
                chip(t, 0, 0.1, -0.014, 0.6, 0.14);
                plate(t, 0.17, 0.38, -0.012, 0.055, 0.006, 12);
              },
              flat,
            );
            m.part('leaf', (t) => board(t, star(6, 0.13, 0.04, -0.14, 0.34), -0.022, 0.008), flat);
            m.part('walnut', (t) => rod(t, v(-0.14, 0.34, -0.018), v(-0.1, 0.14, -0.018), 0.012, 4), flat);
          },
          -7,
        );
        up(
          -w * 0.55,
          0.36,
          () => {
            m.part(
              'toast',
              (t) => {
                const q: P2[] = [];
                for (let i = 0; i <= 14; i++) {
                  const a = 0.3 + (i / 14) * 3.6;
                  q.push(p(cos(a) * 0.2, 0.2 + sin(a) * 0.2));
                }
                q.push(p(-0.02, 0.17), p(0.05, 0.2), p(0.08, 0.15));
                board(t, q, -0.035, 0.07, 0.012);
              },
              matt,
            );
            m.part(
              'choc',
              (t) => {
                for (const [x, y] of [
                  [-0.08, 0.26],
                  [0.05, 0.3],
                  [-0.02, 0.13],
                ] as const)
                  plate(t, x, y, -0.036, 0.024, 0.01, 7);
              },
              flat,
            );
          },
          5,
        );
      },
    );
  },
});

/** The shell of a case lying on its back, open: `w` across, its lid standing up behind. */
function open(
  m: RoomMaker,
  w: number,
  d: number,
  h: number,
  c: string,
  inside: string,
  lid: () => void,
  lidDeg = 14,
): void {
  const b = 0.045;
  m.part(
    c,
    (t) => {
      soft(t, -w / 2, w / 2, 0, h, -d / 2, -d / 2 + b, 0.015);
      soft(t, -w / 2, w / 2, 0, h, d / 2 - b, d / 2, 0.015);
      for (const s of SIDES)
        soft(t, s * (w / 2 - b / 2) - b / 2, s * (w / 2 - b / 2) + b / 2, 0, h, -d / 2, d / 2, 0.015);
    },
    satin,
  );
  m.part(
    'brass',
    (t) => {
      for (const x of SIDES) for (const z of SIDES) ball(t, (x * w) / 2, 0.06, (z * d) / 2, 0.07, 1, 7, 4);
      for (const x of SIDES)
        soft(t, x * w * 0.3 - 0.06, x * w * 0.3 + 0.06, h * 0.55, h * 0.98, -d / 2 - 0.03, -d / 2, 0.008);
    },
    shiny,
  );
  m.part(
    'walnut',
    (t) =>
      pipe(
        t,
        bend(
          [-0.16, h * 0.55, -d / 2 - 0.01],
          [0, h * 0.3, -d / 2 - 0.16],
          [0.16, h * 0.55, -d / 2 - 0.01],
          5,
        ),
        0.03,
        6,
      ),
    satin,
  );
  m.at({ at: [0, h, d / 2], lean: lidDeg }, () => {
    m.part(
      c,
      (t) => {
        soft(t, -w / 2, w / 2, 0, d, 0, 0.05, 0.02);
        soft(t, -w / 2, w / 2, d - b, d, -0.12, 0.02, 0.015);
        for (const s of SIDES)
          soft(t, s * (w / 2 - b / 2) - b / 2, s * (w / 2 - b / 2) + b / 2, 0, d, -0.12, 0.02, 0.015);
      },
      satin,
    );
    m.part(inside, (t) => chip(t, 0, b, -0.004, w - b * 2, d - b * 2), { ...lining, crease: 0 });
    m.part(
      'brass',
      (t) => {
        for (const x of SIDES) ball(t, (x * w) / 2, d - 0.02, 0, 0.07, 1, 7, 4);
      },
      shiny,
    );
    lid();
  });
}

/** A case with a place in it. */
export const packed = piece({
  id: 'in_i213_2_packed',
  name: 'Case with a place in it',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    of: pick('Packed', ['beach', 'snow', 'smaller', 'lunch'], 'beach'),
    w: size('How wide', 1.9, 1.2, 2.6, 0.05),
    skin: skin('tomato'),
  },
  build(o, m) {
    const w = o.w;
    const [d, h] = [w * 0.68, 0.46];
    m.solid(-w / 2, w / 2, -d / 2, d / 2 + 0.2, 1.4);
    m.place([-w * 0.3, 0, -d / 2 - 0.55], 'work', 'work', 180);
    const [iw, id] = [w / 2 - 0.05, d / 2 - 0.05];
    if (o.of === 'beach') {
      open(m, w, d, h, o.skin, 'sky', () => {
        m.part('sunflower', (t) => plate(t, w * 0.27, d * 0.68, -0.005, w * 0.1, 0.02, 16), lit);
        m.part(
          'paper',
          (t) => {
            for (const [x, y, r] of [
              [-0.28, 0.7, 0.07],
              [-0.21, 0.72, 0.09],
              [-0.13, 0.7, 0.065],
            ] as const)
              plate(t, x * w, y * d, -0.004, r * w * 0.8, 0.015, 12);
          },
          flat,
        );
      });
      m.toy(
        {
          name: 'the seaside',
          on: true,
          sound: 'splash',
          says: [
            'Fold along the tide line.',
            'One week, self-catering. Mind the crab.',
            'It’s always a bit sandy when you unpack.',
          ],
        },
        () => {
          m.part(
            'honey',
            (t) => {
              facing(
                t,
                [
                  v(-iw, h * 0.84, -id * 0.02),
                  v(iw, h * 0.7, -id * 0.02),
                  v(iw, h * 0.78, -id),
                  v(-iw, h * 0.86, -id),
                ],
                [0, 1, 0],
              );
              facing(
                t,
                [
                  v(-iw, h * 0.84, -id * 0.02),
                  v(iw, h * 0.7, -id * 0.02),
                  v(iw, h * 0.4, id * 0.5),
                  v(-iw, h * 0.4, id * 0.5),
                ],
                [0, 1, 0],
              );
            },
            matt,
          );
          m.part(
            'pool',
            (t) =>
              facing(
                t,
                [
                  v(-iw, h * 0.62, -id * 0.05),
                  v(iw, h * 0.62, -id * 0.05),
                  v(iw, h * 0.62, id),
                  v(-iw, h * 0.62, id),
                ],
                [0, 1, 0],
              ),
            { gloss: 1, casts: false },
          );
          for (let i = 0; i < 2; i++)
            m.move({ k: 'bob', way: [0, 0.03, -0.1], every: 2.6, phase: i * 0.5 }, () =>
              m.part(
                'paper',
                (t) => {
                  const way: V3[] = [];
                  for (let k = 0; k <= 12; k++)
                    way.push(v(-iw + (k * 2 * iw) / 12, h * 0.63, id * (0.22 + i * 0.4) + (k % 2) * 0.05));
                  pipe(t, way, 0.026, 5);
                },
                flat,
              ),
            );
          // A parasol, and who is under it.
          m.at({ at: [w * 0.22, h * 0.78, -id * 0.5], tip: -10 }, () => {
            m.part('birch', (t) => rod(t, v(0, 0, 0), v(0, 0.72, 0), 0.02), satin);
            for (const k of [0, 1])
              m.part(
                k ? 'paper' : 'tomato',
                (t) => {
                  for (let i = k; i < 10; i += 2) {
                    const [a, b] = [(i / 10) * TAU, ((i + 1) / 10) * TAU];
                    facing2(t, [
                      v(0, 0.78, 0),
                      v(cos(a) * 0.42, 0.6, sin(a) * 0.42),
                      v(cos(b) * 0.42, 0.6, sin(b) * 0.42),
                    ]);
                    facing2(t, [
                      v(0, 0.76, 0),
                      v(cos(b) * 0.42, 0.58, sin(b) * 0.42),
                      v(cos(a) * 0.42, 0.58, sin(a) * 0.42),
                    ]);
                  }
                },
                { gloss: 0.3, crease: 0 },
              );
          });
          m.at({ at: [w * 0.1, h * 0.8, -id * 0.5], deg: 25, scale: 0.42 }, () =>
            folk(m, {
              c: 'mist',
              belly: 'snow',
              ear: 'small',
              sit: true,
              arms: 'down',
              tail: 'none',
              muzzle: 'snow',
              head: () => glasses(m, 'ink', true),
            }),
          );
          m.at({ at: [-w * 0.27, h * 0.86, -id * 0.55] }, () => {
            m.part(
              'tomato',
              (t) => {
                egg(t, 0, 0.07, 0, 0.13, 0.075, 0.1, 11, 6);
                for (const s of SIDES) {
                  pipe(t, [v(s * 0.1, 0.08, -0.04), v(s * 0.2, 0.14, -0.06)], [0.025, 0.03], 5);
                  ball(t, s * 0.21, 0.19, -0.06, 0.055, 0.9, 8, 5);
                  for (const z of [0, 0.05]) rod(t, v(s * 0.1, 0.06, z), v(s * 0.18, 0, z + 0.02), 0.013, 4);
                }
              },
              shiny,
            );
            eyes(m, 0, 0.16, -0.07, 0.045, 0.03);
          });
        },
      );
    } else if (o.of === 'snow') {
      open(m, w, d, h, o.skin, 'dusk', () => {
        m.part(
          'paper',
          (t) => {
            board(
              t,
              [
                p(-w * 0.44, 0.06),
                p(w * 0.44, 0.06),
                p(w * 0.3, d * 0.44),
                p(w * 0.12, d * 0.26),
                p(-w * 0.12, d * 0.62),
                p(-w * 0.3, d * 0.3),
              ],
              -0.02,
              0.016,
            );
          },
          flat,
        );
        m.part('bulb', (t) => board(t, round(12, 0.08, w * 0.28, d * 0.76), -0.014, 0.01), lit);
      });
      m.part(
        'paper',
        (t) => {
          soft(t, -iw, iw, 0.1, h * 0.8, -id, id, 0.06, true);
          for (const [x, z, r] of [
            [-0.3, 0.2, 0.26],
            [0.28, 0.25, 0.22],
            [0.05, -0.1, 0.18],
          ] as const)
            ball(t, x * w, h * 0.72, z * d, r * w * 0.6, 0.4, 12, 6);
        },
        matt,
      );
      m.part(
        'pine',
        (t) => {
          for (const [x, z, k] of [
            [-0.33, 0.22, 1],
            [-0.17, 0.3, 0.7],
            [0.36, 0.28, 0.85],
          ] as const)
            for (let i = 0; i < 3; i++)
              lathe(
                t,
                [
                  p(0.19 * k * (1 - i * 0.24), h * 0.8 + (0.08 + i * 0.16) * k),
                  p(0, h * 0.8 + (0.4 + i * 0.17) * k),
                ],
                9,
                x * w,
                z * d,
              );
        },
        matt,
      );
      m.toy(
        {
          name: 'winter, packed',
          kind: 'once',
          secs: 3,
          sound: 'bell',
          note: 12,
          says: [
            'It came with its own weather.',
            'Do not store above the beach.',
            'He’s only going for the weekend.',
          ],
        },
        () => {
          m.at({ at: [w * 0.13, h * 0.8, -id * 0.35], deg: -12 }, () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.12, every: 1 }, () => {
              m.part(
                'snow',
                (t) => {
                  ball(t, 0, 0.17, 0, 0.21, 0.95, 13, 8);
                  ball(t, 0, 0.48, 0, 0.155, 0.98, 12, 7);
                },
                { gloss: 0.2 },
              );
              m.part(
                'marigold',
                (t) => pipe(t, [v(0, 0.48, -0.14), v(0.02, 0.47, -0.33)], [0.032, 0.006], 6),
                satin,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of SIDES) ball(t, s * 0.055, 0.53, -0.14, 0.02, 1, 6, 4);
                  for (const y of [0.14, 0.24]) ball(t, 0, y, -0.205, 0.02, 1, 6, 4);
                  lathe(
                    t,
                    [p(0, 0.6), p(0.17, 0.6), p(0.17, 0.62), p(0.11, 0.63), p(0.115, 0.8), p(0, 0.8)],
                    12,
                  );
                },
                satin,
              );
              m.part(
                'tomato',
                (t) => {
                  hoop(t, 0, 0.35, 0, 0.13, 0.04, 12, 5);
                  soft(t, 0.06, 0.13, 0.12, 0.34, -0.19, -0.15, 0.01);
                },
                matt,
              );
            }),
          );
          for (let i = 0; i < 9; i++)
            m.move({ k: 'ride', way: [(speck(i, 2) - 0.5) * 0.2, -1.05, 0], every: 3, phase: i / 9 }, () =>
              m.part(
                'paper',
                (t) =>
                  ball(
                    t,
                    (speck(i, 1) - 0.5) * w * 0.85,
                    h * 0.8 + 1.05,
                    (speck(i, 4) - 0.5) * d * 0.8,
                    0.028,
                    1,
                    6,
                    4,
                  ),
                { ...lit, glow: 0.6 },
              ),
            );
        },
      );
    } else if (o.of === 'smaller') {
      // In it a smaller one; in that a smaller one; and in that somebody who would like the light off.
      open(m, w, d, h, o.skin, 'cream2', () => undefined);
      m.part('cream2', (t) => mat(t, -iw, iw, -id, id, 0.1), lining);
      m.at({ at: [0, 0.12, -0.02], deg: 5 }, () =>
        open(m, w * 0.72, d * 0.68, h * 0.95, 'sunflower', 'blush', () => undefined, 9),
      );
      m.at({ at: [0, 0.24, -0.04], deg: -4 }, () =>
        open(m, w * 0.48, d * 0.42, h * 0.98, 'leaf', 'cream2', () => undefined, 9),
      );
      m.toy(
        {
          name: 'case in a case in a case',
          kind: 'once',
          secs: 1.8,
          sound: 'creak',
          says: [
            'Occupied.',
            '“Do you MIND.”',
            'He only wanted somewhere quiet.',
            'It goes on. We stopped looking.',
          ],
        },
        () =>
          m.at({ at: [0, 0.36, -0.03] }, () =>
            m.move({ k: 'bob', way: [0, 0.3, 0], every: 1.8 }, () =>
              m.at({ scale: 1.55 }, () => {
                mouse(m, 'mist');
                m.at({ at: [0, 0.27, -0.03] }, () =>
                  m.part(
                    'pool',
                    (t) => {
                      lathe(t, [p(0.09, 0), p(0.075, 0.07), p(0.02, 0.17), p(0, 0.2)], 9);
                      ball(t, 0.03, 0.2, 0, 0.025, 1, 6, 4);
                    },
                    matt,
                  ),
                );
              }),
            ),
          ),
      );
    } else {
      // Lunch, in layers, by somebody who takes both things seriously.
      open(m, w, d, h, o.skin, 'mintice', () => undefined);
      const layers: [string, number, number][] = [
        ['bread', 0.17, 0],
        ['lettuce', 0.04, 0.05],
        ['cheese', 0.05, 0.02],
        ['tomato2', 0.06, -0.02],
        ['icing', 0.05, 0.03],
        ['lettuce', 0.04, 0.05],
        ['bread', 0.17, 0],
      ];
      m.toy(
        {
          name: 'packed lunch',
          on: false,
          sound: 'squeak',
          says: [
            'Sit on it. No, harder.',
            'She said pack a lunch.',
            'It’s hand luggage if you eat it in the queue.',
          ],
        },
        () => {
          let y = 0.1;
          layers.forEach(([c, t0, out], i) => {
            const y0 = y;
            y += t0 + 0.012;
            m.move({ k: 'open', way: [0, i * 0.085, 0] }, () => {
              m.part(
                c,
                (t) => {
                  const k = iw - 0.06 + out;
                  const q = id - 0.05 + out;
                  if (c === 'lettuce')
                    warp(
                      t,
                      (r) => soft(r, -k, k, y0, y0 + t0, -q, q, 0.015),
                      (x, yy, z) =>
                        v(x + sin(z * 21) * 0.02, yy + sin(x * 17) * 0.02, z + sin(x * 23) * 0.025),
                    );
                  else soft(t, -k, k, y0, y0 + t0, -q, q, c === 'bread' ? 0.06 : 0.015);
                  if (c === 'bread' && i)
                    for (let n = 0; n < 9; n++)
                      egg(
                        t,
                        (speck(n, 1) - 0.5) * k * 1.6,
                        y0 + t0,
                        (speck(n, 2) - 0.5) * q * 1.6,
                        0.03,
                        0.012,
                        0.018,
                        6,
                        3,
                      );
                },
                c === 'bread' ? matt : satin,
              );
            });
          });
          m.move({ k: 'open', way: [0, layers.length * 0.085, 0] }, () => {
            m.part('birch', (t) => rod(t, v(0, y - 0.05, -0.04), v(0, y + 0.34, -0.04), 0.012, 4), satin);
            m.part('leaf', (t) => ball(t, 0, y + 0.32, -0.04, 0.075, 1, 10, 6), shiny);
            m.part('tomato', (t) => ball(t, 0, y + 0.32, -0.11, 0.024, 1, 6, 4), flat);
          });
        },
      );
    }
  },
});

/** A case that has had enough of standing about: tap it and off it trundles, and it will have to be fetched. */
export const runaway = piece({
  id: 'in_i213_2_runaway',
  name: 'Case that goes by itself',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { l: size('How far', 3.4, 1.5, 6, 0.1), skin: skin('sunflower') },
  build(o, m) {
    m.toy(
      {
        name: 'case with somewhere to be',
        kind: 'once',
        secs: 3.6,
        sound: 'whirr',
        says: [
          'It’s off again.',
          'It heard “airport”.',
          'It always comes back. That’s how you know it’s empty.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [-o.l, 0, 0], every: 3.6 }, () => {
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.1, 0], by: 0.07, every: 0.4 }, () => {
            m.part(o.skin, (t) => soft(t, -0.46, 0.46, 0.14, 1.12, -0.2, 0.2, 0.1), shiny);
            m.part(
              `${o.skin}-`,
              (t) => {
                for (const x of [-0.24, 0, 0.24]) soft(t, x - 0.035, x + 0.035, 0.2, 1.06, -0.22, 0.22, 0.02);
              },
              shiny,
            );
            m.part(
              'chrome',
              (t) => {
                for (const s of SIDES) rod(t, v(s * 0.18, 1.08, 0.12), v(s * 0.18, 1.5, 0.12), 0.02);
                rod(t, v(-0.2, 1.5, 0.12), v(0.2, 1.5, 0.12), 0.035, 7);
              },
              shiny,
            );
            eyes(m, 0, 0.82, -0.24, 0.14, 0.085);
            smile(m, 0, 0.62, -0.235, 0.2, 0.018);
            // Where it has been.
            m.part('tomato', (t) => plate(t, -0.32, 0.36, -0.205, 0.1, 0.012, 14), flat);
            m.part('paper', (t) => board(t, star(5, 0.065, 0.028, -0.32, 0.36), -0.226, 0.008), flat);
            m.part(
              'teal',
              (t) => board(t, [p(0.2, 0.26), p(0.42, 0.3), p(0.38, 0.46), p(0.17, 0.42)], -0.218, 0.012),
              flat,
            );
          });
          m.part(
            'ink',
            (t) => {
              for (const x of SIDES)
                for (const z of SIDES)
                  pipe(
                    t,
                    [v(x * 0.34, 0.075, z * 0.16 - 0.03), v(x * 0.34, 0.075, z * 0.16 + 0.03)],
                    0.075,
                    10,
                  );
            },
            satin,
          );
        }),
    );
  },
});

/** A tower of finished ones, every one a size less than the one it stands on. */
export const tower = piece({
  id: 'in_i213_2_tower',
  name: 'Tower of cases',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    n: count('How many', 6, 2, 9),
    w: size('The bottom one', 1.3, 0.7, 1.8, 0.05),
    seed: count('Which', 0, 0, 9),
  },
  build(o, m) {
    const cs = ['teal', 'tomato', 'sunflower', 'plum', 'pool', 'marigold', 'leaf'];
    const D = 0.6;
    m.toy(
      {
        name: 'tower of cases',
        kind: 'once',
        secs: 2,
        sound: 'creak',
        says: [
          'Whoa. Whoa. …Whew.',
          'Never pull the bottom one. Ask Terry.',
          'They all fit in the bottom one. We’ve got a certificate.',
        ],
      },
      () => {
        let y = 0;
        const stack = (i: number): void => {
          if (i >= o.n) return;
          const w = o.w * (1 - i * 0.095);
          const h = 0.4 - i * 0.02;
          const y0 = y;
          y += h;
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, y0, 0], by: 0.016, every: 1 }, () => {
            m.at(
              { at: [(speck(i, o.seed) - 0.5) * 0.12, y0, 0], deg: (speck(i, o.seed + 1) - 0.5) * 16 },
              () => {
                const c = cs[(i + o.seed) % cs.length]!;
                m.part(c, (t) => soft(t, -w / 2, w / 2, 0.006, h, -D / 2, D / 2, 0.06), satin);
                m.part(
                  'walnut',
                  (t) => {
                    for (const s of SIDES) {
                      soft(
                        t,
                        s * w * 0.29 - 0.035,
                        s * w * 0.29 + 0.035,
                        0.0,
                        h + 0.008,
                        -D / 2 - 0.012,
                        D / 2 + 0.01,
                        0.006,
                      );
                    }
                    pipe(
                      t,
                      bend(
                        [-0.11, h * 0.62, -D / 2 - 0.005],
                        [0, h * 0.3, -D / 2 - 0.13],
                        [0.11, h * 0.62, -D / 2 - 0.005],
                        4,
                      ),
                      0.022,
                      5,
                    );
                  },
                  satin,
                );
                m.part(
                  'brass',
                  (t) => {
                    for (const s of SIDES) {
                      soft(
                        t,
                        s * w * 0.29 - 0.05,
                        s * w * 0.29 + 0.05,
                        h * 0.42,
                        h * 0.68,
                        -D / 2 - 0.025,
                        -D / 2 - 0.005,
                        0.006,
                      );
                      for (const k of [0.03, h - 0.03])
                        ball(t, (s * w) / 2 - s * 0.02, k, -D / 2 + 0.02, 0.05, 1, 6, 4);
                    }
                  },
                  shiny,
                );
              },
            );
            stack(i + 1);
          });
        };
        stack(0);
      },
    );
    m.solid(-o.w / 2, o.w / 2, -D / 2, D / 2, 2);
  },
});

/** A label as big as a door, with a globe on it. It is tied to the ceiling and it turns, slowly, and says where to. */
export const label = piece({
  id: 'in_i213_2_label',
  name: 'Luggage label lamp',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: {
    drop: size('How far down', 0.4, 0.2, 2, 0.05),
    skin: skin('tomato'),
    power: size('How bright', 1.9, 0.3, 3, 0.1),
    reach: size('How far', 5.5, 2, 8, 0.5),
  },
  build(o, m) {
    m.toy({ name: 'case lamp', sound: 'click', dusk: true, says: ['Click.', 'It’s hand luggage.'] }, () => {
      m.part('ink', (t) => rod(t, v(0, 0, 0), v(0, -o.drop, 0), 0.012, 4));
      m.at({ at: [0, -o.drop - 0.3, 0] }, () => {
        // A little case, open side down, with the bulb in it.
        m.part(
          o.skin,
          (t) => {
            soft(t, -0.36, 0.36, 0.08, 0.3, -0.24, 0.24, 0.05);
          },
          satin,
        );
        m.part(
          'walnut',
          (t) => pipe(t, bend([-0.1, 0.29, 0], [0, 0.5, 0], [0.1, 0.29, 0], 5), 0.024, 5),
          satin,
        );
        m.part(
          'brass',
          (t) => {
            for (const x of SIDES) for (const z of SIDES) ball(t, x * 0.34, 0.1, z * 0.22, 0.045, 1, 6, 4);
          },
          shiny,
        );
        m.part('bulb', (t) => soft(t, -0.3, 0.3, 0.04, 0.085, -0.19, 0.19, 0.015), lit);
        m.lamp([0, -0.12, 0], 'bulb', o.power, o.reach);
      });
    });
  },
});

/** Where the big case has been: stickers, as big as rugs, and one that has been half scraped off. */
export const stickers = piece({
  id: 'in_i213_2_stickers',
  name: 'Sticker from somewhere',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    of: pick('Where', ['mountain', 'island', 'duck'], 'mountain'),
    r: size('How big', 0.95, 0.5, 1.6, 0.05),
  },
  build(o, m) {
    const r = o.r;
    // (Flat on the floor, seen from the front: up in the picture is towards the back.)
    const on = (c: string, y: number, q: readonly P2[]) =>
      m.part(
        c,
        (t) =>
          patch(
            t,
            q.map(([a, b]) => p(a * r, b * r)),
            y,
          ),
        { ...flat, gloss: 0.8 },
      );
    const arc = (k: number, from: number, to: number): P2[] =>
      Array.from({ length: 13 }, (_, i) =>
        p(cos(from + ((to - from) * i) / 12) * k, sin(from + ((to - from) * i) / 12) * k),
      );
    const [edge, sky] =
      o.of === 'mountain'
        ? ['sunflower', 'pool']
        : o.of === 'island'
          ? ['tomato', 'honey']
          : ['plum', 'mintice'];
    m.part('snow', (t) => disc(t, 0, 0.012, 0, r * 1.06, 30), flat);
    m.part(edge, (t) => disc(t, 0, 0.026, 0, r, 30), { ...flat, gloss: 0.8 });
    m.part(sky, (t) => disc(t, 0, 0.04, 0, r * 0.82, 30), { ...flat, gloss: 0.8 });
    if (o.of === 'mountain') {
      on('dusk', 0.054, [
        p(-0.66, -0.42),
        p(0.66, -0.42),
        p(0.42, 0.02),
        p(0.26, -0.1),
        p(-0.08, 0.56),
        p(-0.44, 0.04),
      ]);
      on('paper', 0.068, [
        p(-0.08, 0.56),
        p(0.08, 0.24),
        p(-0.02, 0.3),
        p(-0.1, 0.2),
        p(-0.17, 0.3),
        p(-0.26, 0.3),
      ]);
      on('leaf', 0.068, [...arc(0.8, 3.7, 5.72)]);
    } else if (o.of === 'island') {
      on('blue', 0.054, [...arc(0.8, 3.45, 5.97)]);
      on(
        'birch',
        0.068,
        [...arc(0.4, 0, 3.14)].map(([a, b]) => p(a, b * 0.45 - 0.3)),
      );
      on('walnut', 0.082, [p(-0.02, -0.16), p(0.06, -0.16), p(0.14, 0.24), p(0.08, 0.26)]);
      for (const a of [0.2, 1.1, 2.1, 3.0])
        on('leaf', 0.096, [
          p(0.1, 0.26),
          p(0.1 + cos(a) * 0.2 - sin(a) * 0.07, 0.28 + sin(a) * 0.2 + cos(a) * 0.07),
          p(0.1 + cos(a) * 0.42, 0.22 + sin(a) * 0.36),
          p(0.1 + cos(a) * 0.2 + sin(a) * 0.07, 0.24 + sin(a) * 0.2 - cos(a) * 0.05),
        ]);
    } else {
      on('sunflower', 0.054, round(18, 0.36, 0.08, -0.14, 0.7));
      on('sunflower', 0.054, round(16, 0.2, -0.2, 0.2));
      on('marigold', 0.068, [p(-0.36, 0.26), p(-0.58, 0.18), p(-0.36, 0.12)]);
      on('ink', 0.068, round(9, 0.035, -0.24, 0.25));
      on('pool', 0.068, [...arc(0.8, 3.85, 5.57)]);
    }
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I213-2',
  name: 'Suitcase works',
  w: 11.8,
  d: 7.6,
  h: 3.7,
  shape: 'cut',
  floor: 'carpet',
  paper: 'dots',
  paint: {
    wall: 'mintice',
    wall2: 'lagoon',
    trim: 'oak',
    floor: 'teal',
    floor2: 'lagoon',
    wood: 'walnut',
    two: 'tomato',
  },
  says: [
    'You’re in one now. Didn’t you see the handle?',
    'One week by the sea, please. And press the shirts.',
    'I’ve never been anywhere. I’ve been in everything.',
    'If it won’t shut, sit on it. That’s my job, Tuesdays.',
    'Which way up are we today?',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1.6, w: 1.6, h: 2.4, c: 'tomato' },
    {
      kind: 'window',
      wall: 'back',
      along: 3.1,
      w: 1.3,
      h: 1.3,
      up: 1.9,
      top: 'round',
      bars: 'cross',
      c: 'brass',
    },
    {
      kind: 'window',
      wall: 'back',
      along: -3.1,
      w: 1.3,
      h: 1.3,
      up: 1.9,
      top: 'round',
      bars: 'cross',
      c: 'brass',
    },
    {
      kind: 'window',
      wall: 'left',
      along: 0,
      w: 1.3,
      h: 1.3,
      up: 1.9,
      top: 'round',
      bars: 'cross',
      c: 'brass',
    },
    { kind: 'window', wall: 'front', along: -2.4, w: 2, h: 1.4, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i213_2_inner', wall: ['back', 1.75], o: { h: 3.7 } },
    { p: 'in_i213_2_inner', wall: ['back', -1.75], o: { h: 3.7 } },
    { p: 'in_i213_2_pocket', wall: ['back', 0, 1.15], o: { w: 2.6, h: 1.05 } },
    { p: 'in_i213_2_packed', at: [3.7, 0, 1.5], deg: 12, o: { of: 'beach', w: 2.3, skin: 'tomato' } },
    { p: 'in_i213_2_packed', at: [0.9, 0, 2.3], deg: 0, o: { of: 'snow', w: 2.0, skin: 'blue' } },
    { p: 'in_i213_2_packed', at: [-1.7, 0, 2.3], deg: 0, o: { of: 'smaller', w: 2.0, skin: 'plum' } },
    { p: 'in_i213_2_packed', at: [-4.1, 0, 1.2], deg: -14, o: { of: 'lunch', w: 1.9, skin: 'marigold' } },
    { p: 'in_i213_2_runaway', at: [2.9, 0, -1.7], o: { l: 4.4 } },
    { p: 'in_i213_2_tower', at: [-5.0, 0, -1.4], deg: -40, o: { n: 5, w: 1.2 } },
    { p: 'in_i213_2_tower', at: [5.05, 0, -0.9], deg: 60, o: { n: 3, w: 1.2, seed: 3 } },
    { p: 'in_i213_2_label', at: [3.1, 0, 0.5], o: { drop: 0.35, skin: 'sunflower' } },
    { p: 'in_i213_2_label', at: [-0.4, 0, 0.7], o: { drop: 0.35, skin: 'tomato' } },
    { p: 'in_i213_2_label', at: [-3.7, 0, 0.3], o: { drop: 0.45, skin: 'pool' } },
    { p: 'in_i213_2_stickers', at: [0.6, 0, -0.35], deg: -10, o: { of: 'mountain', r: 1.0 } },
    { p: 'in_i213_2_stickers', at: [-2.4, 0, -1.9], deg: 14, o: { of: 'island', r: 0.95 } },
    { p: 'in_i213_2_stickers', at: [3.9, 0, -2.75], deg: 18, o: { of: 'duck', r: 0.7 } },
    { p: 'in_i213_2_label', at: [-0.9, 0, -2.0], o: { drop: 0.3, skin: 'leaf', power: 1.7 } },
    { p: 'in_doormat', at: [1.6, 0, -3.45], o: { w: 1.4 } },
  ],
};
export default room;
