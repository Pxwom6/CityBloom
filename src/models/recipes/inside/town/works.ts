import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  cos,
  dome,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  v,
  type Tris,
} from '../../../../inside/shapes';
import {
  TAU,
  around,
  blot,
  bx,
  chip,
  critter,
  disc,
  eyes,
  flat,
  half,
  lit,
  matt,
  ring,
  rod,
  shiny,
  warp,
  type Critter,
} from './_rest';

/** Under the hard hat: one very small hole, a great many cones, and everybody leaning. */

const leaner = (m: RoomMaker, c: string, cap: string, more: Partial<Critter> = {}) =>
  critter(m, {
    c,
    muzzle: 'snow',
    belly: 'snow',
    ...more,
    body: () => {
      m.part(
        'marigold',
        (t) => lathe(t, [p(0.222, 0.1), p(0.222, 0.18), p(0.198, 0.35), p(0.133, 0.51)], 14),
        half,
      );
      m.part(
        'neonyellow',
        (t) => {
          drum(t, 0, 0, 0.2, 0.25, 0.224, 14, 0.002);
          for (const s of [-1, 1])
            facing(
              t,
              [
                v(s * 0.07, 0.25, -0.225),
                v(s * 0.12, 0.25, -0.215),
                v(s * 0.09, 0.47, -0.16),
                v(s * 0.05, 0.47, -0.165),
              ],
              [0, 0, -1],
            );
        },
        { ...flat, glow: 0.2 },
      );
    },
    head: () =>
      m.part(
        cap,
        (t) => {
          dome(t, 0, 0.09, 0, 0.218, 0.17, 14, 5);
          drum(t, 0, -0.03, 0.08, 0.105, 0.26, 16, 0.008);
          bx(t, 0, 0.17, 0, 0.07, 0.1, 0.34, 0.03);
        },
        shiny,
      ),
  });

/** Cones: round and round and round it, and one that is a party hat. */
function cone(t: Tris, w: Tris, x: number, z: number, k = 1): void {
  bx(t, x, 0, z, 0.36 * k, 0.035, 0.36 * k, 0.01);
  lathe(t, [p(0.135 * k, 0.03), p(0.03 * k, 0.52 * k), p(0, 0.52 * k)], 10, x, z);
  lathe(w, [p(0.106 * k, 0.2 * k), p(0.074 * k, 0.34 * k)], 10, x, z);
}

/** The hole. It is the size of a teacup. It has eleven cones, four barriers, a lamp and a plan. */
export const hole = piece({
  id: 'in_works_hole',
  name: 'Very small hole',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How far off the cones are', 1.45, 0.8, 2.2, 0.05), n: count('Cones', 12, 4, 18) },
  build(o, m) {
    m.part('gunmetal', (t) => disc(t, 0, 0.012, 0, o.r * 0.8, 30), { ...flat, gloss: 0 });
    m.part('slate', (t) => ring(t, 0, 0.018, 0, 0.17, 0.28, 18), flat);
    m.part('ink', (t) => disc(t, 0, 0.022, 0, 0.17, 18), flat);
    const w: Tris = [];
    m.part('tangerine', (t) => around(o.n, o.r, (x, z) => cone(t, w, x, z), 0.26), half);
    m.part('snow', (t) => t.push(...w), half);
    // Barriers inside the cones; a barrier for the barriers.
    for (const a of [0.4, 1.97, 3.54, 5.11])
      m.at({ at: [cos(a) * o.r * 0.66, 0, sin(a) * o.r * 0.66], deg: 90 - (a * 360) / TAU + 180 }, () => {
        m.part(
          'snow',
          (t) => {
            bx(t, 0, 0.34, 0, 0.92, 0.15, 0.04, 0.01);
            for (const s of [-1, 1]) {
              rod(t, v(s * 0.38, 0, -0.12), v(s * 0.36, 0.5, 0), 0.018, 4);
              rod(t, v(s * 0.38, 0, 0.12), v(s * 0.36, 0.5, 0), 0.018, 4);
            }
          },
          half,
        );
        m.part(
          'poppy',
          (t) => {
            for (let i = 0; i < 4; i++)
              for (const f of [-1, 1])
                facing(
                  t,
                  [
                    v(-0.42 + i * 0.23, 0.345, f * 0.022),
                    v(-0.31 + i * 0.23, 0.345, f * 0.022),
                    v(-0.25 + i * 0.23, 0.485, f * 0.022),
                    v(-0.36 + i * 0.23, 0.485, f * 0.022),
                  ],
                  [0, 0, f],
                );
          },
          flat,
        );
      });
    m.toy(
      {
        name: 'very small hole',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: [
          '“Do you mind?” It’s the worm. It’s his hole.',
          'Three weeks, that took. You can’t rush a hole.',
          'We think it’s finished. We’re waiting for the man who knows.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.16, 0], every: 1.5 }, () => {
          m.part(
            'flamingo',
            (t) =>
              pipe(
                t,
                [v(0, -0.1, 0), v(0, 0.2, 0), v(0.02, 0.32, -0.02), v(0, 0.4, -0.06)],
                [0.085, 0.085, 0.09, 0.075],
                10,
              ),
            half,
          );
          eyes(m, 0.42, -0.12, 0.04, 0.02);
          m.part(
            'sunflower',
            (t) => {
              dome(t, 0, 0.45, -0.05, 0.085, 0.07, 10, 4);
              drum(t, 0, -0.06, 0.44, 0.455, 0.11, 12, 0.004);
            },
            shiny,
          );
        }),
    );
    m.toy(
      {
        name: 'warning lamp',
        on: true,
        dusk: true,
        sound: 'click',
        says: ['Flash. Flash. Mind the small hole.'],
      },
      () => {
        const [x, z] = [o.r * 0.98, -o.r * 0.32];
        m.part(
          'sunflower',
          (t) => {
            drum(t, x, z, 0, 0.12, 0.13, 12, 0.02);
            rod(t, v(x, 0.1, z), v(x, 0.62, z), 0.03, 6);
          },
          half,
        );
        m.move({ k: 'flicker', at: [x, 0.7, z], by: 0.25, rate: 0.8 }, () =>
          m.part('neonyellow', (t) => ball(t, x, 0.72, z, 0.1, 1, 10, 6), lit),
        );
        m.lamp([x * 0.6, 0.95, z - 0.2], 'flame', 1.6, 3.2);
      },
    );
    m.solidRound(0, 0, o.r + 0.05, 0.5);
  },
});

/** The mixer. It is cake. It was always cake. */
export const mixer = piece({
  id: 'in_works_mixer',
  name: 'Mixer (it’s cake)',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('leaf') },
  build(o, m) {
    m.part(
      'gunmetal',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * 0.52, 0.05, -0.4), v(s * 0.52, 0.85, 0.05), 0.045, 6);
          rod(t, v(s * 0.52, 0.05, 0.5), v(s * 0.52, 0.85, 0.05), 0.045, 6);
          rod(t, v(s * 0.52, 0.08, -0.45), v(s * 0.52, 0.08, 0.55), 0.04, 6);
        }
      },
      half,
    );
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1])
          warp(
            t,
            (q) => drum(q, 0, 0, -0.05, 0.05, 0.2, 14, 0.03),
            (a, b, c) => [s * 0.6 + b, 0.2 + a, 0.45 + c],
          );
      },
      half,
    );
    m.toy(
      {
        name: 'mixer',
        kind: 'once',
        secs: 4,
        sound: 'whirr',
        says: [
          'It’s cake. The road will be cake.',
          'Two eggs, a bag of flour, a shovel of sprinkles.',
          'Set overnight. Don’t walk on it. Don’t LICK it.',
        ],
      },
      () => {
        m.at({ at: [0, 0.98, 0], lean: -32 }, () => {
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.5 }, () => {
            m.part(
              o.skin,
              (t) =>
                lathe(
                  t,
                  [
                    p(0, -0.52),
                    p(0.26, -0.5),
                    p(0.5, -0.22),
                    p(0.52, 0.12),
                    p(0.32, 0.56),
                    p(0.36, 0.6),
                    p(0.3, 0.6),
                    p(0.28, 0.5),
                    p(0, 0.42),
                  ],
                  20,
                ),
              { gloss: 0.8, crease: 40 },
            );
            m.part(
              'snow',
              (t) => {
                hoop(t, 0, -0.05, 0, 0.535, 0.03, 22, 5);
                for (let i = 0; i < 6; i++) {
                  const a = (i / 6) * TAU;
                  rod(
                    t,
                    v(cos(a) * 0.5, 0.18, sin(a) * 0.5),
                    v(cos(a + 0.5) * 0.36, 0.48, sin(a + 0.5) * 0.36),
                    0.022,
                    4,
                  );
                }
              },
              half,
            );
            m.part(
              'icing',
              (t) => {
                disc(t, 0, 0.5, 0, 0.29, 16);
                for (let i = 0; i < 5; i++)
                  ball(t, cos(i * 1.3) * 0.15, 0.51, sin(i * 1.3) * 0.15, 0.085, 0.8, 8, 5);
              },
              half,
            );
            for (const [q, c] of ['blue', 'sunflower', 'poppy'].entries())
              m.part(
                c,
                (t) => {
                  for (let i = 0; i < 5; i++) {
                    const a = i * 1.25 + q * 0.4;
                    rod(
                      t,
                      v(cos(a) * 0.18, 0.585, sin(a) * 0.18),
                      v(cos(a) * 0.18 + 0.04, 0.59, sin(a) * 0.18 + 0.02),
                      0.011,
                      4,
                    );
                  }
                },
                half,
              );
          });
        });
      },
    );
    // What it is poured into: a barrow that is a cake tin, with a cherry.
    m.at({ at: [0.05, 0, -1.02] }, () => {
      m.part(
        'chrome',
        (t) =>
          lathe(
            t,
            [
              p(0, 0.1),
              p(0.36, 0.1),
              p(0.44, 0.38),
              p(0.47, 0.38),
              p(0.44, 0.42),
              p(0.4, 0.38),
              p(0.34, 0.16),
              p(0, 0.16),
            ],
            14,
          ),
        shiny,
      );
      m.part('icing', (t) => dome(t, 0, 0.33, 0, 0.39, 0.2, 18, 5), half);
      m.part('poppy', (t) => ball(t, 0, 0.57, 0, 0.07, 1, 10, 6), shiny);
      m.part('snow', (t) => around(8, 0.3, (a, b) => ball(t, a, 0.42, b, 0.05, 1, 6, 4)), half);
    });
    m.solid(-0.66, 0.66, -0.5, 0.66, 1.5);
    m.solidRound(0.05, -1.02, 0.46, 0.5);
    m.place([-1.05, 0, -0.35], 'work', 'work', -80);
  },
});

/** The lamp post, that everybody leans on; it leans on them. */
export const post = piece({
  id: 'in_works_post',
  name: 'Lamp post, leaning',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: {
    h: size('Height', 2.7, 1.8, 3.6, 0.1),
    power: size('How bright', 2.2, 0.5, 2.5, 0.1),
    skin: skin('teal'),
  },
  build(o, m) {
    m.toy(
      {
        name: 'lamp post',
        on: true,
        dusk: true,
        sound: 'click',
        says: [
          'It’s had a long day. It’s been standing up since 1961.',
          'He leans on it, it leans on him. That’s teamwork.',
        ],
      },
      () =>
        m.at({ tip: 13 }, () => {
          m.part(
            o.skin,
            (t) => {
              lathe(
                t,
                [
                  p(0.2, 0),
                  p(0.18, 0.14),
                  p(0.08, 0.26),
                  p(0.055, o.h - 0.5),
                  p(0.1, o.h - 0.44),
                  p(0, o.h - 0.42),
                ],
                14,
              );
              drum(t, 0, 0, o.h - 0.06, o.h, 0.2, 14, 0.02, 0.08);
              rod(t, v(-0.28, o.h - 0.75, 0), v(0.28, o.h - 0.75, 0), 0.025, 6);
            },
            shiny,
          );
          m.part('bulb', (t) => drum(t, 0, 0, o.h - 0.42, o.h - 0.06, 0.12, 12, 0.03, 0.17), {
            glow: 1.1,
            casts: false,
          });
          m.lamp([0, o.h - 0.55, -0.4], 'bulb', o.power, 5);
          eyes(m, 1.3, -0.075, 0.035, 0.02);
        }),
    );
    m.toy(
      {
        name: 'one who is leaning',
        kind: 'once',
        secs: 2,
        sound: 'creak',
        says: [
          '“Just having a lean.” Since when? “What’s today?”',
          '“I’m holding it up. You go on. I’ll manage.”',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.62, 0, 0], by: 0.05, every: 1 }, () =>
          m.at({ at: [0.68, 0, -0.02], deg: -14, tip: 19, scale: 1.45 }, () =>
            leaner(m, 'umber', 'poppy', { muzzle: 'waffle', belly: 'waffle', arms: 'down' }),
          ),
        ),
    );
    m.solidRound(0, 0, 0.3, 1.6);
    m.solidRound(0.62, 0, 0.32, 1.4);
  },
});

/** One who is leaning on his shovel, on somebody who is leaning on hers. */
export const shovels = piece({
  id: 'in_works_shovels',
  name: 'Two on their shovels',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'two on their shovels',
        kind: 'once',
        secs: 2,
        sound: 'clunk',
        says: [
          '“Deep enough?” “Could be deeper.” “Could be tea.”',
          'One digs, one watches. Today it’s both watch.',
          '“It’s all in the elbows.” They mean the leaning.',
        ],
      },
      () => {
        for (const s of [-1, 1])
          m.move(
            {
              k: 'swing',
              axis: [0, 0, 1],
              at: [s * 0.4, 0, 0],
              by: 0.05 * s,
              every: 1,
              phase: s > 0 ? 0 : 0.5,
            },
            () => {
              m.at({ at: [s * 0.4, 0, 0], deg: s * -14, tip: s * 8, scale: 1.4 }, () =>
                leaner(m, s > 0 ? 'mist' : 'ginger', s > 0 ? 'snow' : 'sunflower', {
                  arms: 'front',
                  ear: s > 0 ? 'round' : 'none',
                  tail: 'long',
                }),
              );
              const x = s * 0.4 - s * 0.02;
              m.part(
                'larch',
                (t) => {
                  rod(t, v(x, 0.42, -0.52), v(x, 1.0, -0.44), 0.026, 6);
                  rod(t, v(x - 0.12, 1.02, -0.44), v(x + 0.12, 1.02, -0.44), 0.03, 6);
                },
                half,
              );
              m.part(
                'chrome',
                (t) =>
                  board(
                    t,
                    [p(x - 0.13, 0.42), p(x + 0.13, 0.42), p(x + 0.12, 0.12), p(x, 0.0), p(x - 0.12, 0.12)],
                    -0.55,
                    0.03,
                    0.008,
                  ),
                shiny,
              );
            },
          );
      },
    );
    m.solid(-0.78, 0.78, -0.55, 0.32, 1.5);
  },
});

/** The roller: it does pastry on Fridays. */
export const roller = piece({
  id: 'in_works_roller',
  name: 'Steamroller, rolling pastry',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('sunflower') },
  build(o, m) {
    m.part(
      'butter',
      (t) => {
        warp(
          t,
          (q) => blot(q, 0, 0, 0, 1, 2, 22, 1),
          (x, _y, z) => [x * 0.75, 0.016, z * 1.35 - 1.15],
        );
      },
      { ...flat, gloss: 0.1 },
    );
    m.part(
      'crust',
      (t) => {
        for (let i = 0; i < 5; i++)
          drum(t, cos(i * 1.7) * 0.4, -1.5 + sin(i * 1.7) * 0.5, 0.02, 0.05, 0.13, 7, 0.006);
      },
      matt,
    );
    m.toy(
      {
        name: 'steamroller',
        kind: 'once',
        secs: 4,
        sound: 'roar',
        says: [
          'Fridays, it does pastry.',
          'Very, very, very flat. That’s a good pie.',
          'It’s a slow job. It’s a VERY slow pie.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0, -0.45], every: 4 }, () => {
          m.move({ k: 'spin', axis: [1, 0, 0], at: [0, 0.42, -0.75], rate: 0.5 }, () => {
            m.part(
              'steel',
              (t) =>
                warp(
                  t,
                  (q) => drum(q, 0, 0, -0.52, 0.52, 0.42, 26, 0.03),
                  (x, y, z) => [y, 0.42 + z, -0.75 + x],
                ),
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                for (let i = 0; i < 7; i++) {
                  const a = (i / 7) * TAU;
                  ball(t, ((i % 3) - 1) * 0.3, 0.42 + sin(a) * 0.41, -0.75 + cos(a) * 0.41, 0.07, 0.3, 7, 3);
                }
              },
              matt,
            );
          });
          m.part(
            o.skin,
            (t) => {
              bx(t, 0, 0.5, 0.25, 0.86, 0.56, 1.05, 0.08);
              for (const s of [-1, 1]) bx(t, s * 0.58, 0.4, -0.42, 0.07, 0.16, 0.9, 0.03);
              bx(t, 0, 1.8, 0.42, 1.12, 0.1, 1.0, 0.04);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1])
                warp(
                  t,
                  (q) => drum(q, 0, 0, -0.12, 0.12, 0.42, 20, 0.05),
                  (x, y, z) => [s * 0.5 + y, 0.42 + z, 0.62 + x],
                );
              for (const s of [-1, 1])
                for (const z of [0.05, 0.82]) rod(t, v(s * 0.46, 1.0, z), v(s * 0.46, 1.82, z), 0.028, 5);
              lathe(t, [p(0.07, 1.04), p(0.065, 1.4), p(0.11, 1.48), p(0, 1.48)], 10, 0.24, -0.12);
            },
            half,
          );
          m.part(
            'poppy',
            (t) => {
              for (const s of [-1, 1])
                warp(
                  t,
                  (q) => drum(q, 0, 0, -0.13, 0.13, 0.17, 14, 0.02),
                  (x, y, z) => [s * 0.5 + y, 0.42 + z, 0.62 + x],
                );
            },
            shiny,
          );
          eyes(m, 0.84, -0.29, 0.22, 0.06);
          m.at({ at: [0, 0.86, 0.5], scale: 1.05 }, () =>
            leaner(m, 'flamingo', 'blue', {
              muzzle: 'icing',
              belly: 'icing',
              ear: 'none',
              sit: true,
              arms: 'front',
            }),
          );
        }),
    );
    m.solid(-0.64, 0.64, -1.2, 1.05, 1.6);
  },
});

/** Hard hats, by size: giant's, foreman's, everybody's, mouse's. */
export const hats = piece({
  id: 'in_works_hats',
  name: 'Hard hats by size',
  shelf: 'storage',
  zero: 'wall',
  params: { n: count('How many', 5, 2, 7) },
  build(o, m) {
    const cs = ['sunflower', 'poppy', 'snow', 'blue', 'leaf', 'flamingo', 'marigold'];
    let x = 0;
    const at: [number, number][] = [];
    for (let i = 0; i < o.n; i++) {
      const r = 0.34 - i * 0.05;
      at.push([x + r, Math.max(0.06, r)]);
      x += r * 2 + 0.12;
    }
    m.part('larch', (t) => bx(t, 0, -0.05, -0.06, x + 0.1, 0.12, 0.1, 0.02), half);
    m.toy(
      {
        name: 'hard hats',
        kind: 'once',
        secs: 2,
        sound: 'clunk',
        says: [
          'Biggest is the foreman’s. She’s not big. She’s important.',
          'That little one’s the worm’s spare.',
        ],
      },
      () => {
        for (const [i, [a, r]] of at.entries())
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [x / 2 - a, 0, -0.1], by: 0.2, every: 0.67, phase: i / o.n },
            () =>
              m.at({ at: [x / 2 - a, -0.08 - r * 0.6, -0.04 - r * 0.9], lean: 0 }, () =>
                m.part(
                  cs[i % 7]!,
                  (t) => {
                    dome(t, 0, 0, 0, r * 0.82, r * 0.72, 14, 5);
                    drum(t, 0, -r * 0.1, -0.015, 0.02, r, 16, 0.006);
                    bx(t, 0, r * 0.3, 0, r * 0.28, r * 0.46, r * 1.36, r * 0.12);
                  },
                  shiny,
                ),
              ),
          );
      },
    );
  },
});

/** The plans: a sheet the size of a door, and on it, a dot. */
export const plans = piece({
  id: 'in_works_plans',
  name: 'Plans for a very small hole',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('larch') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * 0.6, 0, -0.32), v(s * 0.52, 0.8, 0.12), 0.035, 6);
          rod(t, v(s * 0.6, 0, 0.42), v(s * 0.52, 0.92, 0.0), 0.035, 6);
        }
        rod(t, v(-0.56, 0.4, -0.1), v(0.56, 0.4, -0.1), 0.03, 6);
      },
      half,
    );
    m.at({ at: [0, 0.7, -0.32], lean: 62 }, () => {
      m.part(o.skin, (t) => bx(t, 0, 0, 0, 1.7, 1.05, 0.05, 0.015), half);
      m.part('blue', (t) => chip(t, 0, 0.05, -0.03, 1.56, 0.95), flat);
      m.part(
        'snow',
        (t) => {
          for (let i = 0; i < 7; i++) chip(t, -0.66 + i * 0.22, 0.08, -0.033, 0.006, 0.89);
          for (let i = 0; i < 4; i++) chip(t, 0, 0.16 + i * 0.22, -0.033, 1.5, 0.006);
          facing(
            t,
            round(12, 0.055, 0.1, 0.52).map(([a, b]) => v(a, b, -0.036)),
            [0, 0, -1],
          );
          for (const [a, b] of [
            [-0.02, 0.45],
            [-0.09, 0.4],
            [-0.16, 0.35],
            [-0.23, 0.3],
          ] as const)
            board(t, round(6, 0.018, a, b), -0.036, 0.004, 0);
          chip(t, -0.42, 0.24, -0.036, 0.3, 0.02);
          chip(t, -0.45, 0.19, -0.036, 0.22, 0.02);
        },
        flat,
      );
      m.toy(
        {
          name: 'plans',
          kind: 'once',
          secs: 2,
          sound: 'scratch',
          says: [
            '“That dot’s the hole.” “Which way up?”',
            'Drawn to scale. That IS the hole. We got it slightly bigger.',
            'The ring on it’s from somebody’s mug.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0.4, 0.3, -0.06], by: 0.3, every: 0.67 }, () => {
            m.part('sunflower', (t) => rod(t, v(0.4, 0.3, -0.06), v(0.56, 0.62, -0.06), 0.022, 6), half);
            m.part('flamingo', (t) => ball(t, 0.57, 0.64, -0.06, 0.028, 1, 6, 4), half);
          }),
      );
      m.part(
        'coffee',
        (t) => {
          const q = 18;
          for (let i = 0; i < q; i++) {
            const [a, b] = [(i / q) * TAU, ((i + 1) / q) * TAU];
            facing(
              t,
              [
                v(0.5 + cos(a) * 0.075, 0.82 + sin(a) * 0.075, -0.034),
                v(0.5 + cos(b) * 0.075, 0.82 + sin(b) * 0.075, -0.034),
                v(0.5 + cos(b) * 0.09, 0.82 + sin(b) * 0.09, -0.034),
                v(0.5 + cos(a) * 0.09, 0.82 + sin(a) * 0.09, -0.034),
              ],
              [0, 0, -1],
            );
          }
        },
        flat,
      );
    });
    m.solid(-0.85, 0.85, -0.35, 0.6, 1.1);
    m.place([0.3, 0, -0.8], 'work', 'work', 180);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'works',
  name: 'Under the hard hat',
  w: 11.6,
  d: 10,
  h: 3.3,
  shape: 'round',
  floor: 'carpet',
  paint: { wall: 'sunflower', wall2: 'marigold', floor: 'slate', trim: 'snow', wood: 'larch' },
  says: [
    'I’m not leaning. I’m supervising sideways.',
    'It’s a small hole. It needs a lot of looking at.',
    'We’ll be done by Thursday. Which Thursday’s a secret.',
    'Mind the cones. The cones are there for the cones.',
    'Tea first. Then more tea. Then we’ll see.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.4, top: 'arch', c: 'poppy' },
    { kind: 'window', wall: 5, along: 0, w: 1.1, h: 1.1, up: 1.6, top: 'round', bars: 'none', c: 'snow' },
    { kind: 'window', wall: 9, along: 0, w: 1.1, h: 1.1, up: 1.6, top: 'round', bars: 'none', c: 'snow' },
  ],
  pieces: [
    { p: 'in_works_hole', at: [0.45, 0, -1.2], o: { r: 1.1, n: 10 } },
    { p: 'in_works_mixer', at: [3.6, 0, 1.1], deg: -24 },
    { p: 'in_works_roller', at: [-3.3, 0, 1.5], deg: 24 },
    { p: 'in_works_shovels', at: [0.3, 0, 1.65], deg: -2 },
    { p: 'in_works_post', at: [-2.9, 0, -2.0], deg: 0 },
    { p: 'in_works_plans', at: [3.6, 0, -1.9], deg: -20 },
    { p: 'in_works_hats', wall: [7, 0, 2.2], o: { n: 5 } },
    { p: 'in_rest_lantern', at: [2.2, 0, 0.6], o: { drop: 0, skin: 'poppy', power: 2.1, s: 1.6 } },
    { p: 'in_rest_lantern', at: [-1.5, 0, 0.6], o: { drop: 0, skin: 'poppy', power: 1.9, s: 1.6 } },
    { p: 'in_doormat', at: [0, 0, -4.4], o: { w: 1.4, skin: 'poppy' } },
  ],
};
export default room;
