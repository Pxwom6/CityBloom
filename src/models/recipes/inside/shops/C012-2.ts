import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  heart,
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
} from '../../../../inside/shapes';
import { bird, bow, disc, flat, matt, satin, shiny, tillOn } from './_folk';

/** The camera shop, from inside the camera: dark, red, and the street comes in upside down. */

const lit = { glow: 1, casts: false, crease: 0 } as const;

/** What the lens throws on the back wall: the street, the way lenses do it. */
export const lens = piece({
  id: 'in_c012_2_lens',
  name: 'Street, upside down',
  shelf: 'show',
  zero: 'wall',
  params: { r: size('Radius', 1.3, 0.6, 2, 0.05) },
  build(o, m) {
    const k = o.r / 1.3;
    m.at({ scale: k }, () => {
      const rim = (R: number, r: number, z: number, c: string) =>
        m.part(
          c,
          (t) =>
            pipe(
              t,
              Array.from({ length: 33 }, (_, i) =>
                v(cos((i / 32) * 6.28318) * R, sin((i / 32) * 6.28318) * R, z),
              ),
              r,
              7,
            ),
          shiny,
        );
      rim(1.42, 0.13, -0.07, 'ink');
      rim(1.24, 0.06, -0.16, 'chrome');
      rim(1.54, 0.04, -0.1, 'tomato');
      m.part(
        'snow',
        (t) => {
          for (let i = 0; i < 24; i++) {
            const [c, s] = [cos((i / 24) * 6.28318), sin((i / 24) * 6.28318)];
            const l = i % 3 ? 0.05 : 0.1;
            pipe(t, [v(c * 1.37, s * 1.37, -0.2), v(c * (1.37 + l), s * (1.37 + l), -0.2)], 0.012, 3);
          }
        },
        flat,
      );
      m.toy(
        {
          name: 'lens',
          kind: 'switch',
          sound: 'whirr',
          says: [
            'There. Right way up. Everybody outside just fell over.',
            'It’s how lenses see. It’s how bats do, too.',
            'If you wave, wave with your feet.',
          ],
        },
        () => {
          m.move({ k: 'open', axis: [0, 0, 1], at: [0, 0, 0], by: 3.14159, time: 1.1 }, () =>
            m.at({ deg: 0 }, () => {
              // (Drawn the right way up and hung the wrong way: x and y both turned about.)
              const q = (x: number, y: number): P2 => p(-x, -y);
              const part = (c: string, z: number, make: (t: Tris, z: number) => void) =>
                m.part(c, (t) => make(t, z), { ...lit, glow: 0.85 });
              const clip = (y0: number, y1: number): P2[] => {
                const a0 = y0 / 1.2;
                const a1 = y1 / 1.2;
                const w = (a: number) => Math.sqrt(Math.max(0, 1 - a * a)) * 1.2;
                const n = 9;
                return [
                  ...Array.from({ length: n }, (_, i) => a0 + ((a1 - a0) * i) / (n - 1)).map((a) =>
                    q(w(a), a * 1.2),
                  ),
                  ...Array.from({ length: n }, (_, i) => a1 + ((a0 - a1) * i) / (n - 1)).map((a) =>
                    q(-w(a), a * 1.2),
                  ),
                ];
              };
              part('screen', -0.03, (t, z) => board(t, clip(-0.35, 1.19), z, 0.01));
              part('meadow', -0.03, (t, z) => board(t, clip(-0.62, -0.34), z, 0.01));
              part('dusk', -0.03, (t, z) => board(t, clip(-1.19, -0.61), z, 0.01));
              part('snow', -0.045, (t, z) => {
                for (const [x, y, s] of [
                  [-0.55, 0.72, 0.16],
                  [-0.38, 0.78, 0.2],
                  [-0.2, 0.72, 0.14],
                  [0.5, 0.92, 0.12],
                  [0.62, 0.9, 0.1],
                ] as const)
                  board(t, round(10, s, -x, -y), z, 0.008);
                for (let i = 0; i < 5; i++)
                  board(
                    t,
                    [
                      q(-0.72 + i * 0.34, -0.93),
                      q(-0.54 + i * 0.34, -0.93),
                      q(-0.54 + i * 0.34, -0.87),
                      q(-0.72 + i * 0.34, -0.87),
                    ],
                    z,
                    0.008,
                  );
              });
              for (const [x, w, h, c, r] of [
                [-0.68, 0.42, 0.5, 'coral', 'plum'],
                [-0.12, 0.5, 0.72, 'sunflower', 'tomato'],
                [0.52, 0.52, 0.46, 'flamingo', 'teal'],
              ] as const) {
                part(c, -0.06, (t, z) =>
                  board(
                    t,
                    [
                      q(x - w / 2, -0.42),
                      q(x + w / 2, -0.42),
                      q(x + w / 2, -0.42 + h),
                      q(x - w / 2, -0.42 + h),
                    ],
                    z,
                    0.02,
                  ),
                );
                part(r, -0.066, (t, z) =>
                  board(
                    t,
                    [q(x - w / 2 - 0.06, -0.42 + h), q(x + w / 2 + 0.06, -0.42 + h), q(x, -0.42 + h + 0.3)],
                    z,
                    0.02,
                  ),
                );
                part('snow', -0.07, (t, z) => {
                  for (const s of [-1, 1])
                    board(
                      t,
                      [
                        q(x + s * 0.11 - 0.06, -0.2 + h * 0.2),
                        q(x + s * 0.11 + 0.06, -0.2 + h * 0.2),
                        q(x + s * 0.11 + 0.06, -0.06 + h * 0.2),
                        q(x + s * 0.11 - 0.06, -0.06 + h * 0.2),
                      ],
                      z,
                      0.01,
                    );
                });
                part('walnut', -0.07, (t, z) =>
                  board(
                    t,
                    [q(x - 0.05, -0.42), q(x + 0.05, -0.42), q(x + 0.05, -0.24), q(x - 0.05, -0.24)],
                    z,
                    0.01,
                  ),
                );
              }
              part('sunflower', -0.05, (t, z) => board(t, round(14, 0.17, -0.72, -0.62), z, 0.01));
              // A bus goes by, on its roof.
              m.move(
                { k: 'ride', way: [2.2, 0, 0], every: 7, phase: 0.45 },
                () => {
                  part('tomato', -0.085, (t, z) =>
                    board(t, [q(0.86, -0.86), q(1.3, -0.86), q(1.3, -0.62), q(0.86, -0.62)], z, 0.02, 0.01),
                  );
                  part('ink', -0.095, (t, z) => {
                    for (const x of [0.95, 1.2]) board(t, round(9, 0.05, -x, 0.87), z, 0.02);
                  });
                  part('screen', -0.095, (t, z) => {
                    for (let i = 0; i < 3; i++)
                      board(
                        t,
                        [
                          q(0.9 + i * 0.13, -0.76),
                          q(1 + i * 0.13, -0.76),
                          q(1 + i * 0.13, -0.67),
                          q(0.9 + i * 0.13, -0.67),
                        ],
                        z,
                        0.012,
                      );
                  });
                },
                false,
              );
            }),
          );
        },
      );
      m.lamp([0, 0, -0.9], 'screen', 0.9, 4);
    });
  },
});

/** Film, let out over the floor from the door: every frame of it the same afternoon. */
export const film = piece({
  id: 'in_c012_2_film',
  name: 'Film, unrolled',
  shelf: 'walls',
  zero: 'middle',
  solid: 'own',
  params: { l: size('Length', 4, 1.5, 7, 0.1), w: size('Width', 1.15, 0.6, 2, 0.05) },
  build(o, m) {
    const { l, w } = o;
    const [z0, z1] = [-l / 2, l / 2];
    m.part(
      'ink',
      (t) => {
        facing(
          t,
          [v(-w / 2, 0.012, z0), v(w / 2, 0.012, z0), v(w / 2, 0.012, z1), v(-w / 2, 0.012, z1)],
          [0, 1, 0],
        );
        // Up and into its can.
        const way = bend([0, 0.012, z1], [0, 0.02, z1 + 0.34], [0, 0.42, z1 + 0.26], 6);
        for (let i = 0; i + 1 < way.length; i++) {
          const [a, b] = [way[i]!, way[i + 1]!];
          facing(
            t,
            [v(-w / 2, a[1], a[2]), v(w / 2, a[1], a[2]), v(w / 2, b[1], b[2]), v(-w / 2, b[1], b[2])],
            [0, 0.6, -1],
          );
        }
      },
      { gloss: 1, casts: false },
    );
    const n = Math.round(l / 0.72);
    const at = (i: number) => z0 + ((i + 0.5) / n) * l;
    m.part(
      'snow',
      (t) => {
        const holes = Math.round(l / 0.17);
        for (let i = 0; i < holes; i++)
          for (const s of [-1, 1]) {
            const [x, z] = [s * w * 0.435, z0 + ((i + 0.5) / holes) * l];
            facing(
              t,
              [
                v(x - 0.03, 0.017, z - 0.04),
                v(x + 0.03, 0.017, z - 0.04),
                v(x + 0.03, 0.017, z + 0.04),
                v(x - 0.03, 0.017, z + 0.04),
              ],
              [0, 1, 0],
            );
          }
      },
      flat,
    );
    const cs = ['sky', 'icing', 'butter', 'mintice', 'lilac'];
    cs.forEach((c, q) =>
      m.part(
        c,
        (t) => {
          for (let i = q; i < n; i += cs.length)
            facing(
              t,
              [
                v(-w * 0.36, 0.017, at(i) - 0.29),
                v(w * 0.36, 0.017, at(i) - 0.29),
                v(w * 0.36, 0.017, at(i) + 0.29),
                v(-w * 0.36, 0.017, at(i) + 0.29),
              ],
              [0, 1, 0],
            );
        },
        flat,
      ),
    );
    // In every one of them: the pigeon.
    m.part(
      'dusk',
      (t) => {
        for (let i = 0; i < n; i++) {
          disc(t, (i % 3) * 0.05 - 0.05, 0.021, at(i) - 0.05, 0.17, 12, 0.85);
          disc(t, (i % 3) * 0.05 + 0.02, 0.023, at(i) + 0.13, 0.095, 10);
        }
      },
      flat,
    );
    m.part(
      'marigold',
      (t) => {
        for (let i = 0; i < n; i++) {
          const x = (i % 3) * 0.05 + 0.02;
          facing(
            t,
            [
              v(x - 0.09, 0.025, at(i) + 0.14),
              v(x - 0.17, 0.025, at(i) + 0.11),
              v(x - 0.09, 0.025, at(i) + 0.09),
            ],
            [0, 1, 0],
          );
        }
      },
      flat,
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < n; i++) disc(t, (i % 3) * 0.05, 0.026, at(i) + 0.15, 0.036, 8);
      },
      flat,
    );
    // The can.
    m.toy(
      {
        name: 'film',
        kind: 'once',
        secs: 2.4,
        sound: 'whirr',
        says: [
          'Thirty-six pictures. Thirty-five of a pigeon.',
          'Don’t open the door! Oh. It’s fine. It was mostly thumbs.',
        ],
      },
      () => {
        m.part(
          'sunflower',
          (t) => pipe(t, [v(-w / 2 - 0.03, 0.42, z1 + 0.6), v(w / 2 + 0.03, 0.42, z1 + 0.6)], 0.37, 20),
          shiny,
        );
        m.part(
          'tomato',
          (t) => pipe(t, [v(-w * 0.28, 0.42, z1 + 0.6), v(w * 0.28, 0.42, z1 + 0.6)], 0.376, 20),
          shiny,
        );
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1])
              pipe(
                t,
                [v(s * (w / 2 + 0.03), 0.42, z1 + 0.6), v(s * (w / 2 + 0.1), 0.42, z1 + 0.6)],
                0.41,
                20,
              );
            soft(t, -w / 2, w / 2, 0.32, 0.5, z1 + 0.2, z1 + 0.32, 0.02);
          },
          shiny,
        );
        m.move({ k: 'spin', axis: [1, 0, 0], at: [0, 0.42, z1 + 0.6], rate: 1 }, () =>
          m.part(
            'chrome',
            (t) => {
              pipe(t, [v(w / 2 + 0.08, 0.42, z1 + 0.6), v(w / 2 + 0.26, 0.42, z1 + 0.6)], 0.1, 10);
              soft(t, w / 2 + 0.2, w / 2 + 0.28, 0.4, 0.44, z1 + 0.44, z1 + 0.76, 0.01);
            },
            shiny,
          ),
        );
        m.part('snow', (t) => board(t, heart(0.36, 0, 0.5), z1 + 0.216, 0.02), flat);
      },
    );
    m.solid(-w / 2 - 0.1, w / 2 + 0.2, z1 + 0.18, z1 + 1.0, 0.84);
  },
});

/** One photograph of the pigeon. It is always a surprise. */
function snap(m: RoomMaker, i: number): void {
  m.part('snow', (t) => board(t, [p(-0.2, -0.5), p(0.2, -0.5), p(0.2, 0), p(-0.2, 0)], -0.015, 0.012), {
    ...matt,
    casts: false,
  });
  m.part(
    ['sky', 'butter', 'icing', 'mintice'][i % 4]!,
    (t) => board(t, [p(-0.165, -0.4), p(0.165, -0.4), p(0.165, -0.035), p(-0.165, -0.035)], -0.022, 0.006),
    flat,
  );
  const [x, y, k] = [
    [0, -0.26, 1],
    [0.05, -0.31, 0.8],
    [-0.04, -0.23, 1.15],
    [0.12, -0.3, 0.95],
    [0, -0.33, 1.2],
  ][i % 5]! as [number, number, number];
  m.part(
    'dusk',
    (t) => {
      board(t, round(12, 0.085 * k, x, y + 0.03), -0.03, 0.008);
      board(
        t,
        [
          p(x - 0.1 * k, Math.max(-0.4, y - 0.14 * k)),
          p(x + 0.1 * k, Math.max(-0.4, y - 0.14 * k)),
          p(x + 0.06 * k, y),
          p(x - 0.06 * k, y),
        ],
        -0.029,
        0.006,
      );
    },
    flat,
  );
  m.part(
    'snow',
    (t) => {
      for (const s of [-1, 1]) board(t, round(9, 0.034 * k, x + s * 0.042 * k, y + 0.055 * k), -0.038, 0.008);
    },
    flat,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) board(t, round(6, 0.013 * k, x + s * 0.042 * k, y + 0.055 * k), -0.044, 0.007);
    },
    flat,
  );
  m.part(
    'marigold',
    (t) =>
      board(
        t,
        [p(x - 0.03 * k, y + 0.015 * k), p(x + 0.03 * k, y + 0.015 * k), p(x, y - 0.035 * k)],
        -0.042,
        0.012,
      ),
    flat,
  );
}
/** Pictures drying on a line, all of one bird. */
export const line = piece({
  id: 'in_c012_2_line',
  name: 'Pictures on a line',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Length', 3, 1, 7, 0.1), n: count('Pictures', 5, 2, 12), seed: count('Which', 1, 1, 9) },
  build(o, m) {
    const y = (x: number) => -0.16 * (1 - (x / (o.w / 2)) * (x / (o.w / 2)));
    m.part('snow', (t) =>
      pipe(
        t,
        Array.from({ length: 11 }, (_, i) => v((i / 10 - 0.5) * o.w, y((i / 10 - 0.5) * o.w), -0.12)),
        0.01,
        4,
      ),
    );
    m.toy(
      {
        name: 'pictures',
        kind: 'once',
        secs: 3,
        sound: 'cluck',
        says: [
          'Pigeon. Pigeon. Thumb. Pigeon.',
          'He looked surprised every time. We did it forty times.',
          'That’s his good side. They’re all his good side.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = ((i + 0.5) / o.n - 0.5) * o.w;
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [x, y(x), -0.12], by: 0.16, every: 0.6 + (i % 3) * 0.13 },
            () => {
              m.at({ at: [x, y(x), -0.12], tip: (speck(i, o.seed) - 0.5) * 12 }, () =>
                snap(m, i * 2 + o.seed),
              );
              m.part(
                'tomato',
                (t) => soft(t, x - 0.02, x + 0.02, y(x) - 0.05, y(x) + 0.05, -0.16, -0.1, 0.006),
                satin,
              );
            },
          );
        }
      },
    );
  },
});

/** The flash. You blinked. */
export const flash = piece({
  id: 'in_c012_2_flash',
  name: 'Flash',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { c: skin('sunflower') },
  build(o, m) {
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 3; i++)
          pipe(
            t,
            [v(0, 0.75, 0), v(cos(i * 2.094 + 0.5) * 0.42, 0.02, sin(i * 2.094 + 0.5) * 0.42)],
            0.024,
            6,
          );
        pipe(t, [v(0, 0.7, 0), v(0, 1.72, 0)], 0.028, 6);
      },
      satin,
    );
    m.toy(
      {
        name: 'flash',
        kind: 'once',
        secs: 0.9,
        sound: 'pop',
        says: ['You blinked.', 'Lovely. One more. You blinked.', 'Look at the birdie. No, the other birdie.'],
      },
      () =>
        m.at({ at: [0, 1.78, 0], lean: -8 }, () => {
          m.part(
            o.c,
            (t) => {
              lathe(t, [p(0.05, 0), p(0.12, 0.05), p(0.12, 0.16), p(0.05, 0.2), p(0, 0.2)], 10);
            },
            shiny,
          );
          m.at({ at: [0, 0.1, -0.05], lean: -90 }, () => {
            m.part(
              'chrome',
              (t) =>
                lathe(
                  t,
                  [
                    p(0.07, 0),
                    p(0.24, 0.07),
                    p(0.38, 0.22),
                    p(0.42, 0.34),
                    p(0.36, 0.23),
                    p(0.22, 0.1),
                    p(0, 0.06),
                  ],
                  18,
                ),
              shiny,
            );
            m.part('bulb', (t) => ball(t, 0, 0.19, 0, 0.13, 1.1, 11, 6), { glow: 1 });
          });
          m.lamp([0, 0.1, -0.9], 'snow', 4.2, 9);
        }),
    );
  },
});

/** The big camera, and whoever it is under the cloth. */
export const camera = piece({
  id: 'in_c012_2_camera',
  name: 'Camera with a cloth',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    // Its lens looks along −z.
    m.part(
      'walnut',
      (t) => {
        for (const [x, z] of [
          [-0.34, -0.42],
          [0.34, -0.42],
          [0, 0.2],
        ] as const)
          pipe(t, [v(x * 0.25, 1.0, -0.12), v(x, 0.02, z)], 0.032, 6);
        soft(t, -0.3, 0.3, 1.0, 1.06, -0.62, 0.2, 0.015);
        for (const [z, s] of [
          [-0.56, 0.24],
          [0.1, 0.34],
        ] as const)
          soft(t, -s, s, 1.06, 1.06 + s * 2, z - 0.04, z + 0.05, 0.02);
      },
      satin,
    );
    m.part(
      'tomato',
      (t) => {
        // Bellows: seven folds from the small end to the big one.
        const N = 14;
        const ring = (i: number) => {
          const k = i / N;
          const s = 0.19 + k * 0.12 + (i % 2) * 0.035;
          const y = 1.3 + k * 0.1;
          const z = -0.52 + k * 0.58;
          return [v(-s, y - s, z), v(s, y - s, z), v(s, y + s, z), v(-s, y + s, z)];
        };
        for (let i = 0; i < N; i++) {
          const [a, b] = [ring(i), ring(i + 1)];
          for (let k = 0; k < 4; k++) {
            const n = [
              [0, -1, 0],
              [1, 0, 0],
              [0, 1, 0],
              [-1, 0, 0],
            ][k] as [number, number, number];
            facing(t, [a[k]!, a[(k + 1) % 4]!, b[(k + 1) % 4]!, b[k]!], n);
          }
        }
      },
      { gloss: 0.3, crease: 0 },
    );
    m.toy(
      {
        name: 'big camera',
        kind: 'once',
        secs: 3,
        sound: 'click',
        says: [
          'Say cheese. He’d like some, actually.',
          'Hold still. Still. Stiller. Sausages!',
          'We don’t know who’s under there. He’s very good.',
        ],
      },
      () => {
        // Hold still… FLASH.
        for (const after of [0.9, 1.9])
          m.cue({ after, lasts: 0.3 }, () => {
            m.lamp([0, 1.6, -1.1], 'snow', 2.2, 6);
            m.move({ k: 'show', at: [0, 1.95, -0.6] }, () =>
              m.part('bulb', (t) => board(t, star(9, 0.42, 0.2, 0, 1.95), -0.64, 0.05), {
                glow: 1.6,
                casts: false,
              }),
            );
          });
        m.part(
          'brass',
          (t) => {
            pipe(t, [v(0, 1.3, -0.6), v(0, 1.3, -0.82)], [0.16, 0.13, 0.13], 14);
            pipe(t, [v(0, 1.3, -0.78), v(0, 1.3, -0.86)], 0.155, 14);
          },
          shiny,
        );
        m.part('ink', (t) => ball(t, 0, 1.3, -0.84, 0.1, 1, 12, 6), shiny);
        m.part('screen', (t) => ball(t, -0.03, 1.34, -0.915, 0.025, 1, 7, 4), { glow: 0.8 });
        // Under the cloth: a dog, by the look of the tail.
        m.part(
          'plum',
          (t) => {
            lathe(
              t,
              [p(0.5, 0.36), p(0.45, 0.7), p(0.41, 1.1), p(0.4, 1.5), p(0.3, 1.74), p(0, 1.8)],
              13,
              0,
              0.44,
            );
          },
          { gloss: 0.15, crease: 50 },
        );
        m.part(
          'marigold',
          (t) => {
            for (let i = 0; i < 13; i++) {
              const a = (i / 13) * 6.28318;
              ball(t, cos(a) * 0.5, 0.35, 0.44 + sin(a) * 0.5, 0.034, 1, 6, 3);
            }
          },
          satin,
        );
        m.part('crema', (t) => {
          for (const s of [-1, 1]) {
            pipe(t, [v(s * 0.15, 0.06, 0.46), v(s * 0.13, 0.5, 0.48)], 0.09, 8);
            ball(t, s * 0.15, 0.06, 0.4, 0.11, 0.62, 9, 4);
          }
        });
        m.move(
          { k: 'swing', axis: [0, 1, 0], at: [0, 0.5, 0.86], by: 0.5, every: 0.35 },
          () =>
            m.part('crema', (t) =>
              pipe(
                t,
                bend([0, 0.44, 0.84], [0, 0.5, 1.1], [0.04, 0.82, 1.12], 5),
                [0.06, 0.055, 0.05, 0.03],
                7,
              ),
            ),
          false,
        );
      },
    );
    m.solid(-0.45, 0.45, -0.75, 0.95, 1.7);
    m.place([-0.95, 0, 0.1], 'shop', 'stand', -110);
  },
});

/** Where the pigeon sits for them. */
export const studio = piece({
  id: 'in_c012_2_studio',
  name: 'Studio for one pigeon',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 1.9, 1.4, 3, 0.05) },
  build(o, m) {
    const { w } = o;
    // A roll of sky, let down to the floor and out.
    const way: [number, number][] = [
      [2.35, -0.16],
      [0.6, -0.16],
      [0.24, -0.24],
      [0.06, -0.46],
      [0.02, -0.8],
      [0.02, -1.35],
    ];
    m.part(
      'sky',
      (t) => {
        for (let i = 0; i + 1 < way.length; i++) {
          const [a, b] = [way[i]!, way[i + 1]!];
          facing(
            t,
            [v(-w / 2, a[0], a[1]), v(w / 2, a[0], a[1]), v(w / 2, b[0], b[1]), v(-w / 2, b[0], b[1])],
            [0, 0.7, -1],
          );
        }
      },
      { gloss: 0.1, crease: 60 },
    );
    m.part(
      'snow',
      (t) => {
        pipe(t, [v(-w / 2 - 0.08, 2.38, -0.16), v(w / 2 + 0.08, 2.38, -0.16)], 0.085, 10);
        for (const [x, y, s] of [
          [-0.55, 1.7, 0.14],
          [-0.4, 1.78, 0.19],
          [-0.2, 1.7, 0.15],
          [0.5, 1.3, 0.12],
          [0.64, 1.36, 0.14],
        ] as const)
          board(t, round(11, s, x, y), -0.172, 0.008);
      },
      matt,
    );
    ['tomato', 'marigold', 'sunflower', 'leaf', 'blue'].forEach((c, i) =>
      m.part(
        c,
        (t) => {
          const R = 0.78 - i * 0.075;
          for (let j = 0; j < 12; j++) {
            const at = (k: number, r: number) =>
              v(0.1 + cos((k / 12) * 3.1416) * r, 0.72 + sin((k / 12) * 3.1416) * r, -0.175);
            facing(t, [at(j, R), at(j + 1, R), at(j + 1, R - 0.075), at(j, R - 0.075)], [0, 0, -1]);
          }
        },
        flat,
      ),
    );
    for (const s of [-1, 1])
      m.part('ink', (t) => {
        pipe(t, [v(s * (w / 2 + 0.08), 0, -0.16), v(s * (w / 2 + 0.08), 2.42, -0.16)], 0.026, 6);
      });
    m.at({ at: [0, 0, -0.82] }, () => {
      m.part(
        'tomato',
        (t) => {
          drum(t, 0, 0, 0.6, 0.72, 0.27, 16, 0.04);
        },
        satin,
      );
      m.part(
        'chrome',
        (t) => {
          drum(t, 0, 0, 0.03, 0.62, 0.04, 8, 0.004);
          drum(t, 0, 0, 0.02, 0.06, 0.24, 14, 0.015);
        },
        shiny,
      );
      m.toy(
        {
          name: 'pigeon',
          kind: 'once',
          secs: 1.8,
          sound: 'boing',
          says: ['!', 'He’s ready for his close-up. He’s never ready.', 'Coo. That’s his agent’s number.'],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.24, 0], every: 0.45 }, () =>
            m.at({ at: [0, 0.72, 0], deg: 16, scale: 1.75 }, () =>
              bird(m, {
                c: 'dusk',
                wing: 'periwinkle',
                belly: 'lilac',
                beak: 'marigold',
                legs: 0.05,
                neck: 0.03,
                tail: 0.16,
                head: () => {
                  m.part(
                    'snow',
                    (t) => {
                      for (const s of [-1, 1]) ball(t, s * 0.05, 0.035, -0.055, 0.038, 1.15, 9, 5);
                    },
                    shiny,
                  );
                  m.part(
                    'ink',
                    (t) => {
                      for (const s of [-1, 1]) ball(t, s * 0.05, 0.035, -0.089, 0.013, 1, 6, 3);
                    },
                    shiny,
                  );
                  m.at({ at: [0, -0.115, -0.06] }, () => bow(m, 'tomato', 0.15, 0));
                },
              }),
            ),
          ),
      );
    });
    m.solidRound(0, -0.82, 0.3, 1.5);
    m.solid(-w / 2 - 0.1, w / 2 + 0.1, -0.24, 0, 2.4);
  },
});

/** Three trays and a red light. Wait for it. */
export const trays = piece({
  id: 'in_c012_2_trays',
  name: 'Developing trays',
  shelf: 'work',
  zero: 'back',
  params: { w: size('Width', 2, 1.4, 3, 0.1) },
  build(o, m) {
    const { w } = o;
    m.part(
      'ink',
      (t) => {
        soft(t, -w / 2, w / 2, 0.78, 0.86, -0.62, 0, 0.02);
        for (const s of [-1, 1])
          soft(t, s * (w / 2 - 0.1) - 0.05, s * (w / 2 - 0.1) + 0.05, 0, 0.8, -0.56, -0.06, 0.015);
        soft(t, -w / 2 + 0.1, w / 2 - 0.1, 0.2, 0.25, -0.54, -0.06, 0.01);
      },
      satin,
    );
    ['tomato', 'sunflower', 'teal'].forEach((c, i) => {
      const x = (i - 1) * (w / 3.1);
      m.part(
        c,
        (t) => {
          for (const s of [-1, 1]) {
            soft(t, x + s * 0.26 - 0.02, x + s * 0.26 + 0.02, 0.86, 0.96, -0.54, -0.1, 0.008);
            soft(t, x - 0.28, x + 0.28, 0.86, 0.96, -0.32 + s * 0.21 - 0.02, -0.32 + s * 0.21 + 0.02, 0.008);
          }
        },
        satin,
      );
      m.part(
        'pool',
        (t) =>
          facing(
            t,
            [
              v(x - 0.25, 0.92, -0.52),
              v(x + 0.25, 0.92, -0.52),
              v(x + 0.25, 0.92, -0.12),
              v(x - 0.25, 0.92, -0.12),
            ],
            [0, 1, 0],
          ),
        flat,
      );
    });
    m.toy(
      {
        name: 'tray',
        kind: 'once',
        secs: 4,
        sound: 'water',
        says: ['Wait for it… wait for it… pigeon.', 'It comes up slowly. So does he.'],
      },
      () => {
        m.part(
          'snow',
          (t) =>
            facing(
              t,
              [v(-0.17, 0.926, -0.44), v(0.17, 0.926, -0.44), v(0.17, 0.926, -0.18), v(-0.17, 0.926, -0.18)],
              [0, 1, 0],
            ),
          flat,
        );
        m.move({ k: 'flicker', at: [0, 0.93, -0.31], by: 0, rate: 0 }, () => {
          m.part(
            'dusk',
            (t) => {
              disc(t, 0, 0.93, -0.34, 0.075, 11);
              disc(t, 0.01, 0.932, -0.25, 0.05, 9);
            },
            flat,
          );
          m.part('snow', (t) => disc(t, 0, 0.935, -0.245, 0.02, 7), flat);
        });
      },
    );
    m.toy(
      { name: 'red light', on: true, sound: 'click', says: ['Nobody turn it off! …Who turned it off?'] },
      () => {
        m.part(
          'chrome',
          (t) =>
            pipe(
              t,
              [v(w / 2 - 0.12, 0.86, -0.08), v(w / 2 - 0.12, 1.42, -0.08), v(w / 2 - 0.3, 1.52, -0.2)],
              0.02,
              6,
            ),
          shiny,
        );
        m.part('tomato', (t) => ball(t, w / 2 - 0.34, 1.47, -0.24, 0.12, 1.1, 11, 6), { glow: 1 });
        m.lamp([w / 2 - 0.5, 1.6, -0.75], 'tomato', 1.9, 6.5);
      },
    );
    m.place([0, 0, -1.05], 'work', 'work', 180);
  },
});

/** The shutter, underfoot: six blades that close with a click. */
export const iris = piece({
  id: 'in_c012_2_iris',
  name: 'Shutter in the floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'own',
  params: { r: size('Radius', 0.9, 0.5, 1.6, 0.05) },
  build(o, m) {
    m.at({ scale: o.r }, () => {
      m.part('ink', (t) => disc(t, 0, 0.022, 0, 1.1, 32), { gloss: 1, casts: false });
      m.part('butter', (t) => disc(t, 0, 0.032, 0, 0.5, 18), { glow: 0.5, casts: false });
      m.toy(
        {
          name: 'shutter',
          kind: 'once',
          secs: 1.1,
          sound: 'click',
          says: [
            'Click. You had your eyes shut.',
            'Click. That was your left foot.',
            'One more. He blinked.',
          ],
        },
        () =>
          m.move({ k: 'open', axis: [0, 1, 0], at: [0, 0, 0], by: 1.0472, time: 0.12 }, () => {
            const A = 0.36;
            const at = (i: number): P2 => p(cos((i * Math.PI) / 3) * A, sin((i * Math.PI) / 3) * A);
            /** From corner `i`, the way the last edge was going, to the rim. */
            const out = (i: number): P2 => {
              const [a, b] = [at(i - 1), at(i)];
              const [dx, dz] = [(b[0] - a[0]) / A, (b[1] - a[1]) / A];
              const k = b[0] * dx + b[1] * dz;
              const far = -k + Math.sqrt(k * k + 1 - A * A);
              return p(b[0] + dx * far, b[1] + dz * far);
            };
            ['tomato', 'sunflower', 'teal', 'periwinkle', 'flamingo', 'sky'].forEach((c, i) =>
              m.part(
                c,
                (t) => {
                  const [e0, e1] = [out(i), out(i + 1)];
                  const rim: P2[] = [];
                  for (let q = 1; q < 6; q++) {
                    const [x, z] = [e1[0] + ((e0[0] - e1[0]) * q) / 6, e1[1] + ((e0[1] - e1[1]) * q) / 6];
                    const l = Math.sqrt(x * x + z * z);
                    rim.push(p(x / l, z / l));
                  }
                  const ring = [at(i), at(i + 1), e1, ...rim, e0];
                  facing(
                    t,
                    ring.map(([x, z]) => v(x, 0.044, z)),
                    [0, 1, 0],
                  );
                },
                flat,
              ),
            );
          }),
      );
    });
  },
});

/** The counter: a camera back, with its buttons, and a till. */
export const counter = piece({
  id: 'in_c012_2_counter',
  name: 'Counter with dials',
  shelf: 'shop',
  zero: 'middle',
  params: { w: size('Width', 1.9, 1.4, 3, 0.1) },
  build(o, m) {
    const { w } = o;
    m.part('periwinkle', (t) => soft(t, -w / 2, w / 2, 0.1, 0.86, -0.33, 0.3, 0.06), satin);
    m.part(
      'ink',
      (t) => {
        soft(t, -w / 2 + 0.04, w / 2 - 0.04, 0, 0.12, -0.29, 0.26, 0.02);
        soft(t, -w / 2 + 0.12, w / 2 - 0.62, 0.24, 0.7, -0.355, -0.3, 0.04);
      },
      { gloss: 0.3 },
    );
    m.part('snow', (t) => soft(t, -w / 2 - 0.04, w / 2 + 0.04, 0.85, 0.93, -0.38, 0.35, 0.03), shiny);
    m.at({ at: [w / 2 - 0.34, 0.47, -0.33], lean: -90 }, () => {
      m.part('chrome', (t) => lathe(t, [p(0.2, 0), p(0.2, 0.07), p(0.17, 0.09), p(0, 0.09)], 16), shiny);
      m.part('tomato', (t) => lathe(t, [p(0.09, 0.09), p(0.085, 0.13), p(0, 0.14)], 12), shiny);
    });
    m.at({ at: [w / 2 - 0.36, 0.93, 0] }, () =>
      tillOn(m, 'tomato', ['Click. Ker-ching. That’s coming out nicely.']),
    );
    // Three on show, all looking at you.
    ['sunflower', 'teal', 'flamingo'].forEach((c, i) =>
      m.at({ at: [-w / 2 + 0.24 + i * 0.36, 0.93, -0.05], deg: 14 - i * 12 }, () => {
        m.part(c, (t) => soft(t, -0.14, 0.14, 0, 0.18, -0.055, 0.055, 0.025), satin);
        m.part(
          'ink',
          (t) => {
            soft(t, -0.05, 0.05, 0.17, 0.225, -0.045, 0.045, 0.012);
            pipe(t, [v(0, 0.085, -0.05), v(0, 0.085, -0.13)], 0.066, 12);
          },
          shiny,
        );
        m.part('screen', (t) => ball(t, 0, 0.085, -0.115, 0.045, 1, 9, 5), { gloss: 1, glow: 0.4 });
        m.part('tomato', (t) => drum(t, 0.095, 0, 0.18, 0.2, 0.022, 7, 0.004), shiny);
      }),
    );
    m.place([0.1, 0, 0.72], 'serve', 'serve', 0);
    m.place([-0.2, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** The camera that does it while you wait. It catches everybody blinking. */
export const instant = piece({
  id: 'in_c012_2_instant',
  name: 'Camera that hands you the picture',
  shelf: 'fun',
  zero: 'middle',
  params: { skin: skin('butter') },
  build(o, m) {
    m.part('navy', (t) => soft(t, -0.62, 0.62, 0, 0.22, -0.42, 0.42, 0.04), satin);
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.66, 0.66, 0.2, 0.62, -0.46, 0.46, 0.08);
        soft(t, -0.62, 0.62, 0.55, 1.16, -0.3, 0.44, 0.09);
      },
      satin,
    );
    m.part(
      'ink',
      (t) => {
        soft(t, -0.52, 0.52, 0.34, 0.44, -0.475, -0.4, 0.01);
        pipe(t, [v(0, 0.86, -0.28), v(0, 0.86, -0.46)], 0.25, 18);
      },
      satin,
    );
    m.part(
      'chrome',
      (t) =>
        pipe(
          t,
          Array.from({ length: 19 }, (_, i) =>
            v(cos((i / 18) * 6.28318) * 0.25, 0.86 + sin((i / 18) * 6.28318) * 0.25, -0.46),
          ),
          0.03,
          5,
        ),
      shiny,
    );
    m.part('glass', (t) => ball(t, 0, 0.86, -0.42, 0.19, 1, 14, 8), shiny);
    m.part('snow', (t) => ball(t, -0.07, 0.95, -0.59, 0.03, 1, 6, 3), { glow: 0.5 });
    ['tomato', 'marigold', 'sunflower', 'leaf', 'blue'].forEach((c, i) =>
      m.part(c, (t) => box(t, 0.32 + i * 0.05, 0.37 + i * 0.05, 0.64, 1.0, -0.305, -0.29), {
        crease: 0,
        casts: false,
        gloss: 0.5,
      }),
    );
    m.toy(
      {
        name: 'instant camera',
        kind: 'once',
        secs: 3.4,
        sound: 'click',
        says: [
          'You blinked.',
          'Everybody blinks. It’s got nine hundred of them.',
          'Say “cheese”. Say “bigger cheese”.',
          'Shake it. No, the picture. Not me.',
        ],
      },
      () => {
        m.part('cream2', (t) => soft(t, -0.52, -0.3, 0.9, 1.06, -0.34, -0.26, 0.02), { glow: 0.3 });
        m.move({ k: 'flicker', at: [-0.41, 0.98, -0.36], by: 0, rate: 0 }, () =>
          m.part('snow', (t) => board(t, star(8, 0.3, 0.1, -0.41, 0.98), -0.38, 0.01), {
            glow: 1,
            casts: false,
          }),
        );
        m.move({ k: 'open', way: [0, -0.05, -0.5], time: 0.9 }, () => {
          m.part('snow', (t) => soft(t, -0.36, 0.36, 0.38, 0.4, -0.42, 0.2, 0.006), matt);
          // Whoever came in last, with their eyes shut.
          m.part(
            'pool',
            (t) =>
              facing(
                t,
                [v(-0.29, 0.402, -0.26), v(0.29, 0.402, -0.26), v(0.29, 0.402, 0.16), v(-0.29, 0.402, 0.16)],
                [0, 1, 0],
              ),
            { crease: 0, casts: false },
          );
          m.part(
            'peach',
            (t) => {
              facing(
                t,
                Array.from({ length: 14 }, (_, i) =>
                  v(cos(i * 0.4488) * 0.15, 0.405, -0.06 + sin(i * 0.4488) * 0.15),
                ),
                [0, 1, 0],
              );
            },
            { crease: 0, casts: false },
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1])
                facing(
                  t,
                  [
                    v(s * 0.06 - 0.03, 0.408, -0.08),
                    v(s * 0.06 + 0.03, 0.408, -0.08),
                    v(s * 0.06 + 0.03, 0.408, -0.065),
                    v(s * 0.06 - 0.03, 0.408, -0.065),
                  ],
                  [0, 1, 0],
                );
            },
            { crease: 0, casts: false },
          );
        });
      },
    );
    m.place([1.05, 0, -0.45], 'shop', 'stand', 110);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C012-2',
  name: 'Camera shop',
  w: 8.4,
  d: 6,
  h: 3.7,
  shape: 'cut',
  dim: 0.45,
  floor: 'carpet',
  paper: 'plain',
  paint: {
    floor: 'mauve',
    floor2: 'mauve',
    wall: 'wine',
    wall2: 'plum',
    trim: 'ink',
    one: 'periwinkle',
    two: 'tomato',
    three: 'sunflower',
    wood: 'walnut',
    metal: 'chrome',
  },
  says: [
    'Shut the door, the light’s getting in!',
    'We’re inside the camera. Try not to be in the picture.',
    'It isn’t upside down. You are.',
    'Forty pictures, one pigeon. He won’t leave.',
    'Smile! Not you. Him.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 2.6, w: 1.4, h: 2.5, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: -0.8, w: 2.4, h: 2.4, up: 0.6, top: 'round', c: 'chrome' },
    { kind: 'window', wall: 'right', along: 0.3, w: 1.2, h: 1.4, up: 1.1, top: 'round', c: 'chrome' },
  ],
  pieces: [
    { p: 'in_c012_2_lens', wall: ['back', -0.5, 1.95], o: { r: 1.3 } },
    { p: 'in_c012_2_film', at: [0.5, 0, -0.75], o: { l: 3.6, w: 1.15 } },
    { p: 'in_c012_2_iris', at: [-1.45, 0, -1.95] },
    { p: 'in_c012_2_counter', at: [2.35, 0, 1.15], deg: -22, o: { w: 1.9 } },
    { p: 'in_c012_2_studio', wall: [2, 0], o: { w: 1.75 } },
    { p: 'in_c012_2_camera', at: [-1.5, 0, -0.5], deg: 142 },
    { p: 'in_c012_2_flash', at: [-1.35, 0, 1.75], deg: 84 },
    { p: 'in_c012_2_trays', wall: ['left', -0.35], o: { w: 1.7 } },
    { p: 'in_c012_2_line', wall: ['left', 0.1, 2.75], o: { w: 3.9, n: 6, seed: 1 } },
    { p: 'in_c012_2_line', wall: [4, 0, 3.1], o: { w: 1.9, n: 3, seed: 2 } },
    { p: 'in_c012_2_instant', at: [0.7, 0, -1.8], deg: 16, o: { skin: 'butter' } },
    { p: 'in_beanbag', at: [-3.3, 0, -1.6], deg: 60, o: { skin: 'tomato' } },
    { p: 'in_pendant', at: [2.3, 0, 0.7], o: { kind: 'cone', skin: 'tomato', drop: 0.9 } },
    { p: 'in_pendant', at: [-1.7, 0, -0.9], o: { kind: 'cone', skin: 'sunflower', drop: 0.8 } },
  ],
};
export default room;
