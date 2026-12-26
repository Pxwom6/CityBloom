import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  cos,
  lathe,
  pipe,
  p,
  round,
  sin,
  soft,
  v,
  prismY,
  prismZ,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { dog, cup } from '../../../kit/shelves/insideHome';
import { shiny, flat, disc, bedding, hat, bird, mouse, flower } from './_small';

/** The stove. The house is what was left over. */
export const stove = piece({
  id: 'in_r013_3_stove',
  name: 'Stove with a bed on top',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { tile: skin('teal', 'Tiles'), quilt: skin('tomato', 'Quilt') },
  build(o, m) {
    const [w, d, h] = [1.35, 1.75, 1.42];
    m.part(
      'snow',
      (t) => {
        soft(t, -w, w, 0, 0.22, -d, 0, 0.03);
        soft(t, -w - 0.04, w + 0.04, h - 0.1, h, -d - 0.05, 0, 0.03);
      },
      { gloss: 0.4 },
    );
    m.part(
      `${o.tile}-`,
      (t) => box(t, -w + 0.03, w - 0.03, 0.2, h - 0.08, -d + 0.03, 0, ['z+', 'y-', 'y+']),
      { gloss: 0.6 },
    );
    // Tiles, each a pillow of glaze, and here and there one with a flower.
    m.part(
      o.tile,
      (t) => {
        const [nx, ny, s] = [7, 3, 0.375];
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < ny; j++) {
            const x = -w + 0.05 + ((i + 0.5) * (w * 2 - 0.1)) / nx;
            const y = 0.25 + (j + 0.5) * s * 0.98;
            if (Math.abs(x) < 0.45 && j < 2) continue;
            soft(t, x - 0.172, x + 0.172, y - 0.165, y + 0.165, -d - 0.005, -d + 0.05, 0.03);
          }
        for (const e of [-1, 1])
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < ny; j++) {
              const z = -d + 0.06 + ((i + 0.5) * (d - 0.1)) / 4;
              const y = 0.25 + (j + 0.5) * s * 0.98;
              soft(t, e * w - 0.03, e * w + 0.03, y - 0.165, y + 0.165, z - 0.18, z + 0.18, 0.025);
            }
      },
      { gloss: 1 },
    );
    m.part(
      'cream2',
      (t) => {
        for (const [i, j] of [
          [0, 2],
          [2, 2],
          [4, 2],
          [6, 2],
          [1, 1],
          [5, 1],
          [0, 0],
          [6, 0],
        ] as const) {
          const x = -w + 0.05 + ((i + 0.5) * (w * 2 - 0.1)) / 7;
          board(t, flower(6, 0.1, x, 0.25 + (j + 0.5) * 0.3675), -d - 0.014, 0.012);
        }
      },
      { ...flat, gloss: 0.8 },
    );
    // Its door, and the fire.
    m.part(
      'ink',
      (t) => {
        const arch = (r: number, g: number): P2[] => [
          p(-r, 0.26),
          p(r, 0.26),
          ...Array.from({ length: 9 }, (_, i) =>
            p(cos((i / 8) * Math.PI) * r, 0.62 + g + sin((i / 8) * Math.PI) * r * 0.62),
          ),
        ];
        board(t, arch(0.44, 0), -d - 0.02, 0.06, 0.02);
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'stove',
        on: true,
        sound: 'fire',
        says: [
          'One log at breakfast and it’s warm till Thursday.',
          'The bed’s on top. There’s a queue.',
          'The cat is in there somewhere, very happy.',
        ],
      },
      () => {
        m.part(
          'flame',
          (t) =>
            board(
              t,
              [
                p(-0.33, 0.33),
                p(0.33, 0.33),
                ...Array.from({ length: 9 }, (_, i) =>
                  p(cos((i / 8) * Math.PI) * 0.33, 0.6 + sin((i / 8) * Math.PI) * 0.2),
                ),
              ],
              -d - 0.03,
              0.02,
            ),
          { glow: 0.85, casts: false },
        );
        for (const [x, s, r] of [
          [-0.14, 1, 1],
          [0.02, 1.35, 1.3],
          [0.17, 0.9, 1.6],
        ] as const)
          m.move({ k: 'flicker', at: [x, 0.35, -d - 0.04], by: 0.2, rate: r }, () =>
            m.part(
              'lemon',
              (t) =>
                board(
                  t,
                  [
                    p(x - 0.08 * s, 0.35),
                    p(x + 0.08 * s, 0.35),
                    p(x + 0.05 * s, 0.45),
                    p(x, 0.35 + 0.26 * s),
                    p(x - 0.06 * s, 0.46),
                  ],
                  -d - 0.045,
                  0.01,
                ),
              { glow: 1, casts: false },
            ),
          );
        m.lamp([0, 0.6, -d - 0.5], 'flame', 1.5, 5.5);
      },
    );
    // The bed on it, and a chimney that goes round it.
    m.at({ at: [w - 0.12, h, -0.78], deg: 90 }, () =>
      bedding(m, 1.35, 2.25, 0, o.quilt, { c2: 'snow', kind: 'dots', two: true }),
    );
    m.part(
      'snow',
      (t) => {
        soft(t, -w, -w + 0.5, h - 0.02, m.high, -0.55, 0, 0.03);
      },
      { gloss: 0.3 },
    );
    m.solid(-w, w, -d, 0, h - 0.02);
    m.solid(-w, -w + 0.5, -0.55, 0, 3, h);
    m.step(-w, w, -d, 0, h);
    // Up: steps made of stacked logs.
    m.at({ at: [-w - 0.42, 0, -d - 0.45] }, () => {
      for (let i = 0; i < 5; i++) {
        const z = i * 0.36;
        const y = (Math.min(4, i + 1) * h) / 4;
        m.part(
          i % 2 ? 'larch' : 'larch+',
          (t) => soft(t, -0.36, 0.36, y - 0.09, y, z - 0.02, z + 0.4, 0.02),
          { gloss: 0.3 },
        );
        m.part('walnut', (t) => {
          for (let j = 0; j <= Math.min(3, i); j++)
            for (const x of [-0.24, 0, 0.24])
              pipe(t, [v(x, j * 0.355 + 0.14, z + 0.03), v(x, j * 0.355 + 0.14, z + 0.36)], 0.115, 9);
        });
        m.part(
          'crema',
          (t) => {
            for (let j = 0; j <= Math.min(3, i); j++)
              for (const x of [-0.24, 0, 0.24])
                board(t, round(9, 0.088, x, j * 0.355 + 0.14), z + 0.022, 0.01);
          },
          flat,
        );
      }
      m.step(-0.36, 0.44, -0.02, 1.42, 0.1, h);
      m.step(-0.36, 0.44, 1.42, 1.84, h);
    });
  },
});

/** The cuckoo clock: a chalet on the wall of the chalet. Every hour he comes down the piste. */
export const cuckoo = piece({
  id: 'in_r013_3_cuckoo',
  name: 'Clock with a skiing cuckoo',
  shelf: 'fun',
  zero: 'wall',
  params: { skin: skin('tomato', 'Roof') },
  build(o, m) {
    m.part(
      'larch',
      (t) => {
        board(
          t,
          [p(-0.32, -0.1), p(0.32, -0.1), p(0.32, 0.42), p(0, 0.72), p(-0.32, 0.42)],
          -0.26,
          0.26,
          0.01,
        );
      },
      { gloss: 0.3 },
    );
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1])
          prismZ(t, [p(s * 0.46, 0.3), p(s * 0.42, 0.24), p(0, 0.7), p(0, 0.8)], -0.36, 0);
      },
      { gloss: 0.4 },
    );
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1])
          prismZ(t, [p(s * 0.46, 0.32), p(s * 0.45, 0.375), p(0, 0.88), p(0, 0.79)], -0.35, 0);
        board(t, round(18, 0.16, 0, 0.13), -0.275, 0.02);
      },
      { gloss: 0.3 },
    );
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 12; i++)
          ball(t, cos(i * 0.5236) * 0.13, 0.13 + sin(i * 0.5236) * 0.13, -0.278, 0.009, 1, 5, 3);
      },
      flat,
    );
    m.move({ k: 'hand', axis: [0, 0, 1], at: [0, 0.13, 0], of: 'hour' }, () =>
      m.part('ink', (t) => pipe(t, [v(0, 0.13, -0.285), v(0, 0.2, -0.285)], 0.01, 4), flat),
    );
    m.move({ k: 'hand', axis: [0, 0, 1], at: [0, 0.13, 0], of: 'minute' }, () =>
      m.part('tomato', (t) => pipe(t, [v(0, 0.13, -0.29), v(0, 0.24, -0.29)], 0.007, 4), flat),
    );
    m.part('cocoa', (t) => board(t, round(12, 0.1, 0, 0.47), -0.268, 0.01), flat);
    // The piste: from his door, down across the wall, with two flags and a tree.
    const way: V3[] = [
      v(0, 0.36, -0.36),
      v(0.32, 0.26, -0.36),
      v(0.8, -0.2, -0.36),
      v(1.25, -0.48, -0.36),
      v(1.62, -0.42, -0.36),
    ];
    m.part(
      'snow',
      (t) => {
        const top = way.map((q) => p(q[0], q[1]));
        const low = [...way].reverse().map((q) => p(q[0], q[1] - 0.09));
        for (let i = 0; i + 1 < top.length; i++) {
          const n = low.length - 1;
          prismZ(t, [top[i]!, top[i + 1]!, low[n - i - 1]!, low[n - i]!], -0.46, 0);
        }
      },
      { gloss: 0.2 },
    );
    m.part('pine', (t) => {
      for (const [x, y, s] of [
        [0.62, 0.0, 1],
        [1.45, -0.44, 0.8],
      ] as const)
        for (let k = 0; k < 3; k++)
          lathe(t, [p((0.1 - k * 0.025) * s, y + k * 0.07 * s), p(0, y + (0.13 + k * 0.07) * s)], 7, x, -0.1);
    });
    for (const [i, c] of ['tomato', 'lagoon'].entries()) {
      const [x, y] = i ? [1.0, -0.33] : [0.45, 0.13];
      m.part('walnut', (t) => pipe(t, [v(x, y, -0.42), v(x, y + 0.2, -0.42)], 0.007, 4));
      m.part(c, (t) => board(t, [p(x, y + 0.2), p(x + 0.09, y + 0.165), p(x, y + 0.13)], -0.424, 0.006));
    }
    m.toy(
      {
        name: 'cuckoo clock',
        kind: 'once',
        secs: 3.6,
        sound: 'cuckoo',
        says: [
          'CuckoOOOOOO!',
          'He used to just say it. Then he found the skis.',
          'Four o’clock! Perfect landing.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [1.4, -0.74, 0], time: 1.1 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.4, -0.3], by: 0.2, every: 0.6 }, () =>
            m.at({ at: [0.02, 0.385, -0.34] }, () => {
              m.at({ deg: -90, scale: 0.62 }, () =>
                bird(m, 'sunflower', { belly: 'butter', wing: 'marigold', beak: 'tomato' }),
              );
              m.part(
                'lagoon',
                (t) => {
                  for (const s of [-1, 1])
                    pipe(
                      t,
                      [v(-0.17, 0.0, s * 0.032), v(0.15, 0.0, s * 0.032), v(0.2, 0.04, s * 0.032)],
                      0.011,
                      4,
                    );
                },
                { gloss: 0.8 },
              );
              m.at({ at: [0.02, 0.255, 0], deg: -90 }, () => hat(m, 'beanie', 'tomato', 'snow', 0.24));
            }),
          ),
        ),
    );
    // The weights: two fir cones, and a cheese.
    for (const [i, x] of [-0.16, 0, 0.16].entries()) {
      const y = -0.5 - i * 0.18;
      m.part('brass', (t) => pipe(t, [v(x, -0.1, -0.12), v(x, y, -0.12)], 0.005, 3), shiny);
      if (i === 1)
        m.part(
          'cheese',
          (t) =>
            prismZ(
              t,
              [p(x - 0.09, y), p(x + 0.09, y), p(x + 0.09, y - 0.09), p(x - 0.09, y - 0.05)],
              -0.16,
              -0.08,
            ),
          { gloss: 0.6 },
        );
      else
        m.part('cocoa', (t) => {
          for (let k = 0; k < 4; k++)
            lathe(
              t,
              [
                p(0.02, y - 0.03 - k * 0.045),
                p(0.052 - Math.abs(k - 1.5) * 0.012, y - 0.05 - k * 0.045),
                p(0.02, y - 0.075 - k * 0.045),
              ],
              7,
              x,
              -0.12,
            );
        });
    }
  },
});

/** A cheese as big as a cartwheel, on a sledge, and it is also where one puts one's cup. */
export const cheeseTable = piece({
  id: 'in_r013_3_cheese',
  name: 'Cheese on a sledge',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato', 'Sledge') },
  build(o, m) {
    m.solidRound(0, 0, 0.66, 0.66);
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) {
          pipe(
            t,
            bend([-0.95, 0.42, s * 0.42], [-1.12, 0.03, s * 0.42], [-0.6, 0.03, s * 0.42], 5).concat([
              v(0.95, 0.03, s * 0.42),
            ]),
            0.03,
            6,
          );
          for (const x of [-0.5, 0.2, 0.8]) pipe(t, [v(x, 0.03, s * 0.42), v(x, 0.24, s * 0.4)], 0.022, 5);
        }
        pipe(t, [v(-0.95, 0.42, -0.42), v(-0.95, 0.42, 0.42)], 0.026, 6);
      },
      { gloss: 0.7 },
    );
    m.part(
      'larch',
      (t) => {
        for (let i = 0; i < 5; i++) soft(t, -0.8, 0.95, 0.24, 0.28, -0.46 + i * 0.19, -0.3 + i * 0.19, 0.012);
      },
      { gloss: 0.3 },
    );
    m.part('honey-', (t) =>
      pipe(t, bend([-0.95, 0.42, -0.1], [-1.5, 0.1, -0.35], [-1.32, 0.02, -0.75], 6), 0.018, 5),
    );
    // The cheese, a slice gone from it, and holes.
    const [r, y0, y1] = [0.6, 0.28, 0.64];
    const cut = [0.62, 1.22];
    const pts: P2[] = [p(0, 0)];
    for (let i = 0; i <= 22; i++) {
      const a = cut[1]! + (i / 22) * (6.2832 - cut[1]! + cut[0]!);
      pts.push(p(cos(a) * r, -sin(a) * r));
    }
    m.part('cheese', (t) => prismY(t, pts, y0, y1), { gloss: 0.5 });
    m.part(
      'marigold',
      (t) => {
        const rind: V3[] = Array.from({ length: 23 }, (_, i) => {
          const a = cut[1]! + (i / 22) * (6.2832 - cut[1]! + cut[0]!);
          return v(cos(a) * r, 0, -sin(a) * r);
        });
        for (const y of [y0 + 0.03, y1 - 0.03])
          pipe(
            t,
            rind.map((q) => v(q[0], y, q[2])),
            0.03,
            5,
          );
      },
      { gloss: 0.6 },
    );
    m.part(
      'honey-',
      (t) => {
        for (const [x, z, q] of [
          [0.1, 0.25, 0.06],
          [-0.25, 0.1, 0.075],
          [-0.1, -0.3, 0.05],
          [-0.38, -0.16, 0.045],
          [0.32, 0.28, 0.045],
          [-0.2, 0.42, 0.04],
        ] as const)
          disc(t, x, y1 + 0.002, z, q, 11);
        for (let i = 0; i < 8; i++) {
          const a = 1.7 + i * 0.6;
          ball(
            t,
            cos(a) * (r - 0.012),
            0.42 + (i % 3) * 0.06,
            -sin(a) * (r - 0.012),
            0.035 + (i % 2) * 0.012,
            1,
            7,
            4,
          );
        }
      },
      flat,
    );
    m.toy(
      {
        name: 'mouse',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: ['It’s a table! It’s a house! It’s lunch!', 'He started in the middle in October.'],
      },
      () => {
        const a = (cut[0]! + cut[1]!) / 2;
        m.move({ k: 'open', way: [cos(a) * 0.24, 0, -sin(a) * 0.24], time: 0.4 }, () =>
          m.at({ at: [cos(a) * 0.16, y0, -sin(a) * 0.16], deg: 30 }, () => mouse(m, 'steel', 'lagoon', 0.95)),
        );
      },
    );
    m.at({ at: [-0.32, y1, 0.22], scale: 1.3 }, () => cup(m, 0, 0, 0, 'tomato'));
    m.at({ at: [0.05, y1, -0.12], scale: 1.3 }, () => cup(m, 0, 0, 0, 'teal'));
  },
});

/** Snow boots. One of them has geraniums in: it leaked. */
export const snowBoots = piece({
  id: 'in_r013_3_boots',
  name: 'Snow boots',
  shelf: 'storage',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    const one = (x: number, z: number, c: string, deg: number, blooms: boolean) =>
      m.at({ at: [x, 0, z], deg, scale: 1.35 }, () => {
        m.part(
          c,
          (t) => {
            soft(t, -0.07, 0.07, 0.03, 0.34, -0.03, 0.12, 0.035);
            soft(t, -0.07, 0.07, 0.03, 0.17, -0.2, 0.08, 0.055);
          },
          { gloss: 0.7 },
        );
        m.part('snow', (t) => {
          soft(t, -0.085, 0.085, 0.3, 0.38, -0.045, 0.135, 0.035);
          soft(t, -0.078, 0.078, 0, 0.045, -0.21, 0.125, 0.012);
        });
        if (!blooms) return;
        m.part('leaf', (t) => {
          for (let i = 0; i < 6; i++)
            ball(
              t,
              cos(i * 1.047) * 0.075,
              0.42 + (i % 2) * 0.03,
              0.045 + sin(i * 1.047) * 0.075,
              0.055,
              0.8,
              7,
              4,
            );
        });
        m.part('poppy', (t) => {
          for (let i = 0; i < 5; i++)
            ball(
              t,
              cos(i * 1.257 + 0.3) * 0.07,
              0.5 + (i % 2) * 0.05,
              0.045 + sin(i * 1.257 + 0.3) * 0.07,
              0.045,
              0.9,
              7,
              4,
            );
        });
      });
    one(-0.12, 0, 'lagoon', 8, false);
    one(0.12, 0.02, 'lagoon', -8, true);
    one(0.5, 0.03, 'tomato', 5, false);
    one(0.72, 0, 'tomato', -14, false);
  },
});

/** An alphorn, which had to be brought in by the window, and now it can't be got out. */
export const alphorn = piece({
  id: 'in_r013_3_alphorn',
  name: 'Alphorn',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { l: size('Length', 3.1, 2, 4.5, 0.1) },
  build(o, m) {
    const l = o.l;
    m.toy(
      {
        name: 'alphorn',
        kind: 'once',
        secs: 2.8,
        sound: 'horn',
        says: [
          'BWOOOOOOM. Three cows have arrived.',
          'It carries for six miles. The neighbours are at two.',
          'It only knows the one song.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.01, every: 0.12 }, () => {
          m.part(
            'larch',
            (t) =>
              pipe(
                t,
                [
                  v(l / 2, 1.12, 0),
                  v(l / 6, 0.72, 0),
                  v(-l / 5, 0.3, 0),
                  v(-l / 2.6, 0.14, 0),
                  v(-l / 2.12, 0.18, 0),
                  v(-l / 1.95, 0.42, 0),
                ],
                [0.03, 0.045, 0.065, 0.085, 0.115, 0.21],
                12,
              ),
            { gloss: 0.5 },
          );
          m.part(
            'walnut',
            (t) => {
              pipe(t, [v(-l / 1.95, 0.42, 0), v(-l / 1.94, 0.455, 0)], 0.222, 14);
              pipe(t, [v(l / 2, 1.12, 0), v(l / 2 + 0.06, 1.145, 0)], [0.04, 0.05], 8);
            },
            { gloss: 0.5 },
          );
          m.part(
            'tomato',
            (t) => {
              for (const k of [0.62, 0.3, 0.02]) {
                const x = -l / 5 + (l * 2 * k) / 3;
                pipe(
                  t,
                  [
                    v(x - 0.04, 0.3 + ((x - 0.04 + l / 5) * 0.82) / (0.7 * l), 0),
                    v(x + 0.04, 0.3 + ((x + 0.04 + l / 5) * 0.82) / (0.7 * l), 0),
                  ],
                  0.066 - k * 0.012,
                  10,
                );
              }
            },
            { gloss: 0.4 },
          );
        }),
    );
    m.part('walnut', (t) => {
      for (const s of [-1, 1]) pipe(t, [v(l / 3.4, 0.82, 0), v(l / 3.4 + s * 0.05, 0, s * 0.2)], 0.022, 5);
    });
    m.solid(-l / 2 - 0.1, l / 2, -0.16, 0.16, 0.7);
    m.place([l / 2 + 0.42, 0, 0], 'play', 'stand', -90);
  },
});

/** A dog with a barrel. The barrel has cocoa in it. */
export const rescue = piece({
  id: 'in_r013_3_dog',
  name: 'Dog with a barrel',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.solidRound(0, 0.05, 0.3, 0.7);
    m.at({ scale: 1.55 }, () => {
      dog.build({ skin: 'toast', spots: false, pose: 'sitting', basket: false }, m);
      m.toy(
        {
          name: 'barrel',
          kind: 'once',
          secs: 2,
          sound: 'glug',
          says: [
            'Cocoa. With marshmallows. He’s a professional.',
            'He has rescued four people from the sofa.',
          ],
        },
        () => {
          m.part(
            'larch',
            (t) =>
              pipe(
                t,
                [v(-0.085, 0.235, -0.165), v(0, 0.235, -0.165), v(0.085, 0.235, -0.165)],
                [0.045, 0.055, 0.045],
                10,
              ),
            { gloss: 0.4 },
          );
          m.part('tomato', (t) => {
            for (const s of [-1, 1])
              pipe(t, [v(s * 0.05, 0.235, -0.165), v(s * 0.062, 0.235, -0.165)], 0.056, 10);
            for (const s of [-1, 1]) pipe(t, [v(s * 0.05, 0.28, -0.14), v(s * 0.075, 0.33, -0.05)], 0.014, 4);
          });
        },
      );
    });
  },
});

/** The mountain chalet: warm from the middle outwards. */
const room: RoomRecipe = {
  v: 1,
  id: 'R013-3',
  name: 'Mountain chalet',
  w: 8,
  d: 6,
  h: 3.3,
  floor: 'boards',
  paper: 'planks',
  paint: { floor: 'cocoa', floor2: 'toast', wood: 'larch', wall: 'waffle', wall2: 'crust', trim: 'cream2' },
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.25, h: 2.25, top: 'arch', c: 'tomato' },
    { kind: 'window', wall: 'front', along: 2.4, w: 1.25, h: 1.2 },
    { kind: 'window', wall: 'front', along: -2.4, w: 1.25, h: 1.2 },
    { kind: 'window', wall: 'left', along: -1.4, w: 1.25, h: 1.15, up: 1.1 },
    { kind: 'window', wall: 'left', along: 1.3, w: 1.25, h: 1.15, up: 1.1 },
    { kind: 'window', wall: 'back', along: -2.75, w: 1.25, h: 1.15, up: 1.1 },
    { kind: 'window', wall: 'back', along: 3.05, w: 1.1, h: 1.15, up: 1.1 },
  ],
  pieces: [
    { p: 'in_r013_3_stove', wall: ['back', 0.75], o: { tile: 'teal', quilt: 'tomato' } },
    { p: 'in_r013_3_cuckoo', wall: ['back', -1.75, 2.15] },
    { p: 'in_curtains', wall: ['left', 1.3, 2.35], o: { w: 1.4, h: 1.25, skin: 'tomato', kind: 'half' } },
    { p: 'in_counter', wall: ['left', -1.4], o: { w: 2, skin: 'one', has: 'both' } },
    { p: 'in_shelf', wall: ['left', -0.05, 1.45], o: { w: 0.8, of: 'plates' } },
    { p: 'in_r013_3_cheese', at: [2.1, 0, 0.7], deg: 12 },
    { p: 'in_armchair', at: [3.05, 0, 1.55], deg: 55, o: { skin: 'tomato', pillow: 'cream2' } },
    { p: 'in_r013_3_dog', at: [0.1, 0, 0.55], deg: -15 },
    { p: 'in_rug', at: [-0.9, 0, -0.15], o: { w: 2.3, d: 1.5, kind: 'check', a: 'tomato', b: 'cream2' } },
    { p: 'in_r013_3_alphorn', at: [-2.2, 0, -2.6], deg: 0 },
    { p: 'in_r013_3_boots', at: [0.95, 0, -2.55] },
    { nook: 'table', at: [1.7, 0, -1.2] },
    { nook: 'bed', wall: ['right', 1.35] },
    { nook: 'fond', at: [-3.32, 0, 1.95], deg: 25 },
    { nook: 'pet', at: [-3.3, 0.02, 0.35], deg: 30 },
    { nook: 'two', at: [-1.42, 0.02, -0.5] },
  ],
};
export default room;
