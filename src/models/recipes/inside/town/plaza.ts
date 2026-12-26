import { piece, size, skin } from '../../../../inside/furniture';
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
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type V3,
} from '../../../../inside/shapes';
import {
  TAU,
  appears,
  bird,
  bx,
  chip,
  egg,
  facing2,
  flat,
  lit,
  matt,
  mouse,
  ring,
  rod,
  sag,
  satin,
  shiny,
} from './_out';

/** The café on the square; and behind the curtain, where the fountain goes between shows. */

/** A cup as big as a paddling pool, because it is one. The bar goes round it. */
export const cup = piece({
  id: 'in_plaza_cup',
  name: 'Coffee for forty, with swimmers',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.95, 0.6, 1.3, 0.05), skin: skin('snow'), two: skin('tomato') },
  build(o, m) {
    const r = o.r;
    m.part(
      'snow',
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(r * 0.9, 0),
            p(r * 1.62, 0.16),
            p(r * 1.66, 0.22),
            p(r * 1.58, 0.22),
            p(r * 0.7, 0.1),
            p(0, 0.1),
          ],
          34,
        ),
      shiny,
    );
    m.part(
      o.two,
      (t) => lathe(t, [p(r * 1.42, 0.195), p(r * 1.54, 0.225), p(r * 1.54, 0.235), p(r * 1.42, 0.205)], 34),
      satin,
    );
    m.part(
      o.skin,
      (t) => {
        lathe(
          t,
          [
            p(r * 0.5, 0.1),
            p(r * 0.58, 0.18),
            p(r * 0.86, 0.4),
            p(r * 0.99, 0.75),
            p(r * 1.04, 1.12),
            p(r * 1.0, 1.14),
            p(r * 0.94, 1.1),
            p(r * 0.9, 0.85),
          ],
          34,
        );
        pipe(
          t,
          bend([r * 0.98, 0.95, 0.1], [r * 1.85, 0.8, 0.1], [r * 0.88, 0.42, 0.1], 9),
          [0.08, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.09, 0.08, 0.07],
          9,
        );
      },
      shiny,
    );
    m.part(
      o.two,
      (t) => {
        // Hearts round the outside.
        for (let i = 0; i < 9; i++) {
          const a = Math.PI * (1.04 + (i / 8) * 0.92);
          const at = (x: number, y: number): V3 => [
            cos(a + x / r) * r * (1.002 + (y - 0.75) * 0.13),
            y,
            sin(a + x / r) * r * (1.002 + (y - 0.75) * 0.13),
          ];
          facing(
            t,
            heart(0.15, 0, 0).map(([x, y]) => at(x, 0.8 + y)),
            [cos(a), 0, sin(a)],
          );
        }
      },
      { ...flat, gloss: 0.9 },
    );
    m.part('coffee', (t) => ring(t, 0, 0.95, 0, 0, r * 0.94, 30), { gloss: 1, crease: 0 });
    m.part(
      'cream',
      (t) => {
        // A fern in the froth, done by somebody with a very big jug.
        for (let i = 0; i < 5; i++)
          for (const s of [-1, 1])
            facing(
              t,
              [
                v(0, 0.956, 0.42 - i * 0.18),
                v(s * (0.42 - i * 0.07), 0.956, 0.56 - i * 0.18),
                v(s * (0.46 - i * 0.07), 0.956, 0.44 - i * 0.18),
                v(0, 0.956, 0.32 - i * 0.18),
              ],
              [0, 1, 0],
            );
      },
      flat,
    );
    // The ladder, for getting in.
    m.at({ at: [-r * 0.72, 0, -r * 0.92], deg: 38 }, () =>
      m.part(
        'chrome',
        (t) => {
          for (const s of [-1, 1])
            pipe(
              t,
              [
                v(s * 0.11, 0.16, -0.12),
                v(s * 0.11, 1.2, 0.04),
                v(s * 0.11, 1.32, 0.16),
                v(s * 0.11, 1.05, 0.26),
              ],
              0.018,
              5,
            );
          for (let i = 0; i < 6; i++)
            rod(
              t,
              v(-0.11, 0.28 + i * 0.16, -0.1 + i * 0.024),
              v(0.11, 0.28 + i * 0.16, -0.1 + i * 0.024),
              0.014,
              5,
            );
        },
        shiny,
      ),
    );
    m.toy(
      {
        name: 'giant cup',
        kind: 'once',
        secs: 3,
        sound: 'splash',
        says: [
          'Splash! “It’s LOVELY once you’re in.”',
          'No diving in the shallow end. No dunking anywhere.',
          'The lifeguard’s a biscuit. He’s gone soft.',
          '“Is it decaf?” It is NOT. They’ve been in since six.',
        ],
      },
      () => {
        // One marshmallow with a mouse on it, one mouse in a doughnut, and the lifeguard.
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 1.1 }, () => {
          m.part('blush', (t) => soft(t, -0.5, -0.12, 0.92, 1.1, -0.42, -0.1, 0.07), matt);
          m.at({ at: [-0.31, 1.1, -0.26], deg: 24, scale: 1.25 }, () => {
            mouse(m, 'mist');
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) board(t, round(8, 0.035, s * 0.04, 0.245), -0.125, 0.02);
                rod(t, v(-0.05, 0.25, -0.12), v(0.05, 0.25, -0.12), 0.008, 4);
              },
              shiny,
            );
          });
        });
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.12 }, () =>
          m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.8 }, () => {
            m.part(
              'icing',
              (t) =>
                pipe(
                  t,
                  Array.from({ length: 17 }, (_, i) =>
                    v(0.42 + cos((i / 16) * TAU) * 0.15, 0.98, 0.28 + sin((i / 16) * TAU) * 0.15),
                  ),
                  0.06,
                  7,
                ),
              shiny,
            );
            m.part(
              'tomato',
              (t) => {
                for (let i = 0; i < 4; i++)
                  pipe(
                    t,
                    [0, 0.2, 0.4].map((q) =>
                      v(0.42 + cos((i / 4) * TAU + q) * 0.15, 0.98, 0.28 + sin((i / 4) * TAU + q) * 0.15),
                    ),
                    0.064,
                    7,
                  );
              },
              shiny,
            );
            m.at({ at: [0.42, 0.86, 0.28], deg: 60, scale: 1.2 }, () => mouse(m, 'biscuit'));
          }),
        );
        for (let i = 0; i < 5; i++)
          m.move({ k: 'flicker', at: [0, 1.0, 0], by: 0.3, rate: 0.35 + i * 0.05, rise: 1.0 }, () =>
            m.part('snow', (t) => ball(t, (i - 2) * 0.24, 1.05, 0.15 + (i % 2) * 0.2, 0.09, 1, 7, 4), {
              clear: true,
              gloss: 0,
              casts: false,
            }),
          );
      },
    );
    m.solidRound(0, 0, r * 1.6, 0.3);
    m.solidRound(0, 0, r * 1.05, 1.2);
    m.place([0.1, 0, r * 1.62 + 0.4], 'serve', 'serve', 0);
  },
});

/** The waiter: on one leg, with the tray on the other. */
export const waiter = piece({
  id: 'in_plaza_waiter',
  name: 'Flamingo with a tray',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'waiter',
        kind: 'once',
        secs: 2.4,
        sound: 'clunk',
        says: [
          '“Table six? There’s only four. I like to dream.”',
          '“The soup of the day is coffee.”',
          'He’s got two legs. He’s saving one.',
          '“Whoops— no. Whoa— no. Voilà.”',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.16, every: 0.8 }, () => {
          m.part(
            'coral',
            (t) => {
              rod(t, v(0, 0, 0), v(0, 0.46, 0.02), 0.022, 6);
              ball(t, 0, 0.46, 0.02, 0.035, 1, 6, 4);
              rod(t, v(0, 0.46, 0.02), v(0, 0.86, 0), 0.024, 6);
              facing(
                t,
                [v(-0.1, 0.012, -0.2), v(0, 0.012, 0.04), v(0.1, 0.012, -0.2), v(0, 0.012, -0.24)],
                [0, 1, 0],
              );
              // The other one is busy.
              pipe(t, [v(0.1, 0.86, 0), v(0.24, 0.62, 0.04), v(0.42, 1.06, -0.06)], 0.022, 6);
            },
            satin,
          );
          m.part(
            'flamingo',
            (t) => {
              egg(t, 0, 1.0, 0.05, 0.2, 0.19, 0.28, 13, 8);
              pipe(t, [v(0, 1.0, 0.25), v(0, 1.08, 0.42)], [0.12, 0.02], 7);
              pipe(
                t,
                [v(0, 1.08, -0.16), v(0, 1.3, -0.3), v(0, 1.52, -0.2), v(0, 1.72, -0.18), v(0, 1.8, -0.24)],
                [0.08, 0.055, 0.05, 0.05, 0.06],
                9,
              );
              ball(t, 0, 1.82, -0.26, 0.09, 1, 10, 7);
            },
            satin,
          );
          m.part(
            'coral',
            (t) => {
              for (const s of [-1, 1]) egg(t, s * 0.18, 1.02, 0.08, 0.045, 0.13, 0.21, 9, 5);
            },
            satin,
          );
          m.part(
            'snow',
            (t) => {
              pipe(t, [v(0, 1.8, -0.33), v(0, 1.77, -0.42)], [0.045, 0.035], 7);
              for (const s of [-1, 1]) ball(t, s * 0.065, 1.85, -0.3, 0.028, 1, 7, 4);
            },
            satin,
          );
          m.part(
            'ink',
            (t) => {
              pipe(t, [v(0, 1.77, -0.42), v(0, 1.68, -0.46)], [0.035, 0.012], 7);
              for (const s of [-1, 1]) ball(t, s * 0.075, 1.85, -0.322, 0.013, 1, 5, 4);
            },
            shiny,
          );
          m.part(
            'chrome',
            (t) => {
              drum(t, 0.42, -0.06, 1.07, 1.1, 0.27, 20, 0.01);
            },
            shiny,
          );
          m.part(
            'snow',
            (t) => {
              for (const [x, z] of [
                [0.32, -0.14],
                [0.52, -0.12],
                [0.44, 0.08],
              ] as const) {
                lathe(t, [p(0, 1.11), p(0.05, 1.11), p(0.075, 1.2), p(0.065, 1.2), p(0, 1.15)], 11, x, z);
              }
              // One cup on top of another.
              lathe(t, [p(0, 1.2), p(0.05, 1.2), p(0.075, 1.29), p(0.065, 1.29), p(0, 1.24)], 11, 0.44, 0.08);
            },
            shiny,
          );
        }),
    );
  },
});

/** The fountain, on its break. It has had its hair done. */
export const fountain = piece({
  id: 'in_plaza_fountain',
  name: 'Fountain in a towel',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('ivory') },
  build(o, m) {
    // The stool it is sitting on, and the puddle.
    m.part(
      'pool',
      (t) =>
        facing(
          t,
          Array.from({ length: 18 }, (_, i) =>
            v(
              cos((i / 18) * TAU) * (0.95 + sin(i * 2.2) * 0.12),
              0.01,
              sin((i / 18) * TAU) * (0.85 + sin(i * 1.7) * 0.1),
            ),
          ),
          [0, 1, 0],
        ),
      { gloss: 1, casts: false, crease: 0 },
    );
    m.toy(
      {
        name: 'fountain',
        sound: 'splash',
        says: [
          '“Do you MIND? I’m not on till noon.”',
          'Squirt! “Sorry. Hiccups.”',
          '“I do weddings, birthdays, and pigeons.”',
          '“They throw money at me, you know. Mostly small.”',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            lathe(
              t,
              [
                p(0, 0),
                p(0.5, 0),
                p(0.5, 0.07),
                p(0.24, 0.16),
                p(0.2, 0.42),
                p(0.3, 0.56),
                p(0.74, 0.7),
                p(0.86, 0.9),
                p(0.82, 0.93),
                p(0.76, 0.86),
                p(0.5, 0.78),
              ],
              26,
            );
            lathe(
              t,
              [
                p(0.13, 0.75),
                p(0.15, 1.0),
                p(0.25, 1.08),
                p(0.46, 1.2),
                p(0.5, 1.34),
                p(0.46, 1.35),
                p(0.4, 1.28),
                p(0.2, 1.24),
              ],
              22,
            );
          },
          satin,
        );
        m.part(
          'lagoon',
          (t) => {
            ring(t, 0, 0.86, 0, 0.1, 0.78, 26);
            ring(t, 0, 1.3, 0, 0, 0.42, 20);
          },
          { gloss: 1, crease: 0 },
        );
        // The top of it is its head.
        m.part(
          o.skin,
          (t) => {
            lathe(
              t,
              [p(0.1, 1.28), p(0.12, 1.42), p(0.21, 1.52), p(0.25, 1.68), p(0.22, 1.84), p(0.12, 1.94)],
              16,
            );
          },
          satin,
        );
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1])
              pipe(
                t,
                [v(s * 0.055, 1.7, -0.245), v(s * 0.095, 1.68, -0.232), v(s * 0.135, 1.7, -0.21)],
                0.011,
                4,
              );
          },
          satin,
        );
        m.part(
          'coral',
          (t) => {
            for (const s of [-1, 1]) egg(t, s * 0.15, 1.6, -0.18, 0.04, 0.03, 0.02, 7, 4);
            egg(t, 0, 1.56, -0.225, 0.04, 0.035, 0.03, 8, 5);
          },
          matt,
        );
        // Cucumber, for the eyes, just the one: the other fell in.
        m.part('lettuce', (t) => board(t, round(12, 0.055, 0.1, 1.7), -0.27, 0.03, 0.006), satin);
        m.part('pistachio', (t) => board(t, round(12, 0.04, 0.1, 1.7), -0.276, 0.01), satin);
        m.part('lettuce', (t) => egg(t, -0.35, 0.875, -0.5, 0.075, 0.012, 0.075, 11, 3), satin);
        // The towel, done up as only some people can.
        m.move({ k: 'open', way: [0, 0.42, 0] }, () =>
          m.move({ k: 'open', axis: [0, 0, 1], at: [0, 1.9, 0], by: 0.35 }, () => {
            m.part(
              'tomato',
              (t) => {
                pipe(
                  t,
                  Array.from({ length: 15 }, (_, i) =>
                    v(
                      cos((i / 14) * TAU) * 0.2,
                      1.83 + sin((i / 14) * TAU + 1.6) * 0.03,
                      sin((i / 14) * TAU) * 0.2,
                    ),
                  ),
                  0.085,
                  8,
                );
                egg(t, 0.03, 1.98, 0.03, 0.19, 0.16, 0.19, 12, 7);
                pipe(
                  t,
                  [v(0.05, 2.06, 0.05), v(0.22, 2.14, 0.1), v(0.34, 2.02, 0.12)],
                  [0.11, 0.08, 0.04],
                  8,
                );
              },
              matt,
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [0, 1])
                  egg(t, 0.03, 1.95 + s * 0.08, 0.03, 0.196 - s * 0.035, 0.016, 0.196 - s * 0.035, 12, 3);
              },
              matt,
            );
          }),
        );
        // And off she goes.
        for (let i = 0; i < 8; i++)
          appears(m, [0, 1.9, 0], () => {
            const a = (i / 8) * TAU + 0.2;
            const l = 0.62;
            m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.32 + (i % 3) * 0.06 }, () =>
              m.part(
                'aqua',
                (t) =>
                  pipe(
                    t,
                    bend(
                      [0, 1.92, 0],
                      [cos(a) * l * 0.6, 2.75, sin(a) * l * 0.6],
                      [cos(a) * l, 1.05, sin(a) * l],
                      6,
                    ),
                    [0.02, 0.028, 0.03, 0.03, 0.028, 0.024, 0.02],
                    5,
                  ),
                { gloss: 1, casts: false },
              ),
            );
          });
        // Its arms are the little spouts, and it has crossed them.
        m.part(
          o.skin,
          (t) => {
            pipe(
              t,
              [v(-0.44, 1.18, -0.08), v(-0.36, 0.98, -0.42), v(0.12, 1.06, -0.52)],
              [0.055, 0.05, 0.045],
              8,
            );
            pipe(
              t,
              [v(0.44, 1.18, -0.08), v(0.36, 0.94, -0.42), v(-0.12, 0.98, -0.52)],
              [0.055, 0.05, 0.045],
              8,
            );
          },
          satin,
        );
      },
    );
    m.solidRound(0, 0, 0.86, 1.9);
    m.place([-0.35, 0, -1.3], 'watch', 'stand', 170);
  },
});

/** The gold star off the top. It has been through the wash. */
export const washing = piece({
  id: 'in_plaza_washing',
  name: 'Star hung up to dry',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How long', 2.6, 1.8, 4, 0.1) },
  build(o, m) {
    const k = o.w / 2;
    m.part(
      'verdigris',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * k, 0, 0), v(s * k, 2.45, 0), 0.04, 7);
          drum(t, s * k, 0, 0, 0.05, 0.2, 14, 0.015);
          ball(t, s * k, 2.48, 0, 0.065, 1, 8, 5);
        }
      },
      satin,
    );
    m.part('snow', (t) => pipe(t, sag([-k, 2.4, 0], [k, 2.4, 0], 0.2, 8), 0.012, 4), matt);
    m.toy(
      {
        name: 'gold star',
        dusk: true,
        sound: 'chime',
        says: [
          'Drip. Hand wash only. Do not tumble.',
          'It goes back up at noon. If it’s dry. Drip.',
          'It’s shrunk a bit. Don’t say anything.',
          'No, you can’t wish on it. It’s wet.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 2.2, 0], by: 0.1, every: 1.6 }, () => {
          m.part('gold', (t) => board(t, star(5, 0.56, 0.26, 0, 1.6), -0.06, 0.12, 0.03), {
            gloss: 1,
            glow: 0.42,
          });
          m.part(
            'larch',
            (t) => {
              bx(t, 0, 2.1, 0, 0.05, 0.18, 0.05, 0.008);
            },
            matt,
          );
        });
        m.lamp([0, 1.5, -0.55], 'bulb', 2.2, 5.4);
        for (const [i, x] of [-0.33, 0.33, 0].entries())
          m.move({ k: 'flicker', at: [x, 1.0, 0], by: 0.3, rate: 0.6 + i * 0.17, rise: -0.9 }, () =>
            m.part('aqua', (t) => ball(t, x, i === 2 ? 1.3 : 1.08, 0, 0.03, 1.4, 6, 4), {
              gloss: 1,
              casts: false,
            }),
          );
      },
    );
    // One sock. A very long sock. Nobody knows.
    m.part(
      'lagoon',
      (t) => {
        const x = k - 0.38;
        board(
          t,
          [
            p(x - 0.09, 2.27),
            p(x + 0.09, 2.3),
            p(x + 0.09, 1.2),
            p(x + 0.28, 1.12),
            p(x + 0.28, 0.98),
            p(x - 0.02, 0.99),
            p(x - 0.09, 1.1),
          ],
          -0.02,
          0.04,
          0.012,
        );
      },
      matt,
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 5; i++) chip(t, k - 0.38, 1.36 + i * 0.18, -0.024, 0.18, 0.06);
      },
      matt,
    );
    m.part(
      'tomato',
      (t) => {
        const x = -k + 0.36;
        // (And a bathing hat.)
        board(
          t,
          [
            p(x - 0.17, 1.9),
            p(x + 0.17, 1.9),
            p(x + 0.16, 2.06),
            p(x + 0.09, 2.19),
            p(x, 2.23),
            p(x - 0.09, 2.19),
            p(x - 0.16, 2.06),
          ],
          -0.03,
          0.06,
          0.02,
        );
      },
      satin,
    );
    m.part(
      'steel',
      (t) =>
        lathe(t, [p(0, 0), p(0.2, 0), p(0.26, 0.24), p(0.28, 0.25), p(0.24, 0.24), p(0, 0.16)], 16, 0, -0.02),
      shiny,
    );
    m.part('lagoon', (t) => ring(t, 0, 0.17, -0.02, 0, 0.24, 14), { gloss: 1 });
    for (const s of [-1, 1]) m.solidRound(s * k, 0, 0.18, 2.4);
    m.solidRound(0, 0, 0.27, 0.3);
  },
});

/** The dressing table, with bulbs all the way round, and one name on the door, which is a wavy line. */
export const mirror = piece({
  id: 'in_plaza_mirror',
  name: 'Dressing table with bulbs',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 2.1, 1.4, 3, 0.1) },
  build(o, m) {
    const k = o.w / 2;
    m.part(
      'verdigris',
      (t) => {
        for (const s of [-1, 1]) bx(t, s * (k - 0.24), 0, -0.3, 0.46, 0.74, 0.52, 0.02);
        soft(t, -k, k, 0.98, 2.42, -0.08, 0, 0.04);
      },
      satin,
    );
    m.part('ivory', (t) => bx(t, 0, 0.74, -0.31, o.w + 0.06, 0.07, 0.6, 0.02), satin);
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1])
          for (const y of [0.24, 0.54]) ball(t, s * (k - 0.24), y, -0.575, 0.03, 1, 7, 4);
      },
      shiny,
    );
    m.part('ice', (t) => chip(t, 0, 1.12, -0.09, o.w - 0.36, 1.16), { gloss: 1, crease: 0 });
    m.part(
      'snow',
      (t) => {
        for (const [x, w] of [
          [-0.3, 0.12],
          [-0.08, 0.05],
        ] as const)
          facing(
            t,
            [
              v(x, 1.12, -0.096),
              v(x + w, 1.12, -0.096),
              v(x + w + 0.42, 2.28, -0.096),
              v(x + 0.42, 2.28, -0.096),
            ],
            [0, 0, -1],
          );
      },
      flat,
    );
    m.toy(
      {
        name: 'mirror bulbs',
        sound: 'click',
        dusk: true,
        says: [
          'Ten minutes, please! Ten minutes!',
          'She does her own drips.',
          'Break a leg! Not that one. That’s load-bearing.',
        ],
      },
      () => {
        m.part(
          'bulb',
          (t) => {
            for (let i = 0; i < 6; i++)
              for (const s of [-1, 1]) ball(t, s * (k - 0.09), 1.1 + i * 0.24, -0.12, 0.065, 1, 8, 5);
            for (let i = 1; i < 6; i++)
              ball(t, -k + 0.09 + (i / 6) * (o.w - 0.18), 2.34, -0.12, 0.065, 1, 8, 5);
          },
          lit,
        );
        m.lamp([0, 1.5, -0.7], 'bulb', 1.9, 5);
      },
    );
    // Pots, powder, and flowers from an admirer: a duck.
    m.part(
      'flamingo',
      (t) => {
        drum(t, -0.55, -0.35, 0.81, 0.92, 0.1, 14, 0.015);
        for (let i = 0; i < 4; i++)
          ball(
            t,
            0.45 + cos(i * 1.6) * 0.08,
            1.16 + (i % 2) * 0.05,
            -0.28 + sin(i * 1.6) * 0.08,
            0.07,
            1,
            7,
            5,
          );
      },
      satin,
    );
    m.part('snow', (t) => ball(t, -0.55, 0.96, -0.35, 0.085, 0.8, 9, 5), matt);
    m.part(
      'lagoon',
      (t) =>
        lathe(t, [p(0, 0.81), p(0.07, 0.81), p(0.09, 0.92), p(0.055, 1.02), p(0.07, 1.05)], 12, 0.45, -0.28),
      shiny,
    );
    m.part(
      'leaf',
      (t) => {
        for (let i = 0; i < 4; i++)
          rod(
            t,
            v(0.45, 1.0, -0.28),
            v(0.45 + cos(i * 1.6) * 0.08, 1.14 + (i % 2) * 0.05, -0.28 + sin(i * 1.6) * 0.08),
            0.01,
            4,
          );
      },
      matt,
    );
    m.part(
      'gold',
      (t) => {
        for (const [x, h] of [
          [-0.12, 0.17],
          [0.02, 0.12],
        ] as const)
          drum(t, x, -0.4, 0.81, 0.81 + h, 0.035, 9, 0.008);
      },
      shiny,
    );
    m.part('tomato', (t) => pipe(t, [v(-0.12, 0.98, -0.4), v(-0.12, 1.05, -0.4)], [0.026, 0.012], 7), satin);
    m.solid(-k, k, -0.62, 0, 2.4);
  },
});

/** The statue from the middle of the square, on his tea break. He has brought his pigeon. */
export const statue = piece({
  id: 'in_plaza_statue',
  name: 'Statue on a tea break',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('ivory') },
  build(o, m) {
    table(m, 0, 0);
    m.toy(
      {
        name: 'statue',
        kind: 'once',
        secs: 2.8,
        sound: 'creak',
        says: [
          '“Two hundred years, and this is the first time I’ve sat down.”',
          '“Don’t look at the pigeon. It only encourages him.”',
          '“I’m not allowed to move. Pass the sugar.”',
          'Creeeak. “That’s better.”',
        ],
      },
      () => {
        m.at({ at: [0.72, 0, 0.12], deg: 72, scale: 1.0 }, () => {
          // His own bit of plinth, for a chair.
          m.part(
            'mist',
            (t) => {
              bx(t, 0, 0, 0.05, 0.62, 0.1, 0.62, 0.02);
              bx(t, 0, 0.1, 0.05, 0.5, 0.34, 0.5, 0.02);
            },
            satin,
          );
          m.part(
            o.skin,
            (t) => {
              lathe(
                t,
                [
                  p(0, 0.42),
                  p(0.23, 0.42),
                  p(0.24, 0.6),
                  p(0.27, 0.85),
                  p(0.25, 1.0),
                  p(0.12, 1.08),
                  p(0.08, 1.14),
                ],
                16,
              );
              for (const s of [-1, 1]) {
                pipe(
                  t,
                  [v(s * 0.12, 0.5, -0.06), v(s * 0.14, 0.5, -0.38), v(s * 0.14, 0.08, -0.42)],
                  [0.105, 0.09, 0.075],
                  9,
                );
                egg(t, s * 0.14, 0.05, -0.49, 0.075, 0.05, 0.14, 9, 5);
              }
              pipe(
                t,
                [v(-0.24, 0.95, 0), v(-0.34, 0.7, -0.06), v(-0.2, 0.62, -0.3)],
                [0.075, 0.065, 0.055],
                8,
              );
              ball(t, 0, 1.28, -0.02, 0.18, 1.12, 14, 9);
              pipe(t, [v(0, 1.33, -0.19), v(0, 1.24, -0.235), v(0, 1.22, -0.19)], [0.018, 0.03, 0.026], 6);
              // A moustache, and a hat with a feather, all marble.
              for (const s of [-1, 1])
                pipe(
                  t,
                  [v(0, 1.185, -0.2), v(s * 0.09, 1.17, -0.18), v(s * 0.15, 1.21, -0.14)],
                  [0.03, 0.028, 0.006],
                  6,
                );
              lathe(t, [p(0.3, 1.38), p(0.19, 1.4), p(0.17, 1.52), p(0, 1.55)], 16);
              pipe(t, [v(0.17, 1.42, 0.02), v(0.28, 1.6, 0.12), v(0.22, 1.72, 0.24)], [0.04, 0.05, 0.008], 6);
            },
            { gloss: 0.35 },
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) egg(t, s * 0.065, 1.31, -0.185, 0.016, 0.02, 0.01, 6, 4);
            },
            satin,
          );
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0.24, 0.95, 0], by: 0.2, every: 1.4 }, () => {
            m.part(
              o.skin,
              (t) =>
                pipe(
                  t,
                  [v(0.24, 0.95, 0), v(0.36, 0.78, -0.14), v(0.16, 0.98, -0.32)],
                  [0.075, 0.065, 0.055],
                  8,
                ),
              { gloss: 0.35 },
            );
            m.part(
              'tomato',
              (t) =>
                lathe(
                  t,
                  [p(0, 0.98), p(0.045, 0.98), p(0.07, 1.08), p(0.06, 1.08), p(0, 1.03)],
                  11,
                  0.12,
                  -0.36,
                ),
              shiny,
            );
          });
          m.at({ at: [-0.02, 1.53, 0], deg: 40, scale: 0.72 }, () =>
            bird(m, { c: 'steel', wing: 'mist', belly: 'mist', beak: 'marigold', legs: 0.05 }),
          );
        });
      },
    );
    m.solidRound(0, 0, 0.42, 0.75);
    m.solid(0.42, 1.05, -0.2, 0.45, 1.5);
  },
});
/** A round café table with a check cloth, and something on it. */
function table(m: Parameters<Parameters<typeof piece>[0]['build']>[1], x: number, z: number): void {
  m.part(
    'verdigris',
    (t) => {
      lathe(t, [p(0.24, 0), p(0.22, 0.04), p(0.04, 0.1), p(0.04, 0.68)], 14, x, z);
    },
    satin,
  );
  m.part(
    'snow',
    (t) => {
      drum(t, x, z, 0.68, 0.73, 0.44, 24, 0.012);
      const n = 24;
      for (let i = 0; i < n; i++) {
        const q = (k: number, r: number, y: number): V3 => [
          x + cos((k / n) * TAU) * r,
          y,
          z + sin((k / n) * TAU) * r,
        ];
        facing2(t, [
          q(i, 0.44, 0.72),
          q(i + 1, 0.44, 0.72),
          q(i + 1, 0.47, 0.55 + ((i + 1) % 2) * 0.05),
          q(i, 0.47, 0.55 + (i % 2) * 0.05),
        ]);
      }
    },
    matt,
  );
  m.part(
    'tomato',
    (t) => {
      for (let i = -3; i < 3; i++)
        for (let j = -3; j < 3; j++)
          if ((i + j) % 2 === 0) {
            const [a, b] = [(i + 0.5) * 0.14, (j + 0.5) * 0.14];
            if (a * a + b * b < 0.14)
              facing(
                t,
                [
                  v(x + a - 0.07, 0.732, z + b - 0.07),
                  v(x + a + 0.07, 0.732, z + b - 0.07),
                  v(x + a + 0.07, 0.732, z + b + 0.07),
                  v(x + a - 0.07, 0.732, z + b + 0.07),
                ],
                [0, 1, 0],
              );
          }
    },
    flat,
  );
}

/** A table in the sun, with a parasol up and a chair each side. */
export const terrace = piece({
  id: 'in_plaza_terrace',
  name: 'Café table with a parasol',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('verdigris'), two: skin('ivory'), h: size('Height', 2.1, 1.7, 2.8, 0.05) },
  build(o, m) {
    table(m, 0, 0);
    m.part(
      'gold',
      (t) => {
        rod(t, v(0, 0.7, 0), v(0, o.h + 0.42, 0), 0.026, 7);
        board(t, star(5, 0.11, 0.05, 0, o.h + 0.5), -0.02, 0.04, 0.008);
      },
      shiny,
    );
    for (const q of [0, 1])
      m.part(
        q ? o.two : o.skin,
        (t) => {
          for (let i = q; i < 12; i += 2) {
            const [a, b] = [(i / 12) * TAU, ((i + 1) / 12) * TAU];
            const at = (w: number, r: number, y: number): V3 => [cos(w) * r, y, sin(w) * r];
            facing2(t, [
              at(a, 0.02, o.h + 0.4),
              at(b, 0.02, o.h + 0.4),
              at(b, 0.68, o.h + 0.2),
              at(a, 0.68, o.h + 0.2),
            ]);
            facing2(t, [
              at(a, 0.68, o.h + 0.2),
              at(b, 0.68, o.h + 0.2),
              at(b, 1.12, o.h - 0.05),
              at(a, 1.12, o.h - 0.05),
            ]);
            facing2(t, [
              at(a, 1.12, o.h - 0.05),
              at(b, 1.12, o.h - 0.05),
              at(b, 1.13, o.h - 0.15),
              at((a + b) / 2, 1.13, o.h - 0.21),
              at(a, 1.13, o.h - 0.15),
            ]);
          }
        },
        { gloss: 0.2, crease: 0 },
      );
    m.toy(
      {
        name: 'table lamp',
        sound: 'click',
        dusk: true,
        says: ['Candlelight! It’s a bulb. Don’t blow on it.'],
      },
      () => {
        m.part('bulb', (t) => ball(t, 0, o.h - 0.3, 0, 0.1, 1.2, 9, 6), lit);
        m.lamp([0, o.h - 0.55, -0.1], 'bulb', 1.8, 4.6);
      },
    );
    for (const [s, use] of [
      [-1, 'eat'],
      [1, 'eat'],
    ] as const) {
      m.at({ at: [s * 0.8, 0, -0.1], deg: s * 90 }, () => {
        m.part(
          o.skin,
          (t) => {
            for (const x of [-0.17, 0.17]) {
              rod(t, v(x, 0, -0.17), v(x, 0.44, -0.16), 0.016, 5);
              pipe(t, [v(x, 0, 0.2), v(x, 0.44, 0.17), v(x * 0.9, 0.86, 0.22)], 0.016, 5);
            }
            pipe(t, bend([-0.153, 0.86, 0.22], [0, 1.0, 0.24], [0.153, 0.86, 0.22], 6), 0.018, 5);
            drum(t, 0, 0, 0.42, 0.46, 0.21, 14, 0.012);
          },
          satin,
        );
        m.part(o.skin, (t) => board(t, heart(0.13, 0, 0.68), 0.19, 0.025), satin);
      });
      m.place([s * 0.8, 0, -0.1], use, 'sit', s * 90);
    }
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) {
          drum(t, s * 0.24, -0.06, 0.735, 0.75, 0.085, 12, 0.004);
          lathe(
            t,
            [p(0, 0.75), p(0.035, 0.75), p(0.055, 0.82), p(0.047, 0.82), p(0, 0.79)],
            10,
            s * 0.24,
            -0.06,
          );
        }
      },
      shiny,
    );
    m.solidRound(0, 0, 0.45, 0.75);
  },
});

/** The curtain the fountain comes out from behind. */
export const curtain = piece({
  id: 'in_plaza_curtain',
  name: 'Curtain on a rail',
  shelf: 'walls',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('How long', 2.6, 1, 5, 0.1),
    h: size('How high', 2.7, 1.8, 3.6, 0.1),
    skin: skin('tomato'),
  },
  build(o, m) {
    const k = o.w / 2;
    m.part(
      'gold',
      (t) => {
        rod(t, v(-k - 0.1, o.h, 0), v(k + 0.1, o.h, 0), 0.03, 7);
        for (const s of [-1, 1]) {
          rod(t, v(s * (k + 0.06), 0, 0), v(s * (k + 0.06), o.h, 0), 0.03, 7);
          drum(t, s * (k + 0.06), 0, 0, 0.05, 0.18, 14, 0.015);
          ball(t, s * (k + 0.1), o.h + 0.03, 0, 0.07, 1, 8, 5);
        }
        board(t, star(5, 0.2, 0.09, 0, o.h * 0.66), -0.13, 0.03, 0.008);
      },
      shiny,
    );
    m.toy(
      {
        name: 'curtain',
        sound: 'swish',
        says: ['Swish! “I’m in a TOWEL!”', 'The star on it means keep out. Or come in. One of them.'],
      },
      () => {
        const n = Math.round(o.w / 0.26);
        for (const s of [-1, 1])
          m.move({ k: 'open', way: [s * k * 0.55, 0, 0] }, () =>
            m.part(
              s > 0 ? o.skin : `${o.skin}-`,
              (t) => {
                const at = (i: number, y: number): V3 => [s * ((i / n) * k), y, sin(i * 1.571 + 0.4) * 0.07];
                for (let i = 0; i < n; i++)
                  facing2(t, [at(i, 0.05), at(i + 1, 0.05), at(i + 1, o.h - 0.04), at(i, o.h - 0.04)]);
              },
              { gloss: 0.2, crease: 70 },
            ),
          );
      },
    );
    m.solid(-k - 0.15, k + 0.15, -0.12, 0.12, o.h);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'plaza',
  name: 'Café on the square',
  w: 12.6,
  d: 7.8,
  h: 3.8,
  floor: 'check',
  paper: 'dado',
  paint: {
    floor: 'ivory',
    floor2: 'biscuit',
    wall: 'cream',
    wall2: 'verdigris',
    trim: 'tomato',
    one: 'verdigris',
    two: 'tomato',
    three: 'sunflower',
    metal: 'gold',
    wood: 'larch',
  },
  dim: 0.24,
  says: [
    'I’ll have a small one. No, smaller. They’re swimming in that.',
    'Is she always like this before a show?',
    'The statue’s left a tip. It’s a pigeon.',
    'It’s very wet in here for indoors.',
    'I’d like the table in the sun. All of the sun.',
    'Has anyone seen the other sock?',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.4, w: 2.4, h: 2.8, top: 'arch', glass: true, c: 'verdigris' },
    { kind: 'window', wall: 'front', along: 3.9, w: 2, h: 2, up: 0.8, top: 'arch' },
    { kind: 'window', wall: 'front', along: -4.2, w: 2, h: 2, up: 0.8, top: 'arch' },
    { kind: 'window', wall: 'right', along: 0.4, w: 2.2, h: 1.9, up: 0.9, top: 'arch' },
    { kind: 'window', wall: 'back', along: 0.5, w: 1.7, h: 1.9, up: 1.2, top: 'arch' },
    { kind: 'window', wall: 'back', along: 3.4, w: 1.7, h: 1.9, up: 1.2, top: 'arch' },
  ],
  pieces: [
    { p: 'in_plaza_cup', at: [-2.0, 0, 1.55], deg: 0, o: { r: 0.95 } },
    { p: 'in_plaza_waiter', at: [-0.35, 0, -1.2], deg: 24 },
    { p: 'in_plaza_terrace', at: [-4.75, 0, 1.2], deg: 20 },
    { p: 'in_plaza_terrace', at: [-3.6, 0, -2.0], deg: -14, o: { skin: 'tomato', h: 1.9 } },
    { p: 'in_plaza_statue', at: [1.0, 0, -2.4], deg: -12 },
    { p: 'in_plaza_curtain', at: [1.55, 0, 2.35], deg: -90, o: { w: 2.3 } },
    { p: 'in_plaza_washing', at: [3.35, 0, 3.0], o: { w: 2.7 } },
    { p: 'in_plaza_fountain', at: [3.25, 0, 1.15], deg: 14 },
    { p: 'in_plaza_mirror', wall: ['left', 0.35] },
    { p: 'in_armchair', at: [4.9, 0, -2.4], deg: -52, o: { skin: 'tomato' } },
    { p: 'in_doormat', at: [-0.4, 0, -3.5], o: { w: 1.7, skin: 'verdigris' } },
  ],
};
export default room;
