import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  box,
  cos,
  dome,
  facing,
  p,
  pipe,
  sin,
  soft,
  v,
  type P2,
  type Tris,
} from '../../../../inside/shapes';
import { cup, steam } from '../../../kit/shelves/insideHome';
import { cog } from '../../../kit/shelves/insideWork';
import { beltOf, flat, folk, patch, blot, shiny, someone } from './_works-one';

/** The old brickworks: bricks go by, warm; every tenth is a loaf. And a tower has gone up round its builder. */

/** Bricks on a wall that faces −z: every so many stand out in another shade. */
function bond(
  t: Tris,
  w: number,
  y0: number,
  y1: number,
  z: number,
  odd: number,
  skip?: (x: number, y: number) => boolean,
): void {
  const [bw, bh] = [0.42, 0.17];
  for (let r = 0; y0 + (r + 1) * bh <= y1 + 0.01; r++)
    for (let i = -1; i * bw < w; i++) {
      if ((i * 3 + r * 5 + ((r * r) % 7)) % 4 !== odd) continue;
      const a = Math.max(-w / 2, -w / 2 + (i + (r % 2) * 0.5) * bw + 0.012);
      const b = Math.min(w / 2, a + bw - 0.024);
      const y = y0 + r * bh + 0.012;
      if (b - a < 0.05 || skip?.((a + b) / 2, y + bh / 2)) continue;
      facing(t, [v(a, y, z), v(b, y, z), v(b, y + bh - 0.024, z), v(a, y + bh - 0.024, z)], [0, 0, -1]);
    }
}
const arch = (w: number, up: number, x = 0, y = 0, n = 9): P2[] => [
  p(x - w / 2, y),
  ...Array.from({ length: n }, (_, i) =>
    p(x - cos((i / (n - 1)) * Math.PI) * (w / 2), y + up + sin((i / (n - 1)) * Math.PI) * (w / 2)),
  ),
  p(x + w / 2, y),
];

/** The tower he built round himself: a window at the top, no door, and tea by bucket. */
export const tower = piece({
  id: 'in_i101_2_tower',
  name: 'Tower with its builder in it',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Width', 1.9, 1.2, 2.6, 0.1),
    h: size('Height', 3.7, 2, 4.6, 0.1),
    skin: skin('brickred'),
  },
  build(o, m) {
    const { w, h } = o;
    const a = w / 2;
    const [wy, ww] = [h - 1.8, 1.2];
    const hole = arch(ww, 0.72, 0, wy);
    // Four walls round a hollow, the front one with a window in it.
    m.part(
      o.skin,
      (t) => {
        const strip = (q: P2[]) =>
          facing(
            t,
            q.map(([x, y]) => v(x, y, -a)),
            [0, 0, -1],
          );
        strip([p(-a, 0), p(a, 0), p(a, wy), p(-a, wy)]);
        strip([p(-a, wy), p(-ww / 2, wy), p(-ww / 2, h), p(-a, h)]);
        strip([p(ww / 2, wy), p(a, wy), p(a, h), p(ww / 2, h)]);
        for (let i = 1; i + 1 < hole.length - 1; i++)
          strip([hole[i]!, hole[i + 1]!, p(hole[i + 1]![0], h), p(hole[i]![0], h)]);
        for (let i = 0; i + 1 < hole.length; i++) {
          const [q, r] = [hole[i]!, hole[i + 1]!];
          facing(
            t,
            [v(q[0], q[1], -a), v(r[0], r[1], -a), v(r[0], r[1], -a + 0.26), v(q[0], q[1], -a + 0.26)],
            [-(q[0] + r[0]), wy + 0.5 - (q[1] + r[1]) / 2, 0],
          );
        }
        for (const s of [-1, 1])
          facing(t, [v(s * a, 0, -a), v(s * a, 0, a), v(s * a, h, a), v(s * a, h, -a)], [s, 0, 0]);
        facing(t, [v(-a, 0, a), v(a, 0, a), v(a, h, a), v(-a, h, a)], [0, 0, 1]);
        // Where he had got to: its top is all steps.
        for (let i = 0; i < 12; i++) {
          const k = i % 4;
          const side = Math.floor(i / 4) * 90 + 90;
          const [c, s] = [cos((side * Math.PI) / 180), sin((side * Math.PI) / 180)];
          const u = -a + 0.24 + k * ((w - 0.48) / 3);
          const [x, z] = [c * (a - 0.14) - s * u, s * (a - 0.14) + c * u];
          const up = h + 0.17 * ((i * 5) % 3);
          if (up > h)
            box(
              t,
              x - 0.17 - Math.abs(s) * 0.05,
              x + 0.17 + Math.abs(s) * 0.05,
              h,
              up,
              z - 0.17 - Math.abs(c) * 0.05,
              z + 0.17 + Math.abs(c) * 0.05,
            );
        }
      },
      { gloss: 0.08, crease: 0 },
    );
    for (const odd of [0, 1])
      m.part(
        odd ? `${o.skin}-` : `${o.skin}+`,
        (t) => {
          const skip = (x: number, y: number) => Math.abs(x) < ww / 2 + 0.24 && y > wy - 0.1;
          bond(t, w, 0, h, -a - 0.006, odd, skip);
        },
        flat,
      );
    for (const s of [-1, 1])
      m.at({ deg: s * 90 }, () => m.part(`${o.skin}-`, (t) => bond(t, w, 0, h, -a - 0.006, 1), flat));
    m.part(
      'soot',
      (t) => {
        box(t, -a + 0.1, a - 0.1, wy - 0.02, wy, -a + 0.26, a - 0.1);
        facing(
          t,
          [
            v(-a + 0.1, wy, a - 0.2),
            v(a - 0.1, wy, a - 0.2),
            v(a - 0.1, h, a - 0.2),
            v(-a + 0.1, h, a - 0.2),
          ],
          [0, 0, -1],
        );
      },
      flat,
    );
    m.part(
      'snow',
      (t) => {
        pipe(
          t,
          hole.map(([x, y]) => v(x, y, -a - 0.02)),
          0.055,
          6,
        );
        soft(t, -ww / 2 - 0.16, ww / 2 + 0.16, wy - 0.1, wy + 0.01, -a - 0.2, -a + 0.1, 0.03);
      },
      { gloss: 0.5 },
    );
    // Him, a trowel in his hand, wondering.
    m.at({ at: [0.02, wy - 0.56, -a + 0.3] }, () =>
      someone(m, folk(0, 'overalls'), { armL: [-70, 0], head: [6, 5], armR: [-140, -14] }, ['legL', 'legR']),
    );
    m.at({ at: [-0.34, wy + 0.72, -a - 0.12], tip: 12 }, () => {
      m.part('steel', (t) => board(t, [p(-0.1, 0.08), p(0.1, 0.08), p(0, 0.36)], -0.01, 0.02), shiny);
      m.part('sunflower', (t) => pipe(t, [v(0, -0.12, 0), v(0, 0.08, 0)], 0.032, 6), shiny);
    });
    m.lamp([0, wy + 0.8, -a - 0.5], 'bulb', 1.3, 2.4);
    // His tea.
    m.toy(
      {
        name: 'bucket',
        kind: 'once',
        secs: 7,
        sound: 'creak',
        says: [
          '“Two sugars! And a door!”',
          'It’s a lovely tower. He says so himself. He would.',
          '“I’ll do the way out on Monday.”',
        ],
      },
      () => {
        const x = a - 0.24;
        m.move({ k: 'bob', way: [0, wy - 0.42, 0], every: 7 }, () => {
          m.part(
            'pool',
            (t) => {
              for (const z of [0]) {
                const q = [
                  [0.13, 0.12],
                  [0.19, 0.42],
                ] as const;
                for (let i = 0; i < 12; i++) {
                  const at = (k: number, j: number) =>
                    v(
                      x + cos((k / 12) * 6.283) * q[j]![0],
                      q[j]![1],
                      -a - 0.34 + z + sin((k / 12) * 6.283) * q[j]![0],
                    );
                  facing(
                    t,
                    [at(i, 0), at(i + 1, 0), at(i + 1, 1), at(i, 1)],
                    [cos(((i + 0.5) / 12) * 6.283), 0, sin(((i + 0.5) / 12) * 6.283)],
                  );
                }
              }
            },
            shiny,
          );
          m.at({ at: [x, 0.34, -a - 0.34], scale: 1.7 }, () => cup(m, 0, 0, 0, 'tomato'));
          m.part('iron', (t) =>
            pipe(
              t,
              [
                v(x - 0.18, 0.42, -a - 0.34),
                v(x - 0.1, 0.66, -a - 0.34),
                v(x + 0.1, 0.66, -a - 0.34),
                v(x + 0.18, 0.42, -a - 0.34),
              ],
              0.012,
              4,
            ),
          );
        });
        m.part('birch', (t) => pipe(t, [v(x, 0.6, -a - 0.34), v(x, h - 0.12, -a - 0.34)], 0.014, 4), {
          casts: false,
        });
      },
    );
    m.part('wood', (t) => {
      soft(t, a - 0.32, a - 0.16, h - 0.14, h, -a - 0.5, -a + 0.4, 0.02);
    });
    m.part('iron', (t) => ball(t, a - 0.24, h - 0.16, -a - 0.34, 0.08, 1, 9, 5), shiny);
    m.solid(-a, a, -a, a, h);
    m.place([0.2, 0, -a - 0.9], 'watch', 'stand', 180);
  },
});

/** The long oven they come out of, and the belt they come out on. */
export const line = piece({
  id: 'in_i101_2_line',
  name: 'Brick oven and belt',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Belt', 5.6, 2, 8, 0.1), skin: skin('redbrick') },
  build(o, m) {
    const { w } = o;
    m.at({ at: [-w / 2 - 0.55, 0, 0] }, () => {
      // It lies along the belt, its mouth to the left: a long arch of bricks.
      const L = 1.5;
      const rows = Array.from({ length: 11 }, (_, i) =>
        p(cos((i / 10) * Math.PI) * 0.85, 0.95 + sin((i / 10) * Math.PI) * 0.85),
      );
      const ring = [p(0.85, 0), ...rows, p(-0.85, 0)];
      m.part(
        o.skin,
        (t) => {
          for (let i = 0; i + 1 < ring.length; i++) {
            const [a, b] = [ring[i]!, ring[i + 1]!];
            facing(
              t,
              [v(-L / 2, a[1], a[0]), v(L / 2, a[1], a[0]), v(L / 2, b[1], b[0]), v(-L / 2, b[1], b[0])],
              [0, (a[1] + b[1]) / 2 - 0.9, a[0] + b[0]],
            );
          }
          for (const s of [-1, 1])
            facing(
              t,
              ring.map(([z, y]) => v((s * L) / 2, y, z)),
              [s, 0, 0],
            );
        },
        { gloss: 0.1 },
      );
      m.part(
        'oat',
        (t) => {
          pipe(
            t,
            ring.map(([z, y]) => v(L / 2, y, z)),
            0.09,
            6,
          );
        },
        { gloss: 0.2 },
      );
      m.part(
        `${o.skin}-`,
        (t) => {
          for (let i = 0; i < 8; i++) {
            const [y, x] = [0.14 + ((i * 3) % 5) * 0.17, -0.62 + ((i * 7) % 8) * 0.155];
            facing(
              t,
              [
                v(x - 0.16, y, -0.856),
                v(x + 0.16, y, -0.856),
                v(x + 0.16, y + 0.13, -0.856),
                v(x - 0.16, y + 0.13, -0.856),
              ],
              [0, 0, -1],
            );
          }
        },
        flat,
      );
      const mouth = arch(1.0, 0.42, 0, 0.66);
      m.part(
        'tangerine',
        (t) =>
          facing(
            t,
            mouth.map(([z, y]) => v(L / 2 + 0.006, y, z)),
            [1, 0, 0],
          ),
        { ...flat, glow: 0.8 },
      );
      m.part(
        'flame',
        (t) =>
          facing(
            t,
            arch(0.6, 0.36, 0, 0.66).map(([z, y]) => v(L / 2 + 0.012, y, z)),
            [1, 0, 0],
          ),
        { ...flat, glow: 1 },
      );
      m.lamp([L / 2 + 0.8, 1.1, -0.5], 'flame', 1.6, 5);
      m.part(
        'iron',
        (t) => {
          pipe(t, [v(-0.2, 1.7, 0), v(-0.2, 3.1, 0)], 0.17, 12);
          pipe(t, [v(-0.2, 3.06, 0), v(-0.2, 3.18, 0)], 0.22, 12);
        },
        { gloss: 0.5 },
      );
      steam(m, -0.2, 3.2, 0, 3, 'snow', 2.4);
      m.solid(-L / 2, L / 2, -0.85, 0.85, 1.8);
    });
    beltOf(
      m,
      {
        w,
        n: 10,
        slow: 24,
        h: 0.62,
        d: 0.74,
        skin: 'two',
        says: [
          'Brick. Brick. Brick. Loaf.',
          'Every tenth one. Nobody knows who started it.',
          'You can tell which is which. Usually by the second bite.',
        ],
      },
      (i) => {
        if (i === 4) {
          m.part('crust', (t) => soft(t, -0.25, 0.25, 0, 0.27, -0.15, 0.15, 0.1), { gloss: 0.4 });
          m.part(
            'bread',
            (t) => {
              for (const x of [-0.13, 0, 0.13])
                pipe(t, [v(x - 0.03, 0.262, -0.08), v(x + 0.03, 0.262, 0.08)], 0.022, 5);
            },
            flat,
          );
          steam(m, 0, 0.3, 0, 2, 'snow', 1.6);
        } else {
          m.part(i % 3 ? 'redbrick' : 'clay', (t) => soft(t, -0.23, 0.23, 0, 0.18, -0.13, 0.13, 0.018), {
            gloss: 0.15,
          });
          m.part(
            'tangerine',
            (t) => {
              for (const x of [-0.11, 0, 0.11]) patch(t, blot(0.036, x, 0, 0, 8), 0.182);
            },
            { ...flat, glow: 0.7 },
          );
        }
      },
    );
    m.place([w * 0.02, 0, -0.95], 'work', 'work', 180);
    m.place([w * 0.34, 0, 0.9], 'work', 'work', 0);
  },
});

/** A sofa for a brickworks. One cushion, which is loyal. */
export const sofa = piece({
  id: 'in_i101_2_sofa',
  name: 'Brick sofa',
  shelf: 'seats',
  zero: 'middle',
  params: { w: size('Width', 2.1, 1.4, 3, 0.1), skin: skin('terracotta'), pillow: skin('pool', 'Cushion') },
  build(o, m) {
    const a = o.w / 2;
    const blocks: [number, number, number, number, number, number][] = [
      [-a, a, 0, 0.42, -0.4, 0.4],
      [-a, a, 0.42, 0.95, 0.2, 0.44],
      [-a, -a + 0.26, 0.42, 0.68, -0.4, 0.3],
      [a - 0.26, a, 0.42, 0.68, -0.4, 0.3],
    ];
    m.part(
      o.skin,
      (t) => {
        for (const [x0, x1, y0, y1, z0, z1] of blocks) soft(t, x0, x1, y0, y1, z0, z1, 0.02);
      },
      { gloss: 0.1 },
    );
    for (const odd of [0, 1])
      m.part(
        odd ? `${o.skin}-` : `${o.skin}+`,
        (t) => {
          bond(t, o.w, 0.02, 0.4, -0.405, odd);
          bond(t, o.w - 0.56, 0.44, 0.94, 0.194, odd);
        },
        flat,
      );
    m.toy(
      {
        name: 'brick sofa',
        kind: 'once',
        secs: 1.6,
        sound: 'thump',
        says: [
          'It’s firm.',
          'Good for the back. It’s made of backs. No: bricks.',
          'It gets softer. That’s a lie, it doesn’t.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.18, 0], every: 0.8 }, () =>
          m.at({ at: [a - 0.6, 0.44, 0.02], lean: 20, deg: -12 }, () => {
            m.part(o.pillow, (t) => soft(t, -0.24, 0.24, 0, 0.46, -0.09, 0.09, 0.08));
            m.part('sunflower', (t) => ball(t, 0, 0.23, -0.09, 0.04, 1, 7, 4), shiny);
          }),
        ),
    );
    m.place([-0.35, 0.43, -0.08], 'rest', 'sit', 0);
  },
});

/** Bricks on end, in a row that has been waiting all day for somebody to walk past. */
export const dominoes = piece({
  id: 'in_i101_2_dominoes',
  name: 'A row of bricks on end',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { n: count('How many', 9, 3, 14), skin: skin('redbrick') },
  build(o, m) {
    m.toy(
      {
        name: 'bricks on end',
        kind: 'once',
        secs: 3,
        sound: 'thump',
        tread: true,
        says: ['There they go.', 'Six hours, that took.', 'Again! Again!'],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const k = i - (o.n - 1) / 2;
          const [x, z, deg] = [k * 0.3, sin(k * 0.55) * 0.3, -cos(k * 0.55) * 30];
          m.at({ at: [x, 0, z], deg }, () =>
            m.move({ k: 'open', axis: [0, 0, 1], at: [0.05, 0, 0], by: i === o.n - 1 ? -1.5 : -0.96 }, () => {
              m.part(
                i === 3 ? 'crust' : i % 2 ? o.skin : 'clay',
                (t) => soft(t, -0.06, 0.06, 0, 0.44, -0.12, 0.12, i === 3 ? 0.05 : 0.015),
                { gloss: 0.2 },
              );
            }),
          );
        }
      },
    );
  },
});

/** Lunch: a brick, buttered, with a bite gone. */
export const buttered = piece({
  id: 'in_i101_2_lunch',
  name: 'Buttered brick',
  shelf: 'work',
  zero: 'middle',
  params: { skin: skin('snow', 'Plate') },
  build(o, m) {
    m.part('oak', (t) => {
      for (let i = 0; i < 2; i++) soft(t, -0.62, 0.62, 0.02 + i * 0.24, 0.24 + i * 0.24, -0.4, 0.4, 0.02);
    });
    m.part(
      'oak-',
      (t) => {
        for (let i = 0; i < 2; i++)
          for (const x of [-0.3, 0, 0.3])
            box(t, x - 0.01, x + 0.01, 0.04 + i * 0.24, 0.22 + i * 0.24, -0.405, -0.4);
      },
      flat,
    );
    m.toy(
      {
        name: 'buttered brick',
        kind: 'once',
        secs: 1.5,
        sound: 'thump',
        says: [
          'Crunchy.',
          'He asked for the crust. He got the lot.',
          'Whoever took that bite hasn’t said a word since. His mouth’s full.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            pipe(t, [v(0.02, 0.5, -0.02), v(0.02, 0.53, -0.02)], 0.36, 20);
          },
          shiny,
        );
        const q: P2[] = [
          p(-0.3, 0),
          p(0.18, 0),
          p(0.17, 0.05),
          p(0.2, 0.08),
          p(0.13, 0.12),
          p(0.15, 0.17),
          p(0.08, 0.2),
          p(-0.3, 0.2),
        ];
        m.at({ at: [0, 0.54, 0] }, () => {
          m.part('redbrick', (t) => board(t, q, -0.17, 0.32, 0.015), { gloss: 0.15 });
          m.part(
            'butter',
            (t) => {
              soft(t, -0.31, 0.1, 0.19, 0.25, -0.18, 0.16, 0.03);
              soft(t, -0.24, -0.14, 0.1, 0.22, -0.2, -0.15, 0.02);
            },
            { gloss: 0.7 },
          );
          m.part('jam', (t) => dome(t, -0.08, 0.24, 0, 0.11, 0.06, 10, 3), shiny);
        });
        m.at({ at: [0.42, 0.52, -0.2], deg: 24 }, () => {
          m.part(
            'steel',
            (t) => patch(t, [p(-0.07, 0), p(0.07, 0), p(0.02, 0.3), p(-0.02, 0.3)], 0.02),
            shiny,
          );
          m.part('tomato', (t) => pipe(t, [v(0, 0.02, 0), v(0, 0.02, -0.16)], 0.026, 6), shiny);
        });
      },
    );
  },
});

/** The cog over the gate, from behind: it still goes, nobody has found out why. */
export const gateCog = piece({
  id: 'in_i101_2_cog',
  name: 'The gate’s cog',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('How big', 0.78, 0.3, 1.4, 0.02), skin: skin('sunflower') },
  build(o, m) {
    m.toy(
      { name: 'cog', on: true, sound: 'creak', says: ['It isn’t joined to anything. It just likes it.'] },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: 0.05 }, () =>
          cog(m, o.skin, o.r, 12, 0.14),
        );
        m.move({ k: 'spin', axis: [0, 0, 1], at: [-o.r * 1.48, o.r * 0.42, 0], rate: -0.1 }, () =>
          m.at({ at: [-o.r * 1.48, o.r * 0.42, -0.01], tip: 14 }, () => cog(m, 'teal', o.r * 0.5, 6, 0.12)),
        );
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I101-2',
  name: 'Old brickworks',
  w: 12.6,
  d: 7.4,
  h: 3.8,
  floor: 'concrete',
  paper: 'brick',
  paint: { floor: 'sand', floor2: 'oat' },
  says: [
    'Mind the tower. It wasn’t there this morning.',
    'You can’t hurry a brick.',
    'He said “stand back”. He should have said it to himself.',
    'Is this one warm? It’s warm. It’s a loaf. Sorry.',
    'Built my own house. Took me years. Then I put the door in.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.4, w: 1.9, h: 2.8, c: 'sunflower' },
    { kind: 'window', wall: 'back', along: -0.6, w: 1.6, h: 1.3, up: 2, bars: 'grid' },
    { kind: 'window', wall: 'back', along: 1.4, w: 1.6, h: 1.3, up: 2, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -1.6, w: 1.6, h: 1.4, up: 1.5, bars: 'grid' },
    { kind: 'window', wall: 'front', along: 4, w: 1.7, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: -3.4, w: 1.7, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i101_2_tower', at: [-4.75, 0, 1.85], deg: 4, o: { h: 3.6 } },
    { p: 'in_i101_2_line', at: [1.15, 0, 2.3], flip: true, o: { w: 6 } },
    { p: 'in_i101_2_cog', wall: ['back', -4.2, 2.8], o: { r: 0.6 } },
    { p: 'in_i101_2_sofa', at: [4.35, 0, -0.55], deg: -22 },
    { p: 'in_i101_2_dominoes', at: [-0.6, 0, -1.5], deg: 6 },
    { p: 'in_i101_2_lunch', at: [3.6, 0, -2.5], deg: -14 },
    { p: 'in_pallet', at: [-2.65, 0, 1.3], deg: 12, o: { n: 8, of: 'bricks', skin: 'terracotta' } },
    { p: 'in_w1_ladder', at: [-5.2, 0.06, -2.1], deg: 78, o: { h: 2.6, lean: 88 } },
    { p: 'in_w1_lamp', at: [3.6, 0, -0.9], o: { drop: 0.9, skin: 'three' } },
    { p: 'in_w1_lamp', at: [0.4, 0, 0.5], o: { drop: 0.9, skin: 'three' } },
    { p: 'in_w1_lamp', at: [-3, 0, -0.9], o: { drop: 0.9, skin: 'three' } },
    { p: 'in_doormat', at: [0.4, 0, -3.3], o: { w: 1.5 } },
  ],
};
export default room;
