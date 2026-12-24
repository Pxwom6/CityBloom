import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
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
import { bird, bow, during, flat, glasses, hat, matt, satin, shiny } from './_towers';

/** The office with the ribbon of windows: six hens at six typewriters, and one very long letter. */

/** A typewriter, its keys towards +z (whoever types sits behind it), its paper going up at the back. */
function typewriter(m: RoomMaker, c: string): void {
  m.part(
    c,
    (t) => {
      soft(t, -0.23, 0.23, 0, 0.09, -0.17, 0.22, 0.03);
      soft(t, -0.21, 0.21, 0.05, 0.2, -0.17, 0.05, 0.04);
    },
    shiny,
  );
  m.part(
    'ink',
    (t) => {
      pipe(t, [v(-0.27, 0.215, -0.07), v(0.27, 0.215, -0.07)], 0.042, 9);
      for (let i = 0; i < 12; i++)
        drum(t, -0.15 + (i % 4) * 0.1, 0.09 + Math.floor(i / 4) * 0.045, 0.085, 0.112, 0.018, 6, 0.004);
    },
    satin,
  );
  m.part(
    'chrome',
    (t) => {
      pipe(t, [v(-0.27, 0.215, -0.07), v(-0.33, 0.25, -0.05)], 0.012, 5);
      ball(t, 0.29, 0.215, -0.07, 0.03, 1, 6, 4);
    },
    shiny,
  );
}

/**
 * The row: a long curved desk, six typewriters on it, a hen at each, and one sheet of paper that goes into the first
 * and comes out of the last. Tapped, they all go at once: hunt, and peck.
 */
export const row = piece({
  id: 'in_c211_row',
  name: 'Six hens, one letter',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 6.6, 4, 9, 0.1), n: count('Typists', 6, 3, 8), skin: skin('teal') },
  build(o, m) {
    const x = o.w / 2;
    const bow1 = (a: number) => 0.55 * (a / x) * (a / x);
    const N = 18;
    // The desk bends round, as the windows do.
    m.part(
      o.skin,
      (t) => {
        const at = (i: number, z: number, y: number): V3 => {
          const a = -x + (o.w * i) / N;
          return v(a, y, bow1(a) * -1 + z);
        };
        for (let i = 0; i < N; i++) {
          facing(
            t,
            [at(i, -0.36, 0.74), at(i + 1, -0.36, 0.74), at(i + 1, 0.36, 0.74), at(i, 0.36, 0.74)],
            [0, 1, 0],
          );
          for (const [z, d] of [
            [-0.36, -1],
            [0.36, 1],
          ] as const)
            facing(t, [at(i, z, 0.62), at(i + 1, z, 0.62), at(i + 1, z, 0.74), at(i, z, 0.74)], [0, 0, d]);
          facing(
            t,
            [at(i, -0.3, 0), at(i + 1, -0.3, 0), at(i + 1, -0.3, 0.62), at(i, -0.3, 0.62)],
            [0, 0, -1],
          );
          facing(
            t,
            [at(i, -0.26, 0), at(i + 1, -0.26, 0), at(i + 1, -0.26, 0.62), at(i, -0.26, 0.62)],
            [0, 0, 1],
          );
        }
        for (const [i, d] of [
          [0, -1],
          [N, 1],
        ] as const)
          facing(
            t,
            [at(i, -0.36, 0.62), at(i, 0.36, 0.62), at(i, 0.36, 0.74), at(i, -0.36, 0.74)],
            [d, 0, 0],
          );
      },
      { gloss: 0.7, crease: 30 },
    );
    m.part(
      'coral',
      (t) => {
        for (let i = 0; i < N; i++) {
          const [a, b] = [-x + (o.w * i) / N, -x + (o.w * (i + 1)) / N];
          facing(
            t,
            [
              v(a, 0.24, -bow1(a) - 0.305),
              v(b, 0.24, -bow1(b) - 0.305),
              v(b, 0.42, -bow1(b) - 0.305),
              v(a, 0.42, -bow1(a) - 0.305),
            ],
            [0, 0, -1],
          );
        }
      },
      { ...flat, crease: 40 },
    );
    const each = o.w / o.n;
    const seat = (i: number) => -x + (i + 0.5) * each;
    // The letter: up out of one machine, over, and down into the next, all the way along, and off the end to the floor.
    const line: P2[] = [
      p(-x - 0.62, 0.02),
      p(-x - 0.42, 0.02),
      p(-x - 0.2, 0.3),
      p(-x - 0.12, 0.8),
      p(-x + 0.02, 1.05),
    ];
    for (let i = 0; i < o.n; i++) {
      const a = seat(i);
      line.push(p(a - 0.16, 1.02), p(a - 0.05, 0.965), p(a + 0.05, 0.965), p(a + 0.16, 1.02));
      if (i + 1 < o.n) line.push(p(a + each * 0.35, 1.3), p(a + each * 0.5, 1.36), p(a + each * 0.65, 1.3));
    }
    line.push(p(x - 0.02, 1.05), p(x + 0.12, 0.8), p(x + 0.2, 0.3), p(x + 0.42, 0.02), p(x + 0.95, 0.02));
    m.toy(
      {
        name: 'the typing pool',
        kind: 'once',
        secs: 3.6,
        sound: 'type',
        says: [
          'Hunt and peck. Mostly peck.',
          'Dear Sir, or Madam, or Buck, buck, buck.',
          'It’s one letter. It’s been one letter since March.',
          'Who’s got page one? Who’s sitting on page one?',
          'Ninety words a minute. All of them “cluck”.',
        ],
      },
      () => {
        m.part(
          'snow',
          (t) => {
            for (let i = 0; i + 1 < line.length; i++) {
              const [a, b] = [line[i]!, line[i + 1]!];
              const z = (q: number) => -bow1(Math.max(-x, Math.min(x, q))) - 0.07;
              const quad = [
                v(a[0], a[1], z(a[0]) - 0.16),
                v(b[0], b[1], z(b[0]) - 0.16),
                v(b[0], b[1], z(b[0]) + 0.16),
                v(a[0], a[1], z(a[0]) + 0.16),
              ];
              facing(t, quad, [-(b[1] - a[1]), b[0] - a[0], 0]);
              facing(t, quad, [b[1] - a[1], -(b[0] - a[0]), 0]);
            }
          },
          { gloss: 0, crease: 40 },
        );
        for (let i = 0; i < o.n; i++) {
          const a = seat(i);
          m.at({ at: [a, 0.74, -bow1(a)], deg: (a / x) * 12 }, () => {
            typewriter(m, ['tomato', 'sunflower', 'snow', 'lagoon', 'plum', 'coral'][i % 6]!);
            // The hen, on her stool, and her beak, on the keys.
            m.at({ at: [0, -0.22, 0.62] }, () => {
              m.part(
                'coral',
                (t) => {
                  drum(t, 0, 0, -0.06, 0.04, 0.24, 14, 0.03);
                },
                satin,
              );
              m.part(
                'chrome',
                (t) => {
                  pipe(t, [v(0, -0.5, 0), v(0, -0.05, 0)], 0.035, 6);
                  drum(t, 0, 0, -0.52, -0.48, 0.2, 12, 0.01);
                },
                shiny,
              );
              m.move(
                {
                  k: 'swing',
                  axis: [1, 0, 0],
                  at: [0, 0.15, 0],
                  by: -0.36,
                  every: 0.36 + (i % 3) * 0.05,
                  phase: i * 0.29,
                },
                () =>
                  m.at({ scale: 1.55, at: [0, -0.1, 0.02] }, () =>
                    bird(m, {
                      c: ['snow', 'ginger', 'choc', 'snow', 'black', 'ginger'][i % 6]!,
                      beak: 'marigold',
                      crest: 'tomato',
                      tail: 0.18,
                      head: () => {
                        m.part(
                          'tomato',
                          (t) => {
                            for (const s of [-1, 1]) ball(t, s * 0.02, -0.075, -0.075, 0.022, 1.5, 6, 3);
                          },
                          satin,
                        );
                        if (i % 3 === 0)
                          m.at({ at: [0, -0.005, 0.02], scale: 0.42 }, () => glasses(m, 'ink'));
                        if (i % 3 === 1)
                          m.at({ at: [0.07, 0.06, 0], deg: 0 }, () => bow(m, 'flamingo', 0.13, 0));
                        if (i % 3 === 2)
                          m.part(
                            'sunflower',
                            (t) => {
                              pipe(t, [v(-0.09, 0.05, 0.05), v(-0.09, 0.05, -0.12)], 0.011, 5);
                            },
                            shiny,
                          );
                      },
                    }),
                  ),
              );
            });
          });
        }
      },
    );
    for (let i = 0; i < 5; i++) {
      const a = -x + (i + 0.5) * (o.w / 5);
      m.solid(a - o.w / 10, a + o.w / 10, -bow1(a) - 0.42, -bow1(a) + 0.9, 1.2);
    }
    m.place([0.4, 0, -1.15], 'watch', 'stand', 180);
  },
});

/** The boss's door goes round. So, just now, does the boss. */
export const revolving = piece({
  id: 'in_c211_door',
  name: 'The boss’s door',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('How big', 1.05, 0.8, 1.4, 0.05),
    h: size('Height', 2.3, 2, 3, 0.05),
    skin: skin('coral'),
  },
  build(o, m) {
    const { r, h } = o;
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, h, h + 0.26, r + 0.1, 28, 0.04);
        drum(t, 0, 0, 0, 0.05, r + 0.1, 28, 0.02);
      },
      satin,
    );
    m.part(
      'snow',
      (t) => {
        hoop(t, 0, h + 0.13, 0, r + 0.1, 0.03, 28, 5);
      },
      satin,
    );
    m.part(
      'ice',
      (t) => {
        for (const s of [0, 1])
          for (let i = 0; i < 5; i++) {
            const at = (k: number) => {
              const a = (s ? 3.1416 : 0) + 0.75 - 1.5 * (k / 5) + 0;
              return [cos(a) * (r + 0.04), sin(a) * (r + 0.04)] as const;
            };
            const [a, b] = [at(i), at(i + 1)];
            const q = [v(a[0], 0.05, a[1]), v(b[0], 0.05, b[1]), v(b[0], h, b[1]), v(a[0], h, a[1])];
            facing(t, q, [a[0], 0, a[1]]);
            facing(t, q, [-a[0], 0, -a[1]]);
          }
      },
      { clear: true, gloss: 1 },
    );
    m.toy(
      {
        name: 'the boss’s door',
        kind: 'once',
        secs: 6,
        sound: 'whirr',
        says: [
          'He’s been in a meeting since nine. With the door.',
          'Round again, sir? Round again, sir.',
          'He’ll be out at— no. He’ll be out at— no.',
          'My door is always open! And shut. And open.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.33 }, () => {
          for (let i = 0; i < 4; i++)
            m.at({ deg: i * 90 }, () => {
              m.part(
                'gold',
                (t) => {
                  for (const [a, b] of [
                    [0.05, 0.13],
                    [h - 0.1, h - 0.02],
                    [1.0, 1.05],
                  ] as const)
                    box(t, 0.02, r - 0.02, a, b, -0.02, 0.02);
                  box(t, r - 0.08, r - 0.02, 0.05, h - 0.02, -0.02, 0.02);
                },
                shiny,
              );
              m.part(
                'ice',
                (t) => {
                  const q = [
                    v(0.03, 0.12, 0),
                    v(r - 0.06, 0.12, 0),
                    v(r - 0.06, h - 0.1, 0),
                    v(0.03, h - 0.1, 0),
                  ];
                  facing(t, q, [0, 0, 1]);
                  facing(t, q, [0, 0, -1]);
                },
                { clear: true, gloss: 1 },
              );
            });
          m.part('gold', (t) => pipe(t, [v(0, 0.05, 0), v(0, h, 0)], 0.045, 8), shiny);
          // The boss: a walrus, his hat, and most of his briefcase.
          m.at({ at: [r * 0.36, 0.05, -r * 0.4], deg: 30, scale: 1.12 }, () => {
            m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.35 }, () => {
              m.part(
                'navy',
                (t) => {
                  lathe(
                    t,
                    [p(0, 0.08), p(0.2, 0.08), p(0.27, 0.35), p(0.25, 0.68), p(0.16, 0.95), p(0, 0.98)],
                    14,
                  );
                  for (const s of [-1, 1])
                    pipe(
                      t,
                      bend([s * 0.2, 0.82, 0], [s * 0.36, 0.6, -0.04], [s * 0.28, 0.45, -0.16], 4),
                      0.062,
                      7,
                    );
                },
                { gloss: 0.1 },
              );
              m.part(
                'slate',
                (t) => {
                  for (const s of [-1, 1]) soft(t, s * 0.1 - 0.07, s * 0.1 + 0.07, 0, 0.1, -0.2, 0.08, 0.03);
                },
                shiny,
              );
              m.part(
                'snow',
                (t) => board(t, [p(-0.09, 0.9), p(0.09, 0.9), p(0, 0.6)], -0.275, 0.05, 0.01),
                matt,
              );
              m.part(
                'tomato',
                (t) =>
                  board(
                    t,
                    [p(-0.03, 0.86), p(0.03, 0.86), p(0.045, 0.64), p(0, 0.57), p(-0.045, 0.64)],
                    -0.29,
                    0.03,
                    0.008,
                  ),
                satin,
              );
              m.at({ at: [0, 1.12, -0.02] }, () => {
                m.part(
                  'sienna',
                  (t) => {
                    ball(t, 0, 0, 0, 0.23, 0.94, 14, 8);
                    for (const s of [-1, 1]) ball(t, s * 0.08, -0.07, -0.18, 0.1, 0.85, 9, 5);
                  },
                  { gloss: 0.4 },
                );
                m.part(
                  'ink',
                  (t) => {
                    ball(t, 0, 0.0, -0.245, 0.034, 0.8, 7, 4);
                    for (const s of [-1, 1]) {
                      ball(t, s * 0.09, 0.085, -0.195, 0.026, 1.2, 7, 4);
                      for (const k of [0, 1, 2])
                        pipe(
                          t,
                          [v(s * 0.13, -0.05 - k * 0.025, -0.23), v(s * 0.25, -0.05 - k * 0.055, -0.22)],
                          0.005,
                          3,
                        );
                    }
                  },
                  shiny,
                );
                m.part(
                  'cream2',
                  (t) => {
                    for (const s of [-1, 1])
                      pipe(
                        t,
                        [v(s * 0.065, -0.12, -0.22), v(s * 0.075, -0.24, -0.25), v(s * 0.065, -0.33, -0.23)],
                        [0.026, 0.02, 0.005],
                        6,
                      );
                  },
                  shiny,
                );
                hat(m, 'ink', 'tomato', 0.17, 0.22, 0.2, 0.15);
              });
              m.part(
                'choc',
                (t) => {
                  soft(t, 0.16, 0.42, 0.12, 0.4, -0.3, -0.2, 0.03);
                  pipe(
                    t,
                    [v(0.23, 0.4, -0.25), v(0.23, 0.46, -0.25), v(0.35, 0.46, -0.25), v(0.35, 0.4, -0.25)],
                    0.012,
                    5,
                  );
                },
                satin,
              );
              m.part('snow', (t) => box(t, 0.4, 0.5, 0.2, 0.36, -0.26, -0.25), matt);
            });
          });
        });
        // Papers get out. He doesn't.
        for (let i = 0; i < 4; i++)
          during(m, 0.8 + i * 1.2, 2.4 + i * 1.2, () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 3.4, 0], by: 0.5, every: 1.5 }, () =>
              m.at(
                {
                  at: [cos(i * 1.7) * 0.5, 1.7 - i * 0.12, -r - 0.35 - (i % 2) * 0.25],
                  tip: i * 30,
                  lean: 30,
                },
                () => m.part('snow', (t) => box(t, -0.11, 0.11, -0.15, 0.15, -0.004, 0.004), matt),
              ),
            ),
          );
      },
    );
    m.solidRound(0, 0, r + 0.1, h);
    m.place([-0.55, 0, -r - 0.8], 'work', 'stand', 160);
  },
});

/** The ribbon itself, all round the room, and a bow where it meets. */
export const ribbonWall = piece({
  id: 'in_c211_ribbon',
  name: 'Ribbon round the wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 9, 1, 14, 0.1),
    h: size('How wide', 0.24, 0.1, 0.6, 0.02),
    skin: skin('coral'),
    bow: count('Bow', 0, 0, 1),
  },
  build(o, m) {
    m.part(o.skin, (t) => soft(t, -o.w / 2, o.w / 2, -o.h / 2, o.h / 2, -0.05, 0, 0.012), { gloss: 0.8 });
    m.part(
      `${o.skin}+`,
      (t) => {
        for (const s of [-1, 1])
          box(t, -o.w / 2, o.w / 2, s * o.h * 0.36 - 0.012, s * o.h * 0.36 + 0.012, -0.053, -0.05, ['z+']);
      },
      flat,
    );
    if (o.bow) m.at({ at: [0, 0, -0.05] }, () => bow(m, o.skin, 1.5, 0.75));
  },
});

/** Carbon paper: the copy of the hen. */
export const post = piece({
  id: 'in_c211_eggs',
  name: 'Out-tray',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('oak') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.72, 0.72, 0.64, 0.74, -0.34, 0.34, 0.04);
        for (const s of [-1, 1]) soft(t, s * 0.5 - 0.17, s * 0.5 + 0.17, 0, 0.66, -0.28, 0.28, 0.03);
      },
      satin,
    );
    m.toy(
      {
        name: 'the out-tray',
        kind: 'once',
        secs: 2.2,
        sound: 'cluck',
        says: [
          'Out-tray: six this morning. Two were brown.',
          'They’ve all been signed for.',
          'Careful, that one’s due back Thursday. Hatching.',
        ],
      },
      () => {
        m.part(
          'lagoon',
          (t) => {
            box(t, -0.55, 0.15, 0.74, 0.76, -0.26, 0.26, ['y-']);
            for (const s of [-1, 1]) {
              box(t, -0.55, 0.15, 0.74, 0.86, s * 0.26 - 0.012, s * 0.26 + 0.012, ['y-']);
              box(t, -0.2 + s * 0.35 - 0.012, -0.2 + s * 0.35 + 0.012, 0.74, 0.86, -0.26, 0.26, ['y-']);
            }
          },
          satin,
        );
        m.part(
          'sunflower',
          (t) => {
            for (let i = 0; i < 26; i++) {
              const a = (i * 0.37) % 1;
              const b = (i * 0.61) % 1;
              pipe(
                t,
                [v(-0.5 + a * 0.55, 0.775, -0.22 + b * 0.4), v(-0.4 + a * 0.5, 0.8, -0.18 + b * 0.34)],
                0.012,
                3,
              );
            }
          },
          matt,
        );
        for (let i = 0; i < 7; i++)
          m.move(
            {
              k: 'swing',
              axis: [0, 0, 1],
              at: [-0.42 + (i % 4) * 0.15, 0.78, 0],
              by: 0.22,
              every: 0.3,
              phase: i * 0.2,
            },
            () =>
              m.part(
                i % 3 === 1 ? 'biscuit' : 'milk',
                (t) =>
                  lathe(
                    t,
                    [p(0, 0.765), p(0.05, 0.79), p(0.07, 0.84), p(0.055, 0.9), p(0.025, 0.935), p(0, 0.94)],
                    10,
                    -0.42 + (i % 4) * 0.15,
                    i < 4 ? 0.1 : -0.1,
                  ),
                { gloss: 0.5 },
              ),
          );
        m.part(
          'tomato',
          (t) => {
            drum(t, 0.45, 0, 0.74, 0.78, 0.1, 12, 0.01);
            pipe(t, [v(0.45, 0.78, 0), v(0.45, 0.88, 0)], 0.03, 7);
            ball(t, 0.45, 0.92, 0, 0.05, 1, 8, 5);
          },
          shiny,
        );
      },
    );
    m.solid(-0.72, 0.72, -0.34, 0.34, 0.75);
    m.place([0, 0, 0.75], 'serve', 'serve', 0);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C211',
  name: 'Ribbon-windowed office',
  w: 11.6,
  d: 8.4,
  h: 3.6,
  shape: 'cut',
  dim: 0.25,
  floor: 'parquet',
  paper: 'plain',
  paint: {
    wall: 'vanilla',
    wall2: 'peach',
    floor: 'larch',
    floor2: 'birch',
    trim: 'snow',
    wood: 'oak',
    one: 'coral',
    two: 'teal',
    three: 'sunflower',
  },
  says: [
    'Take a letter. That one. The long one.',
    'The boss will see you now. And now. And now.',
    'We’re paid in corn. It’s not peanuts. It’s corn.',
    'Tea break’s at dawn.',
    'Full stop, new nest.',
    'Lovely view. It goes all the way round.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.5, glass: true, c: 'teal' },
    { kind: 'window', wall: 'front', along: 3.2, w: 3.2, h: 1.4, up: 1.1, bars: 'middle' },
    { kind: 'window', wall: 'front', along: -3.2, w: 3.2, h: 1.4, up: 1.1, bars: 'middle' },
    { kind: 'window', wall: 1, along: 0, w: 5.6, h: 1.35, up: 1.45, bars: 'middle' },
    { kind: 'window', wall: 2, along: 0, w: 2.2, h: 1.35, up: 1.45, bars: 'none' },
    { kind: 'window', wall: 3, along: 0, w: 7.0, h: 1.35, up: 1.45, bars: 'middle' },
    { kind: 'window', wall: 4, along: 0, w: 2.2, h: 1.35, up: 1.45, bars: 'none' },
    { kind: 'window', wall: 5, along: 0, w: 5.6, h: 1.35, up: 1.45, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_c211_ribbon', wall: [2, 0, 3.12], o: { w: 2.75 } },
    { p: 'in_c211_ribbon', wall: [3, 0, 3.12], o: { w: 7.5, bow: 1 } },
    { p: 'in_c211_ribbon', wall: [4, 0, 3.12], o: { w: 2.75 } },
    { p: 'in_c211_ribbon', wall: [5, 0, 3.12], o: { w: 6.3 } },
    { p: 'in_rug', at: [0.1, 0, 0.8], o: { w: 8.0, d: 3.1, kind: 'border', a: 'teal', b: 'snow' } },
    { p: 'in_c211_row', at: [0.2, 0, 1.35], o: { w: 7.2, n: 6, skin: 'teal' } },
    { p: 'in_c211_door', at: [3.8, 0, -2.0], o: { r: 1.05, h: 2.25 } },
    { p: 'in_c211_eggs', at: [-3.7, 0, -1.7], deg: -30, o: { skin: 'oak' } },
    { p: 'in_plant', at: [-4.9, 0, 1.2], o: { h: 1.2, kind: 4 } },
    { p: 'in_tower_lamp', at: [2.0, 0, 0.0], o: { drop: 0.9, skin: 'coral', power: 2.4 } },
    { p: 'in_tower_lamp', at: [-2.2, 0, 0.0], o: { drop: 0.9, skin: 'coral', power: 2.4 } },
    { p: 'in_doormat', at: [0, 0, -3.8], o: { w: 1.4, skin: 'coral' } },
  ],
};
export default room;
