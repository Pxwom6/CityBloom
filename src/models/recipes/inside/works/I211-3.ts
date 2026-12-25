import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  heart,
  hoop,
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
import {
  shiny,
  satin,
  flat,
  TAU,
  SIDES,
  egg,
  appears,
  around,
  disc,
  splat,
  strip,
  eyes,
  folk,
  facing2,
  type Folk,
} from './_works-three';

/** The woollen mill: a jumper that comes undone, sheep who choose their own colour, and one scarf for everybody. */

const matted = { gloss: 0 };

/** A ball of wool `r` across the middle, with its strands wound round it. */
function woolBall(m: RoomMaker, c: string, r: number): void {
  m.part(c, (t) => ball(t, 0, r, 0, r * 0.97, 1, 14, 9), matted);
  m.part(
    `${c}-`,
    (t) => {
      for (const [lean, tip] of [
        [20, 10],
        [68, -14],
        [-40, 30],
        [84, 60],
      ] as const) {
        const q: Tris = [];
        hoop(q, 0, 0, 0, r * 0.95, r * 0.075, 18, 4);
        const [a, b] = [(lean * TAU) / 360, (tip * TAU) / 360];
        for (let i = 0; i < q.length; i += 3) {
          const [x, y, z] = [q[i]!, q[i + 1]!, q[i + 2]!];
          const [y1, z1] = [y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)];
          t.push(x * cos(b) - y1 * sin(b), r + x * sin(b) + y1 * cos(b), z1);
        }
      }
    },
    matted,
  );
}

/** The jumper on its line: pull its thread and it goes up row by row, and the ball on the floor gets what it loses. */
export const unravel = piece({
  id: 'in_i211_3_unravel',
  name: 'The jumper with the loose thread',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: {
    s: size('How big', 1, 0.7, 1.3, 0.05),
    skin: skin('tomato'),
    band: skin('cream2', 'Stripes'),
    ball: size('The ball is this far off', 1.6, 0.8, 3, 0.1),
  },
  build(o, m) {
    const s = o.s;
    const top = 3.3 * s;
    const rows = 9;
    const each = 0.17 * s;
    const half = 0.78 * s;
    m.part(
      'walnut',
      (t) => {
        pipe(t, [v(-2.1 * s, top - 0.08, -0.16), v(2.1 * s, top - 0.08, -0.16)], 0.045, 7);
        for (const k of SIDES) ball(t, k * 2.1 * s, top - 0.08, -0.16, 0.09, 1, 9, 5);
      },
      satin,
    );
    m.toy(
      {
        name: 'loose thread',
        sound: 'whirr',
        says: [
          'Don’t pull… oh.',
          'It was an extra large.',
          'It was a jumper. Now it’s a waistcoat with ambitions.',
          'Back up it goes. Knit one, purl one, sorry.',
        ],
      },
      () => {
        // Shoulders, neck and sleeves stay where they are.
        m.part(
          o.skin,
          (t) => {
            const y = top;
            board(
              t,
              [
                p(-half, y - 1.0 * s),
                p(half, y - 1.0 * s),
                p(half, y - 0.72 * s),
                p(1.5 * s, y - 1.5 * s),
                p(1.86 * s, y - 1.26 * s),
                p(1.02 * s, y - 0.18 * s),
                p(0.42 * s, y - 0.02 * s),
                p(0.22 * s, y - 0.2 * s),
                p(-0.22 * s, y - 0.2 * s),
                p(-0.42 * s, y - 0.02 * s),
                p(-1.02 * s, y - 0.18 * s),
                p(-1.86 * s, y - 1.26 * s),
                p(-1.5 * s, y - 1.5 * s),
                p(-half, y - 0.72 * s),
              ].reverse(),
              -0.34,
              0.14,
              0.03,
            );
          },
          matted,
        );
        m.part(
          o.band,
          (t) => {
            for (const k of SIDES)
              board(
                t,
                [
                  p(k * 1.5 * s, top - 1.5 * s),
                  p(k * 1.86 * s, top - 1.26 * s),
                  p(k * 1.75 * s, top - 1.12 * s),
                  p(k * 1.39 * s, top - 1.36 * s),
                ],
                -0.36,
                0.17,
                0.02,
              );
            pipe(
              t,
              bend(
                [0.38 * s, top - 0.02, -0.32],
                [0, top - 0.36 * s, -0.36],
                [-0.38 * s, top - 0.02, -0.32],
                7,
              ),
              0.045 * s,
              6,
            );
            // Something knitted on the chest.
            board(t, heart(0.5 * s, 0, top - 0.62 * s), -0.352, 0.014);
          },
          matted,
        );
        for (let i = 0; i < rows; i++) {
          const y1 = top - 0.98 * s - i * each;
          m.move({ k: 'open', way: [0, (i + 0.6) * each, 0.004 * i] }, () => {
            m.part(
              i % 3 === 1 ? o.band : i === rows - 1 ? `${o.skin}-` : o.skin,
              (t) => soft(t, -half, half, y1 - each, y1, -0.3, -0.18, 0.035),
              matted,
            );
            if (i % 3 === 1)
              m.part(
                o.skin,
                (t) => {
                  for (let k = 0; k < 9; k++)
                    board(
                      t,
                      [
                        p(-half + (k + 0.15) * (half / 4.5), y1 - each * 0.7),
                        p(-half + (k + 0.85) * (half / 4.5), y1 - each * 0.7),
                        p(-half + (k + 0.5) * (half / 4.5), y1 - each * 0.25),
                      ],
                      -0.306,
                      0.006,
                    );
                },
                flat,
              );
            if (i === rows - 1)
              m.part(
                o.skin,
                (t) => pipe(t, [v(half * 0.8, y1 - each * 0.5, -0.24), v(half * 0.8, -1.4, -0.24)], 0.022, 5),
                matted,
              );
          });
        }
        // Over the floor it goes…
        const way = through(
          [p(half * 0.8, -0.24), p(half * 0.95, -0.7), p(half * 0.5, -1.0), p(half * 0.85, -o.ball + 0.1)],
          5,
        );
        m.part(
          o.skin,
          (t) =>
            pipe(
              t,
              way.map(([x, z]) => v(x, 0.025, z)),
              0.022,
              5,
            ),
          matted,
        );
        // …to a ball which was only ever small.
        m.at({ at: [half * 0.85, 0, -o.ball], deg: 20 }, () => {
          woolBall(m, o.skin, 0.2);
          appears(m, [0, 0, 0], () => woolBall(m, o.skin, 0.62));
        });
        m.solidRound(half * 0.85, -o.ball, 0.34, 0.6);
      },
    );
    m.place([-0.7, 0, -o.ball + 0.3], 'watch', 'stand', 160);
  },
});
/** Points along a smooth line through all of `q`. */
function through(q: readonly P2[], n: number): P2[] {
  const out: P2[] = [];
  for (let i = 0; i + 1 < q.length; i++) {
    const [a, b, c, d] = [q[Math.max(0, i - 1)]!, q[i]!, q[i + 1]!, q[Math.min(q.length - 1, i + 2)]!];
    for (let k = 0; k < n; k++) {
      const s = k / n;
      const f = (u: 0 | 1) =>
        0.5 *
        (2 * b[u] +
          (c[u] - a[u]) * s +
          (2 * a[u] - 5 * b[u] + 4 * c[u] - d[u]) * s * s +
          (3 * b[u] - a[u] - 3 * c[u] + d[u]) * s * s * s);
      out.push(p(f(0), f(1)));
    }
  }
  out.push(q[q.length - 1]!);
  return out;
}

/** A sheep on her hind legs, a metre and a bit tall, looking down at something in front of her. */
function sheep(m: RoomMaker, wool: string, dyed: string | null): void {
  const fleece = (c: string, k: number) =>
    m.part(
      c,
      (t) => {
        egg(t, 0, 0.42, 0.04, 0.31 * k, 0.34 * k, 0.29 * k, 10, 6);
        around(7, (a, b, i) => ball(t, a * 0.23, 0.4 + (i % 2) * 0.16, 0.04 + b * 0.21, 0.13 * k, 1, 8, 5));
        ball(t, 0, 0.92 + 0.13, 0.06, 0.15 * k, 0.8, 8, 5);
        for (const s of SIDES) ball(t, s * 0.11, 0.92 + 0.1, 0.05, 0.1 * k, 0.9, 7, 4);
      },
      matted,
    );
  fleece(wool, 1);
  if (dyed) appears(m, [0, 0.4, 0.04], () => fleece(dyed, 1.09));
  m.part(
    'cocoa',
    (t) => {
      egg(t, 0, 0.86, -0.08, 0.15, 0.19, 0.18, 10, 7);
      for (const s of SIDES) {
        pipe(
          t,
          [v(s * 0.12, 0.92, -0.02), v(s * 0.25, 0.9, 0), v(s * 0.33, 0.84, 0.0)],
          [0.045, 0.06, 0.02],
          6,
        );
        pipe(
          t,
          bend([s * 0.24, 0.6, -0.08], [s * 0.3, 0.5, -0.3], [s * 0.18, 0.56, -0.42], 3),
          [0.06, 0.055, 0.06],
          6,
        );
        pipe(t, [v(s * 0.13, 0.2, 0), v(s * 0.13, 0, 0)], 0.06, 6);
      }
    },
    { gloss: 0.3 },
  );
  eyes(m, 0, 0.9, -0.22, 0.07, 0.045);
  m.part('icing', (t) => ball(t, 0, 0.77, -0.24, 0.026, 0.7, 6, 4), shiny);
}

/** A dye vat like a pot of paint, with somebody on a box behind it, choosing. */
export const dye = piece({
  id: 'in_i211_3_dye',
  name: 'Dye vat',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { of: skin('pool', 'The colour'), pot: skin('mist', 'The pot'), note: count('Its note', 0, 0, 12) },
  build(o, m) {
    const [r, h] = [0.55, 0.82];
    m.part(
      o.pot,
      (t) => lathe(t, [p(r * 0.98, 0), p(r, 0.04), p(r, h), p(r * 0.9, h), p(r * 0.9, h - 0.14)], 20),
      shiny,
    );
    m.part(
      'chrome',
      (t) => {
        for (const y of [0.05, h - 0.02]) lathe(t, [p(r, y - 0.03), p(r + 0.035, y), p(r, y + 0.03)], 20);
        pipe(t, bend([-r - 0.02, h - 0.12, 0], [0, h - 1.1, -r * 1.9], [r + 0.02, h - 0.12, 0], 9), 0.018, 5);
      },
      shiny,
    );
    m.part(
      o.of,
      (t) => {
        disc(t, 0, h - 0.08, 0, r * 0.92, 20);
        // It has run over, as paint does.
        for (const [a, l, w] of [
          [-1.9, 0.42, 0.08],
          [-1.4, 0.24, 0.07],
          [-1.15, 0.5, 0.06],
          [-2.6, 0.3, 0.07],
        ] as const) {
          pipe(
            t,
            [
              v(cos(a) * r * 0.93, h + 0.01, sin(a) * r * 0.93),
              v(cos(a) * (r + 0.02), h - 0.02, sin(a) * (r + 0.02)),
              v(cos(a) * (r + 0.025), h - l, sin(a) * (r + 0.025)),
            ],
            [w * 0.8, w * 0.8, w],
            6,
          );
        }
        splat(t, 0.1, 0.012, -r - 0.12, 0.26, o.note + 1, 18);
      },
      { ...shiny, casts: false },
    );
    m.solidRound(0, 0, r, h);
    m.part('oak', (t) => soft(t, -0.36, 0.36, 0, 0.3, r + 0.06, r + 0.62, 0.03, true), satin);
    m.solid(-0.36, 0.36, r + 0.06, r + 0.62, 1.4);
    m.toy(
      {
        name: 'sheep, choosing',
        sound: 'splash',
        note: o.note,
        says: [
          'Baa. This one. No. Yes.',
          'It brings out her eyes.',
          'White again. She’s an old-fashioned girl.',
          'Is there a tartan?',
        ],
      },
      () => m.at({ at: [0, 0.3, r + 0.3] }, () => sheep(m, 'wool', o.of)),
    );
  },
});

/** Two needles as tall as the room, and what they are knitting: it goes on across the floor to everybody's neck. */
export const needles = piece({
  id: 'in_i211_3_needles',
  name: 'Two enormous needles',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 2.9, 1.8, 3.8, 0.1), a: skin('sunflower'), b: skin('teal') },
  build(o, m) {
    const y = o.h * 0.45;
    m.part(
      o.a,
      (t) => {
        for (let i = 0; i < 6; i += 2) band(t, i, y);
      },
      matted,
    );
    m.part(
      o.b,
      (t) => {
        for (let i = 1; i < 6; i += 2) band(t, i, y);
      },
      matted,
    );
    m.toy(
      {
        name: 'needles',
        kind: 'once',
        secs: 2.4,
        sound: 'type',
        says: ['Click, click, click. Nobody is holding them.', 'Row four million and six.'],
      },
      () => {
        for (const s of SIDES)
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, y, 0], by: s * 0.12, every: 0.4 }, () => {
            m.part(
              'birch',
              (t) =>
                pipe(t, [v(s * 0.75, 0.62, s * 0.09), v(s * -0.95, o.h - 0.1, s * 0.09)], [0.035, 0.055], 8),
              shiny,
            );
            m.part('red', (t) => ball(t, s * -0.97, o.h - 0.05, s * 0.09, 0.15, 1, 11, 7), shiny);
          });
        m.part(
          'snow',
          (t) => {
            for (let i = 0; i < 6; i++) hoop(t, -0.36 + i * 0.145, y + 0.0, 0, 0.055, 0.03, 8, 4);
          },
          matted,
        );
      },
    );
    m.part('walnut', (t) => soft(t, -0.95, 0.95, 0, 0.6, -0.1, 0.5, 0.05, true), satin);
    m.solid(-0.95, 0.95, -0.3, 0.5, 1.5);
  },
});
/** A stripe of the scarf, as it hangs from the needles and goes off along the floor. */
function band(t: Tris, i: number, y: number): void {
  const z = -0.18;
  if (i < 4) soft(t, -0.42, 0.42, y - (i + 1) * (y / 4), y - i * (y / 4), z - 0.05, z + 0.05, 0.03);
  else soft(t, -0.42, 0.42, 0, 0.09, z - 0.05 - (i - 3) * 0.4, z - 0.05 - (i - 4) * 0.4, 0.03);
}

/** Everybody in a row, warm: and it turns out to be one scarf. */
export const onescarf = piece({
  id: 'in_i211_3_onescarf',
  name: 'One scarf for all of them',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { apart: size('How far apart', 0.95, 0.7, 1.5, 0.05), a: skin('sunflower'), b: skin('teal') },
  build(o, m) {
    const A = o.apart;
    const who: [Folk, number, number][] = [
      [{ c: 'ginger', belly: 'cream2', ear: 'cat', tail: 'long', muzzle: 'cream2' }, 1, 0],
      [{ c: 'oak', belly: 'larch', ear: 'round', muzzle: 'larch', fat: 1.35 }, 1.32, 0.14],
      [{ c: 'mist', belly: 'snow', ear: 'rabbit', tail: 'puff' }, 0.86, -0.1],
      [{ c: 'walnut', belly: 'oat', ear: 'floppy', muzzle: 'oat', arms: 'wave' }, 1.12, 0.08],
    ];
    const N = who.length;
    const necks: V3[] = [];
    m.toy(
      {
        name: 'everybody’s scarf',
        kind: 'once',
        secs: 3.2,
        sound: 'squeak',
        says: [
          'Nobody can go home until everybody goes home.',
          'It’s a lovely scarf. It’s all of our lovely scarf.',
          'The rabbit wants the loo. So they all have to.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.045, every: 1.6 }, () => {
          who.forEach(([f, k, z], i) => {
            const x = (i - (N - 1) / 2) * -A;
            necks.push(v(x, 0.5 * k, z));
            m.at({ at: [x, 0, z], scale: k }, () => folk(m, f));
            m.part(
              i % 2 ? o.b : o.a,
              (t) => hoop(t, x, 0.51 * k, z - 0.02, 0.17 * k * (f.fat ? 1.12 : 1), 0.065 * k, 14, 6),
              matted,
            );
          });
          const each = 8;
          for (let i = 0; i + 1 < N; i++) {
            const [a, b] = [necks[i]!, necks[i + 1]!];
            const way = bend(
              [a[0] - 0.14, a[1], a[2] - 0.16],
              [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.36, -0.3],
              [b[0] + 0.14, b[1], b[2] - 0.16],
              each,
            );
            for (let k = 0; k < each; k++)
              m.part(
                Math.floor(k / 2) % 2 ? o.b : o.a,
                (t) => {
                  const [u, w] = [way[k]!, way[k + 1]!];
                  const wide = 0.1;
                  facing2(t, [
                    v(u[0], u[1] + wide, u[2]),
                    v(w[0], w[1] + wide, w[2]),
                    v(w[0], w[1] - wide, w[2] - 0.02),
                    v(u[0], u[1] - wide, u[2] - 0.02),
                  ]);
                },
                { ...matted, crease: 80 },
              );
          }
        }),
    );
    m.solid((-A * N) / 2 + 0.15, (A * N) / 2 - 0.15, -0.35, 0.35, 1.2);
  },
});

/** The scarf on its way from the needles to the first of them. */
export const trail = piece({
  id: 'in_i211_3_trail',
  name: 'The scarf, on its way',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    x: size('To the left', 2, -6, 6, 0.05),
    z: size('To the front', 2, 0, 6, 0.05),
    a: skin('teal'),
    b: skin('sunflower'),
  },
  build(o, m) {
    const way = through(
      [
        p(0, 0),
        p(-0.1, -0.5),
        p(o.x * 0.3, -o.z * 0.42),
        p(o.x * 0.42, -o.z * 0.75),
        p(o.x * 0.8, -o.z * 0.68),
        p(o.x, -o.z),
      ],
      6,
    );
    for (const [k, c] of [o.a, o.b].entries())
      m.part(
        c,
        (t) =>
          strip(
            t,
            way.map(([x, z], i) => v(x, i + 1 === way.length ? 0.3 : 0.05, z)),
            0.42,
            (i) => Math.floor(i / 2) % 2 === k,
          ),
        matted,
      );
  },
});

/** A cotton reel to sit on, wound with wool. */
export const reel = piece({
  id: 'in_i211_3_reel',
  name: 'A reel to sit on',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('coral'), r: size('How big', 0.34, 0.2, 0.6, 0.02) },
  build(o, m) {
    const r = o.r;
    m.part(
      'birch',
      (t) => {
        drum(t, 0, 0, 0, 0.09, r, 18, 0.025);
        drum(t, 0, 0, 0.4, 0.48, r, 18, 0.025);
      },
      satin,
    );
    m.part(
      o.skin,
      (t) => {
        const q: P2[] = [];
        for (let i = 0; i <= 10; i++) q.push(p(r * (0.82 + (i % 2) * 0.07), 0.08 + i * 0.033));
        lathe(t, q, 16);
      },
      matted,
    );
    m.part('ink', (t) => disc(t, 0, 0.483, 0, r * 0.22, 10), flat);
    m.place([0, 0.5, 0], 'rest', 'sit', 0);
  },
});

/** Reels on pegs, the length of a wall, for whoever needs a yard of green. */
export const pegs = piece({
  id: 'in_i211_3_pegs',
  name: 'Wall of wool',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 3, 1, 6, 0.1), rows: count('Rows', 3, 1, 5) },
  build(o, m) {
    const cs = ['coral', 'sunflower', 'leaf', 'pool', 'plum', 'marigold', 'flamingo', 'teal'];
    m.part('larch', (t) => soft(t, -o.w / 2, o.w / 2, -0.2, o.rows * 0.46, -0.05, 0, 0.02), satin);
    const n = Math.floor(o.w / 0.44);
    for (let j = 0; j < o.rows; j++)
      for (let i = 0; i < n; i++) {
        const [x, y] = [(i - (n - 1) / 2) * 0.44, 0.04 + j * 0.46];
        const c = cs[(i + j * 3) % cs.length]!;
        m.part(c, (t) => pipe(t, [v(x, y, -0.07), v(x, y, -0.27)], 0.15, 9), { gloss: 0, crease: 30 });
        m.part(
          'birch',
          (t) => {
            pipe(t, [v(x, y, -0.05), v(x, y, -0.08)], 0.18, 9);
            pipe(t, [v(x, y, -0.27), v(x, y, -0.34)], 0.045, 6);
          },
          satin,
        );
      }
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I211-3',
  name: 'Woollen mill',
  w: 12.4,
  d: 7.6,
  h: 3.8,
  floor: 'boards',
  paper: 'planks',
  paint: { floor: 'biscuit', floor2: 'larch', wood: 'oak' },
  says: [
    'I’ve dropped a stitch. If you find it, it’s green.',
    'It started as a sock. It got away from me.',
    'Whose scarf? Everybody’s scarf.',
    'She was a white sheep yesterday. She’s going through a phase.',
    'Do not pull the thread. That’s the whole training.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.4, w: 1.6, h: 2.3, c: 'teal' },
    { kind: 'window', wall: 'back', along: 0.6, w: 1.3, h: 1.7, up: 1.3, bars: 'grid' },
    { kind: 'window', wall: 'left', along: 2.4, w: 1.2, h: 1.8, up: 1.2, bars: 'grid' },
    { kind: 'window', wall: 'left', along: 0.4, w: 1.2, h: 1.8, up: 1.2, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -1.6, w: 1.2, h: 1.8, up: 1.2, bars: 'grid' },
    { kind: 'window', wall: 'front', along: 3.6, w: 1.8, h: 1.6, up: 1, bars: 'grid' },
    { kind: 'window', wall: 'front', along: -3.6, w: 1.8, h: 1.6, up: 1, bars: 'grid' },
  ],
  pieces: [
    { p: 'in_i211_3_unravel', wall: ['back', 3.6], o: { s: 1, ball: 1.9 } },
    { p: 'in_i211_3_dye', at: [5.05, 0, 2.3], o: { of: 'leaf', note: 0 } },
    { p: 'in_i211_3_dye', at: [3.55, 0, 2.4], o: { of: 'flamingo', note: 4 } },
    { p: 'in_i211_3_dye', at: [2.05, 0, 2.3], o: { of: 'pool', note: 7 } },
    { p: 'in_i211_3_needles', at: [-0.65, 0, 2.7], o: { h: 3 } },
    { p: 'in_i211_3_trail', at: [-0.65, 0, 1.75], o: { x: 2.45, z: 2.5 } },
    { p: 'in_i211_3_pegs', wall: ['back', -3.3, 2.15], o: { w: 3.9, rows: 2 } },
    { p: 'in_i211_3_onescarf', at: [3.3, 0, -0.9], deg: -6 },
    { p: 'in_i211_3_reel', at: [-1.7, 0, -1.6], o: { skin: 'coral' } },
    { p: 'in_i211_3_reel', at: [-2.7, 0, -1.9], o: { skin: 'leaf' } },
    { p: 'in_belt', at: [-5.35, 0, -1.6], deg: 90, o: { w: 3, of: 'jumpers', n: 5, skin: 'teal', big: 2 } },
    { p: 'in_pallet', at: [5.6, 0, -1.6], deg: 80, o: { n: 5, of: 'wool' } },
    { p: 'in_w3_lamp', at: [-3.4, 0, 0.5], o: { drop: 0.5, skin: 'teal', power: 1.9, reach: 5.5 } },
    { p: 'in_w3_lamp', at: [3.5, 0, 0.7], o: { drop: 0.6, skin: 'teal', power: 1.9, reach: 5.5 } },
    { p: 'in_w3_lamp', at: [0.4, 0, -1.6], o: { drop: 0.5, skin: 'sunflower', power: 1.4, reach: 4.5 } },
    { p: 'in_doormat', at: [0.4, 0, -3.45], o: { w: 1.4 } },
  ],
};
export default room;
