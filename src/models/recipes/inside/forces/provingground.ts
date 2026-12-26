import { pick, piece, size, skin } from '../../../../inside/furniture';
import type { PartOptions, RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  p,
  pipe,
  round,
  sin,
  star,
  v,
  type P2,
  type Tris,
} from '../../../../inside/shapes';
import {
  TAU,
  blot,
  bx,
  chip,
  critter,
  disc,
  dozing,
  egg,
  eyes,
  flat,
  half,
  mat,
  matt,
  mouse,
  ring,
  rod,
  shiny,
  warp,
} from './_toys';
import '../../../kit/shelves/insideHide';

/** Cardboard, all of it: a castle, a moon, a very good shark. Knock one down; it gets up. Mind the paint. */

/** The brown back of the box, seen at the edges, so that nobody is fooled. */
const card = (m: RoomMaker, line: readonly P2[], c: string, z = 0, thick = 0.05) => {
  m.part('crust', (t) => board(t, line, z - thick / 2, thick, 0), matt);
  m.part(
    c,
    (t) =>
      facing(
        t,
        line.map(([x, y]) => v(x, y, z - thick / 2 - 0.004)),
        [0, 0, -1],
      ),
    flat,
  );
};
const spots = (m: RoomMaker, c: string, z: number, make: (t: Tris) => void, o: PartOptions = flat) =>
  m.at({ at: [0, 0, z] }, () => m.part(c, make, o));
const leg = (m: RoomMaker, h: number) =>
  m.part(
    'crust',
    (t) => {
      rod(t, v(0, h * 0.7, 0.03), v(0, 0.02, 0.5), 0.03, 4);
      bx(t, 0, 0, 0.25, 0.08, 0.04, 0.6, 0.01);
    },
    matt,
  );

/** What is put up to be knocked down: a tap, and flat on its back; and up again. */
export const target = piece({
  id: 'in_provingground_target',
  name: 'Cardboard somebody',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {
    kind: pick('Who', ['shark', 'monster', 'moon', 'cow', 'king'], 'shark'),
    s: size('How big', 1, 0.6, 1.8, 0.05),
  },
  build(o, m) {
    const says = {
      shark: ['Dun-dun. Dun-dun. …It’s cardboard.', 'Best shark we’ve had. He’s a bit bent.'],
      monster: [
        'Raaargh! And down he goes. And up.',
        'He’s only cross because of his teeth. They’re painted on.',
      ],
      moon: ['The moon has set. The moon has risen. That’s a day’s work.', 'It’s cheese on the back.'],
      cow: ['Nobody wanted to knock the cow down. She does it herself.', 'Moo. (Flat.)'],
      king: ['“We are not amused.” Whump. “We are a bit.”', 'He gets up faster if you bow.'],
    }[o.kind];
    m.at({ scale: o.s }, () => {
      m.part(
        'crust',
        (t) => {
          bx(t, 0, 0, 0, 1.1, 0.08, 0.3, 0.02);
        },
        matt,
      );
      m.toy({ name: `cardboard ${o.kind}`, kind: 'once', secs: 2.2, sound: 'thump', says }, () =>
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.08, 0], by: 1.35, time: 0.22 }, () => {
          if (o.kind === 'shark') {
            card(
              m,
              [
                p(-0.98, 0.72),
                p(-0.6, 0.98),
                p(-0.12, 1.06),
                p(0.1, 1.42),
                p(0.24, 1.04),
                p(0.72, 0.8),
                p(1.0, 1.12),
                p(0.96, 0.42),
                p(0.68, 0.66),
                p(0.1, 0.42),
                p(-0.55, 0.4),
              ],
              'blue',
            );
            card(m, [p(-0.07, 0.08), p(0.07, 0.08), p(0.07, 0.6), p(-0.07, 0.6)], 'crust', 0.05);
            spots(m, 'ice', -0.034, (t) =>
              facing(
                t,
                [
                  v(-0.95, 0.68, 0),
                  v(-0.5, 0.7, 0),
                  v(0.1, 0.62, 0),
                  v(0.6, 0.66, 0),
                  v(0.1, 0.44, 0),
                  v(-0.55, 0.42, 0),
                ],
                [0, 0, -1],
              ),
            );
            spots(m, 'ink', -0.04, (t) => {
              facing(
                t,
                round(10, 0.05, -0.62, 0.82).map(([a, b]) => v(a, b, 0)),
                [0, 0, -1],
              );
              facing(t, [v(-0.9, 0.64, 0), v(-0.36, 0.67, 0), v(-0.62, 0.48, 0)], [0, 0, -1]);
            });
            spots(m, 'snow', -0.046, (t) => {
              for (let i = 0; i < 4; i++)
                facing(
                  t,
                  [
                    v(-0.84 + i * 0.12, 0.645, 0),
                    v(-0.74 + i * 0.12, 0.65, 0),
                    v(-0.79 + i * 0.12, 0.575, 0),
                  ],
                  [0, 0, -1],
                );
            });
          } else if (o.kind === 'monster') {
            card(
              m,
              [
                p(-0.62, 0.08),
                p(0.62, 0.08),
                p(0.7, 1.0),
                p(0.58, 1.42),
                p(0.66, 1.74),
                p(0.4, 1.56),
                p(0, 1.64),
                p(-0.4, 1.56),
                p(-0.66, 1.74),
                p(-0.58, 1.42),
                p(-0.7, 1.0),
              ],
              'slime',
            );
            spots(m, 'leaf', -0.034, (t) => {
              for (const [x, y, r] of [
                [-0.4, 0.4, 0.1],
                [0.42, 0.55, 0.13],
                [0.3, 0.24, 0.07],
                [-0.46, 0.75, 0.07],
              ] as const)
                facing(
                  t,
                  round(10, r, x, y).map(([a, b]) => v(a, b, 0)),
                  [0, 0, -1],
                );
            });
            spots(m, 'snow', -0.036, (t) => {
              for (const s of [-1, 1])
                facing(
                  t,
                  round(14, 0.17, s * 0.24, 1.28).map(([a, b]) => v(a, b, 0)),
                  [0, 0, -1],
                );
            });
            spots(m, 'ink', -0.042, (t) => {
              for (const s of [-1, 1])
                facing(
                  t,
                  round(9, 0.065, s * 0.21, 1.25).map(([a, b]) => v(a, b, 0)),
                  [0, 0, -1],
                );
              facing(t, [v(-0.42, 0.98, 0), v(0.42, 0.98, 0), v(0.3, 0.7, 0), v(-0.3, 0.7, 0)], [0, 0, -1]);
            });
            spots(m, 'snow', -0.048, (t) => {
              for (let i = 0; i < 5; i++)
                facing(
                  t,
                  [
                    v(-0.38 + i * 0.155, 0.98, 0),
                    v(-0.24 + i * 0.155, 0.98, 0),
                    v(-0.31 + i * 0.155, 0.86, 0),
                  ],
                  [0, 0, -1],
                );
            });
          } else if (o.kind === 'moon') {
            card(m, round(26, 0.68, 0, 0.92), 'butter');
            spots(m, 'honey', -0.034, (t) => {
              for (const [x, y, r] of [
                [-0.34, 1.2, 0.13],
                [0.42, 0.72, 0.1],
                [0.1, 0.44, 0.08],
                [0.32, 1.28, 0.06],
              ] as const)
                facing(
                  t,
                  round(12, r, x, y).map(([a, b]) => v(a, b, 0)),
                  [0, 0, -1],
                );
            });
            m.at({ at: [0, 0, -0.03] }, () => {
              dozing(m, 0.98, -0.01, 0.2, 0.09);
              m.part(
                'coral',
                (t) => {
                  for (const s of [-1, 1])
                    facing(
                      t,
                      round(10, 0.07, s * 0.34, 0.84).map(([a, b]) => v(a, b, -0.008)),
                      [0, 0, -1],
                    );
                },
                flat,
              );
              m.part(
                'ink',
                (t) =>
                  pipe(t, bend([-0.12, 0.78, -0.01], [0, 0.68, -0.01], [0.12, 0.78, -0.01], 4), 0.016, 4),
                flat,
              );
            });
          } else if (o.kind === 'cow') {
            card(
              m,
              [
                p(-0.75, 0.08),
                p(-0.55, 0.08),
                p(-0.5, 0.4),
                p(0.35, 0.4),
                p(0.4, 0.08),
                p(0.6, 0.08),
                p(0.66, 0.86),
                p(0.62, 1.06),
                p(-0.4, 1.06),
                p(-0.5, 1.22),
                p(-0.68, 1.3),
                p(-0.98, 1.1),
                p(-0.98, 0.9),
                p(-0.72, 0.84),
              ],
              'snow',
            );
            spots(m, 'ink', -0.034, (t) => {
              blotUp(t, 0.1, 0.8, 0.2, 1);
              blotUp(t, 0.5, 0.95, 0.11, 2);
              blotUp(t, -0.4, 0.62, 0.12, 4);
              facing(
                t,
                round(8, 0.035, -0.75, 1.12).map(([a, b]) => v(a, b, 0)),
                [0, 0, -1],
              );
            });
            spots(m, 'icing', -0.036, (t) => {
              facing(
                t,
                round(10, 0.1, -0.92, 1.0).map(([a, b]) => v(a, b, 0)),
                [0, 0, -1],
              );
              facing(
                t,
                round(9, 0.1, 0.22, 0.42).map(([a, b]) => v(a, b, 0)),
                [0, 0, -1],
              );
            });
          } else {
            card(m, [p(-0.55, 0.08), p(0.55, 0.08), p(0.34, 0.92), p(-0.34, 0.92)], 'poppy');
            card(m, round(18, 0.3, 0, 1.16), 'peach', -0.03);
            card(
              m,
              [
                p(-0.3, 1.36),
                p(0.3, 1.36),
                p(0.38, 1.78),
                p(0.16, 1.56),
                p(0, 1.82),
                p(-0.16, 1.56),
                p(-0.38, 1.78),
              ],
              'sunflower',
              -0.05,
            );
            spots(m, 'snow', -0.038, (t) => {
              chip(t, 0, 0.08, 0, 0.18, 0.8);
            });
            spots(m, 'umber', -0.066, (t) => {
              facing(
                t,
                [v(-0.26, 1.08, 0), v(0.26, 1.08, 0), v(0.12, 0.82, 0), v(-0.12, 0.82, 0)],
                [0, 0, -1],
              );
            });
            spots(m, 'ink', -0.07, (t) => {
              for (const s of [-1, 1])
                facing(
                  t,
                  round(8, 0.035, s * 0.11, 1.22).map(([a, b]) => v(a, b, 0)),
                  [0, 0, -1],
                );
            });
          }
        }),
      );
      if (o.kind === 'moon') m.part('crust', (t) => bx(t, 0, 0.06, 0.0, 0.14, 0.22, 0.05, 0.01), matt);
      m.solid(-0.7, 0.7, -0.15, 0.15, 1.2);
    });
  },
});
const blotUp = (t: Tris, x: number, y: number, r: number, seed: number): void => {
  const n = 14;
  const at = (i: number) => {
    const a = (i / n) * TAU;
    const q = r * (0.82 + 0.16 * sin(a * 3 + seed));
    return v(x + cos(a) * q, y + sin(a) * q, 0);
  };
  for (let i = 0; i < n; i++) facing(t, [v(x, y, 0), at(i), at((i + 1) % n)], [0, 0, -1]);
};

/** A castle out of boxes: two towers and a gate, with the tape showing. */
export const castle = piece({
  id: 'in_provingground_castle',
  name: 'Cardboard castle',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 4.2, 2.5, 6, 0.1), h: size('Height', 2.5, 1.6, 3.4, 0.1), skin: skin('waffle') },
  build(o, m) {
    const x = o.w / 2;
    const teeth = (x0: number, x1: number, y: number, n: number): P2[] => {
      const out: P2[] = [p(x0, 0), p(x1, 0)];
      const s = (x1 - x0) / (n * 2 - 1);
      for (let i = 0; i < n; i++)
        out.push(
          p(x1 - i * 2 * s, y + 0.2),
          p(x1 - (i * 2 + 1) * s, y + 0.2),
          ...(i < n - 1 ? [p(x1 - (i * 2 + 1) * s, y), p(x1 - (i * 2 + 2) * s, y)] : []),
        );
      return out;
    };
    for (const s of [-1, 1])
      m.part(
        o.skin,
        (t) => {
          board(t, teeth(s * (x - 0.55) - 0.55, s * (x - 0.55) + 0.55, o.h - 0.2, 3), -0.95, 0.9, 0);
        },
        { gloss: 0.03, crease: 0 },
      );
    m.part(
      `${o.skin}-`,
      (t) =>
        board(
          t,
          teeth(-x + 1.1, x - 1.1, o.h * 0.62, Math.max(2, Math.round((o.w - 2.2) / 0.5))),
          -0.6,
          0.3,
          0,
        ),
      { gloss: 0.03, crease: 0 },
    );
    // Stones, drawn with the big felt pen. The door is two flaps.
    m.part(
      'umber',
      (t) => {
        for (const s of [-1, 1])
          for (const [a, b] of [
            [-0.3, 0.45],
            [0.2, 0.8],
            [-0.2, 1.75],
            [0.28, 1.95],
            [0.3, 0.3],
          ] as const) {
            const cx = s * (x - 0.55) + a;
            chip(t, cx, b * (o.h / 2.5), -0.955, 0.26, 0.02);
            chip(t, cx, b * (o.h / 2.5) + 0.13, -0.955, 0.26, 0.02);
            chip(t, cx - 0.13, b * (o.h / 2.5), -0.955, 0.02, 0.14);
            chip(t, cx + 0.13, b * (o.h / 2.5), -0.955, 0.02, 0.15);
          }
      },
      flat,
    );
    m.part(
      'ink',
      (t) => {
        board(
          t,
          [p(-0.42, 0), p(0.42, 0), p(0.42, 0.8), p(0.26, 1.08), p(0, 1.18), p(-0.26, 1.08), p(-0.42, 0.8)],
          -0.62,
          0.02,
          0,
        );
        for (const s of [-1, 1])
          board(
            t,
            [
              p(s * (x - 0.55) - 0.12, 1.2),
              p(s * (x - 0.55) + 0.12, 1.2),
              p(s * (x - 0.55) + 0.12, 1.5),
              p(s * (x - 0.55), 1.62),
              p(s * (x - 0.55) - 0.12, 1.5),
            ],
            -0.965,
            0.015,
            0,
          );
      },
      flat,
    );
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1])
          facing(
            t,
            [v(s * 0.42, 0, -0.63), v(s * 0.8, 0, -0.85), v(s * 0.8, 0.82, -0.85), v(s * 0.42, 0.98, -0.63)],
            [-s * 0.5, 0, -1],
          );
      },
      flat,
    );
    m.part(
      'butter',
      (t) => {
        for (const [a, b, w, h] of [
          [-x + 0.3, 1.0, 0.5, 0.12],
          [x - 0.75, 0.62, 0.4, 0.12],
          [x - 0.1, o.h - 0.6, 0.24, 0.12],
        ] as const)
          chip(t, a, b, -0.958, w, h);
      },
      { ...flat, gloss: 0.7 },
    );
    // Two flags on canes, and somebody at home.
    for (const s of [-1, 1])
      m.move(
        {
          k: 'swing',
          axis: [0, 0, 1],
          at: [s * (x - 0.55), o.h, -0.5],
          by: 0.05,
          every: 2.2,
          phase: s > 0 ? 0 : 0.4,
        },
        () => {
          m.part(
            'larch',
            (t) => rod(t, v(s * (x - 0.55), o.h - 0.25, -0.5), v(s * (x - 0.55), o.h + 0.65, -0.5), 0.018, 5),
            half,
          );
          m.part(
            s < 0 ? 'poppy' : 'blue',
            (t) => {
              for (const f of [-1, 1])
                facing(
                  t,
                  [
                    v(s * (x - 0.55), o.h + 0.64, -0.5),
                    v(s * (x - 0.55), o.h + 0.3, -0.5),
                    v(s * (x - 0.55) - 0.48, o.h + 0.47, -0.5),
                  ],
                  [0, 0, f],
                );
            },
            flat,
          );
        },
        false,
      );
    m.toy(
      {
        name: 'castle',
        kind: 'once',
        secs: 2,
        sound: 'creak',
        says: [
          '“Halt! Who goes there?” It’s the mouse. He lives here now.',
          'It used to be a fridge. The fridge came in it.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.26, 0], every: 2 }, () =>
          m.at({ at: [0, o.h * 0.62 - 0.14, -0.42], scale: 1.4 }, () => mouse(m, 'mist')),
        ),
    );
    m.solid(-x, x, -0.95, 0, 1.6);
  },
});

/** A road that goes nowhere, round and round, with a very fast very small car. */
export const track = piece({
  id: 'in_provingground_track',
  name: 'Test track',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1.35, 0.8, 2.2, 0.05), skin: skin('poppy') },
  build(o, m) {
    m.part('gunmetal', (t) => ring(t, 0, 0.012, 0, o.r - 0.26, o.r + 0.26, 40), { ...flat, gloss: 0 });
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU;
          ring(t, 0, 0.02, 0, o.r - 0.025, o.r + 0.025, 2, a, a + 0.2);
        }
        for (let i = 0; i < 6; i++)
          for (let k = 0; k < 2; k++)
            if ((i + k) % 2)
              mat(t, o.r - 0.26 + i * 0.087, o.r - 0.26 + (i + 1) * 0.087, -0.09 + k * 0.09, k * 0.09, 0.022);
      },
      flat,
    );
    m.part('leaf', (t) => disc(t, 0, 0.012, 0, o.r - 0.3, 30), { ...flat, gloss: 0 });
    m.toy(
      {
        name: 'test car',
        kind: 'once',
        secs: 4,
        sound: 'whirr',
        says: [
          'Vrrrm. A new record. Nobody timed it.',
          'It’s tested the left turn. Only the left turn.',
          'Fifty laps. It’s not tired. I am.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.5 }, () =>
          m.at({ at: [o.r, 0.01, 0] }, () => {
            m.part(
              o.skin,
              (t) => {
                bx(t, 0, 0.07, 0, 0.27, 0.12, 0.52, 0.05);
                bx(t, 0, 0.17, 0.05, 0.21, 0.11, 0.24, 0.045);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1])
                  for (const z of [-0.16, 0.16])
                    warp(
                      t,
                      (q) => drum(q, 0, 0, -0.03, 0.03, 0.07, 10, 0.015),
                      (a, b, c) => [s * 0.13 + b, 0.07 + a, z + c],
                    );
              },
              half,
            );
            m.part(
              'snow',
              (t) => {
                bx(t, 0, 0.186, 0, 0.07, 0.008, 0.5, 0.002);
                for (const s of [-1, 1]) ball(t, s * 0.08, 0.13, -0.26, 0.028, 1, 6, 4);
              },
              shiny,
            );
          }),
        ),
    );
    m.at({ at: [0, 0, 0.1], deg: 14, scale: 0.7 }, () => {
      const who = [
        p(-0.5, 0),
        p(0.5, 0),
        p(0.62, 0.5),
        p(0.45, 0.95),
        p(0, 1.1),
        p(-0.45, 0.95),
        p(-0.62, 0.5),
      ];
      card(m, who, 'leaf-');
      m.part(
        'poppy',
        (t) => {
          for (const [a, b] of [
            [-0.3, 0.5],
            [0.24, 0.72],
            [0.1, 0.32],
            [-0.12, 0.86],
            [0.42, 0.42],
          ] as const)
            facing(
              t,
              round(8, 0.06, a, b).map(([q, w]) => v(q, w, -0.034)),
              [0, 0, -1],
            );
        },
        flat,
      );
      leg(m, 0.9);
    });
  },
});

/** Pots of paint, a ladder nobody goes up, and a monster half done. Behind it: a sandwich, and the painter. */
export const easel = piece({
  id: 'in_provingground_paint',
  name: 'Painter’s corner',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('flamingo') },
  build(o, m) {
    const line = [
      p(-0.95, 0),
      p(0.95, 0),
      p(1.05, 0.9),
      p(0.82, 1.35),
      p(0.98, 1.75),
      p(0.55, 1.6),
      p(0.2, 1.72),
      p(-0.2, 1.72),
      p(-0.55, 1.6),
      p(-0.98, 1.75),
      p(-0.82, 1.35),
      p(-1.05, 0.9),
    ];
    m.part('crust', (t) => board(t, line, -0.03, 0.06, 0), matt);
    // Painted as far as the sandwich.
    m.part(
      o.skin,
      (t) =>
        facing(
          t,
          [
            v(-1.0, 0.45, -0.036),
            v(-0.3, 0.62, -0.036),
            v(0.25, 0.5, -0.036),
            v(1.0, 0.74, -0.036),
            v(1.05, 0.9, -0.036),
            v(0.82, 1.35, -0.036),
            v(0.98, 1.75, -0.036),
            v(0.55, 1.6, -0.036),
            v(0.2, 1.72, -0.036),
            v(-0.2, 1.72, -0.036),
            v(-0.55, 1.6, -0.036),
            v(-0.98, 1.75, -0.036),
            v(-0.82, 1.35, -0.036),
            v(-1.05, 0.9, -0.036),
          ],
          [0, 0, -1],
        ),
      flat,
    );
    m.part(
      'snow',
      (t) =>
        facing(
          t,
          round(18, 0.27, 0, 1.24).map(([a, b]) => v(a, b, -0.042)),
          [0, 0, -1],
        ),
      flat,
    );
    m.part(
      'ink',
      (t) => {
        facing(
          t,
          round(10, 0.1, 0.06, 1.2).map(([a, b]) => v(a, b, -0.048)),
          [0, 0, -1],
        );
        facing(
          t,
          [v(-0.5, 0.9, -0.042), v(0.5, 0.94, -0.042), v(0.32, 0.72, -0.042), v(-0.32, 0.7, -0.042)],
          [0, 0, -1],
        );
      },
      flat,
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 4; i++)
          facing(
            t,
            [
              v(-0.42 + i * 0.22, 0.905 + i * 0.008, -0.048),
              v(-0.24 + i * 0.22, 0.91 + i * 0.008, -0.048),
              v(-0.33 + i * 0.22, 0.8, -0.048),
            ],
            [0, 0, -1],
          );
      },
      flat,
    );
    m.at({ at: [0.6, 0, 0] }, () => leg(m, 1.6));
    m.at({ at: [-0.6, 0, 0] }, () => leg(m, 1.6));
    // The painter comes up to look at you, chews, and goes down again.
    m.toy(
      {
        name: 'painter',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: [
          '“I’m working.” (Cheese and pickle.)',
          'He’s been on the last bit since lunch. Last lunch.',
          '“It’s meant to have one eye. Now it is.”',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.3, 0], every: 3 }, () =>
          m.at({ at: [-0.42, 1.0, 0.36], deg: -10, scale: 1.3 }, () =>
            critter(m, {
              c: 'oat',
              belly: 'snow',
              muzzle: 'snow',
              inner: 'icing',
              arms: 'up',
              head: () => {
                m.part(
                  'blue',
                  (t) => {
                    warp(
                      t,
                      (q) => drum(q, 0, 0, 0, 0.09, 0.24, 14, 0.04),
                      (a, b, c) => [a + 0.05, 0.13 + b + a * 0.15, c],
                    );
                    ball(t, 0.05, 0.25, 0, 0.025, 1, 6, 4);
                  },
                  matt,
                );
              },
              body: () => {
                m.part(
                  'bread',
                  (t) => {
                    bx(t, -0.36, 0.76, -0.1, 0.26, 0.05, 0.2, 0.02);
                    bx(t, -0.36, 0.84, -0.1, 0.26, 0.05, 0.2, 0.02);
                  },
                  matt,
                );
                m.part('leaf', (t) => bx(t, -0.36, 0.8, -0.1, 0.29, 0.03, 0.22, 0.01), half);
              },
            }),
          ),
        ),
    );
    for (const [i, c] of ['poppy', 'sunflower', 'blue', 'slime'].entries()) {
      const [x, z] = [1.35 - (i % 2) * 0.4, -0.15 - Math.floor(i / 2) * 0.42];
      m.part(
        'steel',
        (t) => {
          drum(t, x, z, 0, 0.27, 0.15, 14, 0.015);
        },
        half,
      );
      m.part(
        c,
        (t) => {
          drum(t, x, z, 0.262, 0.28, 0.14, 14, 0.002);
          drum(t, x, z, 0.08, 0.2, 0.152, 14, 0.002);
        },
        shiny,
      );
    }
    m.part(
      o.skin,
      (t) => {
        blot(t, 0.4, 0.012, -0.55, 0.3, 2, 14, 0.7);
      },
      { ...flat, gloss: 0.9 },
    );
    m.part(
      'blue',
      (t) => {
        blot(t, 1.15, 0.013, -1.0, 0.18, 4, 12, 0.8);
      },
      { ...flat, gloss: 0.9 },
    );
    m.solid(-1, 1, -0.05, 0.05, 1.4);
    m.solid(0.8, 1.55, -0.75, 0.05, 0.4);
  },
});

/** The stall where the bean bags are, and a row of tins that would rather not. */
export const stall = piece({
  id: 'in_provingground_stall',
  name: 'Bean bags',
  shelf: 'fun',
  zero: 'middle',
  params: { w: size('Width', 1.8, 1.2, 3, 0.1), a: skin('poppy'), b: skin('snow', 'And') },
  build(o, m) {
    const n = 6;
    for (const odd of [0, 1])
      m.part(
        odd ? o.b : o.a,
        (t) => {
          for (let i = odd; i < n; i += 2)
            bx(t, -o.w / 2 + ((i + 0.5) * o.w) / n, 0, -0.02, o.w / n, 0.78, 0.5, 0.004);
        },
        half,
      );
    m.part('larch', (t) => bx(t, 0, 0.77, 0, o.w + 0.14, 0.07, 0.66, 0.025), half);
    for (const [i, c] of ['teal', 'sunflower', 'flamingo', 'blue', 'leaf'].entries())
      m.part(
        c,
        (t) => egg(t, [(i - 2) * (o.w * 0.17), 0.89, 0.05 + (i % 2) * 0.12 - 0.08], 0.12, 0.065, 0.1, 9, 5),
        matt,
      );
    m.place([0.1, 0, -0.75], 'play', 'work', 180);
    m.place([0.1, 0, 0.7], 'work', 'work', 0);
  },
});

/** The weather: a sun and two clouds, on strings, from the same fridge box. */
export const weather = piece({
  id: 'in_provingground_weather',
  name: 'Cardboard weather',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 4, 2, 7, 0.1) },
  build(o, m) {
    const puff = (x: number, y: number, k: number, way: number) =>
      m.move(
        { k: 'swing', axis: [0, 0, 1], at: [x, y + 1.2, -0.12], by: 0.04, every: 3.2, phase: way },
        () => {
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1])
                rod(t, v(x + s * 0.3 * k, y, -0.12), v(x + s * 0.3 * k, y + 1.1, -0.12), 0.006, 3);
            },
            { casts: false },
          );
          m.at({ at: [x, y, -0.12] }, () =>
            card(
              m,
              [
                p(-0.62 * k, -0.18 * k),
                p(0.62 * k, -0.18 * k),
                p(0.72 * k, 0.02 * k),
                p(0.55 * k, 0.2 * k),
                p(0.36 * k, 0.2 * k),
                p(0.2 * k, 0.4 * k),
                p(-0.08 * k, 0.42 * k),
                p(-0.26 * k, 0.24 * k),
                p(-0.52 * k, 0.24 * k),
                p(-0.72 * k, 0.04 * k),
              ],
              'snow',
            ),
          );
        },
      );
    puff(-o.w * 0.36, 0.1, 1.05, 0);
    puff(o.w * 0.4, -0.25, 0.8, 0.5);
    m.at({ at: [0, 0.1, -0.1] }, () => {
      m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: 0.03 }, () =>
        card(m, star(12, 0.62, 0.42), 'sunflower'),
      );
      m.at({ at: [0, 0, -0.05] }, () => {
        card(m, round(20, 0.38), 'butter');
        eyes(m, 0.06, -0.05, 0.12, 0.035);
        m.part(
          'ink',
          (t) => pipe(t, bend([-0.13, -0.08, -0.04], [0, -0.18, -0.04], [0.13, -0.08, -0.04], 4), 0.014, 4),
          flat,
        );
      });
    });
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'provingground',
  name: 'Cardboard kingdom',
  w: 13.2,
  d: 8.6,
  h: 3.4,
  floor: 'check',
  paint: { wall: 'pool', wall2: 'sky', floor: 'meadow', floor2: 'leaf', trim: 'snow', wood: 'larch' },
  says: [
    'It got up again! It always gets up again.',
    'The shark’s very lifelike. From the front.',
    'Test complete: cardboard is cardboard.',
    'Don’t lean on the castle.',
    'Who’s eating behind the monster?',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.4, w: 1.7, h: 2.3, c: 'poppy' },
    { kind: 'window', wall: 'left', along: 0.6, w: 2.2, h: 1.4, up: 1.3, bars: 'cross' },
  ],
  pieces: [
    { p: 'in_provingground_weather', wall: ['back', -3.4, 2.4], o: { w: 4 } },
    { p: 'in_provingground_castle', wall: ['back', 2.6], o: { w: 4.4, h: 2.4 } },
    { p: 'in_provingground_target', at: [5.0, 0, 1.0], deg: -16, o: { kind: 'king', s: 1 } },
    { p: 'in_provingground_target', at: [3.0, 0, 1.45], deg: -6, o: { kind: 'shark', s: 1.05 } },
    { p: 'in_provingground_target', at: [0.7, 0, 1.7], deg: 0, o: { kind: 'moon', s: 1 } },
    { p: 'in_provingground_target', at: [-1.25, 0, 2.1], deg: 8, o: { kind: 'cow', s: 1.05 } },
    { p: 'in_provingground_stall', at: [2.6, 0, -1.9], deg: -4 },
    { p: 'in_provingground_paint', at: [-4.1, 0, 1.75], deg: 20 },
    { p: 'in_provingground_track', at: [-3.8, 0, -1.9] },
    { p: 'in_see_through', at: [-0.4, 0, -0.75], deg: 12, o: { of: 'car', skin: 'violet', s: 1.1 } },
    { p: 'in_toys_lantern', at: [2.6, 0, 0.2], o: { drop: 0, skin: 'poppy', power: 3.3, s: 1.6 } },
    { p: 'in_toys_lantern', at: [-2.9, 0, 0.0], o: { drop: 0, skin: 'poppy', power: 3.3, s: 1.6 } },
    { p: 'in_doormat', at: [0.4, 0, -3.85], o: { w: 1.4, skin: 'poppy' } },
  ],
};
export default room;
