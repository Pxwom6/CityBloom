import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  outward,
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  star,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { cup } from '../../../kit/shelves/insideHome';
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  TAU,
  SIDES,
  egg,
  plate,
  appears,
  someone,
  smile,
  around,
  disc,
  splat,
  eyes,
  townie,
} from './_works-three';

/** The toothpaste works: one tube, one very steady hand, and somebody with a great many teeth to try it on. */

/** Three round-headed bumps, two stripes: a rope of paste along x from `x0` to `x1`, its stripes from `from` on. */
function paste(m: RoomMaker, x0: number, x1: number, y: number, z: number, r: number, from: number): void {
  const wave = (x: number) => sin(x * 3.1) * 0.05;
  const line = (a: number, b: number, k: number, up: number, out: number): V3[] =>
    Array.from({ length: k + 1 }, (_, i) => {
      const x = a + ((b - a) * i) / k;
      return v(x, y + up + wave(x), z + out);
    });
  const n = Math.max(4, Math.round((x1 - x0) / 0.28));
  m.part('paper', (t) => pipe(t, line(x0, x1, n, 0, 0), r, 12), { gloss: 0.9 });
  const k = Math.max(3, Math.round((x1 - from) / 0.28));
  m.part('tomato', (t) => pipe(t, line(from, x1, k, r * 0.74, -r * 0.52), r * 0.3, 7), { gloss: 0.9 });
  m.part('pool', (t) => pipe(t, line(from + 0.7, x1, k, r * 0.02, -r * 0.88), r * 0.26, 7), { gloss: 0.9 });
}

/** The tube, as long as a lorry, on its bench; what comes out goes by the painter and on to a brush. */
export const tube = piece({
  id: 'in_i212_2_tube',
  name: 'The tube',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Along the wall', 10.6, 8, 12, 0.1),
    skin: skin('blue'),
    bench: skin('mist', 'The bench'),
  },
  build(o, m) {
    const w = o.w;
    const [x0, neck] = [-w / 2 + 0.1, -w / 2 + 4.3];
    const [y, z] = [1.38, 0.1];
    m.part(
      o.bench,
      (t) => {
        soft(t, -w / 2, w / 2, 0.62, 0.74, -0.62, 0.72, 0.04);
        for (let i = 0; i < 6; i++)
          for (const k of [-0.46, 0.56])
            soft(
              t,
              -w / 2 + 0.2 + (i * (w - 0.4)) / 5 - 0.07,
              -w / 2 + 0.2 + (i * (w - 0.4)) / 5 + 0.07,
              0,
              0.64,
              k - 0.07,
              k + 0.07,
              0.02,
              true,
            );
      },
      satin,
    );
    m.solid(-w / 2, w / 2, -0.62, 0.72, 1.9);
    // Flat at the crimped end, round at the neck.
    const rows = [
      [0, 0.62, 0.07],
      [0.35, 0.62, 0.1],
      [1.2, 0.62, 0.34],
      [2.2, 0.6, 0.55],
      [3.3, 0.58, 0.6],
      [3.7, 0.52, 0.53],
      [3.95, 0.3, 0.3],
      [4.0, 0.22, 0.22],
    ] as const;
    const N = 16;
    const at = (r: (typeof rows)[number], i: number): V3 => {
      const a = (i / N) * TAU;
      return v(x0 + r[0], y - 0.6 + 0.04 + r[2] + sin(a) * r[2], z + cos(a) * r[1]);
    };
    const wrap = (t: Tris, from: number, to: number, grow = 0) => {
      for (let j = from; j < to; j++)
        for (let i = 0; i < N; i++) {
          const q = [at(rows[j]!, i), at(rows[j + 1]!, i), at(rows[j + 1]!, i + 1), at(rows[j]!, i + 1)];
          const mid = (rows[j]![2] + rows[j + 1]![2]) / 2;
          const a = ((i + 0.5) / N) * TAU;
          const d: V3 = [j > 4 ? 0.8 : -0.1, sin(a), cos(a)];
          facing(t, grow ? q.map((e) => v(e[0], e[1] + d[1] * grow, e[2] + d[2] * grow)) : q, d);
          if (mid < 0) return;
        }
    };
    m.part(
      'paper',
      (t) => {
        wrap(t, 0, 2);
        wrap(t, 4, 7);
      },
      { gloss: 0.9 },
    );
    m.part(o.skin, (t) => wrap(t, 2, 4), { gloss: 0.9 });
    m.part(
      'paper',
      (t) => soft(t, x0 - 0.12, x0 + 0.16, y - 0.55, y - 0.37, z - 0.68, z + 0.68, 0.03),
      satin,
    );
    m.part(
      'tomato',
      (t) =>
        pipe(
          t,
          bend(
            [x0 + 2.35, y + 0.55, z - 0.32],
            [x0 + 2.8, y + 0.02, z - 0.92],
            [x0 + 3.25, y + 0.6, z - 0.32],
            8,
          ),
          0.05,
          5,
        ),
      shiny,
    );
    m.part(
      'sunflower',
      (t) => pipe(t, [v(neck - 0.32, y - 0.32, z), v(neck + 0.05, y - 0.32, z)], 0.24, 14),
      shiny,
    );
    m.at({ at: [neck + 0.55, 0.74, z - 0.35], deg: 30 }, () => {
      m.part(
        'sunflower',
        (t) => lathe(t, [p(0, 0), p(0.24, 0), p(0.27, 0.32), p(0.21, 0.36), p(0.19, 0.1), p(0, 0.1)], 12),
        shiny,
      );
    });
    m.at({}, () => paste(m, neck, w / 2 - 0.45, y - 0.36, z + 0.05, 0.2, neck + 1.35));
    m.toy(
      {
        name: 'tube',
        kind: 'once',
        secs: 2.6,
        sound: 'glug',
        says: [
          'From the bottom, please. Always from the bottom.',
          'Somebody has squeezed it in the middle. We know who.',
          'There’s always a bit left.',
        ],
      },
      () => {
        // The roller goes along it, and the end of the paste gets fat.
        m.move({ k: 'bob', way: [1.15, 0.42, 0], every: 2.6 }, () => {
          m.part(
            'chrome',
            (t) => pipe(t, [v(x0 + 0.62, y - 0.18, z - 0.85), v(x0 + 0.62, y - 0.18, z + 0.8)], 0.17, 12),
            shiny,
          );
          m.part(
            'tomato',
            (t) => {
              pipe(
                t,
                [
                  v(x0 + 0.62, y - 0.18, z - 0.85),
                  v(x0 + 0.62, y - 0.18, z - 1.0),
                  v(x0 + 0.82, y + 0.12, z - 1.0),
                  v(x0 + 0.82, y + 0.12, z - 1.2),
                ],
                0.05,
                6,
              );
            },
            shiny,
          );
        });
        const e = w / 2 - 0.45;
        const curl = (r: number, y0: number, c: string) =>
          m.part(c, (t) => hoop(t, e, y0, z + 0.05, r, 0.14, 14, 7), { gloss: 0.9 });
        curl(0.24, 1.0, 'paper');
        curl(0.17, 1.2, 'tomato');
        curl(0.09, 1.36, 'paper');
        m.part('pool', (t) => lathe(t, [p(0.1, 1.42), p(0, 1.68)], 9, e, z + 0.05), { gloss: 0.9 });
        appears(m, [e, 0.9, z], () => {
          m.part('paper', (t) => ball(t, e, 1.75, z + 0.05, 0.3, 0.7, 12, 7), { gloss: 0.9 });
          m.part('tomato', (t) => ball(t, e, 1.95, z + 0.05, 0.2, 0.75, 11, 6), { gloss: 0.9 });
          m.part('pool', (t) => lathe(t, [p(0.13, 2.05), p(0, 2.38)], 9, e, z + 0.05), { gloss: 0.9 });
        });
      },
    );
    m.place([w * 0.33, 0, -1.05], 'work', 'work', 180);
  },
});

/** Where the stripe goes in: by hand. He has not sneezed since he began. */
export const painter = piece({
  id: 'in_i212_2_painter',
  name: 'The steady hand',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { reach: size('How long a brush', 2.1, 1, 3, 0.05) },
  build(o, m) {
    m.part(
      'walnut',
      (t) => {
        for (const x of SIDES)
          for (const z of SIDES) pipe(t, [v(x * 0.32, 0, z * 0.32), v(x * 0.22, 0.82, z * 0.2)], 0.045, 6);
        drum(t, 0, 0, 0.8, 0.9, 0.34, 16, 0.02);
        hoop(t, 0, 0.36, 0, 0.36, 0.025, 14, 4);
      },
      satin,
    );
    m.solidRound(0, 0, 0.4, 1.6);
    m.toy(
      {
        name: 'very steady hand',
        kind: 'once',
        secs: 3,
        sound: 'scratch',
        says: [
          'Shhh.',
          'He breathes out on Sundays.',
          'Forty years, one stripe.',
          'Don’t say “boo”. Somebody said “boo” in 1994. That’s where checks come from.',
        ],
      },
      () => {
        // (He sits with his back to us and his face half round: a grown man, a beret, a brush as long as a boat.)
        m.at({ at: [0, 0.46, 0], deg: 180 }, () =>
          someone(m, townie(1, 'apron'), {
            armR: [88, 0],
            armL: [70, 14],
            legL: [80, 6],
            legR: [80, -6],
            head: [-6, 0],
          }),
        );
        m.at({ at: [0.24, 1.3, 0.28] }, () => {
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.03, every: 1.5 }, () => {
            m.part(
              'birch',
              (t) => pipe(t, [v(0, 0.03, -0.35), v(0, 0.06, o.reach - 0.35)], [0.02, 0.036], 6),
              satin,
            );
            m.part(
              'chrome',
              (t) => pipe(t, [v(0, 0.06, o.reach - 0.36), v(0, 0.06, o.reach - 0.2)], 0.05, 7),
              shiny,
            );
            m.part(
              'tomato',
              (t) =>
                pipe(
                  t,
                  [v(0, 0.06, o.reach - 0.2), v(0, 0.05, o.reach - 0.06), v(0, 0.03, o.reach + 0.06)],
                  [0.055, 0.06, 0.012],
                  7,
                ),
              shiny,
            );
          });
        });
      },
    );
    // His paint, and a tea that he has not dared to pick up.
    m.at({ at: [0.62, 0, -0.15] }, () => {
      m.part(
        'chrome',
        (t) => lathe(t, [p(0, 0), p(0.17, 0), p(0.18, 0.3), p(0.155, 0.3), p(0.15, 0.24)], 14),
        shiny,
      );
      m.part(
        'tomato',
        (t) => {
          disc(t, 0, 0.25, 0, 0.155, 12);
          splat(t, 0.1, 0.012, -0.25, 0.16, 4, 16);
        },
        { ...flat, gloss: 1 },
      );
    });
    m.at({ at: [-0.6, 0, -0.1], scale: 1.8 }, () => cup(m, 0, 0, 0, 'teal'));
  },
});

/** The testing chair, and who is in it: he has eighty of them, and he likes it. */
export const crocodile = piece({
  id: 'in_i212_2_crocodile',
  name: 'Crocodile, enjoying',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1.25, 0.8, 1.7, 0.05), skin: skin('leaf'), chair: skin('snow', 'The chair') },
  build(o, m) {
    const c = o.skin;
    m.at({ scale: o.s }, () => {
      m.part(
        'chrome',
        (t) => {
          drum(t, 0, 0.1, 0, 0.09, 0.5, 20, 0.03);
          pipe(t, [v(0, 0.08, 0.1), v(0, 0.5, 0.1)], 0.13, 12);
        },
        shiny,
      );
      m.part(
        o.chair,
        (t) => {
          soft(t, -0.4, 0.4, 0.46, 0.64, -0.5, 0.45, 0.07);
          for (const s of SIDES) soft(t, s * 0.5 - 0.07, s * 0.5 + 0.07, 0.74, 0.84, -0.4, 0.3, 0.04);
        },
        satin,
      );
      m.at({ at: [0, 0.6, 0.42], lean: 24 }, () =>
        m.part(o.chair, (t) => soft(t, -0.38, 0.38, 0, 1.02, -0.09, 0.09, 0.07), satin),
      );
      m.solid(-0.62, 0.62, -0.75, 0.75, 1.8);
      m.toy(
        {
          name: 'crocodile',
          kind: 'once',
          secs: 3.6,
          sound: 'scratch',
          says: [
            'Aaaaaaah.',
            'He has eighty. We do four a day, and then it’s time to start again.',
            'A little to the left. Oh yes.',
            'Same time tomorrow? He nods. Everybody ducks.',
          ],
        },
        () => {
          m.part(
            c,
            (t) => {
              egg(t, 0, 0.92, 0.22, 0.36, 0.42, 0.3, 12, 8);
              for (const s of SIDES) {
                pipe(
                  t,
                  [v(s * 0.2, 0.74, 0.0), v(s * 0.25, 0.78, -0.42), v(s * 0.25, 0.68, -0.66)],
                  [0.14, 0.12, 0.1],
                  8,
                );
                egg(t, s * 0.25, 0.7, -0.76, 0.11, 0.08, 0.16, 8, 5);
                pipe(
                  t,
                  bend([s * 0.28, 1.14, 0.14], [s * 0.56, 1.02, 0.06], [s * 0.5, 0.88, -0.2], 4),
                  [0.085, 0.08, 0.07, 0.08],
                  7,
                );
              }
              // The tail, over the side and along the floor.
              pipe(
                t,
                through3([
                  v(-0.2, 0.7, 0.35),
                  v(-0.72, 0.58, 0.42),
                  v(-0.98, 0.18, 0.2),
                  v(-1.05, 0.1, -0.35),
                  v(-0.72, 0.07, -0.8),
                ]),
                [0.19, 0.18, 0.17, 0.16, 0.15, 0.14, 0.13, 0.12, 0.1, 0.09, 0.07, 0.05, 0.02],
                8,
              );
              egg(t, 0, 1.34, 0.36, 0.27, 0.24, 0.26, 12, 7);
            },
            { gloss: 0.4 },
          );
          m.part('butter', (t) => egg(t, 0, 0.9, 0.06, 0.27, 0.35, 0.2, 11, 7), { gloss: 0.3 });
          const jaw = (up: boolean) => {
            m.part(
              c,
              (t) => {
                const top: P2[] = [
                  p(-0.24, 0),
                  p(0.24, 0),
                  p(0.2, 0.62),
                  p(0.14, 0.78),
                  p(-0.14, 0.78),
                  p(-0.2, 0.62),
                ];
                const q: Tris = [];
                board(q, top, 0, 0.13, 0.03);
                outward(t, (r) => {
                  for (let i = 0; i < q.length; i += 3)
                    r.push(q[i]!, up ? 0.13 - q[i + 2]! : q[i + 2]! - 0.13, -q[i + 1]!);
                });
                if (up)
                  for (const s of SIDES) {
                    ball(t, s * 0.13, 0.17, 0.0, 0.1, 1, 8, 5);
                    ball(t, s * 0.07, 0.13, -0.72, 0.05, 0.8, 7, 4);
                  }
              },
              { gloss: 0.4, crease: 40 },
            );
            m.part(
              'jam',
              (t) =>
                facing(
                  t,
                  [
                    v(-0.19, up ? -0.004 : 0.004, -0.04),
                    v(0.19, up ? -0.004 : 0.004, -0.04),
                    v(0.14, up ? -0.004 : 0.004, -0.7),
                    v(-0.14, up ? -0.004 : 0.004, -0.7),
                  ],
                  [0, up ? -1 : 1, 0],
                ),
              flat,
            );
            m.part(
              'paper',
              (t) => {
                const d = up ? -1 : 1;
                for (let i = 0; i < 6; i++)
                  for (const s of SIDES)
                    tooth(t, s * (0.2 - i * 0.012), 0, -0.1 - i * 0.115, 0.045, d * 0.12);
                for (const x of [-0.06, 0.06]) tooth(t, x, 0, -0.74, 0.04, d * 0.11);
              },
              shiny,
            );
          };
          m.at({ at: [0, 1.28, 0.22], lean: 14 }, () => jaw(false));
          m.at({ at: [0, 1.28, 0.22], lean: 14 }, () =>
            m.part('flamingo', (t) => egg(t, 0, 0.02, -0.34, 0.1, 0.05, 0.28, 9, 5), shiny),
          );
          m.at({ at: [0, 1.42, 0.24], lean: 52 }, () => {
            jaw(true);
            eyes(m, 0, 0.23, -0.04, 0.13, 0.062, c);
          });
          // The brush: by itself, and very thorough.
          m.move({ k: 'bob', way: [0.24, 0.02, 0.04], every: 0.42 }, () => {
            m.part(
              'two',
              (t) =>
                pipe(
                  t,
                  [v(-0.12, 1.64, -0.38), v(0.62, 1.8, -0.5), v(1.0, 1.72, -0.5)],
                  [0.045, 0.05, 0.06],
                  7,
                ),
              shiny,
            );
            m.part('pool', (t) => soft(t, -0.22, 0.1, 1.5, 1.62, -0.44, -0.32, 0.03), matt);
          });
          for (let i = 0; i < 5; i++)
            m.move(
              { k: 'flicker', at: [-0.2 + i * 0.1, 1.44, -0.4], by: 0, rate: 0.7 + i * 0.13, rise: 0.4 },
              () =>
                m.part(
                  'paper',
                  (t) =>
                    ball(t, -0.2 + i * 0.1, 1.44, -0.4 + (i % 2) * 0.12, 0.06 + (i % 3) * 0.015, 1, 8, 5),
                  shiny,
                ),
            );
        },
      );
      m.part('two', (t) => soft(t, -0.22, 0.22, 0.78, 1.14, -0.16, -0.11, 0.02), matt);
    });
    m.place([1.35 * o.s, 0, -0.2], 'work', 'work', 80);
  },
});
const tooth = (t: Tris, x: number, y: number, z: number, r: number, h: number): void => {
  const at = [v(x - r, y, z - r), v(x + r, y, z - r), v(x + r, y, z + r), v(x - r, y, z + r)];
  at.forEach((a, i) => {
    const b = at[(i + 1) % 4]!;
    facing(t, [a, b, v(x, y + h, z)], [a[0] + b[0] - 2 * x, 0, a[2] + b[2] - 2 * z]);
  });
};
/** Twelve steps through five points, near enough smooth. */
function through3(q: readonly V3[]): V3[] {
  const out: V3[] = [];
  for (let i = 0; i + 1 < q.length; i++) {
    const [a, b, c, d] = [q[Math.max(0, i - 1)]!, q[i]!, q[i + 1]!, q[Math.min(q.length - 1, i + 2)]!];
    for (let k = 0; k < 3; k++) {
      const s = k / 3;
      out.push(
        [0, 1, 2].map(
          (u) =>
            0.5 *
            (2 * b[u]! +
              (c[u]! - a[u]!) * s +
              (2 * a[u]! - 5 * b[u]! + 4 * c[u]! - d[u]!) * s * s +
              (3 * b[u]! - a[u]! - 3 * c[u]! + d[u]!) * s * s * s),
        ) as V3,
      );
    }
  }
  out.push(q[q.length - 1]!);
  return out;
}

/** Tooth of the month: polished, crowned, and quite unable to stop smiling. */
export const champion = piece({
  id: 'in_i212_2_champion',
  name: 'Tooth of the month',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.6, 1.6, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part('two', (t) => drum(t, 0, 0, 0, 0.3, 0.5, 20, 0.05, 0.44), satin);
      m.part('gold', (t) => lathe(t, [p(0.485, 0.12), p(0.49, 0.17), p(0.475, 0.22)], 20), shiny);
      m.toy(
        {
          name: 'tooth of the month',
          kind: 'once',
          secs: 2.4,
          sound: 'chime',
          note: 7,
          says: [
            'Ting!',
            'Four months running. The others say it’s the lighting.',
            'No sweets, please. One sweet. No.',
          ],
        },
        () => {
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.35, every: 1.2 }, () => {
            m.part(
              'paper',
              (t) => {
                for (const s of SIDES) {
                  pipe(
                    t,
                    [v(s * 0.17, 0.78, 0), v(s * 0.2, 0.5, 0), v(s * 0.16, 0.29, 0)],
                    [0.17, 0.13, 0.05],
                    10,
                  );
                  egg(t, s * 0.16, 1.1, 0, 0.2, 0.17, 0.24, 11, 7);
                }
                egg(t, 0, 0.92, 0, 0.35, 0.28, 0.27, 13, 8);
              },
              { gloss: 1 },
            );
            eyes(m, 0, 1.0, -0.245, 0.11, 0.055);
            smile(m, 0, 0.88, -0.275, 0.24, 0.018);
            m.part(
              'flamingo',
              (t) => {
                for (const s of SIDES) ball(t, s * 0.22, 0.89, -0.205, 0.045, 0.7, 7, 4);
              },
              flat,
            );
            m.part(
              'gold',
              (t) => {
                for (let i = 0; i < 5; i++) {
                  const a = (i / 5) * TAU;
                  lathe(t, [p(0.055, 1.24), p(0, 1.46)], 5, cos(a) * 0.13, sin(a) * 0.13);
                }
                drum(t, 0, 0, 1.18, 1.3, 0.19, 14, 0.02);
              },
              shiny,
            );
          });
          for (const [x, y, k] of [
            [0.46, 1.3, 0.2],
            [-0.5, 1.05, 0.15],
            [0.42, 0.72, 0.12],
          ] as const)
            appears(m, [x, y, -0.2], () =>
              m.part('neonyellow', (t) => board(t, star(4, k, k * 0.24, x, y), -0.22, 0.02), lit),
            );
        },
      );
    });
  },
});

/** The staff bench: bristles are softer than they look. */
export const brush = piece({
  id: 'in_i212_2_brush',
  name: 'Toothbrush to sit on',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { l: size('Length', 3.4, 2, 5, 0.1), skin: skin('marigold') },
  build(o, m) {
    const l = o.l;
    m.part(
      o.skin,
      (t) => {
        pipe(
          t,
          [v(-l / 2, 0.16, 0), v(-l * 0.2, 0.17, 0), v(l * 0.1, 0.14, 0), v(l * 0.2, 0.14, 0)],
          [0.17, 0.16, 0.1, 0.13],
          10,
        );
        soft(t, l * 0.13, l / 2, 0.02, 0.24, -0.27, 0.27, 0.08);
        soft(t, -l * 0.3, -l * 0.12, 0.27, 0.35, -0.08, 0.08, 0.03);
      },
      shiny,
    );
    const rows = 6;
    for (const [k, c] of ['paper', 'pool'].entries())
      m.part(
        c,
        (t) => {
          for (let i = k; i < rows; i += 2)
            for (const z of [-0.14, 0.0, 0.14]) {
              const x = l * 0.17 + (i * (l * 0.29)) / (rows - 1);
              soft(t, x - 0.065, x + 0.065, 0.22, 0.47 + (i % 2) * 0.02, z - 0.062, z + 0.062, 0.03);
            }
        },
        matt,
      );
    m.solid(-l / 2, l / 2, -0.28, 0.28, 0.5);
    m.place([l * 0.24, 0.5, 0], 'rest', 'sit', 0);
    m.place([l * 0.42, 0.5, 0], 'eat', 'sit', 0);
  },
});

/** A round mirror with bulbs round it, as big as a cart wheel. */
export const mirror = piece({
  id: 'in_i212_2_mirror',
  name: 'Mirror with bulbs',
  shelf: 'lights',
  zero: 'wall',
  params: { r: size('How big', 0.8, 0.4, 1.4, 0.05), power: size('How bright', 1.3, 0.3, 3, 0.1) },
  build(o, m) {
    m.part('marigold', (t) => plate(t, 0, 0, 0, o.r, 0.08, 26), satin);
    m.part('ice', (t) => plate(t, 0, 0, -0.08, o.r * 0.8, 0.02, 26), shiny);
    m.part(
      'paper',
      (t) => {
        for (const [x, w] of [
          [0.12, 0.1],
          [-0.08, 0.04],
        ] as const)
          facing(
            t,
            [
              v((x + 0.3) * o.r, 0.55 * o.r, -0.104),
              v((x + 0.3 - w) * o.r, 0.55 * o.r, -0.104),
              v((x - 0.35 - w) * o.r, -0.5 * o.r, -0.104),
              v((x - 0.35) * o.r, -0.5 * o.r, -0.104),
            ],
            [0, 0, -1],
          );
      },
      flat,
    );
    m.toy(
      {
        name: 'mirror lights',
        sound: 'click',
        dusk: true,
        says: ['Show me your back ones.', 'You’ve a bit of spinach. No, other side.'],
      },
      () => {
        m.part(
          'bulb',
          (t) => around(12, (a, b) => ball(t, a * o.r * 0.9, b * o.r * 0.9, -0.12, 0.06, 1, 8, 5)),
          lit,
        );
        m.lamp([0, 0, -0.7], 'bulb', o.power, 5);
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I212-2',
  name: 'Toothpaste works',
  w: 12.4,
  d: 7.6,
  h: 3.7,
  floor: 'check',
  paper: 'tiles',
  paint: { floor: 'mintice', floor2: 'ivory', wall2: 'ice', two: 'flamingo' },
  says: [
    'Three stripes was the old days. We’ve grown up.',
    'I brush four times a day. It’s the job. Three times it’s him.',
    'He’s never bitten anybody. He’s sneezed.',
    'Mint. Then more mint. That’s the recipe.',
    'Don’t talk to the painter.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -1.2, w: 1.5, h: 2.3, c: 'navy' },
    { kind: 'window', wall: 'back', along: 3.4, w: 1.6, h: 1.1, up: 2.2, bars: 'middle' },
    { kind: 'window', wall: 'back', along: -0.4, w: 1.6, h: 1.1, up: 2.2, bars: 'middle' },
    { kind: 'window', wall: 'back', along: -3.8, w: 1.6, h: 1.1, up: 2.2, bars: 'middle' },
    { kind: 'window', wall: 'left', along: 1.7, w: 1.4, h: 1.2, up: 1.9, bars: 'middle' },
    { kind: 'window', wall: 'front', along: 3.2, w: 1.9, h: 1.5, up: 1 },
    { kind: 'window', wall: 'front', along: -4.4, w: 1.9, h: 1.5, up: 1 },
  ],
  pieces: [
    { p: 'in_i212_2_tube', at: [0.3, 0, 2.95], o: { w: 11 } },
    { p: 'in_i212_2_painter', at: [0.9, 0, 0.75], deg: 0, o: { reach: 2 } },
    { p: 'in_i212_2_crocodile', at: [3.7, 0, -0.2], deg: -12, o: { s: 1.4 } },
    { p: 'in_i212_2_mirror', wall: ['left', -1.2, 2.0], o: { r: 0.85, power: 1.6 } },
    { p: 'in_i212_2_champion', at: [-2.5, 0, 0.45], deg: -10, o: { s: 1.1 } },
    { p: 'in_i212_2_brush', at: [-3.9, 0, -1.75], deg: 12, o: { l: 3.4 } },
    {
      p: 'in_shelves',
      wall: ['right', -0.6],
      o: { w: 2.2, h: 1.2, n: 2, of: 'toothpaste', big: 1.8, skin: 'marigold' },
    },
    { p: 'in_w3_lamp', at: [4.3, 0, 1.5], o: { drop: 0.3, skin: 'marigold', power: 1.8, reach: 5 } },
    { p: 'in_w3_lamp', at: [0.6, 0, 1.5], o: { drop: 0.4, skin: 'marigold', power: 1.7, reach: 5 } },
    { p: 'in_w3_lamp', at: [-2.6, 0, 1.4], o: { drop: 0.4, skin: 'marigold', power: 1.7, reach: 5 } },
    { p: 'in_doormat', at: [-1.2, 0, -3.45], o: { w: 1.4 } },
  ],
};
export default room;
