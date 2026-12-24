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
  round,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import { disc, during, eyes, facing2, flat, lit, matt, satin, shiny, smile, TAU } from './_towers';

/** The butterfly-roofed tower: an airline. One flight a day, and it stops at the flowers. */

const TOP: readonly P2[] = [
  p(0.03, 0.05),
  p(0.24, 0.42),
  p(0.52, 0.6),
  p(0.78, 0.55),
  p(0.84, 0.32),
  p(0.66, 0.08),
  p(0.32, -0.04),
  p(0.03, -0.02),
];
const LOW: readonly P2[] = [
  p(0.03, -0.03),
  p(0.34, -0.06),
  p(0.6, -0.16),
  p(0.62, -0.36),
  p(0.42, -0.5),
  p(0.2, -0.42),
  p(0.04, -0.12),
];
/**
 * A butterfly, 1.7 across, flying along −z, its wings in the x–z plane (their fore edge towards −z). They beat, by
 * `by`, every `every` seconds, if there's a toy to wait for or not.
 */
function butterfly(
  m: RoomMaker,
  a: string,
  b: string,
  body: string,
  by: number,
  every: number,
  waits: boolean,
  face?: () => void,
): void {
  for (const s of [-1, 1])
    m.move(
      { k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: s * by, every },
      () =>
        m.at({ tip: s * 14 }, () => {
          const lay = (line: readonly P2[], k: number, cx: number, cy: number, y: number) =>
            line.map(([x, z]) => v(s * (cx + (x - cx) * k), y, -(cy + (z - cy) * k)));
          for (const [c, line, k, cx, cy, y] of [
            [a, TOP, 1, 0, 0, 0],
            [a, LOW, 1, 0, 0, -0.004],
            [b, TOP, 0.62, 0.55, 0.32, 0.008],
            [b, LOW, 0.55, 0.42, -0.27, 0.006],
            ['snow', TOP, 0.24, 0.66, 0.42, 0.014],
            ['snow', LOW, 0.24, 0.48, -0.34, 0.012],
          ] as const)
            m.part(
              c,
              (t) => {
                facing(t, lay(line, k, cx, cy, y), [0, 1, 0]);
                facing(t, lay(line, k, cx, cy, -y - 0.006), [0, -1, 0]);
              },
              { gloss: 0.3, crease: 0 },
            );
        }),
      waits,
    );
  m.part(
    body,
    (t) => {
      pipe(
        t,
        [v(0, 0, 0.42), v(0, 0.02, 0.2), v(0, 0.03, -0.02), v(0, 0.05, -0.2)],
        [0.02, 0.055, 0.075, 0.06],
        9,
      );
      ball(t, 0, 0.1, -0.3, 0.12, 1, 12, 7);
      for (const s of [-1, 1]) {
        pipe(
          t,
          bend([s * 0.04, 0.19, -0.34], [s * 0.1, 0.38, -0.38], [s * 0.24, 0.4, -0.5], 5),
          [0.012, 0.011, 0.009],
          4,
        );
        ball(t, s * 0.24, 0.4, -0.5, 0.028, 1, 6, 4);
      }
    },
    { gloss: 0.3 },
  );
  face?.();
}

/** The runway, and the one flight. It gets there. */
export const flight = piece({
  id: 'in_c213_2_flight',
  name: 'Today’s flight',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    l: size('Runway', 7, 4, 10, 0.2),
    w: size('How wide', 1.3, 0.8, 2, 0.1),
    a: skin('marigold'),
    b: skin('sunflower', 'And'),
  },
  build(o, m) {
    const [x, z] = [o.l / 2, o.w / 2];
    m.part('slate', (t) => box(t, -x, x, 0, 0.014, -z, z, ['y-']), matt);
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const a = -x + 0.95 + (i / 8) * (o.l - 1.9);
          facing(
            t,
            [
              v(a - 0.2, 0.017, -0.03),
              v(a + 0.2, 0.017, -0.03),
              v(a + 0.2, 0.017, 0.03),
              v(a - 0.2, 0.017, 0.03),
            ],
            [0, 1, 0],
          );
        }
        for (const s of [-1, 1])
          for (let i = 0; i < 5; i++) {
            const b = (i - 2) * z * 0.36;
            facing(
              t,
              [
                v(s * (x - 0.12), 0.017, b - 0.055),
                v(s * (x - 0.5), 0.017, b - 0.055),
                v(s * (x - 0.5), 0.017, b + 0.055),
                v(s * (x - 0.12), 0.017, b + 0.055),
              ],
              [0, 1, 0],
            );
          }
      },
      flat,
    );
    // Lights down both sides: daisies, lit.
    m.part(
      'bulb',
      (t) => {
        for (let i = 0; i <= 10; i++)
          for (const s of [-1, 1]) ball(t, -x + (i / 10) * o.l, 0.06, s * (z + 0.08), 0.045, 1, 7, 4);
      },
      { glow: 1, casts: false },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i <= 10; i++)
          for (const s of [-1, 1]) disc(t, -x + (i / 10) * o.l, 0.022, s * (z + 0.08), 0.11, 7);
      },
      matt,
    );
    m.lamp([x * 0.55, 0.7, -z], 'bulb', 0.9, 3.6);
    m.lamp([-x * 0.55, 0.7, -z], 'bulb', 0.9, 3.6);
    // Halfway: the flower it always stops at.
    m.part(
      'leaf',
      (t) => pipe(t, bend([0.3, 0, z + 0.3], [0.2, 0.4, z + 0.3], [0.3, 0.75, z + 0.22], 4), 0.03, 6),
      matt,
    );
    m.part(
      'flamingo',
      (t) => {
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * TAU;
          ball(t, 0.3 + cos(a) * 0.17, 0.78, z + 0.22 + sin(a) * 0.17, 0.11, 0.5, 8, 4);
        }
      },
      satin,
    );
    m.part('sunflower', (t) => ball(t, 0.3, 0.82, z + 0.22, 0.1, 0.7, 9, 5), matt);
    m.toy(
      {
        name: 'the 2:15',
        kind: 'once',
        secs: 11,
        sound: 'whirr',
        says: [
          'Ladies, gentlemen and larvae, we are now cleared for a wander.',
          'It’s left! It’s come back. It’s left!',
          'Today’s flight goes to over there.',
          'We’re just stopping at this flower. We won’t be a minute. We’ll be ten.',
          'It’s on time. It doesn’t know what time.',
        ],
      },
      () => {
        m.move({ k: 'ride', way: [-(o.l - 1.6), 0, 0], every: 11.02, phase: 0 }, () =>
          m.move({ k: 'bob', way: [1.1, 0, 0], every: 5.5 }, () =>
            m.move({ k: 'bob', way: [0, 0.75, 0], every: 2.75 }, () =>
              m.move({ k: 'bob', way: [0, 0, 0.55], every: 5.5 }, () =>
                m.at({ at: [x - 0.8, 0.42, 0], deg: 90 }, () =>
                  m.at({ scale: 1.35 }, () => {
                    butterfly(m, o.a, o.b, 'umber', 0.6, 0.42, true, () => {
                      // Goggles, and a scarf that is mostly scarf.
                      m.part(
                        'gold',
                        (t) => {
                          for (const s of [-1, 1])
                            pipe(
                              t,
                              Array.from({ length: 11 }, (_, i) =>
                                v(
                                  s * 0.055 + cos((i / 10) * TAU) * 0.055,
                                  0.12 + sin((i / 10) * TAU) * 0.055,
                                  -0.41,
                                ),
                              ),
                              0.014,
                              5,
                            );
                          pipe(
                            t,
                            [
                              v(-0.11, 0.12, -0.39),
                              v(-0.125, 0.12, -0.3),
                              v(0, 0.13, -0.17),
                              v(0.125, 0.12, -0.3),
                              v(0.11, 0.12, -0.39),
                            ],
                            0.013,
                            5,
                          );
                        },
                        shiny,
                      );
                      m.part(
                        'snow',
                        (t) => {
                          for (const s of [-1, 1]) board(t, round(9, 0.05, s * 0.055, 0.12), -0.412, 0.012);
                        },
                        shiny,
                      );
                      m.part(
                        'ink',
                        (t) => {
                          for (const s of [-1, 1]) ball(t, s * 0.052, 0.115, -0.415, 0.022, 1, 6, 4);
                          smile(t, 0, 0.045, -0.405, 0.07, 0.007);
                        },
                        flat,
                      );
                      m.part(
                        'tomato',
                        (t) => {
                          hoop(t, 0, 0.03, -0.22, 0.075, 0.026, 11, 5);
                          pipe(
                            t,
                            [v(0.05, 0.05, -0.2), v(0.14, 0.1, 0.0), v(0.1, 0.06, 0.22), v(0.2, 0.12, 0.5)],
                            [0.03, 0.035, 0.035, 0.03],
                            5,
                          );
                        },
                        matt,
                      );
                    });
                  }),
                ),
              ),
            ),
          ),
        );
        for (let i = 0; i < 3; i++)
          during(m, 4.6 + i * 0.5, 5.4 + i * 0.5, () =>
            m.part(
              'neonpink',
              (t) => {
                const [hx, hy] = [0.3 + (i - 1) * 0.22, 1.15 + i * 0.16];
                board(
                  t,
                  [
                    p(hx, hy - 0.09),
                    p(hx + 0.1, hy + 0.02),
                    p(hx + 0.09, hy + 0.08),
                    p(hx + 0.04, hy + 0.1),
                    p(hx, hy + 0.05),
                    p(hx - 0.04, hy + 0.1),
                    p(hx - 0.09, hy + 0.08),
                    p(hx - 0.1, hy + 0.02),
                  ],
                  z,
                  0.03,
                );
              },
              lit,
            ),
          );
      },
    );
    m.place([0.4, 0, -z - 0.75], 'watch', 'stand', 180);
    m.place([-x + 1.2, 0, -z - 0.7], 'watch', 'stand', 200);
  },
});

/** The departure board. There is one departure, and it's a small airline. Bring your eyes. */
export const departures = piece({
  id: 'in_c213_2_board',
  name: 'Departures',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('The glass', 0.62, 0.3, 1, 0.02), skin: skin('gold') },
  build(o, m) {
    const y = 1.55;
    // It hangs, all of a hand wide, from a very tall post.
    m.part(
      'navy',
      (t) => {
        drum(t, 0, 0.35, 0, 0.07, 0.3, 16, 0.02);
        pipe(t, [v(0, 0.05, 0.35), v(0, 2.5, 0.35), v(0, 2.56, 0.2), v(0, 2.56, 0.05)], 0.04, 7);
        for (const s of [-1, 1]) pipe(t, [v(s * 0.07, 2.56, 0.05), v(s * 0.07, y + 0.07, 0.05)], 0.005, 3);
      },
      satin,
    );
    m.part('ink', (t) => box(t, -0.11, 0.11, y - 0.07, y + 0.07, 0.03, 0.07), satin);
    m.part(
      'neonyellow',
      (t) => {
        for (let i = 0; i < 3; i++)
          box(t, -0.09 + i * 0.03, 0.09, y + 0.03 - i * 0.035, y + 0.042 - i * 0.035, 0.026, 0.03, ['z+']);
      },
      { glow: 1, casts: false },
    );
    m.toy(
      {
        name: 'the departure board',
        kind: 'once',
        secs: 3,
        sound: 'type',
        says: [
          'Gate one. It’s the only gate. It’s a flower.',
          'Tickatickatick. Now boarding: her.',
          'Closer. Closer. That’s a smudge. Closer.',
        ],
      },
      () => {
        // The magnifying glass, and what you see in it.
        m.part(
          o.skin,
          (t) => {
            pipe(
              t,
              Array.from({ length: 29 }, (_, i) =>
                v(cos((i / 28) * TAU) * o.r, y + sin((i / 28) * TAU) * o.r, -0.35),
              ),
              0.05,
              7,
            );
          },
          shiny,
        );
        m.part(
          'walnut',
          (t) => {
            pipe(t, [v(0, y - o.r, -0.35), v(0, 0.06, -0.35)], [0.05, 0.065], 9);
            drum(t, 0, -0.35, 0, 0.07, 0.26, 16, 0.02);
          },
          { gloss: 0.8 },
        );
        m.part(
          'ink',
          (t) =>
            facing(
              t,
              round(28, o.r * 0.97).map(([a, b]) => v(a, y + b, -0.33)),
              [0, 0, -1],
            ),
          { gloss: 1 },
        );
        const row = (i: number) => y + o.r * (0.42 - i * 0.28);
        for (let i = 0; i < 4; i++) {
          const w = o.r * [0.72, 0.86, 0.86, 0.6][i]!;
          m.part(
            i ? 'neonyellow' : 'neonblue',
            (t) => {
              let a = w;
              for (let k = 0; a > -w * 0.4; k++) {
                const l = o.r * (0.14 + ((k * 5 + i * 3) % 4) * 0.06);
                box(
                  t,
                  Math.max(-w * 0.45, a - l),
                  a,
                  row(i) - o.r * 0.065,
                  row(i) + o.r * 0.065,
                  -0.345,
                  -0.335,
                  ['z+'],
                );
                a -= l + o.r * 0.06;
              }
            },
            { glow: 0.9, casts: false },
          );
        }
        // On time (a butterfly), and the others: not a butterfly yet.
        m.part(
          'neongreen',
          (t) => {
            for (const s of [-1, 1]) {
              board(t, round(8, o.r * 0.1, -o.r * 0.62 + s * o.r * 0.08, row(1) + o.r * 0.04), -0.35, 0.01);
              board(t, round(7, o.r * 0.065, -o.r * 0.62 + s * o.r * 0.06, row(1) - o.r * 0.07), -0.35, 0.01);
            }
          },
          { glow: 1, casts: false },
        );
        m.part(
          'neonpink',
          (t) => {
            for (let k = 0; k < 4; k++)
              board(t, round(7, o.r * 0.055, -o.r * 0.5 - k * o.r * 0.08, row(2)), -0.35, 0.01);
          },
          { glow: 1, casts: false },
        );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, y, 0], by: 0.5, every: 0.5 }, () =>
          m.part(
            'snow',
            (t) => {
              pipe(t, [v(-o.r * 0.72, y + o.r * 0.4, -0.39), v(-o.r * 0.42, y + o.r * 0.7, -0.39)], 0.02, 5);
            },
            lit,
          ),
        );
      },
    );
    m.part(
      'ice',
      (t) => {
        facing(
          t,
          round(28, o.r * 0.97).map(([a, b]) => v(a, y + b, -0.37)),
          [0, 0, -1],
        );
      },
      { clear: true, gloss: 1 },
    );
    m.lamp([0, y, -0.8], 'neonyellow', 0.45, 2.4);
    m.solidRound(0, -0.05, 0.62, 2.2);
    m.place([0.2, 0, -1.35], 'watch', 'stand', 180);
  },
});

const LEG = [0, 1, 2, 3, 4, 5, 6, 7];
/** A caterpillar, 1.7 m of her, walking to −x with her head up. */
function caterpillar(m: RoomMaker, a: string, b: string, shoes: boolean, every = 1.1): void {
  LEG.forEach((i) => {
    const x = 0.62 - i * 0.18;
    const y = 0.24 + (i > 5 ? (i - 5) * 0.2 : 0);
    m.move({ k: 'bob', way: [0, 0.07, 0], every, phase: i / 8 }, () => {
      m.part(
        i % 2 ? a : b,
        (t) =>
          ball(
            t,
            i > 5 ? 0.62 - 5 * 0.18 - (i - 5) * 0.1 : x,
            y,
            0,
            0.17 - (i === 0 ? 0.04 : 0),
            0.95,
            11,
            7,
          ),
        { gloss: 0.4 },
      );
      if (i < 6)
        m.part(
          shoes ? 'tomato' : a,
          (t) => {
            for (const s of [-1, 1])
              if (shoes) soft(t, x - 0.09, x + 0.05, 0, 0.08, s * 0.1 - 0.04, s * 0.1 + 0.04, 0.02);
              else ball(t, x, 0.05, s * 0.1, 0.04, 1, 6, 3);
          },
          shiny,
        );
    });
  });
  m.move({ k: 'bob', way: [0, 0.05, 0], every }, () =>
    m.at({ at: [-0.52, 0.84, 0], deg: 58 }, () => {
      m.part(
        a,
        (t) => {
          ball(t, 0, 0, 0, 0.21, 0.95, 13, 8);
          for (const s of [-1, 1]) {
            pipe(t, [v(s * 0.08, 0.17, 0), v(s * 0.13, 0.34, -0.03)], 0.016, 4);
          }
        },
        { gloss: 0.4 },
      );
      m.part(
        'tomato',
        (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.13, 0.36, -0.03, 0.045, 1, 7, 4);
        },
        shiny,
      );
      eyes(m, 0, 0.04, -0.17, 0.075, 0.05);
      m.part('ink', (t) => smile(t, 0, -0.075, -0.2, 0.1, 0.009), shiny);
      m.part('coral', (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.14, -0.05, -0.15, 0.03, 0.7, 6, 3);
      });
    }),
  );
}

/** Security. Shoes off, please. All of them. */
export const security = piece({
  id: 'in_c213_2_shoes',
  name: 'Shoes off, please',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('navy') },
  build(o, m) {
    // The arch.
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) soft(t, -0.72, -0.42, 0, 1.75, s * 0.52 - 0.09, s * 0.52 + 0.09, 0.04);
        soft(t, -0.74, -0.4, 1.7, 1.95, -0.62, 0.62, 0.05);
      },
      satin,
    );
    m.part(
      'neongreen',
      (t) => {
        for (let i = 0; i < 5; i++) ball(t, -0.42 + 0.02, 1.82, -0.4 + i * 0.2, 0.035, 1, 6, 4);
        for (const s of [-1, 1])
          box(t, -0.58, -0.56, 0.1, 1.68, s * 0.52 - s * 0.1 - 0.006, s * 0.52 - s * 0.1 + 0.006);
      },
      { glow: 1, casts: false },
    );
    // The belt, and on it, in trays: her shoes.
    m.at({ at: [-0.1, 0, 1.05] }, () => {
      m.part(
        'steel',
        (t) => {
          soft(t, -1.3, 1.3, 0.5, 0.6, -0.34, 0.34, 0.03);
          for (const s of [-1, 1]) soft(t, s * 1.05 - 0.08, s * 1.05 + 0.08, 0, 0.52, -0.28, 0.28, 0.02);
        },
        satin,
      );
      m.part('rubber', (t) => box(t, -1.26, 1.26, 0.6, 0.612, -0.27, 0.27, ['y-']), matt);
      m.toy(
        {
          name: 'the shoes',
          kind: 'once',
          secs: 3.2,
          sound: 'squeak',
          says: [
            'Shoes off, please. All of them. …All of them.',
            'She’s been doing this since Tuesday.',
            'Anything in your pockets? She hasn’t got pockets. She’s got feet.',
            'One’s gone missing. We’ve counted twice. It’s a lot of counting.',
          ],
        },
        () => {
          for (let k = 0; k < 3; k++)
            m.move({ k: 'bob', way: [-0.18, 0, 0], every: 1.6 }, () =>
              m.at({ at: [0.84 - k * 0.78, 0.612, 0] }, () => {
                m.part(
                  'lagoon',
                  (t) => {
                    box(t, -0.34, 0.34, 0, 0.02, -0.23, 0.23, ['y-']);
                    for (const s of [-1, 1]) {
                      box(t, -0.34, 0.34, 0, 0.09, s * 0.23 - 0.012, s * 0.23 + 0.012, ['y-']);
                      box(t, s * 0.34 - 0.012, s * 0.34 + 0.012, 0, 0.09, -0.23, 0.23, ['y-']);
                    }
                  },
                  satin,
                );
                m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.4, phase: k / 3 }, () =>
                  m.part(
                    'tomato',
                    (t) => {
                      for (let i = 0; i < 8; i++) {
                        const [a, b] = [-0.24 + (i % 4) * 0.16, i < 4 ? -0.11 : 0.1];
                        if (k === 2 && i === 6) continue;
                        soft(t, a - 0.055, a + 0.055, 0.02, 0.08, b - 0.09, b + 0.06, 0.025);
                        drum(t, a, b + 0.03, 0.06, 0.17, 0.045, 7, 0.01);
                      }
                    },
                    shiny,
                  ),
                );
              }),
            );
        },
      );
    });
    m.at({ at: [0.75, 0, 0], scale: 1.12 }, () => caterpillar(m, 'meadow', 'slime', false));
    m.solid(-0.75, -0.4, -0.65, -0.4, 1.9);
    m.solid(-0.75, -0.4, 0.4, 0.65, 1.9);
    m.solid(-1.4, 1.2, 0.71, 1.4, 0.7);
    m.solid(0, 1.6, -0.22, 0.22, 0.9);
    m.place([-0.1, 0, 1.72], 'work', 'stand', 0);
  },
});

/** Delayed. */
export const delayed = piece({
  id: 'in_c213_2_delayed',
  name: 'Chrysalis (delayed)',
  shelf: 'show',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 1.0, 0.2, 2, 0.05), skin: skin('pistachio') },
  build(o, m) {
    m.part(
      'walnut',
      (t) => pipe(t, bend([0.2, 0, 0.0], [0, -o.drop * 0.5, 0], [0, -o.drop, 0], 4), 0.02, 5),
      matt,
    );
    m.toy(
      {
        name: 'the delayed one',
        kind: 'once',
        secs: 2.8,
        sound: 'creak',
        says: [
          'Delayed. Fourteen days. She’s got a cushion.',
          'Five more minutes.',
          'She went in as a caterpillar. She’s asked not to be told.',
          'Do not disturb. Do not shake. All right, one shake.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.16, every: 0.7 }, () =>
          m.at({ at: [0, -o.drop, 0] }, () => {
            m.part(
              o.skin,
              (t) => {
                for (let i = 0; i < 7; i++) {
                  const r = [0.12, 0.22, 0.28, 0.29, 0.26, 0.2, 0.11][i]!;
                  lathe(
                    t,
                    [p(r * 0.86, -0.06 - i * 0.16), p(r, -0.14 - i * 0.16), p(r * 0.86, -0.22 - i * 0.16)],
                    14,
                  );
                }
                lathe(t, [p(0, 0.0), p(0.1, -0.06)], 14);
                lathe(t, [p(0.09, -1.17), p(0, -1.28)], 14);
              },
              { gloss: 0.6 },
            );
            // The face that has come out to see what the noise is, with its mask on.
            m.part('butter', (t) => ball(t, 0, -0.42, -0.2, 0.15, 0.95, 11, 7), { gloss: 0.3 });
            m.part(
              'plum',
              (t) => {
                soft(t, -0.15, 0.15, -0.43, -0.33, -0.36, -0.28, 0.035);
              },
              satin,
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1])
                  pipe(
                    t,
                    bend(
                      [s * 0.07 - 0.03, -0.38, -0.365],
                      [s * 0.07, -0.4, -0.367],
                      [s * 0.07 + 0.03, -0.38, -0.365],
                      3,
                    ),
                    0.007,
                    4,
                  );
              },
              flat,
            );
            m.part('ink', (t) => ball(t, 0, -0.5, -0.335, 0.025, 1, 6, 4), shiny);
            m.part(
              'coral',
              (t) => {
                pipe(t, bend([-0.2, -0.56, -0.12], [0, -0.68, -0.42], [0.2, -0.56, -0.12], 6), 0.06, 7);
              },
              matt,
            );
          }),
        ),
    );
    for (let i = 0; i < 3; i++)
      m.move({ k: 'ride', way: [0.14, 0.35, 0], every: 2.7, phase: i / 3 }, () =>
        m.at({ at: [0.32, -o.drop - 0.45, -0.2] }, () =>
          m.part(
            'snow',
            (t) => {
              const s = 0.05 + i * 0.012;
              pipe(t, [v(s, s, 0), v(-s, s, 0), v(s, -s, 0), v(-s, -s, 0)], 0.012, 4);
            },
            matt,
          ),
        ),
      );
  },
});

/** A flower to wait in. Gate one, gate two, and one that has shut for the night. */
export const gate = piece({
  id: 'in_c213_2_gate',
  name: 'Flower to wait in',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('flamingo'), n: count('Petals', 7, 5, 9) },
  build(o, m) {
    m.part(
      'leaf',
      (t) => {
        drum(t, 0, 0, 0, 0.12, 0.2, 12, 0.02);
        lathe(t, [p(0.08, 0.1), p(0.1, 0.24), p(0.3, 0.34)], 14);
        for (const s of [-1, 1])
          facing2(t, [
            v(s * 0.1, 0.03, 0),
            v(s * 0.42, 0.1, -0.12),
            v(s * 0.6, 0.03, 0),
            v(s * 0.42, 0.08, 0.12),
          ]);
      },
      satin,
    );
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const a = (i / o.n) * TAU;
          const [c, s] = [cos(a), sin(a)];
          const back = s > 0.2 ? 0.34 : 0.05;
          pipe(
            t,
            [
              v(c * 0.16, 0.36, s * 0.16),
              v(c * 0.36, 0.42, s * 0.36),
              v(c * 0.5, 0.46 + back * 0.6, s * 0.5),
              v(c * 0.56, 0.46 + back, s * 0.56),
            ],
            [0.12, 0.17, 0.155, 0.05],
            8,
          );
        }
      },
      { gloss: 0.3 },
    );
    m.part(
      'sunflower',
      (t) => {
        drum(t, 0, 0, 0.38, 0.47, 0.26, 16, 0.04);
      },
      matt,
    );
    m.place([0, 0.47, -0.02], 'rest', 'sit', 0);
  },
});

/** Nets are for tea bags. */
export const teaNet = piece({
  id: 'in_c213_2_net',
  name: 'Net, for tea bags',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('coral') },
  build(o, m) {
    m.part(
      'snow',
      (t) => {
        drum(t, 0, 0, 0, 0.03, 0.5, 24, 0.01);
        lathe(t, [p(0.2, 0.03), p(0.38, 0.2), p(0.42, 0.62), p(0.38, 0.62), p(0.34, 0.24)], 24);
        pipe(t, bend([-0.4, 0.5, 0], [-0.72, 0.42, 0], [-0.36, 0.18, 0], 6), 0.045, 7);
      },
      shiny,
    );
    m.part(o.skin, (t) => lathe(t, [p(0.412, 0.36), p(0.42, 0.46)], 24), satin);
    m.part('copper', (t) => disc(t, 0, 0.54, 0, 0.38, 24), { gloss: 1 });
    m.toy(
      {
        name: 'the net',
        kind: 'once',
        secs: 2.6,
        sound: 'splash',
        says: [
          'Nets are for tea bags. We’ve had a word with everybody.',
          'Got one! It’s Earl Grey.',
          'Milk? It’s mostly nectar here.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.34, 0], every: 1.3 }, () => {
          m.part('larch', (t) => pipe(t, [v(0.16, 0.78, 0), v(0.72, 1.5, 0.1)], 0.028, 6), satin);
          m.part('gold', (t) => hoop(t, 0, 0.74, 0, 0.2, 0.018, 18, 5), shiny);
          m.part('ice', (t) => lathe(t, [p(0.19, 0.73), p(0.15, 0.58), p(0.05, 0.46), p(0, 0.45)], 14), {
            clear: true,
            gloss: 0,
          });
          m.part(
            'biscuit',
            (t) => {
              soft(t, -0.08, 0.08, 0.5, 0.68, -0.04, 0.04, 0.02);
            },
            matt,
          );
          m.part('snow', (t) => pipe(t, [v(0, 0.68, 0), v(0.1, 0.8, -0.1), v(0.24, 0.62, -0.18)], 0.006, 3));
          m.part('leaf', (t) => box(t, 0.2, 0.3, 0.52, 0.62, -0.185, -0.175), matt);
        });
      },
    );
    m.solidRound(0, 0, 0.48, 0.8);
  },
});

/** The one that hangs from the roof, and thinks it is the roof. */
export const glider = piece({
  id: 'in_c213_2_glider',
  name: 'Butterfly, overhead',
  shelf: 'show',
  zero: 'ceiling',
  solid: 'none',
  params: {
    s: size('How big', 2, 1, 3, 0.1),
    drop: size('How far down', 0.8, 0.3, 2, 0.05),
    a: skin('coral'),
    b: skin('sunflower', 'And'),
  },
  build(o, m) {
    m.part('steel', (t) => {
      for (const s of [-1, 1]) pipe(t, [v(s * 0.1, 0, 0), v(0, -o.drop, 0)], 0.008, 3);
    });
    m.toy(
      {
        name: 'the big one',
        on: true,
        sound: 'swish',
        says: [
          'Mind your head. It’s on its break.',
          'That’s our long-haul. It’s been to the car park.',
          'Flap. …Flap. It’s saving itself.',
        ],
      },
      () =>
        m.at({ at: [0, -o.drop, 0], scale: o.s }, () =>
          butterfly(m, o.a, o.b, 'navy', 0.3, 3.4, true, () => {
            eyes(m, 0, 0.12, -0.38, 0.055, 0.035);
          }),
        ),
    );
  },
});

/** Baggage reclaim: a daisy, going round. Nobody has claimed the snail. */
export const reclaim = piece({
  id: 'in_c213_2_reclaim',
  name: 'Baggage reclaim',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.86, 0.5, 1.4, 0.02), skin: skin('snow'), n: count('Petals', 12, 7, 18) },
  build(o, m) {
    const r = o.r;
    m.part('leaf', (t) => drum(t, 0, 0, 0, 0.2, r * 0.62, 22, 0.03), satin);
    m.toy(
      {
        name: 'baggage reclaim',
        on: true,
        sound: 'whirr',
        says: [
          'That’s mine. No, that’s an acorn.',
          'Mine’s the matchbox with the ribbon on.',
          'The snail’s been round nine times. He says it’s the best holiday he’s had.',
          'We’ve lost a glove. It was somebody’s tent.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.09 }, () => {
          m.part(
            o.skin,
            (t) => {
              for (let i = 0; i < o.n; i++) {
                const a = (i / o.n) * TAU;
                const [c, s] = [cos(a), sin(a)];
                pipe(
                  t,
                  [
                    v(c * r * 0.3, 0.25, s * r * 0.3),
                    v(c * r * 0.72, 0.25, s * r * 0.72),
                    v(c * r * 0.98, 0.25, s * r * 0.98),
                  ],
                  [r * 0.1, r * 0.2, r * 0.13],
                  7,
                );
              }
            },
            { gloss: 0.4 },
          );
          m.part(
            'sunflower',
            (t) => {
              lathe(t, [p(r * 0.36, 0.26), p(r * 0.36, 0.42), p(r * 0.24, 0.54), p(0, 0.58)], 18);
            },
            matt,
          );
          const on = (i: number, make: () => void) =>
            m.at({ deg: i * 72 }, () => m.at({ at: [0, 0.25 + r * 0.16, -r * 0.7] }, make));
          // A matchbox with a ribbon, an acorn, a thimble, a very small suitcase with a sticker, and the snail.
          on(0, () => {
            m.part('lagoon', (t) => soft(t, -0.2, 0.2, 0, 0.15, -0.13, 0.13, 0.015), satin);
            m.part(
              'tomato',
              (t) => {
                box(t, -0.03, 0.03, 0, 0.158, -0.137, 0.137, ['y-']);
                box(t, -0.206, 0.206, 0, 0.156, -0.02, 0.02, ['y-']);
                for (const s of [-1, 1]) ball(t, s * 0.07, 0.185, 0, 0.055, 0.6, 8, 4);
              },
              satin,
            );
          });
          on(1, () => {
            m.part('biscuit', (t) => ball(t, 0, 0.12, 0, 0.125, 1.1, 12, 7), shiny);
            m.part(
              'umber',
              (t) => {
                lathe(t, [p(0.15, 0.17), p(0.13, 0.26), p(0, 0.3)], 12);
                pipe(t, [v(0, 0.28, 0), v(0.03, 0.38, 0)], 0.02, 5);
              },
              matt,
            );
          });
          on(2, () => {
            m.part(
              'steel',
              (t) => {
                lathe(t, [p(0.15, 0), p(0.11, 0.24), p(0.07, 0.29), p(0, 0.3)], 14);
                hoop(t, 0, 0.02, 0, 0.15, 0.018, 14, 5);
              },
              shiny,
            );
          });
          on(3, () => {
            m.part('coral', (t) => soft(t, -0.21, 0.21, 0.02, 0.3, -0.08, 0.08, 0.03), satin);
            m.part(
              'umber',
              (t) => {
                pipe(t, bend([-0.07, 0.29, 0], [0, 0.4, 0], [0.07, 0.29, 0], 5), 0.016, 5);
                for (const s of [-1, 1])
                  box(t, s * 0.12 - 0.02, s * 0.12 + 0.02, 0.02, 0.304, -0.085, 0.085, ['y-']);
              },
              satin,
            );
            m.part('sunflower', (t) => board(t, round(9, 0.05, 0, 0.17), -0.09, 0.012), flat);
          });
          on(4, () =>
            m.at({ deg: 90 }, () => {
              m.part(
                'butter',
                (t) =>
                  pipe(
                    t,
                    [v(0, 0.03, 0.22), v(0, 0.05, 0), v(0, 0.06, -0.18), v(0, 0.17, -0.24)],
                    [0.01, 0.06, 0.06, 0.055],
                    8,
                  ),
                { gloss: 0.6 },
              );
              m.part(
                'plum',
                (t) => pipe(t, [v(-0.07, 0.19, 0.03), v(0.07, 0.19, 0.03)], [0.14, 0.14], 14),
                shiny,
              );
              m.part(
                'periwinkle',
                (t) => {
                  for (const s of [-1, 1])
                    pipe(
                      t,
                      Array.from({ length: 12 }, (_, i) => {
                        const a = i * 0.75;
                        const q = 0.12 - i * 0.009;
                        return v(s * 0.078, 0.19 + sin(a) * q, 0.03 + cos(a) * q);
                      }),
                      0.012,
                      4,
                    );
                },
                shiny,
              );
              eyes(m, 0, 0.27, -0.25, 0.045, 0.032);
            }),
          );
        }),
    );
    m.solidRound(0, 0, r * 0.95, 0.5);
    m.place([0, 0, r + 0.45], 'watch', 'stand', 0);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C213-2',
  name: 'Butterfly-roofed tower',
  w: 11.4,
  d: 8.8,
  h: 4,
  dim: 0.4,
  floor: 'carpet',
  paper: 'half',
  paint: {
    wall: 'powder',
    wall2: 'coral',
    floor: 'meadow',
    floor2: 'meadow',
    trim: 'snow',
    wood: 'larch',
    one: 'coral',
    two: 'navy',
    three: 'sunflower',
  },
  says: [
    'Window seat? They’re all window.',
    'We apologise for the breeze.',
    'Hand luggage only. No hands? No luggage.',
    'Final call for the one flight.',
    'The captain’s seen a daisy. We may be some time.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.8, h: 2.6, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 3.3, w: 2.6, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'front', along: -3.3, w: 2.6, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'back', along: -0.2, w: 6.4, h: 1.7, up: 1.5, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -0.8, w: 2.6, h: 1.7, up: 1.5, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_c213_2_flight', at: [0.1, 0, -0.75], deg: -5, o: { l: 8.2, w: 1.4 } },
    { p: 'in_c213_2_shoes', at: [-3.2, 0, 2.05], deg: -4 },
    { p: 'in_c213_2_board', at: [0.6, 0, 2.7], o: { r: 0.66 } },
    { p: 'in_c213_2_gate', at: [3.0, 0, 2.7], deg: 10, o: { skin: 'flamingo' } },
    { p: 'in_c213_2_gate', at: [4.45, 0, 2.2], deg: 40, o: { skin: 'sunflower' } },
    { p: 'in_c213_2_gate', at: [4.6, 0, 0.75], deg: 70, o: { skin: 'periwinkle' } },
    { p: 'in_c213_2_net', at: [4.2, 0, -3.0], deg: 20 },
    { p: 'in_c213_2_delayed', at: [-4.6, 0, 0.7], o: { drop: 1.3 } },
    { p: 'in_c213_2_glider', at: [3.0, 0, 2.4], deg: 28, o: { s: 2, drop: 0.75 } },
    { p: 'in_tower_lamp', at: [-4.4, 0, -3.0], o: { drop: 0.4, skin: 'coral', power: 2.2 } },
    { p: 'in_c213_2_reclaim', at: [-3.9, 0, -2.9], o: { r: 0.86 } },
    { p: 'in_doormat', at: [0, 0, -4.0], o: { w: 1.5, skin: 'navy' } },
  ],
};
export default room;
