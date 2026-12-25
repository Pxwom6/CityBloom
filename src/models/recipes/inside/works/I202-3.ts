import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  type V3,
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  pipe,
  sin,
  soft,
  v,
  type P2,
  type Tris,
} from '../../../../inside/shapes';
import {
  appears,
  around,
  bird,
  bod,
  hardHat,
  HAIRS,
  lit,
  mat,
  matt,
  patch,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  SKINTONES,
  slab,
  TAU,
} from './_works-two';
import { looks, person } from '../../../kit/shelves/insideFolk';

/** The cement works: whatever you do, keep walking. Whatever stood still is still here. */

/** The drum: it turns, and it groans, and it has a face, so it knows. */
export const mixer = piece({
  id: 'in_i202_3_mixer',
  name: 'Drum with a tummy ache',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('marigold'), stripe: skin('white', 'Stripes') },
  build(o, m) {
    const n = 22;
    // (Its axle leans: it is drawn upright along y, then laid back.)
    const lie = { at: [0.35, 1.72, 0] as [number, number, number], tip: 62 };
    const prof = [
      [0.35, -1.5],
      [0.78, -1.32],
      [1.12, -0.55],
      [1.12, 0.25],
      [0.72, 1.15],
      [0.5, 1.5],
    ] as const;
    m.part(
      'slate',
      (t) => {
        for (const s of SIDES) {
          soft(t, -1.5, 1.7, 0, 0.32, s * 0.78 - 0.14, s * 0.78 + 0.14, 0.04);
          for (const [x, h] of [
            [-1.05, 1.5],
            [1.35, 0.95],
          ] as const)
            facing2sided(
              t,
              [
                v(x - 0.34, 0.3, s * 0.86),
                v(x + 0.34, 0.3, s * 0.86),
                v(x + 0.16, h, s * 0.86),
                v(x - 0.16, h, s * 0.86),
              ],
              s,
            );
        }
        for (const x of [-1.3, 1.5]) soft(t, x - 0.14, x + 0.14, 0, 0.3, -0.8, 0.8, 0.03);
      },
      satin,
    );
    m.solid(-1.75, 1.85, -1.05, 1.05, 2.4);
    m.toy(
      {
        name: 'drum',
        on: true,
        sound: 'roar',
        says: [
          '(Ooooorrrrrrgh.) It’s only wind. And gravel.',
          'It’s had nothing but stones since Monday. You’d groan.',
          'If it stops, it’s a very big paperweight.',
          'There, there. (Pat, pat.)',
        ],
      },
      () => {
        m.at(lie, () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.14 }, () => {
            for (const c of [0, 1])
              m.part(
                c ? o.stripe : o.skin,
                (t) => {
                  for (let j = 0; j + 1 < prof.length; j++)
                    for (let e = 0; e < 3; e++) {
                      const [a, b] = [prof[j]!, prof[j + 1]!];
                      const [k0, k1] = [e / 3, (e + 1) / 3];
                      const [r0, y0, r1, y1] = [
                        a[0] + (b[0] - a[0]) * k0,
                        a[1] + (b[1] - a[1]) * k0,
                        a[0] + (b[0] - a[0]) * k1,
                        a[1] + (b[1] - a[1]) * k1,
                      ];
                      for (let i = 0; i < n; i++) {
                        // Two stripes that wind up it like a sweet's.
                        const turn = (y: number) => y * 1.15;
                        const q = (r: number, y: number, k: number) =>
                          v(cos((k / n) * TAU + turn(y)) * r, y, sin((k / n) * TAU + turn(y)) * r);
                        if (i % 11 < 3 !== (c === 1)) continue;
                        const mid = ((i + 0.5) / n) * TAU + turn((y0 + y1) / 2);
                        facing(
                          t,
                          [q(r0, y0, i), q(r0, y0, i + 1), q(r1, y1, i + 1), q(r1, y1, i)],
                          [cos(mid) * (y1 - y0), r0 - r1, sin(mid) * (y1 - y0)],
                        );
                      }
                    }
                },
                { gloss: 0.9, crease: 40 },
              );
            m.part(
              'slate',
              (t) => {
                pipe(t, [v(0, -1.62, 0), v(0, -1.48, 0)], 0.36, 16);
                pipe(
                  t,
                  Array.from({ length: 19 }, (_, i) =>
                    v(cos((i / 18) * TAU) * 0.5, 1.5, sin((i / 18) * TAU) * 0.5),
                  ),
                  0.07,
                  6,
                );
              },
              satin,
            );
            m.part(
              'steel',
              (t) =>
                facing(
                  t,
                  Array.from({ length: 14 }, (_, i) =>
                    v(cos((i / 14) * TAU) * 0.46, 1.42, sin((i / 14) * TAU) * 0.46),
                  ),
                  [0, 1, 0],
                ),
              { gloss: 0.7 },
            );
          }),
        );
        // Its face doesn't turn: it is on the front of the frame, and looks poorly.
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.15, 0.7, 0], by: 0.05, every: 2.4 }, () => {
          m.at({ at: [0.15, 0.62, -0.98] }, () => {
            m.part('white', (t) => soft(t, -0.52, 0.52, -0.3, 0.44, -0.1, 0.04, 0.1), shiny);
            m.part(
              'ink',
              (t) => {
                for (const s of SIDES) ball(t, s * 0.2, 0.17, -0.12, 0.065, 1.2, 9, 5);
                for (const s of SIDES) rod(t, v(s * 0.31, 0.3, -0.12), v(s * 0.13, 0.37, -0.12), 0.02, 5);
                pipe(t, bend([-0.17, -0.13, -0.12], [0, 0.02, -0.12], [0.17, -0.13, -0.12], 6), 0.022, 5);
              },
              shiny,
            );
            m.part(
              'icing',
              (t) => {
                for (const s of SIDES) plate(t, s * 0.36, 0.0, -0.1, 0.075, 0.01, 11);
              },
              { casts: false },
            );
          });
        });
        // What comes out: a slow grey tongue of it.
        m.move(
          { k: 'flicker', at: [-1.75, 0.02, 0], by: 0.05, rate: 0.4 },
          () =>
            m.part(
              'steel',
              (t) => {
                pipe(
                  t,
                  [v(-1.0, 2.35, 0), v(-1.35, 2.1, 0), v(-1.62, 1.2, 0), v(-1.72, 0.4, 0), v(-1.76, 0.06, 0)],
                  [0.3, 0.26, 0.17, 0.19, 0.38],
                  11,
                );
                patch(
                  t,
                  Array.from(
                    { length: 16 },
                    (_, i) =>
                      [
                        -1.95 + cos((i / 16) * TAU) * (0.72 + (i % 3) * 0.06),
                        sin((i / 16) * TAU) * (0.68 + (i % 2) * 0.07),
                      ] as P2,
                  ),
                  0.05,
                );
              },
              { gloss: 0.8 },
            ),
          false,
        );
      },
    );
    m.place([0.6, 0, -1.75], 'watch', 'stand', 180);
  },
});
function facing2sided(t: Tris, q: [number, number, number][], s: number): void {
  facing(t, q, [0, 0, s]);
  facing(
    t,
    q.map(([x, y, z]) => v(x, y, z - s * 0.1)),
    [0, 0, -s],
  );
  q.forEach((a, i) => {
    const b = q[(i + 1) % q.length]!;
    facing(
      t,
      [a, b, v(b[0], b[1], b[2] - s * 0.1), v(a[0], a[1], a[2] - s * 0.1)],
      [b[1] - a[1], a[0] - b[0], 0],
    );
  });
}

/** Wet. There is a sign. Look what it says, and then look at your foot. */
export const wet = piece({
  id: 'in_i202_3_wet',
  name: 'Wet square',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 3, 1.5, 5, 0.1), d: size('Depth', 2, 1, 4, 0.1) },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    m.part(
      'larch',
      (t) => {
        for (const s of SIDES) {
          soft(t, -x - 0.08, x + 0.08, 0, 0.1, s * (z + 0.04) - 0.05, s * (z + 0.04) + 0.05, 0.01);
          soft(t, s * (x + 0.04) - 0.05, s * (x + 0.04) + 0.05, 0, 0.1, -z, z, 0.01);
        }
      },
      matt,
    );
    m.part('mist-', (t) => mat(t, -x, x, -z, z, 0.045), { gloss: 0.9, casts: false });
    const dark = { gloss: 0.3, casts: false, crease: 0 } as const;
    const oval = (t: Tris, cx: number, cz: number, rx: number, rz: number, n = 12) =>
      patch(
        t,
        Array.from(
          { length: n },
          (_, i) => [cx + cos((i / n) * TAU) * rx, cz + sin((i / n) * TAU) * rz] as P2,
        ),
        0.058,
      );
    // A duck went straight across, and came back for its hat.
    m.part(
      'steel--',
      (t) => {
        for (let i = 0; i < 7; i++) {
          const [cx, cz] = [x - 0.25 - i * (o.w / 7.6), -z * 0.52 + (i % 2) * 0.2 + sin(i * 0.9) * 0.1];
          for (const s of [-1, 0, 1])
            facing(
              t,
              [
                v(cx + 0.07, 0.058, cz),
                v(cx - 0.1, 0.058, cz + s * 0.07 - 0.025),
                v(cx - 0.1, 0.058, cz + s * 0.07 + 0.025),
              ],
              [0, 1, 0],
            );
        }
      },
      dark,
    );
    m.toy(
      {
        name: 'wet square',
        kind: 'switch',
        sound: 'splash',
        tread: true,
        says: [
          'WET. It says WET. In four languages and a drawing.',
          'Oh, well. You’re in history now.',
          'Smoothed it. Took all morning. Don’t LOOK at it.',
        ],
      },
      () => {
        const at = [
          [0.75, 0.42],
          [-0.62, 0.3],
          [0.05, 0.42],
        ] as const;
        appears(m, [at[0][0], 0.05, at[0][1]], () =>
          m.part(
            'steel--',
            (t) => {
              // A hand.
              oval(t, at[0][0], at[0][1], 0.14, 0.15);
              for (let i = 0; i < 4; i++)
                oval(
                  t,
                  at[0][0] - 0.12 + i * 0.08,
                  at[0][1] + 0.24 + (i === 1 || i === 2 ? 0.05 : 0),
                  0.032,
                  0.11,
                  8,
                );
              oval(t, at[0][0] + 0.2, at[0][1] + 0.05, 0.1, 0.035, 8);
            },
            dark,
          ),
        );
        appears(m, [at[1][0], 0.05, at[1][1]], () =>
          m.part(
            'steel--',
            (t) => {
              // Where somebody sat down.
              for (const s of SIDES) oval(t, at[1][0] + s * 0.17, at[1][1], 0.18, 0.21, 14);
              for (const s of SIDES) oval(t, at[1][0] + s * 0.17, at[1][1] - 0.36, 0.08, 0.2, 10);
            },
            dark,
          ),
        );
        appears(m, [at[2][0], 0.05, at[2][1]], () =>
          m.part(
            'steel--',
            (t) => {
              // And a nose.
              oval(t, at[2][0], at[2][1], 0.2, 0.24, 14);
              oval(t, at[2][0], at[2][1] + 0.3, 0.05, 0.07, 8);
            },
            dark,
          ),
        );
      },
    );
    m.at({ at: [-x + 0.1, 0, z - 0.35], deg: -14 }, () => {
      m.part('larch', (t) => rod(t, v(0, 0, 0), v(0, 1.05, 0), 0.03, 5));
      m.part(
        'sunflower',
        (t) =>
          board(
            t,
            [
              [-0.32, 0.62],
              [0.32, 0.62],
              [0.32, 1.06],
              [-0.32, 1.06],
            ],
            -0.06,
            0.04,
            0.02,
          ),
        satin,
      );
      m.part(
        'ink',
        (t) => {
          // Somebody slipping, as signs have it.
          plate(t, 0.1, 0.96, -0.062, 0.05, 0.008, 9);
          rod(t, v(0.05, 0.9, -0.066), v(-0.06, 0.78, -0.066), 0.02, 4);
          rod(t, v(-0.06, 0.78, -0.066), v(-0.2, 0.82, -0.066), 0.015, 4);
          rod(t, v(-0.06, 0.78, -0.066), v(-0.17, 0.72, -0.066), 0.015, 4);
          rod(t, v(0.03, 0.87, -0.066), v(0.16, 0.8, -0.066), 0.013, 4);
        },
        { casts: false },
      );
    });
  },
});

/** They keep going, round and round, and drink their tea on the way. */
export const walkers = piece({
  id: 'in_i202_3_walkers',
  name: 'People who keep walking',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 4.6, 2, 7, 0.1),
    d: size('Depth', 3.4, 2, 6, 0.1),
    n: count('How many', 4, 1, 6),
  },
  build(o, m) {
    m.toy(
      {
        name: 'people who keep walking',
        on: true,
        sound: 'thump',
        says: [
          'Don’t stop. Gary stopped.',
          'Morning! Can’t stop! Morning! Can’t stop!',
          'I did a wedding like this.',
          'Left, right, left — don’t think about it — right.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const a = (i / o.n) * TAU;
          // (Round: a wheel of them, seen from above; each on its own spoke.)
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: -0.035 }, () =>
            m.at({ at: [cos(a) * (o.w / 2), 0, sin(a) * (o.w / 2)], deg: (-a * 180) / 3.14159 + 180 }, () =>
              m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.42, phase: i * 0.3 }, () =>
                m.move(
                  { k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.07, every: 0.84, phase: i * 0.3 },
                  () =>
                    bod(m, {
                      shirt: ['marigold', 'lagoon', 'tomato', 'meadow', 'plum', 'navy'][i]!,
                      skin: SKINTONES[(i * 2 + 1) % 6],
                      hair: HAIRS[i % 6],
                      cut: (['short', 'long', 'bun', 'curls'] as const)[i % 4],
                      wear: i % 2 ? 'overalls' : 'none',
                      left: [i % 2 ? 40 : 74, 6],
                      right: [i % 2 ? 40 : 14, 6],
                      waves: { arm: 'right', by: 0.4, every: 0.84 },
                      head: () =>
                        hardHat(m, ['sunflower', 'white', 'sunflower', 'white', 'tomato', 'white'][i]!),
                      holds:
                        i % 2
                          ? undefined
                          : {
                              left: () =>
                                m.part('snow', (t) => drum(t, 0, -0.05, -0.07, 0.08, 0.06, 9, 0.01), shiny),
                            },
                    }),
                ),
              ),
            ),
          );
        }
      },
    );
  },
});

/** Gary's. Gary is fine. He went home in his socks. */
export const boots = piece({
  id: 'in_i202_3_boots',
  name: 'Gary’s boots',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('meadow') },
  build(o, m) {
    m.part('mist', (t) => soft(t, -0.62, 0.62, 0, 0.2, -0.55, 0.45, 0.05, true), { gloss: 0.1 });
    m.part('gold', (t) => slab(t, 0, 0.06, -0.555, 0.5, 0.1, 0.012), shiny);
    m.solid(-0.62, 0.62, -0.55, 0.45, 0.6);
    m.toy(
      {
        name: 'Gary’s boots',
        kind: 'once',
        secs: 2.6,
        sound: 'pop',
        says: [
          'Gary stopped to tie his lace.',
          'Gary’s fine. He went home in his socks.',
          'Best geraniums we’ve ever had.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            for (const s of SIDES) {
              pipe(
                t,
                [v(s * 0.24, 0.16, 0.06), v(s * 0.24, 0.42, 0.06), v(s * 0.25, 0.78, 0.08)],
                [0.15, 0.135, 0.165],
                11,
              );
              pipe(
                t,
                [v(s * 0.24, 0.24, 0.04), v(s * 0.25, 0.23, -0.18), v(s * 0.26, 0.21, -0.3)],
                [0.13, 0.13, 0.09],
                9,
              );
            }
          },
          shiny,
        );
        m.part(
          'bark',
          (t) => {
            for (const s of SIDES) drum(t, s * 0.25, 0.08, 0.74, 0.79, 0.14, 11, 0);
          },
          matt,
        );
        (['tomato', 'sunflower'] as const).forEach((c, k) => {
          const s = k ? 1 : -1;
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [s * 0.25, 0.78, 0.08], by: 0.16, every: 1.3, phase: k * 0.4 },
            () => {
              m.part(
                'leaf',
                (t) =>
                  around(4, (a, b, i) => {
                    const y = 1.05 + (i % 2) * 0.16;
                    pipe(
                      t,
                      bend(
                        [s * 0.25, 0.76, 0.08],
                        [s * 0.25 + a * 0.06, 0.95, 0.08 + b * 0.06],
                        [s * 0.25 + a * 0.18, y, 0.08 + b * 0.18],
                        3,
                      ),
                      0.014,
                      4,
                    );
                    ball(t, s * 0.25 + a * 0.13, 0.9, 0.08 + b * 0.13, 0.06, 0.4, 6, 3);
                  }),
                matt,
              );
              m.part(
                c,
                (t) =>
                  around(4, (a, b, i) =>
                    around(5, (e, f) =>
                      ball(
                        t,
                        s * 0.25 + a * 0.18 + e * 0.055,
                        1.07 + (i % 2) * 0.16 + f * 0.055,
                        0.04 + b * 0.18,
                        0.042,
                        1,
                        6,
                        3,
                      ),
                    ),
                  ),
                satin,
              );
            },
          );
        });
        // A bee has found them.
        m.move(
          { k: 'spin', axis: [0, 1, 0], at: [0, 1.3, 0.05], rate: 0.4 },
          () => {
            m.part('sunflower', (t) => ball(t, 0.42, 1.42, 0.05, 0.05, 0.9, 7, 4), shiny);
            m.part('ink', (t) => pipe(t, [v(0.42, 1.42, 0.04), v(0.42, 1.42, 0.06)], 0.052, 8));
            m.part(
              'snow',
              (t) => {
                for (const s of SIDES) ball(t, 0.42 + s * 0.045, 1.48, 0.05, 0.035, 0.4, 6, 3);
              },
              { casts: false },
            );
          },
          false,
        );
      },
    );
  },
});

/** It got its own back in the end. */
export const pigeon = piece({
  id: 'in_i202_3_pigeon',
  name: 'Statue of a pigeon',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('mist') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.72, 0.72, 0, 0.2, -0.72, 0.72, 0.03, true);
        soft(t, -0.55, 0.55, 0.18, 0.74, -0.55, 0.55, 0.03, true);
        soft(t, -0.66, 0.66, 0.72, 0.86, -0.66, 0.66, 0.03);
      },
      { gloss: 0.15 },
    );
    m.part('gold', (t) => slab(t, 0, 0.36, -0.555, 0.62, 0.2, 0.015), shiny);
    m.solid(-0.72, 0.72, -0.72, 0.72, 2.4);
    // All of one stone.
    const c = `${o.skin}-`;
    m.part(
      c,
      (t) => {
        pipe(
          t,
          [v(0, 1.3, 0.75), v(0, 1.36, 0.35), v(0, 1.45, -0.05), v(0, 1.75, -0.28), v(0, 2.05, -0.32)],
          [0.1, 0.32, 0.4, 0.27, 0.17],
          13,
        );
        ball(t, 0, 2.18, -0.34, 0.21, 0.95, 12, 7);
        pipe(t, [v(0, 2.16, -0.5), v(0, 2.12, -0.66)], [0.055, 0.015], 6);
        for (const s of SIDES) {
          pipe(t, [v(s * 0.14, 1.1, 0.05), v(s * 0.14, 0.86, 0.0)], 0.05, 6);
          for (const k of [-1, 0, 1])
            pipe(t, [v(s * 0.14, 0.88, 0.0), v(s * 0.14 + k * 0.08, 0.87, -0.17)], 0.03, 5);
          pipe(
            t,
            [v(s * 0.3, 1.6, -0.1), v(s * 0.38, 1.46, 0.2), v(s * 0.18, 1.34, 0.66)],
            [0.12, 0.17, 0.04],
            8,
          );
          ball(t, s * 0.18, 2.23, -0.42, 0.045, 1, 7, 4);
        }
      },
      { gloss: 0.1 },
    );
    m.toy(
      {
        name: 'man on a pigeon',
        kind: 'once',
        secs: 2.6,
        sound: 'tweet',
        says: [
          'Coo. (He says it’s only fair.)',
          'He comes every day. Somebody gives him bread.',
          'SHOO! …He’ll be back.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.65 }, () =>
          m.at({ at: [0, 2.36, -0.3], scale: 0.62 }, () =>
            bod(m, {
              shirt: 'navy',
              skin: SKINTONES[2],
              hair: HAIRS[3],
              cut: 'short',
              sit: false,
              left: [10, 34],
              right: [10, 34],
              nods: { k: 'swing', axis: [1, 0, 0], at: [0, 1.02, 0], by: 0.3, every: 0.65 },
              head: () => {
                m.part(
                  'coal',
                  (t) => {
                    drum(t, 0, 0, 0.13, 0.16, 0.33, 16, 0.01);
                    drum(t, 0, 0, 0.14, 0.32, 0.21, 14, 0.06);
                  },
                  matt,
                );
              },
            }),
          ),
        ),
    );
    // One real one, looking up, rather proud.
    m.at({ at: [0.95, 0, -0.75], deg: -60, scale: 1.1 }, () =>
      bird(m, { c: 'steel', wing: 'mist', belly: 'icing', beak: 'coral', neck: 0.04, legs: 0.08 }),
    );
  },
});

/** The other statue. It has never moved. Everybody agrees that it has never moved while they were looking. */
export const sly = piece({
  id: 'in_i202_3_sly',
  name: 'Statue that never moves',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1.15, 0.7, 1.8, 0.05) },
  build(o, m) {
    m.part(
      'slate',
      (t) => {
        soft(t, -0.46, 0.46, 0, 0.14, -0.46, 0.46, 0.02);
        soft(t, -0.36, 0.36, 0.14, 0.5, -0.36, 0.36, 0.03);
      },
      matt,
    );
    m.part('gold', (t) => slab(t, 0, 0.32, -0.363, 0.42, 0.16, 0.01), satin);
    // Each time the lights come back he is up to something else.
    const LOOKS: [
      stance: Parameters<typeof person>[2],
      after: number,
      lasts: number,
      y: number,
      extra?: () => void,
    ][] = [
      [{ armL: [168, 24], armR: [30, -32], legR: [-26, 0], head: [0, 12] }, 1.3, 1.5, 0],
      [{ armL: [165, 26], armR: [165, -26], legL: [0, 26], legR: [0, -26], head: [-10, 0] }, 3.2, 1.5, -0.04],
      [
        { armL: [84, -10], armR: [84, 10], head: [18, 0] },
        ...([5.1, 1.7, 0] as const),
        () => {
          // Whose is that? It isn't his.
          m.part(
            'sunflower',
            (t) => {
              ball(t, 0, 0.98, -0.5, 0.14, 0.8, 10, 6);
              ball(t, 0, 1.14, -0.55, 0.095, 0.95, 9, 6);
            },
            shiny,
          );
          m.part('marigold', (t) => ball(t, 0, 1.125, -0.65, 0.04, 0.45, 7, 4), shiny);
          m.part(
            'ink',
            (t) => {
              for (const s of SIDES) ball(t, s * 0.045, 1.17, -0.63, 0.014, 1.2, 5, 3);
            },
            shiny,
          );
        },
      ],
    ];
    const at = (make: () => void, y = 0) => m.at({ at: [0, 0.5 + y, 0], scale: o.s }, make);
    const stone = (stance: Parameters<typeof person>[2]) =>
      person(m, { ...looks(4), wear: 'none' }, stance, {}, false, () => 'mist');
    m.toy(
      {
        name: 'statue',
        kind: 'once',
        secs: 8.6,
        sound: 'click',
        hush: 0.97,
        then: [
          ['click', 1.3, 3],
          ['giggle', 1.7],
          ['click', 2.8],
          ['click', 3.2, 3],
          ['boing', 3.5],
          ['click', 4.7],
          ['click', 5.1, 3],
          ['quack', 5.5],
          ['click', 6.8],
        ],
        says: [
          'It never moves. I’ve watched it for years. I blink a bit.',
          'It’s the wiring. It’s DEFINITELY the wiring.',
          'Was he… did he… put the lights on. PUT THE LIGHTS ON.',
          'He’s very good at it. He’s been at it since 1911.',
        ],
      },
      () => {
        const still = { armL: [4, 9], armR: [70, 14], head: [4, 0] } as const;
        // (Dark in between, for just as long as it takes.)
        m.vanish([0, 0, 0], () => at(() => stone(still)), { after: 0.9, lasts: 6.6, flat: true });
        m.far(() => {
          for (const [stance, after, lasts, y, extra] of LOOKS) {
            m.appear([0, 0, 0], () => at(() => (stone(stance), extra?.()), y), {
              after: after - 0.25,
              lasts: lasts + 0.35,
              flat: true,
            });
            m.cue({ after, lasts }, () => {
              m.lamp([0, 2.7, -1.5], 'bulb', 3.4, 5);
            });
            m.appear(
              [0, 3.2, 0],
              () =>
                m.part(
                  'bulb',
                  (t) => {
                    const n = 18;
                    const q = (i: number, r: number, h: number): V3 => [
                      cos((i / n) * TAU) * r,
                      h,
                      sin((i / n) * TAU) * r,
                    ];
                    for (let i = 0; i < n; i++)
                      facing(
                        t,
                        [q(i, 0.12, 3.2), q(i + 1, 0.12, 3.2), q(i + 1, 0.95, 0.02), q(i, 0.95, 0.02)],
                        [cos(((i + 0.5) / n) * TAU), 0.2, sin(((i + 0.5) / n) * TAU)],
                      );
                  },
                  { clear: true, glow: 0.35, casts: false },
                ),
              { after, lasts, flat: true },
            );
          }
        });
      },
    );
    m.solid(-0.46, 0.46, -0.46, 0.46, 2);
  },
});

/** Soft until about four o'clock. */
export const bags = piece({
  id: 'in_i202_3_bags',
  name: 'Bags, one in use',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('sand') },
  build(o, m) {
    const put: [number, number, number, number][] = [
      [-0.55, 0, 0.1, 4],
      [0.45, 0, 0.08, -6],
      [-0.1, 0, -0.55, 3],
      [-0.5, 0.28, 0.12, -5],
      [0.42, 0.28, 0.1, 5],
    ];
    m.part(
      o.skin,
      (t) => {
        for (const [x, y, z, k] of put) {
          const q: Tris = [];
          soft(q, -0.46, 0.46, y, y + 0.27, -0.3, 0.3, 0.11);
          const [c, s] = [cos(k * 0.02), sin(k * 0.02)];
          for (let i = 0; i < q.length; i += 3)
            t.push(q[i]! * c - q[i + 2]! * s + x, q[i + 1]!, q[i]! * s + q[i + 2]! * c + z);
        }
      },
      matt,
    );
    m.part(
      'marigold',
      (t) => {
        for (const [x, y, z] of put) slab(t, x, y + 0.07, z - 0.305, 0.42, 0.13, 0.012);
      },
      { casts: false },
    );
    m.solid(-1, 0.92, -0.85, 0.42, 0.6);
    m.toy(
      {
        name: 'somebody having five minutes',
        kind: 'once',
        secs: 3,
        sound: 'hum',
        says: [
          'Five minutes. Then it sets. Then it’s a bench.',
          'He’s allowed. He’s lying DOWN. That’s not standing.',
          '(Zzz. Bit gritty. Zzz.)',
        ],
      },
      () =>
        m.move(
          { k: 'flicker', at: [0, 0.6, 0.1], by: 0.05, rate: 0.35 },
          () => {
            m.at({ at: [0.86, 0.72, 0.08], tip: 90 }, () =>
              m.at({ deg: 90 }, () =>
                bod(m, {
                  shirt: 'tomato',
                  skin: SKINTONES[4],
                  hair: HAIRS[0],
                  cut: 'short',
                  wear: 'overalls',
                  left: [40, 10],
                  right: [30, 8],
                  asleep: true,
                }),
              ),
            );
          },
          false,
        ),
    );
    m.move(
      { k: 'ride', way: [0.3, 0.8, 0], every: 3, phase: 0 },
      () =>
        m.move(
          { k: 'flicker', at: [-0.7, 1.2, 0], by: 0.1, rate: 0.35, rise: 0.05 },
          () =>
            m.part(
              'snow',
              (t) => {
                for (const s of SIDES) slab(t, -0.72, 1.24 + s * 0.09, 0, 0.2, 0.04, 0.03);
                rod(t, v(-0.64, 1.35, 0), v(-0.8, 1.17, 0), 0.022, 4);
              },
              lit,
            ),
          false,
        ),
      false,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I202-3',
  name: 'Cement works',
  w: 12.8,
  d: 8.2,
  h: 3.8,
  floor: 'concrete',
  paper: 'half',
  paint: {
    wall: 'marigold',
    wall2: 'slate',
    trim: 'white',
    floor: 'sand',
    floor2: 'straw',
    one: 'marigold',
    two: 'slate',
    three: 'tomato',
    wood: 'larch',
  },
  says: [
    'Can’t stop! Can’t stop! How’s your mum? Can’t stop!',
    'I sat down in 1987. Lovely bench, that.',
    'It’s setting. IT’S SETTING. Left leg! Left leg!',
    'Mind the pigeon.',
    'Gary? Gary’s all right. He’s in slippers now.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.2, w: 1.6, h: 2.3, c: 'slate' },
    { kind: 'window', wall: 'back', along: -4.4, w: 2.2, h: 1.4, up: 1.75, bars: 'grid' },
    { kind: 'window', wall: 'back', along: -0.6, w: 2.2, h: 1.4, up: 1.75, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -0.6, w: 2.2, h: 1.4, up: 1.75, bars: 'grid' },
    { kind: 'window', wall: 'front', along: 4, w: 1.8, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'front', along: -4, w: 1.8, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i202_3_mixer', at: [3.7, 0, 2.4], deg: 6, flip: true },
    { p: 'in_i202_3_wet', at: [-0.4, 0, -0.75], o: { w: 2.9, d: 2.0 } },
    { p: 'in_i202_3_walkers', at: [-0.4, 0, -0.75], o: { w: 4.7, d: 4.7, n: 4 } },
    { p: 'in_i202_3_pigeon', at: [-3.9, 0, 2.2], deg: -20 },
    { p: 'in_i202_3_sly', at: [-0.6, 0, 3.2], deg: 4 },
    { p: 'in_i202_3_boots', at: [4.1, 0, -1.3], deg: 18 },
    { p: 'in_i202_3_bags', at: [-4.9, 0, -1.6], deg: -30 },
    { p: 'in_w2_lunch', at: [5.4, 0, -2.8], deg: 24, o: { skin: 'three' } },
    { p: 'in_w2_lamp', at: [-0.4, 0, -0.5], o: { drop: 0.8, skin: 'white', power: 2 } },
    { p: 'in_w2_lamp', at: [3.6, 0, -0.6], o: { drop: 0.8, skin: 'white' } },
    { p: 'in_w2_lamp', at: [-4.9, 0, -0.2], o: { drop: 0.8, skin: 'white' } },
    { p: 'in_doormat', at: [0.2, 0, -3.75], o: { w: 1.4 } },
  ],
};
export default room;
