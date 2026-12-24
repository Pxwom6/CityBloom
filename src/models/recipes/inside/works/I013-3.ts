import { count, piece, size } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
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
  type P2,
  pipe,
  round,
  sin,
  star,
  type Tris,
  v,
} from '../../../../inside/shapes';
import { speck } from '../../../../inside/shell';
import {
  appears,
  around,
  asleep,
  bx,
  egg,
  eyes,
  flat,
  loop,
  matt,
  mouse,
  patch,
  rod,
  satin,
  shiny,
  SIDES,
} from './_shed';

/** The quilt maker's: the quilt covers the bed, and the floor, and the walls, and the table, and somebody's uncle. */

const CLOTHS = [
  'lagoon',
  'plum',
  'rose',
  'sunflower',
  'cream',
  'periwinkle',
  'tomato',
  'mint',
  'mauve',
  'butter',
];
/** The cloth of a patch, and its pattern's. */
const cloth = (i: number, j: number, seed = 1): [string, string, number] => {
  const k = Math.floor(speck(i * 7 + 3, j * 5 + seed) * 10);
  return [
    CLOTHS[(k + ((i + j) % 2) * 3) % 10]!,
    CLOTHS[(k + 4 + ((i + j) % 2) * 3) % 10]!,
    Math.floor(speck(i + 11, j * 3 + seed) * 6),
  ];
};
/** For underfoot: washed so often. */
const PALE = ['icing', 'powder', 'butter', 'mintice', 'lilac', 'shell'];
/** What is on a patch, in its own square of −1 to 1. */
function motif(kind: number): P2[][] {
  if (kind === 0) return [heart(1.1, 0, 0)];
  if (kind === 1) return [star(5, 0.72, 0.32)];
  if (kind === 2)
    return [-0.5, 0, 0.5].map((x) => [
      p(x - 0.11, -0.85),
      p(x + 0.11, -0.85),
      p(x + 0.11, 0.85),
      p(x - 0.11, 0.85),
    ]);
  if (kind === 3)
    return [
      [-0.45, -0.45],
      [0.45, 0.45],
      [0, 0],
      [-0.45, 0.45],
      [0.45, -0.45],
    ].map(([x, y]) => round(9, 0.17, x, y));
  if (kind === 4) return [[p(-0.85, -0.85), p(0.85, -0.85), p(-0.85, 0.85)]];
  return [round(14, 0.55)];
}

/** The quilt, on the floor. */
export const carpet = piece({
  id: 'in_i013_3_carpet',
  name: 'Quilt, as carpet',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    n: count('Across', 9, 2, 14),
    m: count('Back', 6, 2, 10),
    s: size('Patch', 1.02, 0.4, 1.6, 0.02),
    seed: count('Whose', 1, 1, 9),
  },
  build(o, m) {
    const by = new Map<string, Tris>();
    const lay = (c: string): Tris => {
      let t = by.get(c);
      if (!t) by.set(c, (t = []));
      return t;
    };
    for (let i = 0; i < o.n; i++)
      for (let j = 0; j < o.m; j++) {
        const [, , k] = cloth(i, j, o.seed);
        const a = PALE[(i * 2 + j * 3 + ((i * j) % 2)) % 6]!;
        const b = 'snow';
        const [x, z, h] = [(i - (o.n - 1) / 2) * o.s, (j - (o.m - 1) / 2) * o.s, o.s / 2];
        patch(lay(a), [p(x - h, z - h), p(x + h, z - h), p(x + h, z + h), p(x - h, z + h)], 0.006);
        for (const q of motif(k))
          patch(
            lay(b),
            q.map(([u, w]) => p(x + u * h * 0.72, z + w * h * 0.72)),
            0.0095,
          );
        // Stitches.
        const t = lay('mauve');
        for (let q = 0; q < 6; q++) {
          const u = x - h + (q + 0.3) * (o.s / 6);
          patch(
            t,
            [
              p(u, z - h - 0.012),
              p(u + o.s / 11, z - h - 0.012),
              p(u + o.s / 11, z - h + 0.012),
              p(u, z - h + 0.012),
            ],
            0.012,
          );
          const w = z - h + (q + 0.3) * (o.s / 6);
          patch(
            t,
            [
              p(x - h - 0.012, w),
              p(x - h + 0.012, w),
              p(x - h + 0.012, w + o.s / 11),
              p(x - h - 0.012, w + o.s / 11),
            ],
            0.012,
          );
        }
      }
    for (const [c, t] of by) m.part(c, (q) => q.push(...t), { gloss: 0, crease: 0, casts: false });
  },
});

/** The quilt, on the wall; and every few patches of it a drawer. */
export const wall = piece({
  id: 'in_i013_3_wall',
  name: 'Quilt of drawers',
  shelf: 'storage',
  zero: 'wall',
  params: {
    n: count('Across', 7, 2, 14),
    m: count('Up', 4, 1, 6),
    s: size('Patch', 0.72, 0.4, 1.2, 0.02),
    seed: count('Whose', 3, 1, 9),
    drawers: count('Drawers', 8, 0, 9),
  },
  build(o, m) {
    const by = new Map<string, Tris>();
    const lay = (c: string): Tris => {
      let t = by.get(c);
      if (!t) by.set(c, (t = []));
      return t;
    };
    const total = o.n * o.m;
    const chosen = Array.from(
      { length: o.drawers },
      (_, k) => (Math.floor(((k + 0.5) * total) / Math.max(1, o.drawers)) + (k % 2) * 2) % total,
    );
    const says = [
      ['Buttons. Two of them are looking at you.'],
      ['Mew! That’s where she went.'],
      ['Sandwich. Tuesday’s.', 'Cheese and thread.'],
      ['One sock. The other one’s in a different quilt.'],
      ['Scissors. Do NOT run.'],
      ['A smaller quilt, for the drawer.'],
      ['“Shut the door, love, there’s a draught.”'],
      ['The end of the thread! Nobody pull it.'],
      ['Moths. Tiny moths. Very sorry moths.'],
    ];
    for (let j = 0; j < o.m; j++)
      for (let i = 0; i < o.n; i++) {
        const [a, b, k] = cloth(i, j, o.seed);
        const [x, y, h] = [(i - (o.n - 1) / 2) * o.s, (j + 0.5) * o.s, o.s / 2];
        const d = chosen.indexOf(j * o.n + i);
        const face = (t: Tris, q: readonly P2[], z: number) =>
          facing(
            t,
            q.map(([u, w]) => v(x + u, y + w, z)),
            [0, 0, -1],
          );
        if (d < 0) {
          const t = lay(a);
          bx(t, x, y - h + 0.01, -0.02, o.s - 0.02, o.s - 0.02, 0.09, 0.03);
          for (const q of motif(k))
            face(
              lay(b),
              q.map(([u, w]) => p(u * h * 0.68, w * h * 0.68)),
              -0.069,
            );
        } else {
          m.part(
            'cocoa',
            (t) =>
              face(
                t,
                [
                  p(-h * 0.96, -h * 0.96),
                  p(h * 0.96, -h * 0.96),
                  p(h * 0.96, h * 0.96),
                  p(-h * 0.96, h * 0.96),
                ],
                -0.012,
              ),
            flat,
          );
          m.toy(
            {
              name: 'drawer',
              kind: 'once',
              secs: 2.8,
              sound: d === 1 ? 'meow' : d === 6 ? 'cuckoo' : 'slide',
              says: says[d % 9]!,
            },
            () => {
              m.move({ k: 'open', way: [0, 0, -0.5], time: 0.35 }, () => {
                m.part(a, (t) => bx(t, x, y - h + 0.02, -0.03, o.s - 0.04, o.s - 0.04, 0.09, 0.03), matt);
                m.part(
                  b,
                  (t) => {
                    for (const q of motif(k))
                      face(
                        t,
                        q.map(([u, w]) => p(u * h * 0.68, w * h * 0.68)),
                        -0.08,
                      );
                  },
                  { gloss: 0, casts: false, crease: 0 },
                );
                m.part('gold', (t) => ball(t, x, y, -0.11, 0.045, 1, 8, 5), shiny);
              });
              appears(m, [x, y, -0.3], () => {
                m.at({ at: [x, y + h * 0.35, -0.3], scale: (o.s / 0.72) * 1.05 }, () => inside(m, d % 9));
              });
            },
          );
        }
      }
    for (const [c, t] of by) m.part(c, (q) => q.push(...t), { gloss: 0.05, casts: false });
  },
});
function inside(m: RoomMaker, d: number): void {
  if (d === 0) {
    for (const [x, c, y] of [
      [-0.12, 'snow', 0.12],
      [0.12, 'snow', 0.12],
      [0, 'tomato', 0.03],
      [0.17, 'pool', 0.02],
      [-0.18, 'leaf', 0.02],
    ] as const) {
      m.part(c, (t) => board(t, round(14, 0.1, x, y + 0.1), -0.05, 0.03, 0.01), satin);
      m.part('ink', (t) => {
        for (const s of SIDES) board(t, round(6, 0.016, x + s * 0.03, y + 0.1), -0.06, 0.02);
      });
    }
  } else if (d === 1) {
    m.at({ scale: 0.8 }, () => {
      m.part('ginger', (t) => {
        ball(t, 0, 0.24, 0, 0.17, 0.92, 12, 7);
        for (const s of SIDES) {
          lathe(t, [p(0, 0.5), p(0.065, 0.35), p(0, 0.33)], 5, s * 0.1, 0.01);
          egg(t, s * 0.13, 0.12, -0.2, 0.05, 0.05, 0.07, 7, 4);
        }
      });
      eyes(m, 0, 0.27, -0.14, 0.065, 0.042);
    });
  } else if (d === 2) {
    m.part('bread', (t) => {
      bx(t, 0, 0.04, 0, 0.4, 0.06, 0.26, 0.02);
      bx(t, 0, 0.19, 0, 0.4, 0.07, 0.26, 0.03);
    });
    m.part('cheese', (t) => bx(t, 0, 0.14, 0, 0.42, 0.05, 0.28, 0.005));
    m.part('lettuce', (t) => bx(t, 0.01, 0.1, 0, 0.44, 0.04, 0.29, 0.015));
  } else if (d === 3) {
    for (const [c, y0, y1] of [
      ['tomato', 0.02, 0.18],
      ['snow', 0.18, 0.26],
      ['tomato', 0.26, 0.34],
      ['snow', 0.34, 0.42],
    ] as const)
      m.part(c, (t) => pipe(t, [v(0, y0, 0), v(0, y1, 0)], 0.075, 9), matt);
    m.part('snow', (t) => egg(t, 0, 0.06, -0.09, 0.075, 0.07, 0.13, 9, 5), matt);
  } else if (d === 4) {
    m.part(
      'chrome',
      (t) => {
        for (const s of SIDES)
          board(
            t,
            [p(-s * 0.01, 0.16), p(s * 0.03, 0.14), p(s * 0.12, 0.44), p(s * 0.08, 0.42)],
            -0.04 + s * 0.01,
            0.02,
          );
      },
      shiny,
    );
    m.part(
      'tomato',
      (t) => {
        for (const s of SIDES) loop(t, s * 0.08, 0.08, -0.03, 0.06, 0.02, 12, 5);
      },
      satin,
    );
  } else if (d === 5) {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        m.part(
          CLOTHS[(i * 3 + j) % 10]!,
          (t) => bx(t, -0.17 + i * 0.112, 0.03 + j * 0.11, -0.02, 0.105, 0.105, 0.05, 0.015),
          matt,
        );
  } else if (d === 6) {
    m.part('peach', (t) => ball(t, 0, 0.18, 0, 0.15, 1.05, 12, 7));
    m.part('mist', (t) => {
      ball(t, 0, 0.3, 0.03, 0.14, 0.7, 10, 6);
      ball(t, 0, 0.41, 0.03, 0.07, 1, 8, 5);
    });
    eyes(m, 0, 0.2, -0.13, 0.055, 0.03);
    m.part('ink', (t) => {
      for (const s of SIDES) loop(t, s * 0.057, 0.2, -0.165, 0.05, 0.008, 12, 4);
    });
  } else if (d === 7) {
    m.part('tomato', (t) => {
      drum(t, 0, 0, 0.05, 0.3, 0.1, 12, 0.02);
      pipe(t, bend([0.1, 0.2, -0.02], [0.3, 0.1, -0.2], [0.12, -0.6, -0.15], 6), 0.012, 4);
    });
    m.part('larch', (t) => {
      for (const y of [0.0, 0.3]) drum(t, 0, 0, y, y + 0.06, 0.14, 12, 0.01);
    });
  } else {
    for (const x of [-0.12, 0.05, 0.16])
      m.part('biscuit', (t) => {
        egg(t, x, 0.12 + Math.abs(x), 0, 0.025, 0.06, 0.025, 6, 4);
        for (const s of SIDES) egg(t, x + s * 0.06, 0.15 + Math.abs(x), 0.01, 0.055, 0.045, 0.01, 7, 3);
      });
  }
}

/** Somebody's uncle. He sat down for five minutes. */
export const uncle = piece({
  id: 'in_i013_3_uncle',
  name: 'Somebody’s uncle',
  shelf: 'seats',
  zero: 'middle',
  params: {},
  build(_o, m) {
    const by = new Map<string, Tris>();
    const put = (c: string, make: (t: Tris) => void) => {
      let t = by.get(c);
      if (!t) by.set(c, (t = []));
      make(t);
    };
    // The chair and he are one quilt by now: patches, stuck all over the shape of them.
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++)
        put(cloth(i, j, 5)[0], (t) => bx(t, (i - 2) * 0.3, 0.1 + j * 0.32, 0.45, 0.29, 0.31, 0.3, 0.04));
    for (const s of SIDES)
      for (let k = 0; k < 3; k++)
        for (let j = 0; j < 2; j++)
          put(cloth(k + 9, j, s + 4)[0], (t) =>
            bx(t, s * 0.7, 0.06 + j * 0.31, -0.3 + k * 0.27, 0.26, 0.3, 0.26, 0.04),
          );
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 3; k++)
        put(cloth(i, k, 8)[0], (t) => {
          const [x, z] = [(i - 1.5) * 0.28, -0.4 + k * 0.28];
          bx(t, x, 0.36 + (k === 2 ? 0.3 : 0) - x * x * 0.4, z, 0.27, 0.34 + (k === 2 ? 0.1 : 0), 0.27, 0.06);
        });
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++)
        put(cloth(i, j, 9)[0], (t) =>
          bx(t, (i - 1.5) * 0.28, 0.03 + j * 0.24, -0.6, 0.27, 0.235, 0.14, 0.03),
        );
    for (const [c, t] of by) m.part(c, (q) => q.push(...t), matt);
    m.toy(
      {
        name: 'uncle',
        kind: 'once',
        secs: 3,
        sound: 'creak',
        says: [
          'Zzz… five more minutes… zzz.',
          'He sat down in March.',
          'He’s lovely and warm. We think he’s Brian’s.',
          '“Is it teatime?” It was.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 1.6 }, () => {
          m.at({ at: [0.03, 1.3, 0.05], tip: 9, scale: 1.45 }, () => {
            m.part('peach', (t) => {
              ball(t, 0, 0, 0, 0.24, 1, 14, 8);
              ball(t, 0, -0.02, -0.24, 0.05, 1, 7, 4);
              for (const s of SIDES) ball(t, s * 0.235, 0, 0, 0.055, 1, 7, 4);
            });
            m.part(
              'snow',
              (t) => {
                for (const s of SIDES) {
                  ball(t, s * 0.21, 0.08, 0.05, 0.08, 1, 8, 5);
                  pipe(
                    t,
                    bend([0, -0.075, -0.24], [s * 0.1, -0.04, -0.26], [s * 0.18, -0.14, -0.2], 4),
                    [0.035, 0.042, 0.03, 0.01],
                    6,
                  );
                }
              },
              matt,
            );
            asleep(m, 0.045, -0.225, 0.085, 0.042);
          });
          // (A paper, over his front. A patch has got to it.)
          appears(m, [0.35, 1.6, 0], () => {
            for (let i = 0; i < 3; i++)
              m.move({ k: 'ride', way: [0.25, 0.6, 0], every: 1.8, phase: i / 3 }, () =>
                m.part('snow', (t) => {
                  const [x, y, k] = [0.32, 1.55, 0.09];
                  rod(t, v(x - k, y + k, 0), v(x + k, y + k, 0), 0.016, 4);
                  rod(t, v(x + k, y + k, 0), v(x - k, y - k, 0), 0.016, 4);
                  rod(t, v(x - k, y - k, 0), v(x + k, y - k, 0), 0.016, 4);
                }),
              );
          });
        });
      },
    );
    m.part(
      'tomato',
      (t) => {
        for (const s of SIDES) egg(t, s * 0.2, 0.08, -0.68, 0.11, 0.09, 0.17, 10, 5);
      },
      matt,
    );
  },
});

/** The sheep at the machine, sewing with her own. */
export const sheep = piece({
  id: 'in_i013_3_sheep',
  name: 'Sheep at the machine',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    // The table, under the quilt like everything else.
    for (let i = 0; i < 7; i++) {
      m.part(cloth(i, 2, 6)[0], (t) => bx(t, (i - 3) * 0.27, 0.72, -0.3, 0.265, 0.09, 0.86, 0.02), matt);
      for (let j = 0; j < 2; j++)
        m.part(
          cloth(i, j + 4, 6)[0],
          (t) => bx(t, (i - 3) * 0.27, 0.24 + j * 0.25, -0.72, 0.26, 0.245, 0.05, 0.015),
          matt,
        );
    }
    m.part(
      'walnut',
      (t) => {
        for (const s of SIDES) for (const z of [-0.6, 0.02]) bx(t, s * 0.84, 0, z, 0.1, 0.73, 0.1, 0.02);
        drum(t, -0.05, 0.62, 0, 0.42, 0.26, 12, 0.03);
      },
      satin,
    );
    m.toy(
      {
        name: 'sheep',
        kind: 'once',
        secs: 3,
        sound: 'type',
        says: [
          '“Baa.” She’s nearly out.',
          'She started as a big one.',
          'Takka takka takka takka takka. Baa.',
          'It’s her own pattern. It’s her own everything.',
        ],
      },
      () => {
        // The machine.
        m.part(
          'plum',
          (t) => {
            bx(t, 0.25, 0.81, -0.4, 0.85, 0.1, 0.36, 0.04);
            bx(t, 0.55, 0.88, -0.4, 0.2, 0.5, 0.2, 0.05);
            bx(t, 0.22, 1.22, -0.4, 0.82, 0.2, 0.2, 0.06);
            bx(t, -0.08, 1.02, -0.4, 0.13, 0.26, 0.14, 0.03);
          },
          shiny,
        );
        m.move({ k: 'spin', axis: [1, 0, 0], at: [0.68, 1.3, -0.4], rate: 1.4 }, () =>
          m.part(
            'gold',
            (t) => {
              pipe(t, [v(0.66, 1.3, -0.4), v(0.73, 1.3, -0.4)], 0.16, 14);
              ball(t, 0.76, 1.4, -0.4, 0.035, 1, 6, 4);
            },
            shiny,
          ),
        );
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.12 }, () =>
          m.part('chrome', (t) => rod(t, v(-0.08, 1.05, -0.4), v(-0.08, 0.89, -0.4), 0.015, 4), shiny),
        );
        m.part(
          'gold',
          (t) => {
            board(t, heart(0.13, 0.2, 1.3), -0.515, 0.02);
            drum(t, 0.1, -0.4, 1.41, 1.45, 0.05, 9, 0.01);
          },
          shiny,
        );
        m.part('snow', (t) => drum(t, 0.1, -0.4, 1.44, 1.6, 0.055, 10, 0.02), matt);
        // She: her top half as she was, the bottom half already in the quilt.
        m.at({ at: [-0.05, 0.4, 0.55], deg: 10 }, () => {
          m.part('icing', (t) => egg(t, 0, 0.24, 0, 0.25, 0.27, 0.22, 12, 7));
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 22; i++) {
                const a = i * 2.4;
                const y = 0.42 + (i / 22) * 0.32;
                ball(t, cos(a) * 0.23, y, sin(a) * 0.2, 0.12, 1, 7, 4);
              }
              for (let i = 0; i < 6; i++)
                ball(t, cos(i * 1.05) * 0.1, 1.14, 0.02 + sin(i * 1.05) * 0.1, 0.085, 1, 7, 4);
            },
            matt,
          );
          m.part(
            'ink',
            (t) => {
              egg(t, 0, 0.95, -0.1, 0.155, 0.19, 0.15, 12, 7);
              for (const s of SIDES) {
                egg(t, s * 0.21, 1.02, -0.03, 0.1, 0.045, 0.06, 8, 4);
                pipe(t, [v(s * 0.2, 0.62, -0.1), v(s * 0.26, 0.48, -0.3), v(s * 0.14, 0.46, -0.5)], 0.045, 6);
              }
            },
            { gloss: 0.3 },
          );
          eyes(m, 0, 1.0, -0.22, 0.07, 0.04);
          m.part(
            'gold',
            (t) => {
              for (const s of SIDES) loop(t, s * 0.07, 0.95, -0.285, 0.055, 0.009, 12, 4);
            },
            shiny,
          );
          // Her wool, going from her to the bobbin.
          m.part(
            'snow',
            (t) => pipe(t, bend([0.2, 0.6, 0.1], [0.7, 1.1, 0.1], [0.16, 1.12, -0.93], 8), 0.016, 4),
            matt,
          );
        });
      },
    );
    m.solid(-0.95, 0.95, -0.75, 0.13, 0.85);
    m.solidRound(-0.05, 0.62, 0.3, 1.3);
    m.place([0.35, 0, -1.15], 'watch', 'stand', 180);
  },
});

/** Scissors to scare a tailor, and pins to match. */
export const pins = piece({
  id: 'in_i013_3_pins',
  name: 'Pincushion pouffe',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'tomato',
      (t) => around(8, (c, s) => egg(t, c * 0.24, 0.24, s * 0.24, 0.27, 0.25, 0.27, 10, 6)),
      matt,
    );
    m.part(
      'leaf',
      (t) => around(8, (c, s) => egg(t, c * 0.15, 0.49, s * 0.15, 0.14, 0.03, 0.08, 7, 3)),
      matt,
    );
    m.toy(
      {
        name: 'pincushion',
        kind: 'once',
        secs: 1.6,
        sound: 'boing',
        says: ['Don’t sit there! …Told you.', 'It’s for pins. It’s only ever for pins.'],
      },
      () => {
        const cs = ['pool', 'sunflower', 'plum', 'snow', 'leaf', 'flamingo'];
        for (let i = 0; i < 6; i++) {
          const [c, s] = [cos(i * 1.05 + 0.3), sin(i * 1.05 + 0.3)];
          m.move({ k: 'bob', way: [c * 0.03, 0.16, s * 0.03], every: 0.4, phase: i / 6 }, () => {
            m.part(
              'chrome',
              (t) => rod(t, v(c * 0.28, 0.42, s * 0.28), v(c * 0.42, 0.85, s * 0.42), 0.012, 4),
              shiny,
            );
            m.part(cs[i]!, (t) => ball(t, c * 0.43, 0.88, s * 0.43, 0.065, 1, 8, 5), shiny);
          });
        }
      },
    );
  },
});

/** Reels as tall as a child, and a mouse who lives in the thread. */
export const reels = piece({
  id: 'in_i013_3_reels',
  name: 'Reels to sit on',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    const one = (x: number, z: number, h: number, c: string): void => {
      m.part(
        'larch',
        (t) => {
          drum(t, x, z, 0, 0.09, 0.32, 16, 0.02);
          drum(t, x, z, h - 0.09, h, 0.32, 16, 0.02);
        },
        satin,
      );
      m.part(
        c,
        (t) =>
          lathe(
            t,
            Array.from({ length: 9 }, (_, i) => p(0.25 + (i % 2) * 0.03, 0.09 + (i * (h - 0.18)) / 8)),
            16,
            x,
            z,
          ),
        matt,
      );
      m.solidRound(x, z, 0.32, h);
      m.place([x, h, z], 'rest', 'sit', 0);
    };
    one(-0.4, 0, 0.5, 'lagoon');
    one(0.4, -0.25, 0.46, 'rose');
    m.toy(
      {
        name: 'spare reel',
        kind: 'once',
        secs: 2.4,
        sound: 'whirr',
        says: ['She’s after the red.', 'It’s a mouse with a hobby.'],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0.1, 0, 0.55], rate: 0.8 }, () => {
          m.part(
            'larch',
            (t) => {
              drum(t, 0.1, 0.55, 0, 0.08, 0.27, 14, 0.02);
              drum(t, 0.1, 0.55, 0.62, 0.7, 0.27, 14, 0.02);
            },
            satin,
          );
          m.part('tomato', (t) => drum(t, 0.1, 0.55, 0.08, 0.62, 0.22, 14, 0.02), matt);
          m.at({ at: [0.1, 0.7, 0.55], scale: 1.1 }, () => mouse(m, 'mist', 1.1));
        });
      },
    );
  },
});

/** Balls of wool, and the kitten nobody ordered. */
export const basket = piece({
  id: 'in_i013_3_basket',
  name: 'Wool basket',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'crust',
      (t) => {
        lathe(t, [p(0, 0), p(0.48, 0), p(0.6, 0.42), p(0.55, 0.42), p(0.45, 0.08), p(0, 0.08)], 18);
        lathe(t, [p(0.58, 0.38), p(0.66, 0.42), p(0.6, 0.48), p(0.54, 0.43)], 18);
      },
      matt,
    );
    const cs = ['rose', 'lagoon', 'sunflower', 'plum', 'cream', 'periwinkle'];
    for (const [i, c] of cs.entries())
      m.part(
        c,
        (t) => ball(t, cos(i * 1.05) * 0.32, 0.42 + (i % 2) * 0.08, sin(i * 1.05) * 0.32, 0.2, 1, 11, 7),
        matt,
      );
    m.toy(
      {
        name: 'kitten',
        kind: 'once',
        secs: 2,
        sound: 'meow',
        says: ['She’s helping.', 'That’s not wool. Well, it’s mostly wool.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.2, 0], every: 0.6 }, () =>
          m.at({ at: [0, 0.42, -0.02], scale: 1.1 }, () => {
            m.part('ginger', (t) => {
              ball(t, 0, 0.24, 0, 0.17, 0.92, 12, 7);
              for (const s of SIDES) {
                lathe(t, [p(0, 0.5), p(0.065, 0.35), p(0, 0.33)], 5, s * 0.1, 0.01);
                egg(t, s * 0.13, 0.12, -0.16, 0.05, 0.05, 0.07, 7, 4);
              }
            });
            eyes(m, 0, 0.27, -0.14, 0.065, 0.042);
            m.part(
              'tomato',
              (t) => pipe(t, bend([-0.17, 0.32, -0.02], [0, 0.55, -0.06], [0.17, 0.26, -0.04], 6), 0.018, 4),
              matt,
            );
          }),
        ),
    );
    m.part(
      'rose',
      (t) => pipe(t, bend([-0.4, 0.4, -0.35], [-0.6, 0, -0.7], [0.3, 0.02, -0.85], 7), 0.016, 4),
      matt,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I013-3',
  name: 'Quilt maker',
  w: 9.6,
  d: 6.4,
  h: 3.5,
  floor: 'carpet',
  paper: 'plain',
  dim: 0.12,
  paint: {
    floor: 'cream',
    floor2: 'lagoon',
    wall: 'cream',
    wall2: 'lagoon',
    trim: 'plum',
    wood: 'walnut',
    one: 'plum',
    two: 'lagoon',
    three: 'sunflower',
  },
  says: [
    'It was only meant to be a cushion.',
    'Keep moving. If you stop she sews you in.',
    'Has anyone seen the table? Found it.',
    'Try the patch with the star. Or don’t.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.5, h: 2.5, c: 'plum' },
    { kind: 'window', wall: 'front', along: 2.8, w: 1.5, h: 1.3, up: 1.1 },
    { kind: 'window', wall: 'front', along: -2.8, w: 1.5, h: 1.3, up: 1.1 },
    { kind: 'window', wall: 'left', along: -1.0, w: 1.6, h: 1.6, up: 1.2 },
    { kind: 'window', wall: 'right', along: 0.8, w: 1.5, h: 1.4, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i013_3_carpet', at: [0, 0, 0], o: { n: 7, m: 5, s: 1.27, seed: 1 } },
    { p: 'in_i013_3_wall', wall: ['back', 0, 0.2], o: { n: 10, m: 4, s: 0.8, seed: 3, drawers: 9 } },
    { p: 'in_i013_3_uncle', at: [2.75, 0, 0.95], deg: 28 },
    { p: 'in_i013_3_sheep', at: [-1.25, 0, 0.55], deg: -10 },
    { p: 'in_i013_3_pins', at: [0.75, 0, -1.05] },
    { p: 'in_i013_3_basket', at: [-3.6, 0, 1.55], deg: -20 },
    { p: 'in_floor_lamp', at: [1.25, 0, 1.55], o: { skin: 'plum', shade: 'butter' } },
    { p: 'in_floor_lamp', at: [-4.2, 0, 0.35], o: { skin: 'plum', shade: 'butter' } },
    { p: 'in_i013_3_reels', at: [-3.4, 0, -1.5], deg: -24 },
    { p: 'in_pendant', at: [0.4, 0, -1.4], o: { skin: 'butter', drop: 0.8, kind: 'paper' } },
  ],
};
export default room;
