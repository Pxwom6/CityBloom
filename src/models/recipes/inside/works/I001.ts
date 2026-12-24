import { fire, steam } from '../../../kit/shelves/insideHome';
import { count, piece, size } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  type Tris,
  v,
  type V3,
} from '../../../../inside/shapes';
import {
  appears,
  around,
  bx,
  chip,
  disc,
  egg,
  flat,
  lit,
  mat,
  rod,
  satin,
  shiny,
  SIDES,
  slab,
} from './_shed';

/** The blacksmith's: lunch is on the anvil, and the next customer has come in his slippers. */

/** An anvil's side, seen square on, 2 long and 1 high: horn to +x, heel to −x. */
const ANVIL = [
  p(-0.42, 0),
  p(0.42, 0),
  p(0.4, 0.14),
  p(0.2, 0.26),
  p(0.17, 0.46),
  p(0.34, 0.6),
  p(0.6, 0.66),
  p(0.98, 0.86),
  p(1.02, 0.94),
  p(0.62, 1),
  p(-0.72, 1),
  p(-0.72, 0.74),
  p(-0.4, 0.68),
  p(-0.17, 0.46),
  p(-0.2, 0.26),
  p(-0.4, 0.14),
];

/** Buckets to sit on: where, and which way they look. */
const SEATS = [
  [-0.55, -0.95, 180],
  [0.55, 0.95, 0],
  [-0.55, 0.95, 0],
] as const;

export const lunch = piece({
  id: 'in_i001_lunch',
  name: 'Anvil laid for lunch',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.6, 1.6, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => laid(m));
    const k = o.s;
    m.solid(-1.25 * k, 1.7 * k, -0.5 * k, 0.5 * k, 0.9 * k);
    for (const [x, z, deg] of SEATS) {
      m.solidRound(x * k, z * k, 0.25 * k, 0.48);
      m.place([x * k, 0.5 * k, z * k], 'eat', 'sit', deg);
    }
  },
});

function laid(m: RoomMaker): void {
  m.part(
    'iron',
    (t) => {
      board(
        t,
        ANVIL.map(([x, y]) => p(x * 1.7, y * 0.86)),
        -0.42,
        0.84,
        0.05,
      );
      bx(t, 0, 0, 0, 1.7, 0.16, 1.1, 0.05);
    },
    { gloss: 0.8, crease: 40 },
  );
  m.part('chrome', (t) => bx(t, -0.08, 0.855, 0, 2.26, 0.03, 0.8, 0.012), shiny);
  // A checked cloth over the middle of it.
  m.part('snow', (t) => {
    slab(t, -0.05, 0.886, 0, 1.6, 0.012, 0.92);
    for (const s of SIDES) slab(t, -0.05, 0.62, s * 0.46, 1.6, 0.275, 0.012);
  });
  m.part(
    'tomato',
    (t) => {
      for (let i = 0; i < 6; i++) {
        const x = -0.72 + i * 0.268;
        mat(t, x - 0.067, x + 0.067, -0.46, 0.46, 0.9);
        chip(t, x, 0.62, -0.468, 0.134, 0.28);
      }
      for (const z of [-0.3, 0, 0.3]) mat(t, -0.85, 0.75, z - 0.06, z + 0.06, 0.902);
      chip(t, -0.05, 0.7, -0.469, 1.6, 0.1);
    },
    flat,
  );
  // A sandwich that needed the big hammer, soup, and an apple for the customer.
  m.at({ at: [-0.05, 0.905, 0] }, () => {
    m.part('steel', (t) => drum(t, 0, 0, 0, 0.03, 0.34, 18, 0.012), shiny);
    m.part('bread', (t) => {
      bx(t, 0, 0.03, 0, 0.42, 0.1, 0.34, 0.045);
      bx(t, 0, 0.23, 0, 0.42, 0.13, 0.34, 0.055);
    });
    m.part('lettuce', (t) => bx(t, 0, 0.12, 0, 0.5, 0.035, 0.4, 0.015));
    m.part('cheese', (t) => bx(t, 0, 0.15, 0, 0.46, 0.035, 0.37, 0.01), satin);
    m.part('tomato2', (t) => bx(t, 0, 0.185, 0, 0.42, 0.05, 0.35, 0.02), satin);
  });
  for (const [x, z, c] of [
    [0.55, -0.16, 'lagoon'],
    [-0.62, 0.14, 'sunflower'],
  ] as const) {
    m.part(
      c,
      (t) => lathe(t, [p(0, 0.9), p(0.1, 0.9), p(0.17, 1.02), p(0.15, 1.02), p(0, 0.96)], 14, x, z),
      shiny,
    );
    m.part('marigold', (t) => disc(t, x, 1.0, z, 0.15, 14), satin);
  }
  steam(m, 0.55, 1.03, -0.16, 2, 'snow', 0.9);
  m.part('tomato2', (t) => ball(t, 1.18, 0.98, 0, 0.085, 0.92, 10, 6), shiny);
  m.part('leaf', (t) => egg(t, 1.2, 1.08, 0, 0.045, 0.012, 0.022, 6, 3));
  // Buckets to sit on.
  for (const [x, z] of SEATS) {
    m.part(
      'metal',
      (t) => lathe(t, [p(0, 0.44), p(0.25, 0.44), p(0.26, 0.4), p(0.19, 0), p(0, 0)], 12, x, z),
      shiny,
    );
    m.part('two', (t) => drum(t, x, z, 0.42, 0.5, 0.24, 14, 0.035));
  }
}

/** The forge: a brick hearth, its hood going up through the roof, and bellows as big as an armchair. */
export const forge = piece({
  id: 'in_i001_forge',
  name: 'Forge',
  shelf: 'work',
  zero: 'back',
  solid: 'own',
  params: { h: size('Up to', 3.5, 2.8, 5, 0.1) },
  build(o, m) {
    m.part('brickred', (t) => {
      soft(t, -1.15, 1.15, 0, 0.72, -1.2, 0, 0.04);
      for (const s of SIDES) soft(t, s * 1.0 - 0.15, s * 1.0 + 0.15, 0.7, 1.75, -0.5, 0, 0.04);
      soft(t, -1.1, 1.1, 0.7, 1.9, -0.1, 0, 0.02);
    });
    // Courses, picked out here and there.
    m.part(
      'brick+',
      (t) => {
        for (let i = 0; i < 16; i++) {
          const y = 0.08 + (i % 4) * 0.16;
          const x = -0.92 + Math.floor(i / 4) * 0.56 + (i % 2) * 0.26;
          soft(t, x - 0.13, x + 0.13, y, y + 0.11, -1.225, -1.18, 0.015);
        }
      },
      { gloss: 0.2 },
    );
    m.part('stone', (t) => soft(t, -1.25, 1.25, 0.72, 0.84, -1.3, 0, 0.03));
    m.part(
      'brick',
      (t) =>
        board(
          t,
          [
            p(-1.25, 1.75),
            p(1.25, 1.75),
            p(1.2, 2.0),
            p(0.55, 2.7),
            p(0.5, o.h),
            p(-0.5, o.h),
            p(-0.55, 2.7),
            p(-1.2, 2.0),
          ],
          -0.95,
          0.95,
          0.05,
        ),
      { crease: 30 },
    );
    m.part('iron', (t) => soft(t, -1.3, 1.3, 1.66, 1.8, -1.0, 0, 0.03), satin);
    // The pan of coals.
    m.part('coal', (t) => {
      around(11, (c, s, i) =>
        egg(t, c * (0.35 + (i % 3) * 0.1), 0.86, -0.62 + s * 0.3, 0.13, 0.09, 0.12, 6, 4),
      );
    });
    m.part('flame', (t) => egg(t, 0, 0.85, -0.62, 0.42, 0.1, 0.28, 10, 4), { glow: 1 });
    fire(m, 0, 0.84, -0.6, true, 1.25);
    m.lamp([0, 1.25, -1.1], 'flame', 1.5, 5.5);
    // Horseshoes warming.
    m.part('neonyellow', (t) => horseshoe(t, 0.55, 0.9, -0.95, 0.13, 0.03, true), { glow: 0.7 });
    m.solid(-1.25, 1.25, -1.3, 0, 1.6);
    m.toy(
      {
        name: 'bellows',
        kind: 'once',
        secs: 2.6,
        sound: 'roar',
        says: ['Hoooof.', 'Asthma. It gets it from its mother.', 'That’s the toast done, too.'],
      },
      () => {
        m.at({ at: [1.72, 0.62, -0.75], deg: 90 }, () => {
          const leaf = (y: number) => (t: Tris) =>
            board(
              t,
              [
                p(-0.02, -0.75),
                p(0.1, -0.5),
                p(0.36, -0.1),
                p(0.38, 0.22),
                p(0.2, 0.48),
                p(0, 0.54),
                p(-0.2, 0.48),
                p(-0.38, 0.22),
                p(-0.36, -0.1),
                p(-0.1, -0.5),
              ].map(([a, b]) => p(a, b)),
              y,
              0.05,
              0.012,
            );
          m.at({ lean: -90 }, () => m.part('oak', leaf(0.12), satin));
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, 0.6], by: 0.16, every: 1.3 }, () => {
            m.at({ lean: -90 }, () => m.part('oak', leaf(-0.2), satin));
            m.part(
              'brass',
              (t) => around(8, (c, s) => ball(t, c * 0.28, 0.205, 0.1 + s * 0.3, 0.022, 0.6, 6, 3)),
              shiny,
            );
          });
          m.part('mahogany', (t) => {
            for (const y of [-0.06, 0.02, 0.1]) egg(t, 0, y, 0.12, 0.34, 0.05, 0.44, 12, 4);
          });
          m.part('brass', (t) => rod(t, v(0, 0, -0.5), v(0, 0, -0.86), 0.05, 8), shiny);
        });
        appears(m, [0, 0.9, -0.62], () => {
          for (const [x, h, c] of [
            [-0.25, 0.75, 'flame'],
            [0.25, 0.8, 'flame'],
            [0, 0.95, 'neonyellow'],
          ] as const)
            m.move({ k: 'flicker', at: [x, 0.9, -0.62], by: 0.3, rate: 0.9 }, () =>
              m.part(
                c,
                (t) =>
                  lathe(t, [p(0, 0.88), p(0.16, 1.0), p(0.1, 1.0 + h * 0.5), p(0, 0.9 + h)], 7, x, -0.62),
                lit,
              ),
            );
          m.lamp([0, 1.3, -0.9], 'flame', 1.6, 6);
        });
      },
    );
    m.part('oak', (t) => {
      for (const x of [1.45, 2.0]) for (const z of [-1.0, -0.5]) rod(t, v(x, 0, z), v(x, 0.42, z), 0.045, 6);
      soft(t, 1.38, 2.06, 0.38, 0.46, -1.08, -0.42, 0.02);
    });
    m.solid(1.3, 2.35, -1.15, -0.35, 1);
    m.place([-0.55, 0, -1.75], 'work', 'work', 180);
  },
});

/** A horseshoe, its open end down (or lying: `lies`), `r` to the middle of its iron. */
function horseshoe(t: Tris, x: number, y: number, z: number, r: number, k: number, lies = false): void {
  const way: V3[] = Array.from({ length: 11 }, (_, i) => {
    const a = -0.75 + (i / 10) * 4.64;
    const [c, s] = [cos(a) * r, sin(a) * r * 1.12];
    return lies ? v(x + c, y, z - s) : v(x + c, y + s, z);
  });
  pipe(t, way, k, 6);
}

/** A row of horseshoes from large to small: a peal of them. */
export const peal = piece({
  id: 'in_i001_peal',
  name: 'Horseshoes that ring',
  shelf: 'walls',
  zero: 'wall',
  params: { n: count('How many', 6, 3, 8) },
  build(o, m) {
    const w = o.n * 0.46;
    m.part('walnut', (t) => soft(t, -w / 2 - 0.15, w / 2 + 0.15, 0.33, 0.47, -0.09, 0, 0.02));
    const says = ['Ting.', 'Lucky.', 'That one’s a pony’s.', 'Dong.'];
    for (let i = 0; i < o.n; i++) {
      const x = -w / 2 + 0.23 + i * 0.46;
      const r = 0.125 + i * 0.013;
      m.part('brass', (t) => rod(t, v(x, 0.38, -0.06), v(x, 0.38, -0.2), 0.022, 6), shiny);
      m.toy(
        {
          name: 'horseshoe',
          kind: 'once',
          secs: 1.4,
          sound: 'bell',
          note: [12, 9, 7, 5, 4, 2, 0, -3][i],
          says: [says[i % 4]!],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 0.38, -0.15], by: 0.35, every: 0.7 }, () =>
            m.part(
              ['chrome', 'gold', 'steel', 'copper'][i % 4]!,
              (t) => horseshoe(t, x, 0.38 - r * 1.35, -0.15, r, 0.038),
              shiny,
            ),
          ),
      );
    }
  },
});

/** The small anvil, for work. The hammer knows the way. */
export const hammer = piece({
  id: 'in_i001_hammer',
  name: 'Hammer and anvil',
  shelf: 'work',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part('bark', (t) => drum(t, 0, 0, 0, 0.5, 0.36, 12, 0.03, 0.33));
    m.part('larch', (t) => disc(t, 0, 0.503, 0, 0.29, 12));
    m.at({ at: [0, 0.5, 0], scale: 0.5 }, () =>
      m.part('iron', (t) => board(t, ANVIL, -0.24, 0.48, 0.04), { gloss: 0.8, crease: 40 }),
    );
    m.part('chrome', (t) => bx(t, -0.02, 0.995, 0, 0.66, 0.015, 0.23, 0.006), shiny);
    m.toy(
      {
        name: 'hammer',
        kind: 'once',
        secs: 3.2,
        sound: 'ring',
        says: ['Ting, ting-a-ting-ting…', '…ting ting.', 'That’s the chorus.'],
      },
      () => {
        m.part('neonyellow', (t) => bx(t, 0.02, 1.01, 0, 0.34, 0.035, 0.07, 0.015), { glow: 0.8 });
        m.at({ at: [-0.72, 1.14, 0.03], tip: 24 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: -0.42, every: 0.8 }, () => {
            m.part('oak', (t) => rod(t, v(-0.05, 0, 0), v(0.72, 0, 0), 0.03, 7));
            m.part('steel', (t) => bx(t, 0.72, -0.16, 0, 0.16, 0.32, 0.16, 0.03), shiny);
          }),
        );
        for (let i = 0; i < 9; i++) {
          const a = i * 0.7 + 0.2;
          m.move(
            {
              k: 'ride',
              way: [cos(a) * 0.75, 0.25 + (i % 3) * 0.3, sin(a) * 0.6 - 0.1],
              every: 0.55,
              phase: (i * 0.37) % 1,
            },
            () =>
              m.move({ k: 'flicker', at: [0.05, 1.04, 0], by: 0.2, rate: 1 }, () =>
                m.part(i % 2 ? 'neonyellow' : 'flame', (t) => ball(t, 0.05, 1.04, 0, 0.035, 1, 5, 3), lit),
              ),
          );
        }
        m.lamp([0, 1.3, -0.3], 'flame', 0.7, 3);
      },
    );
    // (What it leans on while nobody is looking.)
    m.part(
      'two',
      (t) => {
        rod(t, v(-0.72, 0, 0.06), v(-0.72, 1.1, 0.06), 0.035, 7);
        drum(t, -0.72, 0.06, 0, 0.04, 0.16, 12, 0.01);
      },
      satin,
    );
    m.place([0.1, 0, -0.75], 'work', 'work', 180);
  },
});

/** A horse, waiting, in slippers: his own are in the fire. */
export const horse = piece({
  id: 'in_i001_horse',
  name: 'Horse in slippers',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part(
      'chestnut',
      (t) => {
        egg(t, 0, 0.92, 0.05, 0.3, 0.3, 0.6, 14, 8);
        pipe(t, [v(0, 0.98, -0.36), v(0, 1.28, -0.56), v(0, 1.5, -0.64)], [0.2, 0.15, 0.12], 10);
        for (const s of SIDES)
          for (const z of [-0.32, 0.42])
            pipe(
              t,
              [v(s * 0.16, 0.78, z), v(s * 0.17, 0.4, z + 0.02), v(s * 0.17, 0.12, z)],
              [0.105, 0.065, 0.07],
              8,
            );
      },
      { gloss: 0.35 },
    );
    m.toy(
      {
        name: 'horse',
        kind: 'once',
        secs: 2.6,
        sound: 'clunk',
        says: [
          'He takes a four. All four.',
          'Clip, flop, clip, flop.',
          'He rang ahead. We don’t know how.',
          'They’re his good slippers.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.42, -0.6], by: 0.16, every: 1.3 }, () => {
          m.part(
            'chestnut',
            (t) => {
              pipe(t, [v(0, 1.52, -0.58), v(0, 1.45, -0.78), v(0, 1.34, -0.98)], [0.15, 0.125, 0.1], 10);
              for (const s of SIDES) lathe(t, [p(0.045, 1.6), p(0.05, 1.68), p(0, 1.8)], 6, s * 0.08, -0.56);
            },
            { gloss: 0.35 },
          );
          m.part('cream', (t) => egg(t, 0, 1.31, -1.03, 0.115, 0.1, 0.1, 10, 6));
          m.part('snow', (t) => egg(t, 0, 1.5, -0.86, 0.045, 0.06, 0.07, 8, 4));
          m.part(
            'ink',
            (t) => {
              for (const s of SIDES) {
                ball(t, s * 0.115, 1.5, -0.78, 0.03, 1.3, 7, 4);
                ball(t, s * 0.05, 1.34, -1.12, 0.016, 1, 5, 3);
              }
            },
            shiny,
          );
          m.part('cocoa', (t) => {
            for (let i = 0; i < 6; i++) egg(t, 0, 1.68 - i * 0.12, -0.52 + i * 0.055, 0.05, 0.1, 0.1, 7, 4);
            egg(t, 0.0, 1.63, -0.72, 0.05, 0.05, 0.1, 7, 4);
          });
        }),
    );
    m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.05, 0.62], by: 0.16, every: 2.4 }, () =>
      m.part('cocoa', (t) =>
        pipe(
          t,
          bend([0, 1.05, 0.6], [0, 1.05, 0.88], [0, 0.45, 0.84], 5),
          [0.05, 0.09, 0.1, 0.09, 0.05, 0.02],
          7,
        ),
      ),
    );
    // Slippers with rabbits on.
    for (const s of SIDES)
      for (const z of [-0.32, 0.42])
        m.at({ at: [s * 0.17, 0, z] }, () => {
          m.part(
            'flamingo',
            (t) => {
              egg(t, 0, 0.07, -0.05, 0.12, 0.09, 0.2, 9, 5);
              for (const k of SIDES) egg(t, k * 0.045, 0.2, -0.1, 0.025, 0.085, 0.02, 6, 4);
            },
            { gloss: 0.1 },
          );
          m.part('snow', (t) => ball(t, 0, 0.1, -0.24, 0.028, 1, 6, 4));
          m.part(
            'ink',
            (t) => {
              for (const k of SIDES) ball(t, k * 0.045, 0.135, -0.2, 0.014, 1, 5, 3);
            },
            shiny,
          );
        });
    // A ticket on a string: he's next.
    m.part('tomato', (t) => slab(t, 0, 0.92, -0.58, 0.2, 0.24, 0.015));
    m.part(
      'snow',
      (t) => {
        for (const x of [-0.035, 0.035]) chip(t, x, 0.97, -0.592, 0.03, 0.14);
      },
      flat,
    );
    m.solid(-0.32, 0.32, -0.7, 0.68, 1.5);
  },
});

/** The daisy: nobody knew he had it in him. Under glass, on velvet. */
export const daisy = piece({
  id: 'in_i001_daisy',
  name: 'Iron daisy',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'walnut',
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.28, 0),
            p(0.26, 0.08),
            p(0.13, 0.16),
            p(0.12, 0.7),
            p(0.26, 0.8),
            p(0.26, 0.88),
            p(0, 0.88),
          ],
          14,
        ),
      satin,
    );
    m.part('wine', (t) => egg(t, 0, 0.9, 0, 0.22, 0.06, 0.22, 12, 5));
    m.toy(
      {
        name: 'iron daisy',
        kind: 'once',
        secs: 3,
        sound: 'musicbox',
        says: [
          'He made it with the big hammer.',
          'It weighs nothing. Well: four kilos.',
          'Loves me, loves me not, clang.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.35 }, () => {
          m.part(
            'iron',
            (t) => {
              pipe(t, bend([0, 0.94, 0], [0.05, 1.12, 0], [0, 1.3, -0.02], 5), 0.012, 5);
              egg(t, 0.06, 1.08, 0, 0.055, 0.012, 0.025, 6, 3);
            },
            satin,
          );
          m.at({ at: [0, 1.32, -0.02], lean: 20 }, () => {
            m.part(
              'chrome',
              (t) =>
                around(9, (c, s) =>
                  egg(
                    t,
                    c * 0.075,
                    s * 0.075,
                    0,
                    0.03 + Math.abs(c) * 0.02,
                    0.03 + Math.abs(s) * 0.02,
                    0.01,
                    6,
                    3,
                  ),
                ),
              shiny,
            );
            m.part('gold', (t) => ball(t, 0, 0, -0.012, 0.035, 1, 8, 4), shiny);
          });
        });
        m.lamp([0, 1.5, -0.1], 'bulb', 0.5, 2.2);
      },
    );
    m.part('ice', (t) => lathe(t, [p(0.21, 0.9), p(0.21, 1.35), p(0.15, 1.5), p(0, 1.56)], 16), {
      clear: true,
      gloss: 1,
      casts: false,
    });
    m.part(
      'gold',
      (t) => {
        ball(t, 0, 1.58, 0, 0.03, 1, 7, 4);
        hoop(t, 0, 0.9, 0, 0.215, 0.016, 16, 5);
      },
      shiny,
    );
  },
});

/** One gate. It took a year; it is leaning until somebody thinks of a fence. */
export const gate = piece({
  id: 'in_i001_gate',
  name: 'A gate for nothing in particular',
  shelf: 'walls',
  zero: 'back',
  params: { w: size('Width', 1.9, 1.2, 3, 0.1), h: size('Height', 2, 1.2, 2.8, 0.1) },
  build(o, m) {
    const { w, h } = o;
    m.at({ at: [0, 0.02, -0.34], lean: 8 }, () => {
      m.toy(
        {
          name: 'gate',
          kind: 'once',
          secs: 2,
          sound: 'creak',
          says: ['Creeeak. That’s how you know it’s finished.', 'Please shut it behind you.'],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 1, 0], at: [w / 2, 0, 0], by: 0.12, every: 2 }, () => {
            m.part(
              'navy',
              (t) => {
                for (const s of SIDES) rod(t, v((s * w) / 2, 0, 0), v((s * w) / 2, h * 0.86, 0), 0.045, 7);
                for (const y of [0.12, h * 0.5]) rod(t, v(-w / 2, y, 0), v(w / 2, y, 0), 0.028, 6);
                pipe(t, bend([-w / 2, h * 0.82, 0], [0, h * 1.12, 0], [w / 2, h * 0.82, 0], 7), 0.032, 6);
                for (let i = 1; i < 6; i++)
                  rod(t, v(-w / 2 + (i * w) / 6, 0.12, 0), v(-w / 2 + (i * w) / 6, h * 0.5, 0), 0.02, 5);
                for (const s of SIDES)
                  pipe(
                    t,
                    Array.from({ length: 13 }, (_, i) =>
                      v(
                        s * (w * 0.24 + cos(i * 0.75) * (0.05 + i * 0.013)),
                        h * 0.7 + sin(i * 0.75) * (0.05 + i * 0.013),
                        0,
                      ),
                    ),
                    0.02,
                    5,
                  );
              },
              shiny,
            );
            m.part(
              'gold',
              (t) => {
                for (const s of SIDES) ball(t, (s * w) / 2, h * 0.9, 0, 0.07, 1, 9, 5);
                board(t, round(4, 0.13, 0, h * 0.7), -0.03, 0.06, 0.02);
              },
              shiny,
            );
          }),
      );
    });
  },
});

/** The slack tub: anything hot goes in with a hiss. There's a rubber duck, for morale. */
export const tub = piece({
  id: 'in_i001_tub',
  name: 'Tub that hisses',
  shelf: 'work',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'oak',
      (t) =>
        lathe(
          t,
          [p(0, 0), p(0.36, 0), p(0.44, 0.3), p(0.42, 0.62), p(0.36, 0.62), p(0.36, 0.46), p(0, 0.46)],
          14,
        ),
      { gloss: 0.25, crease: 20 },
    );
    m.part(
      'iron',
      (t) => {
        hoop(t, 0, 0.16, 0, 0.405, 0.022, 14, 5);
        hoop(t, 0, 0.5, 0, 0.44, 0.022, 14, 5);
      },
      satin,
    );
    m.part('pool', (t) => disc(t, 0, 0.52, 0, 0.37, 14), shiny);
    m.toy(
      {
        name: 'tub',
        kind: 'once',
        secs: 3,
        sound: 'steam',
        says: ['Tssssssss.', 'Bath’s ready.', 'It was too hot for the duck. It isn’t now.'],
      },
      () => {
        m.move(
          { k: 'bob', way: [0, 0.05, 0], every: 0.8 },
          () => {
            m.part(
              'yellow',
              (t) => {
                egg(t, 0.05, 0.57, 0, 0.13, 0.085, 0.1, 9, 5);
                ball(t, -0.05, 0.68, 0, 0.07, 1, 8, 5);
              },
              shiny,
            );
            m.part('marigold', (t) => egg(t, -0.13, 0.67, 0, 0.035, 0.015, 0.03, 6, 3), shiny);
            m.part(
              'ink',
              (t) => {
                for (const s of SIDES) ball(t, -0.085, 0.7, s * 0.05, 0.012, 1, 5, 3);
              },
              shiny,
            );
          },
          true,
        );
        appears(m, [0, 0.55, 0], () => steam(m, 0, 0.55, 0, 5, 'snow', 2.6));
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I001',
  name: 'Blacksmith',
  w: 10,
  d: 6.4,
  h: 3.6,
  floor: 'stone',
  paper: 'half',
  paint: {
    floor: 'stone',
    floor2: 'oat',
    wall2: 'redbrick',
    wall: 'honey',
    trim: 'walnut',
    wood: 'walnut',
    two: 'tomato',
    three: 'sunflower',
  },
  dim: 0.2,
  says: [
    'Mind the hot one. It’s all the hot one.',
    'He’s been in that chair since Tuesday. Nice horse.',
    'Lunch? Pull up a bucket.',
    'I can do you a gate. I’ve done a gate.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 2, h: 2.7, c: 'navy' },
    { kind: 'window', wall: 'front', along: 3.2, w: 1.3, h: 1.6, up: 1.1 },
    { kind: 'window', wall: 'front', along: -3.2, w: 1.3, h: 1.6, up: 1.1 },
    { kind: 'window', wall: 'back', along: 4.1, w: 1.2, h: 1.6, up: 1.3 },
    { kind: 'window', wall: 'left', along: -0.9, w: 1.3, h: 1.6, up: 1.3 },
    { kind: 'window', wall: 'right', along: 0, w: 1.5, h: 1.6, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i001_forge', wall: ['back', -2.1], o: { h: 3.55 } },
    { p: 'in_i001_lunch', at: [-0.1, 0, -0.15], deg: 8, o: { s: 1.2 } },
    { p: 'in_i001_hammer', at: [3.55, 0, -0.55], deg: 20 },
    { p: 'in_i001_tub', at: [2.6, 0, -2.2] },
    { p: 'in_i001_horse', at: [-3.35, 0, 0.35], deg: 38 },
    { p: 'in_i001_peal', wall: ['back', 1.75, 2.0], o: { n: 6 } },
    { p: 'in_i001_gate', wall: ['left', 1.55], o: { w: 1.7, h: 2.1 } },
    { p: 'in_i001_daisy', at: [-4.3, 0, 2.45] },
    { p: 'in_drawers', wall: ['back', 1.4], o: { w: 1.5, h: 0.8, skin: 'navy', on: 'things' } },
    {
      p: 'in_island',
      at: [-4.1, 0, -2.2],
      deg: -20,
      o: { w: 1, d: 0.7, of: 'tools', and: 'none', kind: 'crates', big: 1.7 },
    },
    { p: 'in_pegs', wall: ['left', -2.35, 1.45], o: { n: 3, of: 'aprons', boots: false } },
    { p: 'in_pendant', at: [-1.3, 0, 1.0], o: { skin: 'marigold', drop: 1.05, kind: 'ball' } },
    { p: 'in_pendant', at: [-3.9, 0, 0.9], o: { skin: 'marigold', drop: 0.8, kind: 'ball' } },
    { p: 'in_doormat', at: [0, 0, -2.75], o: { w: 1.6 } },
  ],
};
export default room;
