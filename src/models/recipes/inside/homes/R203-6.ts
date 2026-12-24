import { fire } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  box,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { bedding, bird, cloth, flat, lit, matt, rope, satin, shiny } from './_tower';

/** The beams: up from both walls to the ridge, and the ridge itself. And the roof's own lining, on the left. */
export const beams = piece({
  id: 'in_r203_6_beams',
  name: 'Beams under a ridge',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 9, 4, 14, 0.1),
    d: size('Depth', 6, 3, 9, 0.1),
    foot: size('Where they start', 1.5, 0, 2.5, 0.1),
    n: count('Pairs', 3, 2, 5),
    skin: skin('walnut'),
    lining: skin('terracotta', 'Lining'),
  },
  build(o, m) {
    const [X, Z, top] = [o.w / 2 - 0.05, o.d / 2, m.high + 0.12];
    const y = (x: number) => o.foot + (top - o.foot) * (1 - Math.abs(x) / X);
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const z = Z - 0.12 - ((i * (o.d - 0.9)) / Math.max(1, o.n - 1)) * 0.72;
          for (const s of [-1, 1]) {
            // (A square beam, leaning.)
            const q = (k: number, up: number, dz: number): V3 => [
              s * X * (1 - k),
              y(s * X * (1 - k)) + up,
              z + dz,
            ];
            const [a, b] = [0.0, 1.0];
            const h = 0.1;
            const w = 0.075;
            facing(t, [q(a, -h, -w), q(b, -h, -w), q(b, h, -w), q(a, h, -w)], [0, 0, -1]);
            facing(t, [q(a, -h, w), q(b, -h, w), q(b, h, w), q(a, h, w)], [0, 0, 1]);
            facing(t, [q(a, h, -w), q(b, h, -w), q(b, h, w), q(a, h, w)], [s, 1, 0]);
            facing(t, [q(a, -h, -w), q(b, -h, -w), q(b, -h, w), q(a, -h, w)], [-s, -1, 0]);
          }
          if (i < 2)
            soft(t, -X * 0.36, X * 0.36, y(X * 0.36) - 0.07, y(X * 0.36) + 0.07, z - 0.06, z + 0.06, 0.02);
        }
        soft(t, -0.1, 0.1, top - 0.14, top + 0.06, -Z * 0.52, Z, 0.03);
      },
      { gloss: 0.3 },
    );
    // The gable: what of the back wall is roof.
    const tri = (s: number): P2[] => [
      p(s * (X + 0.05), o.foot + 0.05),
      p(s * (X + 0.05), m.high),
      p(s * 0.18, m.high),
      p(s * 0.18, top - 0.2),
    ];
    for (const s of [-1, 1])
      m.part(
        o.lining,
        (t) => {
          const g = tri(s);
          facing(
            t,
            g.map(([a, b]) => v(a, b, Z - 0.012)),
            [0, 0, -1],
          );
        },
        { ...flat, gloss: 0 },
      );
    m.part(
      `${o.lining}-`,
      (t) => {
        for (const s of [-1, 1])
          for (let k = 1; k < 9; k++) {
            const h = o.foot + 0.05 + k * 0.3;
            if (h > m.high - 0.05) break;
            const from = Math.max(0.2, X * (1 - (h - o.foot) / (top - o.foot)) + 0.12);
            box(
              t,
              Math.min(s * from, s * X),
              Math.max(s * from, s * X),
              h - 0.012,
              h + 0.012,
              Z - 0.02,
              Z - 0.012,
              ['z+'],
            );
          }
      },
      flat,
    );
    // The left slope, tiles from below, with a skylight in it.
    m.part(
      o.lining,
      (t) => {
        const a = X;
        const b = X * 0.63;
        facing(
          t,
          [
            v(a, y(a) + 0.12, -Z * 0.98),
            v(b, y(b) + 0.12, -Z * 0.98),
            v(b, y(b) + 0.12, Z),
            v(a, y(a) + 0.12, Z),
          ],
          [-1, -1, 0],
        );
        facing(
          t,
          [
            v(a, y(a) + 0.16, -Z * 0.98),
            v(b, y(b) + 0.16, -Z * 0.98),
            v(b, y(b) + 0.16, Z),
            v(a, y(a) + 0.16, Z),
          ],
          [1, 1, 0],
        );
      },
      { ...flat, gloss: 0 },
    );
  },
});

/** The chimney: straight up through the middle, and one of its bricks is warm. Everybody touches it in passing. */
export const chimney = piece({
  id: 'in_r203_6_chimney',
  name: 'Chimney with a warm brick',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('brickred') },
  build(o, m) {
    const [w, d] = [0.52, 0.42];
    m.solid(-w - 0.12, w + 0.12, -d - 0.3, d + 0.05, 1);
    m.solid(-w, w, -d, d, 3);
    const H = m.high + 0.35;
    m.part(
      'salmon',
      (t) => {
        soft(t, -w, w, 0, 1.2, -d + 0.36, d, 0.03, true);
        soft(t, -w, -w + 0.24, 0, 1.2, -d, d, 0.02, true);
        soft(t, w - 0.24, w, 0, 1.2, -d, d, 0.02, true);
        soft(t, -w, w, 0.78, 1.4, -d, d, 0.03);
        soft(t, -w * 0.8, w * 0.8, 1.35, H, -d * 0.8, d * 0.8, 0.03);
      },
      matt,
    );
    // Its bricks, on the three sides that are seen.
    const rows = Math.floor(H / 0.17);
    for (const shade of [0, 1, 2])
      m.part(
        ['', '+', '-'].map((q) => `${o.skin}${q}`)[shade]!,
        (t) => {
          for (let j = 0; j < rows; j++) {
            const y = 0.03 + j * 0.17;
            const k = y > 1.36 ? 0.8 : 1;
            const n = 3;
            for (let i = 0; i < n; i++) {
              if ((j * 7 + i * 5 + ((j * i) % 3)) % 3 !== shade) continue;
              const bw = (2 * w * k) / n;
              const x0 = -w * k + i * bw + (j % 2 ? bw * 0.0 : 0);
              const hole = y < 0.74 && x0 + bw > -w + 0.26 && x0 < w - 0.26;
              if (!hole) box(t, x0 + 0.012, x0 + bw - 0.012, y, y + 0.145, -d * k - 0.02, -d * k, ['z+']);
              const bd = (2 * d * k) / 2;
              if (i < 2) {
                const z0 = -d * k + i * bd;
                box(t, -w * k - 0.02, -w * k, y, y + 0.145, z0 + 0.012, z0 + bd - 0.012, ['x+']);
                box(t, w * k, w * k + 0.02, y, y + 0.145, z0 + 0.012, z0 + bd - 0.012, ['x-']);
              }
            }
          }
        },
        { crease: 0, gloss: 0.1 },
      );
    m.part('wood', (t) => soft(t, -w - 0.12, w + 0.12, 1.26, 1.36, -d - 0.14, d, 0.03), { gloss: 0.4 });
    m.part('stone', (t) => soft(t, -w - 0.1, w + 0.1, 0, 0.07, -d - 0.32, -d + 0.02, 0.02), matt);
    m.part('ink', (t) => box(t, -w + 0.24, w - 0.24, 0.02, 0.78, -d + 0.345, -d + 0.35, ['z+']), matt);
    m.toy(
      {
        name: 'fire',
        on: true,
        sound: 'fire',
        says: ['Goes straight up, past everybody’s sitting room.', 'Marshmallows are third drawer down.'],
      },
      () => {
        fire(m, 0, 0.07, -d + 0.2, true, 0.85);
        m.lamp([0, 0.45, -d - 0.35], 'flame', 1, 3.8);
      },
    );
    // The warm one.
    m.toy(
      {
        name: 'warm brick',
        sound: 'thump',
        dusk: true,
        says: ['Still warm.', 'Everybody pats it. It’s got a dent.', 'It knows when you’ve had a day.'],
      },
      () => {
        m.part(
          'flame',
          (t) => soft(t, -w * 0.27, w * 0.27, 1.56, 1.76, -d * 0.8 - 0.06, -d * 0.8 + 0.02, 0.03),
          { glow: 0.55, gloss: 0.6, casts: false },
        );
        m.part(
          'butter',
          (t) => {
            for (const [x, y] of [
              [-0.05, 1.68],
              [0, 1.7],
              [0.05, 1.685],
              [0.08, 1.64],
            ] as const)
              disc2(t, x, y, -d * 0.8 - 0.064, 0.017);
            disc2(t, 0.005, 1.62, -d * 0.8 - 0.064, 0.04);
          },
          flat,
        );
        m.lamp([0, 1.66, -d - 0.25], 'flame', 0.85, 3.6);
      },
    );
    // On the shelf: a clock somebody's aunt gave them, two candlesticks.
    m.part(
      'brass',
      (t) => {
        for (const s of [-1, 1])
          lathe(
            t,
            [p(0, 1.36), p(0.06, 1.36), p(0.02, 1.42), p(0.03, 1.5), p(0, 1.5)],
            9,
            s * 0.42,
            -d - 0.05,
          );
      },
      shiny,
    );
    m.part(
      'milk',
      (t) => {
        for (const s of [-1, 1]) drum(t, s * 0.42, -d - 0.05, 1.5, 1.66, 0.025, 7, 0.006);
      },
      satin,
    );
    m.place([0, 0, -1.3], 'watch', 'stand', 180);
  },
});
/** A round spot on a wall. */
const disc2 = (t: number[], x: number, y: number, z: number, r: number) =>
  facing(
    t,
    Array.from({ length: 9 }, (_, i) => v(x + cos((i / 9) * 6.28319) * r, y + sin((i / 9) * 6.28319) * r, z)),
    [0, 0, -1],
  );

/** A swing from the highest beam. It is a very long way there and a very long way back. */
export const swing = piece({
  id: 'in_r203_6_swing',
  name: 'Swing from the ridge',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('two', 'Seat') },
  build(o, m) {
    const top = m.high - 0.05;
    m.solid(-0.3, 0.3, -0.12, 0.12, 0.55);
    m.toy(
      {
        name: 'swing',
        kind: 'once',
        secs: 5,
        sound: 'creak',
        says: [
          'Hold on: it goes over the sofa.',
          'Longest swing in town. You can post letters.',
          'Whee, says nobody. It’s empty.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, top, 0], by: 0.3, every: 2.5 }, () => {
          m.part(
            'linen-',
            (t) => {
              for (const s of [-1, 1]) pipe(t, [v(s * 0.14, top, 0), v(s * 0.3, 0.46, 0)], 0.02, 6);
            },
            matt,
          );
          m.part(o.skin, (t) => soft(t, -0.36, 0.36, 0.43, 0.49, -0.15, 0.15, 0.02), satin);
          m.part(
            'leaf',
            (t) => {
              for (const s of [-1, 1])
                for (let i = 0; i < 9; i++) {
                  const k = i / 9;
                  ball(
                    t,
                    s * (0.3 - 0.16 * k) + (i % 2 ? 0.03 : -0.03),
                    0.5 + (top - 0.6) * k,
                    0,
                    0.045,
                    1,
                    5,
                    3,
                  );
                }
            },
            matt,
          );
          m.part(
            'icing',
            (t) => {
              for (const s of [-1, 1])
                for (let i = 1; i < 9; i += 3) {
                  const k = i / 9;
                  ball(t, s * (0.3 - 0.16 * k), 0.54 + (top - 0.6) * k, -0.04, 0.045, 1, 6, 4);
                }
            },
            matt,
          );
        }),
    );
    m.place([0, 0.47, 0], 'play', 'sit');
  },
});

/** A rowing boat for a bed, since it was the same shape as the bed they had. */
export const boat = piece({
  id: 'in_r203_6_boat',
  name: 'Rowing boat bed',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('one'), quilt: skin('two', 'Quilt') },
  build(o, m) {
    const [L, W, H] = [2.7, 1.75, 0.55];
    m.solid(-W / 2, W / 2, -L / 2, L / 2, 0.9);
    const N = 9;
    const half = (s: number) =>
      (W / 2) *
      (s < 0.55 ? 0.84 + 0.16 * sin((s / 0.55) * 1.57) : cos(((s - 0.55) / 0.45) * 1.5) * 0.98 + 0.02);
    const at = (i: number, k: number, side: number): V3 => {
      const s = i / N;
      const lift = s > 0.6 ? (s - 0.6) * (s - 0.6) * 1.4 : 0;
      return [
        side * half(s) * [0.62, 0.87, 1][k]!,
        0.06 + (k * H) / 2 + lift * (0.3 + k * 0.35),
        L / 2 - s * L,
      ];
    };
    for (const side of [-1, 1])
      for (let k = 0; k < 2; k++)
        m.part(
          k ? o.skin : `${o.skin}+`,
          (t) =>
            cloth(t, [
              Array.from({ length: N + 1 }, (_, i) => at(i, k, side)),
              Array.from({ length: N + 1 }, (_, i) => at(i, k + 1, side)),
            ]),
          satin,
        );
    m.part(
      `${o.skin}-`,
      (t) => {
        const ring = [at(0, 0, -1), at(0, 0, 1), at(0, 1, 1), at(0, 2, 1), at(0, 2, -1), at(0, 1, -1)];
        facing(t, ring, [0, 0, 1]);
        facing(
          t,
          ring.map(([x, y, z]) => v(x, y, z - 0.03)),
          [0, 0, -1],
        );
      },
      satin,
    );
    m.part(
      'larch',
      (t) => {
        for (const side of [-1, 1])
          pipe(
            t,
            Array.from({ length: N + 1 }, (_, i) => at(i, 2, side)),
            0.045,
            6,
          );
        pipe(t, [at(0, 2, -1), at(0, 2, 1)], 0.045, 6);
        for (const s of [-1, 1])
          for (const z of [-0.7, 0.75])
            soft(t, s * 0.42 - 0.05, s * 0.42 + 0.05, 0, 0.16, z - 0.12, z + 0.12, 0.02);
      },
      { gloss: 0.4 },
    );
    m.at({ at: [0, 0.22, L / 2 - 0.12] }, () =>
      bedding(m, 1.32, 1.75, 0, o.quilt, { kind: 'stripes', c2: 'trim' }),
    );
    m.toy(
      {
        name: 'oars',
        kind: 'once',
        secs: 3.6,
        sound: 'splash',
        says: ['Row, row, row your bed.', 'You’re half way to breakfast.'],
      },
      () => {
        for (const s of [-1, 1])
          m.move(
            {
              k: 'swing',
              axis: [0, 1, 0],
              at: [s * 0.82, 0.6, 0.05],
              by: 0.35,
              every: 1.2,
              phase: s > 0 ? 0 : 0.5,
            },
            () => {
              m.part(
                'birch',
                (t) => {
                  pipe(t, [v(s * 0.5, 0.8, 0.12), v(s * 1.08, 0.36, -0.1)], 0.026, 6);
                  pipe(
                    t,
                    [v(s * 1.04, 0.4, -0.08), v(s * 1.16, 0.28, -0.14), v(s * 1.25, 0.16, -0.19)],
                    [0.035, 0.075, 0.06],
                    6,
                  );
                },
                { gloss: 0.4 },
              );
            },
          );
      },
    );
    // A lantern at the bow.
    m.at({ at: [0, 0.78, -L / 2 + 0.12] }, () =>
      m.toy(
        { name: 'bow lantern', sound: 'click', dusk: true, says: ['So the sofa can see you coming.'] },
        () => {
          m.part(
            'brass',
            (t) => {
              drum(t, 0, 0, 0, 0.04, 0.08, 10, 0.01);
              lathe(t, [p(0.08, 0.2), p(0.03, 0.27), p(0, 0.28)], 10);
              hoop(t, 0, 0.3, 0, 0.03, 0.008, 8, 4);
            },
            shiny,
          );
          m.part(
            'bulb',
            (t) => lathe(t, [p(0, 0.04), p(0.055, 0.04), p(0.065, 0.12), p(0.05, 0.2), p(0, 0.2)], 10),
            lit,
          );
          m.lamp([0, 0.16, -0.15], 'bulb', 1, 4.4);
        },
      ),
    );
  },
});

/** The pigeon outside has a doorbell. He uses it. */
export const pigeon = piece({
  id: 'in_r203_6_pigeon',
  name: 'Pigeon with a doorbell',
  shelf: 'pets',
  zero: 'wall',
  params: {},
  build(_o, m) {
    // (On the window sill: its foot is at 0, the sill reaches to −0.16.)
    m.part(
      'trim',
      (t) => {
        soft(t, -0.62, 0.62, -0.07, 0, -0.32, 0, 0.02);
      },
      satin,
    );
    m.toy(
      {
        name: 'doorbell',
        kind: 'once',
        secs: 2,
        sound: 'ring',
        says: [
          'It’s the pigeon. Again.',
          '“Coo.” (He’d like a word about the crumbs.)',
          'He has never once wiped his feet.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0.08, 0.02, -0.15], by: 0.22, every: 0.4 }, () =>
          m.at({ at: [0.08, 0, -0.14], deg: -36, scale: 1.05 }, () =>
            bird(m, 'steel', { belly: 'mist', wing: 'gunmetal', tail: 'gunmetal', beak: 'coral' }),
          ),
        );
        m.part(
          'brass',
          (t) => {
            pipe(t, [v(-0.36, 0.2, -0.02), v(-0.36, 0.2, -0.05)], 0.1, 14);
            pipe(t, [v(-0.36, 0, -0.03), v(-0.36, 0.1, -0.03)], 0.02, 5);
          },
          shiny,
        );
        m.move({ k: 'bob', way: [0, 0, 0.02], every: 0.4 }, () =>
          m.part('tomato', (t) => ball(t, -0.36, 0.2, -0.07, 0.045, 1, 9, 5), shiny),
        );
      },
    );
    // His own small mat.
    m.part('crust', (t) => soft(t, -0.16, 0.3, 0, 0.015, -0.3, -0.02, 0.005), matt);
  },
});

/** Onions, a ham, a kite: what hangs from a beam. */
export const strung = piece({
  id: 'in_r203_6_strung',
  name: 'Kite in the rafters',
  shelf: 'show',
  zero: 'ceiling',
  params: { drop: size('How far down', 0.7, 0.1, 2, 0.1), skin: skin('three') },
  build(o, m) {
    const y = -o.drop;
    m.toy(
      {
        name: 'kite',
        kind: 'once',
        secs: 3,
        sound: 'swish',
        says: ['It got stuck in here in March. It likes it.', 'Indoors is just a small outside.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.12, every: 1.6 }, () => {
          m.at({ at: [0, y, 0], tip: 24, lean: -18 }, () => {
            const [T, B, L, R]: V3[] = [
              v(0, 0.42, 0),
              v(0, -0.5, 0),
              v(-0.33, 0.08, 0.02),
              v(0.33, 0.08, 0.02),
            ];
            m.part(
              o.skin,
              (t) => {
                cloth(t, [
                  [T, L],
                  [v(0, 0.08, -0.03), v(0, 0.08, -0.03)],
                ]);
                cloth(t, [
                  [B, R],
                  [v(0, 0.08, -0.03), v(0, 0.08, -0.03)],
                ]);
              },
              matt,
            );
            m.part(
              'snow',
              (t) => {
                cloth(t, [
                  [T, R],
                  [v(0, 0.08, -0.03), v(0, 0.08, -0.03)],
                ]);
                cloth(t, [
                  [B, L],
                  [v(0, 0.08, -0.03), v(0, 0.08, -0.03)],
                ]);
              },
              matt,
            );
          });
          rope(m, bend([0.18, y - 0.45, 0.1], [0.5, y - 0.75, 0], [0.3, y - 1.05, -0.05], 6), 'linen-', 0.01);
          m.part(
            'tomato',
            (t) => {
              for (const [x, h] of [
                [0.36, 0.68],
                [0.39, 0.86],
                [0.32, 1.02],
              ] as const)
                for (const s of [-1, 1])
                  pipe(t, [v(x, y - h, 0), v(x + s * 0.08, y - h + 0.03 * s, 0)], [0.008, 0.035], 5);
            },
            matt,
          );
          m.part('linen-', (t) => pipe(t, [v(0, 0.1, 0), v(0.05, y + 0.1, 0)], 0.008, 4));
        }),
    );
  },
});

/** The tall gabled house: right under the ridge, with the chimney for company. */
const room: RoomRecipe = {
  v: 1,
  id: 'R203-6',
  name: 'Tall gabled house',
  w: 9.2,
  d: 6.2,
  h: 4.3,
  floor: 'boards',
  paper: 'plain',
  paint: {
    wall: 'cream',
    floor: 'birch',
    floor2: 'larch',
    trim: 'snow',
    wood: 'oak',
    one: 'teal',
    two: 'marigold',
    three: 'coral',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 1.3, w: 1.1, h: 2.3, top: 'arch', c: 'teal' },
    { kind: 'window', wall: 'front', along: -2, w: 1.6, h: 1.3 },
    { kind: 'window', wall: 'back', along: -1.35, w: 1.15, h: 1.3, up: 1.2, bars: 'cross' },
    { kind: 'window', wall: 'back', along: 1.75, w: 1.3, h: 1.3, up: 1.2, bars: 'cross' },
    { kind: 'window', wall: 'back', along: 0.05, w: 1.05, h: 1.05, up: 2.85, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 'left', along: -0.6, w: 1.2, h: 1, up: 1.1, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r203_6_beams', at: [0, 0, 0], o: { w: 9.2, d: 6.2, foot: 1.7 } },
    { p: 'in_r203_6_chimney', at: [0.55, 0, 1.0] },
    { p: 'in_r203_6_swing', at: [-1.0, 0, -0.35] },
    { p: 'in_r203_6_boat', at: [3.12, 0, 1.6], deg: 0, o: { skin: 'teal', quilt: 'marigold' } },
    { p: 'in_r203_6_pigeon', wall: ['back', 1.75, 1.2] },
    { p: 'in_sofa', wall: ['back', 2.05], o: { w: 1.9, skin: 'coral', pillow: 'two' } },
    { p: 'in_rug', at: [-2.1, 0, 1.45], o: { w: 2.2, d: 1.3, kind: 'border', a: 'teal', b: 'trim' } },
    { p: 'in_counter', wall: ['left', -1.25], o: { w: 1.8, skin: 'three', has: 'both' } },
    { p: 'in_r203_6_strung', at: [-2.35, 3.0, 0.75], o: { drop: 0.45 } },
    { nook: 'table', at: [2.55, 0, -1.7] },
    { p: 'in_pendant', at: [2.55, 0, -1.7], o: { kind: 'cone', drop: 2, skin: 'two', power: 1.2 } },
    { nook: 'bed', wall: ['right', 0.35] },
    { nook: 'bed', wall: ['right', 1.85] },
    { nook: 'fond', at: [-0.6, 0, -1.75], deg: 10 },
    { nook: 'pet', at: [1.2, 0, -0.3], deg: 20 },
    { p: 'in_doormat', at: [1.3, 0, -2.7] },
  ],
};
export default room;
