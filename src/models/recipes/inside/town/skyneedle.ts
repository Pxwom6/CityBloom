import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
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
import { cord, knob } from '../../../kit/shelves/insidePull';
import {
  appears,
  around,
  bowTie,
  bx,
  egg,
  flat,
  lit,
  matt,
  plate,
  ring,
  rod,
  satin,
  shell,
  shiny,
} from './_out';

/** The restaurant at the top of the needle. It turns. The staff are not from here, and neither is the soup. */

/** One plate of what they eat. */
const FOOD: ((m: Parameters<Parameters<typeof piece>[0]['build']>[1]) => void)[] = [
  // Saturn, in jelly.
  (m) => {
    m.part('marigold', (t) => ball(t, 0, 0.17, 0, 0.13, 1, 13, 8), { gloss: 1 });
    m.at({ at: [0, 0.17, 0], tip: 18 }, () =>
      m.part('flamingo', (t) => lathe(t, [p(0.17, -0.012), p(0.25, 0), p(0.17, 0.012)], 20), satin),
    );
  },
  // A slice of moon.
  (m) => {
    m.part(
      'cheese',
      (t) =>
        board(
          t,
          [
            p(0.1, 0.03),
            p(0.17, 0.12),
            p(0.16, 0.24),
            p(0.06, 0.34),
            p(0.04, 0.26),
            p(0.06, 0.18),
            p(0.02, 0.09),
          ].map(([x, y]) => [x - 0.09, y]),
          -0.05,
          0.1,
          0.012,
        ),
      satin,
    );
    m.part(
      'honey',
      (t) => {
        for (const [x, y] of [
          [0.04, 0.1],
          [0.05, 0.2],
        ] as const)
          board(t, round(8, 0.018, x, y), -0.06, 0.015);
      },
      matt,
    );
  },
  // A comet, with cream.
  (m) => {
    m.part('lagoon', (t) => ball(t, -0.08, 0.1, 0, 0.09, 0.95, 11, 7), shiny);
    m.part(
      'snow',
      (t) => {
        for (const [y, z] of [
          [0.12, 0],
          [0.09, 0.05],
          [0.08, -0.05],
        ] as const)
          pipe(
            t,
            [v(-0.04, y, z), v(0.1, y + 0.03, z * 1.4), v(0.21, y - 0.02, z * 1.8)],
            [0.05, 0.035, 0.006],
            6,
          );
      },
      matt,
    );
  },
  // Star toast.
  (m) => {
    m.at({ at: [0, 0.16, 0], lean: 18 }, () => {
      m.part('toast', (t) => board(t, star(5, 0.17, 0.085), -0.025, 0.05, 0.014), matt);
      m.part('sunflower', (t) => board(t, star(5, 0.12, 0.06), -0.035, 0.014), satin);
    });
  },
  // Something green that waves.
  (m) => {
    m.part(
      'neongreen',
      (t) => {
        egg(t, 0, 0.06, 0, 0.15, 0.07, 0.13, 11, 6);
        for (const s of [-1, 0, 1])
          pipe(
            t,
            [v(s * 0.06, 0.09, 0), v(s * 0.09, 0.2, 0.01 * s), v(s * 0.13, 0.27 - Math.abs(s) * 0.03, 0)],
            [0.02, 0.014, 0.018],
            5,
          );
      },
      { gloss: 1, glow: 0.25 },
    );
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 0, 1]) ball(t, s * 0.13, 0.29 - Math.abs(s) * 0.03, 0, 0.03, 1, 7, 4);
      },
      shiny,
    );
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 0, 1]) ball(t, s * 0.13, 0.29 - Math.abs(s) * 0.03, -0.025, 0.012, 1, 5, 3);
      },
      shiny,
    );
  },
];

/** Supper goes round. If you miss the soup, it will be back in four minutes. */
export const carousel = piece({
  id: 'in_skyneedle_carousel',
  name: 'Supper that goes round',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.25, 0.8, 1.8, 0.05), skin: skin('plum') },
  build(o, m) {
    const r = o.r;
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [p(r * 0.62, 0), p(r * 0.5, 0.12), p(r * 0.4, 0.4), p(r * 0.6, 0.66), p(r * 0.98, 0.74)],
          30,
        ),
      satin,
    );
    m.part(
      'silver',
      (t) => {
        lathe(t, [p(r * 0.62, 0), p(r * 0.66, 0.04), p(r * 0.58, 0.08)], 30);
        lathe(t, [p(0.12, 0.8), p(0.09, 1.0), p(0.09, 1.9), p(0.2, 2.02), p(0, 2.06)], 14);
      },
      shiny,
    );
    m.toy(
      {
        name: 'supper',
        sound: 'whirr',
        on: true,
        says: [
          'Off. Now nobody can reach the soup.',
          'If it waves, it’s fresh.',
          'The moon’s good today. It’s the whole moon.',
          'It goes round once a course.',
        ],
      },
      () => {
        for (const [y, rr, n, rate] of [
          [0.76, r, 7, 0.035],
          [1.3, r * 0.6, 5, -0.055],
        ] as const)
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate }, () => {
            m.part('silver', (t) => drum(t, 0, 0, y, y + 0.06, rr, 32, 0.02), shiny);
            m.part('ivory', (t) => drum(t, 0, 0, y + 0.055, y + 0.068, rr * 0.94, 30, 0.004), satin);
            m.part(
              'snow',
              (t) =>
                around(n, (c, s) =>
                  lathe(
                    t,
                    [
                      p(0, y + 0.07),
                      p(0.11, y + 0.07),
                      p(0.185, y + 0.1),
                      p(0.17, y + 0.098),
                      p(0, y + 0.082),
                    ],
                    14,
                    c * rr * 0.74,
                    s * rr * 0.74,
                  ),
                ),
              shiny,
            );
            around(n, (c, s, i, a) =>
              m.at({ at: [c * rr * 0.74, y + 0.07, s * rr * 0.74], deg: 90 - (a * 180) / Math.PI }, () =>
                FOOD[(i + (n === 5 ? 2 : 0)) % 5]!(m),
              ),
            );
          });
      },
    );
    m.toy({ name: 'star lamp', sound: 'click', dusk: true, says: ['That’s where we parked.'] }, () => {
      m.part(
        'neonyellow',
        (t) => {
          ball(t, 0, 2.2, 0, 0.17, 1, 12, 8);
          ring(t, 0, 2.2, 0, 0.21, 0.31, 20);
        },
        lit,
      );
      m.lamp([0, 2.3, 0], 'bulb', 1.9, 5.4);
    });
    m.solidRound(0, 0, r * 0.95, 1.6);
    m.place([0.3, 0, -r - 0.6], 'eat', 'stand', 170);
    m.place([r + 0.55, 0, 0.5], 'watch', 'stand', 70);
  },
});

/** The waiter. Three elbows on each side, and he has never dropped a thing. */
export const waiter = piece({
  id: 'in_skyneedle_waiter',
  name: 'Waiter with three elbows',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('verdigris'), s: size('Size', 1, 0.7, 1.4, 0.05) },
  build(o, m) {
    const c = o.skin;
    m.at({ scale: o.s }, () =>
      m.toy(
        {
          name: 'waiter',
          kind: 'once',
          secs: 3,
          sound: 'boing',
          says: [
            '“Good evening. Are you all one person?”',
            '“May I recommend the moon? It is local.”',
            '“The third elbow is for the pepper.”',
            '“On my world we tip in gravel. Coins are also nice.”',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.05, every: 1.2 }, () => {
            m.part(
              c,
              (t) => {
                for (const s of [-1, 1]) {
                  pipe(
                    t,
                    [v(s * 0.1, 0.55, 0), v(s * 0.14, 0.3, -0.02), v(s * 0.12, 0.04, 0)],
                    [0.06, 0.045, 0.045],
                    7,
                  );
                  egg(t, s * 0.14, 0.04, -0.07, 0.09, 0.045, 0.14, 8, 5);
                }
                lathe(t, [p(0.05, 1.08), p(0.06, 1.2)], 9);
                // His head: wide at the top, with room for tables of six.
                egg(t, 0, 1.42, 0, 0.27, 0.24, 0.23, 15, 9);
                egg(t, 0, 1.27, -0.02, 0.15, 0.13, 0.14, 11, 7);
                for (const s of [-1, 1])
                  pipe(t, bend([s * 0.1, 1.6, 0], [s * 0.12, 1.78, 0], [s * 0.24, 1.86, -0.03], 4), 0.018, 5);
              },
              satin,
            );
            m.part(
              'sunflower',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.25, 1.87, -0.03, 0.05, 1, 8, 5);
              },
              { glow: 0.5, gloss: 1 },
            );
            // A black jacket and a white front, and very good manners.
            m.part(
              'ink',
              (t) =>
                lathe(t, [p(0.16, 0.48), p(0.23, 0.52), p(0.215, 0.8), p(0.15, 1.05), p(0.07, 1.12)], 15),
              satin,
            );
            m.part('snow', (t) => egg(t, 0, 0.82, -0.075, 0.12, 0.27, 0.145, 11, 7), satin);
            m.part(
              'ink',
              (t) => {
                for (const y of [0.72, 0.84, 0.96])
                  ball(t, 0, y, -0.222 + (y > 0.9 ? 0.012 : 0), 0.018, 1, 6, 4);
              },
              shiny,
            );
            bowTie(m, 'poppy', 1.1, -0.14);
            m.part(
              'snow',
              (t) => {
                for (const x of [-0.13, 0, 0.13])
                  ball(t, x, 1.45 + (x ? 0 : 0.05), -0.18 - (x ? 0 : 0.035), 0.062, 1.05, 10, 6);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const x of [-0.13, 0, 0.13])
                  ball(t, x * 0.98, 1.445 + (x ? 0 : 0.05), -0.233 - (x ? 0 : 0.038), 0.028, 1.1, 8, 5);
                pipe(t, [v(-0.06, 1.25, -0.15), v(0, 1.225, -0.165), v(0.06, 1.25, -0.15)], 0.01, 4);
              },
              shiny,
            );
            // The arms.
            const arm = (way: V3[], z = 0) => {
              m.part('ink', (t) => pipe(t, way, 0.042, 7), satin);
              m.part(
                'snow',
                (t) => ball(t, way.at(-1)![0], way.at(-1)![1], way.at(-1)![2] + z, 0.07, 1, 9, 5),
                satin,
              );
            };
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0.18, 1.0, 0], by: 0.16, every: 0.9 }, () => {
              arm([
                v(0.15, 1.0, 0),
                v(0.42, 0.9, -0.04),
                v(0.36, 1.2, -0.08),
                v(0.62, 1.22, -0.06),
                v(0.56, 1.52, -0.08),
                v(0.68, 1.62, -0.08),
              ]);
              m.part(
                'silver',
                (t) => {
                  drum(t, 0.7, -0.08, 1.68, 1.7, 0.27, 18, 0.008);
                  lathe(t, [p(0.19, 1.71), p(0.18, 1.8), p(0.11, 1.89), p(0, 1.92)], 15, 0.7, -0.08);
                  ball(t, 0.7, 1.94, -0.08, 0.028, 1, 7, 4);
                },
                shiny,
              );
            });
            m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.18, 1.0, 0], by: 0.2, every: 0.75 }, () => {
              arm([
                v(-0.15, 1.0, 0),
                v(-0.4, 1.08, -0.04),
                v(-0.46, 0.82, -0.1),
                v(-0.24, 0.72, -0.24),
                v(-0.4, 0.6, -0.34),
              ]);
              m.part('snow', (t) => soft(t, -0.36, -0.2, 0.5, 0.76, -0.3, -0.24, 0.02), matt);
            });
          }),
      ),
    );
  },
});

/** The desk with the red lever on it. The red lever says Home. */
export const lever = piece({
  id: 'in_skyneedle_console',
  name: 'Red lever that says Home',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('ivory') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        lathe(t, [p(0.5, 0), p(0.42, 0.08), p(0.3, 0.5), p(0.44, 0.78)], 22);
      },
      satin,
    );
    m.part(
      'plum',
      (t) => {
        bx(t, 0, 0.76, 0, 1.5, 0.1, 0.66, 0.05);
      },
      satin,
    );
    m.part(
      'silver',
      (t) => {
        bx(t, 0, 0.72, 0, 1.6, 0.05, 0.76, 0.02);
        drum(t, 0, 0.02, 0.86, 0.92, 0.2, 18, 0.02);
      },
      shiny,
    );
    m.toy(
      {
        name: 'red lever',
        sound: 'zap',
        says: [
          'HOME: 4.2 LIGHT YEARS. Please finish your pudding.',
          'Clunk. Nothing. Then, far below, somebody’s hat.',
          '“Please don’t,” says the waiter. “We’ve only just got the tablecloths.”',
          'It’s only got two settings: Home, and Lunch.',
        ],
      },
      () => {
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.9, 0.02], by: -1.1 }, () => {
          m.part('silver', (t) => rod(t, v(0, 0.9, 0.02), v(0, 1.36, 0.22), 0.035, 7), shiny);
          m.part('poppy', (t) => ball(t, 0, 1.41, 0.24, 0.11, 1, 13, 8), shiny);
        });
        // Lamps that chase each other along the front, and home, turning over the desk.
        for (let i = 0; i < 7; i++)
          m.move(
            { k: 'flicker', at: [-0.6 + i * 0.2, 0.81, -0.35], by: 0.45, rate: 0.7 + (i % 3) * 0.22 },
            () =>
              m.part(
                ['neonyellow', 'neonpink', 'neonblue'][i % 3]!,
                (t) => ball(t, -0.6 + i * 0.2, 0.81, -0.35, 0.05, 0.8, 8, 5),
                lit,
              ),
          );
        appears(m, [0.45, 0.9, 0], () => {
          m.part('neonblue', (t) => lathe(t, [p(0.05, 0.88), p(0.22, 1.5)], 14, 0.46, 0), {
            glow: 0.5,
            clear: true,
            casts: false,
          });
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0.46, 0, 0], rate: 0.3 }, () => {
            m.part('neongreen', (t) => ball(t, 0.46, 1.68, 0, 0.19, 1, 13, 8), lit);
            m.part(
              'neonpink',
              (t) => {
                for (const [a, b] of [
                  [0.4, 0.3],
                  [2.4, -0.2],
                  [4.3, 0.1],
                ] as const)
                  egg(t, 0.46 + cos(a) * 0.165, 1.68 + b * 0.35, sin(a) * 0.165, 0.055, 0.05, 0.055, 7, 4);
              },
              lit,
            );
          });
        });
        m.lamp([0.4, 1.7, -0.4], 'neongreen', 0.9, 3);
      },
    );
    m.part('silver', (t) => plate(t, -0.46, 1.12, 0.1, 0.2, 0.06, 18), shiny);
    m.part('verdigris', (t) => plate(t, -0.46, 1.12, 0.05, 0.165, 0.02, 16), { glow: 0.3 });
    m.part('silver', (t) => rod(t, v(-0.46, 0.84, 0.08), v(-0.46, 0.96, 0.08), 0.03, 6), shiny);
    m.part(
      'snow',
      (t) => {
        // On the little screen: a house, a long way off.
        board(
          t,
          [p(-0.54, 1.05), p(-0.38, 1.05), p(-0.38, 1.13), p(-0.46, 1.2), p(-0.54, 1.13)],
          0.018,
          0.01,
        );
      },
      lit,
    );
    m.solid(-0.78, 0.78, -0.38, 0.38, 1);
    m.place([0.2, 0, -0.95], 'work', 'stand', 180);
  },
});

/** A pod to eat in, by the window: a table like a mushroom and two seats like halves of an egg. */
export const pod = piece({
  id: 'in_skyneedle_pod',
  name: 'Table and egg chairs',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('poppy'), food: { kind: 'count', name: 'On the plates', min: 0, max: 4, def: 0 } },
  build(o, m) {
    m.part(
      'silver',
      (t) => lathe(t, [p(0.3, 0), p(0.12, 0.08), p(0.055, 0.3), p(0.07, 0.6), p(0.2, 0.68)], 18),
      shiny,
    );
    m.part('ivory', (t) => drum(t, 0, 0, 0.67, 0.73, 0.5, 26, 0.025), shiny);
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1])
          lathe(t, [p(0, 0.735), p(0.1, 0.735), p(0.16, 0.76), p(0, 0.745)], 12, s * 0.26, 0);
      },
      shiny,
    );
    for (const s of [-1, 1])
      m.at({ at: [s * 0.26, 0.74, 0], deg: s * 90, scale: 0.85 }, () =>
        FOOD[(o.food + (s > 0 ? 1 : 0)) % 5]!(m),
      );
    for (const s of [-1, 1])
      m.at({ at: [s * 0.95, 0, 0], deg: s * 90 }, () => {
        m.part('silver', (t) => lathe(t, [p(0.24, 0), p(0.08, 0.05), p(0.05, 0.26)], 14), shiny);
        // Half an egg, stood up: outside white, inside bright.
        const cup = (r: number, c: string) =>
          m.part(
            c,
            (t) => {
              const [n, k] = [12, 6];
              const at = (i: number, j: number): V3 => {
                const a = -0.42 + (i / n) * (Math.PI + 0.84);
                const y = 0.26 + (j / k) * 0.86;
                const w = r * Math.sqrt(Math.max(0, 1 - ((j / k - 0.42) / 0.62) * ((j / k - 0.42) / 0.62)));
                return [cos(a) * w, y, 0.02 + sin(a) * w];
              };
              for (let i = 0; i < n; i++)
                for (let j = 0; j < k; j++) {
                  const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
                  const a = -0.42 + ((i + 0.5) / n) * (Math.PI + 0.84);
                  const out = r > 0.39 ? 1 : -1;
                  facing(t, q, [cos(a) * out, 0, sin(a) * out]);
                }
            },
            { gloss: 0.8, crease: 70 },
          );
        cup(0.42, 'ivory');
        cup(0.375, o.skin);
        m.part(o.skin, (t) => egg(t, 0, 0.4, 0, 0.32, 0.09, 0.3, 13, 6), matt);
        m.place([0, 0.02, -0.02], s > 0 ? 'eat' : 'rest', 'sit', 0);
        m.solidRound(0, 0.04, 0.36, 1);
      });
    m.solidRound(0, 0, 0.42, 0.75);
  },
});

/** A lamp that is a flying saucer. What is under it is a cow, for now. */
export const saucer = piece({
  id: 'in_skyneedle_saucer',
  name: 'Saucer lamp, with cow',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 0.9, 0.3, 2, 0.1), beam: size('Down to the floor', 1.5, 0.5, 3, 0.1) },
  build(o, m) {
    const y = -o.drop;
    m.part('ink', (t) => rod(t, v(0, 0, 0), v(0, y + 0.2, 0), 0.01, 4), { casts: false });
    m.move({ k: 'swing', axis: [0.6, 0, 1], at: [0, y, 0], by: 0.07, every: 3.4 }, () => {
      m.part(
        'silver',
        (t) => lathe(t, [p(0, y - 0.1), p(0.2, y - 0.09), p(0.46, y), p(0.24, y + 0.1), p(0, y + 0.12)], 22),
        shiny,
      );
      m.part('ice', (t) => ball(t, 0, y + 0.08, 0, 0.19, 1, 14, 7), { gloss: 1, glow: 0.15 });
      cord(m, 0.62, 0, y - 0.02, y - 1.15);
      m.toy(
        {
          name: 'saucer lamp',
          sound: 'click',
          dusk: true,
          says: ['It’s only a lamp. That’s what they want you to think. It is, though.'],
        },
        () => {
          m.part(
            'bulb',
            (t) => {
              around(9, (c, s) => ball(t, c * 0.38, y - 0.045, s * 0.38, 0.045, 1, 7, 4));
              drum(t, 0, 0, y - 0.13, y - 0.09, 0.15, 14, 0.01);
            },
            lit,
          );
          knob(m, 0.62, 0, y - 1.15, 'neonpink');
          m.lamp([0, y - 0.35, 0], 'bulb', 1.6, 4.6);
        },
      );
    });
    m.toy(
      {
        name: 'cow',
        kind: 'once',
        secs: 3.6,
        sound: 'moo',
        says: [
          'Mooooo-ooo-ooo!',
          'She goes up every night. She comes down with the menu.',
          'She likes it. She’s got a card.',
        ],
      },
      () => {
        appears(m, [0, y - 0.1, 0], () =>
          m.part('neonyellow', (t) => shell(t, [p(0.55, y - o.beam + 0.25), p(0.13, y - 0.1)], 18), {
            clear: true,
            glow: 0.5,
            casts: false,
          }),
        );
        m.move({ k: 'bob', way: [0, o.beam * 0.55, 0], every: 3.6 }, () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.28 }, () =>
            m.at({ at: [0, y - o.beam, 0], scale: 0.8 }, () => {
              m.part(
                'snow',
                (t) => {
                  egg(t, 0, 0.3, 0.02, 0.15, 0.14, 0.24, 12, 7);
                  for (const x of [-0.08, 0.08])
                    for (const z of [-0.1, 0.16]) rod(t, v(x, 0.24, z), v(x, 0.02, z), 0.032, 6);
                  egg(t, 0, 0.42, -0.25, 0.09, 0.1, 0.1, 10, 6);
                },
                satin,
              );
              m.part(
                'ink',
                (t) => {
                  for (const [x, yy, z] of [
                    [0.12, 0.35, 0.1],
                    [-0.13, 0.33, -0.04],
                    [0.05, 0.42, -0.02],
                  ] as const)
                    egg(t, x, yy, z, 0.045, 0.05, 0.07, 7, 4);
                  for (const s of [-1, 1]) {
                    egg(t, s * 0.12, 0.46, -0.21, 0.055, 0.02, 0.03, 6, 4);
                    ball(t, s * 0.045, 0.455, -0.335, 0.016, 1.2, 6, 4);
                  }
                  pipe(t, [v(0, 0.36, 0.25), v(0.03, 0.2, 0.31)], [0.012, 0.022], 5);
                },
                satin,
              );
              m.part(
                'flamingo',
                (t) => {
                  egg(t, 0, 0.375, -0.335, 0.07, 0.05, 0.05, 9, 5);
                  egg(t, 0, 0.19, 0.1, 0.06, 0.05, 0.06, 7, 4);
                },
                satin,
              );
            }),
          ),
        );
      },
    );
  },
});

/** Paths of the planets, let into the floor, so that you can find your table. */
export const orbits = piece({
  id: 'in_skyneedle_orbits',
  name: 'Orbits in the floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 3.6, 1.5, 5, 0.1) },
  build(o, m) {
    m.part(
      'periwinkle',
      (t) => {
        for (const k of [0.5, 0.74, 1]) ring(t, 0, 0.008, 0, o.r * k - 0.03, o.r * k + 0.03, 44);
      },
      { ...flat, casts: false },
    );
    for (const [c, k, a, r] of [
      ['sunflower', 1, 3.9, 0.24],
      ['poppy', 0.74, 5.5, 0.17],
      ['verdigris', 1, 5.4, 0.2],
      ['ivory', 0.74, 4.2, 0.12],
      ['flamingo', 1, 0.3, 0.17],
    ] as const)
      m.part(c, (t) => ring(t, cos(a) * o.r * k, 0.012, sin(a) * o.r * k, 0, r, 18), {
        ...flat,
        casts: false,
      });
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 26; i++) {
          const [a, k] = [i * 2.4, o.r * (0.4 + ((i * 37) % 60) / 100)];
          ring(t, cos(a) * k, 0.008, sin(a) * k, 0, 0.022 + (i % 3) * 0.01, 5);
        }
      },
      { ...flat, casts: false },
    );
  },
});

/** Silver ribs up the wall, with a light at the top of each. */
export const rib = piece({
  id: 'in_skyneedle_rib',
  name: 'Silver rib with a light',
  shelf: 'lights',
  zero: 'wall',
  params: { h: size('Height', 3.3, 2, 5, 0.1), skin: skin('neonblue') },
  build(o, m) {
    m.part(
      'silver',
      (t) => {
        pipe(
          t,
          [v(0, -o.h + 0.02, -0.06), v(0, -0.5, -0.06), v(0, -0.15, -0.16), v(0, -0.04, -0.4)],
          [0.075, 0.07, 0.065, 0.05],
          8,
        );
        drum(t, 0, -0.06, -o.h, -o.h + 0.14, 0.14, 12, 0.03);
      },
      shiny,
    );
    m.toy(
      { name: 'light', sound: 'click', dusk: true, says: ['Click. It’s a landing light. For moths.'] },
      () => {
        m.part(o.skin, (t) => ball(t, 0, -0.1, -0.46, 0.1, 1, 11, 7), lit);
        m.lamp([0, -0.3, -0.6], o.skin, 0.8, 3.4);
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'skyneedle',
  name: 'Needle restaurant',
  w: 11,
  d: 9.6,
  h: 3.6,
  shape: 'round',
  floor: 'carpet',
  paper: 'half',
  paint: {
    floor: 'plum',
    floor2: 'plum',
    wall: 'ivory',
    wall2: 'verdigris',
    trim: 'silver',
    one: 'plum',
    two: 'poppy',
    three: 'sunflower',
    metal: 'silver',
    wood: 'ivory',
  },
  dim: 0.34,
  says: [
    'We came in past the lifts. Now it’s the sea. Now it’s the lifts.',
    'I had the soup. It had some of me.',
    'Is that a star or the car park?',
    'My peas are in orbit.',
    'Don’t touch the red one. Everybody touches the red one.',
    'The waiter’s lovely. Very good at reaching.',
  ],
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.6, h: 2.4, top: 'round', glass: true, c: 'poppy' },
    ...[3, 5, 7, 9, 11].map((wall) => ({
      kind: 'window' as const,
      wall,
      along: 0,
      w: 1.55,
      h: 1.55,
      up: 1.25,
      top: 'round' as const,
    })),
  ],
  pieces: [
    { p: 'in_skyneedle_orbits', at: [0, 0, 0.2] },
    { p: 'in_skyneedle_carousel', at: [0, 0, 0.5] },
    { p: 'in_skyneedle_waiter', at: [2.0, 0, -1.35], deg: -22, o: { s: 1.08 } },
    { p: 'in_skyneedle_console', at: [-0.1, 0, 3.5], deg: 0 },
    { p: 'in_skyneedle_pod', at: [3.2, 0, 1.6], deg: -58, o: { food: 0 } },
    { p: 'in_skyneedle_pod', at: [-3.25, 0, 1.5], deg: 58, o: { food: 2, skin: 'sunflower' } },
    { p: 'in_skyneedle_pod', at: [-2.7, 0, -2.0], deg: 24, o: { food: 3, skin: 'flamingo' } },
    { p: 'in_skyneedle_saucer', at: [3.7, 0, -1.0], o: { drop: 0.7, beam: 1.7 } },
    ...[4, 6, 8, 10].map((wall) => ({
      p: 'in_skyneedle_rib',
      wall: [wall, 0, 3.5] as [number, number, number],
      o: { h: 3.5, skin: wall % 4 ? 'neonpink' : 'neonblue' },
    })),
    { p: 'in_doormat', at: [0, 0, -4.1], o: { w: 1.4, skin: 'poppy' } },
  ],
};
export default room;
