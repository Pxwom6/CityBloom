import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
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
import { disc, flat, folk, glasses, hat, matt, satin, shiny, smile, TAU } from './_towers';

/** The zipped-up tower: tailors. The back wall does up. Undo it. */

const STITCH = 'cream2';
/** Running stitches along x at height y, on a wall at depth z. */
const stitches = (t: Tris, x0: number, x1: number, y: number, z: number): void => {
  for (let x = x0; x < x1 - 0.08; x += 0.17) box(t, x, x + 0.1, y - 0.014, y + 0.014, z - 0.01, z, ['z+']);
};

/** The wall, and what the wall is a coat for. */
export const zip = piece({
  id: 'in_c212_4_zip',
  name: 'Wall with a zip',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: {
    w: size('Width', 10.8, 6, 13.6, 0.1),
    h: size('Height', 3.6, 3, 5, 0.05),
    d: size('Depth', 1.5, 1, 2, 0.1),
    skin: skin('dusk'),
  },
  build(o, m) {
    const [x, h, d] = [o.w / 2, o.h, o.d];
    const half = 1.65; // of the way in
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) box(t, s > 0 ? half : -x, s > 0 ? x : -half, 0, h, -d - 0.08, -d);
        box(t, -x, x, h - 0.08, h, -d - 0.08, 0);
        box(t, -half, half, h - 0.42, h - 0.08, -d - 0.02, -d + 0.06);
      },
      matt,
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        for (const s of [-1, 1])
          for (let i = 1; i < 7; i++) {
            const a = s * (half + i * 0.6);
            if (Math.abs(a) < x - 0.1)
              box(t, a - 0.012, a + 0.012, 0.1, h - 0.1, -d - 0.086, -d - 0.08, ['z+']);
          }
      },
      flat,
    );
    m.part(
      STITCH,
      (t) => {
        for (const s of [-1, 1])
          for (const y of [0.16, h - 0.16])
            stitches(t, s > 0 ? half + 0.05 : -x + 0.05, s > 0 ? x : -half, y, -d - 0.08);
      },
      flat,
    );
    // Two pockets, for ordinary things, and one label, sticking out.
    for (const [a, c] of [
      [-half - 1.9, 'tomato'],
      [half + 1.9, 'sunflower'],
    ] as const) {
      m.part(
        `${o.skin}+`,
        (t) =>
          board(
            t,
            [p(a - 0.6, 1.05), p(a + 0.6, 1.05), p(a + 0.6, 0.45), p(a, 0.25), p(a - 0.6, 0.45)],
            -d - 0.15,
            0.07,
            0.015,
          ),
        matt,
      );
      m.part(STITCH, (t) => stitches(t, a - 0.52, a + 0.55, 0.95, -d - 0.15), flat);
      m.part(
        c,
        (t) => {
          board(
            t,
            [p(a - 0.3, 1.04), p(a - 0.15, 1.3), p(a - 0.02, 1.12), p(a + 0.12, 1.36), p(a + 0.3, 1.04)],
            -d - 0.12,
            0.03,
            0.008,
          );
        },
        satin,
      );
    }
    // ---- outside, where it is always a quarter past two in the afternoon
    m.part(
      'screen',
      (t) => {
        facing(
          t,
          [
            v(-half - 0.6, 0.9, -0.03),
            v(half + 0.6, 0.9, -0.03),
            v(half + 0.6, h - 0.1, -0.03),
            v(-half - 0.6, h - 0.1, -0.03),
          ],
          [0, 0, -1],
        );
      },
      { glow: 0.75, casts: false },
    );
    m.part('blue', (t) => box(t, -half - 0.6, half + 0.6, 0.3, 1.32, -0.24, -0.06, ['z+']), {
      gloss: 1,
      glow: 0.25,
      casts: false,
    });
    m.move({ k: 'bob', way: [0.2, 0.03, 0], every: 4 }, () =>
      m.part(
        'lagoon',
        (t) => {
          for (let i = 0; i < 11; i++) board(t, round(8, 0.2, -half - 0.3 + i * 0.36, 0.98), -0.34, 0.06);
          box(t, -half - 0.4, half + 0.4, 0.3, 0.98, -0.34, -0.28, ['z+']);
        },
        { gloss: 1, glow: 0.2, casts: false },
      ),
    );
    m.part(
      'cream2',
      (t) => {
        facing(
          t,
          [
            v(-half - 0.5, 0.01, -d + 0.02),
            v(half + 0.5, 0.01, -d + 0.02),
            v(half + 0.5, 0.78, -0.4),
            v(-half - 0.5, 0.78, -0.4),
          ],
          [0, 1, -0.5],
        );
      },
      { ...matt, glow: 0.15 },
    );
    m.part(
      'snow',
      (t) => {
        cloudAt(t, 0.95, 2.2, -0.26, 0.8);
        cloudAt(t, -0.75, 2.5, -0.26, 0.6);
      },
      { glow: 0.6, casts: false },
    );
    m.part(
      'neonyellow',
      (t) => {
        board(t, round(20, 0.34, -0.05, 2.12), -0.1, 0.04);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU;
          pipe(
            t,
            [
              v(-0.05 + cos(a) * 0.42, 2.12 + sin(a) * 0.42, -0.08),
              v(-0.05 + cos(a) * 0.62, 2.12 + sin(a) * 0.62, -0.08),
            ],
            [0.05, 0.008],
            5,
          );
        }
      },
      { glow: 1, casts: false },
    );
    // A palm, a parasol, a ball, and a crab who has been waving since he heard the zip.
    m.part(
      'larch',
      (t) =>
        pipe(
          t,
          bend([1.3, 0.35, -0.65], [1.05, 1.2, -0.65], [1.22, 2.0, -0.7], 6),
          [0.1, 0.085, 0.07, 0.06],
          8,
        ),
      matt,
    );
    m.part(
      'leaf',
      (t) => {
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * TAU;
          pipe(
            t,
            bend(
              [1.22, 2.0, -0.7],
              [1.22 + cos(a) * 0.4, 2.36, -0.7 + sin(a) * 0.28],
              [1.22 + cos(a) * 0.75, 1.86, -0.7 + sin(a) * 0.48],
              5,
            ),
            [0.03, 0.075, 0.085, 0.06, 0.008],
            6,
          );
        }
      },
      matt,
    );
    m.part(
      'choc',
      (t) => {
        for (const [a, b] of [
          [1.14, -0.78],
          [1.3, -0.8],
        ] as const)
          ball(t, a, 1.92, b, 0.075, 1, 8, 5);
      },
      satin,
    );
    for (const k of [0, 1])
      m.part(
        k ? 'snow' : 'coral',
        (t) => {
          for (let i = k; i < 10; i += 2) {
            const at = (e: number, r: number, y: number): V3 =>
              v(-1.02 + cos((e / 10) * TAU) * r, y, -0.75 + sin((e / 10) * TAU) * r * 0.8);
            facing(
              t,
              [at(i, 0.62, 1.5), at(i + 1, 0.62, 1.5), at(i + 1, 0.3, 1.72), at(i, 0.3, 1.72)],
              [0, 1, 0],
            );
            facing(t, [at(i, 0.3, 1.72), at(i + 1, 0.3, 1.72), v(-1.02, 1.8, -0.75)], [0, 1, 0]);
          }
        },
        { gloss: 0.3, crease: 20 },
      );
    m.part('chrome', (t) => pipe(t, [v(-1.02, 0.4, -0.75), v(-1.02, 1.86, -0.75)], 0.022, 6), shiny);
    // ---- the leaves of it, and the zip
    m.toy(
      {
        name: 'the zip',
        sound: 'slide',
        says: [
          'Zzzzzzip. Oh! Is it Tuesday already?',
          'It’s only the lining. Do put your hat on.',
          'We found it when we let the wall out.',
          'Do it up again, there’s sand getting in the trousers.',
        ],
      },
      () => {
        for (const s of [-1, 1])
          m.move({ k: 'open', axis: [0, 0, 1], at: [0, 0.1, 0], by: -s * 0.54 }, () => {
            m.part(
              o.skin,
              (t) => {
                box(
                  t,
                  s > 0 ? 0.03 : -half - 0.12,
                  s > 0 ? half + 0.12 : -0.03,
                  0,
                  h - 0.12,
                  -d - 0.02,
                  -d + 0.03,
                );
              },
              matt,
            );
            m.part(
              'ink',
              (t) => {
                box(t, s > 0 ? 0.03 : -0.2, s > 0 ? 0.2 : -0.03, 0.02, h - 0.14, -d - 0.035, -d - 0.02, [
                  'z+',
                ]);
              },
              matt,
            );
            m.part(
              STITCH,
              (t) => {
                for (let y = 0.1; y < h - 0.3; y += 0.17)
                  box(t, s * 0.25 - 0.014, s * 0.25 + 0.014, y, y + 0.1, -d - 0.032, -d - 0.02, ['z+']);
              },
              flat,
            );
            m.part(
              'gold',
              (t) => {
                for (let y = 0.08 + (s > 0 ? 0 : 0.055); y < h - 0.2; y += 0.11)
                  soft(
                    t,
                    s > 0 ? -0.035 : -0.12,
                    s > 0 ? 0.12 : 0.035,
                    y - 0.024,
                    y + 0.024,
                    -d - 0.085,
                    -d - 0.02,
                    0.008,
                  );
              },
              shiny,
            );
          });
        m.move({ k: 'open', way: [0, -h + 1.15, 0] }, () => {
          m.part(
            'gold',
            (t) => {
              soft(t, -0.17, 0.17, h - 0.62, h - 0.26, -d - 0.16, -d - 0.05, 0.05);
            },
            shiny,
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, h - 0.45, 0], by: 0.12, every: 1.3 }, () =>
            m.part(
              'gold',
              (t) => {
                pipe(
                  t,
                  [
                    v(0, h - 0.42, -d - 0.18),
                    v(0.07, h - 0.62, -d - 0.19),
                    v(0.13, h - 1.02, -d - 0.19),
                    v(0, h - 1.12, -d - 0.19),
                    v(-0.13, h - 1.02, -d - 0.19),
                    v(-0.07, h - 0.62, -d - 0.19),
                    v(0, h - 0.42, -d - 0.18),
                  ],
                  0.032,
                  6,
                );
              },
              shiny,
            ),
          );
        });
        m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.5 }, () => {
          m.at({ at: [0.18, 0.42, -0.98] }, () => {
            m.part(
              'poppy',
              (t) => {
                ball(t, 0, 0.16, 0, 0.25, 0.68, 14, 7);
                for (const s of [-1, 1]) {
                  for (const k of [0, 1, 2])
                    pipe(
                      t,
                      [
                        v(s * 0.2, 0.12, -0.05 + k * 0.07),
                        v(s * 0.33, 0.16, -0.07 + k * 0.08),
                        v(s * 0.36, 0, -0.08 + k * 0.09),
                      ],
                      [0.026, 0.024, 0.01],
                      5,
                    );
                  pipe(t, [v(s * 0.08, 0.28, -0.1), v(s * 0.09, 0.42, -0.12)], 0.018, 5);
                }
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.09, 0.45, -0.13, 0.055, 1, 8, 5);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.088, 0.45, -0.175, 0.026, 1, 6, 4);
                smile(t, 0, 0.17, -0.245, 0.14, 0.011);
              },
              shiny,
            );
            for (const s of [-1, 1])
              m.move({ k: 'swing', axis: [0, 0, 1], at: [s * 0.22, 0.2, 0], by: 0.45, every: 0.5 }, () =>
                m.part(
                  'poppy',
                  (t) => {
                    pipe(t, [v(s * 0.2, 0.2, -0.08), v(s * 0.36, 0.38, -0.12)], 0.034, 6);
                    ball(t, s * 0.4, 0.5, -0.13, 0.1, 1.1, 9, 5);
                    pipe(t, [v(s * 0.42, 0.55, -0.13), v(s * 0.36, 0.7, -0.13)], [0.05, 0.008], 5);
                    pipe(t, [v(s * 0.46, 0.55, -0.13), v(s * 0.52, 0.68, -0.13)], [0.045, 0.008], 5);
                  },
                  shiny,
                ),
              );
          });
        });
        m.lamp([0, 1.7, -d - 0.7], 'sunflower', 2.6, 8);
      },
    );
    m.solid(-x, x, -d - 0.1, 0, h);
    m.place([0.9, 0, -d - 1.1], 'watch', 'stand', 190);
  },
});
/** Puffs, on a sky. */
function cloudAt(t: Tris, x: number, y: number, z: number, s: number): void {
  for (const [a, b, r] of [
    [-0.3, 0.02, 0.17],
    [0, 0.1, 0.25],
    [0.3, 0.02, 0.18],
  ] as const)
    ball(t, x + a * s, y + b * s, z, r * s, 0.8, 9, 5);
}

/** A suit for a snake. There's nowhere to put the sleeves; there's nowhere to stop. */
export const snake = piece({
  id: 'in_c212_4_snake',
  name: 'Snake, being fitted',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('meadow'), suit: skin('plum', 'The suit') },
  build(o, m) {
    m.part(
      'oak',
      (t) => {
        drum(t, 0, 0, 0, 0.3, 0.72, 24, 0.04);
      },
      { gloss: 0.7 },
    );
    m.part(
      'tomato',
      (t) => {
        drum(t, 0, 0, 0.3, 0.325, 0.66, 24, 0.008);
      },
      matt,
    );
    m.toy(
      {
        name: 'the customer',
        kind: 'once',
        secs: 3,
        sound: 'swish',
        says: [
          'Sssuits me, sssir.',
          'And which leg does sir… ah.',
          'Two hundred and six buttons. He does them up himself. Somehow.',
          'It’s all inside leg.',
          'Any longer and it’s a carpet.',
        ],
      },
      () => {
        const way: V3[] = [
          v(-0.5, 0.42, 0.2),
          v(-0.1, 0.42, 0.52),
          v(0.42, 0.43, 0.3),
          v(0.46, 0.45, -0.18),
          v(0.08, 0.5, -0.4),
          v(-0.3, 0.62, -0.2),
          v(-0.26, 0.92, 0.08),
          v(0.08, 1.2, 0.12),
          v(0.2, 1.52, 0.0),
          v(0.02, 1.8, -0.1),
        ];
        const line: V3[] = [];
        for (let i = 0; i + 1 < way.length; i++) {
          const [a, b, c, e] = [
            way[Math.max(0, i - 1)]!,
            way[i]!,
            way[i + 1]!,
            way[Math.min(way.length - 1, i + 2)]!,
          ];
          for (let k = 0; k < 4; k++) {
            const u = k / 4;
            const q = (n: number) =>
              0.5 *
              (2 * b[n]! +
                (c[n]! - a[n]!) * u +
                (2 * a[n]! - 5 * b[n]! + 4 * c[n]! - e[n]!) * u * u +
                (3 * b[n]! - a[n]! - 3 * c[n]! + e[n]!) * u * u * u);
            line.push(v(q(0), q(1), q(2)));
          }
        }
        line.push(way[way.length - 1]!);
        m.part(o.suit, (t) => pipe(t, line.slice(3, 33), 0.135, 10), { gloss: 0.1 });
        m.part(
          'snow',
          (t) => {
            for (let i = 4; i < 32; i += 1) {
              const [a, b] = [line[i]!, line[i + 1]!];
              pipe(t, [v(a[0], a[1] + 0.055, a[2] - 0.128), v(b[0], b[1] + 0.055, b[2] - 0.128)], 0.008, 3);
            }
          },
          flat,
        );
        m.part(
          'gold',
          (t) => {
            for (let i = 5; i < 33; i += 2) {
              const a = line[i]!;
              ball(t, a[0], a[1], a[2] - 0.14, 0.026, 1, 6, 3);
            }
          },
          shiny,
        );
        m.part(
          o.skin,
          (t) =>
            pipe(
              t,
              [v(-0.78, 0.36, -0.06), v(-0.66, 0.38, 0.08), line[1]!, line[4]!],
              [0.012, 0.06, 0.09, 0.11],
              8,
            ),
          { gloss: 0.7 },
        );
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0.1, 0, 0], by: 0.35, every: 1.5 }, () => {
          m.part(
            o.skin,
            (t) => {
              pipe(t, [line[32]!, line[34]!, line[36]!], [0.115, 0.11, 0.13], 9);
              ball(t, 0.0, 1.92, -0.16, 0.2, 0.82, 13, 8);
              ball(t, 0, 1.88, -0.32, 0.135, 0.7, 11, 6);
            },
            { gloss: 0.7 },
          );
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.1, 2.02, -0.26, 0.062, 1, 9, 5);
              board(t, [p(-0.13, 1.72), p(0.17, 1.72), p(0.02, 1.5)], -0.26, 0.05, 0.01);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.1, 2.02, -0.31, 0.028, 1.3, 7, 4);
              smile(t, 0, 1.87, -0.45, 0.17, 0.01);
            },
            shiny,
          );
          m.part(
            'tomato',
            (t) => {
              pipe(t, [v(0, 1.84, -0.44), v(0, 1.8, -0.58)], 0.012, 4);
              pipe(t, [v(0.03, 1.77, -0.63), v(0, 1.8, -0.57), v(-0.03, 1.77, -0.63)], 0.009, 4);
              board(
                t,
                [p(-0.02, 1.68), p(0.06, 1.68), p(0.08, 1.36), p(0.02, 1.28), p(-0.04, 1.36)],
                -0.3,
                0.04,
                0.01,
              );
            },
            satin,
          );
          m.at({ at: [0, 1.93, -0.14] }, () => hat(m, 'plum', 'sunflower', 0.13, 0.22, 0.24, 0.14));
        });
      },
    );
    m.solidRound(0, 0, 0.75, 2);
  },
});

/** He is the pin cushion. It was his idea. */
export const tailor = piece({
  id: 'in_c212_4_tailor',
  name: 'Hedgehog, with the pins',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.35, 0.8, 1.8, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'the tailor',
        kind: 'once',
        secs: 2.6,
        sound: 'pop',
        says: [
          'Pins? I’ve got them on me.',
          'Don’t pat him on the back.',
          'He’s very sharp. All over.',
          'Hold still, sir. Hold— well, hold part of you still.',
        ],
      },
      () =>
        m.at({ scale: o.s }, () =>
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.45 }, () => {
            folk(m, {
              c: 'biscuit',
              belly: 'cream2',
              ear: 'small',
              muzzle: 'biscuit',
              arms: 'front',
              fat: 1.1,
              head: () => glasses(m, 'gold'),
              body: () => {
                m.part(
                  'umber',
                  (t) => {
                    ball(t, 0, 0.33, 0.08, 0.245, 1.12, 13, 8);
                    ball(t, 0, 0.72, 0.05, 0.215, 0.98, 12, 7);
                  },
                  matt,
                );
              },
            });
            m.part(
              'umber',
              (t) => {
                for (let i = 0; i < 34; i++) {
                  const a = 0.35 + ((i * 0.618) % 1) * 2.45;
                  const y = 0.16 + (i / 34) * 0.76;
                  const r = y > 0.55 ? 0.2 : 0.24;
                  const [c, s] = [cos(a), sin(a)];
                  pipe(
                    t,
                    [v(c * r, y, 0.06 + s * r), v(c * (r + 0.1), y + 0.04, 0.06 + s * (r + 0.1))],
                    [0.03, 0.004],
                    4,
                  );
                }
              },
              matt,
            );
            for (const [k, c] of ['tomato', 'sunflower', 'lagoon', 'flamingo'].entries())
              m.part(
                c,
                (t) => {
                  for (let i = k; i < 18; i += 4) {
                    const a = 0.2 + ((i * 0.618) % 1) * 2.75;
                    const y = 0.3 + (i / 18) * 0.64;
                    const r = (y > 0.55 ? 0.2 : 0.24) + 0.15;
                    ball(t, cos(a) * r, y + 0.05, 0.06 + sin(a) * r, 0.034, 1, 7, 4);
                  }
                },
                shiny,
              );
            m.part(
              'neonyellow',
              (t) => {
                pipe(
                  t,
                  [
                    v(0.16, 0.2, -0.24),
                    v(0.18, 0.44, -0.14),
                    v(0.12, 0.54, 0.06),
                    v(-0.12, 0.54, 0.06),
                    v(-0.18, 0.44, -0.14),
                    v(-0.17, 0.1, -0.24),
                  ],
                  0.02,
                  4,
                );
              },
              satin,
            );
          }),
        ),
    );
  },
});

/** A cotton reel to sit on. */
export const reel = piece({
  id: 'in_c212_4_reel',
  name: 'Cotton reel',
  shelf: 'seats',
  zero: 'middle',
  params: {
    r: size('How big', 0.32, 0.2, 0.9, 0.02),
    h: size('Height', 0.47, 0.3, 1.8, 0.02),
    skin: skin('tomato'),
    sit: count('To sit on', 1, 0, 1),
  },
  build(o, m) {
    const { r, h } = o;
    m.part(
      'birch',
      (t) => {
        drum(t, 0, 0, 0, h * 0.14, r, 18, 0.015);
        drum(t, 0, 0, h * 0.86, h, r, 18, 0.015);
      },
      satin,
    );
    m.part(
      o.skin,
      (t) => {
        const n = Math.round(h * 12);
        for (let i = 0; i < n; i++) {
          const y = h * 0.14 + ((i + 0.5) / n) * h * 0.72;
          lathe(t, [p(r * 0.78, y - (h * 0.36) / n), p(r * 0.84, y), p(r * 0.78, y + (h * 0.36) / n)], 16);
        }
      },
      { gloss: 0.4 },
    );
    m.part('cocoa', (t) => disc(t, 0, h + 0.004, 0, r * 0.26, 12), matt);
    if (o.sit) m.place([0, h, 0], 'rest', 'sit', 0);
    m.solidRound(0, 0, r, h);
  },
});

/** A button for a rug: four holes, and nobody has ever found the coat. */
export const button = piece({
  id: 'in_c212_4_button',
  name: 'Button for a rug',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1.5, 0.4, 2.6, 0.1), skin: skin('coral') },
  build(o, m) {
    const r = o.r;
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0, 0.045, r, 40, 0.015);
      },
      { gloss: 0.9 },
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        for (let i = 0; i < 40; i++) {
          const at = (e: number, q: number): V3 => v(cos((e / 40) * TAU) * q, 0.049, sin((e / 40) * TAU) * q);
          facing(t, [at(i, r * 0.76), at(i + 1, r * 0.76), at(i + 1, r * 0.8), at(i, r * 0.8)], [0, 1, 0]);
        }
      },
      flat,
    );
    m.part(
      'cocoa',
      (t) => {
        for (const a of [-1, 1])
          for (const b of [-1, 1]) disc(t, a * r * 0.2, 0.05, b * r * 0.2, r * 0.095, 14);
      },
      matt,
    );
    m.part(
      'sunflower',
      (t) => {
        for (const s of [-1, 1])
          pipe(
            t,
            [
              v(-r * 0.2, 0.03, -s * r * 0.2),
              v(0, 0.085 + (s > 0 ? 0.03 : 0), 0),
              v(r * 0.2, 0.03, s * r * 0.2),
            ],
            0.035,
            6,
          );
      },
      { gloss: 0.3 },
    );
  },
});

/** The cutting table, shears and all; the cloth goes off the end of it, and on. */
export const cutting = piece({
  id: 'in_c212_4_table',
  name: 'Cutting table',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 2.6, 1.6, 4, 0.1), cloth: skin('tomato') },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      'oak',
      (t) => {
        soft(t, -x, x, 0.7, 0.8, -0.5, 0.5, 0.03);
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            soft(
              t,
              a * (x - 0.14) - 0.07,
              a * (x - 0.14) + 0.07,
              0,
              0.72,
              b * 0.4 - 0.07,
              b * 0.4 + 0.07,
              0.02,
            );
      },
      { gloss: 0.6 },
    );
    m.part(
      o.cloth,
      (t) => {
        facing(
          t,
          [v(-x + 0.4, 0.808, -0.4), v(x, 0.808, -0.4), v(x, 0.808, 0.4), v(-x + 0.4, 0.808, 0.4)],
          [0, 1, 0],
        );
        pipe(t, [v(-x + 0.32, 0.92, -0.45), v(-x + 0.32, 0.92, 0.45)], 0.12, 12);
        const n = 9;
        const at = (i: number, z: number): V3 =>
          v(
            x + sin((i / n) * 5) * 0.05 + (i > 6 ? (i - 6) * 0.16 : 0.01),
            Math.max(0.015, 0.808 - (i / 6) * 0.79),
            z,
          );
        for (let i = 0; i < n; i++) {
          const q = [at(i, -0.4), at(i + 1, -0.4), at(i + 1, 0.4), at(i, 0.4)];
          facing(t, q, [1, 0.3, 0]);
          facing(t, q, [-1, -0.3, 0]);
        }
      },
      matt,
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 9; i++)
          box(
            t,
            -x + 0.62 + i * 0.2,
            -x + 0.72 + i * 0.2,
            0.81,
            0.814,
            -0.13 + sin(i * 0.9) * 0.1,
            -0.11 + sin(i * 0.9) * 0.1,
            ['y-'],
          );
      },
      flat,
    );
    m.toy(
      {
        name: 'the shears',
        kind: 'once',
        secs: 2.2,
        sound: 'scratch',
        says: [
          'Snip. Measure twice. Oh. Snip.',
          'It was a long coat. It’s a waistcoat now.',
          'They’re only sharp on one side. The outside, and the inside.',
        ],
      },
      () => {
        m.at({ at: [0.1, 0.86, -0.1], lean: 90, deg: 70 }, () => {
          for (const s of [-1, 1])
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: s * 0.26, every: 0.5 }, () =>
              m.at({ tip: s * 10 }, () => {
                m.part(
                  'chrome',
                  (t) =>
                    board(
                      t,
                      [p(-0.03, -0.05), p(0.04, -0.05), p(0.035, 0.42), p(-0.005, 0.6)],
                      -0.02 * s - 0.01,
                      0.02,
                    ),
                  shiny,
                );
                m.part(
                  'ink',
                  (t) => {
                    const c = s * 0.1;
                    pipe(
                      t,
                      Array.from({ length: 11 }, (_, i) =>
                        v(c + cos((i / 10) * TAU) * 0.085, -0.26 + sin((i / 10) * TAU) * 0.13, 0),
                      ),
                      0.026,
                      6,
                    );
                    pipe(t, [v(0, -0.03, 0), v(c * 0.7, -0.14, 0)], 0.028, 6);
                  },
                  shiny,
                );
              }),
            );
        });
      },
    );
    m.solid(-x, x, -0.5, 0.5, 0.8);
    m.place([-0.2, 0, 0.95], 'work', 'work', 0);
  },
});

/** A needle through the floor, and what it was doing. */
export const needle = piece({
  id: 'in_c212_4_needle',
  name: 'Needle through the floor',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 2.6, 1, 3.4, 0.1), thread: skin('tomato') },
  build(o, m) {
    const h = o.h;
    m.at({ tip: 9 }, () => {
      m.part(
        'chrome',
        (t) => {
          pipe(t, [v(0, 0, 0), v(0, h * 0.82, 0)], [0.05, 0.075], 9);
          pipe(
            t,
            [
              v(0, h * 0.8, 0),
              v(0.075, h * 0.86, 0),
              v(0.075, h * 0.96, 0),
              v(0, h, 0),
              v(-0.075, h * 0.96, 0),
              v(-0.075, h * 0.86, 0),
              v(0, h * 0.8, 0),
            ],
            0.035,
            7,
          );
        },
        shiny,
      );
    });
    m.part(
      o.thread,
      (t) => {
        const top = v(-sin(0.157) * h * 0.91, h * 0.9, 0);
        pipe(
          t,
          [
            v(top[0] + 0.02, top[1], 0.12),
            top,
            v(top[0] - 0.1, top[1] - 0.25, -0.14),
            v(top[0] - 0.4, h * 0.35, -0.3),
            v(top[0] - 0.75, 0.05, -0.55),
            v(top[0] - 0.6, 0.03, -0.95),
            v(top[0] - 0.1, 0.03, -1.0),
            v(top[0] + 0.2, 0.03, -0.75),
          ],
          0.028,
          6,
        );
      },
      { gloss: 0.4 },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C212-4',
  name: 'Zipped-up tower',
  w: 11.2,
  d: 9,
  h: 3.7,
  dim: 0.25,
  floor: 'boards',
  paper: 'stripes',
  paint: {
    wall: 'periwinkle',
    wall2: 'dusk',
    floor: 'larch',
    floor2: 'crema',
    trim: 'honey',
    wood: 'oak',
    metal: 'steel',
    one: 'tomato',
    two: 'dusk',
    three: 'sunflower',
  },
  says: [
    'Arms up, please. …In your own time, sir.',
    'It’s warm in the back. We don’t know why.',
    'The lift’s got a fly. Check it before you get out.',
    'We don’t do doors. We do buttonholes.',
    'Somebody’s let a draught in. And a seagull.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.5, glass: true, c: 'marigold' },
    { kind: 'window', wall: 'front', along: 3.1, w: 2.2, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'front', along: -3.1, w: 2.2, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -1.9, w: 2.2, h: 1.5, up: 1.3, bars: 'cross', c: 'honey' },
  ],
  pieces: [
    { p: 'in_c212_4_zip', wall: ['back', 0], o: { w: 11.1, h: 3.62, d: 1.5, skin: 'dusk' } },
    { p: 'in_c212_4_button', at: [0.1, 0, 0.0], o: { r: 1.65, skin: 'coral' } },
    { p: 'in_c212_4_snake', at: [3.15, 0, 0.95], deg: 16 },
    { p: 'in_c212_4_tailor', at: [4.3, 0, 0.55], deg: 118 },
    { p: 'in_c212_4_table', at: [-3.3, 0, -0.2], deg: 66, o: { w: 2.6, cloth: 'tomato' } },
    { p: 'in_c212_4_needle', at: [-4.6, 0, 1.9], o: { h: 2.6 } },
    { p: 'in_c212_4_reel', at: [4.7, 0, 2.2], o: { r: 0.62, h: 1.5, skin: 'lagoon', sit: 0 } },
    { p: 'in_c212_4_reel', at: [-1.35, 0, -2.4], o: { skin: 'sunflower' } },
    { p: 'in_c212_4_reel', at: [-0.7, 0, 1.5], o: { skin: 'tomato' } },
    { p: 'in_c212_4_reel', at: [2.0, 0, -2.4], o: { skin: 'lagoon' } },
    { p: 'in_mannequin', at: [4.75, 0, -0.9], deg: 60, o: { skin: 'sunflower', kind: 'coat' } },
    { p: 'in_rail', at: [4.9, 0, -2.9], deg: 90, o: { w: 1.6, of: 'suits' } },
    { p: 'in_tower_lamp', at: [1.2, 0, -1.7], o: { drop: 0.4, skin: 'marigold', power: 2 } },
    { p: 'in_tower_lamp', at: [-2.2, 0, -1.9], o: { drop: 0.4, skin: 'marigold', power: 2 } },
    { p: 'in_doormat', at: [0, 0, -4.1], o: { w: 1.4, skin: 'marigold' } },
  ],
};
export default room;
