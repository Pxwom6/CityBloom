import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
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
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import {
  TAU,
  around,
  bx,
  chip,
  egg,
  facing2,
  flat,
  folk,
  hat,
  lit,
  matt,
  plate,
  ring,
  rod,
  sag,
  satin,
  shiny,
} from './_out';

/** The boat house. Every boat is out. Nobody has come in since eleven, and it is always eleven. */

const RAW = { gloss: 0, crease: 0, casts: false } as const;

/** A swan: the one in the slip has got pedals, and the one beside it has not. */
function neck(m: RoomMaker, c: string, k: number): void {
  m.part(
    c,
    (t) => {
      pipe(
        t,
        bend([0, 0.42, -0.42], [0, 0.82, -1.12], [0, 1.08, -0.52], 7).concat(
          bend([0, 1.08, -0.52], [0, 1.46, -0.16], [0, 1.52, -0.66], 6).slice(1),
        ),
        [0.17, 0.15, 0.13, 0.115, 0.105, 0.1, 0.095, 0.095, 0.095, 0.095, 0.1, 0.11, 0.12, 0.13],
        11,
      );
      ball(t, 0, 1.52, -0.68, 0.145, 0.95, 12, 8);
    },
    { gloss: k },
  );
  m.part(
    'marigold',
    (t) => pipe(t, [v(0, 1.5, -0.78), v(0, 1.47, -0.94), v(0, 1.44, -1.03)], [0.075, 0.058, 0.03], 8),
    satin,
  );
  m.part(
    'ink',
    (t) => {
      ball(t, 0, 1.56, -0.8, 0.055, 0.8, 8, 5);
      for (const s of [-1, 1]) ball(t, s * 0.1, 1.57, -0.755, 0.024, 1.2, 7, 5);
    },
    shiny,
  );
}

/** The slip: water, in the floor, with a pedalo in it. */
export const slip = piece({
  id: 'in_park_large_slip',
  name: 'Swan pedalo in its slip',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 3.3, 2.4, 5, 0.1), d: size('Depth', 2.5, 1.9, 4, 0.1), skin: skin('snow') },
  build(o, m) {
    const [k, q] = [o.w / 2, o.d / 2];
    m.part(
      'larch-',
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, -k, k, 0, 0.26, s > 0 ? q - 0.2 : -q, s > 0 ? q : -q + 0.2, 0.03);
          soft(t, s > 0 ? k - 0.2 : -k, s > 0 ? k : -k + 0.2, 0, 0.26, -q + 0.19, q - 0.19, 0.03);
        }
      },
      satin,
    );
    m.part(
      'birch',
      (t) => {
        for (const x of [-k + 0.1, k - 0.1])
          for (const z of [-q + 0.1, q - 0.1]) drum(t, x, z, 0.02, 0.5, 0.09, 10, 0.02);
      },
      satin,
    );
    m.part(
      'tomato',
      (t) => {
        for (const x of [-k + 0.1, k - 0.1])
          for (const z of [-q + 0.1, q - 0.1]) drum(t, x, z, 0.38, 0.46, 0.096, 10, 0.004);
      },
      satin,
    );
    m.part(
      'lagoon',
      (t) =>
        facing(
          t,
          [
            v(-k + 0.15, 0.16, -q + 0.15),
            v(k - 0.15, 0.16, -q + 0.15),
            v(k - 0.15, 0.16, q - 0.15),
            v(-k + 0.15, 0.16, q - 0.15),
          ],
          [0, 1, 0],
        ),
      { gloss: 1, crease: 0 },
    );
    m.part(
      'snow',
      (t) => {
        for (const [x, z, r] of [
          [-k * 0.62, -q * 0.5, 0.22],
          [k * 0.66, q * 0.45, 0.18],
          [-k * 0.7, q * 0.55, 0.15],
        ] as const)
          ring(t, x, 0.166, z, r * 0.82, r, 18);
      },
      RAW,
    );
    m.toy(
      {
        name: 'swan pedalo',
        kind: 'once',
        secs: 3.4,
        sound: 'splash',
        says: [
          'Pedal pedal pedal. “Are we nearly there?” We’re indoors.',
          'It’s got two seats, five gears and no idea.',
          'That one behind it thinks it’s real. Don’t say anything.',
          'Splosh! “Left! LEFT! …Other left!”',
        ],
      },
      () => {
        m.at({ at: [0.12, 0.12, 0.06], deg: 28, scale: 1.12 }, () => {
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.2, 0], by: 0.07, every: 1.5 }, () => {
            m.part(
              o.skin,
              (t) => {
                // The hull, open in the middle.
                for (const s of [-1, 1]) {
                  pipe(
                    t,
                    [
                      v(s * 0.14, 0.2, -0.78),
                      v(s * 0.36, 0.22, -0.4),
                      v(s * 0.43, 0.24, 0.1),
                      v(s * 0.34, 0.3, 0.6),
                      v(s * 0.1, 0.48, 0.92),
                    ],
                    [0.14, 0.2, 0.22, 0.18, 0.06],
                    10,
                  );
                  // A wing for each arm rest.
                  egg(t, s * 0.5, 0.42, 0.12, 0.07, 0.17, 0.42, 11, 7);
                  egg(t, s * 0.52, 0.5, 0.36, 0.05, 0.12, 0.32, 9, 6);
                }
                bx(t, 0, 0.08, 0, 0.7, 0.08, 1.4, 0.03);
                pipe(t, [v(0, 0.36, 0.62), v(0, 0.52, 0.88), v(0, 0.68, 1.0)], [0.2, 0.12, 0.02], 9);
              },
              shiny,
            );
            neck(m, o.skin, 1);
            m.part(
              'teal',
              (t) => {
                for (const s of [-1, 1]) {
                  soft(t, s * 0.18 - 0.16, s * 0.18 + 0.16, 0.3, 0.38, 0.0, 0.34, 0.03);
                  soft(t, s * 0.18 - 0.16, s * 0.18 + 0.16, 0.36, 0.72, 0.32, 0.4, 0.035);
                }
              },
              satin,
            );
            m.part(
              'tomato',
              (t) => {
                // (A collar, and a number: six. Or nine.)
                pipe(
                  t,
                  Array.from({ length: 13 }, (_, i) =>
                    v(
                      cos((i / 12) * TAU) * 0.18,
                      0.46 + sin((i / 12) * TAU) * 0.04,
                      -0.47 + sin((i / 12) * TAU) * 0.17,
                    ),
                  ),
                  0.032,
                  6,
                );
              },
              satin,
            );
          });
          m.move({ k: 'spin', axis: [1, 0, 0], at: [0, 0.3, -0.24], rate: 1.1 }, () =>
            m.part(
              'sunflower',
              (t) => {
                rod(t, v(-0.3, 0.3, -0.24), v(0.3, 0.3, -0.24), 0.018, 5);
                for (const s of [-1, 1])
                  for (const h of [-1, 1]) {
                    rod(t, v(s * 0.18, 0.3, -0.24), v(s * 0.18, 0.3 + h * s * 0.1, -0.24), 0.014, 4);
                    bx(t, s * 0.18 + h * 0.05, 0.285 + h * s * 0.1, -0.24, 0.1, 0.03, 0.07, 0.008);
                  }
              },
              satin,
            ),
          );
        });
      },
    );
    m.solid(-k, k, -q, q, 1.2);
  },
});

/** A real one. He has been three times this week. He has brought flowers. */
export const suitor = piece({
  id: 'in_park_large_swan',
  name: 'Swan in love with a pedalo',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'swan in love',
        kind: 'once',
        secs: 3,
        sound: 'musicbox',
        says: [
          '“She doesn’t say much. I like that.”',
          '“She’s got such lovely pedals.”',
          '“We’ve been out twice. She let me steer.”',
          'He’s learning to go squeak, squeak, squeak.',
        ],
      },
      () => {
        m.part(
          'snow',
          (t) => {
            egg(t, 0, 0.36, 0.05, 0.36, 0.29, 0.5, 16, 10);
            pipe(t, [v(0, 0.42, 0.42), v(0, 0.56, 0.66), v(0, 0.66, 0.74)], [0.19, 0.09, 0.01], 8);
          },
          matt,
        );
        m.part(
          'ivory',
          (t) => {
            for (const s of [-1, 1]) {
              egg(t, s * 0.33, 0.42, 0.12, 0.07, 0.2, 0.4, 11, 6);
              egg(t, s * 0.34, 0.52, 0.34, 0.05, 0.13, 0.3, 9, 5);
            }
          },
          matt,
        );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.5, -0.3], by: 0.1, every: 1.5 }, () => {
          neck(m, 'snow', 0.1);
          // Reeds and a lily, tied with his own sock.
          m.part(
            'leaf',
            (t) => {
              for (const s of [-1, 0, 1])
                rod(t, v(s * 0.02, 1.36, -0.99), v(s * 0.11, 1.68, -1.02), 0.011, 4);
            },
            matt,
          );
          for (const [i, c] of (['flamingo', 'sunflower', 'tomato'] as const).entries())
            m.part(
              c,
              (t) => {
                const [x, y] = [(i - 1) * 0.12, 1.7 + (i === 1 ? 0.06 : 0)];
                around(6, (cc, s) => egg(t, x + cc * 0.04, y + s * 0.04, -1.03, 0.032, 0.032, 0.02, 6, 3));
              },
              matt,
            );
          m.part(
            'coral',
            (t) => {
              for (const s of [-1, 1]) egg(t, s * 0.115, 1.5, -0.76, 0.03, 0.02, 0.02, 6, 3);
            },
            matt,
          );
        });
        for (let i = 0; i < 3; i++)
          m.move({ k: 'flicker', at: [0.1, 1.85, -0.6], by: 0.15, rate: 0.36 + i * 0.09, rise: 0.8 }, () =>
            m.part(
              'flamingo',
              (t) => {
                const [x, y, s] = [-0.15 + i * 0.16, 1.85 + i * 0.05, 0.05 + i * 0.012];
                board(
                  t,
                  [
                    p(x, y - s * 1.3),
                    p(x + s, y - s * 0.1),
                    p(x + s * 0.9, y + s * 0.6),
                    p(x + s * 0.4, y + s * 0.8),
                    p(x, y + s * 0.4),
                    p(x - s * 0.4, y + s * 0.8),
                    p(x - s * 0.9, y + s * 0.6),
                    p(x - s, y - s * 0.1),
                  ],
                  -0.6,
                  0.02,
                );
              },
              lit,
            ),
          );
      },
    );
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1])
          facing(
            t,
            [
              v(s * 0.13 - 0.09, 0.012, -0.36),
              v(s * 0.13, 0.012, -0.1),
              v(s * 0.13 + 0.09, 0.012, -0.36),
              v(s * 0.13, 0.012, -0.42),
            ],
            [0, 1, 0],
          );
      },
      flat,
    );
    m.solidRound(0, 0.05, 0.42, 1.2);
  },
});

/** The hatch over the lake, the boatman, and the megaphone he does not need. */
export const hatch = piece({
  id: 'in_park_large_hatch',
  name: 'Boatman at the hatch',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 3, 2.2, 4, 0.1) },
  build(o, m) {
    const k = o.w / 2;
    const [y0, y1] = [1.1, 2.75];
    m.part('sky', (t) => chip(t, 0, y0, -0.01, o.w, y1 - y0), { ...RAW, glow: 0.25 });
    m.part('lagoon', (t) => chip(t, 0, y0, -0.014, o.w, (y1 - y0) * 0.55), { ...RAW, gloss: 1 });
    m.part(
      'leaf',
      (t) => {
        const line: P2[] = [p(-k, y0 + (y1 - y0) * 0.54)];
        for (let i = 0; i <= 12; i++)
          line.push(p(-k + (i / 12) * o.w, y0 + (y1 - y0) * (0.62 + ((i * 7) % 5) * 0.022)));
        line.push(p(k, y0 + (y1 - y0) * 0.54));
        board(t, line, -0.018, 0.004);
      },
      RAW,
    );
    // All of them, still out there. One is going round and round.
    const boat = (x: number, y: number, s: number, c: string) => {
      m.part(
        c,
        (t) =>
          board(
            t,
            [
              p(x - 0.15 * s, y + 0.06 * s),
              p(x + 0.15 * s, y + 0.06 * s),
              p(x + 0.1 * s, y - 0.03 * s),
              p(x - 0.1 * s, y - 0.03 * s),
            ],
            -0.03,
            0.012,
          ),
        matt,
      );
      m.part(
        'ink',
        (t) => {
          for (const q of [-0.05, 0.05]) board(t, round(7, 0.03 * s, x + q * s, y + 0.1 * s), -0.026, 0.006);
          rod(t, v(x - 0.2 * s, y - 0.04 * s, -0.035), v(x + 0.02 * s, y + 0.07 * s, -0.035), 0.007 * s, 3);
        },
        matt,
      );
    };
    boat(-k * 0.7, y0 + 0.62, 1, 'tomato');
    boat(-k * 0.28, y0 + 0.78, 0.7, 'sunflower');
    boat(k * 0.72, y0 + 0.7, 0.85, 'teal');
    m.part(
      'tomato',
      (t) => {
        for (const s of [-1, 1]) bx(t, s * (k + 0.06), y0 - 0.06, -0.06, 0.13, y1 - y0 + 0.18, 0.14, 0.02);
        bx(t, 0, y1, -0.06, o.w + 0.24, 0.13, 0.14, 0.02);
        bx(t, 0, y0 - 0.1, -0.18, o.w + 0.36, 0.1, 0.4, 0.03);
      },
      satin,
    );
    // An awning over it, striped.
    const n = 10;
    for (const c of [0, 1])
      m.part(
        c ? 'snow' : 'teal',
        (t) => {
          for (let i = c; i < n; i += 2) {
            const [a, b] = [-k - 0.1 + (i * (o.w + 0.2)) / n, -k - 0.1 + ((i + 1) * (o.w + 0.2)) / n];
            facing2(t, [
              v(a, y1 + 0.42, -0.02),
              v(b, y1 + 0.42, -0.02),
              v(b, y1 + 0.1, -0.5),
              v(a, y1 + 0.1, -0.5),
            ]);
            facing2(t, [
              v(a, y1 + 0.1, -0.5),
              v(b, y1 + 0.1, -0.5),
              v(b, y1 - 0.02, -0.51),
              v((a + b) / 2, y1 - 0.08, -0.51),
              v(a, y1 - 0.02, -0.51),
            ]);
          }
        },
        matt,
      );
    m.part(
      'larch',
      (t) => {
        soft(t, -0.42, 0.42, 0, 0.36, -1.02, -0.42, 0.03);
        for (const y of [0.1, 0.24]) bx(t, 0, y, -1.02, 0.78, 0.03, 0.02, 0.004);
      },
      satin,
    );
    m.toy(
      {
        name: 'boatman',
        kind: 'once',
        secs: 3,
        sound: 'horn',
        says: [
          '“COME IN, NUMBER NINE! YOUR TIME IS UP!”',
          '“…Are you all right, number six?”',
          '“They can’t have gone far. It’s a pond.”',
          '“It’s only eleven,” he says. It’s always only eleven.',
          '“I CAN SEE YOU, NUMBER FOUR! WAVE BACK!”',
        ],
      },
      () => {
        m.at({ at: [0.1, 0.36, -0.74], deg: 118, scale: 1.42 }, () =>
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.22, every: 2 }, () => {
            folk(m, {
              c: 'chestnut',
              belly: 'biscuit',
              ear: 'small',
              muzzle: 'biscuit',
              arms: 'front',
              tail: 'none',
              fat: 1.12,
              body: () => {
                m.part(
                  'navy',
                  (t) => lathe(t, [p(0.238, 0.08), p(0.241, 0.18), p(0.224, 0.34), p(0.155, 0.49)], 14),
                  satin,
                );
                m.part(
                  'snow',
                  (t) => {
                    for (const y of [0.17, 0.26, 0.35])
                      lathe(
                        t,
                        [
                          p(0.243 - (y - 0.17) * 0.1, y),
                          p(0.246 - (y - 0.17) * 0.1, y + 0.018),
                          p(0.242 - (y - 0.17) * 0.12, y + 0.036),
                        ],
                        14,
                      );
                  },
                  satin,
                );
                // The paddle he came with.
                m.part(
                  'cocoa',
                  (t) => {
                    egg(t, 0, 0.13, 0.36, 0.13, 0.05, 0.24, 11, 6);
                  },
                  satin,
                );
                m.part(
                  'snow',
                  (t) => {
                    for (const s of [-1, 1]) bx(t, s * 0.025, 0.55, -0.235, 0.04, 0.065, 0.02, 0.005);
                  },
                  shiny,
                );
              },
              head: () => hat(m, 'snow', 'navy', 0.12, 0.2, 0.18, 0.1),
            });
            m.part(
              'sunflower',
              (t) => {
                lathe2(t);
              },
              shiny,
            );
            m.part('tomato', (t) => pipe(t, [v(0, 0.52, -0.38), v(0, 0.38, -0.36)], 0.022, 5), satin);
          }),
        );
      },
    );
    m.solid(-k - 0.15, k + 0.15, -0.4, 0, 1.2);
    m.solid(-0.45, 0.45, -1.05, -0.4, 1.6);
  },
});
/** The megaphone, from his mouth to the far bank. */
function lathe2(t: Tris): void {
  pipe(
    t,
    [v(0, 0.56, -0.24), v(0, 0.57, -0.34), v(0, 0.6, -0.52), v(0, 0.64, -0.74), v(0, 0.65, -0.78)],
    [0.045, 0.055, 0.12, 0.23, 0.25],
    15,
  );
}

/** The clock. It is eleven. */
export const clock = piece({
  id: 'in_park_large_clock',
  name: 'Clock stopped at eleven',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('How big', 0.42, 0.25, 0.8, 0.02) },
  build(o, m) {
    const r = o.r;
    m.part('sunflower', (t) => plate(t, 0, 0, 0, r + 0.08, 0.09, 26), shiny);
    m.part('paper', (t) => plate(t, 0, 0, -0.085, r, 0.015, 24), satin);
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          rod(
            t,
            v(cos(a) * r * 0.8, sin(a) * r * 0.8, -0.105),
            v(cos(a) * r * 0.92, sin(a) * r * 0.92, -0.105),
            i % 3 ? 0.008 : 0.016,
            4,
          );
        }
      },
      flat,
    );
    m.toy(
      {
        name: 'clock',
        kind: 'once',
        secs: 2,
        sound: 'match',
        says: [
          'Tick. …No, sorry, that was a beetle.',
          'Eleven. Good. Plenty of time.',
          'It’s right twice a day. That’s two more than Brian.',
          'If it moves, they all owe us for a week.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.12, every: 0.22 }, () =>
          m.part(
            'tomato',
            (t) =>
              board(
                t,
                [p(-0.022, -0.05), p(0.022, -0.05), p(0.012, r * 0.82), p(-0.012, r * 0.82)],
                -0.115,
                0.012,
              ),
            satin,
          ),
        );
        m.part(
          'ink',
          (t) => {
            // (Seen from the room, eleven is to the left of twelve, which is +x.)
            const [c, s] = [cos(Math.PI / 2 + Math.PI / 6), sin(Math.PI / 2 + Math.PI / 6)];
            rod(t, v(0, 0, -0.12), v(-c * r * 0.52, s * r * 0.52, -0.12), 0.022, 5);
            plate(t, 0, 0, -0.12, 0.045, 0.02, 10);
          },
          satin,
        );
      },
    );
  },
});

/** Life jackets, on pegs: ours, theirs, and the one for the twins. */
export const jackets = piece({
  id: 'in_park_large_jackets',
  name: 'Life jackets for swans',
  shelf: 'storage',
  zero: 'wall',
  params: {},
  build(_o, m) {
    m.part('larch', (t) => soft(t, -1.5, 1.5, -0.07, 0.07, -0.05, 0, 0.02), satin);
    m.part(
      'gold',
      (t) => {
        for (const x of [-1.1, -0.35, 0.4, 1.12])
          pipe(t, [v(x, 0, -0.04), v(x, 0, -0.17), v(x, 0.05, -0.19)], 0.02, 5);
      },
      shiny,
    );
    const vest = (x: number, c: string, necks: readonly number[], len: number) =>
      m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 0, 0], by: 0.12, every: 1.3, phase: x }, () => {
        const top = -0.12 - len;
        m.part(
          c,
          (t) => {
            for (const s of [-1, 1]) {
              soft(
                t,
                x + (s > 0 ? 0.02 : -0.28),
                x + (s > 0 ? 0.28 : -0.02),
                top - 0.62,
                top - 0.04,
                -0.2,
                -0.07,
                0.045,
              );
            }
            for (const nx of necks) {
              if (len > 0.1)
                pipe(
                  t,
                  [
                    v(x + nx, top - 0.08, -0.13),
                    v(x + nx + 0.1, top + len * 0.3, -0.13),
                    v(x + nx - 0.06, top + len * 0.68, -0.13),
                    v(x + nx * 0.3, -0.06, -0.13),
                  ],
                  0.085,
                  9,
                );
              else
                pipe(
                  t,
                  [v(x - 0.15, top - 0.06, -0.13), v(x, -0.03, -0.13), v(x + 0.15, top - 0.06, -0.13)],
                  0.05,
                  7,
                );
            }
          },
          matt,
        );
        m.part(
          'snow',
          (t) => {
            for (const y of [0.22, 0.44]) bx(t, x, top - y, -0.135, 0.585, 0.055, 0.145, 0.012);
            if (len > 0.1)
              for (const nx of necks)
                for (const u of [0.2, 0.55, 0.85]) {
                  const px = x + nx + (u < 0.4 ? 0.07 : u < 0.7 ? 0.0 : -0.04 - nx * 0.45);
                  drum(t, px, -0.13, top + len * u - 0.02, top + len * u + 0.035, 0.093, 9, 0.004);
                }
          },
          matt,
        );
        m.part('ink', (t) => bx(t, x, top - 0.44, -0.215, 0.09, 0.06, 0.02, 0.006), satin);
      });
    m.toy(
      {
        name: 'life jackets',
        kind: 'once',
        secs: 2.6,
        sound: 'swish',
        says: [
          'Small, medium, swan.',
          'They can swim. It’s the principle.',
          'The one with two necks is for the twins.',
          'It does up at the front. It takes an hour.',
        ],
      },
      () => {
        vest(1.12, 'marigold', [0], 0.05);
        vest(0.4, 'tomato', [0], 0.78);
        vest(-0.35, 'marigold', [0], 0.98);
        vest(-1.1, 'sunflower', [-0.13, 0.13], 0.72);
      },
    );
  },
});

/** Oars. And a spoon. Boat seven asked for a dessert. */
export const oars = piece({
  id: 'in_park_large_oars',
  name: 'Rack of oars, and a spoon',
  shelf: 'storage',
  zero: 'back',
  solid: 'own',
  params: {
    n: { kind: 'count', name: 'Oars', min: 3, max: 8, def: 6 },
    h: size('How tall', 2.6, 1.8, 3.2, 0.1),
  },
  build(o, m) {
    const w = o.n * 0.34 + 0.2;
    m.part(
      'larch-',
      (t) => {
        bx(t, 0, 0, -0.24, w, 0.1, 0.4, 0.02);
        for (const y of [0.75, 1.55]) {
          bx(t, 0, y, -0.1, w, 0.08, 0.08, 0.015);
          for (let i = 0; i <= o.n; i++) bx(t, -w / 2 + 0.1 + i * 0.34, y, -0.2, 0.05, 0.08, 0.16, 0.012);
        }
      },
      satin,
    );
    const odd = 1;
    const x = (i: number) => -w / 2 + 0.27 + i * 0.34;
    m.part(
      'birch',
      (t) => {
        for (let i = 0; i < o.n; i++)
          if (i !== odd) {
            rod(t, v(x(i), 0.1, -0.24), v(x(i), o.h - 0.55, -0.17), 0.032, 7);
            ball(t, x(i), 0.14, -0.24, 0.045, 1, 7, 4);
          }
      },
      satin,
    );
    const cs = ['tomato', 'teal', 'teal', 'sunflower', 'snow', 'coral', 'navy', 'leaf'];
    for (let i = 0; i < o.n; i++)
      if (i !== odd) {
        const y = o.h - 0.6;
        m.part(
          cs[i]!,
          (t) =>
            board(
              t,
              [
                p(x(i) - 0.035, y),
                p(x(i) + 0.035, y),
                p(x(i) + 0.12, y + 0.18),
                p(x(i) + 0.125, y + 0.56),
                p(x(i) + 0.07, y + 0.64),
                p(x(i) - 0.07, y + 0.64),
                p(x(i) - 0.125, y + 0.56),
                p(x(i) - 0.12, y + 0.18),
              ],
              -0.15,
              0.045,
              0.01,
            ),
          satin,
        );
        m.part('snow', (t) => chip(t, x(i), y + 0.38, -0.198, 0.246, 0.07), flat);
      }
    m.toy(
      {
        name: 'spoon',
        kind: 'once',
        secs: 1.6,
        sound: 'chime',
        says: [
          'Boat seven said it was an emergency. It was trifle.',
          'It’s the fastest one we’ve got. In custard.',
          'Ting! That’s not an oar.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [x(odd), 0.1, 0], by: 0.05, every: 0.4 }, () =>
          m.part(
            'chrome',
            (t) => {
              pipe(
                t,
                [v(x(odd), 0.12, -0.24), v(x(odd), 0.7, -0.23), v(x(odd), o.h - 0.5, -0.17)],
                [0.075, 0.036, 0.03],
                8,
              );
              egg(t, x(odd), o.h - 0.22, -0.17, 0.16, 0.3, 0.05, 14, 8);
            },
            shiny,
          ),
        ),
    );
    m.solid(-w / 2, w / 2, -0.44, 0, o.h);
  },
});

/** The maze, as drawn by the last person out of it. */
export const maze = piece({
  id: 'in_park_large_maze',
  name: 'Map of the maze',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2.1, 1.4, 3.2, 0.1) },
  build(o, m) {
    m.at({ scale: o.w / 2.1 }, () => {
      m.part('larch-', (t) => soft(t, -1.08, 1.08, -1.08, 1.08, -0.05, 0, 0.02), satin);
      m.part('paper', (t) => chip(t, 0, -1, -0.056, 2, 2), RAW);
      const rings = [0.92, 0.75, 0.58, 0.41];
      m.part(
        'leaf',
        (t) => {
          const wall = (x0: number, y0: number, x1: number, y1: number) => {
            const [a, b, c, d] = [
              Math.min(x0, x1) - 0.035,
              Math.max(x0, x1) + 0.035,
              Math.min(y0, y1) - 0.035,
              Math.max(y0, y1) + 0.035,
            ];
            soft(t, a, b, c, d, -0.1, -0.055, 0);
          };
          rings.forEach((r, i) => {
            // Each square of hedge has one gap in it, never where you would like it.
            const gap = i % 4;
            const g = [0.32, -0.3, 0.1, -0.12][i]!;
            for (let s = 0; s < 4; s++) {
              const line = (a: number, b: number) => {
                if (s === 0) wall(a, r, b, r);
                else if (s === 1) wall(r, a, r, b);
                else if (s === 2) wall(a, -r, b, -r);
                else wall(-r, a, -r, b);
              };
              if (s === gap || (i === 0 && s === 2)) {
                const q = i === 0 && s === 2 ? 0 : g * r;
                line(-r, q - 0.1);
                line(q + 0.1, r);
              } else line(-r, r);
            }
          });
          wall(-0.92, 0.2, -0.75, 0.2);
          wall(0.75, -0.4, 0.58, -0.4);
          wall(-0.3, 0.58, -0.3, 0.41);
        },
        satin,
      );
      // How he got on.
      m.part(
        'tomato',
        (t) => {
          const way: P2[] = [
            p(0, -0.98),
            p(0.02, -0.84),
            p(0.5, -0.835),
            p(0.835, -0.8),
            p(0.835, 0.5),
            p(0.6, 0.835),
            p(0.3, 0.83),
            p(-0.6, 0.835),
            p(-0.835, 0.6),
            p(-0.835, 0.3),
          ];
          for (let i = 0; i + 1 < way.length; i++) {
            const [a, b] = [way[i]!, way[i + 1]!];
            const l = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]));
            const n = Math.max(1, Math.round(l / 0.1));
            for (let j = 0; j < n; j++)
              board(
                t,
                round(6, 0.018, a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n),
                -0.066,
                0.008,
              );
          }
          for (const s of [-1, 1])
            rod(
              t,
              v(-0.835 - 0.05, 0.27 - 0.05 * s, -0.075),
              v(-0.835 + 0.05, 0.27 + 0.05 * s, -0.075),
              0.012,
              4,
            );
        },
        flat,
      );
      m.toy(
        {
          name: 'maze map',
          kind: 'once',
          secs: 2.6,
          sound: 'creak',
          says: [
            '“Hhhhhhh,” says the map.',
            'YOU ARE HERE. So is Mr Pettigrew. Since March.',
            'Turn left at the hedge. No. The other hedge.',
            'He’s drawn a door. That’s not a door.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.12, every: 1.3 }, () => {
            m.part('sunflower', (t) => board(t, round(20, 0.27, 0, 0), -0.12, 0.06, 0.02), satin);
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) {
                  board(t, round(8, 0.026, s * 0.095, 0.03), -0.13, 0.015);
                  // Bags.
                  pipe(
                    t,
                    [v(s * 0.05, 0.0, -0.125), v(s * 0.095, -0.03, -0.125), v(s * 0.14, 0.0, -0.125)],
                    0.008,
                    4,
                  );
                  rod(t, v(s * 0.045, 0.075, -0.125), v(s * 0.15, 0.06, -0.125), 0.011, 4);
                }
                pipe(
                  t,
                  [
                    v(-0.09, -0.13, -0.125),
                    v(-0.03, -0.1, -0.125),
                    v(0.03, -0.12, -0.125),
                    v(0.09, -0.1, -0.125),
                  ],
                  0.012,
                  4,
                );
              },
              flat,
            );
            m.part('aqua', (t) => egg(t, 0.2, 0.13, -0.13, 0.025, 0.04, 0.012, 7, 4), shiny);
          }),
      );
    });
  },
});

/** The stove, and the kettle that is always nearly. */
export const stove = piece({
  id: 'in_park_large_stove',
  name: 'Stove with a kettle on',
  shelf: 'kitchen',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height of the pipe', 3.5, 2, 5, 0.1) },
  build(o, m) {
    m.part('mist', (t) => bx(t, 0, 0, 0, 1.0, 0.06, 0.9, 0.015), satin);
    m.part(
      'ink',
      (t) => {
        lathe(
          t,
          [
            p(0, 0.18),
            p(0.24, 0.2),
            p(0.34, 0.42),
            p(0.33, 0.66),
            p(0.24, 0.86),
            p(0.32, 0.9),
            p(0.32, 0.95),
            p(0, 0.96),
          ],
          20,
        );
        around(
          3,
          (c, s) => rod(t, v(c * 0.2, 0.22, s * 0.2), v(c * 0.28, 0.06, s * 0.28), 0.035, 6),
          0.52,
          0.52 + TAU,
        );
        pipe(t, [v(0, 0.95, 0.17), v(0, o.h, 0.17)], 0.075, 10);
      },
      { gloss: 0.4 },
    );
    m.part(
      'gold',
      (t) => {
        for (const y of [1.6, 2.4]) drum(t, 0, 0.17, y, y + 0.05, 0.085, 10, 0.005);
        arc2(t);
      },
      shiny,
    );
    m.toy(
      {
        name: 'stove',
        sound: 'fire',
        dusk: true,
        says: ['Lovely. Toast your bill on that.', 'Two ducks and a dog live in front of it from October.'],
      },
      () => {
        m.part('flame', (t) => board(t, round(14, 0.13, 0, 0.5), -0.345, 0.02), lit);
        m.lamp([0, 0.62, -0.75], 'flame', 2.1, 5);
        m.move({ k: 'flicker', at: [0, 0.44, -0.36], by: 0.3, rate: 2.2 }, () =>
          m.part(
            'sunflower',
            (t) =>
              board(
                t,
                [
                  p(-0.08, 0.43),
                  p(0.08, 0.43),
                  p(0.06, 0.52),
                  p(0.03, 0.5),
                  p(0, 0.6),
                  p(-0.035, 0.5),
                  p(-0.06, 0.54),
                ],
                -0.365,
                0.01,
              ),
            lit,
          ),
        );
      },
    );
    m.toy(
      {
        name: 'kettle',
        kind: 'once',
        secs: 2.4,
        sound: 'steam',
        says: [
          'Wheeeee! Tea! Tell the boats! …Tell the boats AGAIN.',
          'There are nineteen cups. They’re all for him.',
          'It’s been on since eleven.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.96, -0.08], by: 0.06, every: 0.12 }, () => {
          m.part(
            'tomato',
            (t) => {
              lathe(
                t,
                [p(0, 0.96), p(0.17, 0.96), p(0.19, 1.05), p(0.13, 1.2), p(0.06, 1.23), p(0, 1.23)],
                16,
                0,
                -0.08,
              );
              pipe(
                t,
                [v(0.15, 1.05, -0.08), v(0.27, 1.14, -0.08), v(0.31, 1.22, -0.08)],
                [0.05, 0.032, 0.026],
                7,
              );
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              pipe(t, bend([-0.13, 1.17, -0.08], [0, 1.48, -0.08], [0.13, 1.17, -0.08], 6), 0.017, 5);
              ball(t, 0, 1.25, -0.08, 0.028, 1, 6, 4);
            },
            satin,
          );
          for (let i = 0; i < 3; i++)
            m.move({ k: 'flicker', at: [0.33, 1.26, -0.08], by: 0.4, rate: 0.7 + i * 0.12, rise: 0.8 }, () =>
              m.part(
                'snow',
                (t) => ball(t, 0.34 + i * 0.03, 1.28 + i * 0.05, -0.08, 0.06 + i * 0.02, 1, 7, 5),
                { clear: true, gloss: 0, casts: false },
              ),
            );
        }),
    );
    m.solidRound(0, 0, 0.42, 1.2);
  },
});
/** The brass round the stove's door. */
function arc2(t: Tris): void {
  pipe(
    t,
    Array.from({ length: 17 }, (_, i) =>
      v(cos((i / 16) * TAU) * 0.15, 0.5 + sin((i / 16) * TAU) * 0.15, -0.345),
    ),
    0.02,
    5,
  );
}

/** Left behind: three umbrellas, one stick, and a heron. */
export const stand = piece({
  id: 'in_park_large_stand',
  name: 'Umbrella stand with a heron in it',
  shelf: 'storage',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'teal',
      (t) =>
        lathe(
          t,
          [
            p(0, 0.02),
            p(0.23, 0),
            p(0.27, 0.05),
            p(0.25, 0.3),
            p(0.29, 0.62),
            p(0.31, 0.64),
            p(0.27, 0.62),
            p(0.2, 0.1),
          ],
          18,
        ),
      shiny,
    );
    m.part(
      'sunflower',
      (t) => {
        for (const y of [0.18, 0.5]) lathe(t, [p(0.258, y), p(0.275, y + 0.03), p(0.268, y + 0.06)], 18);
      },
      satin,
    );
    for (const [i, [a, c]] of (
      [
        [2.2, 'tomato'],
        [3.6, 'navy'],
        [0.2, 'coral'],
      ] as const
    ).entries()) {
      const [x, z] = [cos(a), sin(a)];
      m.part(
        c,
        (t) =>
          pipe(
            t,
            [
              v(x * 0.06, 0.1, z * 0.06),
              v(x * 0.17, 0.6, z * 0.17),
              v(x * 0.23, 0.92, z * 0.23),
              v(x * 0.24, 0.98, z * 0.24),
            ],
            [0.015, 0.06, 0.05, 0.02],
            7,
          ),
        matt,
      );
      m.part(
        'walnut',
        (t) =>
          pipe(
            t,
            [
              v(x * 0.24, 0.96, z * 0.24),
              v(x * 0.27, 1.12, z * 0.27),
              v(x * 0.27 + 0.05, 1.19, z * 0.27),
              v(x * 0.27 + 0.1, 1.12 + i * 0.01, z * 0.27),
            ],
            0.017,
            5,
          ),
        satin,
      );
    }
    m.toy(
      {
        name: 'umbrella stand',
        kind: 'once',
        secs: 2.6,
        sound: 'quack',
        says: [
          'That one’s not an umbrella.',
          '“…” She was hoping you hadn’t noticed.',
          'Somebody took her home on the bus once. In the rain.',
          'She doesn’t open. We’ve tried.',
        ],
      },
      () => {
        m.part(
          'steel',
          (t) => {
            pipe(t, [v(0, 0.4, -0.06), v(0, 0.95, -0.06), v(0, 1.18, -0.04)], [0.06, 0.12, 0.08], 10);
          },
          matt,
        );
        m.part(
          'navy',
          (t) => {
            for (const s of [-1, 1]) egg(t, s * 0.1, 0.88, -0.02, 0.035, 0.25, 0.1, 8, 5);
          },
          matt,
        );
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, -0.05], by: 0.8, every: 2.6 }, () => {
          m.part(
            'mist',
            (t) => {
              pipe(
                t,
                [v(0, 1.12, -0.05), v(0, 1.4, -0.02), v(0, 1.62, -0.05), v(0, 1.75, -0.07)],
                [0.07, 0.045, 0.045, 0.055],
                9,
              );
              egg(t, 0, 1.78, -0.1, 0.075, 0.07, 0.1, 10, 7);
            },
            matt,
          );
          m.part(
            'navy',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  [v(s * 0.06, 1.8, -0.12), v(s * 0.05, 1.84, 0.0), v(s * 0.02, 1.79, 0.2)],
                  [0.02, 0.026, 0.003],
                  5,
                );
            },
            matt,
          );
          m.part(
            'marigold',
            (t) => pipe(t, [v(0, 1.77, -0.18), v(0, 1.75, -0.3), v(0, 1.72, -0.5)], [0.035, 0.026, 0.004], 7),
            satin,
          );
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.06, 1.8, -0.15, 0.024, 1, 7, 4);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.075, 1.8, -0.162, 0.012, 1, 5, 4);
            },
            shiny,
          );
        });
      },
    );
  },
});

/** A rowing boat, upside down, being painted, and a table in the meantime. */
export const upturned = piece({
  id: 'in_park_large_boat',
  name: 'Boat being painted',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 2.7, 2, 3.6, 0.1), skin: skin('tomato'), two: skin('snow') },
  build(o, m) {
    const k = o.w / 2;
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1]) {
          bx(t, s * k * 0.55, 0.5, 0, 0.1, 0.09, 1.0, 0.015);
          for (const z of [-0.4, 0.4])
            for (const q of [-1, 1])
              rod(t, v(s * k * 0.55 + q * 0.03, 0.52, z), v(s * k * 0.55 + q * 0.2, 0, z * 1.15), 0.027, 5);
        }
      },
      satin,
    );
    const n = 12;
    const at = (i: number, j: number): V3 => {
      const u = (i / n) * 2 - 1;
      const wide = 0.46 * Math.sqrt(Math.max(0, 1 - u * u * Math.sqrt(Math.abs(u))));
      const a = (j / 8) * Math.PI;
      return [u * k, 0.59 + Math.sqrt(Math.max(0, sin(a))) * (0.4 - 0.12 * u * u), cos(a) * wide];
    };
    // Half done: the old colour one end, the new one the other.
    for (const half of [0, 1])
      m.part(
        half ? o.two : o.skin,
        (t) => {
          for (let i = 0; i < n; i++)
            for (let j = 0; j < 8; j++)
              if ((i + (j % 3) * 0.5 >= 7.5 ? 1 : 0) === half)
                facing2(t, [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]);
        },
        { gloss: 0.8, crease: 50 },
      );
    m.part(
      'sunflower',
      (t) => {
        for (const s of [0, 8])
          pipe(
            t,
            Array.from({ length: n + 1 }, (_, i) => at(i, s)),
            0.03,
            5,
          );
        pipe(
          t,
          Array.from({ length: n + 1 }, (_, i) => {
            const q = at(i, 4);
            return v(q[0], q[1] + 0.01, 0);
          }),
          0.028,
          5,
        );
      },
      satin,
    );
    m.toy(
      {
        name: 'paintbrush',
        kind: 'once',
        secs: 2,
        sound: 'swish',
        says: [
          'Boat twelve. It used to be boat thirteen.',
          'Mind! It’s wet. It’s a boat. It’s ALWAYS wet.',
          'Sshlup. Sshlup. “You’ve missed a bit.”',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0.42, 0, 0], every: 0.8 }, () => {
          m.part('birch', (t) => rod(t, v(k * 0.28, 1.06, -0.2), v(k * 0.4, 1.3, -0.4), 0.018, 5), satin);
          m.part('ink', (t) => rod(t, v(k * 0.24, 1.0, -0.14), v(k * 0.28, 1.07, -0.21), 0.03, 6), matt);
        });
        m.part('steel', (t) => drum(t, -k * 0.55, -0.72, 0, 0.24, 0.15, 14, 0.01), shiny);
        m.part(
          'snow',
          (t) => {
            ring(t, -k * 0.55, 0.245, -0.72, 0, 0.13, 12);
            pipe(t, [v(-k * 0.55 + 0.1, 0.24, -0.84), v(-k * 0.55 + 0.11, 0.1, -0.865)], 0.022, 5);
          },
          shiny,
        );
        m.part(
          'snow',
          (t) => {
            for (const [x, z, r] of [
              [-k * 0.2, -0.75, 0.06],
              [k * 0.1, -0.66, 0.04],
              [-k * 0.36, -0.95, 0.045],
            ] as const)
              facing(
                t,
                Array.from({ length: 9 }, (_, i) =>
                  v(x + cos((i / 9) * TAU) * r, 0.012, z + sin((i / 9) * TAU) * r),
                ),
                [0, 1, 0],
              );
          },
          RAW,
        );
      },
    );
    m.solid(-k, k, -0.48, 0.48, 1);
    m.place([k * 0.35, 0, -0.95], 'work', 'work', 180);
  },
});

/** A lantern off a boat, on a rope. */
export const lantern = piece({
  id: 'in_park_large_lantern',
  name: 'Boat lantern',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 0.9, 0.3, 2.4, 0.1), skin: skin('teal') },
  build(o, m) {
    const y = -o.drop;
    m.part('birch', (t) => rod(t, v(0, 0, 0), v(0, y + 0.36, 0), 0.016, 5), matt);
    m.part(
      o.skin,
      (t) => {
        lathe(t, [p(0.19, y + 0.2), p(0.14, y + 0.29), p(0.05, y + 0.36), p(0, y + 0.37)], 14);
        drum(t, 0, 0, y - 0.18, y - 0.12, 0.16, 14, 0.015);
        around(4, (c, s) =>
          rod(t, v(c * 0.145, y - 0.13, s * 0.145), v(c * 0.145, y + 0.21, s * 0.145), 0.012, 4),
        );
      },
      satin,
    );
    m.toy(
      { name: 'lantern', sound: 'click', dusk: true, says: ['One if by land. Two if by pedalo.'] },
      () => {
        m.part(
          'bulb',
          (t) =>
            lathe(
              t,
              [p(0, y - 0.12), p(0.11, y - 0.1), p(0.125, y + 0.04), p(0.1, y + 0.19), p(0, y + 0.2)],
              12,
            ),
          lit,
        );
        m.lamp([0, y - 0.3, 0], 'bulb', 2, 5.4);
      },
    );
  },
});

/** Flags on a rope, and a life ring at each end. */
export const flags = piece({
  id: 'in_park_large_flags',
  name: 'Flags and life rings',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('How long', 3.4, 1.6, 8, 0.1) },
  build(o, m) {
    const k = o.w / 2;
    const n = Math.round(o.w / 0.34);
    const way = sag([-k, 0, -0.06], [k, 0, -0.06], 0.3, n);
    m.part('birch', (t) => pipe(t, way, 0.014, 4), matt);
    for (const [j, c] of (['tomato', 'sunflower', 'teal', 'snow', 'navy'] as const).entries())
      m.part(
        c,
        (t) => {
          for (let i = j; i < n; i += 5) {
            const [a, b] = [way[i]!, way[i + 1]!];
            facing2(t, [
              v(a[0] + 0.03, a[1], -0.05),
              v(b[0] - 0.03, b[1], -0.05),
              v(b[0] - 0.03, b[1] - 0.24, -0.06),
              v((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.17, -0.06),
              v(a[0] + 0.03, a[1] - 0.24, -0.06),
            ]);
          }
        },
        matt,
      );
    for (const c of [0, 1])
      m.part(
        c ? 'tomato' : 'snow',
        (t) => {
          for (const s of [-1, 1])
            for (let i = 0; i < 4; i++)
              pipe(
                t,
                Array.from({ length: 4 }, (_, q) => {
                  const a = ((i + c * 0.5 + (q / 3) * 0.5) / 4) * TAU;
                  return v(s * k + cos(a) * 0.24, -0.02 + sin(a) * 0.24, -0.09);
                }),
                0.075,
                8,
              );
        },
        satin,
      );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'park_large',
  name: 'Boat house',
  w: 12.2,
  d: 8,
  h: 3.8,
  floor: 'boards',
  paper: 'planks',
  paint: {
    floor: 'larch',
    floor2: 'honey',
    wall: 'cream',
    wall2: 'biscuit',
    trim: 'tomato',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
    metal: 'gold',
    wood: 'larch',
  },
  dim: 0.24,
  says: [
    'We only wanted ten minutes. That was Tuesday.',
    'Is it eleven already? Is it eleven still?',
    'He’s asked if it’s single.',
    'I’d like a boat with a lid, please.',
    'Can you hear me, number four? He can hear you, number four.',
    'I came in out of the maze. Is this still the maze?',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 2.2, h: 2.7, c: 'teal' },
    { kind: 'window', wall: 'front', along: 3.7, w: 2, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: -3.7, w: 2, h: 1.6, up: 1 },
    { kind: 'window', wall: 'right', along: 0.5, w: 2, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_park_large_hatch', wall: ['back', 0.2] },
    { p: 'in_park_large_clock', wall: ['back', -2.35, 2.75] },
    { p: 'in_park_large_oars', wall: ['back', -4.3], o: { n: 6 } },
    { p: 'in_park_large_jackets', wall: ['back', 3.65, 2.6] },
    { p: 'in_park_large_maze', wall: ['left', 0.7, 1.95] },
    { p: 'in_park_large_flags', wall: ['left', -2.2, 3.1], o: { w: 2.4 } },
    { p: 'in_park_large_slip', at: [2.6, 0, -0.5], deg: -4 },
    { p: 'in_park_large_swan', at: [0.05, 0, 0.35], deg: -78 },
    { p: 'in_park_large_stove', at: [-5.3, 0, 1.0], deg: 52 },
    { p: 'in_park_large_boat', at: [-3.0, 0, -1.0], deg: 20 },
    { p: 'in_park_large_stand', at: [2.35, 0, 3.4], deg: -8 },
    { p: 'in_park_large_lantern', at: [2.9, 0, 0.5], o: { drop: 0.7 } },
    { p: 'in_park_large_lantern', at: [-1.7, 0, -1.9], o: { drop: 1.1, skin: 'tomato' } },
    { p: 'in_chair', at: [-4.7, 0, 2.35], deg: 40 },
    { p: 'in_doormat', at: [0, 0, -3.6], o: { w: 1.7, skin: 'teal' } },
  ],
};
export default room;
