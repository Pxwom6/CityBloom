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
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import type { RoomMaker } from '../../../../inside/maker';
import { teddy } from '../../../kit/shelves/insideCivic';
import { mat } from './_pair';
import { hull } from './_small';
import { bird, flat, matt, satin, shiny, show } from './_tower';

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
        const b = X * 0.76;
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

/** A pigeon, facing −z, feet at 0, about 0.32 high. `up`: its wings are out, and beat. */
function coo(m: RoomMaker, o: { c?: string; cap?: string; up?: boolean } = {}): void {
  const c = o.c ?? 'steel';
  m.part(
    c,
    (t) => {
      ball(t, 0, 0.13, 0.02, 0.1, 0.95, 8, 5);
      ball(t, 0, 0.27, -0.05, 0.058, 1.05, 7, 4);
      pipe(t, [v(0, 0.13, 0.09), v(0, 0.11, 0.24)], [0.06, 0.035], 5);
    },
    matt,
  );
  // (Its collar: green one way, pink the other.)
  m.part('leaf', (t) => ball(t, 0, 0.215, -0.035, 0.066, 0.55, 7, 3), shiny);
  m.part('fuchsia', (t) => ball(t, 0, 0.185, -0.03, 0.08, 0.4, 7, 3), shiny);
  m.part('coral', (t) => pipe(t, [v(0, 0.265, -0.1), v(0, 0.25, -0.145)], [0.02, 0.005], 5), satin);
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.038, 0.285, -0.085, 0.012, 1, 4, 3);
    },
    shiny,
  );
  for (const s of [-1, 1]) {
    const wing = () =>
      m.part(
        `${c}-`,
        (t) =>
          pipe(
            t,
            o.up
              ? [v(s * 0.06, 0.17, 0), v(s * 0.2, 0.2, 0.02), v(s * 0.34, 0.17, 0.07)]
              : [v(s * 0.08, 0.17, -0.03), v(s * 0.105, 0.14, 0.05), v(s * 0.05, 0.12, 0.16)],
            [0.035, 0.05, 0.012],
            5,
          ),
        matt,
      );
    if (o.up)
      m.move({ k: 'swing', axis: [0, 0, 1], at: [s * 0.06, 0.17, 0], by: s * 0.75, every: 0.36 }, wing);
    else wing();
  }
  if (o.cap)
    m.part(
      o.cap,
      (t) => {
        drum(t, 0, -0.045, 0.32, 0.37, 0.052, 8, 0.012);
        soft(t, -0.045, 0.045, 0.32, 0.332, -0.14, -0.08, 0.006);
      },
      satin,
    );
}

/**
 * Air mail. Three pigeons hold up each end of a rowing boat, and each three has a mat to be whistled for from: one
 * whistle, and one end goes up; two, and she flies.
 */
export const flight = piece({
  id: 'in_r203_6_flight',
  name: 'Air mail',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('one'), a: skin('tomato', 'One mat'), b: skin('sunflower', 'The other mat') },
  build(o, m) {
    const [L, Y, W] = [2.3, 0.2, 0.95];
    const n = m.toys.length;
    const [a, b] = ([1, -1] as const).map((s) =>
      m.toy(
        {
          name: s > 0 ? 'whistle for the front three' : 'whistle for the back three',
          kind: 'once',
          secs: 8,
          sound: 'tweet',
          note: s > 0 ? 0 : 4,
          tread: true,
          says:
            s > 0
              ? [
                  'Her nose goes up. The post slides down.',
                  'Three pigeons can lift half a boat.',
                  'It wants a friend at the other end.',
                ]
              : [
                  'Bottom up! That’s how you empty her.',
                  'Half of the air mail.',
                  'The other three are waiting for somebody to whistle.',
                ],
        },
        () => mat(m, s * 0.78, -1.02, s > 0 ? o.a : o.b, { r: 0.33, n: 20 }),
      ),
    ) as [number, number];
    const up = (s: 1 | -1, inner: () => void) =>
      m.move({ k: 'open', way: [0, 0.42, 0], time: 0.8 }, () =>
        m.move({ k: 'open', axis: [0, 0, 1], at: [0, Y + 0.3, 0], by: s * 0.27, time: 0.8 }, inner),
      );
    m.of(
      n,
      () =>
        up(1, () =>
          m.of(
            n + 1,
            () =>
              up(-1, () =>
                m.at({ at: [0, Y, 0] }, () => {
                  m.at({ deg: 90 }, () => hull(m, L, W, 0.5, o.skin, 'larch'));
                  // The captain, and the post.
                  m.at({ at: [-0.42, 0.14, 0], deg: 90, scale: 1.25 }, () => {
                    teddy(m);
                    m.part('navy', (t) => drum(t, 0, 0, 0.45, 0.52, 0.1, 10, 0.02), satin);
                  });
                  m.part(
                    'linen',
                    (t) => {
                      ball(t, 0.12, 0.34, 0.08, 0.24, 1, 9, 6);
                      ball(t, 0.52, 0.3, -0.06, 0.2, 1, 8, 5);
                    },
                    matt,
                  );
                  m.part(
                    'tomato',
                    (t) => {
                      drum(t, 0.12, 0.08, 0.54, 0.58, 0.09, 8, 0.01);
                      drum(t, 0.52, -0.06, 0.47, 0.51, 0.08, 8, 0.01);
                    },
                    matt,
                  );
                  // Striped along her side, as every letter by air is.
                  m.part(
                    'snow',
                    (t) => {
                      for (let i = 0; i < 4; i++)
                        soft(
                          t,
                          -0.78 + i * 0.4,
                          -0.62 + i * 0.4,
                          0.2,
                          0.34,
                          -W / 2 - 0.03,
                          -W / 2 + 0.06,
                          0.02,
                        );
                    },
                    satin,
                  );
                  for (const s of [1, -1] as const)
                    m.of(s > 0 ? n : n + 1, () => {
                      ([0, 1, 2] as const).forEach((i) => {
                        const [x, z] = [s * (0.72 + (i % 2) * 0.27), (i - 1) * 0.36];
                        // (They sit on her rim till they are wanted, and pull.)
                        m.move({ k: 'open', way: [s * 0.1, 0.62 + (i % 2) * 0.16, 0], time: 0.5 }, () =>
                          m.at({ at: [x, 0.52, z], deg: s * 90 + (i - 1) * 25 }, () =>
                            coo(m, {
                              c: ['steel', 'mist', 'steel'][i]!,
                              up: true,
                              ...(i === 1 ? { cap: 'tomato' } : {}),
                            }),
                          ),
                        );
                        m.move({ k: 'show', at: [x, 0.5, z] }, () =>
                          m.part(
                            'linen-',
                            (t) => pipe(t, [v(x, 0.48, z), v(x + s * 0.1, 1.2 + (i % 2) * 0.16, z)], 0.01, 4),
                            flat,
                          ),
                        );
                      });
                    });
                }),
              ),
            true,
          ),
        ),
      true,
    );
    // What she stands on, in port.
    m.part(
      'wood',
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, s * 0.55 - 0.05, s * 0.55 + 0.05, 0.12, 0.27, -0.42, 0.42, 0.02);
          for (const z of [-0.34, 0.34])
            soft(t, s * 0.55 - 0.05, s * 0.55 + 0.05, 0, 0.14, z - 0.06, z + 0.06, 0.02);
        }
      },
      satin,
    );
    m.pair(
      a,
      b,
      {
        at: [0, 0.9, 0],
        after: 0.9,
        then: [
          ['toot', 0.9],
          ['cheer', 1.4],
        ],
        says: [
          'Up, up and… mind the beam!',
          'Air mail. First class. Bring a jumper.',
          'It’s a rowing boat, and nobody is rowing.',
          'Next stop: next door.',
        ],
      },
      () => {
        // She has got as far as the clouds.
        for (const [k, x, y, z, r] of [
          [0, -0.95, 0.42, -0.35, 0.2],
          [1, 0.85, 0.34, -0.3, 0.24],
          [2, -0.1, 0.24, -0.38, 0.22],
        ] as const)
          m.move({ k: 'bob', way: [0.12, 0.05, 0], every: 2.4 + k * 0.5 }, () =>
            m.part(
              'snow',
              (t) => {
                ball(t, x, y, z, r, 0.75, 9, 5);
                ball(t, x + r, y - 0.03, z + 0.04, r * 0.75, 0.75, 8, 4);
                ball(t, x - r, y - 0.04, z + 0.04, r * 0.7, 0.75, 8, 4);
              },
              { casts: false, gloss: 0, glow: 0.25 },
            ),
          );
      },
    );
    m.solid(-L / 2, L / 2, -0.42, 0.42, 0.75);
  },
});

/** Post for everybody: pigeonholes, up to the roof. One of those who wanted the job isn't a pigeon. */
const HOLES = [
  ['tomato', 'marigold', 'sunflower', 'leaf', 'lagoon', 'dusk'],
  ['fuchsia', 'coral', 'lagoon', 'sunflower', 'tomato', 'leaf'],
] as const;
export const loft = piece({
  id: 'in_r203_6_loft',
  name: 'Pigeonholes',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { skin: skin('snow', 'Wood') },
  build(o, m) {
    // (Highest at +x, where the roof is.)
    const HIGH = [7, 6, 6, 5, 4, 4, 3];
    const [w, h, y0, d] = [0.44, 0.4, 0.42, 0.34];
    const x0 = (HIGH.length * w) / 2;
    const at = (i: number, k: number): [number, number] => [x0 - (i + 0.5) * w, y0 + k * h];
    m.part(
      o.skin,
      (t) => {
        HIGH.forEach((n, i) => {
          const [x] = at(i, 0);
          const tall = Math.max(n, HIGH[i - 1] ?? n);
          soft(t, x + w / 2 - 0.02, x + w / 2 + 0.02, y0 - 0.02, y0 + tall * h + 0.02, -d, 0, 0.008);
          for (let k = 0; k <= n; k++)
            box(
              t,
              x - w / 2,
              x + w / 2,
              y0 + k * h - 0.018,
              y0 + k * h + 0.018,
              -d,
              0,
              k ? ['x+', 'x-'] : ['x+', 'x-'],
            );
        });
        const [x] = at(HIGH.length - 1, 0);
        soft(t, x - w / 2 - 0.02, x - w / 2 + 0.02, y0 - 0.02, y0 + HIGH.at(-1)! * h + 0.02, -d, 0, 0.008);
        // (Its feet.)
        for (const i of [0, 3, 6]) {
          const [q] = at(i, 0);
          for (const z of [-d + 0.05, -0.06])
            soft(t, q - 0.035, q + 0.035, 0, y0, z - 0.035, z + 0.035, 0.01);
        }
      },
      satin,
    );
    const goose: [number, number] = [2, 1];
    const homes: readonly (readonly [number, number, string?])[] = [
      [0, 2, 'navy'],
      [1, 4],
      [3, 3, 'tomato'],
      [4, 0],
      [5, 2, 'navy'],
    ];
    HIGH.forEach((n, i) => {
      for (let k = 0; k < n; k++) {
        const [x, y] = at(i, k);
        const c = HOLES[k % 2]![(i + k * 2) % 6]!;
        m.part(
          c,
          (t) => {
            facing(
              t,
              [
                v(x - w / 2, y, -0.02),
                v(x + w / 2, y, -0.02),
                v(x + w / 2, y + h, -0.02),
                v(x - w / 2, y + h, -0.02),
              ],
              [0, 0, -1],
            );
            for (const s of [-1, 1])
              facing(
                t,
                [
                  v(x + s * (w / 2 - 0.021), y, -d),
                  v(x + s * (w / 2 - 0.021), y, 0),
                  v(x + s * (w / 2 - 0.021), y + h, 0),
                  v(x + s * (w / 2 - 0.021), y + h, -d),
                ],
                [-s, 0, 0],
              );
          },
          { crease: 0, gloss: 0.1, casts: false },
        );
        // Letters, in those with nobody in.
        if (
          (i === goose[0] && k === goose[1]) ||
          homes.some(([a, b]) => a === i && b === k) ||
          (i * 3 + k * 5) % 4 > 1
        )
          continue;
        for (const [j, q] of ['cream2', 'icing', 'powder'].entries())
          if ((i + k + j) % 3)
            m.part(
              q,
              (t) =>
                box(
                  t,
                  x - 0.14 + j * 0.09,
                  x - 0.115 + j * 0.09,
                  y + 0.02,
                  y + 0.24 + ((i + j) % 3) * 0.03,
                  -d + 0.04,
                  -0.05,
                  ['y-'],
                ),
              flat,
            );
      }
    });
    m.toy(
      {
        name: 'pigeon post',
        kind: 'once',
        secs: 5,
        sound: 'tweet',
        then: [
          ['tweet', 0.5, 3],
          ['tweet', 1, 5],
          ['tweet', 1.5, 8],
        ],
        says: [
          '“Coo.” That means: sign here.',
          'A postcard! “Wish you were here.” You are.',
          'Letters go in at the bottom and come out as pigeons.',
        ],
      },
      () => {
        homes.forEach(([i, k, cap], j) => {
          const [x, y] = at(i, k);
          m.cue({ after: j * 0.3, lasts: 4 - j * 0.3 }, () =>
            m.move({ k: 'open', way: [0, 0.03, -0.24], time: 0.18 }, () =>
              m.move({ k: 'swing', axis: [1, 0, 0], at: [x, y, -0.18], by: 0.12, every: 0.5 }, () =>
                m.at({ at: [x, y + 0.02, -0.17] }, () => {
                  coo(m, { c: j % 2 ? 'mist' : 'steel', ...(cap ? { cap } : {}) });
                  m.part('cream2', (t) => box(t, -0.07, 0.07, 0.2, 0.29, -0.165, -0.157), flat);
                }),
              ),
            ),
          );
        });
      },
    );
    m.toy(
      {
        name: 'goose in a pigeonhole',
        kind: 'once',
        secs: 4,
        sound: 'honk',
        then: [['honk', 1.6, -3]],
        says: [
          'She said she was a pigeon. They were too polite to ask.',
          'She went in on Tuesday. She’s staying in.',
          '“HONK.” That means: coo.',
        ],
      },
      () => {
        const [x, y] = at(...goose);
        m.part('snow', (t) => ball(t, x, y + 0.2, -d + 0.08, 0.2, 0.92, 10, 6), matt);
        m.move({ k: 'swing', axis: [0, 0, 1], at: [x, y + 0.2, -d], by: 0.35, every: 0.8 }, () => {
          m.part(
            'snow',
            (t) => {
              pipe(
                t,
                bend([x, y + 0.24, -d - 0.04], [x, y + 0.26, -d - 0.3], [x, y + 0.6, -d - 0.22], 5),
                [0.09, 0.065, 0.055, 0.05, 0.05],
                7,
              );
              ball(t, x, y + 0.62, -d - 0.23, 0.075, 0.95, 8, 5);
            },
            matt,
          );
          m.part(
            'marigold',
            (t) => pipe(t, [v(x, y + 0.62, -d - 0.29), v(x, y + 0.59, -d - 0.42)], [0.045, 0.02], 6),
            satin,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, x + s * 0.045, y + 0.65, -d - 0.28, 0.014, 1, 5, 3);
            },
            shiny,
          );
          m.part(
            'navy',
            (t) => {
              drum(t, x, -d - 0.23, y + 0.68, y + 0.74, 0.07, 9, 0.012);
              soft(t, x - 0.055, x + 0.055, y + 0.68, y + 0.695, -d - 0.35, -d - 0.27, 0.006);
            },
            satin,
          );
        });
      },
    );
    m.solid(-x0, x0, -d, 0, 1.6);
    m.place([0.6, 0, -d - 0.5], 'work', 'stand', 180);
  },
});

/** Somebody has posted a tortoise. It is quicker if he walks. */
export const parcel = piece({
  id: 'in_r203_6_parcel',
  name: 'Parcel with legs',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { ribbon: skin('tomato', 'String') },
  build(o, m) {
    m.toy(
      {
        name: 'parcel',
        kind: 'once',
        secs: 6,
        sound: 'scratch',
        says: [
          'This one delivers itself. It’ll be there by June.',
          'THIS WAY UP, it says. He agrees.',
          'Contents: one tortoise. Handle with lettuce.',
        ],
      },
      () => {
        m.cue({ after: 0.4, lasts: 5 }, () =>
          m.move({ k: 'open', way: [0, 0.09, 0], time: 0.4 }, () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.2, 0], by: 0.07, every: 0.7 }, () => {
              m.part('honey-', (t) => soft(t, -0.3, 0.3, 0.01, 0.38, -0.22, 0.22, 0.02), matt);
              m.part(
                o.ribbon,
                (t) => {
                  soft(t, -0.03, 0.03, 0, 0.392, -0.232, 0.232, 0.01);
                  soft(t, -0.312, 0.312, 0, 0.392, -0.03, 0.03, 0.01);
                  for (const s of [-1, 1])
                    pipe(t, bend([0, 0.39, 0], [s * 0.14, 0.54, 0], [s * 0.13, 0.4, 0], 4), 0.018, 5);
                },
                satin,
              );
              // Its stamps, and an arrow.
              m.part('snow', (t) => soft(t, 0.12, 0.25, 0.22, 0.35, -0.235, -0.215, 0.004), flat);
              m.part('leaf', (t) => soft(t, 0.14, 0.23, 0.24, 0.33, -0.24, -0.22, 0.004), flat);
              m.part(
                'ink',
                (t) => {
                  box(t, -0.19, -0.16, 0.08, 0.22, -0.228, -0.224);
                  facing(
                    t,
                    [v(-0.245, 0.21, -0.228), v(-0.105, 0.21, -0.228), v(-0.175, 0.31, -0.228)],
                    [0, 0, -1],
                  );
                },
                flat,
              );
            }),
          ),
        );
        // Who is in it.
        show(m, [0.2, 0.08, 0], () => {
          m.part(
            'moss',
            (t) => {
              for (const x of [-0.2, 0.2])
                for (const z of [-0.15, 0.15]) ball(t, x, 0.06, z, 0.065, 1.1, 7, 4);
              pipe(t, bend([0.26, 0.12, 0], [0.4, 0.1, 0], [0.45, 0.24, 0], 4), [0.06, 0.055, 0.05], 7);
              ball(t, 0.47, 0.27, 0, 0.075, 0.95, 8, 5);
              pipe(t, [v(-0.28, 0.12, 0), v(-0.4, 0.07, 0)], [0.035, 0.008], 5);
            },
            matt,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, 0.51, 0.3, s * 0.05, 0.014, 1, 5, 3);
            },
            shiny,
          );
          m.part('lettuce', (t) => ball(t, 0.56, 0.24, 0, 0.05, 0.5, 6, 3), matt);
        });
      },
    );
    m.solidRound(0, 0, 0.3, 0.4);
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
    wall: 'lagoon',
    floor: 'honey',
    floor2: 'birch',
    trim: 'snow',
    wood: 'oak',
    one: 'tomato',
    two: 'marigold',
    three: 'navy',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 0.35, w: 1.1, h: 2.3, top: 'arch', c: 'tomato' },
    { kind: 'window', wall: 'front', along: -2.4, w: 1.6, h: 1.3 },
    { kind: 'window', wall: 'back', along: -0.35, w: 1.4, h: 1.2, up: 1.15, bars: 'cross' },
    { kind: 'window', wall: 'back', along: 0, w: 0.95, h: 0.95, up: 2.85, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 'left', along: -1.25, w: 1.2, h: 1, up: 1.1, bars: 'middle' },
  ],
  pieces: [
    {
      p: 'in_r203_6_beams',
      at: [0, 0, 0],
      o: { w: 9.2, d: 6.2, foot: 1.7, skin: 'cream', lining: 'tomato' },
    },
    { p: 'in_r203_6_chimney', at: [1.95, 0, 2.05] },
    { p: 'in_r203_6_loft', wall: ['back', 2.62] },
    { p: 'in_r203_6_flight', at: [-0.55, 0, -0.05], o: { skin: 'navy', a: 'tomato', b: 'lagoon' } },
    { p: 'in_r203_6_pigeon', wall: ['back', -0.35, 1.15] },
    { p: 'in_r203_6_parcel', at: [1.05, 0, 0.75], deg: -20 },
    { p: 'in_counter', wall: ['left', -1.35], o: { w: 1.8, skin: 'one', has: 'both' } },
    { nook: 'table', at: [2.35, 0, -1.8] },
    { p: 'in_pendant', at: [2.35, 0, -1.8], o: { kind: 'cone', drop: 2, skin: 'two', power: 1.2 } },
    { p: 'in_bed', wall: ['right', 0.15], o: { quilt: 'navy', pattern: 'stripes', head: 'square' } },
    { nook: 'bed', wall: ['right', 1.75] },
    { nook: 'fond', at: [3.35, 0, 1.2], deg: -15 },
    { nook: 'pet', at: [-2.1, 0, -1.75], deg: 20 },
    { p: 'in_doormat', at: [0.35, 0, -2.7] },
  ],
};
export default room;
