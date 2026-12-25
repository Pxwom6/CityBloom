import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import { count, piece, size, skin, yes } from '../../../../inside/furniture';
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
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  TAU,
  rod,
  rope,
  around,
  disc,
  laidOut,
  ring,
  cloth,
  lamp,
  curled,
  mouse,
  flower,
  block,
  roundWalls,
  sheet,
} from './_terraces';

const BLUE = 'blue';
/** The inside of the cup: a line, a line, a flower, a bird who is coming the other way, and how deep the tea was. */
export const china = piece({
  id: 'in_r112_2_china',
  name: 'China wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 2, 0.4, 5, 0.01),
    h: size('Height', 3.3, 1.5, 5, 0.05),
    of: count('Painted with', 0, 0, 3),
    hole: yes('Leave room for a window', false),
  },
  build(o, m) {
    const w = o.w / 2 + 0.012;
    m.part(
      BLUE,
      (t) => {
        for (const [y0, y1] of [
          [o.h - 0.42, o.h - 0.32],
          [o.h - 0.26, o.h - 0.22],
          [0.86, 0.9],
        ] as const)
          box(t, -w, w, y0, y1, -0.008, 0, ['z+']);
        const n = Math.max(1, Math.round(o.w / 0.42));
        for (let i = 0; i < n; i++)
          board(t, round(12, 0.115, -o.w / 2 + ((i + 0.5) * o.w) / n, o.h - 0.13), -0.008, 0.008);
      },
      flat,
    );
    m.part(
      'snow',
      (t) => {
        const n = Math.max(1, Math.round(o.w / 0.42));
        for (let i = 0; i < n; i++)
          board(t, round(10, 0.06, -o.w / 2 + ((i + 0.5) * o.w) / n, o.h - 0.13), -0.012, 0.004);
      },
      flat,
    );
    // The tide mark.
    m.part(
      'biscuit',
      (t) => {
        const n = 10;
        for (let i = 0; i < n; i++) {
          const [a, b] = [-w + (i * 2 * w) / n, -w + ((i + 1) * 2 * w) / n];
          const y = (x: number) => 0.55 + 0.022 * sin(x * 5 + o.of);
          board(t, [p(a, 0.12), p(b, 0.12), p(b, y(b)), p(a, y(a))], -0.007, 0.006);
        }
      },
      flat,
    );
    m.part(
      'amber',
      (t) => {
        const n = 10;
        for (let i = 0; i < n; i++) {
          const [a, b] = [-w + (i * 2 * w) / n, -w + ((i + 1) * 2 * w) / n];
          const y = (x: number) => 0.55 + 0.022 * sin(x * 5 + o.of);
          board(t, [p(a, y(a) - 0.035), p(b, y(b) - 0.035), p(b, y(b)), p(a, y(a))], -0.011, 0.005);
        }
      },
      flat,
    );
    if (o.hole) return;
    const at = o.h * 0.56;
    m.at({ at: [0, at, 0] }, () => {
      if (o.of % 2 === 0) {
        m.part(
          BLUE,
          (t) => {
            board(t, flower(8, 0.3, 0, 0.12), -0.01, 0.01);
            pipe(t, [v(0, -0.12, -0.008), v(-0.05, -0.4, -0.008), v(0.02, -0.62, -0.008)], 0.016, 4);
            for (const [x, y, s] of [
              [-0.03, -0.3, 1],
              [-0.02, -0.46, -1],
              [0.0, -0.55, 1],
            ] as const)
              board(
                t,
                [p(x, y), p(x + s * 0.13, y + 0.03), p(x + s * 0.3, y + 0.17), p(x + s * 0.1, y + 0.14)]
                  .sort(() => 0)
                  .slice(),
                -0.008,
                0.008,
              );
            for (const s of [-1, 1])
              if (o.w > 1.3) {
                board(t, flower(6, 0.13, s * 0.52, -0.22 + s * 0.1), -0.008, 0.008);
                board(t, round(7, 0.04, s * 0.62, 0.32), -0.008, 0.008);
              }
          },
          flat,
        );
        m.part('periwinkle', (t) => board(t, flower(8, 0.18, 0, 0.12), -0.014, 0.004), flat);
        m.part(
          'snow',
          (t) => {
            board(t, round(10, 0.075, 0, 0.12), -0.017, 0.003);
            for (const s of [-1, 1])
              if (o.w > 1.3) board(t, round(8, 0.045, s * 0.52, -0.22 + s * 0.1), -0.011, 0.003);
          },
          flat,
        );
      } else {
        m.part(
          BLUE,
          (t) => {
            // A bird, and a little boat under it.
            board(
              t,
              [p(-0.3, 0.2), p(-0.12, 0.12), p(0.12, 0.14), p(0.36, 0.3), p(0.1, 0.32), p(-0.16, 0.3)],
              -0.009,
              0.009,
            );
            board(t, [p(-0.06, 0.26), p(0.1, 0.26), p(0.2, 0.52), p(0.02, 0.44)], -0.012, 0.01);
            board(t, [p(-0.28, -0.42), p(0.28, -0.42), p(0.38, -0.27), p(-0.38, -0.27)], -0.009, 0.009);
            board(t, [p(-0.02, -0.25), p(0.22, -0.23), p(-0.02, 0.02)], -0.009, 0.009);
            for (const x of [-0.42, 0, 0.42])
              pipe(
                t,
                bend([x - 0.16, -0.5, -0.006], [x, -0.44, -0.006], [x + 0.16, -0.5, -0.006], 4),
                0.012,
                3,
              );
          },
          flat,
        );
        m.part('snow', (t) => board(t, round(6, 0.018, -0.2, 0.225), -0.013, 0.004), flat);
      }
    });
  },
});

/** Two pictures the leaves know, as [x, z] of each leaf, and which way it lies in each. */
const LEAVES: readonly (readonly [P2, P2, number])[] = (() => {
  const line = (a: P2, b: P2, n: number): P2[] =>
    Array.from({ length: n }, (_, i) =>
      p(a[0] + ((b[0] - a[0]) * i) / Math.max(1, n - 1), a[1] + ((b[1] - a[1]) * i) / Math.max(1, n - 1)),
    );
  // A cat's face: round, two ears, two eyes, a nose and whiskers.
  const cat: P2[] = [
    ...Array.from({ length: 20 }, (_, i) => {
      const a = (i / 20) * TAU;
      return p(cos(a) * 0.66, sin(a) * 0.56 - 0.12);
    }),
    ...[-1, 1].flatMap((s) => [
      ...line(p(s * 0.6, 0.32), p(s * 0.52, 0.8), 4),
      ...line(p(s * 0.4, 0.66), p(s * 0.22, 0.48), 2),
      p(s * 0.25, 0.02),
      p(s * 0.29, 0.02),
      ...line(p(s * 0.42, -0.24), p(s * 0.94, -0.16), 3),
    ]),
    p(-0.03, -0.2),
    p(0.03, -0.2),
    p(-0.1, -0.36),
    p(0.1, -0.36),
  ];
  // A ship: a hull, a mast, two sails and the sea.
  const ship: P2[] = [
    ...line(p(-0.74, -0.2), p(0.74, -0.2), 9),
    ...line(p(-0.5, -0.48), p(0.5, -0.48), 6),
    ...line(p(-0.65, -0.34), p(-0.65, -0.34), 1),
    ...line(p(0.65, -0.34), p(0.65, -0.34), 1),
    ...line(p(0, -0.08), p(0, 0.82), 7),
    ...line(p(0.1, 0.74), p(0.56, 0.04), 6),
    ...line(p(0.44, -0.02), p(0.12, -0.02), 3),
    ...line(p(-0.1, 0.6), p(-0.44, 0.04), 5),
    ...line(p(-0.32, -0.02), p(-0.12, -0.02), 2),
    ...line(p(-0.9, -0.68), p(0.9, -0.68), 6),
  ];
  return cat.map((q, i) => [q, ship[i]!, (i * 53) % 60] as const);
})();
/** What's left in the bottom, for reading. It has never once been wrong about cats. */
export const leaves = piece({
  id: 'in_r112_2_leaves',
  name: 'Tea leaves that make a picture',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1.25, 0.6, 2.5, 0.05) },
  build(o, m) {
    const k = o.r;
    m.part(BLUE, (t) => ring(t, 0, 0.007, 0, k * 1.2, k * 1.26, 36), flat);
    m.part('amber', (t) => disc(t, 0, 0.01, 0, k * 1.17, 32), { ...flat, gloss: 1 });
    m.part('honey', (t) => disc(t, 0, 0.0125, 0, k * 1.08, 32), { ...flat, gloss: 1 });
    m.toy(
      {
        name: 'tea leaves',
        sound: 'swish',
        says: [
          'A ship! You’re going on a journey. Or it’s a hat.',
          'A cat. You’re going to meet a cat. You’ve got a cat.',
          'They’ve never been wrong. They’ve been vague.',
        ],
      },
      () => {
        LEAVES.forEach(([a, b, deg], i) =>
          m.move(
            {
              k: 'open',
              way: [(b[0] - a[0]) * k * 0.95, 0, (b[1] - a[1]) * k * 0.95],
              time: 0.5 + (i % 5) * 0.12,
            },
            () =>
              m.at({ at: [a[0] * k * 0.95, 0.016, a[1] * k * 0.95], deg }, () =>
                m.part(
                  i % 3 ? 'bark' : 'umber',
                  (t) => {
                    const s = 0.092 * k;
                    facing(
                      t,
                      [
                        v(-s, 0, 0),
                        v(-s * 0.2, 0.004, s * 0.55),
                        v(s, 0, s * 0.1),
                        v(s * 0.1, 0.004, -s * 0.5),
                      ],
                      [0, 1, 0],
                    );
                  },
                  flat,
                ),
              ),
          ),
        );
      },
    );
  },
});

/** A spoon as long as a bus, and the lumps one climbs to get to the top of it. */
export const spoon = piece({
  id: 'in_r112_2_spoon',
  name: 'Spoon to slide down',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    // Lumps: three steps up, then the slide out along −x.
    const lumps = [
      [0, 0.3],
      [0, 0.6],
      [0, 0.9],
    ] as const;
    lumps.forEach(([, y], i) => {
      const z = 0.6 - i * 0.6;
      for (let j = 0; j <= i; j++) sugar(m, 0.62, j * 0.3, z, 0.58, 0.3, i + j);
      m.step(0.33, 0.91, z - 0.29, z + 0.29, y);
    });
    const way: V3[] = [
      v(0.95, 1.32, -0.6),
      v(0.62, 1.06, -0.6),
      v(0.3, 0.9, -0.6),
      v(-0.2, 0.52, -0.6),
      v(-0.8, 0.2, -0.6),
      v(-1.15, 0.11, -0.6),
    ];
    m.toy(
      {
        name: 'spoon',
        kind: 'once',
        secs: 1.8,
        sound: 'whee',
        says: ['Wheee! Clink.', 'One lump, or two?', 'Polished by trousers.'],
      },
      () => {
        m.part(
          'chrome',
          (t) => {
            for (const s of [-1, 1])
              pipe(
                t,
                way.map(([x, y, z]) => v(x, y + 0.045, z + s * 0.17)),
                0.04,
                6,
              );
            for (let i = 0; i + 1 < way.length; i++) {
              const [a, b] = [way[i]!, way[i + 1]!];
              sheet(t, [
                v(a[0], a[1] + 0.01, a[2] - 0.17),
                v(b[0], b[1] + 0.01, b[2] - 0.17),
                v(b[0], b[1] + 0.01, b[2] + 0.17),
                v(a[0], a[1] + 0.01, a[2] + 0.17),
              ]);
            }
            const q: Tris = [];
            lathe(
              q,
              [
                p(0, 0.03),
                p(0.24, 0.05),
                p(0.36, 0.13),
                p(0.38, 0.15),
                p(0.35, 0.16),
                p(0.22, 0.085),
                p(0, 0.065),
              ],
              22,
            );
            for (let i = 0; i < q.length; i += 3) t.push(-1.55 + q[i]! * 1.35, q[i + 1]!, -0.6 + q[i + 2]!);
            ball(t, 1.0, 1.36, -0.6, 0.14, 0.4, 10, 5);
          },
          shiny,
        );
        m.move({ k: 'open', way: [-1.95, -0.72, 0], time: 1.1 }, () =>
          m.at({ at: [0.38, 0.94, -0.6], deg: 90 }, () => mouse(m, 'mist', 'tomato', 1.5)),
        );
      },
    );
    m.solid(-2.05, 0.3, -0.98, -0.22, 0.35);
    m.place([0.62, 0.9, -0.6], 'play', 'stand', 90);
  },
});

/** One lump. */
function sugar(m: RoomMaker, x: number, y: number, z: number, w: number, h: number, seed: number): void {
  m.at({ at: [x, y, z], deg: ((seed * 37) % 7) - 3 }, () => {
    m.part('snow', (t) => soft(t, -w / 2, w / 2, 0.004, h - 0.004, -w / 2, w / 2, 0.035), { gloss: 0.3 });
    m.part(
      'milk',
      (t) => {
        for (let i = 0; i < 5; i++) {
          const [a, b] = [((i * 0.37 + seed * 0.21) % 0.8) - 0.4, ((i * 0.23 + seed * 0.33) % 0.7) + 0.15];
          box(t, a * w - 0.018, a * w + 0.018, b * h - 0.018, b * h + 0.018, -w / 2 - 0.006, -w / 2 + 0.01);
        }
      },
      { ...flat, gloss: 1 },
    );
  });
}

/** Lumps again, for sitting on. It lasts longer if nobody brings a drink. */
export const sofa = piece({
  id: 'in_r112_2_sofa',
  name: 'Sugar-lump sofa',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { n: count('Lumps long', 3, 2, 5), skin: skin('tomato', 'Cushions') },
  build(o, m) {
    const e = 0.6;
    const w = (o.n * e) / 2;
    m.solid(-w - 0.3, w + 0.3, -0.42, 0.42, 0.9);
    for (let i = 0; i < o.n; i++) {
      const x = -w + e * (i + 0.5);
      sugar(m, x, 0, -0.1, e, 0.4, i);
      sugar(m, x + 0.02, 0.4, 0.22, e - 0.04, 0.46, i + 4);
      m.place([x, 0.4, -0.12], 'rest', 'sit');
    }
    for (const s of [-1, 1]) sugar(m, s * (w + 0.18), 0, 0, 0.42, 0.62, s + 8);
    for (const [x, tip, c] of [
      [-w + 0.2, 10, o.skin],
      [w - 0.18, -12, BLUE],
    ] as const)
      m.at({ at: [x, 0.42, 0.0], tip, lean: 14 }, () =>
        m.part(c, (t) => soft(t, -0.18, 0.18, 0, 0.34, -0.07, 0.05, 0.05), matt),
      );
  },
});

/** A nap, brewing. */
export const teabag = piece({
  id: 'in_r112_2_teabag',
  name: 'Teabag hammock',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('ivory') },
  build(o, m) {
    m.solid(-0.62, 0.62, -0.4, 0.4, 0.8);
    m.part(
      'oak',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * 0.95, 0, -0.32), v(s * 0.86, 1.25, 0), 0.032, 6);
          rod(t, v(s * 0.95, 0, 0.32), v(s * 0.86, 1.25, 0), 0.032, 6);
        }
        rod(t, v(-0.9, 1.24, 0), v(0.9, 1.24, 0), 0.03, 6);
      },
      satin,
    );
    m.toy(
      {
        name: 'teabag hammock',
        kind: 'once',
        secs: 3,
        sound: 'creak',
        says: [
          'Shh. He’s brewing.',
          'Four minutes, or he gets bitter.',
          'Jasmine. No, that’s the mouse’s name.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.24, 0], by: 0.22, every: 1.5 }, () => {
          const at = (i: number, j: number): V3 => {
            const [a, b] = [i / 6 - 0.5, j / 4 - 0.5];
            return v(a * 1.3, 0.62 + a * a * 1.5 + b * b * 0.9, b * 0.72);
          };
          m.part(
            o.skin,
            (t) =>
              cloth(
                t,
                Array.from({ length: 7 }, (_, i) => Array.from({ length: 5 }, (_u, j) => at(i, j))),
              ),
            { crease: 60, gloss: 0.1 },
          );
          m.part(
            'umber',
            (t) => {
              for (let i = 0; i < 16; i++) {
                const [x, z] = [((i * 0.37) % 0.8) - 0.4, ((i * 0.23) % 0.34) - 0.17];
                disc(t, x, 0.632 + x * x * 0.9 + z * z * 1.7, z, 0.03, 5);
              }
            },
            flat,
          );
          rope(m, [v(-0.65, 1.0, 0), v(-0.86, 1.24, 0)], 'snow', 0.012);
          rope(m, [v(0.65, 1.0, 0), v(0.86, 1.24, 0)], 'snow', 0.012);
          rope(m, [v(0.6, 1.0, -0.3), v(0.68, 0.7, -0.42), v(0.66, 0.42, -0.44)], 'snow', 0.009);
          m.at({ at: [0.66, 0.42, -0.45], tip: 6 }, () => {
            m.part('tomato', (t) => soft(t, -0.11, 0.11, -0.24, 0, -0.012, 0.012, 0.006), matt);
            m.part('snow', (t) => board(t, flower(5, 0.06, 0, -0.12), -0.018, 0.006), flat);
          });
          m.at({ at: [0.05, 0.7, 0.02], deg: 80 }, () => curled(m, 'tabby', 0.9));
        }),
    );
  },
});

/** The pot, which is a lamp in the evenings. The steam is real; it just isn't very warm. */
export const teapot = piece({
  id: 'in_r112_2_teapot',
  name: 'Teapot lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.5, 2, 0.05), skin: skin('snow') },
  build(o, m) {
    m.solidRound(0, 0, 0.42 * o.s, 0.9);
    m.at({ scale: o.s }, () => {
      lamp(
        m,
        {
          name: 'teapot lamp',
          at: [0, 0.75, -0.6],
          c: 'flame',
          power: 1.5,
          reach: 5,
          says: ['Pour. It’s light. Two sugars.', 'It’s been keeping warm since Grandma.'],
        },
        () => {
          m.part(
            o.skin,
            (t) => {
              lathe(
                t,
                [
                  p(0, 0.05),
                  p(0.22, 0.05),
                  p(0.36, 0.2),
                  p(0.42, 0.4),
                  p(0.36, 0.6),
                  p(0.22, 0.72),
                  p(0, 0.72),
                ],
                20,
              );
            },
            { glow: 0.42, gloss: 1, casts: true },
          );
          m.part(
            'flame',
            (t) => {
              ball(t, -0.72, 0.72, 0, 0.055, 1, 8, 5);
            },
            lit,
          );
        },
      );
      m.part(
        o.skin,
        (t) => {
          pipe(
            t,
            [v(-0.36, 0.34, 0), v(-0.52, 0.4, 0), v(-0.6, 0.58, 0), v(-0.72, 0.7, 0)],
            [0.11, 0.08, 0.055, 0.05],
            9,
          );
          pipe(t, bend([0.38, 0.54, 0], [0.82, 0.5, 0], [0.38, 0.2, 0], 8), 0.042, 7);
          lathe(t, [p(0.24, 0.71), p(0.2, 0.78), p(0.07, 0.83), p(0, 0.84)], 16);
        },
        shiny,
      );
      m.part(
        BLUE,
        (t) => {
          ball(t, 0, 0.88, 0, 0.055, 1, 8, 5);
          lathe(t, [p(0.424, 0.37), p(0.43, 0.4), p(0.424, 0.43)], 20);
          lathe(t, [p(0.23, 0.045), p(0.24, 0.07), p(0.22, 0.07)], 16);
          board(t, flower(7, 0.14, 0, 0.4), -0.45, 0.05);
        },
        satin,
      );
      for (let i = 0; i < 4; i++)
        m.move({ k: 'ride', way: [i % 2 ? 0.1 : -0.1, 0.7, 0], every: 3, phase: i / 4 }, () =>
          m.move({ k: 'flicker', at: [-0.72, 0.8, 0], by: 0.3, rate: 0.33, rise: 0.001 }, () =>
            m.part('cloud', (t) => ball(t, -0.72, 0.8, 0, 0.075, 1, 7, 5), {
              clear: true,
              casts: false,
              gloss: 0,
            }),
          ),
        );
    });
  },
});

/** A biscuit, for a table. Somebody couldn't wait. */
export const biscuit = piece({
  id: 'in_r112_2_biscuit',
  name: 'Biscuit table',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.55, 0.3, 1.2, 0.05) },
  build(o, m) {
    const { r } = o;
    m.solidRound(0, 0, r, 0.5);
    const edge: P2[] = [];
    for (let i = 0; i < 40; i++) {
      const a = (i * TAU) / 40;
      const bite = Math.max(
        0,
        1 - Math.sqrt((cos(a) - 0.75) * (cos(a) - 0.75) + (sin(a) + 0.66) * (sin(a) + 0.66)) / 0.42,
      );
      edge.push(
        p(cos(a) * r * (1 + (i % 2) * 0.05 - bite * 0.42), sin(a) * r * (1 + (i % 2) * 0.05 - bite * 0.42)),
      );
    }
    m.part(
      'biscuit',
      (t) => {
        for (const [y0, y1] of [
          [0.3, 0.38],
          [0.42, 0.5],
        ] as const) {
          facing(
            t,
            edge.map(([x, z]) => v(x, y1, z)),
            [0, 1, 0],
          );
          edge.forEach(([x, z], i) => {
            const [x1, z1] = edge[(i + 1) % edge.length]!;
            facing(t, [v(x, y0, z), v(x1, y0, z1), v(x1, y1, z1), v(x, y1, z)], [x, 0, z]);
          });
        }
      },
      { gloss: 0.1, crease: 40 },
    );
    m.part(
      'jam',
      (t) => {
        drum(t, 0, 0, 0.37, 0.43, r * 0.62, 18, 0.01);
        board(t, [p(0, 0), p(0.001, 0), p(0, 0.001)], 0.4, 0.001);
      },
      shiny,
    );
    m.part('jam', (t) => laidOut(t, heartOn(r * 0.34), 0.503), { ...flat, gloss: 1 });
    m.part(
      'crust',
      (t) => {
        for (let i = 0; i < 9; i++)
          disc(t, cos(i * 0.7) * r * 0.74, 0.503, sin(i * 0.7) * r * 0.74 * (i === 8 ? 0.4 : 1), 0.022, 6);
        for (const [x, z] of [
          [0.5, -0.5],
          [0.62, -0.38],
          [0.42, -0.62],
        ] as const)
          block(t, x * r * 2, 0, z * r * 2, 0.05, 0.03, 0.04, 0.01);
      },
      matt,
    );
    m.part(
      'larch',
      (t) =>
        around(3, (_, c, s) =>
          rod(t, v(c * r * 0.4, 0.3, s * r * 0.4), v(c * r * 0.7, 0, s * r * 0.7), 0.03, 6),
        ),
      satin,
    );
  },
});
const heartOn = (s: number): P2[] => [
  p(0, -s),
  p(s * 0.7, -s * 0.2),
  p(s * 0.95, s * 0.35),
  p(s * 0.5, s * 0.8),
  p(0, s * 0.4),
  p(-s * 0.5, s * 0.8),
  p(-s * 0.95, s * 0.35),
  p(-s * 0.7, -s * 0.2),
];

const [W, D] = [8.6, 7];
const WINDOWS = [7, 10];
/** The bottom cup of the pile. One gets used to the slope, and to being stirred. */
const room: RoomRecipe = {
  v: 1,
  id: 'R112-2',
  name: 'Pile of teacups',
  w: W,
  d: D,
  h: 3.3,
  shape: 'round',
  floor: 'stone',
  dim: 0.42,
  paint: { floor: 'snow', floor2: 'ivory', wood: 'larch', trim: BLUE, wall: 'snow' },
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.4, h: 2.3, top: 'arch', c: 'coral' },
    { kind: 'window', wall: 7, along: 0, w: 1.2, h: 1.3, up: 1.1, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 10, along: 0, w: 1.1, h: 1.2, up: 1.2, top: 'round', bars: 'cross' },
  ],
  pieces: [
    ...roundWalls(W, D).map(({ i, l }) => ({
      p: 'in_r112_2_china',
      wall: [i, 0, 0] as [number, number, number],
      o: { w: Math.round(l * 100) / 100, h: 3.3, of: i % 4, hole: WINDOWS.includes(i) },
    })),
    { p: 'in_r112_2_leaves', at: [-0.05, 0, -0.35], o: { r: 1.15 } },
    { p: 'in_r112_2_spoon', at: [-0.3, 0, 2.4], deg: -2 },
    { p: 'in_r112_2_sofa', at: [1.95, 0, 1.75], deg: 32 },
    { p: 'in_r112_2_biscuit', at: [1.3, 0, 0.85], deg: 20, o: { r: 0.42 } },
    { p: 'in_r112_2_teapot', at: [3.35, 0, 1.0], deg: -30 },
    { p: 'in_r112_2_teabag', at: [-3.1, 0, 1.6], deg: -48 },
    { p: 'in_pendant', at: [-1.95, 0, 0.1], o: { drop: 0.55, kind: 'teacup', skin: 'coral' } },
    { p: 'in_counter', wall: [11, 0.1], o: { w: 1.7, skin: 'coral', has: 'both' } },
    { nook: 'pet', at: [-0.95, 0, -1.75], deg: 20 },
    { nook: 'table', at: [2.2, 0, -1.35], deg: 20 },
    {
      p: 'in_bed',
      wall: [4, 0.35],
      o: { w: 1.5, l: 1.85, quilt: 'sunflower', pattern: 'dots', head: 'round', skin: 'coral' },
    },
    { nook: 'bed', wall: [2, 0.25] },
    { p: 'in_doormat', at: [0, 0, -3.05], o: { skin: 'coral' } },
  ],
};
export default room;
