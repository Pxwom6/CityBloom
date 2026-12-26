import { cup } from '../../../kit/shelves/insideHome';
import { count, pick, piece, size, skin } from '../../../../inside/furniture';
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
import { appears, around, bow, flat, passing, satin, shiny, smile } from './_towers';

/** The chequerboard tower: everybody on the staff is a piece, and the meeting is a game. */

type Man = 'pawn' | 'rook' | 'bishop' | 'knight' | 'queen' | 'king';
const FOOT: P2[] = [p(0, 0), p(0.36, 0), p(0.37, 0.07), p(0.31, 0.13), p(0.31, 0.19), p(0.24, 0.26)];
const LINES: Record<Man, P2[]> = {
  pawn: [p(0.13, 0.46), p(0.12, 0.62), p(0.22, 0.66), p(0.22, 0.7), p(0.1, 0.72)],
  rook: [p(0.2, 0.44), p(0.19, 0.86), p(0.28, 0.95), p(0.28, 1.12), p(0.2, 1.12), p(0.2, 1.02), p(0, 1.02)],
  bishop: [
    p(0.15, 0.5),
    p(0.13, 0.9),
    p(0.23, 0.95),
    p(0.23, 1.0),
    p(0.13, 1.03),
    p(0.2, 1.17),
    p(0.2, 1.3),
    p(0.1, 1.48),
    p(0, 1.56),
  ],
  knight: [p(0.22, 0.34), p(0.26, 0.42), p(0, 0.44)],
  queen: [
    p(0.16, 0.5),
    p(0.13, 1.02),
    p(0.25, 1.08),
    p(0.25, 1.13),
    p(0.14, 1.17),
    p(0.24, 1.5),
    p(0.2, 1.52),
    p(0, 1.44),
  ],
  king: [
    p(0.17, 0.5),
    p(0.15, 1.08),
    p(0.27, 1.14),
    p(0.27, 1.2),
    p(0.16, 1.24),
    p(0.24, 1.52),
    p(0.18, 1.6),
    p(0, 1.62),
  ],
};
/** How high up its face is, and how far out. */
const FACE: Record<Man, readonly [number, number]> = {
  pawn: [0.86, 0.205],
  rook: [0.72, 0.19],
  bishop: [1.24, 0.2],
  knight: [1.02, 0],
  queen: [1.33, 0.17],
  king: [1.38, 0.18],
};

/** A chess piece as tall as a clerk, its foot at 0 and its face, if it has one, to −z. */
function man(m: RoomMaker, kind: Man, c: string): void {
  const other = c === 'ivory' ? 'navy' : 'snow';
  m.part(
    c,
    (t) => {
      lathe(t, [...FOOT, ...LINES[kind]], 16);
      if (kind === 'pawn') ball(t, 0, 0.87, 0, 0.215, 1, 14, 8);
      if (kind === 'rook')
        around(6, (a, b, i) =>
          m.at(
            {},
            () =>
              i % 2 ||
              soft(t, a * 0.23 - 0.07, a * 0.23 + 0.07, 1.1, 1.24, b * 0.23 - 0.07, b * 0.23 + 0.07, 0.02),
          ),
        );
      if (kind === 'bishop') ball(t, 0, 1.6, 0, 0.065, 1, 8, 5);
      if (kind === 'queen') {
        around(8, (a, b) => ball(t, a * 0.215, 1.55, b * 0.215, 0.05, 1, 7, 4));
        ball(t, 0, 1.55, 0, 0.09, 1, 9, 5);
      }
      if (kind === 'king') {
        soft(t, -0.045, 0.045, 1.6, 1.86, -0.04, 0.04, 0.012);
        soft(t, -0.12, 0.12, 1.69, 1.78, -0.04, 0.04, 0.012);
      }
      if (kind === 'knight') {
        const head: P2[] = [
          p(-0.22, 0.42),
          p(0.2, 0.42),
          p(0.27, 0.72),
          p(0.25, 1.0),
          p(0.12, 1.25),
          p(0.06, 1.42),
          p(-0.03, 1.28),
          p(-0.22, 1.18),
          p(-0.43, 0.98),
          p(-0.46, 0.84),
          p(-0.36, 0.78),
          p(-0.16, 0.88),
          p(-0.1, 0.84),
          p(-0.24, 0.6),
        ];
        // (Sideways on: its nose to +x.)
        board(
          t,
          head.map(([a, b]) => p(-a, b)),
          -0.13,
          0.26,
          0.05,
        );
      }
    },
    { gloss: 0.85 },
  );
  if (kind === 'knight') {
    m.part(
      other,
      (t) => {
        for (const s of [-1, 1]) ball(t, 0.13, 1.08, s * 0.125, 0.04, 1.1, 8, 4);
        for (let i = 0; i < 5; i++)
          ball(t, -0.25 + i * 0.012 + (i > 3 ? 0.08 : 0), 0.62 + i * 0.15, 0, 0.075, 1.2, 7, 4);
      },
      shiny,
    );
    return;
  }
  const [y, z] = FACE[kind];
  m.part(
    other,
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.075, y + 0.03, -z + 0.012, 0.03, 1.35, 8, 5);
      smile(t, 0, y - 0.045, -z - 0.002, 0.11, 0.011);
      if (kind === 'bishop') pipe(t, [v(0.03, 1.43, -0.13), v(0.13, 1.32, -0.16)], 0.018, 4);
    },
    shiny,
  );
}
/** What a chess piece wears to the office. */
const tie = (m: RoomMaker, c: string, y: number, z: number): void =>
  m.part(
    c,
    (t) =>
      board(
        t,
        [
          p(-0.05, y),
          p(0.05, y),
          p(0.035, y - 0.07),
          p(0.075, y - 0.34),
          p(0, y - 0.42),
          p(-0.075, y - 0.34),
          p(-0.035, y - 0.07),
        ],
        -z,
        0.03,
        0.01,
      ),
    satin,
  );

/** The board they all stand on: eight across and six deep, a metre to the square. */
export const chequer = piece({
  id: 'in_c202_board',
  name: 'Chessboard for a floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    nx: count('Across', 8, 4, 10),
    nz: count('Deep', 6, 3, 8),
    s: size('A square', 1, 0.6, 1.4, 0.05),
    a: skin('ivory'),
    b: skin('navy'),
  },
  build(o, m) {
    const [x, z] = [(o.nx * o.s) / 2, (o.nz * o.s) / 2];
    m.part('walnut', (t) => box(t, -x - 0.16, x + 0.16, 0.002, 0.01, -z - 0.16, z + 0.16, ['y-']), {
      gloss: 0.7,
      crease: 0,
    });
    for (const k of [0, 1])
      m.part(
        k ? o.b : o.a,
        (t) => {
          for (let i = 0; i < o.nx; i++)
            for (let j = 0; j < o.nz; j++)
              if ((i + j) % 2 === k)
                facing(
                  t,
                  [
                    v(-x + i * o.s, 0.016, -z + j * o.s),
                    v(-x + (i + 1) * o.s, 0.016, -z + j * o.s),
                    v(-x + (i + 1) * o.s, 0.016, -z + (j + 1) * o.s),
                    v(-x + i * o.s, 0.016, -z + (j + 1) * o.s),
                  ],
                  [0, 1, 0],
                );
        },
        { gloss: 0.75, crease: 0, casts: false },
      );
  },
});

/** The wall's own squares, between the windows'. */
export const squares = piece({
  id: 'in_c202_squares',
  name: 'Squares on the wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    n: count('How many', 6, 2, 10),
    rows: count('Rows', 2, 1, 3),
    s: size('A square', 1.2, 0.6, 1.6, 0.05),
    odd: count('Which', 0, 0, 1),
    skin: skin('navy'),
  },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < o.n; i++)
          for (let j = 0; j < o.rows; j++)
            if ((i + j) % 2 === o.odd)
              box(t, (i - o.n / 2) * o.s, (i + 1 - o.n / 2) * o.s, j * o.s, (j + 1) * o.s, -0.02, 0, ['z+']);
      },
      { gloss: 0.6, crease: 0, casts: false },
    );
  },
});

const SAID: Record<Man, string[]> = {
  pawn: ['One step at a time. It’s in my contract.', 'One day I’ll be a queen. HR says it’s at the far end.'],
  rook: ['Straight up, me. Or straight across.', 'I’ve moved the files. In a line.'],
  bishop: [
    'The bishop moves that we adjourn. Diagonally.',
    'He’s always coming at things from an angle.',
    'Bishop’s move. Nobody else speak.',
  ],
  knight: ['Two along, one over, and mind the cone.', 'He can’t park straight. It’s an L.'],
  queen: ['I go where I like, how far I like, and I’m back by three.', 'Queen’s taken. On the other line.'],
  king: ['One square is plenty at my age.', 'Check? No, thank you, I’ll pay cash.'],
};
const WAY: Record<Man, readonly [number, number, number]> = {
  pawn: [0, 0, -1],
  rook: [-2, 0, 0],
  bishop: [-2, 0, -2],
  knight: [1, 0, -2],
  queen: [3, 0, 0],
  king: [1, 0, 0],
};

/** One of the staff on the board: tapped, it makes its move, thinks better of it, and goes back. */
export const staff = piece({
  id: 'in_c202_man',
  name: 'Somebody on the staff',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    of: pick('Who', ['pawn', 'rook', 'bishop', 'knight', 'queen', 'king'], 'pawn'),
    skin: skin('ivory'),
    has: pick('With', ['nothing', 'tie', 'bow', 'mug', 'papers', 'phone', 'cup'], 'tie'),
    s: size('How big', 1.3, 0.8, 1.5, 0.05),
  },
  build(o, m) {
    const [x, y, z] = WAY[o.of];
    m.toy(
      {
        name: `the ${o.of}`,
        kind: 'once',
        secs: 3,
        sound: o.of === 'knight' ? 'boing' : 'thump',
        says: SAID[o.of],
      },
      () => {
        const all = () => m.at({ scale: o.s }, dressed);
        const dressed = () => {
          man(m, o.of, o.skin);
          const c = o.skin === 'ivory' ? 'tomato' : 'sunflower';
          const [fy, fz] = FACE[o.of];
          if (o.has === 'tie') tie(m, c, fy - 0.2, o.of === 'king' ? 0.25 : o.of === 'rook' ? 0.225 : 0.2);
          if (o.has === 'bow') m.at({ at: [0, fy - 0.2, -fz - 0.03] }, () => bow(m, c, 0.32, 0));
          if (o.has === 'mug' || o.has === 'cup') {
            m.part(
              o.skin,
              (t) =>
                pipe(
                  t,
                  bend([0.16, fy - 0.32, 0], [0.4, fy - 0.42, -0.1], [0.32, fy - 0.24, -0.26], 4),
                  0.045,
                  6,
                ),
              { gloss: 0.8 },
            );
            m.at({ at: [0.32, fy - 0.28, -0.28], scale: 1.7 }, () => cup(m, 0, 0, 0, c));
          }
          if (o.has === 'papers') {
            m.part(
              o.skin,
              (t) => {
                for (const s of [-1, 1])
                  pipe(
                    t,
                    bend(
                      [s * 0.14, fy - 0.3, 0],
                      [s * 0.34, fy - 0.46, -0.1],
                      [s * 0.14, fy - 0.42, -0.3],
                      4,
                    ),
                    0.04,
                    6,
                  );
              },
              { gloss: 0.8 },
            );
            m.part('snow', (t) => {
              for (let i = 0; i < 4; i++)
                box(
                  t,
                  -0.17 + (i % 2) * 0.02,
                  0.17 + (i % 2) * 0.02,
                  fy - 0.42 + i * 0.02,
                  fy - 0.405 + i * 0.02,
                  -0.46,
                  -0.24,
                );
            });
          }
          if (o.has === 'phone') {
            m.part(
              o.skin,
              (t) =>
                pipe(
                  t,
                  bend([0.12, fy - 0.3, 0], [0.42, fy - 0.3, -0.04], [0.26, fy - 0.02, -0.06], 4),
                  0.042,
                  6,
                ),
              { gloss: 0.8 },
            );
            m.part(
              'tomato',
              (t) => {
                pipe(
                  t,
                  bend([0.23, fy + 0.16, -0.02], [0.36, fy, -0.05], [0.2, fy - 0.15, -0.12], 4),
                  0.034,
                  6,
                );
              },
              shiny,
            );
          }
        };
        if (o.of === 'knight')
          m.move({ k: 'open', way: [x, y, z] }, () =>
            m.move({ k: 'bob', way: [0, 0.8, 0], every: 0.5 }, () =>
              m.move({ k: 'bob', way: [0, -0.8, 0], every: 0.5 }, all),
            ),
          );
        else m.move({ k: 'open', way: [x, y, z] }, all);
      },
    );
    m.solidRound(0, 0, 0.34 * o.s, 1.3);
  },
});

/** The knight has parked. There is a cone, a meter, and some oats. */
export const parked = piece({
  id: 'in_c202_parked',
  name: 'A knight, parked',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('navy') },
  build(o, m) {
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) box(t, s * 0.72 - 0.035, s * 0.72 + 0.035, 0.018, 0.024, -0.75, 0.6, ['y-']);
        box(t, -0.72, 0.72, 0.018, 0.024, 0.55, 0.62, ['y-']);
      },
      flat,
    );
    m.toy(
      {
        name: 'the knight',
        kind: 'once',
        secs: 2.6,
        sound: 'boing',
        says: [
          'Two along, one over, and mind the cone.',
          'He’s allowed to jump the queue. It’s in the rules.',
          'It’s a one-horse car park.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.75, 0], every: 0.65 }, () => {
          man(m, 'knight', o.skin);
          // A saddle cloth, and a nosebag.
          m.part(
            'tomato',
            (t) => {
              soft(t, -0.27, 0.14, 0.42, 0.56, -0.17, 0.17, 0.04);
            },
            { gloss: 0.3 },
          );
          m.part(
            'gold',
            (t) => {
              for (const s of [-1, 1])
                for (let i = 0; i < 4; i++) ball(t, -0.22 + i * 0.1, 0.43, s * 0.165, 0.022, 1, 6, 3);
            },
            shiny,
          );
        });
      },
    );
    m.part('crust', (t) => {
      drum(t, 0.5, -0.12, 0, 0.3, 0.18, 12, 0.03, 0.2);
    });
    m.part('butter', (t) => ball(t, 0.5, 0.3, -0.12, 0.17, 0.35, 10, 4), { gloss: 0 });
    // The meter: it takes carrots.
    m.toy(
      {
        name: 'parking meter',
        kind: 'once',
        secs: 2.2,
        sound: 'till',
        says: ['One carrot an hour. No change given.', 'Expired. The meter, not the horse.'],
      },
      () => {
        m.part(
          'steel',
          (t) => {
            pipe(t, [v(-0.92, 0, 0.1), v(-0.92, 0.95, 0.1)], 0.045, 7);
            drum(t, -0.92, 0.1, 0, 0.05, 0.13, 10, 0.01);
          },
          shiny,
        );
        m.part(
          'tomato',
          (t) => {
            board(
              t,
              [
                p(-1.09, 0.9),
                p(-0.75, 0.9),
                p(-0.73, 1.2),
                ...round(9, 0.19, -0.92, 1.2).filter(([, b]) => b > 1.21),
                p(-1.11, 1.2),
              ],
              -0.02,
              0.24,
              0.04,
            );
          },
          shiny,
        );
        m.part('snow', (t) => board(t, round(12, 0.12, -0.92, 1.2), -0.035, 0.02), flat);
        // A whole one, in at the top; and up goes the flag.
        m.far(() =>
          m.passes(
            [0, -0.95, 0],
            () => {
              m.part('tangerine', (t) =>
                lathe(t, [p(0, 1.8), p(0.13, 2.28), p(0.1, 2.36), p(0, 2.38)], 9, -0.92, 0.1),
              );
              m.part('leaf', (t) => {
                for (const s of [-1, 0, 1])
                  pipe(t, [v(-0.92, 2.36, 0.1), v(-0.92 + s * 0.12, 2.62, 0.1)], [0.03, 0.012], 5);
              });
            },
            { lasts: 0.9 },
          ),
        );
        m.appear(
          [-0.92, 1.38, 0.1],
          () =>
            m.move({ k: 'swing', axis: [0, 1, 0], at: [-0.92, 0, 0.1], by: 0.5, every: 0.45 }, () =>
              m.part('sunflower', (t) => soft(t, -0.92, -0.4, 1.48, 1.78, 0.08, 0.12, 0.015), { gloss: 0.6 }),
            ),
          { after: 0.85 },
        );
        m.move({ k: 'open', axis: [0, 0, 1], at: [-0.92, 1.16, -0.045], by: 2.1 }, () =>
          m.part(
            'navy',
            (t) => board(t, [p(-0.935, 1.15), p(-0.905, 1.15), p(-0.92, 1.3)], -0.045, 0.012),
            flat,
          ),
        );
      },
    );
    m.part(
      'tangerine',
      (t) => {
        lathe(t, [p(0.13, 0.03), p(0.03, 0.42), p(0, 0.42)], 10, 0.92, -0.62);
        soft(t, 0.75, 1.09, 0, 0.035, -0.79, -0.45, 0.02);
      },
      satin,
    );
    m.part('snow', (t) => lathe(t, [p(0.1, 0.16), p(0.076, 0.25)], 10, 0.92, -0.62), satin);
    m.solidRound(0, 0, 0.36, 1.3);
    m.solidRound(-0.92, 0.1, 0.12, 1.3);
    m.solidRound(0.5, -0.12, 0.2, 0.3);
    m.solidRound(0.92, -0.62, 0.16, 0.4);
  },
});

/** The box the taken ones go in. There is tea, and a rug, and nobody is in any hurry to come out. */
export const taken = piece({
  id: 'in_c202_taken',
  name: 'The box of those taken',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('mahogany') },
  build(o, m) {
    const [w, d, h] = [0.95, 0.62, 0.42];
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, -w, w, 0, h, s * d - 0.05, s * d + 0.05, 0.025);
          soft(t, s * w - 0.05, s * w + 0.05, 0, h, -d, d, 0.025);
        }
        box(t, -w, w, 0.02, 0.06, -d, d, ['y-']);
      },
      { gloss: 0.6 },
    );
    m.part('wine', (t) => box(t, -w + 0.05, w - 0.05, 0.06, 0.12, -d + 0.05, d - 0.05, ['y-']), { gloss: 0 });
    m.part(
      'gold',
      (t) => {
        soft(t, -0.12, 0.12, 0.18, 0.32, -d - 0.075, -d - 0.04, 0.02);
      },
      shiny,
    );
    // Its lid, leaning against the back.
    m.part(
      `${o.skin}+`,
      (t) =>
        facing(
          t,
          [v(-w, h, d + 0.05), v(w, h, d + 0.05), v(w, 1.05, d + 0.42), v(-w, 1.05, d + 0.42)],
          [0, 0.5, -1],
        ),
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'the box',
        kind: 'once',
        secs: 3,
        sound: 'cheer',
        says: [
          'We’ve been taken. It’s very nice. There are biscuits.',
          'Don’t rescue us yet, it’s nearly cake.',
          'Knocked out in the first round. Best day of my life.',
        ],
      },
      () => {
        for (const [i, [kind, c, x, z, deg, tip]] of (
          [
            ['pawn', 'ivory', 0.52, 0.12, 20, 0],
            ['rook', 'navy', -0.02, 0.22, 0, 0],
            ['pawn', 'navy', -0.55, 0.05, -24, 0],
          ] as const
        ).entries())
          m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.5, phase: i * 0.3 }, () =>
            m.at({ at: [x, -0.08, z], deg, tip }, () => {
              man(m, kind, c);
              // A paper hat each.
              m.part(
                ['sunflower', 'flamingo', 'mintice'][i]!,
                (t) =>
                  lathe(
                    t,
                    [p(0.12, 0), p(0, 0.3)].map(([a, b]) => p(a, b + (kind === 'pawn' ? 1.04 : 1.1))),
                    9,
                  ),
                satin,
              );
            }),
          );
      },
    );
    m.at({ at: [0.18, 0.12, -0.36], scale: 1.4 }, () => cup(m, 0, 0, 0, 'tomato'));
    m.part('snow', (t) => drum(t, -0.25, -0.34, 0.12, 0.15, 0.17, 12, 0.01, 0.2), shiny);
    m.part('bread', (t) => {
      for (let i = 0; i < 4; i++)
        drum(t, -0.32 + (i % 2) * 0.13, -0.4 + (i > 1 ? 0.12 : 0), 0.15, 0.19, 0.06, 9, 0.01);
    });
    m.solid(-w, w, -d, d + 0.4, 0.9);
  },
});

/** The clock they play against: his side, their side, and whoever's go it is hits the top. */
export const chessClock = piece({
  id: 'in_c202_clock',
  name: 'Chess clock',
  shelf: 'walls',
  zero: 'back',
  params: { s: size('How big', 1.1, 0.5, 1.6, 0.05), skin: skin('tomato') },
  build(o, m) {
    const s = o.s;
    m.toy(
      {
        name: 'chess clock',
        sound: 'clunk',
        says: [
          'Your go.',
          'My go.',
          'The meeting is allowed two hours. A side.',
          'Nobody has moved since Tuesday. It’s going very well.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            soft(t, -1.02 * s, 1.02 * s, 0.1 * s, 1.12 * s, -0.42 * s, 0, 0.1 * s);
          },
          shiny,
        );
        m.part(
          'gold',
          (t) => {
            for (const q of [-1, 1]) drum(t, q * 0.75 * s, -0.21 * s, 0, 0.12 * s, 0.09 * s, 9, 0.02);
          },
          shiny,
        );
        for (const q of [-1, 1]) {
          m.at({ at: [q * 0.48 * s, 0.62 * s, -0.43 * s], lean: -90 }, () =>
            m.part('gold', (t) => hoop(t, 0, 0, 0, 0.36 * s, 0.035 * s, 22, 5), shiny),
          );
          m.part('snow', (t) => board(t, round(22, 0.35 * s, q * 0.48 * s, 0.62 * s), -0.44 * s, 0.03), {
            ...flat,
            glow: 0.25,
          });
          m.part(
            'navy',
            (t) =>
              around(
                12,
                (c, k, i) =>
                  i % 3 === 0 &&
                  board(
                    t,
                    round(6, 0.03 * s, q * 0.48 * s + c * 0.28 * s, 0.62 * s + k * 0.28 * s),
                    -0.45 * s,
                    0.01,
                  ),
              ),
            flat,
          );
          const at = v(q * 0.48 * s, 0.62 * s, -0.46 * s);
          m.move(
            { k: 'spin', axis: [0, 0, 1], at, rate: q * 0.05 },
            () =>
              m.part(
                'navy',
                (t) =>
                  soft(
                    t,
                    at[0] - 0.022 * s,
                    at[0] + 0.022 * s,
                    at[1] - 0.05 * s,
                    at[1] + 0.28 * s,
                    -0.475 * s,
                    -0.455 * s,
                    0.008,
                  ),
                flat,
              ),
            false,
          );
          m.part(
            'navy',
            (t) => {
              soft(
                t,
                at[0] - 0.03 * s,
                at[0] + 0.17 * s,
                at[1] - 0.025 * s,
                at[1] + 0.025 * s,
                -0.465 * s,
                -0.445 * s,
                0.008,
              );
            },
            flat,
          );
          // Its plunger: up on one side, down on the other.
          const plunger = () =>
            m.part(
              'chrome',
              (t) => {
                pipe(
                  t,
                  [v(q * 0.48 * s, 1.05 * s, -0.21 * s), v(q * 0.48 * s, 1.3 * s, -0.21 * s)],
                  0.05 * s,
                  7,
                );
                drum(t, q * 0.48 * s, -0.21 * s, 1.27 * s, 1.36 * s, 0.17 * s, 12, 0.03);
              },
              shiny,
            );
          m.move({ k: 'open', way: [0, q * 0.13 * s, 0] }, () =>
            m.at({ at: [0, q > 0 ? -0.13 * s : 0, 0] }, plunger),
          );
        }
      },
    );
    m.solid(-1.02 * s, 1.02 * s, -0.42 * s, 0, 1.3 * s);
  },
});

/** The far end of the board, where a pawn is made up to whatever it likes. */
export const promotion = piece({
  id: 'in_c202_promotion',
  name: 'Promotion',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('ivory') },
  build(o, m) {
    m.part('tomato', (t) => drum(t, 0, 0, 0, 0.16, 0.52, 22, 0.03), { gloss: 0.3 });
    m.part('gold', (t) => hoop(t, 0, 0.15, 0, 0.52, 0.025, 22, 5), shiny);
    m.toy(
      {
        name: 'the pawn at the far end',
        kind: 'once',
        secs: 4.5,
        sound: 'brass',
        says: [
          'Promoted! And it only took eight steps.',
          'She’s Queen now. She’d like a word about the biscuits.',
          'Well done, Pawn. Sorry. Well done, Ma’am.',
        ],
      },
      () => {
        m.at({ at: [0, 0.16, 0], deg: 0 }, () => man(m, 'pawn', o.skin));
        // The crown comes down on a string, and there is paper in the air.
        m.move({ k: 'open', way: [0, -0.82, 0] }, () => {
          m.part(
            'gold',
            (t) => {
              lathe(t, [p(0.17, 2.06), p(0.18, 2.17)], 12);
              around(6, (a, b) => {
                pipe(t, [v(a * 0.17, 2.14, b * 0.17), v(a * 0.22, 2.34, b * 0.22)], [0.045, 0.012], 5);
                ball(t, a * 0.225, 2.36, b * 0.225, 0.035, 1, 7, 4);
              });
              hoop(t, 0, 2.06, 0, 0.175, 0.025, 14, 5);
            },
            shiny,
          );
          m.part('tomato', (t) => ball(t, 0, 2.14, 0, 0.15, 0.7, 10, 5), { gloss: 0.1 });
          m.part('navy', (t) => pipe(t, [v(0, 2.2, 0), v(0, 3.66, 0)], 0.01, 4), { casts: false });
        });
        appears(m, [0, 1.1, -0.2], () => m.lamp([0, 1.5, -0.8], 'bulb', 0.9, 3.5));
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4;
          passing(m, 0.35 + (i % 5) * 0.1, 2.6 + (i % 4) * 0.4, [cos(a) * 0.25, -2.3, sin(a) * 0.2], () =>
            m.part(
              ['neonpink', 'neonyellow', 'pool', 'mintice'][i % 4]!,
              (t) =>
                board(t, round(4, 0.055, cos(a) * (0.25 + (i % 3) * 0.2), 2.5), sin(a) * 0.35 - 0.1, 0.01),
              { glow: 0.5, casts: false },
            ),
          );
        }
      },
    );
    m.solidRound(0, 0, 0.5, 1.2);
    m.place([0.35, 0, -0.95], 'watch', 'stand', 160);
  },
});

const w1 = {
  kind: 'window' as const,
  wall: 'back' as const,
  w: 1.1,
  h: 1.1,
  bars: 'none' as const,
  c: 'navy' as const,
};
const room: RoomRecipe = {
  v: 1,
  id: 'C202',
  name: 'Chequerboard tower',
  w: 10.4,
  d: 8,
  h: 3.7,
  dim: 0.25,
  floor: 'carpet',
  paper: 'plain',
  paint: {
    wall: 'cream',
    wall2: 'peach',
    floor: 'coral',
    floor2: 'coral',
    trim: 'navy',
    wood: 'mahogany',
    one: 'tomato',
    two: 'navy',
    three: 'sunflower',
  },
  says: [
    'I’m only filling in for a pawn.',
    'You can’t stand there. Well, you can. It’s a black square.',
    'He’s thinking. He’s been thinking since March.',
    'Everybody here moves differently. We don’t mention it.',
    'White tea goes first.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.5, glass: true, c: 'tomato' },
    { kind: 'window', wall: 'front', along: 3, w: 2.4, h: 1.9, up: 0.6, bars: 'middle', c: 'navy' },
    { kind: 'window', wall: 'front', along: -3, w: 2.4, h: 1.9, up: 0.6, bars: 'middle', c: 'navy' },
    { ...w1, along: -3, up: 0.95 },
    { ...w1, along: -0.6, up: 0.95 },
    { ...w1, along: 1.8, up: 0.95 },
    { ...w1, along: -1.8, up: 2.15 },
    { ...w1, along: 0.6, up: 2.15 },
    { ...w1, along: 3, up: 2.15 },
  ],
  pieces: [
    { p: 'in_c202_board', at: [0, 0, 0.1], o: { nx: 8, nz: 6, s: 1.05 } },
    { p: 'in_c202_squares', wall: ['left', 0, 0.9], o: { n: 6, rows: 2, s: 1.2, odd: 1 } },
    { p: 'in_c202_clock', at: [2.9, 0, 3.55], deg: 0, o: { s: 0.98, skin: 'tomato' } },
    // The meeting. It is the bishop's move.
    { p: 'in_c202_man', at: [1.5, 0, 1.6], deg: 0, o: { of: 'bishop', skin: 'ivory', has: 'papers' } },
    { p: 'in_c202_man', at: [-0.5, 0, 2.6], deg: 0, o: { of: 'king', skin: 'navy', has: 'mug' } },
    { p: 'in_c202_man', at: [-2.5, 0, 1.6], deg: 30, o: { of: 'queen', skin: 'navy', has: 'phone' } },
    { p: 'in_c202_man', at: [3.5, 0, 1.6], deg: -20, o: { of: 'rook', skin: 'navy', has: 'tie' } },
    {
      p: 'in_c202_man',
      at: [-1.5, 0, -0.4],
      deg: 180,
      flip: true,
      o: { of: 'pawn', skin: 'ivory', has: 'tie' },
    },
    { p: 'in_c202_promotion', at: [-4.45, 0, 2.95], deg: 22 },
    { p: 'in_c202_parked', at: [3.55, 0, -1.55], deg: 8 },
    { p: 'in_c202_taken', at: [-3.6, 0, -1.7], deg: 16 },
    {
      p: 'in_desk',
      at: [4.35, 0, 0.35],
      deg: -90,
      o: { w: 1.3, skin: 'mahogany', on: 'papers', seat: 'tomato' },
    },
    { p: 'in_tower_lamp', at: [1.3, 0, -3.2], o: { drop: 0.35, skin: 'tomato', power: 2.2 } },
    {
      p: 'in_tower_lamp',
      at: [-1.9, 0, -1.4],
      o: { drop: 0.35, skin: 'sunflower', kind: 'plate', r: 0.5, power: 2.2 },
    },
    { p: 'in_doormat', at: [0, 0, -3.6], o: { w: 1.4, skin: 'navy' } },
  ],
};
export default room;
