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
  facing,
  heart,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { around, bow, disc, facing2, flat, folk, glasses, matt, mouse, satin, shiny, tillOn } from './_folk';

/** The chocolatier: a room made out of the bar on its roof, still in some of its foil. */

/** One square of a bar: a cushion with a flat top, looking along −z. */
function square(t: Tris, x: number, y: number, w: number, h: number, z = -0.02, deep = 0.09): void {
  const [a, b] = [w / 2 - 0.015, h / 2 - 0.015];
  const k = Math.min(w, h) * 0.16;
  const o = [v(x - a, y - b, z), v(x + a, y - b, z), v(x + a, y + b, z), v(x - a, y + b, z)];
  const i = [
    v(x - a + k, y - b + k, z - deep),
    v(x + a - k, y - b + k, z - deep),
    v(x + a - k, y + b - k, z - deep),
    v(x - a + k, y + b - k, z - deep),
  ];
  facing(t, i, [0, 0, -1]);
  const out: V3[] = [
    [0, -1, -1],
    [1, 0, -1],
    [0, 1, -1],
    [-1, 0, -1],
  ];
  for (let j = 0; j < 4; j++) facing(t, [o[j]!, o[(j + 1) % 4]!, i[(j + 1) % 4]!, i[j]!], out[j]!);
}

/** A wall of it, by the square; the foil still on along the bottom. */
export const bar = piece({
  id: 'in_c022_3_bar',
  name: 'Wall of chocolate',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 7.6, 1, 12, 0.1),
    h: size('Height', 3.5, 1, 5, 0.1),
    foil: size('Foil up to', 0.75, 0, 2, 0.05),
    gone: count('Square that is gone (0: none)', 0, 0, 60),
    clear0: size('Left clear from', 0, -6, 6, 0.1),
    clear1: size('to', 0, -6, 6, 0.1),
    skin: skin('coffee'),
  },
  build(o, m) {
    const nx = Math.round(o.w / 0.8);
    const ny = Math.round((o.h - o.foil) / 0.72);
    const [sx, sy] = [o.w / nx, (o.h - o.foil) / ny];
    const [plain, milk, gone]: number[][][] = [[], [], []];
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const x = (i + 0.5 - nx / 2) * sx;
        if (x + sx / 2 > o.clear0 + 0.02 && x - sx / 2 < o.clear1 - 0.02) continue;
        const k = j * nx + i + 1;
        (k === o.gone ? gone! : speck(i, j + 3) > 0.86 ? milk! : plain!).push([x, o.foil + (j + 0.5) * sy]);
      }
    m.part(
      o.skin,
      (t) => {
        for (const [x, y] of plain!) square(t, x!, y!, sx, sy);
      },
      { gloss: 0.7, crease: 0 },
    );
    m.part(
      `${o.skin}+`,
      (t) => {
        for (const [x, y] of milk!) square(t, x!, y!, sx, sy);
      },
      { gloss: 0.7, crease: 0 },
    );
    if (o.foil > 0) {
      // Foil, torn along the top, and the paper under it.
      m.part(
        'gold',
        (t) => {
          const n = Math.round(o.w / 0.22);
          const top = (i: number) =>
            v(
              (i / n - 0.5) * o.w,
              o.foil + (i % 2 ? 0.1 : -0.03) + (speck(i, 5) - 0.5) * 0.12,
              -0.1 - speck(i, 8) * 0.07,
            );
          const low = (i: number) => v((i / n - 0.5) * o.w, o.foil * 0.62, -0.05);
          for (let i = 0; i < n; i++) facing(t, [low(i), low(i + 1), top(i + 1), top(i)], [0, 0, -1]);
        },
        { gloss: 1, crease: 0 },
      );
      m.part('tomato', (t) => soft(t, -o.w / 2, o.w / 2, 0.02, o.foil * 0.72, -0.075, 0, 0.012), satin);
      m.part(
        'butter',
        (t) => {
          soft(t, -o.w / 2, o.w / 2, o.foil * 0.6, o.foil * 0.66, -0.085, 0, 0.006);
          soft(t, -o.w / 2, o.w / 2, o.foil * 0.12, o.foil * 0.18, -0.085, 0, 0.006);
        },
        satin,
      );
    }
    for (const [x, y] of gone!)
      m.at({ at: [x!, y!, 0] }, () => {
        m.part(
          'coffee',
          (t) =>
            facing(
              t,
              [
                v(-sx / 2, -sy / 2, -0.012),
                v(sx / 2, -sy / 2, -0.012),
                v(sx / 2, sy / 2, -0.012),
                v(-sx / 2, sy / 2, -0.012),
              ],
              [0, 0, -1],
            ),
          flat,
        );
        // Who had it.
        m.toy(
          {
            name: 'missing square',
            kind: 'once',
            secs: 2,
            sound: 'squeak',
            says: ['It was like that.', 'Load-bearing? This? …Oh.', 'Mice? In a chocolate wall? No.'],
          },
          () => {
            m.part(
              'ink',
              (t) => {
                const q: P2[] = [
                  p(-0.17, -sy / 2 + 0.02),
                  p(0.17, -sy / 2 + 0.02),
                  p(0.17, -0.05),
                  p(0.1, 0.09),
                  p(-0.1, 0.09),
                  p(-0.17, -0.05),
                ];
                facing(
                  t,
                  q.map(([a, b]) => v(a, b, -0.016)),
                  [0, 0, -1],
                );
              },
              flat,
            );
            m.move({ k: 'open', way: [0, 0, -0.12], time: 0.3 }, () =>
              m.at({ at: [0, -sy / 2 + 0.03, -0.03], scale: 1.1 }, () => mouse(m, 'crema', 1)),
            );
          },
        );
      });
  },
});

/** The fountain. It has been going since the shop opened, and so has the pig. */
export const fountain = piece({
  id: 'in_c022_3_fountain',
  name: 'Chocolate fountain',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How wide', 1.05, 0.7, 1.6, 0.05) },
  build(o, m) {
    const k = o.r / 1.05;
    m.at({ scale: k }, () => {
      m.part(
        'icing',
        (t) => {
          lathe(
            t,
            [
              p(0.92, 0),
              p(1.0, 0.04),
              p(1.0, 0.1),
              p(0.94, 0.14),
              p(0.98, 0.5),
              p(1.08, 0.56),
              p(1.08, 0.64),
              p(0.96, 0.64),
              p(0.9, 0.5),
              p(0, 0.44),
            ],
            28,
          );
        },
        { gloss: 0.8, crease: 24 },
      );
      m.part(
        'gold',
        (t) => {
          lathe(t, [p(1.09, 0.57), p(1.115, 0.6), p(1.09, 0.63)], 28);
          around(12, (c, s) => ball(t, c * 0.975, 0.32, s * 0.975, 0.055, 1, 7, 4));
        },
        shiny,
      );
      m.toy(
        {
          name: 'fountain',
          on: true,
          sound: 'glug',
          says: [
            'It’s been going since Tuesday. So has the pig.',
            'Three floors of chocolate. No stairs.',
            'You may dip a strawberry. You may not dip Kevin.',
            'Is there a bottom to it? We’ve never seen one.',
          ],
        },
        () => {
          m.part('cocoa', (t) => disc(t, 0, 0.565, 0, 0.965, 28), { gloss: 1, crease: 0 });
          // Tier by tier: a dish, and the sheet that falls from it.
          for (const [y0, y1, r0, r1] of [
            [0.56, 1.12, 0.62, 0.56],
            [1.12, 1.62, 0.4, 0.37],
            [1.62, 2.02, 0.22, 0.2],
          ] as const) {
            m.part(
              'cocoa',
              (t) =>
                lathe(
                  t,
                  [
                    p(r0 + 0.02, y0 - 0.02),
                    p(r0, y0 + 0.1),
                    p(r1, y1 - 0.12),
                    p(r1 + 0.03, y1 - 0.02),
                    p(r1 - 0.03, y1 + 0.03),
                    p(0, y1 + 0.05),
                  ],
                  22,
                ),
              { gloss: 1 },
            );
            m.part(
              'coffee',
              (t) =>
                around(
                  9,
                  (c, s, i) => {
                    const h = 0.12 + (i % 3) * 0.08;
                    pipe(
                      t,
                      [
                        v(c * (r1 + 0.02), y1 - 0.05, s * (r1 + 0.02)),
                        v(c * (r0 + 0.015), y1 - 0.05 - (y1 - y0) * 0.55 - h * 0.4, s * (r0 + 0.015)),
                      ],
                      [0.035, 0.022],
                      5,
                    );
                  },
                  y0 * 2,
                  y0 * 2 + 6.283,
                ),
              { gloss: 1 },
            );
          }
          for (let i = 0; i < 9; i++) {
            const a = i * 0.698 + 0.3;
            const lv = i % 3;
            const [y1, l, r] = [
              [1.08, 0.46, 0.63],
              [1.58, 0.42, 0.42],
              [1.98, 0.32, 0.24],
            ][lv]! as [number, number, number];
            m.move(
              {
                k: 'ride',
                way: [cos(a) * 0.05, -l, sin(a) * 0.05],
                every: 1.1 + lv * 0.2,
                phase: (i * 0.37) % 1,
              },
              () =>
                m.part(
                  'coffee+',
                  (t) => ball(t, cos(a) * r * 0.97, y1 - 0.02, sin(a) * r * 0.97, 0.055, 1.7, 7, 4),
                  { gloss: 1, casts: false },
                ),
            );
          }
          m.move({ k: 'bob', way: [0, 0.06, 0], every: 0.7 }, () =>
            m.part(
              'cocoa',
              (t) => {
                ball(t, 0, 2.08, 0, 0.11, 1.1, 10, 6);
                around(5, (c, s) =>
                  pipe(
                    t,
                    bend([0, 2.1, 0], [c * 0.12, 2.28, s * 0.12], [c * 0.2, 2.06, s * 0.2], 4),
                    [0.035, 0.03, 0.02],
                    5,
                  ),
                );
              },
              { gloss: 1 },
            ),
          );
          // What is floating in it.
          for (let i = 0; i < 5; i++) {
            const a = -2.6 + i * 0.75;
            m.move({ k: 'bob', way: [0, 0.03, 0], every: 1.4 + i * 0.2, phase: i * 0.2 }, () =>
              i % 2
                ? m.part(
                    'snow',
                    (t) =>
                      soft(
                        t,
                        cos(a) * 0.79 - 0.07,
                        cos(a) * 0.79 + 0.07,
                        0.55,
                        0.66,
                        sin(a) * 0.79 - 0.07,
                        sin(a) * 0.79 + 0.07,
                        0.03,
                      ),
                    matt,
                  )
                : strawberry(m, [cos(a) * 0.8, 0.62, sin(a) * 0.8], 0.9),
            );
          }
        },
      );
    });
    m.solidRound(0, 0, 1.0 * k, 2);
    m.place([0.75, 0, -1.5 * k], 'look', 'stand', 160);
  },
});
function strawberry(m: RoomMaker, at: V3, s = 1): void {
  m.at({ at, scale: s }, () => {
    m.part(
      'red',
      (t) => lathe(t, [p(0, -0.09), p(0.05, -0.05), p(0.08, 0.02), p(0.05, 0.06), p(0, 0.065)], 9),
      shiny,
    );
    m.part(
      'leaf',
      (t) =>
        around(5, (c, q) =>
          facing(
            t,
            [
              v(0, 0.085, 0),
              v(c * 0.07 - q * 0.02, 0.06, q * 0.07 + c * 0.02),
              v(c * 0.07 + q * 0.02, 0.06, q * 0.07 - c * 0.02),
            ],
            [0, 1, 0],
          ),
        ),
      flat,
    );
  });
}

/** The tester. It is a very serious spoon. */
export const tester = piece({
  id: 'in_c022_3_tester',
  name: 'Taster with a serious spoon',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1])
          for (const z of [-0.18, 0.18]) pipe(t, [v(s * 0.2, 0, z), v(s * 0.16, 0.62, z * 0.7)], 0.025, 6);
        pipe(t, [v(-0.18, 0.3, -0.16), v(0.18, 0.3, -0.16)], 0.018, 5);
      },
      shiny,
    );
    m.part('plum', (t) => drum(t, 0, 0, 0.6, 0.72, 0.27, 18, 0.05), satin);
    m.toy(
      {
        name: 'taster',
        kind: 'once',
        secs: 4,
        sound: 'glug',
        says: [
          'Hm. …Hmm. …Again.',
          'Notes of chocolate. With a hint of chocolate.',
          'I’ve been at it nine years. I’m not certain yet.',
          'Silence, please. I’m chewing.',
        ],
      },
      () =>
        m.at({ at: [0, 0.72, 0], scale: 1.12 }, () => {
          folk(m, {
            c: 'flamingo',
            belly: 'icing',
            ear: 'small',
            inner: 'coral',
            muzzle: 'salmon',
            nose: 'coral',
            sit: true,
            arms: 'none',
            fat: 1.35,
            nods: { k: 'swing', axis: [1, 0, 0], at: [0, 0.55, 0], by: 0.08, every: 1.6 },
            body: () => {
              m.part(
                'snow',
                (t) =>
                  board(
                    t,
                    [p(-0.15, 0.5), p(0.15, 0.5), p(0.2, 0.2), p(0, 0.1), p(-0.2, 0.2)],
                    -0.3,
                    0.06,
                    0.01,
                  ),
                matt,
              );
              m.part(
                'cocoa',
                (t) => {
                  ball(t, 0.06, 0.3, -0.302, 0.03, 1, 6, 3);
                  ball(t, -0.05, 0.22, -0.302, 0.02, 1, 6, 3);
                },
                shiny,
              );
            },
            head: () => {
              glasses(m, 'gold');
              m.part(
                'cocoa',
                (t) => {
                  ball(t, 0.05, -0.1, -0.24, 0.03, 0.7, 7, 4);
                },
                shiny,
              );
              m.part(
                'ink',
                (t) => {
                  drum(t, 0, 0, 0.19, 0.21, 0.2, 14, 0.006);
                  drum(t, 0, 0, 0.2, 0.4, 0.125, 14, 0.02);
                },
                satin,
              );
              m.part('red', (t) => lathe(t, [p(0.13, 0.215), p(0.13, 0.26)], 14), satin);
            },
          });
          // The spoon, held up to the light.
          m.part(
            'flamingo',
            (t) => {
              pipe(
                t,
                bend([0.22, 0.42, -0.02], [0.4, 0.36, -0.14], [0.36, 0.6, -0.26], 4),
                [0.075, 0.06, 0.055],
                8,
              );
              pipe(
                t,
                bend([-0.22, 0.42, -0.02], [-0.36, 0.25, -0.1], [-0.16, 0.24, -0.29], 4),
                [0.075, 0.06, 0.05],
                8,
              );
            },
            { gloss: 0.12 },
          );
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0.36, 0.6, -0.26], by: 0.2, every: 1.6 }, () => {
            m.part(
              'chrome',
              (t) => {
                pipe(t, [v(0.36, 0.42, -0.24), v(0.36, 0.98, -0.3)], [0.018, 0.014], 6);
                ball(t, 0.36, 1.1, -0.31, 0.12, 1.25, 12, 6);
              },
              shiny,
            );
            m.part('cocoa', (t) => ball(t, 0.36, 1.1, -0.34, 0.102, 1.25, 11, 5), shiny);
          });
        }),
    );
    m.solidRound(0, 0, 0.3, 1.6);
  },
});

/** The counter. Somebody has had the corner of it. */
export const counter = piece({
  id: 'in_c022_3_counter',
  name: 'Counter with a bite out',
  shelf: 'shop',
  zero: 'middle',
  params: { w: size('Width', 2.6, 1.8, 4, 0.1) },
  build(o, m) {
    const w2 = o.w / 2;
    m.part(
      'cocoa',
      (t) => {
        soft(t, -w2, w2, 0, 0.8, -0.32, 0.34, 0.03);
      },
      { gloss: 0.6 },
    );
    // Squares down its front.
    m.part(
      'coffee',
      (t) => {
        const n = Math.round(o.w / 0.43);
        for (let i = 0; i < n; i++)
          for (let j = 0; j < 2; j++)
            square(t, (i + 0.5 - n / 2) * (o.w / n), 0.21 + j * 0.39, o.w / n, 0.39, -0.32, 0.05);
      },
      { gloss: 0.7, crease: 0 },
    );
    // The slab on it, bitten at the corner (at −x, by the street).
    const bite: P2[] = Array.from({ length: 9 }, (_, i) => {
      const a = 1.5708 - (i / 8) * 1.75;
      const r = 0.42 + (i % 2 ? 0.06 : -0.02);
      return p(-w2 - 0.02 + cos(a) * r, -0.4 + sin(a) * r);
    });
    const ring: P2[] = [
      ...bite,
      p(w2 + 0.06, -0.4),
      p(w2 + 0.06, 0.42),
      p(-w2 - 0.06, 0.42),
      p(-w2 - 0.06, bite[0]![1]),
    ];
    const slab = (t: Tris, y0: number, y1: number) => {
      facing(
        t,
        [p(w2 + 0.06, 0.42), p(-w2 - 0.06, 0.42)]
          .map(([x, z]) => v(x, y1, z))
          .concat([v(-w2 - 0.06, y1, bite[0]![1]), v(bite[0]![0], y1, bite[0]![1])]),
        [0, 1, 0],
      );
      const far = v(w2 + 0.06, y1, 0.42);
      for (let i = 0; i < 9; i++) {
        const [a, b] = [ring[i]!, ring[i + 1]!];
        facing(t, [v(a[0], y1, a[1]), v(b[0], y1, b[1]), far], [0, 1, 0]);
      }
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length]!;
        const [ex, ez] = [b[0] - a[0], b[1] - a[1]];
        const n: V3 = [ez, 0, -ex];
        facing(t, [v(a[0], y0, a[1]), v(b[0], y0, b[1]), v(b[0], y1, b[1]), v(a[0], y1, a[1])], n);
      });
    };
    m.part('cream2', (t) => slab(t, 0.8, 0.9), { gloss: 0.8, crease: 0 });
    m.part('coffee', (t) => slab(t, 0.9, 0.97), { gloss: 0.8, crease: 0 });
    m.toy(
      {
        name: 'bitten counter',
        kind: 'once',
        secs: 1.4,
        sound: 'thump',
        says: [
          'It wasn’t me. Burp.',
          'We used to have a longer counter.',
          'Dental records are being checked.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [-0.1, 0.04, -0.12], time: 0.2 }, () =>
          m.part(
            'cocoa',
            (t) => {
              for (let i = 0; i < 7; i++) {
                const [x, z, s] = [
                  -w2 + speck(i, 2) * 0.42 - 0.1,
                  -0.44 - speck(i, 4) * 0.22,
                  0.03 + speck(i, 6) * 0.035,
                ];
                soft(t, x - s, x + s, 0.0, s * 1.4, z - s, z + s, 0.012);
              }
            },
            { gloss: 0.6 },
          ),
        ),
    );
    m.at({ at: [w2 - 0.4, 0.97, 0.02] }, () =>
      tillOn(m, 'gold', ['Ker-ching! That’s one gold coin. Unwrapped.', 'The change is chocolate too.']),
    );
    // The mouse, on three coins, and what it owes.
    m.at({ at: [-0.05, 0.97, -0.08] }, () => {
      m.part(
        'gold',
        (t) => {
          for (let i = 0; i < 3; i++)
            drum(t, (i % 2) * 0.012, 0, i * 0.035, i * 0.035 + 0.032, 0.1, 14, 0.008);
        },
        shiny,
      );
      m.toy(
        {
          name: 'mouse',
          kind: 'once',
          secs: 2,
          sound: 'squeak',
          says: [
            'Put it on my tab. Put my tab on my tab.',
            'She’s good for it. She’s been good for it since spring.',
            'The usual, please. The big usual.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.1, 0], by: 0.12, every: 0.4 }, () =>
            m.at({ at: [0, 0.105, 0], scale: 1.35, deg: 200 }, () => {
              mouse(m, 'mist', 1);
              m.part('cocoa', (t) => soft(t, -0.05, 0.05, 0.08, 0.15, -0.14, -0.09, 0.01), shiny);
            }),
          ),
      );
      m.at({ at: [-0.42, 0, 0.06], deg: 8, lean: -12 }, () => {
        m.part(
          'oak',
          (t) => board(t, [p(-0.21, 0), p(0.21, 0), p(0.21, 0.42), p(-0.21, 0.42)], -0.02, 0.03, 0.008),
          satin,
        );
        m.part(
          'ink',
          (t) => board(t, [p(-0.18, 0.03), p(0.18, 0.03), p(0.18, 0.39), p(-0.18, 0.39)], -0.026, 0.01),
          flat,
        );
        m.part(
          'snow',
          (t) => {
            for (let j = 0; j < 3; j++)
              for (let i = 0; i < 5; i++) {
                const [x, y] = [-0.13 + i * 0.05 + (j === 2 ? 0.02 : 0), 0.07 + j * 0.11];
                if (i < 4) soft(t, x, x + 0.012, y, y + 0.08, -0.03, -0.024, 0.001);
                else pipe(t, [v(-0.14, y + 0.015, -0.03), v(0.05, y + 0.065, -0.03)], 0.006, 4);
              }
          },
          flat,
        );
      });
    });
    m.solid(-w2, w2, -0.36, 0.38, 0.97);
    m.place([0.35, 0, 0.82], 'serve', 'serve', 0);
    m.place([0.55, 0, -0.98], 'shop', 'stand', 180);
  },
});

/** A box of chocolates, open: the sort with a map. One has gone, and there is room. */
export const box = piece({
  id: 'in_c022_3_box',
  name: 'Box of chocolates to sit in',
  shelf: 'seats',
  zero: 'middle',
  params: { free: count('Which is gone', 1, 0, 5) },
  build(o, m) {
    m.part(
      'teal',
      (t) => {
        soft(t, -1.02, 1.02, 0, 0.3, -0.72, 0.72, 0.03);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        soft(t, -1.04, 1.04, 0.24, 0.29, -0.74, 0.74, 0.012);
      },
      shiny,
    );
    m.part(
      'snow',
      (t) =>
        facing(
          t,
          [v(-0.98, 0.304, -0.68), v(0.98, 0.304, -0.68), v(0.98, 0.304, 0.68), v(-0.98, 0.304, 0.68)],
          [0, 1, 0],
        ),
      flat,
    );
    const cs = ['cocoa', 'coffee', 'cream2', 'coffee+', 'cocoa', 'coffee'];
    for (let i = 0; i < 6; i++) {
      const [x, z] = [((i % 3) - 1) * 0.65, i < 3 ? -0.33 : 0.33];
      // The paper cup, pleated.
      m.part(
        i % 2 ? 'plum' : 'tomato',
        (t) => {
          const n = 20;
          for (let k = 0; k < n; k++) {
            const [a, b] = [(k / n) * 6.28318, ((k + 1) / n) * 6.28318];
            const [ra, rb] = [k % 2 ? 0.33 : 0.29, k % 2 ? 0.29 : 0.33];
            facing2(t, [
              v(x + cos(a) * 0.24, 0.3, z + sin(a) * 0.24),
              v(x + cos(b) * 0.24, 0.3, z + sin(b) * 0.24),
              v(x + cos(b) * rb, 0.47, z + sin(b) * rb),
              v(x + cos(a) * ra, 0.47, z + sin(a) * ra),
            ]);
          }
        },
        { gloss: 0.3, crease: 0 },
      );
      if (i === o.free) {
        m.part('butter', (t) => disc(t, x, 0.36, z, 0.25, 14), flat);
        continue;
      }
      const make = () =>
        m.at({ at: [x, 0.32, z] }, () => {
          const c = cs[i]!;
          if (i === 0 || i === 5) {
            m.part(c, (t) => ball(t, 0, 0.17, 0, 0.24, 0.95, 14, 8), { gloss: 1 });
            m.part(
              'butter',
              (t) => {
                for (let k = 0; k < 3; k++)
                  pipe(
                    t,
                    bend(
                      [-0.18, 0.28, -0.1 + k * 0.1],
                      [0, 0.46 - Math.abs(k - 1) * 0.02, -0.12 + k * 0.12],
                      [0.18, 0.28, -0.1 + k * 0.1],
                      4,
                    ),
                    0.018,
                    4,
                  );
              },
              shiny,
            );
          } else if (i === 1 || i === 4) {
            m.part(
              c,
              (t) => {
                const q = heart(0.44, 0, 0, 7);
                const n = q.length;
                for (let k = 0; k < n; k++) {
                  const [a, b] = [q[k]!, q[(k + 1) % n]!];
                  facing(
                    t,
                    [v(a[0], 0, a[1]), v(b[0], 0, b[1]), v(b[0], 0.27, b[1]), v(a[0], 0.27, a[1])],
                    [a[0] + b[0], 0, a[1] + b[1]],
                  );
                  facing(
                    t,
                    [
                      v(a[0], 0.27, a[1]),
                      v(b[0], 0.27, b[1]),
                      v(b[0] * 0.86, 0.32, b[1] * 0.86),
                      v(a[0] * 0.86, 0.32, a[1] * 0.86),
                    ],
                    [a[0], 0.2, a[1]],
                  );
                  facing(
                    t,
                    [v(0, 0.32, 0), v(a[0] * 0.86, 0.32, a[1] * 0.86), v(b[0] * 0.86, 0.32, b[1] * 0.86)],
                    [0, 1, 0],
                  );
                }
              },
              { gloss: 1 },
            );
          } else if (i === 2) {
            m.part(
              c,
              (t) => {
                for (let k = 0; k < 4; k++)
                  lathe(
                    t,
                    [
                      p(0.23 - k * 0.055, k * 0.085),
                      p(0.25 - k * 0.055, k * 0.085 + 0.045),
                      p(0.2 - k * 0.055, k * 0.085 + 0.09),
                    ],
                    14,
                  );
                ball(t, 0, 0.36, 0, 0.05, 1.3, 7, 4);
              },
              { gloss: 1 },
            );
          } else {
            m.part(c, (t) => soft(t, -0.21, 0.21, 0, 0.29, -0.21, 0.21, 0.05), { gloss: 1 });
            m.part('crust', (t) => ball(t, 0, 0.31, 0, 0.09, 0.8, 9, 5), satin);
          }
        });
      if (i === 0)
        m.toy(
          {
            name: 'coffee cream',
            kind: 'once',
            secs: 1.6,
            sound: 'pop',
            says: [
              'Nobody picks me.',
              'I’m a coffee cream. It’s all right. I’m used to it.',
              'I’ll still be here at New Year.',
            ],
          },
          () =>
            m.move({ k: 'open', way: [0, 0.18, 0], time: 0.2 }, () => {
              make();
              m.at({ at: [x, 0.32, z] }, () => {
                m.part(
                  'snow',
                  (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.08, 0.2, -0.215, 0.045, 1.1, 8, 5);
                  },
                  satin,
                );
                m.part(
                  'ink',
                  (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.08, 0.195, -0.255, 0.022, 1, 7, 4);
                    pipe(
                      t,
                      bend([-0.05, 0.09, -0.225], [0, 0.125, -0.235], [0.05, 0.09, -0.225], 4),
                      0.01,
                      4,
                    );
                  },
                  shiny,
                );
              });
            }),
        );
      else make();
    }
    const [x, z] = [((o.free % 3) - 1) * 0.65, o.free < 3 ? -0.33 : 0.33];
    m.solid(-1.02, 1.02, -0.72, 0.72, 0.34);
    m.place([x, 0.38, z], 'rest', 'sit', 0);
  },
});

/** The rabbit. Somebody has had one of his ears. */
export const rabbit = piece({
  id: 'in_c022_3_rabbit',
  name: 'Chocolate rabbit, one ear',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'gold',
      (t) => {
        drum(t, 0, 0, 0, 0.14, 0.46, 22, 0.03);
      },
      shiny,
    );
    m.toy(
      {
        name: 'chocolate rabbit',
        kind: 'once',
        secs: 2.6,
        sound: 'boing',
        says: ['Pardon?', 'Other side, dear. Other side.', 'What? No, it’s Thursday.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.14, 0], by: 0.09, every: 0.6 }, () =>
          m.at({ at: [0, 0.14, 0], scale: 1.45 }, () => {
            folk(m, {
              c: 'coffee',
              belly: 'coffee+',
              ear: 'none',
              muzzle: 'coffee+',
              nose: 'cocoa',
              arms: 'front',
              tail: 'puff',
              body: () => m.at({ at: [0, 0.52, -0.16] }, () => bow(m, 'tomato', 0.34, 0.5)),
              // One left; and where the other was, with teeth marks.
              head: () => {
                m.part(
                  'cocoa',
                  (t) => {
                    pipe(t, [v(-0.08, 0.14, 0), v(-0.1, 0.25, 0)], [0.055, 0.06], 9);
                    around(5, (c, q) => ball(t, -0.1 + c * 0.04, 0.25, q * 0.035, 0.022, 0.8, 5, 3));
                  },
                  satin,
                );
                m.part(
                  'coffee',
                  (t) =>
                    pipe(
                      t,
                      [v(0.07, 0.14, 0), v(0.09, 0.34, 0), v(0.1, 0.52, 0.01), v(0.1, 0.62, 0.02)],
                      [0.055, 0.075, 0.066, 0.03],
                      9,
                    ),
                  satin,
                );
                m.part('coffee+', (t) => soft(t, 0.062, 0.122, 0.24, 0.5, -0.086, -0.055, 0.02), matt);
              },
            });
          }),
        ),
    );
    m.place([0.35, 0, -0.95], 'look', 'stand', 170);
  },
});

/** Truffles, by the pyramid, in glass bells and on gold stands. */
export const truffles = piece({
  id: 'in_c022_3_truffles',
  name: 'Table of truffles',
  shelf: 'shop',
  zero: 'back',
  params: { w: size('Width', 2, 1.2, 3, 0.1) },
  build(o, m) {
    const w2 = o.w / 2;
    m.part(
      'icing',
      (t) => {
        soft(t, -w2, w2, 0, 0.72, -0.62, -0.08, 0.04);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        soft(t, -w2 - 0.04, w2 + 0.04, 0.7, 0.78, -0.68, -0.05, 0.02);
        for (let i = 0; i < 5; i++) ball(t, (i / 4 - 0.5) * (o.w - 0.3), 0.36, -0.62, 0.05, 1, 7, 4);
      },
      shiny,
    );
    const n = Math.max(2, Math.floor(o.w / 0.62));
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5 - n / 2) * (o.w / n);
      const [a, b] = [
        ['cocoa', 'butter'],
        ['tomato', 'icing'],
        ['cream2', 'cocoa'],
        ['coffee', 'gold'],
      ][i % 4]! as [string, string];
      m.part(
        'snow',
        (t) => {
          lathe(
            t,
            [p(0.1, 0.78), p(0.04, 0.82), p(0.04, 0.9), p(0.26, 0.93), p(0.27, 0.96), p(0, 0.96)],
            16,
            x,
            -0.36,
          );
        },
        shiny,
      );
      const tier = (t: Tris, odd: number) => {
        let k = 0;
        for (const [y, q, r] of [
          [1.02, 5, 0.17],
          [1.12, 4, 0.115],
          [1.21, 1, 0],
        ] as const)
          around(
            q,
            (c, s) => {
              if (k++ % 2 === odd) ball(t, x + c * r, y, -0.36 + s * r, 0.07, 1, 8, 5);
            },
            y * 9,
            y * 9 + 6.283,
          );
      };
      m.part(a, (t) => tier(t, 0), { gloss: 0.8 });
      m.part(b, (t) => tier(t, 1), { gloss: 0.8 });
    }
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C022-3',
  name: 'Chocolatier',
  w: 8,
  d: 6.4,
  h: 3.6,
  floor: 'check',
  paper: 'plain',
  paint: {
    floor: 'icing',
    floor2: 'flamingo',
    wall: 'cocoa',
    wall2: 'cocoa',
    trim: 'gold',
    one: 'plum',
    two: 'tomato',
    three: 'sunflower',
    wood: 'walnut',
    metal: 'gold',
  },
  says: [
    'Just the one. …Just the one box.',
    'Don’t lean on the walls. Well. Lean, and then lick.',
    'It’s for my gran. She doesn’t know about it. She needn’t.',
    'Is it dark? It’s so dark it’s got its own cat.',
    'In summer we shut. In summer we’re soup.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.6, h: 2.6, glass: true, c: 'plum' },
    { kind: 'window', wall: 'front', along: -2.35, w: 1.9, h: 2, up: 0.6, c: 'sunflower' },
    { kind: 'window', wall: 'front', along: 2.35, w: 1.9, h: 2, up: 0.6, c: 'sunflower' },
    { kind: 'window', wall: 'left', along: 0, w: 1.3, h: 1.5, up: 1.3, c: 'sunflower' },
  ],
  pieces: [
    { p: 'in_c022_3_bar', wall: ['back', 0], o: { w: 7.95, h: 3.55, foil: 0.7, gone: 27 } },
    { p: 'in_c022_3_bar', wall: ['right', 0], o: { w: 6.35, h: 3.55, foil: 0.7 } },
    {
      p: 'in_c022_3_bar',
      wall: ['left', 0],
      o: { w: 6.35, h: 3.55, foil: 0.7, clear0: -0.75, clear1: 0.75 },
    },
    { p: 'in_c022_3_fountain', at: [-0.75, 0, 0.65], o: { r: 1.05 } },
    { p: 'in_c022_3_tester', at: [-2.35, 0, 1.35], deg: -40 },
    { p: 'in_c022_3_counter', at: [2.2, 0, 1.35], deg: -12, o: { w: 2.5 } },
    { p: 'in_c022_3_box', at: [2.6, 0, -1.7], deg: -24, o: { free: 1 } },
    { p: 'in_c022_3_rabbit', at: [-2.9, 0, -1.55], deg: 28 },
    { p: 'in_c022_3_truffles', wall: ['right', 0.15], o: { w: 1.9 } },
    { p: 'in_pendant', at: [2.1, 0, 0.6], o: { kind: 'ball', skin: 'flamingo', drop: 0.7 } },
    { p: 'in_pendant', at: [-2.3, 0, 0.1], o: { kind: 'ball', skin: 'flamingo', drop: 0.7 } },
    { p: 'in_pendant', at: [-0.3, 0, -1.6], o: { kind: 'ball', skin: 'flamingo', drop: 0.7 } },
  ],
};
export default room;
