import type { RoomRecipe } from '../../../../inside/recipe';
import { count, piece, size, skin } from '../../../../inside/furniture';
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
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { shiny, satin, matt, flat, lit, TAU, rod, around, mat, lamp, eyes } from './_terraces';

const RISE = 0.3;
/** White steps, which are the sofa, the stairs, the shelves and the garden. Everybody has a favourite one. */
export const steps = piece({
  id: 'in_r121_2_steps',
  name: 'White steps',
  shelf: 'seats',
  zero: 'back',
  solid: 'own',
  params: {
    n: count('Steps', 5, 3, 7),
    run: size('How deep each is', 0.6, 0.4, 1, 0.05),
    d: size('How far out', 1.5, 0.8, 3, 0.05),
    skin: skin('snow'),
  },
  build(o, m) {
    const { n, run, d } = o;
    const w = (n * run) / 2;
    // Up towards −x (the right, as one looks), the lowest first.
    for (let i = 0; i < n; i++) {
      const [x1, y] = [w - i * run, (i + 1) * RISE];
      m.part(o.skin, (t) => soft(t, x1 - run - (i === n - 1 ? 0 : 0.01), x1, 0, y, -d + i * 0.0, 0, 0.05), {
        gloss: 0.15,
      });
      m.step(x1 - run, x1, -d, 0, y);
    }
    m.part(
      'blue',
      (t) => {
        for (let i = 0; i < n; i++) {
          const [x1, y] = [w - i * run, (i + 1) * RISE];
          soft(t, x1 - run + 0.0, x1 + 0.012, y - 0.055, y - 0.02, -d - 0.012, -d + 0.02, 0.008);
        }
      },
      satin,
    );
    for (const [i, c, z] of [
      [0, 'blue', -0.95],
      [1, 'lagoon', -0.5],
      [2, 'blue', -1.05],
      [3, 'sunflower', -0.5],
    ] as const)
      if (i < n - 1) {
        const [x, y] = [w - (i + 0.5) * run, (i + 1) * RISE];
        m.part(
          c,
          (t) => soft(t, x - run / 2 + 0.06, x + run / 2 - 0.05, y, y + 0.1, z - 0.24, z + 0.24, 0.045),
          matt,
        );
        m.place([x + 0.1, y + 0.08, z], 'rest', 'sit', -70);
      }
    for (const [i, z, c] of [
      [0, -0.28, 'flamingo'],
      [2, -0.35, 'tomato'],
      [3, -1.2, 'fuchsia'],
    ] as const)
      if (i < n) {
        const [x, y] = [w - (i + 0.5) * run, (i + 1) * RISE];
        m.part(
          'terracotta',
          (t) =>
            lathe(
              t,
              [p(0, y), p(0.1, y), p(0.14, y + 0.17), p(0.16, y + 0.17), p(0.16, y + 0.22), p(0, y + 0.2)],
              11,
              x,
              z,
            ),
          { gloss: 0.1 },
        );
        m.part(
          'leaf',
          (t) => {
            ball(t, x, y + 0.29, z, 0.15, 0.7, 9, 4);
          },
          matt,
        );
        m.part(
          c,
          (t) =>
            around(7, (_, a, b, k) =>
              ball(
                t,
                x + a * (0.05 + (k % 3) * 0.045),
                y + 0.37 + (k % 2) * 0.04,
                z + b * (0.05 + (k % 3) * 0.045),
                0.05,
                0.8,
                6,
                3,
              ),
            ),
          matt,
        );
      }
  },
});

/** Every house has one, and every cat knows whose. */
export const dome = piece({
  id: 'in_r121_2_dome',
  name: 'Blue dome with a bell',
  shelf: 'show',
  zero: 'wall',
  params: { r: size('How big', 0.95, 0.5, 1.6, 0.05), skin: skin('blue') },
  build(o, m) {
    const r = o.r;
    m.part(
      'snow',
      (t) => {
        const q: Tris = [];
        lathe(
          q,
          [p(r * 1.04, -0.42), p(r * 1.04, -0.02), p(r * 1.1, 0.0), p(r * 1.1, 0.06), p(r * 0.98, 0.07)],
          22,
          0,
          0,
        );
        half(t, q);
      },
      { gloss: 0.15 },
    );
    m.part(
      o.skin,
      (t) => {
        const q: Tris = [];
        lathe(
          q,
          [
            p(r, 0.06),
            p(r * 0.97, r * 0.3),
            p(r * 0.82, r * 0.62),
            p(r * 0.5, r * 0.88),
            p(0.08, r),
            p(0, r),
          ],
          22,
        );
        half(t, q);
      },
      { gloss: 0.8 },
    );
    m.part(
      'ink',
      (t) => {
        for (const x of [-0.5, 0, 0.5]) {
          const a = x * 1.3;
          const [c, s] = [sin(a), -cos(a)];
          m2(t, c * r * 1.045, s * r * 1.045 * 0.55 - 0.012, -0.34, 0.1, 0.24);
        }
      },
      flat,
    );
    m.at({ at: [0, r, -0.12] }, () => {
      m.part(
        'snow',
        (t) => {
          for (const s of [-1, 1]) soft(t, s * 0.13 - 0.035, s * 0.13 + 0.035, -0.02, 0.3, -0.05, 0.05, 0.01);
          pipe(t, bend([-0.13, 0.28, 0], [0, 0.46, 0], [0.13, 0.28, 0], 6), 0.045, 6);
        },
        satin,
      );
      m.toy(
        {
          name: 'bell on the dome',
          kind: 'once',
          secs: 2.6,
          sound: 'bell',
          says: [
            'Ding, ding, ding! That’s lunch, or a wedding.',
            'The cat’s getting married again.',
            'Ding. The donkey thinks it’s for him.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.3, 0], by: 0.5, every: 0.6 }, () =>
            m.part(
              'brass',
              (t) => {
                lathe(t, [p(0.1, 0.05), p(0.07, 0.1), p(0.06, 0.2), p(0.02, 0.25), p(0, 0.25)], 11);
                ball(t, 0, 0.055, 0, 0.03, 1, 6, 4);
              },
              shiny,
            ),
          ),
      );
    });
  },
});
/** The front half of a round thing, a little flattened, so that it lies along a wall. */
const half = (t: Tris, q: Tris): void => {
  for (let i = 0; i < q.length; i += 9)
    if (q[i + 2]! < 0.01 && q[i + 5]! < 0.01 && q[i + 8]! < 0.01)
      for (let k = 0; k < 9; k++) t.push(k % 3 === 2 ? q[i + k]! * 0.55 : q[i + k]!);
};
const m2 = (t: Tris, x: number, z: number, y: number, w: number, h: number): void =>
  board(
    t,
    [p(x - w / 2, y), p(x + w / 2, y), p(x + w / 2, y + h * 0.7), p(x, y + h), p(x - w / 2, y + h * 0.7)],
    z - 0.01,
    0.02,
  );

/** He does the washing-up. He can do eight at once, and he breaks nine. */
export const octopus = piece({
  id: 'in_r121_2_octopus',
  name: 'Octopus in the washing-up',
  shelf: 'kitchen',
  zero: 'back',
  params: { skin: skin('blue'), who: skin('coral', 'Octopus') },
  build(o, m) {
    const w = 0.72;
    m.part(
      'snow',
      (t) => {
        soft(t, -w, w, 0, 0.78, -0.62, 0, 0.04);
      },
      { gloss: 0.2 },
    );
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) soft(t, s * 0.34 - 0.28, s * 0.34 + 0.28, 0.1, 0.64, -0.645, -0.61, 0.015);
      },
      satin,
    );
    m.part(
      'brass',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.12, 0.4, -0.66, 0.026, 1, 6, 4);
        pipe(t, [v(0.0, 0.8, -0.08), v(0.0, 1.24, -0.08), v(0.0, 1.3, -0.16), v(0.0, 1.24, -0.24)], 0.026, 7);
      },
      shiny,
    );
    m.part(
      'mist',
      (t) => {
        soft(t, -w - 0.03, w + 0.03, 0.76, 0.82, -0.66, 0, 0.015);
        soft(t, -0.48, 0.48, 0.8, 0.93, -0.62, -0.1, 0.03);
      },
      satin,
    );
    m.part('pool', (t) => mat(t, -0.42, 0.42, -0.57, -0.15, 0.934), { gloss: 1, crease: 0, casts: false });
    m.part(
      'snow',
      (t) => {
        for (const [x, z, r] of [
          [-0.3, -0.5, 0.08],
          [-0.16, -0.54, 0.06],
          [0.28, -0.5, 0.09],
          [0.37, -0.3, 0.07],
          [-0.36, -0.28, 0.075],
          [0.12, -0.55, 0.055],
        ] as const)
          ball(t, x, 0.95, z, r, 0.75, 7, 4);
      },
      { gloss: 0.8 },
    );
    m.toy(
      {
        name: 'octopus',
        kind: 'once',
        secs: 3.2,
        sound: 'splash',
        says: [
          'Eight at a time! He dries as well.',
          'Crash. “That was cracked before.”',
          'He came with the squid. He said he’d stay and help.',
          'Never let him do the glasses.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.8 }, () =>
          m.at({ at: [0, 0.95, -0.36] }, () => {
            m.part(
              o.who,
              (t) => {
                lathe(
                  t,
                  [p(0.17, -0.02), p(0.15, 0.08), p(0.21, 0.24), p(0.2, 0.38), p(0.1, 0.48), p(0, 0.5)],
                  14,
                );
              },
              { gloss: 0.6 },
            );
            eyes(m, 0, 0.2, -0.17, 0.075, 0.046);
            m.part(
              'ink',
              (t) => pipe(t, bend([-0.05, 0.1, -0.165], [0, 0.07, -0.18], [0.05, 0.1, -0.165], 4), 0.009, 4),
              flat,
            );
            m.part(
              'sunflower',
              (t) => {
                lathe(t, [p(0.13, 0.45), p(0.16, 0.44), p(0.12, 0.5), p(0, 0.53)], 11);
              },
              matt,
            );
          }),
        );
        const arms: readonly (readonly [number, number, number, string])[] = [
          [-0.62, 1.42, -0.5, 'plate'],
          [0.62, 1.46, -0.5, 'cup'],
          [-0.8, 1.05, -0.62, 'brush'],
          [0.82, 1.08, -0.6, 'plate'],
          [-0.36, 1.62, -0.3, 'cup'],
          [0.36, 1.66, -0.3, 'spoon'],
        ];
        arms.forEach(([x, y, z, of], i) =>
          m.move(
            {
              k: 'swing',
              axis: [0, 0, 1],
              at: [x * 0.2, 0.98, -0.36],
              by: 0.16,
              every: 0.55 + i * 0.09,
              phase: i * 0.3,
            },
            () => {
              m.part(
                o.who,
                (t) =>
                  pipe(
                    t,
                    bend([x * 0.2, 0.97, -0.4], [x * 1.15, 0.9 + (i % 3) * 0.05, z - 0.08], [x, y, z], 6),
                    [0.065, 0.058, 0.05, 0.042, 0.034, 0.026, 0.018],
                    6,
                  ),
                { gloss: 0.6 },
              );
              m.at({ at: [x, y, z] }, () => {
                if (of === 'plate') {
                  m.part('snow', (t) => board(t, round(16, 0.15, 0, 0.09), -0.04, 0.025, 0.008), shiny);
                  m.part('blue', (t) => board(t, round(14, 0.09, 0, 0.09), -0.046, 0.008), flat);
                } else if (of === 'cup') {
                  m.part(
                    'lagoon',
                    (t) => lathe(t, [p(0, 0), p(0.045, 0), p(0.065, 0.12), p(0.055, 0.12), p(0, 0.03)], 10),
                    shiny,
                  );
                } else if (of === 'brush') {
                  m.part('larch', (t) => rod(t, v(0, -0.1, 0), v(0, 0.14, 0), 0.016, 5), satin);
                  m.part('cream2', (t) => ball(t, 0, 0.18, 0, 0.055, 1, 7, 4), matt);
                } else
                  m.part(
                    'chrome',
                    (t) => {
                      rod(t, v(0, -0.06, 0), v(0, 0.13, 0), 0.01, 4);
                      ball(t, 0, 0.17, 0, 0.04, 1.3, 7, 4);
                    },
                    shiny,
                  );
              });
            },
          ),
        );
      },
    );
  },
});

/** He only wants to say that it isn't ripe. */
export const donkey = piece({
  id: 'in_r121_2_donkey',
  name: 'Donkey at the window',
  shelf: 'pets',
  zero: 'wall',
  params: { skin: skin('gunmetal') },
  build(o, m) {
    m.toy(
      {
        name: 'donkey',
        kind: 'once',
        secs: 2.8,
        sound: 'honk',
        says: [
          '“Hee. Not ripe. Haw.”',
          '“You want to knock on it. Not like THAT.”',
          '“I’d have gone with the fig, personally.”',
          '“Is anybody eating the rind?”',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.2, 0.05], by: 0.09, every: 1.1 }, () =>
          m.at({ at: [0, 0.16, -0.09] }, () => {
            m.part(
              o.skin,
              (t) => {
                pipe(t, [v(0, -0.24, 0.05), v(0, 0.04, -0.12), v(0, 0.3, -0.24)], [0.21, 0.18, 0.17], 11);
                pipe(t, [v(0, 0.36, -0.2), v(0, 0.28, -0.42), v(0, 0.14, -0.58)], [0.18, 0.16, 0.11], 11);
              },
              matt,
            );
            m.part(
              'snow',
              (t) => {
                ball(t, 0, 0.1, -0.62, 0.135, 0.85, 11, 6);
              },
              matt,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.055, 0.14, -0.735, 0.022, 1, 5, 3);
              },
              flat,
            );
            eyes(m, 0, 0.36, -0.36, 0.13, 0.05);
            m.part(
              'coal',
              (t) => {
                for (let i = 0; i < 5; i++)
                  ball(t, 0, 0.53 - i * 0.03 - i * i * 0.02, -0.26 + i * 0.075, 0.062, 1.2, 6, 4);
              },
              matt,
            );
            for (const s of [-1, 1])
              m.move(
                {
                  k: 'swing',
                  axis: [0, 0, 1],
                  at: [s * 0.08, 0.48, -0.2],
                  by: s * 0.22,
                  every: 0.8,
                  phase: s > 0 ? 0 : 0.3,
                },
                () => {
                  m.part(
                    o.skin,
                    (t) =>
                      pipe(
                        t,
                        [v(s * 0.08, 0.46, -0.2), v(s * 0.17, 0.72, -0.2), v(s * 0.2, 0.92, -0.18)],
                        [0.05, 0.075, 0.012],
                        7,
                      ),
                    matt,
                  );
                  m.part(
                    'blush',
                    (t) =>
                      pipe(
                        t,
                        [v(s * 0.1, 0.5, -0.235), v(s * 0.17, 0.72, -0.255), v(s * 0.195, 0.86, -0.22)],
                        [0.02, 0.042, 0.006],
                        5,
                      ),
                    matt,
                  );
                },
              );
            m.part(
              'straw',
              (t) => {
                lathe(
                  t,
                  [p(0.2, 0.52), p(0.3, 0.5), p(0.3, 0.53), p(0.14, 0.56), p(0.11, 0.68), p(0, 0.7)],
                  13,
                  0,
                  -0.24,
                );
              },
              matt,
            );
            m.part('tomato', (t) => lathe(t, [p(0.145, 0.56), p(0.134, 0.61)], 13, 0, -0.24), matt);
          }),
        );
        // The rind goes round and round.
        m.move({ k: 'bob', way: [0, 0.03, 0], every: 0.4 }, () =>
          m.at({ at: [0.02, 0.16, -0.7], deg: 90 }, () => {
            m.part(
              'leaf',
              (t) => pipe(t, bend([0, 0.05, -0.16], [0, -0.1, 0], [0, 0.05, 0.16], 6), 0.024, 5),
              satin,
            );
            m.part(
              'salmon',
              (t) => pipe(t, bend([0, 0.07, -0.13], [0, -0.05, 0], [0, 0.07, 0.13], 6), 0.026, 5),
              satin,
            );
          }),
        );
      },
    );
  },
});

/** The melon in question. */
export const melon = piece({
  id: 'in_r121_2_melon',
  name: 'Table with a melon on it',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('blue') },
  build(o, m) {
    m.solidRound(0, 0, 0.42, 0.7);
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0.62, 0.67, 0.44, 20, 0.012);
        for (let i = 0; i < 3; i++) {
          const a = i * 2.09 + 0.5;
          pipe(
            t,
            [
              v(cos(a) * 0.1, 0.62, sin(a) * 0.1),
              v(cos(a) * 0.12, 0.3, sin(a) * 0.12),
              v(cos(a) * 0.36, 0, sin(a) * 0.36),
            ],
            0.022,
            5,
          );
        }
      },
      satin,
    );
    m.part('leaf-', (t) => ball(t, -0.1, 0.84, 0.05, 0.19, 0.92, 14, 7), satin);
    m.part(
      'lime',
      (t) => {
        for (let i = 0; i < 7; i++) {
          const a = i * 0.9;
          pipe(
            t,
            [
              v(-0.1 + cos(a) * 0.05, 1.012, 0.05 + sin(a) * 0.05),
              v(-0.1 + cos(a) * 0.193, 0.84, 0.05 + sin(a) * 0.193),
              v(-0.1 + cos(a) * 0.08, 0.68, 0.05 + sin(a) * 0.08),
            ],
            0.012,
            4,
          );
        }
      },
      flat,
    );
    for (const [x, z, deg] of [
      [0.18, -0.16, 20],
      [0.24, 0.1, -40],
    ] as const)
      m.at({ at: [x, 0.67, z], deg }, () => {
        m.part(
          'salmon',
          (t) => {
            const q = [
              p(-0.13, 0.14),
              ...Array.from({ length: 7 }, (_, i) => {
                const a = Math.PI + (i * Math.PI) / 6;
                return p(cos(a) * 0.13, 0.14 + sin(a) * 0.13);
              }),
            ];
            board(t, q, -0.02, 0.04);
          },
          satin,
        );
        m.part(
          'leaf',
          (t) =>
            pipe(
              t,
              Array.from({ length: 7 }, (_, i) => {
                const a = Math.PI + (i * Math.PI) / 6;
                return v(cos(a) * 0.135, 0.14 + sin(a) * 0.135, 0);
              }),
              0.022,
              5,
            ),
          satin,
        );
        m.part(
          'ink',
          (t) => {
            for (const [a, b] of [
              [-0.05, 0.09],
              [0.04, 0.07],
              [0, 0.11],
            ] as const)
              ball(t, a, b, -0.022, 0.009, 1, 4, 3);
          },
          flat,
        );
      });
  },
});

/** Somebody left it open last summer and now there's a bird on it. */
export const parasol = piece({
  id: 'in_r121_2_parasol',
  name: 'Parasol, indoors',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 2.3, 1.6, 3, 0.05), a: skin('blue'), b: skin('snow') },
  build(o, m) {
    m.solidRound(0, 0, 0.22, 0.5);
    m.part(
      'snow',
      (t) => {
        drum(t, 0, 0, 0, 0.12, 0.24, 14, 0.02);
        rod(t, v(0, 0.1, 0), v(0, o.h + 0.08, 0), 0.028, 7);
      },
      satin,
    );
    for (const [c, odd] of [
      [o.a, 0],
      [o.b, 1],
    ] as const)
      m.part(
        c,
        (t) => {
          const n = 10;
          for (let i = odd; i < n; i += 2) {
            const at = (k: number, R: number, y: number): V3 =>
              v(cos((k * TAU) / n) * R, y, sin((k * TAU) / n) * R);
            facing(
              t,
              [at(i, 1.0, o.h - 0.4), at(i + 1, 1.0, o.h - 0.4), at(i + 1, 0, o.h), at(i, 0, o.h)].slice(
                0,
                3,
              ),
              [cos(((i + 0.5) * TAU) / n), 1.5, sin(((i + 0.5) * TAU) / n)],
            );
            facing(
              t,
              [
                at(i, 1.0, o.h - 0.5),
                at(i + 1, 1.0, o.h - 0.5),
                at(i + 1, 1.0, o.h - 0.4),
                at(i, 1.0, o.h - 0.4),
              ],
              [cos(((i + 0.5) * TAU) / n), 0, sin(((i + 0.5) * TAU) / n)],
            );
          }
        },
        { crease: 0, gloss: 0.2 },
      );
    m.part('sunflower', (t) => ball(t, 0, o.h + 0.1, 0, 0.05, 1, 8, 5), satin);
  },
});

/** It started outside. */
export const bougainvillea = piece({
  id: 'in_r121_2_flowers',
  name: 'Pink flowers over the wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 3, 0.8, 9, 0.1),
    drop: size('How far it hangs', 0.6, 0.2, 1.6, 0.05),
    skin: skin('fuchsia'),
  },
  build(o, m) {
    const n = Math.round(o.w / 0.3);
    const at = (i: number): V3 =>
      v(-o.w / 2 + ((i + 0.5) * o.w) / n, -((i * 7) % 5) * 0.05, -0.12 - ((i * 3) % 4) * 0.03);
    m.part(
      'leaf',
      (t) => {
        for (let i = 0; i < n; i++) {
          const [x, y, z] = at(i);
          ball(t, x, y, z + 0.03, 0.19, 0.75, 7, 4);
          if (i % 3 === 0)
            pipe(
              t,
              [v(x, y, z), v(x + 0.05, y - o.drop * 0.6, z), v(x + 0.02, y - o.drop, z + 0.03)],
              [0.09, 0.07, 0.02],
              5,
            );
        }
      },
      matt,
    );
    for (const [c, k] of [
      [o.skin, 0],
      [`${o.skin}+`, 1],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = 0; i < n * 3; i++) {
            if (i % 2 !== k) continue;
            const [x, y, z] = at(Math.floor(i / 3));
            const q = i * 2.4;
            ball(t, x + cos(q) * 0.13, y + sin(q) * 0.09, z - 0.12, 0.062, 0.8, 5, 3);
            if (Math.floor(i / 3) % 3 === 0)
              ball(
                t,
                x + 0.04 + cos(q) * 0.05,
                y - o.drop * (0.25 + (i % 3) * 0.28),
                z - 0.07,
                0.055,
                0.8,
                5,
                3,
              );
          }
        },
        matt,
      );
  },
});

/** Glass, rope, and a candle: it came off a boat. */
export const lantern = piece({
  id: 'in_r121_2_lantern',
  name: 'Boat lantern',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 0.6, 0.3, 1.2, 0.05), skin: skin('snow') },
  build(o, m) {
    const h = o.h;
    m.solidRound(0, 0, 0.2, h);
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.2, 0.2, 0, 0.06, -0.2, 0.2, 0.015);
        soft(t, -0.2, 0.2, h - 0.12, h - 0.06, -0.2, 0.2, 0.015);
        for (const x of [-0.17, 0.17])
          for (const z of [-0.17, 0.17]) rod(t, v(x, 0.05, z), v(x, h - 0.1, z), 0.018, 4);
        lathe(t, [p(0.2, h - 0.07), p(0.06, h + 0.06), p(0, h + 0.06)], 4, 0, 0, 0.785);
      },
      satin,
    );
    lamp(
      m,
      {
        name: 'boat lantern',
        at: [0, h * 0.6, -0.5],
        c: 'flame',
        power: 1.35,
        reach: 4.6,
        says: ['Flick.', 'It’s for the boats. There’s one on the shelf.'],
      },
      () => {
        m.part('cream2', (t) => rod(t, v(0, 0.06, 0), v(0, h * 0.45, 0), 0.07, 9), { glow: 0.4 });
        m.move({ k: 'flicker', at: [0, h * 0.45, 0], by: 0.12, rate: 4 }, () =>
          m.part('flame', (t) => lathe(t, [p(0, h * 0.45), p(0.045, h * 0.52), p(0, h * 0.72)], 8), lit),
        );
      },
    );
    m.part('ice', (t) => box(t, -0.16, 0.16, 0.06, h - 0.12, -0.16, 0.16), {
      clear: true,
      casts: false,
      gloss: 1,
    });
  },
});

/** The sugar-cube terrace: up is that way, and lunch is wherever the cushion is. */
const room: RoomRecipe = {
  v: 1,
  id: 'R121-2',
  name: 'Sugar-cube terrace',
  w: 9,
  d: 6,
  h: 3.5,
  floor: 'stone',
  dim: 0.42,
  paint: { floor: 'powder', floor2: 'snow', wood: 'larch', trim: 'blue', wall: 'snow' },
  openings: [
    { kind: 'door', wall: 'front', along: -1.75, w: 1.3, h: 2.4, top: 'round', c: 'lagoon' },
    { kind: 'window', wall: 'front', along: 1.4, w: 1.4, h: 1.3, up: 0.95, top: 'arch' },
    { kind: 'window', wall: 'back', along: -3.1, w: 1.1, h: 1.5, up: 1.0, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 'back', along: 3.55, w: 0.85, h: 0.95, up: 2.0, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 'left', along: 1.55, w: 1.1, h: 1.25, up: 0.95, bars: 'none' },
  ],
  pieces: [
    { p: 'in_r121_2_steps', wall: ['back', 2.2], o: { n: 5, run: 0.7, d: 1.45 } },
    { p: 'in_r121_2_dome', wall: ['back', 0.35, 1.95], o: { r: 0.95 } },
    { p: 'in_cat', at: [-3.6, 1.5, 2.2], deg: 30, o: { pose: 'sitting', skin: 'ginger' } },
    { p: 'in_r121_2_flowers', wall: ['back', -2.6, 3.2], o: { w: 3.4, drop: 0.7 } },
    { p: 'in_r121_2_flowers', wall: ['left', 1.6, 3.2], o: { w: 2.6, drop: 0.6 } },
    { p: 'in_r121_2_donkey', wall: ['left', 1.55, 1.15] },
    { p: 'in_r121_2_melon', at: [3.05, 0, 1.55] },
    { p: 'in_r121_2_parasol', at: [1.55, 0, 2.15], o: { h: 2.35 } },
    { p: 'in_beanbag', at: [1.75, 0, 1.25], deg: 20, o: {} },
    { p: 'in_r121_2_octopus', wall: ['left', -0.4], o: { skin: 'blue' } },
    { p: 'in_counter', wall: ['left', -2.1], o: { w: 1.4, skin: 'blue', has: 'hob', top: 'snow' } },
    { p: 'in_r121_2_lantern', at: [0.35, 0, 2.6], o: { h: 0.75, skin: 'blue' } },
    { p: 'in_r121_2_lantern', at: [-4.2, 0, 1.0], o: { h: 0.6 } },
    { p: 'in_rug', at: [0.1, 0, 0.4], o: { w: 2.6, d: 1.5, kind: 'stripes', a: 'blue', b: 'snow' } },
    { p: 'in_terrace_sconce', wall: ['left', 0.55, 1.95], o: { kind: 'globe', skin: 'butter', arm: 'snow' } },
    { nook: 'fond', at: [-1.95, 0, -2.0], deg: -75 },
    { nook: 'table', at: [1.8, 0, -1.4] },
    {
      p: 'in_bed',
      wall: ['right', 0.0],
      o: { w: 1.5, l: 1.9, quilt: 'blue', pattern: 'stripes', head: 'round', skin: 'snow' },
    },
    { nook: 'bed', wall: ['right', 1.8] },
    { nook: 'pet', at: [-1.0, 0, -0.9], deg: 10 },
    { p: 'in_doormat', at: [-1.75, 0, -2.6], o: { skin: 'lagoon' } },
  ],
};
export default room;
